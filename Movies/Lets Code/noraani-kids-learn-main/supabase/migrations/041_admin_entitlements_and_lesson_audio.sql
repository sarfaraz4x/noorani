-- Accurate per-user admin grants and first-class audio lessons.

ALTER TABLE public.lessons
    ADD COLUMN IF NOT EXISTS audio_url TEXT,
    ADD COLUMN IF NOT EXISTS audio_file_name TEXT;

CREATE TABLE IF NOT EXISTS public.admin_vocabulary_grants (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    granted_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.admin_course_grants (
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    granted_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, course_id)
);

CREATE INDEX IF NOT EXISTS idx_admin_course_grants_user
    ON public.admin_course_grants(user_id);

ALTER TABLE public.admin_vocabulary_grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_course_grants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users view own vocabulary grants" ON public.admin_vocabulary_grants;
CREATE POLICY "Users view own vocabulary grants"
    ON public.admin_vocabulary_grants FOR SELECT
    USING (user_id = auth.uid() OR public.current_profile_role() = 'super_admin');

DROP POLICY IF EXISTS "Users view own course grants" ON public.admin_course_grants;
CREATE POLICY "Users view own course grants"
    ON public.admin_course_grants FOR SELECT
    USING (user_id = auth.uid() OR public.current_profile_role() = 'super_admin');

CREATE OR REPLACE FUNCTION public.admin_list_user_entitlements()
RETURNS TABLE (
    user_id UUID,
    vocabulary_admin_grant BOOLEAN,
    vocabulary_owned BOOLEAN,
    admin_course_ids UUID[],
    owned_course_ids UUID[]
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF public.current_profile_role() <> 'super_admin' THEN
        RAISE EXCEPTION 'Super administrator access required';
    END IF;

    RETURN QUERY
    SELECT
        p.id,
        EXISTS (
            SELECT 1 FROM public.admin_vocabulary_grants vg WHERE vg.user_id = p.id
        ),
        EXISTS (
            SELECT 1 FROM public.subscriptions s
            WHERE s.user_id = p.id
              AND s.status = 'active'
              AND s.expires_at > NOW()
              -- JSON lookup keeps this compatible with older installations
              -- created before subscriptions.course_id was added.
              AND (to_jsonb(s)->>'course_id') IS NULL
        ),
        ARRAY(
            SELECT cg.course_id FROM public.admin_course_grants cg
            WHERE cg.user_id = p.id ORDER BY cg.created_at
        ),
        ARRAY(
            SELECT e.course_id FROM public.enrollments e
            WHERE e.user_id = p.id ORDER BY e.enrolled_at
        )
    FROM public.profiles p;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_user_entitlements(
    p_user_id UUID,
    p_vocabulary_lifetime BOOLEAN,
    p_course_ids UUID[] DEFAULT '{}'::UUID[]
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    normalized_course_ids UUID[] := COALESCE(p_course_ids, '{}'::UUID[]);
BEGIN
    IF public.current_profile_role() <> 'super_admin' THEN
        RAISE EXCEPTION 'Super administrator access required';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user_id) THEN
        RAISE EXCEPTION 'User not found';
    END IF;

    IF p_vocabulary_lifetime THEN
        INSERT INTO public.admin_vocabulary_grants (user_id, granted_by)
        VALUES (p_user_id, auth.uid())
        ON CONFLICT (user_id) DO NOTHING;
    ELSE
        DELETE FROM public.admin_vocabulary_grants WHERE user_id = p_user_id;
    END IF;

    DELETE FROM public.admin_course_grants
    WHERE user_id = p_user_id
      AND NOT (course_id = ANY(normalized_course_ids));

    INSERT INTO public.admin_course_grants (user_id, course_id, granted_by)
    SELECT p_user_id, c.id, auth.uid()
    FROM public.courses c
    WHERE c.is_published = TRUE
      AND c.id = ANY(normalized_course_ids)
    ON CONFLICT (user_id, course_id) DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_user_entitlements() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_set_user_entitlements(UUID, BOOLEAN, UUID[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_user_entitlements() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_user_entitlements(UUID, BOOLEAN, UUID[]) TO authenticated;

-- Admin course grants unlock the same protected content as an enrollment.
DROP POLICY IF EXISTS "Students view accessible lessons" ON public.lessons;
CREATE POLICY "Students view accessible lessons"
    ON public.lessons FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.courses c
            WHERE c.id = lessons.course_id
              AND (
                c.teacher_id = auth.uid()
                OR (c.is_published = TRUE AND (
                    c.is_free = TRUE
                    OR lessons.is_free_preview = TRUE
                    OR EXISTS (SELECT 1 FROM public.enrollments e WHERE e.course_id = c.id AND e.user_id = auth.uid())
                    OR EXISTS (SELECT 1 FROM public.admin_course_grants g WHERE g.course_id = c.id AND g.user_id = auth.uid())
                ))
              )
        )
    );

DROP POLICY IF EXISTS "Students view accessible live classes" ON public.live_classes;
CREATE POLICY "Students view accessible live classes"
    ON public.live_classes FOR SELECT USING (
        teacher_id = auth.uid()
        OR course_id IS NULL
        OR is_free_preview = TRUE
        OR EXISTS (
            SELECT 1 FROM public.courses c
            WHERE c.id = live_classes.course_id
              AND (
                c.is_free = TRUE
                OR EXISTS (SELECT 1 FROM public.enrollments e WHERE e.course_id = c.id AND e.user_id = auth.uid())
                OR EXISTS (SELECT 1 FROM public.admin_course_grants g WHERE g.course_id = c.id AND g.user_id = auth.uid())
              )
        )
    );

-- Protected catalog now returns audio only to users who can access the lesson.
DROP FUNCTION IF EXISTS public.get_course_lesson_catalog(UUID);
CREATE FUNCTION public.get_course_lesson_catalog(p_course_id UUID)
RETURNS TABLE (
    id UUID,
    course_id UUID,
    folder_id UUID,
    title TEXT,
    description TEXT,
    video_url TEXT,
    audio_url TEXT,
    audio_file_name TEXT,
    thumbnail_url TEXT,
    duration_minutes INTEGER,
    sort_order INTEGER,
    is_free_preview BOOLEAN,
    resources JSONB,
    created_at TIMESTAMPTZ,
    hms_room_id TEXT,
    source_live_class_id UUID
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT
        l.id,
        l.course_id,
        l.folder_id,
        l.title,
        l.description,
        CASE WHEN access.allowed THEN l.video_url ELSE NULL END,
        CASE WHEN access.allowed THEN l.audio_url ELSE NULL END,
        CASE WHEN access.allowed THEN l.audio_file_name ELSE NULL END,
        l.thumbnail_url,
        l.duration_minutes,
        l.sort_order,
        l.is_free_preview,
        CASE WHEN access.allowed THEN l.resources ELSE '[]'::JSONB END,
        l.created_at,
        l.hms_room_id,
        l.source_live_class_id
    FROM public.lessons l
    JOIN public.courses c ON c.id = l.course_id
    CROSS JOIN LATERAL (
        SELECT (
            c.teacher_id = auth.uid()
            OR c.is_free = TRUE
            OR l.is_free_preview = TRUE
            OR EXISTS (SELECT 1 FROM public.enrollments e WHERE e.course_id = c.id AND e.user_id = auth.uid())
            OR EXISTS (SELECT 1 FROM public.admin_course_grants g WHERE g.course_id = c.id AND g.user_id = auth.uid())
        ) AS allowed
    ) access
    WHERE c.id = p_course_id
      AND (c.is_published = TRUE OR c.teacher_id = auth.uid())
    ORDER BY l.sort_order;
$$;

REVOKE ALL ON FUNCTION public.get_course_lesson_catalog(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_course_lesson_catalog(UUID) TO authenticated;

-- Ensure PostgREST immediately discovers the new RPCs and lesson columns.
NOTIFY pgrst, 'reload schema';

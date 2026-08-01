-- Compatibility fix for installations where subscriptions predates course_id.
-- The JSON lookup works whether or not that optional column exists.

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
            SELECT 1
            FROM public.admin_vocabulary_grants vg
            WHERE vg.user_id = p.id
        ),
        EXISTS (
            SELECT 1
            FROM public.subscriptions s
            WHERE s.user_id = p.id
              AND s.status = 'active'
              AND s.expires_at > NOW()
              AND (to_jsonb(s)->>'course_id') IS NULL
        ),
        ARRAY(
            SELECT cg.course_id
            FROM public.admin_course_grants cg
            WHERE cg.user_id = p.id
            ORDER BY cg.created_at
        ),
        ARRAY(
            SELECT e.course_id
            FROM public.enrollments e
            WHERE e.user_id = p.id
            ORDER BY e.enrolled_at
        )
    FROM public.profiles p;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_user_entitlements() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_user_entitlements() TO authenticated;

NOTIFY pgrst, 'reload schema';

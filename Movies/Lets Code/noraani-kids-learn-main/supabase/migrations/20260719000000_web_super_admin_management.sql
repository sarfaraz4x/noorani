-- Authorize the shared website/mobile super administrator to operate every
-- management workflow exposed by the desktop admin panel.

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid() AND role = 'super_admin'
    );
$$;

REVOKE ALL ON FUNCTION public.is_super_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;

-- User plans: admins can audit, manually grant and cancel access. Existing
-- self-service policies remain available to the payment/mobile workflows.
DROP POLICY IF EXISTS "Super admins can view all subscriptions" ON public.subscriptions;
CREATE POLICY "Super admins can view all subscriptions"
    ON public.subscriptions FOR SELECT
    USING (public.is_super_admin());

DROP POLICY IF EXISTS "Super admins can create subscriptions" ON public.subscriptions;
CREATE POLICY "Super admins can create subscriptions"
    ON public.subscriptions FOR INSERT
    WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "Super admins can update subscriptions" ON public.subscriptions;
CREATE POLICY "Super admins can update subscriptions"
    ON public.subscriptions FOR UPDATE
    USING (public.is_super_admin())
    WITH CHECK (public.is_super_admin());

-- Course oversight must include drafts and courses owned by every teacher.
DROP POLICY IF EXISTS "Super admins can view all courses" ON public.courses;
CREATE POLICY "Super admins can view all courses"
    ON public.courses FOR SELECT
    USING (public.is_super_admin());

DROP POLICY IF EXISTS "Super admins can update all courses" ON public.courses;
CREATE POLICY "Super admins can update all courses"
    ON public.courses FOR UPDATE
    USING (public.is_super_admin())
    WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "Super admins can delete all courses" ON public.courses;
CREATE POLICY "Super admins can delete all courses"
    ON public.courses FOR DELETE
    USING (public.is_super_admin());

-- Live operations and the recordings library both use live_classes.
DROP POLICY IF EXISTS "Super admins can view all live classes" ON public.live_classes;
CREATE POLICY "Super admins can view all live classes"
    ON public.live_classes FOR SELECT
    USING (public.is_super_admin());

DROP POLICY IF EXISTS "Super admins can update all live classes" ON public.live_classes;
CREATE POLICY "Super admins can update all live classes"
    ON public.live_classes FOR UPDATE
    USING (public.is_super_admin())
    WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "Super admins can delete all live classes" ON public.live_classes;
CREATE POLICY "Super admins can delete all live classes"
    ON public.live_classes FOR DELETE
    USING (public.is_super_admin());

-- Realtime refreshes keep the mobile app and website views in sync. This is
-- idempotent on projects where live_classes is already in the publication.
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'live_classes'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.live_classes;
    END IF;
END;
$$;

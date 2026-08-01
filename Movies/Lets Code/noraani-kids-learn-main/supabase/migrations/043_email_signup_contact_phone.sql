-- Email/password is the authentication identity. Phone is unverified profile
-- contact data until an SMS provider is enabled in the future.

ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS phone TEXT;

CREATE INDEX IF NOT EXISTS idx_profiles_phone
    ON public.profiles(phone)
    WHERE phone IS NOT NULL AND phone <> '';

UPDATE public.profiles p
SET phone = NULLIF(u.raw_user_meta_data->>'phone', '')
FROM auth.users u
WHERE u.id = p.id
  AND NULLIF(p.phone, '') IS NULL
  AND NULLIF(u.raw_user_meta_data->>'phone', '') IS NOT NULL;

-- Keep profile creation consistent even if the client closes immediately
-- after Supabase creates the authenticated account.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    normalized_email TEXT := LOWER(COALESCE(NEW.email, ''));
    assigned_role TEXT;
BEGIN
    assigned_role := CASE
        WHEN normalized_email = 'noteswallah@gmail.com' THEN 'super_admin'
        WHEN EXISTS (SELECT 1 FROM public.teacher_invites WHERE email = normalized_email) THEN 'teacher'
        ELSE 'student'
    END;

    INSERT INTO public.profiles (id, full_name, avatar_url, email, phone, role)
    VALUES (
        NEW.id,
        COALESCE(
            NULLIF(NEW.raw_user_meta_data->>'full_name', ''),
            NULLIF(SPLIT_PART(COALESCE(NEW.email, ''), '@', 1), ''),
            'Alafaque learner'
        ),
        NULLIF(NEW.raw_user_meta_data->>'avatar_url', ''),
        NEW.email,
        NULLIF(NEW.raw_user_meta_data->>'phone', ''),
        assigned_role
    )
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        phone = COALESCE(EXCLUDED.phone, public.profiles.phone),
        role = assigned_role;

    IF assigned_role = 'teacher' THEN
        DELETE FROM public.teacher_invites WHERE email = normalized_email;
    END IF;
    RETURN NEW;
END;
$$;

NOTIFY pgrst, 'reload schema';

# Architecture

## Relationship to the mobile app

`alafaque` remains the backend and business-logic source of truth. This project is a separate web presentation layer. Both clients authenticate against the same Supabase Auth instance and use the same user UUID as `profiles.id` and all user-owned foreign keys.

```text
Expo app ───────┐
                ├── Supabase Auth + Postgres/RLS + Edge Functions + Storage
React web app ──┘
```

The browser client uses only the public anonymous key. Authorization is based on the stored `profiles.role` value (`student`, `teacher`, `super_admin`) and database RLS. UI guards improve navigation but are not a security boundary.

## Authentication

- Supabase persists and refreshes the browser session using PKCE.
- Email/password, Google OAuth and phone OTP use the existing Auth project.
- Signup metadata uses `full_name`, matching the app's profile trigger.
- Missing legacy profiles are repaired by `ensure_my_profile`.
- Password-reset and OAuth links return to web-specific callback routes.
- No email allowlist or local role registry is accepted by the web client.

## Routes

Public: `/`, `/programs`, `/curriculum`, `/pricing`, `/about`, `/contact`, legal pages, `/auth`.

Student-capable protected routes: `/app`, `/app/courses`, `/app/words`, `/app/words/:wordId`, `/app/progress`.

Teacher-only routes: `/teacher`, `/teacher/courses`.

Super-admin-only routes: `/admin`, `/admin/teachers`.

## Database and RPC use

- Profiles/roles: `profiles`, `ensure_my_profile`
- Courses: `categories`, `courses`, `lessons`, `enrollments`, `lesson_progress`
- Vocabulary: `vocab_categories`, `vocab_words`, `vocab_examples`, `user_vocab_progress`, `user_vocab_stats`, `user_quiz_attempts`
- Teacher: ownership-filtered `courses` and `live_classes`
- Admin: `admin_list_teachers`, `admin_set_teacher`; role rows are never written directly

Vocabulary lists select only required columns and use 48-row range pagination. User progress is fetched only for visible word UUIDs. TanStack Query provides stable cache keys and request deduplication.

## Storage, payments and external services

Browser file uploads remain disabled until deployed bucket names, MIME/size restrictions and storage RLS are confirmed. Teachers can attach hosted videos, select completed 100ms recordings, and resolve public R2 recording assets. Payments must use the existing Razorpay/course Edge Functions. The teacher live studio uses the deployed `hms-proxy` Edge Function so 100ms management credentials never enter the browser bundle.

## Troubleshooting

- “Missing VITE_SUPABASE…”: create `.env.local` from `.env.example`.
- Profile unavailable: deploy migrations 031/035 and verify `ensure_my_profile` plus the profile trigger.
- Vocabulary empty: verify migrations 004–024 and authenticated SELECT policies.
- Admin page fails: verify migration 035 and that the current database profile is `super_admin`.
- OAuth returns to the wrong app: add the exact web callback URL to Supabase's redirect allowlist.

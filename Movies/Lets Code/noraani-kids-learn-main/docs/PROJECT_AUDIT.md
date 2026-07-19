# Project audit

Audit date: 2026-07-18. No `alafaque` files were modified.

## Website baseline

- React 18.3, Vite 5.4, TypeScript 5.5, React Router 6, Tailwind 3.4, Radix/shadcn, TanStack Query.
- Formerly targeted a different Supabase project and an incompatible four-table schema.
- Public routes were largely static; the former dashboard contained placeholder actions and website-only queries.
- Baseline: build/typecheck passed; lint had 5 errors and 9 warnings; no tests.
- Security: public anon key was hardcoded in source. It was not a service-role key, but configuration was inflexible and pointed at the wrong backend.

## App baseline

- Expo 52, React Native 0.76, Expo Router 4, Zustand, AsyncStorage, Supabase JS.
- Routes cover auth, dashboard, courses/lessons, live classes, progress, vocabulary, teacher and admin areas.
- Schema migrations cover profiles/roles, courses/lessons, enrollments/progress, vocabulary/quiz data, subscriptions/purchases, live classes/chat/attendance, teacher invites and secure admin RPCs.
- Edge Functions: `course-purchase`, `hms-proxy`, `razorpay-subscription`, `razorpay-webhook`.
- Baseline: TypeScript and web export passed; lint passed with 67 warnings; no tests.
- Functional caveats: current vocabulary display reads bundled JSON while progress expects DB UUIDs; saved words can be local-only; progress/live/course hooks contain mock fallbacks; AI/Agora are placeholders; notifications/language are coming soon; admin user registry can be device-local; one legacy subscription path trusts client state.

## Security findings

- The app contains a hardcoded admin email/local teacher fallback for UI behavior. Database roles/RPCs must remain authoritative.
- Several external-secret-looking names use `EXPO_PUBLIC_`; HMS management credentials and OpenAI secrets must never be shipped to clients. Move them behind Edge Functions and rotate any exposed credentials.
- Actual storage bucket policies are not represented in migrations.
- RLS and RPC definitions should be compared against the deployed database before production acceptance.
- No browser service-role key was added, no RLS was disabled, and no database migration was made by this web change.

## Feature status

Implemented app features suitable for reuse: Auth, profiles, course catalog, enrollments, lesson progress/notes, vocabulary tables/progress/quizzes/stats, teacher-owned course/lesson/live records, server-side teacher-role administration, secure payment Edge Functions.

Partial or mocked: AI tutor, native live video fallback, progress heatmap/achievements, some course/search/live fallbacks, saved JSON-word bookmarks, broad admin student reporting.

Absent backend support: parent accounts, class/student assignments, certificates, private messages, comprehensive notification and vocabulary CMS workflows.

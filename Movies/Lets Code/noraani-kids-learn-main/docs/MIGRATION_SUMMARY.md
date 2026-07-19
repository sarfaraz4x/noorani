# Migration summary

## Completed

- Replaced the hardcoded, disconnected Supabase client with environment-driven access to the app backend.
- Rebuilt auth around app-compatible metadata, profile repair, DB roles, PKCE, OAuth callback, phone OTP and password reset.
- Added protected responsive student, teacher and admin application shells.
- Added real student metrics, published courses, paginated Quranic vocabulary, word examples, synced mastery/bookmarks and progress reporting.
- Added teacher-owned course listing/draft creation/publishing.
- Added admin metrics and teacher role/invite management through secure RPCs.
- Removed the disconnected legacy dashboard and stale generated website schema types.
- Fixed all existing ESLint errors and preserved the public marketing routes.

## Files removed

- `src/pages/Dashboard.tsx`
- `src/components/dashboard/*`
- `src/integrations/supabase/types.ts`

## Dependencies

No dependency was added or removed. No database, RLS, storage or Edge Function change was made.

## Remaining work / limitations

- Course detail/playback, enrollment checkout, lesson notes, quizzes, teacher lesson editor and live-class UI are not yet implemented on web.
- Admin student/content/subscription management needs server-authorized list/update RPCs or verified RLS before safe browser implementation.
- Storage uploads wait on deployed bucket/policy inventory.
- Public marketing claims, pricing, team profiles and testimonials still require product-owner verification.
- Automated unit/integration/E2E coverage is absent.
- Real student/teacher/admin accounts and a deployed backend are required for synchronization acceptance testing.
- The mobile app's JSON vocabulary/saved-word paths must be migrated to DB UUIDs to guarantee two-way synchronization for those exact screens.

## Acceptance checklist

Before production, test signup/login/logout/refresh/reset/OAuth/OTP, each role boundary, word mastery/bookmarks, app↔web progress, published course visibility, teacher ownership isolation, admin RPC access, mobile/tablet/desktop layouts, and expired links using dedicated non-production accounts.

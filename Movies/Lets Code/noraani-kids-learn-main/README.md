# Alafaque Web

Responsive marketing site and authenticated learning application for Alafaque Academy. This Vite/React application uses the **same Supabase project, Auth users, profiles, content and progress tables** as the Expo app in the sibling `alafaque` project.

## Local setup

Requirements: Node.js 20+ and npm.

```sh
npm install
cp .env.example .env.local
npm run dev
```

Fill `.env.local` with the source app's public Supabase URL and anonymous key. Never use a service-role key in a `VITE_` variable.

| Variable | Required | Purpose |
|---|---:|---|
| `VITE_SUPABASE_URL` | yes | Existing Alafaque Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | yes | Existing public anonymous key |
| `VITE_SITE_URL` | yes | Canonical website origin |
| `VITE_RAZORPAY_KEY_ID` | no | Public checkout identifier only |
| `VITE_HMS_PROXY_URL` | no | 100ms proxy override; defaults to the Supabase `hms-proxy` function |
| `VITE_HMS_PREBUILT_BASE` | for live teaching | Public 100ms meeting base URL |
| `VITE_R2_PUBLIC_BASE` | for recordings | Public R2 playback origin for processed 100ms assets |

## Mobile number sign-in

Both clients call Supabase Auth with a +91 mobile number. Supabase generates a six-digit code and invokes the signed `twofactor-send-sms` hook to deliver it through the 2Factor.in OTP1 template. The website calls `verifyOtp` with type `sms` to start the session. Codes expire after five minutes and the UI allows resending after 60 seconds.

Use the same Supabase URL and public key as the app. Keep `TWOFACTOR_API_KEY` and `SEND_SMS_HOOK_SECRET` in the shared Edge Function secrets. See `alafaque/docs/phone-otp-setup.md` in the app repository for hook setup.

Users with email-only accounts can keep using email sign-in or link a mobile number to their existing account from the mobile app before signing in by phone.

## Commands

```sh
npm run dev       # local development
npm run build     # production build
npm run preview   # preview production build
npm run lint      # ESLint
npx tsc -p tsconfig.app.json --noEmit
```

## Deployment

1. Deploy the `dist` output to Vercel or another static host with SPA rewrites to `/index.html`.
2. Add the environment variables above in the hosting environment.
3. In Supabase Auth URL Configuration, set the production site URL and allow:
   - `https://YOUR_DOMAIN/auth/callback`
   - `https://YOUR_DOMAIN/auth/reset-password`
   - local equivalents under `http://localhost:5173`
4. Keep the mobile scheme (`alafaque-academy://...`) configured alongside web URLs.
5. Deploy and verify the shared app migrations and the `hms-proxy` Edge Function. Review the website's dated admin-policy migration before applying it; do not replay unrelated historical migrations against an established database.

See [Architecture](docs/ARCHITECTURE.md), [Audit](docs/PROJECT_AUDIT.md), and [Migration summary](docs/MIGRATION_SUMMARY.md).

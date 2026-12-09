# SpendPulse

A finance dashboard for personal expenses, monthly budgets, and recurring subscriptions. This starter currently includes the public product page, Supabase email/password authentication, password recovery, and user scoped expense tracking.

## Connect Supabase

1. Create a Supabase project.
2. Copy `.env.example` to `.env.local` and fill in the Project URL and publishable/anon key from **Project Settings → API**.
3. In **Authentication → URL Configuration**, set the Site URL to your app URL. Add the local and deployed app URLs to Redirect URLs.
4. In **Authentication → Providers → Email**, enable email/password. Keep email confirmation enabled for a real deployment.
5. Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor.
6. Restart the Vite dev server after changing environment variables.

Only the publishable/anon key belongs in this frontend. Never put a service role key in a `VITE_` variable. The database grants table access to the `authenticated` role only; unauthenticated `anon` users can use the public landing page and auth endpoints, but cannot read or write finance records. Row level security restricts every expense to its owning account.

## Run locally

```sh
npm install
npm run dev
```

Expenses are stored in Supabase and are private to the signed-in user. The landing page contains a non-interactive sample illustration; dashboard totals and category charts use the signed-in user's actual expense records.

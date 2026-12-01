# Farmers Direct Hay - delivery requests

Small form where customers ask for hay delivery. It shows the fee as you type, checks everything again on the server, and saves the request in Supabase.

Next.js 16, TypeScript, Tailwind, Supabase, Vitest. Needs Node 22.12+ or 24.

## Setup

```
npm install
cp .env.example .env.local
```

Put your Supabase project URL and anon key in `.env.local` (Project Settings > API). Just the anon key, the app doesn't need the service role key.

### Database

Run the migration, either with the CLI:

```
supabase link --project-ref <your-project-ref>
supabase db push
```

or paste `supabase/migrations/20261201000000_create_delivery_requests.sql` into the SQL editor and run it.

It makes the `delivery_requests` table with RLS on:

- anon (the public form) can only insert
- staff can only read
- nobody can update or delete

### Staff user

1. Add a user in Authentication > Users.
2. Give them the staff role in the SQL editor:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "staff"}'::jsonb
where email = 'staff@example.com';
```

3. They have to log in again so the new role is in their token.

I used `app_metadata` because users can't change it themselves (they can change `user_metadata`). There's no staff page yet, for now staff can look at the rows in the Supabase dashboard.

## Run

```
npm run dev
```

Open http://localhost:3000. Without `.env.local` the page and the fee still work, but saving shows an error.

## Tests

```
npm test
npm run typecheck
npm run lint
```

Tests cover the zone minimums (right at the minimum and one under), the 25 and 40 mile boundaries, over 40 miles, unknown zip, bad input, and the server action (with Supabase mocked).

## Assumptions

- The zips are real ones from the client's page, but **the miles are made up**. I picked numbers so each zip lands in its real zone:

  | zip | area | miles (made up) | result |
  | --- | --- | --- | --- |
  | 34474 | Ocala | 18 | zone 1 |
  | 34482 | Ocala | 25 | zone 1 (boundary) |
  | 34470 | Ocala | 31 | zone 2 |
  | 32609 | Gainesville | 40 | zone 2 (boundary) |
  | 32084 | St. Augustine | 95 | custom quote |

- Exactly 25 miles counts as zone 1, exactly 40 counts as zone 2. Asked the client to confirm. It's one constant in `lib/delivery.ts`.
- Unknown zip and over-40-miles requests still get saved, as call-backs with no fee.
- Under-the-minimum orders don't get saved. The form tells them how many more bales they need, or to pick up at the store.
- Phone has to be a 10 digit US number.
- Max 10,000 bales per request, just to catch typos.
- The site prints (352) 528-1255 but the click-to-call link dials (352) 558-9768. I used the printed one for now.
- The anon key is public, so someone could insert straight into the table and skip the form. The check constraints stop junk values, but they can't check the fee against the real distance.

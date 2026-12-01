# Farmers Direct Hay - delivery requests

Small form where customers ask for hay delivery. Shows the fee as you type, checks it all again on the server, saves the request in Supabase.

Next.js 16, TypeScript, Tailwind, Supabase, Vitest. Needs Node 22.12+ or 24.

## Setup

```
npm install
cp .env.example .env.local
```

Put your Supabase URL and key in `.env.local` (Project Settings > API). Use the anon key, or the publishable key on newer projects. Never the service role / secret key, the app doesn't need it.

### Database

With the CLI:

```
supabase link --project-ref <your-project-ref>
supabase db push
```

Or paste `supabase/migrations/20261201000000_create_delivery_requests.sql` into the SQL editor and run it.

You get a `delivery_requests` table with RLS on:

- the public form can only insert
- staff can only read
- nobody can update or delete

### Staff user

1. Add a user in Authentication > Users.
2. Make them staff in the SQL editor:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "staff"}'::jsonb
where email = 'staff@example.com';
```

3. They need to log in again so the role shows up in their token.

I went with `app_metadata` because users can't edit it (they can edit `user_metadata`). No staff page, the brief says it's not needed. Staff can see rows in the Supabase dashboard.

## Run

```
npm run dev
```

Go to http://localhost:3000. Without real keys the fee still works, saving just shows an error.

Zips to try (sample data from the brief, not real distances):

| zip | miles | result |
| --- | --- | --- |
| 32696 | 3.0 | zone 1, $40 |
| 32621 | 25.0 | zone 1, $40 |
| 32669 | 25.1 | zone 2, $55 |
| 34470 | 40.0 | zone 2, $55 |
| 32601 | 40.1 | Call for a custom quote: (352) 528-1255 |
| anything else | - | call for a quote |

## Tests

```
npm test
npm run typecheck
npm run lint
```

Covers the zone minimums (right at the min and one under), the 25.0 / 25.1 / 40.0 / 40.1 boundaries, the custom quote text, unknown zips, bad input, and the server action with Supabase mocked.

## Notes

- 25.0 is zone 1, 40.0 is zone 2, like the brief says.
- Unknown zip and over-40 requests still get saved as call-backs, no fee.
- Under-minimum orders don't get saved. The form says how many more bales they need, or to pick up at the store.
- Phone has to be a 10 digit US number. Max 10,000 bales, just to catch typos.
- The anon key is public, so someone could insert into the table directly and skip the form. The check constraints block junk, but can't check the fee against the distance.
- No rate limit or captcha on the form yet. Would add one before going live.

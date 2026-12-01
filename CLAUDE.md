# CLAUDE.md

Hay delivery request form for Farmers Direct Hay and Feed (test project). Customer enters name, phone, zip, bale type and how many bales, sees the fee right away, and the request is saved to Supabase so the store can call back.

Next.js 16 (app router, server actions), TypeScript, Tailwind, Supabase, Vitest.

## Delivery rules

From the test brief.

- Zone 1: 0 up to and including 25.0 miles, $40. Min 10 three-string or 15 two-string.
- Zone 2: over 25.0 up to and including 40.0, $55. Min 25 three-string or 40 two-string.
- Over 40.0: no fee, show exactly "Call for a custom quote: (352) 528-1255".
- Unknown zip: don't guess, tell them to call for a quote.
- Under the min: say how many more bales, mention pickup has no min. Not saved.
- Min is for the one bale type they picked, don't mix.
- Boundaries live in one constant, `ZONE_UPPER_BOUNDS_ARE_INCLUSIVE`. Don't hardcode `<=` anywhere else.

Zip list is the brief's sample data, exactly these 5, not real distances:
32696 = 3.0, 32621 = 25.0, 32669 = 25.1, 34470 = 40.0, 32601 = 40.1

## Supabase

- RLS is on. **Never turn RLS off** to make something work. Find the role or policy that's blocking it and fix that.
- anon can only insert, so no `.select()` after the insert.
- Staff can read: logged in user with `app_metadata.role = 'staff'`. Not `user_metadata`, users can edit that.
- Nobody can update or delete.
- Fees are in a check constraint in the migration too. Change both if they change.

## Code rules

- `lib/delivery.ts` and `lib/validation.ts` stay pure, no React / Next / Supabase.
- Recalculate the fee on the server. Don't trust the browser.
- Money is whole dollars, integers. Miles can be decimals.
- Change a rule, change the tests. Keep 25.0 / 25.1 / 40.0 / 40.1 covered.
- The form inputs are uncontrolled, values get read from the form. Don't switch back to controlled inputs, text typed before JS loads gets lost.
- Anon key only. No service role key. Don't read or print `.env` files.

## Commands

```
npm run dev
npm test
npm run typecheck
npm run lint
```

Run test, typecheck and lint before calling it done.

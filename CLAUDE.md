# CLAUDE.md

Hay delivery request form for Farmers Direct Hay and Feed. Customer types name, phone, zip, bale type and how many bales. They see the delivery fee right away, and the request gets saved to Supabase so the store can call them back.

Stack: Next.js 16 (app router, server actions), TypeScript, Tailwind, Supabase, Vitest.

## Delivery rules

From https://farmersdirecthay.com/delivery

- Distance is road miles from the store, from a hardcoded zip list in `lib/delivery.ts`. No map API.
- Zone 1: 0-25 miles, $40. Min 10 three-string or 15 two-string bales.
- Zone 2: over 25 up to 40 miles, $55. Min 25 three-string or 40 two-string bales.
- Over 40 miles: no fee, "call for a custom quote".
- Unknown zip: don't guess, ask them to call the store.
- Under the minimum: show how many more bales they need, and mention store pickup has no minimum. These don't get saved.
- Minimum is for the one bale type they picked.

Boundary: exactly 25 miles is zone 1, exactly 40 is zone 2. It's one constant, `ZONE_UPPER_BOUNDS_ARE_INCLUSIVE`. Still waiting on the client to confirm, so don't hardcode `<=` anywhere else.

The zips are real but the miles are made up. Don't treat them as real distances.

## Supabase / RLS

- `delivery_requests` has RLS on.
- anon can only insert. No select, so never call `.select()` after the insert, it will fail.
- Staff can read. Staff = logged in user with `app_metadata.role = 'staff'`. Don't use `user_metadata`, users can edit that themselves.
- Nobody can update or delete.
- The fees are also in a check constraint in the migration. If fees change, change both.

## Rules for the code

- `lib/delivery.ts` and `lib/validation.ts` stay pure. No React, Next or Supabase in there.
- Always recalculate the fee on the server. Don't trust anything the browser sends.
- Money is whole dollars as integers. No floats.
- If you change a rule, update the tests too.
- Only the anon key. No service role key in the app. Don't read or print `.env` files.

## Commands

```
npm run dev
npm test
npm run typecheck
npm run lint
```

Run test, typecheck and lint before you call something done.

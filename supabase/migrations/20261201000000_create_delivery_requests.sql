-- anon: insert only. staff (app_metadata.role = 'staff'): select only.
-- nobody can update or delete.

create table public.delivery_requests (
  id           uuid        primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  name         text        not null check (char_length(btrim(name)) between 1 and 100),
  phone        text        not null check (phone ~ '^[2-9][0-9]{2}[2-9][0-9]{6}$'),
  zip          text        not null check (zip ~ '^[0-9]{5}$'),
  bale_type    text        not null check (bale_type in ('2-string', '3-string')),
  bales        integer     not null check (bales > 0),
  zone         smallint,
  fee          integer, -- whole dollars
  -- below_minimum is never saved
  quote_status text        not null check (quote_status in ('ok', 'custom_quote', 'unknown_zip')),

  -- same fees as lib/delivery.ts, update both if they change
  constraint delivery_requests_zone_fee_check check (
       (zone is null and fee is null)
    or (zone = 1 and fee = 40)
    or (zone = 2 and fee = 55)
  ),
  constraint delivery_requests_status_zone_check check (
       (quote_status = 'ok' and zone is not null)
    or (quote_status in ('custom_quote', 'unknown_zip') and zone is null)
  )
);

create index delivery_requests_created_at_idx on public.delivery_requests (created_at desc);

alter table public.delivery_requests enable row level security;

-- supabase grants everything by default, so start clean
revoke all on table public.delivery_requests from anon, authenticated;

grant insert (name, phone, zip, bale_type, bales, zone, fee, quote_status)
  on table public.delivery_requests to anon;

grant select on table public.delivery_requests to authenticated;

create policy "Public can submit delivery requests"
  on public.delivery_requests
  for insert
  to anon
  with check (true);

create policy "Staff can read delivery requests"
  on public.delivery_requests
  for select
  to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'staff');

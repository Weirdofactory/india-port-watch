-- India Port Watch: independent Supabase project schema
-- Run only in the NEW India Port Watch Supabase project.
create extension if not exists pgcrypto;

create table if not exists public.ports (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  state text not null,
  coast text not null check (coast in ('West','East','Island')),
  latitude double precision not null,
  longitude double precision not null,
  classification text not null default 'Non-major',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.vessel_positions (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'demo',
  provider_vessel_id text,
  vessel_name text not null,
  imo text,
  mmsi text,
  vessel_type text,
  latitude double precision not null,
  longitude double precision not null,
  speed_knots numeric,
  heading numeric,
  destination text,
  navigational_status text,
  observed_at timestamptz not null,
  is_demo boolean not null default false,
  raw_payload jsonb,
  created_at timestamptz not null default now()
);
create index if not exists vessel_positions_observed_at_idx on public.vessel_positions(observed_at desc);
create index if not exists vessel_positions_imo_idx on public.vessel_positions(imo);

create table if not exists public.port_calls (
  id uuid primary key default gen_random_uuid(),
  port_id uuid references public.ports(id) on delete set null,
  vessel_name text not null,
  imo text,
  call_status text not null check (call_status in ('expected','arrived','berthed','departed','cancelled')),
  eta timestamptz,
  ata timestamptz,
  etd timestamptz,
  atd timestamptz,
  berth text,
  source text not null default 'manual',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists port_calls_port_eta_idx on public.port_calls(port_id, eta);

create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'operator' check (role in ('admin','operator','viewer')),
  created_at timestamptz not null default now()
);

alter table public.ports enable row level security;
alter table public.vessel_positions enable row level security;
alter table public.port_calls enable row level security;
alter table public.user_profiles enable row level security;

-- Authenticated users can read the common port master.
drop policy if exists "Authenticated users read ports" on public.ports;
create policy "Authenticated users read ports" on public.ports
for select to authenticated using (true);

-- Initial single-owner deployment: authenticated operators can read maritime records.
-- Write permissions are intentionally restricted to admins in a later role-management migration.
drop policy if exists "Authenticated users read vessel positions" on public.vessel_positions;
create policy "Authenticated users read vessel positions" on public.vessel_positions
for select to authenticated using (true);

drop policy if exists "Authenticated users read port calls" on public.port_calls;
create policy "Authenticated users read port calls" on public.port_calls
for select to authenticated using (true);

drop policy if exists "Users read own profile" on public.user_profiles;
create policy "Users read own profile" on public.user_profiles
for select to authenticated using ((select auth.uid()) = user_id);

-- No anon policies: the public website cannot read the database without signing in.
-- Do not expose service_role/secret keys in config.js or browser code.

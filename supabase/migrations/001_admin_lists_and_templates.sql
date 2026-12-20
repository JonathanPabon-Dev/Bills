-- Stage 5a: per-user catalogs and recurring bill templates.
-- Idempotent: safe to run more than once in the Supabase SQL editor.
-- Every row belongs to the signed-in user (auth.uid()); there is no shared
-- catalog and no admin role. Initial catalogs are seeded per user by the app
-- the first time that user opens it with an empty catalog table.

create table if not exists public.catalogs (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('billName', 'paymentMethod')),
  value text not null,
  name text not null,
  "createdAt" timestamptz not null default now(),
  unique ("userId", kind, value)
);

create table if not exists public.bill_templates (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null default auth.uid() references auth.users(id) on delete cascade,
  "billName" text not null,
  description text,
  amount numeric(12, 2) not null check (amount >= 0),
  "dueDay" integer not null check ("dueDay" between 1 and 31),
  "paymentMethod" text,
  "isActive" boolean not null default true,
  "createdAt" timestamptz not null default now()
);

alter table public.catalogs enable row level security;
alter table public.bill_templates enable row level security;

-- Drop policies from previous versions (if any) before creating the per-user ones.
drop policy if exists "Catalogs are readable by everyone" on public.catalogs;
drop policy if exists "Catalogs are manageable by authenticated users" on public.catalogs;
drop policy if exists "Users manage own catalogs" on public.catalogs;
create policy "Users manage own catalogs"
  on public.catalogs
  for all
  to authenticated
  using (auth.uid() = "userId")
  with check (auth.uid() = "userId");

drop policy if exists "Templates are readable by everyone" on public.bill_templates;
drop policy if exists "Templates are manageable by authenticated users" on public.bill_templates;
drop policy if exists "Users manage own templates" on public.bill_templates;
create policy "Users manage own templates"
  on public.bill_templates
  for all
  to authenticated
  using (auth.uid() = "userId")
  with check (auth.uid() = "userId");

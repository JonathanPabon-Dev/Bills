-- Stage 6: real Web Push with the app closed.
-- Part 1/2: subscription storage and server-side dedupe log.
-- Idempotent: safe to run more than once in the Supabase SQL editor.

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null default auth.uid() references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  timezone text,
  lang text not null default 'es',
  "userAgent" text,
  "createdAt" timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;

drop policy if exists "Users manage own push subscriptions" on public.push_subscriptions;
create policy "Users manage own push subscriptions"
  on public.push_subscriptions
  for all
  using (auth.uid() = "userId")
  with check (auth.uid() = "userId");

-- One row per (user, bill, day, channel): the Edge Function inserts after a
-- successful send, so the daily cron never notifies the same bill twice.
-- Writes use the service role key (RLS is bypassed for it); end users get
-- read-only access for observability.
create table if not exists public.notification_log (
  id uuid primary key default gen_random_uuid(),
  "userId" uuid not null,
  "billId" uuid not null references public.bills(id) on delete cascade,
  day date not null,
  channel text not null default 'web-push',
  status text not null,
  "createdAt" timestamptz not null default now(),
  unique ("userId", "billId", day, channel)
);

alter table public.notification_log enable row level security;

drop policy if exists "Users read own notification log" on public.notification_log;
create policy "Users read own notification log"
  on public.notification_log
  for select
  using (auth.uid() = "userId");

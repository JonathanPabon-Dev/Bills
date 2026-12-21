-- Stage 5b: idempotent recurring template generation.
-- Idempotent: safe to run more than once in the Supabase SQL editor.

alter table public.bills
  add column if not exists "templateId" uuid references public.bill_templates(id) on delete set null;

alter table public.bills
  add column if not exists "period" text;

create unique index if not exists bills_template_period_unique
  on public.bills ("templateId", "period")
  where "templateId" is not null;

-- Stage 6: unique bill name per user and period (YYYY-MM).
-- Idempotent: safe to run more than once in the Supabase SQL editor.
--
-- IMPORTANT: this index fails to create if the table already holds duplicate
-- rows (same user, same period, same bill name). Find them with (this works
-- both before and after the period backfill below, because it groups by the
-- deadline month directly):
--
--   select "userId", left("paymentDeadline"::text, 7) as mes, "billName", count(*)
--   from public.bills
--   where "paymentDeadline" is not null and "billName" is not null
--   group by 1, 2, 3
--   having count(*) > 1;
--
-- Delete or rename the extra rows first, then run this script.

-- Legacy "Otro" records keep their real name in the description while
-- "billName" holds the placeholder. Normalize them so the uniqueness rule
-- applies to their real name (the app does the same on new records).
update public.bills
  set "billName" = btrim("description")
  where "billName" = 'Otro'
    and btrim(coalesce("description", '')) <> '';

-- Fallback for "Otro" rows without a usable description: unique name per row.
update public.bills
  set "billName" = 'Otro-' || replace("id"::text, '-', '')
  where "billName" = 'Otro';

-- Backfill the period of manual records from their deadline (YYYY-MM), so the
-- rule covers records created by hand, not only template-generated ones.
update public.bills
  set "period" = to_char("paymentDeadline", 'YYYY-MM')
  where "period" is null
    and "paymentDeadline" is not null;

-- Hard guarantee: no user can end up with two bills of the same name in the
-- same month. Non-partial unique index: ON CONFLICT cannot infer a partial
-- index's WHERE (PostgREST can't repeat it), so the upsert needs this target;
-- NULLS DISTINCT keeps rows without period conflict-free.
drop index if exists bills_user_period_name_unique;
create unique index if not exists bills_user_period_name_unique on public.bills ("user_id", "period", "billName");

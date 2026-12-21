-- Stage 2 (period card filters): server-side status filter with real pagination.
-- Status is derived from the bill data (not stored):
--   paid    -> amount > 0 and totalPaid >= amount
--   overdue -> not paid and paymentDeadline < p_today
--   pending -> everything else (includes partial payments)
-- Runs as security invoker (default), so existing RLS policies on bills apply.

create or replace function public.get_bills_page(
  p_status text default null,
  p_bill_name text default null,
  p_deadline_since date default null,
  p_deadline_until date default null,
  p_today date default current_date,
  p_page integer default 1,
  p_page_size integer default 10
)
returns jsonb
language sql
stable
as $$
  with base as (
    select b.*,
      case
        when coalesce(b.amount, 0) > 0
          and coalesce(b."totalPaid", 0) >= b.amount then 'paid'
        when b."paymentDeadline" is not null
          and b."paymentDeadline"::date < p_today then 'overdue'
        else 'pending'
      end as computed_status
    from public.bills b
    where (p_bill_name is null or p_bill_name = '' or b."billName" = p_bill_name)
      and (p_deadline_since is null or b."paymentDeadline"::date >= p_deadline_since)
      and (p_deadline_until is null or b."paymentDeadline"::date <= p_deadline_until)
  ),
  filtered as (
    select *
    from base
    where p_status is null
      or p_status = ''
      or (p_status = 'paid' and computed_status = 'paid')
      or (p_status = 'pending' and computed_status = 'pending')
      or (p_status = 'overdue' and computed_status = 'overdue')
  ),
  page_rows as (
    select *
    from filtered
    order by "paymentDeadline" desc, id
    limit greatest(coalesce(p_page_size, 10), 1)
    offset greatest(coalesce(p_page, 1) - 1, 0) * greatest(coalesce(p_page_size, 10), 1)
  )
  select jsonb_build_object(
    'data', coalesce(
      (
        select jsonb_agg(to_jsonb(r) - 'computed_status')
        from (
          select * from page_rows
          order by "paymentDeadline" desc, id
        ) r
      ),
      '[]'::jsonb
    ),
    'count', (select count(*)::int from filtered)
  );
$$;

grant execute on function public.get_bills_page(
  text, text, date, date, date, integer, integer
) to anon, authenticated;

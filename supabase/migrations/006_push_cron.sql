-- Stage 6: real Web Push with the app closed.
-- Part 2/2: daily cron that calls the send-due-reminders Edge Function.
-- Idempotent: safe to run more than once.
--
-- Prerequisites (run before this script):
--   1. Deploy the function: supabase functions deploy send-due-reminders
--   2. Set the VAPID secrets for the function:
--        supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:you@example.com
--   3. Store once in the vault (SQL editor), replacing the placeholders:
--        select vault.create_secret('<project-ref>.supabase.co', 'project_url');
--        select vault.create_secret('<your service_role key>', 'service_role_key');
--
-- Schedule: 13:00 UTC every day (08:00 in UTC-3 / Argentina). Change the
-- cron string in cron.schedule below if you want a different hour.

create extension if not exists pg_cron;
create extension if not exists pg_net;

do $$
declare
  has_secrets boolean;
begin
  select count(*) = 2 into has_secrets
  from vault.decrypted_secrets
  where name in ('project_url', 'service_role_key');

  if not has_secrets then
    raise notice 'Skipped: create vault secrets project_url and service_role_key first (see comments above)';
    return;
  end if;

  begin
    perform cron.unschedule('send-due-reminders-daily');
  exception
    when others then null;  -- fresh install: the job does not exist yet
  end;
  perform cron.schedule(
    'send-due-reminders-daily',
    '0 13 * * *',
    $cron$
      select net.http_post(
        url := 'https://' || (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
                 || '/functions/v1/send-due-reminders',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key')
        ),
        body := '{}'::jsonb
      );
    $cron$
  );
end $$;

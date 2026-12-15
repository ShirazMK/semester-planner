-- Runs the studip-sync Edge Function every 30 minutes.
--
-- Before running this once in the Supabase SQL Editor:
--   1. Deploy the function:   supabase functions deploy studip-sync --no-verify-jwt
--   2. Set its secret:        supabase secrets set CRON_SECRET=<a long random string>
--   3. Dashboard → Database → Extensions: enable pg_cron and pg_net
--   4. Replace the two placeholders below. The secret is kept in Supabase Vault,
--      so it is not stored in plain text in the cron job.

select vault.create_secret('https://<project-ref>.supabase.co', 'studip_sync_project_url');
select vault.create_secret('<the same CRON_SECRET>', 'studip_sync_cron_secret');

select cron.unschedule('studip-sync')
where exists (select 1 from cron.job where jobname = 'studip-sync');

select cron.schedule(
  'studip-sync',
  '*/30 * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'studip_sync_project_url')
      || '/functions/v1/studip-sync',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'studip_sync_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  $$
);

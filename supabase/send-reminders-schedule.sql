-- Runs the send-reminders Edge Function every hour (#60). The function itself
-- waits until 9:00 Braunschweig time before sending anything.
--
-- Before running this once in the Supabase SQL Editor:
--   1. Run supabase/studip-sync-schedule.sql first: this reuses its two Vault
--      secrets (the project URL and the CRON_SECRET).
--   2. Create VAPID keys:     npx web-push generate-vapid-keys
--   3. Deploy the function:   supabase functions deploy send-reminders --no-verify-jwt
--   4. Set its secrets:       supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:...
--   5. Give the planner the public key: VITE_VAPID_PUBLIC_KEY in .env.local and
--      as a repository variable for the live site.

select cron.unschedule('send-reminders')
where exists (select 1 from cron.job where jobname = 'send-reminders');

select cron.schedule(
  'send-reminders',
  '5 * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'studip_sync_project_url')
      || '/functions/v1/send-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'studip_sync_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  $$
);

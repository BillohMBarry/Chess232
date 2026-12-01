-- Schedule serial batched Chess.com synchronization via Supabase pg_cron + pg_net + Vault
-- Prerequisites (run once in Supabase SQL Editor before activating):
--   SELECT vault.create_secret('https://<your-project-ref>.supabase.co', 'chess232_project_url');
--   SELECT vault.create_secret('<your-supabase-secret-key>', 'chess232_sync_secret_key');

create extension if not exists pg_cron with schema extensions;
create extension if not exists pg_net with schema extensions;

-- Replace any existing schedule cleanly
do $$
begin
  if exists (select 1 from cron.job where jobname = 'chess232-sync-chesscom-players') then
    perform cron.unschedule('chess232-sync-chesscom-players');
  end if;
end
$$;

-- Trigger the sync-chesscom-players Edge Function every 15 minutes
-- (20 stalest verified players per run = up to 960 players refreshed every 12 hours serially)
select cron.schedule(
  'chess232-sync-chesscom-players',
  '*/15 * * * *',
  $$
  select
    net.http_post(
      url := (
        select decrypted_secret
        from vault.decrypted_secrets
        where name = 'chess232_project_url'
      ) || '/functions/v1/sync-chesscom-players',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'apikey', (
          select decrypted_secret
          from vault.decrypted_secrets
          where name = 'chess232_sync_secret_key'
        ),
        'Authorization', 'Bearer ' || (
          select decrypted_secret
          from vault.decrypted_secrets
          where name = 'chess232_sync_secret_key'
        )
      ),
      body := jsonb_build_object(
        'triggerSource', 'pg_cron',
        'batchSize', 20
      )
    ) as request_id;
  $$
);

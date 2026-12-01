# Chess232 Supabase Setup Guide

## 1. Enable Clerk Third-Party Auth
1. In **Clerk Dashboard** → **Integrations**, activate the **Supabase** integration and copy your Clerk Domain.
2. In **Supabase Dashboard** → **Authentication** → **Sign In / Providers**, add **Clerk** and paste your Clerk Domain.

## 2. Apply Database Migrations
Push the migrations in `supabase/migrations/`:
- `20261129203000_create_chess232_core_schema.sql` — Tables, indexes, `national_leaderboard_view`, and RLS policies.
- `20261129203100_schedule_chesscom_sync_cron.sql` — `pg_cron` + `pg_net` 15-minute schedule.
- `20261130210000_add_verification_challenge_attempt_tracking.sql` — Server-side verification attempt counts, cooldown timestamps, and active-claim indexes on `verification_challenges`.

Before running the cron migration, store your project URL and secret key in Supabase Vault via the SQL Editor:
```sql
SELECT vault.create_secret('https://<your-project-ref>.supabase.co', 'chess232_project_url');
SELECT vault.create_secret('<your-supabase-secret-key>', 'chess232_sync_secret_key');
```

## 3. Deploy the Serial Sync Edge Function
```bash
supabase secrets set CHESSCOM_USER_AGENT="Chess232/1.0 (contact@chess232.sl)"
supabase functions deploy sync-chesscom-players --no-verify-jwt
```

## 4. Verify Security Advisors
Run `supabase db advisors` (or Supabase Dashboard → Advisors) to verify RLS and index recommendations after applying migrations.

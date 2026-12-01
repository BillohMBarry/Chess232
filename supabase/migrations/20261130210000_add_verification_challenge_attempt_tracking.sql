-- Add server-side verification attempt and cooldown tracking columns to public.verification_challenges
-- Follows Supabase Postgres best practices:
-- - timestamptz for timezone-aware timestamps
-- - idempotent DO block for constraint creation
-- - targeted composite and partial indexes for rate-limit and active-claim queries

alter table public.verification_challenges
  add column if not exists attempt_count integer not null default 0,
  add column if not exists last_attempt_at timestamptz,
  add column if not exists last_observed_location text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'verification_challenges_attempt_count_non_negative'
      and conrelid = 'public.verification_challenges'::regclass
  ) then
    alter table public.verification_challenges
      add constraint verification_challenges_attempt_count_non_negative
      check (attempt_count >= 0);
  end if;
end $$;

create index if not exists verification_challenges_clerk_created_idx
  on public.verification_challenges (clerk_user_id, created_at desc);

create index if not exists verification_challenges_pending_username_idx
  on public.verification_challenges (chesscom_username, expires_at desc)
  where challenge_status = 'pending';

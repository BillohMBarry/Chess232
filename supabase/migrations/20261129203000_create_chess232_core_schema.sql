-- Chess232 Core PostgreSQL Schema (Phase 1 MVP, extensible for Phase 2)
-- Follows Supabase Postgres best practices:
-- - bigint generated always as identity primary keys
-- - timestamptz for all timestamps
-- - RLS enabled on every public table with (select auth.jwt() ->> 'sub') InitPlan caching
-- - security_invoker = true on public views

-- ============================================================================
-- 1. Helper trigger for updated_at timestamps
-- ============================================================================
create or replace function public.update_modified_timestamp()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ============================================================================
-- 2. Players table
-- ============================================================================
create table if not exists public.players (
  id bigint generated always as identity primary key,
  clerk_user_id text not null unique,
  chesscom_username text not null unique
    check (
      chesscom_username = lower(chesscom_username)
      and chesscom_username ~ '^[a-z0-9_-]{3,25}$'
    ),
  chesscom_display_username text not null,
  full_name text not null check (char_length(trim(full_name)) between 2 and 80),
  city text not null check (char_length(trim(city)) between 2 and 80),
  region_type text not null check (region_type in ('sierra_leone', 'diaspora')),
  avatar_url text,
  chesscom_profile_url text not null,
  chesscom_title text,
  account_status text not null default 'pending_verification'
    check (account_status in ('pending_verification', 'verified', 'suspended')),
  verification_method text
    check (verification_method is null or verification_method in ('location_code', 'admin_manual')),
  verified_at timestamptz,
  chesscom_joined_at timestamptz,
  last_synced_at timestamptz,
  profile_etag text,
  stats_etag text,
  last_manual_sync_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger players_set_updated_at
  before update on public.players
  for each row
  execute function public.update_modified_timestamp();

-- Indexes for RLS lookups, public filtering, and serial background sync scheduling
create index if not exists players_clerk_user_id_idx
  on public.players (clerk_user_id);

create index if not exists players_verified_region_idx
  on public.players (account_status, region_type, chesscom_username);

create index if not exists players_verified_last_synced_idx
  on public.players (last_synced_at asc nulls first)
  where account_status = 'verified';

-- ============================================================================
-- 3. Player ratings per time control (Rapid, Blitz, Bullet)
-- ============================================================================
create table if not exists public.player_ratings (
  id bigint generated always as identity primary key,
  player_id bigint not null references public.players (id) on delete cascade,
  time_control text not null check (time_control in ('rapid', 'blitz', 'bullet')),
  current_rating integer check (current_rating is null or current_rating between 100 and 4000),
  peak_rating integer check (peak_rating is null or peak_rating between 100 and 4000),
  rating_change_7d integer not null default 0,
  wins_count integer not null default 0 check (wins_count >= 0),
  draws_count integer not null default 0 check (draws_count >= 0),
  losses_count integer not null default 0 check (losses_count >= 0),
  total_games_count integer not null default 0 check (total_games_count >= 0),
  games_last_30_days integer not null default 0 check (games_last_30_days >= 0),
  current_win_streak integer not null default 0 check (current_win_streak >= 0),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (player_id, time_control)
);

create trigger player_ratings_set_updated_at
  before update on public.player_ratings
  for each row
  execute function public.update_modified_timestamp();

create index if not exists player_ratings_player_id_idx
  on public.player_ratings (player_id);

create index if not exists player_ratings_leaderboard_idx
  on public.player_ratings (time_control, current_rating desc nulls last, total_games_count desc, player_id);

-- ============================================================================
-- 4. Imported Chess.com games
-- ============================================================================
create table if not exists public.player_games (
  id bigint generated always as identity primary key,
  player_id bigint not null references public.players (id) on delete cascade,
  chesscom_game_url text not null,
  time_control text not null check (time_control in ('rapid', 'blitz', 'bullet')),
  time_class_detail text not null,
  player_color text not null check (player_color in ('white', 'black')),
  opponent_username text not null,
  opponent_rating integer,
  player_rating_after integer,
  rating_delta integer,
  game_result text not null check (game_result in ('win', 'draw', 'loss')),
  played_at timestamptz not null,
  created_at timestamptz not null default timezone('utc', now()),
  unique (player_id, chesscom_game_url)
);

create index if not exists player_games_player_played_idx
  on public.player_games (player_id, played_at desc);

create index if not exists player_games_player_control_played_idx
  on public.player_games (player_id, time_control, played_at desc);

-- ============================================================================
-- 5. Daily rating snapshots for progression charts (7d, 30d, 90d, All time)
-- ============================================================================
create table if not exists public.rating_snapshots (
  id bigint generated always as identity primary key,
  player_id bigint not null references public.players (id) on delete cascade,
  time_control text not null check (time_control in ('rapid', 'blitz', 'bullet')),
  snapshot_date date not null,
  rating integer not null check (rating between 100 and 4000),
  created_at timestamptz not null default timezone('utc', now()),
  unique (player_id, time_control, snapshot_date)
);

create index if not exists rating_snapshots_player_control_date_idx
  on public.rating_snapshots (player_id, time_control, snapshot_date asc);

-- ============================================================================
-- 6. Verification challenges (Chess.com Location field temporary codes)
-- ============================================================================
create table if not exists public.verification_challenges (
  id bigint generated always as identity primary key,
  clerk_user_id text not null,
  chesscom_username text not null
    check (chesscom_username = lower(chesscom_username)),
  verification_code text not null,
  challenge_status text not null default 'pending'
    check (challenge_status in ('pending', 'verified', 'expired', 'superseded')),
  expires_at timestamptz not null,
  verified_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists verification_challenges_clerk_status_idx
  on public.verification_challenges (clerk_user_id, challenge_status, created_at desc);

-- ============================================================================
-- 7. Synchronization audit logs
-- ============================================================================
create table if not exists public.sync_logs (
  id bigint generated always as identity primary key,
  trigger_source text not null
    check (trigger_source in ('pg_cron', 'onboarding', 'manual_player', 'admin_manual')),
  run_status text not null
    check (run_status in ('success', 'partial', 'failed')),
  players_processed_count integer not null default 0 check (players_processed_count >= 0),
  players_updated_count integer not null default 0 check (players_updated_count >= 0),
  games_imported_count integer not null default 0 check (games_imported_count >= 0),
  error_count integer not null default 0 check (error_count >= 0),
  error_summary text,
  started_at timestamptz not null default timezone('utc', now()),
  completed_at timestamptz
);

create index if not exists sync_logs_completed_idx
  on public.sync_logs (completed_at desc nulls last)
  where run_status in ('success', 'partial');

-- ============================================================================
-- 8. National Leaderboard View (security_invoker = true so RLS is enforced)
-- ============================================================================
create or replace view public.national_leaderboard_view
with (security_invoker = true) as
select
  players.id as player_id,
  dense_rank() over (
    partition by player_ratings.time_control
    order by player_ratings.current_rating desc, player_ratings.total_games_count desc, players.id asc
  )::integer as national_rank,
  players.full_name,
  players.chesscom_username,
  players.chesscom_display_username,
  players.city,
  players.region_type,
  players.avatar_url,
  players.chesscom_title,
  player_ratings.time_control,
  player_ratings.current_rating,
  player_ratings.peak_rating,
  player_ratings.rating_change_7d,
  player_ratings.wins_count,
  player_ratings.draws_count,
  player_ratings.losses_count,
  player_ratings.total_games_count,
  player_ratings.games_last_30_days,
  player_ratings.current_win_streak,
  case
    when player_ratings.total_games_count > 0
      then round((player_ratings.wins_count::numeric / player_ratings.total_games_count::numeric) * 100, 1)
    else 0.0
  end as win_percentage,
  players.last_synced_at
from public.players
inner join public.player_ratings
  on player_ratings.player_id = players.id
where players.account_status = 'verified'
  and player_ratings.current_rating is not null;

-- ============================================================================
-- 9. Row-Level Security (RLS) & Explicit Grants
-- ============================================================================
alter table public.players enable row level security;
alter table public.player_ratings enable row level security;
alter table public.player_games enable row level security;
alter table public.rating_snapshots enable row level security;
alter table public.verification_challenges enable row level security;
alter table public.sync_logs enable row level security;

-- Public read access to verified players
create policy "Public can view verified players"
  on public.players
  for select
  to anon, authenticated
  using (account_status = 'verified');

-- Signed-in Clerk users can read their own player record even while pending verification
create policy "Authenticated users can view their own player record"
  on public.players
  for select
  to authenticated
  using ((select auth.jwt() ->> 'sub') = clerk_user_id);

-- Public read access to ratings of verified players
create policy "Public can view ratings of verified players"
  on public.player_ratings
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.players
      where public.players.id = public.player_ratings.player_id
        and public.players.account_status = 'verified'
    )
  );

-- Public read access to imported games of verified players
create policy "Public can view imported games of verified players"
  on public.player_games
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.players
      where public.players.id = public.player_games.player_id
        and public.players.account_status = 'verified'
    )
  );

-- Public read access to rating history snapshots of verified players
create policy "Public can view rating snapshots of verified players"
  on public.rating_snapshots
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.players
      where public.players.id = public.rating_snapshots.player_id
        and public.players.account_status = 'verified'
    )
  );

-- Only the owning Clerk user can view their verification challenges
create policy "Authenticated users can view their own verification challenges"
  on public.verification_challenges
  for select
  to authenticated
  using ((select auth.jwt() ->> 'sub') = clerk_user_id);

-- Public read access to completed sync logs for displaying "Last synced" timestamps
create policy "Public can view completed sync log timestamps"
  on public.sync_logs
  for select
  to anon, authenticated
  using (run_status in ('success', 'partial'));

-- Explicit read-only Data API grants (all mutations run via server-side Route Handlers / Edge Functions)
grant select on public.players to anon, authenticated;
grant select on public.player_ratings to anon, authenticated;
grant select on public.player_games to anon, authenticated;
grant select on public.rating_snapshots to anon, authenticated;
grant select on public.sync_logs to anon, authenticated;
grant select on public.national_leaderboard_view to anon, authenticated;
grant select on public.verification_challenges to authenticated;

-- Create match_result enum
create type public.match_result as enum ('win', 'loss');

-- Create match_players table
create table public.match_players (
  id uuid default uuid_generate_v4() primary key,
  match_id uuid references public.matches(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  team public.team_enum not null,
  result public.match_result not null,
  was_serraded boolean default false not null,
  escaped_serra boolean default false not null,
  points_contributed integer default 0 not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (match_id, user_id)
);

-- Create user_achievements table
create table public.user_achievements (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  achievement_key text not null,
  unlocked_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (user_id, achievement_key)
);

-- Enable RLS
alter table public.match_players enable row level security;
alter table public.user_achievements enable row level security;

-- Indexes
create index idx_match_players_match_id on public.match_players(match_id);
create index idx_match_players_user_id on public.match_players(user_id);
create index idx_user_achievements_user_id on public.user_achievements(user_id);

-- Policies
-- Users can read their own match statistics
create policy "Users can view their own match stats"
  on public.match_players for select
  to authenticated
  using (auth.uid() = user_id);

-- Users can read their own achievements
create policy "Users can view their own achievements"
  on public.user_achievements for select
  to authenticated
  using (auth.uid() = user_id);

-- Service role will handle inserts (no public insert policies)

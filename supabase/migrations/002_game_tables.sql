-- Define Enums
create type public.game_mode as enum ('1v1', '2v2', '4v4');
create type public.room_status as enum ('waiting', 'playing', 'finished');
create type public.team_enum as enum ('A', 'B');

-- Create Rooms Table
create table public.rooms (
  id uuid default uuid_generate_v4() primary key,
  code varchar(6) not null unique,
  mode public.game_mode not null,
  status public.room_status default 'waiting'::public.room_status not null,
  created_by uuid references public.profiles(id) on delete cascade not null,
  trump_suit varchar(10),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  started_at timestamp with time zone,
  finished_at timestamp with time zone
);

-- Create Room Players Table
create table public.room_players (
  id uuid default uuid_generate_v4() primary key,
  room_id uuid references public.rooms(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade,
  seat_index integer not null check (seat_index >= 0 and seat_index < 8),
  team public.team_enum not null,
  is_ready boolean default false not null,
  is_bot boolean default false not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (room_id, user_id),
  unique (room_id, seat_index)
);

-- Create Game State Table (Only accessed by edge functions/backend)
create table public.game_state (
  id uuid default uuid_generate_v4() primary key,
  room_id uuid references public.rooms(id) on delete cascade not null unique,
  state jsonb not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create Matches Table (History)
create table public.matches (
  id uuid default uuid_generate_v4() primary key,
  room_id uuid references public.rooms(id) on delete set null,
  winner_team public.team_enum not null,
  loser_team public.team_enum not null,
  score_a integer not null default 0,
  score_b integer not null default 0,
  duration_seconds integer not null default 0,
  finished_at timestamp with time zone default timezone('utc'::text, now()) not null
);


-- Indexes
create index idx_rooms_code on public.rooms(code);
create index idx_rooms_status on public.rooms(status);
create index idx_room_players_room_id on public.room_players(room_id);
create index idx_room_players_user_id on public.room_players(user_id);
create index idx_game_state_room_id on public.game_state(room_id);
create index idx_matches_room_id on public.matches(room_id);

-- Enable RLS
alter table public.rooms enable row level security;
alter table public.room_players enable row level security;
alter table public.game_state enable row level security;
alter table public.matches enable row level security;


-- Policies for 'rooms'
-- Everyone can read rooms
create policy "Rooms are viewable by everyone"
  on public.rooms for select
  using (true);

-- Authenticated users can create rooms
create policy "Authenticated users can create rooms"
  on public.rooms for insert
  to authenticated
  with check (auth.uid() = created_by);

-- Only the creator can update the room
create policy "Creator can update room"
  on public.rooms for update
  to authenticated
  using (auth.uid() = created_by);

-- Creator can delete room (optional but good practice)
create policy "Creator can delete room"
  on public.rooms for delete
  to authenticated
  using (auth.uid() = created_by);


-- Policies for 'room_players'
-- Everyone can view players in a room
create policy "Room players viewable by everyone"
  on public.room_players for select
  using (true);

-- Authenticated users can insert themselves into a room
create policy "Users can join rooms"
  on public.room_players for insert
  to authenticated
  with check (auth.uid() = user_id or is_bot = true);

-- Users can update their own status (e.g. is_ready) or the creator can update bots/others
create policy "Users update own status or creator manages room"
  on public.room_players for update
  to authenticated
  using (auth.uid() = user_id or exists (select 1 from public.rooms where id = room_id and created_by = auth.uid()));

-- Users can leave (delete themselves) or creator can kick
create policy "Users leave or creator kicks"
  on public.room_players for delete
  to authenticated
  using (auth.uid() = user_id or exists (select 1 from public.rooms where id = room_id and created_by = auth.uid()));


-- Policies for 'game_state'
-- NO DIRECT READ/WRITE FOR CLIENTS mapping to JSONB! 
-- Edge Functions / DB Webhooks bypass RLS based on service_role key.
-- We enforce this by having NO policies for 'public'/'authenticated' for read or write.


-- Policies for 'matches'
-- Everyone can view match history
create policy "Matches viewable by everyone"
  on public.matches for select
  using (true);

-- Only backend (service_role) can insert match history
-- We enforce this by NOT having insert/update/delete policies.

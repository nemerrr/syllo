-- Syllo Public API Keys
-- Run this in your Supabase SQL editor

create table if not exists api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  key_prefix text not null,       -- e.g. "syllo_live_AbCd" — shown in dashboard
  key_hash text not null unique,  -- SHA-256 of the full key, never stored in plain
  usage_count bigint default 0,
  daily_usage integer default 0,
  daily_reset_at timestamptz default now(),
  last_used_at timestamptz,
  is_active boolean default true,
  created_at timestamptz default now()
);

alter table api_keys enable row level security;

create policy "Users manage their own api keys"
  on api_keys
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index api_keys_user_id_idx on api_keys(user_id);
create index api_keys_hash_idx on api_keys(key_hash);

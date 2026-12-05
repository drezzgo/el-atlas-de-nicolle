create schema if not exists atlas;
revoke all on schema atlas from public;

create table if not exists atlas.expedition (
  id boolean primary key default true check (id),
  state jsonb not null check (jsonb_typeof(state) = 'object')
);

create table if not exists atlas.sessions (
  token_hash text primary key,
  subject text not null,
  role text not null check (role in ('admin', 'visitor')),
  expires_at timestamptz not null
);

create index if not exists sessions_expires_idx on atlas.sessions (expires_at);

create table if not exists atlas.rate_windows (
  id text primary key,
  started_at timestamptz not null,
  attempts integer not null check (attempts > 0)
);

alter table atlas.expedition enable row level security;
alter table atlas.sessions enable row level security;
alter table atlas.rate_windows enable row level security;

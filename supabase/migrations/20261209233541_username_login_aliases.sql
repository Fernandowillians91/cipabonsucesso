create table public.login_aliases (
  username text primary key
    check (
      username = lower(username)
      and username ~ '^[a-z0-9]+(\.[a-z0-9]+)+$'
    ),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.login_aliases enable row level security;

revoke all on table public.login_aliases from public, anon, authenticated;
grant select on table public.login_aliases to service_role;

comment on table public.login_aliases is
  'Server-only login alias mapping. Do not grant access to anon or authenticated roles.';

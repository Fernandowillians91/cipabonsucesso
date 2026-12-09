create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.branch_memberships (
  user_id uuid not null references auth.users(id) on delete cascade,
  branch_id uuid not null references public.branches(id) on delete cascade,
  role text not null default 'viewer' check (role in ('admin', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (user_id, branch_id)
);

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create or replace function private.is_branch_admin(target_branch_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.branch_memberships as membership
    where membership.branch_id = target_branch_id
      and membership.user_id = (select auth.uid())
      and membership.role = 'admin'
  );
$$;

create or replace function private.is_branch_member(target_branch_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.branch_memberships as membership
    where membership.branch_id = target_branch_id
      and membership.user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_branch_admin(uuid) from public, anon;
revoke all on function private.is_branch_member(uuid) from public, anon;
grant execute on function private.is_branch_admin(uuid) to authenticated;
grant execute on function private.is_branch_member(uuid) to authenticated;

create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  meeting_date date not null,
  topic text not null,
  participants integer not null default 0 check (participants >= 0),
  minutes text not null default '',
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null
);
create index if not exists meetings_branch_date_idx on public.meetings(branch_id, meeting_date desc);

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  name text not null,
  membership_type text not null check (membership_type in ('Titular', 'Suplente', 'Apoio técnico')),
  representation text check (representation in ('Representantes dos empregados', 'Representantes do empregador', 'Apoio técnico')),
  job_title text not null default '',
  area text not null default '',
  biography text not null default '',
  photo_path text,
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists members_branch_idx on public.members(branch_id);

create table if not exists public.action_plans (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  meeting_id uuid references public.meetings(id) on delete set null,
  description text not null,
  owner_name text not null default '',
  due_date date,
  period_label text not null default '',
  status text not null default 'Aberta' check (status in ('Aberta', 'Em acompanhamento', 'Concluída')),
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists action_plans_branch_status_idx on public.action_plans(branch_id, status);

create table if not exists public.highlights (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  kind text not null check (kind in ('banner', 'photo')),
  title text not null,
  description text not null default '',
  image_path text,
  position integer not null default 0,
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists highlights_branch_position_idx on public.highlights(branch_id, position);

create table if not exists public.safety_metrics (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null unique references public.branches(id) on delete cascade,
  last_accident_date date,
  record_days integer check (record_days is null or record_days >= 0),
  is_public boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  report_type text not null check (report_type in ('Condição de insegurança', 'Sugestão')),
  priority text not null default 'Normal' check (priority in ('Normal', 'Atenção', 'Urgente')),
  area text check (area is null or char_length(area) <= 120),
  description text not null check (char_length(description) between 5 and 5000),
  reporter_name text check (reporter_name is null or char_length(reporter_name) <= 120),
  status text not null default 'Novo',
  created_at timestamptz not null default now()
);
create index if not exists reports_branch_created_idx on public.reports(branch_id, created_at desc);

alter table public.branches enable row level security;
alter table public.branch_memberships enable row level security;
alter table public.meetings enable row level security;
alter table public.members enable row level security;
alter table public.action_plans enable row level security;
alter table public.highlights enable row level security;
alter table public.safety_metrics enable row level security;
alter table public.reports enable row level security;

create policy "Public can read active branches"
on public.branches for select to anon, authenticated
using (is_active = true);

create policy "Members can read assigned branches"
on public.branches for select to authenticated
using (private.is_branch_member(id));

create policy "Branch admins update branch details"
on public.branches for update to authenticated
using (private.is_branch_admin(id))
with check (private.is_branch_admin(id));

create policy "Users read their own branch memberships"
on public.branch_memberships for select to authenticated
using (user_id = (select auth.uid()) or private.is_branch_admin(branch_id));

create policy "Branch admins manage memberships"
on public.branch_memberships for all to authenticated
using (private.is_branch_admin(branch_id))
with check (private.is_branch_admin(branch_id));

create policy "Public reads published meetings"
on public.meetings for select to anon, authenticated
using (
  is_public = true
  and exists (select 1 from public.branches where id = branch_id and is_active = true)
);

create policy "Branch members read meetings"
on public.meetings for select to authenticated
using (private.is_branch_member(branch_id));

create policy "Branch admins manage meetings"
on public.meetings for all to authenticated
using (private.is_branch_admin(branch_id))
with check (private.is_branch_admin(branch_id));

create policy "Public reads published members"
on public.members for select to anon, authenticated
using (
  is_public = true
  and exists (select 1 from public.branches where id = branch_id and is_active = true)
);

create policy "Branch members read members"
on public.members for select to authenticated
using (private.is_branch_member(branch_id));

create policy "Branch admins manage members"
on public.members for all to authenticated
using (private.is_branch_admin(branch_id))
with check (private.is_branch_admin(branch_id));

create policy "Public reads published actions"
on public.action_plans for select to anon, authenticated
using (
  is_public = true
  and exists (select 1 from public.branches where id = branch_id and is_active = true)
);

create policy "Branch members read actions"
on public.action_plans for select to authenticated
using (private.is_branch_member(branch_id));

create policy "Branch admins manage action plans"
on public.action_plans for all to authenticated
using (private.is_branch_admin(branch_id))
with check (private.is_branch_admin(branch_id));

create policy "Public reads published highlights"
on public.highlights for select to anon, authenticated
using (
  is_public = true
  and exists (select 1 from public.branches where id = branch_id and is_active = true)
);

create policy "Branch members read highlights"
on public.highlights for select to authenticated
using (private.is_branch_member(branch_id));

create policy "Branch admins manage highlights"
on public.highlights for all to authenticated
using (private.is_branch_admin(branch_id))
with check (private.is_branch_admin(branch_id));

create policy "Public reads published safety metrics"
on public.safety_metrics for select to anon, authenticated
using (
  is_public = true
  and exists (select 1 from public.branches where id = branch_id and is_active = true)
);

create policy "Branch members read safety metrics"
on public.safety_metrics for select to authenticated
using (private.is_branch_member(branch_id));

create policy "Branch admins manage safety metrics"
on public.safety_metrics for all to authenticated
using (private.is_branch_admin(branch_id))
with check (private.is_branch_admin(branch_id));

create policy "Public can submit reports"
on public.reports for insert to anon, authenticated
with check (
  exists (select 1 from public.branches where id = branch_id and is_active = true)
);

create policy "Branch admins read and manage reports"
on public.reports for all to authenticated
using (private.is_branch_admin(branch_id))
with check (private.is_branch_admin(branch_id));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cipa-public-media', 'CIPA public media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Public can read published CIPA media"
on storage.objects for select to anon, authenticated
using (bucket_id = 'cipa-public-media');

create policy "Branch admins upload CIPA media"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'cipa-public-media'
  and private.is_branch_admin(((storage.foldername(name))[1])::uuid)
);

create policy "Branch admins update CIPA media"
on storage.objects for update to authenticated
using (
  bucket_id = 'cipa-public-media'
  and private.is_branch_admin(((storage.foldername(name))[1])::uuid)
)
with check (
  bucket_id = 'cipa-public-media'
  and private.is_branch_admin(((storage.foldername(name))[1])::uuid)
);

create policy "Branch admins delete CIPA media"
on storage.objects for delete to authenticated
using (
  bucket_id = 'cipa-public-media'
  and private.is_branch_admin(((storage.foldername(name))[1])::uuid)
);

-- RLS controla as linhas; estes GRANTs liberam apenas as operações usadas pela API.
grant usage on schema public to anon, authenticated;
grant select on public.branches, public.meetings, public.members, public.action_plans,
  public.highlights, public.safety_metrics to anon;
grant insert on public.reports to anon;
grant select, update on public.branches to authenticated;
grant select, insert, update, delete on public.branch_memberships, public.meetings,
  public.members, public.action_plans, public.highlights, public.safety_metrics,
  public.reports to authenticated;


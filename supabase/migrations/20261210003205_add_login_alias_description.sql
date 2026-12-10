alter table public.login_aliases
  add column if not exists description text not null default '';

update public.login_aliases
set description = 'Desenvolvedor'
where username = 'fernando.barbosa';


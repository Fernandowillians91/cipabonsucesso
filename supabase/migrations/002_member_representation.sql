-- Classifica os membros por representação e inclui apoio técnico.
-- Também atualiza as instalações que já executaram a migração inicial.
alter table public.members
  drop constraint if exists members_membership_type_check;

alter table public.members
  add constraint members_membership_type_check
  check (membership_type in ('Titular', 'Suplente', 'Apoio técnico'));

alter table public.members
  add column if not exists representation text;

alter table public.members
  drop constraint if exists members_representation_check;

alter table public.members
  add constraint members_representation_check
  check (representation is null or representation in ('Representantes dos empregados', 'Representantes do empregador', 'Apoio técnico'));

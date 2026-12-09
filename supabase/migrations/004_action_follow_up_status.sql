-- Acrescenta o estado usado para demandas que estão sendo acompanhadas.
alter table public.action_plans
  drop constraint if exists action_plans_status_check;

alter table public.action_plans
  add constraint action_plans_status_check
  check (status in ('Aberta', 'Em acompanhamento', 'Concluída'));

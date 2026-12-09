-- Permite informar períodos como "Outubro/2026" ou apenas "2026" sem inventar uma data.
alter table public.action_plans
  add column if not exists period_label text not null default '';

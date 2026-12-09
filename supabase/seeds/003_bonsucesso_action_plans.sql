-- Execute depois de criar a base com o slug 'bonsucesso'.
-- As sete ações foram informadas como realizadas e ficam públicas como concluídas.
with initial_actions (description, period_label) as (
  values
    ('Campanha de conscientização Outubro Rosa', 'Outubro/2026'),
    ('Desratização dos banheiros e vestiários', '2026'),
    ('Reforma da área externa de estacionamento de motocicletas', '2026'),
    ('Instalação de mola automática na porta do banheiro feminino', '2026'),
    ('Retirada de risco relacionado à energia', 'Outubro/2026'),
    ('Substituição de sete tampas sanitárias', '2026'),
    ('Retirada de vidro danificado do refeitório e solicitação de reposição', '2026')
)
insert into public.action_plans (
  branch_id, description, owner_name, due_date, period_label, status, is_public
)
select branch.id, initial_actions.description, '', null, initial_actions.period_label, 'Concluída', true
from public.branches as branch
cross join initial_actions
where branch.slug = 'bonsucesso'
  and not exists (
    select 1
    from public.action_plans as existing
    where existing.branch_id = branch.id
      and lower(existing.description) = lower(initial_actions.description)
  );

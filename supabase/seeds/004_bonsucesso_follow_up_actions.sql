-- Execute depois de criar a base com o slug 'bonsucesso'.
with follow_up_actions (description) as (
  values
    ('Adequação e melhoria dos banheiros femininos'),
    ('Disponibilização de três uniformes para colaboradores de campo'),
    ('Reforço na disponibilização e utilização dos EPIs'),
    ('Melhorias na sinalização viária em frente à base'),
    ('Implantação de caminho seguro para circulação'),
    ('Conservação e ampliação dos armários'),
    ('Melhorias na segurança do estacionamento'),
    ('Identificação e eliminação de possíveis focos de água parada')
)
insert into public.action_plans (
  branch_id, description, owner_name, due_date, period_label, status, is_public
)
select branch.id, follow_up_actions.description, '', null, '', 'Em acompanhamento', true
from public.branches as branch
cross join follow_up_actions
where branch.slug = 'bonsucesso'
  and not exists (
    select 1
    from public.action_plans as existing
    where existing.branch_id = branch.id
      and lower(existing.description) = lower(follow_up_actions.description)
  );

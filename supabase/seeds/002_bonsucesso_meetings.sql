-- Execute depois de criar a base com o slug 'bonsucesso'.
-- Os assuntos foram informados pela comissão; participantes ficam em zero,
-- que a interface apresenta como "não informado".
with initial_meetings (meeting_date, topic, minutes) as (
  values
    (
      date '2026-09-15',
      '1ª Reunião Ordinária',
      btrim($agenda$
• Padronização dos uniformes e identificação dos colaboradores de campo.
• Planejamento anual de campanhas de conscientização.
• Proposta de blitz de segurança nos veículos e equipes.
• Melhorias na sinalização e nos acessos da base.
• Avaliação das condições de segurança em escadas e guarda-corpos.
• Solicitação de melhorias no telhado e criação de caminhos seguros.
• Planejamento de simulado de emergência.
$agenda$, E' \n\r\t')
    ),
    (
      date '2026-10-02',
      '2ª Reunião Ordinária',
      btrim($agenda$
• Melhorias na área externa e estacionamento de motocicletas.
• Planejamento da campanha Outubro Rosa.
• Organização da campanha Novembro Azul.
• Identificação e eliminação de riscos relacionados à energia.
• Solicitação de reposição do vidro da janela do refeitório.
• Avaliação da necessidade de quebra-molas e sinalização na unidade.
• Verificação das condições dos uniformes e EPIs.
$agenda$, E' \n\r\t')
    ),
    (
      date '2026-11-10',
      '3ª Reunião Ordinária',
      btrim($agenda$
• Avaliação das condições dos banheiros e vestiários.
• Acompanhamento das melhorias realizadas na base.
• Campanhas Outubro Rosa e Novembro Azul.
• Reforço da utilização correta dos EPIs nas atividades de campo.
• Segurança nas atividades de repavimentação.
• Necessidade de ampliação e conservação dos armários.
• Melhorias na limpeza e organização dos espaços coletivos.
• Levantamento de pontos de água parada para prevenção contra mosquitos.
$agenda$, E' \n\r\t')
    )
)
insert into public.meetings (
  branch_id, meeting_date, topic, participants, minutes, is_public
)
select branch.id, initial_meetings.meeting_date, initial_meetings.topic, 0, initial_meetings.minutes, true
from public.branches as branch
cross join initial_meetings
where branch.slug = 'bonsucesso'
  and not exists (
    select 1
    from public.meetings as existing
    where existing.branch_id = branch.id
      and existing.meeting_date = initial_meetings.meeting_date
      and existing.topic = initial_meetings.topic
  );

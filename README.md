# CIPA Bonsucesso

Projeto-fonte para transformar o painel da CIPA em um site responsivo, com uma área pública e uma área administrativa protegida. Os dados são separados por base para permitir cadastrar outras unidades no mesmo sistema.

## O que já está preparado

- **Área pública:** destaques que alternam a cada 15 segundos com controle de pausa, quadro de dias sem acidente, reuniões, planos de ação, membros, reportes, créditos de autoria e um botão de QR Code para compartilhar a página da base. A página principal usa a base padrão; cada base ativa também pode ser aberta em `/bases/slug-da-base`.
- **Acesso:** visitantes consultam o conteúdo sem login. A área dos membros exige conta cadastrada. O perfil `viewer` consulta, `editor` altera os conteúdos da CIPA e `admin` também gerencia os acessos e a base.
- **Usuários:** administradores podem criar logins pela aba “Usuários e acessos” e revogar o acesso de membros por base. A conta mestre é protegida; o login só é desativado quando não resta vínculo com outra base.
- **Administração:** membros editores podem cadastrar, editar e excluir reuniões, planos, membros, destaques, indicadores e reportes. A troca de função e o gerenciamento de acesso continuam reservados aos administradores.
- **Membros de Bonsucesso:** os 23 nomes informados são carregados no protótipo e têm um script SQL próprio para a versão conectada ao banco. As listas são separadas por representação e titularidade; os cadastros podem ser editados.
- **Reuniões de 2026:** as três reuniões ordinárias de 15/09, 02/10 e 10/11 estão na demonstração e têm um script SQL de carga inicial. Os assuntos aparecem no histórico; participantes ficam como não informados.
- **Planos de ação:** as sete ações informadas aparecem como concluídas. O campo de período aceita rótulos como `Outubro/2026` e `2026` sem converter esses períodos em datas fictícias.
- **Demandas em acompanhamento:** oito melhorias foram adicionadas com status próprio e sem prazo inventado.
- **Banco de dados:** PostgreSQL do Supabase com tabelas e políticas RLS por base. Os registros podem ser marcados como públicos ou internos. A área administrativa permite alternar entre as bases associadas ao usuário.
- **Fotos:** upload de fotos dos membros e imagens dos destaques para o Storage.
- **Interface:** navegação própria para celular, desktop e telas intermediárias, com identidade verde e opção de modo claro/escuro salva no aparelho.

## Tecnologias

- Next.js e React para páginas, componentes e rotas do site.
- Supabase PostgreSQL, Auth e Storage para dados, login e imagens.
- GitHub para versionar o código.
- Vercel para publicação e atualização do site.

## Estrutura do projeto

- `src/app`: páginas, login, API e estilos gerais.
- `src/components`: elementos visuais e formulários reutilizáveis.
- `src/lib/data`: tipos e consultas públicas.
- `src/lib/supabase`: clientes de navegador, servidor e atualização de sessão.
- `supabase/migrations`: estrutura do banco e regras de acesso.
- `public/brand`: identidade visual utilizada pelo painel.

Os módulos administrativos compartilham componentes e seguem configurações por módulo em `src/components/admin-dashboard.tsx`. Para adicionar um módulo novo, crie a tabela e as políticas numa **nova migração SQL**, adicione a consulta pública quando necessário e registre os campos do módulo nessa configuração.

## Rodar localmente

1. Instale Node.js LTS.
2. Crie um projeto no Supabase.
3. Copie `.env.example` para `.env.local` e informe a URL e a chave publicável do Supabase. Para login por usuário e cadastro de contas, configure `SUPABASE_SECRET_KEY` somente no servidor.
4. No SQL Editor do Supabase, execute as migrações `supabase/migrations/001_initial_schema.sql`, `supabase/migrations/002_member_representation.sql`, `supabase/migrations/003_action_period_label.sql`, `supabase/migrations/004_action_follow_up_status.sql`, `supabase/migrations/20261209205221_branch_editor_role.sql`, `supabase/migrations/20261209233541_username_login_aliases.sql` e `supabase/migrations/20261210003205_add_login_alias_description.sql`, nessa ordem.
5. Cadastre a base e o primeiro administrador conforme a seção abaixo.
6. No terminal desta pasta, rode `npm install` e depois `npm run dev`.
7. Abra `http://localhost:3000`.

Sem variáveis do Supabase, a página pública abre com dados de demonstração. Login, formulários e cadastros precisam de um projeto Supabase configurado; o sistema informa quando o banco não está conectado.

## Cadastrar a base e vincular o primeiro administrador

Depois das migrações, crie a base no SQL Editor:

```sql
insert into public.branches (name, slug)
values ('Bonsucesso', 'bonsucesso')
on conflict (slug) do update set name = excluded.name;
```

Em seguida, execute `supabase/seeds/001_bonsucesso_members.sql`, `supabase/seeds/002_bonsucesso_meetings.sql`, `supabase/seeds/003_bonsucesso_action_plans.sql` e `supabase/seeds/004_bonsucesso_follow_up_actions.sql` no SQL Editor para carregar os membros, reuniões e planos. Os scripts evitam duplicar registros que já estejam cadastrados nessa base.

Crie um usuário em **Supabase → Authentication → Users**, copie o UUID e execute este trecho, substituindo `UUID_DO_USUARIO` pelo ID copiado:

```sql
insert into public.branch_memberships (user_id, branch_id, role)
select 'UUID_DO_USUARIO'::uuid, id, 'admin'
from public.branches
where slug = 'bonsucesso'
on conflict (user_id, branch_id) do update set role = excluded.role;
```

O slug `bonsucesso` deve corresponder a `NEXT_PUBLIC_CIPA_BRANCH_SLUG` no `.env.local` e nas variáveis da Vercel. Para outras bases, crie outra linha em `branches` e associe os usuários em `branch_memberships`. A primeira associação de administrador é feita pelo SQL Editor, porque não existe administrador inicial autorizado a conceder esse acesso.

Para cadastrar um membro editor, crie a conta em **Supabase → Authentication → Users** e associe o UUID com `role = 'editor'`:

```sql
insert into public.branch_memberships (user_id, branch_id, role)
select 'UUID_DO_USUARIO'::uuid, id, 'editor'
from public.branches
where slug = 'bonsucesso'
on conflict (user_id, branch_id) do update set role = excluded.role;
```

Não há cadastro público de contas. Um administrador da base pode criar contas pela aba **Usuários e acessos**, concedendo perfil de edição ou somente consulta, e remover o vínculo de uma pessoa com a base atual. A conta mestre não pode ser removida por essa tela. Se a pessoa não tiver outro vínculo, o alias de login é apagado; o registro global no Supabase Auth é preservado. O login é `primeiro.último`; o e-mail é exigido apenas para o cadastro interno do Supabase Auth e não é aceito para entrar no site. O acesso a `public.login_aliases` é exclusivo do servidor.

Para criar um alias, use o UUID da conta já cadastrada no Auth:

```sql
insert into public.login_aliases (username, user_id)
select 'primeiro.ultimo', id
from auth.users
where lower(email) = lower('EMAIL_DA_CONTA')
on conflict (user_id) do update set username = excluded.username;
```

## Publicar na Vercel

1. Envie esta pasta para um repositório GitHub.
2. Importe o repositório na Vercel.
3. Em **Project Settings → Environment Variables**, configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `NEXT_PUBLIC_CIPA_BRANCH_SLUG`. Para login por usuário e cadastro de contas, adicione `SUPABASE_SECRET_KEY` como variável privada do servidor usando a chave **Secret** do Supabase (`sb_secret_...`).
4. Publique o projeto e confirme o endereço de retorno do Auth do Supabase com o domínio publicado.

Use apenas a chave publicável nas variáveis `NEXT_PUBLIC_*`. A chave **Secret** do Supabase tem acesso privilegiado: guarde-a somente em `SUPABASE_SECRET_KEY` na Vercel ou no ambiente local do servidor, nunca no navegador ou no GitHub. O sistema ainda aceita `SUPABASE_SERVICE_ROLE_KEY` como compatibilidade para a chave antiga. O isolamento dos registros depende das políticas RLS incluídas na migração.

## Cuidados com dados e imagens

- O bucket `cipa-public-media` deve guardar apenas imagens destinadas a exibição pública. O limite configurado é 5 MB por imagem.
- A pasta de cada arquivo começa pelo UUID da base, como `UUID_DA_BASE/nome-do-arquivo.jpg`, para que as políticas do Storage validem a autorização.
- Reportes são privados para visitantes e perfis de consulta; administradores e membros editores podem consultá-los.
- A API pública aceita reportes sem login. Antes de divulgar amplamente o site, vale adicionar limite de envio e proteção contra spam.
- A migração cria o esquema inicial. Mudanças futuras devem entrar em novos arquivos numerados em `supabase/migrations`, para preservar histórico e implantação.

## Dados do protótipo atual

O arquivo `dashboard-cipa-bonsucesso.html` mantém os registros no navegador. Os 23 nomes deste pedido também estão no script SQL de carga inicial; alterações feitas no protótipo não são sincronizadas automaticamente com o Supabase. Fotos, biografias e demais registros existentes precisam ser cadastrados ou importados antes da publicação definitiva.


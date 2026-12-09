-- Execute depois de criar a base com o slug 'bonsucesso'.
-- A inserção é idempotente: nomes que já existirem nessa base serão preservados.
with initial_members (name, membership_type, representation, job_title) as (
  values
    ('André Pedro da Silva', 'Titular', 'Representantes dos empregados', 'Vice-presidente'),
    ('Simone Regina Anastácio', 'Titular', 'Representantes dos empregados', ''),
    ('Leonardo dos Santos', 'Titular', 'Representantes dos empregados', ''),
    ('Raphael Cristian G. da Silva', 'Titular', 'Representantes dos empregados', ''),
    ('Cauany Maria de Souza Rocha', 'Titular', 'Representantes dos empregados', ''),
    ('Victor Hugo Moraes P. do Carmo', 'Titular', 'Representantes dos empregados', ''),
    ('André Rafael dos Santos', 'Suplente', 'Representantes dos empregados', ''),
    ('Paulo Alves da Silva', 'Suplente', 'Representantes dos empregados', ''),
    ('Reinaldo Gomes', 'Suplente', 'Representantes dos empregados', ''),
    ('Waldir Gonçalves Junior', 'Suplente', 'Representantes dos empregados', ''),
    ('Klayton Melo Gomes', 'Suplente', 'Representantes dos empregados', ''),
    ('Leidiana Matos de F. de Oliveira', 'Titular', 'Representantes do empregador', 'Presidente'),
    ('Alessandro Alvares Lopes', 'Titular', 'Representantes do empregador', ''),
    ('Andreza Barbosa F. de Souza', 'Titular', 'Representantes do empregador', ''),
    ('Larissa da Silva Queiroz', 'Titular', 'Representantes do empregador', ''),
    ('Emerson Carvalho de França', 'Titular', 'Representantes do empregador', ''),
    ('Gelson Almeida de Queiroz', 'Titular', 'Representantes do empregador', ''),
    ('Helia da Silva Paula', 'Suplente', 'Representantes do empregador', ''),
    ('Jefferson D. de Oliveira Barboza', 'Suplente', 'Representantes do empregador', ''),
    ('Luana Novaes Carneiro', 'Suplente', 'Representantes do empregador', ''),
    ('Murilo de Souza Amaral Gomes', 'Suplente', 'Representantes do empregador', ''),
    ('Thiago dos Santos Paulo', 'Suplente', 'Representantes do empregador', ''),
    ('Ruy Sanches Pereira da Costa', 'Apoio técnico', 'Apoio técnico', 'Técnico de Segurança do Trabalho')
)
insert into public.members (
  branch_id, name, membership_type, representation, job_title,
  area, biography, is_public
)
select
  branch.id,
  initial_members.name,
  initial_members.membership_type,
  initial_members.representation,
  initial_members.job_title,
  '',
  '',
  true
from public.branches as branch
cross join initial_members
where branch.slug = 'bonsucesso'
  and not exists (
    select 1
    from public.members as existing
    where existing.branch_id = branch.id
      and lower(existing.name) = lower(initial_members.name)
  );

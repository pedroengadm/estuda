-- ============================================================================
-- Importa as questoes do Soldado PM-BA IBFC 2017 como rascunho (nao publica).
-- Executar depois das migracoes 001, 002 e 003 e, se aplicavel, depois das
-- importacoes de 2009/2023 (os IDs desta importacao sao proprios e nao colidem).
-- Fonte: supabase/importacoes/soldado_2017_ibfc.json
-- Conferido contra: provas-pm-ba/soldado/2017_ibfc/prova.pdf e provas-pm-ba/soldado/2017_ibfc/gabarito.pdf
-- Gerado por: scripts/gerar-importacoes-soldado-extras.mjs
--
-- Regras desta importacao:
--   * toda questao NOVA nasce com status = 'rascunho', is_teste = false,
--     ativo = true e observacao_importacao = NULL,
--     independentemente de status_inicial do JSON (metadado legado de revisao);
--   * IDs próprios de 2017: questões e8..., alternativas e81...;
--   * INSERT ... ON CONFLICT DO NOTHING: se o registro ja existir (inclusive
--     publicado ou editado pela administracao), NADA e sobrescrito;
--     alternativas e vinculos so sao inseridos para questoes que nao existiam;
--   * a trava final so verifica as questoes NOVAS desta execucao;
--   * o script nao inventa texto, nao desativa constraints e nao altera 001,
--     002, 003 ou os outros SQLs/JSONs de importacao.
--
-- Total importado: 74 questoes e 370 alternativas.
-- Questoes omitidas (6): Q7, Q8, Q9, Q10, Q18, Q65.
--
--   * Q7 NAO e inserida: depende de imagem/figura/tabela não preservada (quadrinho).
--   * Q8 NAO e inserida: depende de imagem/figura/tabela não preservada (tirinha); depende de formatação não preservada (destacado).
--   * Q9 NAO e inserida: depende de imagem/figura/tabela não preservada (tirinha).
--   * Q10 NAO e inserida: questão anulada no gabarito oficial.
--   * Q18 NAO e inserida: questão anulada no gabarito oficial.
--   * Q65 NAO e inserida: questão anulada no gabarito oficial.
-- ============================================================================
begin;

-- 1. Materias adicionais usadas por esta prova (idempotente por slug)
insert into public.materias (id, slug, nome, ordem) values
  ('ac000000-0000-4000-8000-000000000001'::uuid, 'igualdade-racial-e-de-genero', 'Igualdade Racial e de Gênero', 11),
  ('ac000000-0000-4000-8000-000000000002'::uuid, 'direito-penal-militar', 'Direito Penal Militar', 13)
on conflict (slug) do nothing;

-- 2. Registra quais questoes desta prova ainda NAO existiam antes desta execucao
create temporary table _import_pmba_2017_novas (
  id uuid primary key
) on commit drop;

insert into _import_pmba_2017_novas (id)
select q.id
  from (values
    ('e8000000-0000-4000-8000-000000000001'::uuid),
    ('e8000000-0000-4000-8000-000000000002'::uuid),
    ('e8000000-0000-4000-8000-000000000003'::uuid),
    ('e8000000-0000-4000-8000-000000000004'::uuid),
    ('e8000000-0000-4000-8000-000000000005'::uuid),
    ('e8000000-0000-4000-8000-000000000006'::uuid),
    ('e8000000-0000-4000-8000-000000000011'::uuid),
    ('e8000000-0000-4000-8000-000000000012'::uuid),
    ('e8000000-0000-4000-8000-000000000013'::uuid),
    ('e8000000-0000-4000-8000-000000000014'::uuid),
    ('e8000000-0000-4000-8000-000000000015'::uuid),
    ('e8000000-0000-4000-8000-000000000016'::uuid),
    ('e8000000-0000-4000-8000-000000000017'::uuid),
    ('e8000000-0000-4000-8000-000000000019'::uuid),
    ('e8000000-0000-4000-8000-000000000020'::uuid),
    ('e8000000-0000-4000-8000-000000000021'::uuid),
    ('e8000000-0000-4000-8000-000000000022'::uuid),
    ('e8000000-0000-4000-8000-000000000023'::uuid),
    ('e8000000-0000-4000-8000-000000000024'::uuid),
    ('e8000000-0000-4000-8000-000000000025'::uuid),
    ('e8000000-0000-4000-8000-000000000026'::uuid),
    ('e8000000-0000-4000-8000-000000000027'::uuid),
    ('e8000000-0000-4000-8000-000000000028'::uuid),
    ('e8000000-0000-4000-8000-000000000029'::uuid),
    ('e8000000-0000-4000-8000-000000000030'::uuid),
    ('e8000000-0000-4000-8000-000000000031'::uuid),
    ('e8000000-0000-4000-8000-000000000032'::uuid),
    ('e8000000-0000-4000-8000-000000000033'::uuid),
    ('e8000000-0000-4000-8000-000000000034'::uuid),
    ('e8000000-0000-4000-8000-000000000035'::uuid),
    ('e8000000-0000-4000-8000-000000000036'::uuid),
    ('e8000000-0000-4000-8000-000000000037'::uuid),
    ('e8000000-0000-4000-8000-000000000038'::uuid),
    ('e8000000-0000-4000-8000-000000000039'::uuid),
    ('e8000000-0000-4000-8000-000000000040'::uuid),
    ('e8000000-0000-4000-8000-000000000041'::uuid),
    ('e8000000-0000-4000-8000-000000000042'::uuid),
    ('e8000000-0000-4000-8000-000000000043'::uuid),
    ('e8000000-0000-4000-8000-000000000044'::uuid),
    ('e8000000-0000-4000-8000-000000000045'::uuid),
    ('e8000000-0000-4000-8000-000000000046'::uuid),
    ('e8000000-0000-4000-8000-000000000047'::uuid),
    ('e8000000-0000-4000-8000-000000000048'::uuid),
    ('e8000000-0000-4000-8000-000000000049'::uuid),
    ('e8000000-0000-4000-8000-000000000050'::uuid),
    ('e8000000-0000-4000-8000-000000000051'::uuid),
    ('e8000000-0000-4000-8000-000000000052'::uuid),
    ('e8000000-0000-4000-8000-000000000053'::uuid),
    ('e8000000-0000-4000-8000-000000000054'::uuid),
    ('e8000000-0000-4000-8000-000000000055'::uuid),
    ('e8000000-0000-4000-8000-000000000056'::uuid),
    ('e8000000-0000-4000-8000-000000000057'::uuid),
    ('e8000000-0000-4000-8000-000000000058'::uuid),
    ('e8000000-0000-4000-8000-000000000059'::uuid),
    ('e8000000-0000-4000-8000-000000000060'::uuid),
    ('e8000000-0000-4000-8000-000000000061'::uuid),
    ('e8000000-0000-4000-8000-000000000062'::uuid),
    ('e8000000-0000-4000-8000-000000000063'::uuid),
    ('e8000000-0000-4000-8000-000000000064'::uuid),
    ('e8000000-0000-4000-8000-000000000066'::uuid),
    ('e8000000-0000-4000-8000-000000000067'::uuid),
    ('e8000000-0000-4000-8000-000000000068'::uuid),
    ('e8000000-0000-4000-8000-000000000069'::uuid),
    ('e8000000-0000-4000-8000-000000000070'::uuid),
    ('e8000000-0000-4000-8000-000000000071'::uuid),
    ('e8000000-0000-4000-8000-000000000072'::uuid),
    ('e8000000-0000-4000-8000-000000000073'::uuid),
    ('e8000000-0000-4000-8000-000000000074'::uuid),
    ('e8000000-0000-4000-8000-000000000075'::uuid),
    ('e8000000-0000-4000-8000-000000000076'::uuid),
    ('e8000000-0000-4000-8000-000000000077'::uuid),
    ('e8000000-0000-4000-8000-000000000078'::uuid),
    ('e8000000-0000-4000-8000-000000000079'::uuid),
    ('e8000000-0000-4000-8000-000000000080'::uuid)
  ) as q(id)
 where not exists (select 1 from public.questoes x where x.id = q.id);

-- 3. Questoes e alternativas (somente questoes que ainda nao existiam)
-- Q1 - lingua-portuguesa (Língua Portuguesa) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000001'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'IBFC',
  2017,
  1,
  'Assinale a alternativa correta. É possível perceber uma relação entre a estrutura e o tema do texto acima, sobretudo porque o texto é organizado por falas, o que:',
  'Texto I Diálogos

Ele telefonou aflitíssimo.

- Preciso marcar um horário, não é para mim, é para minha filha.

- Que idade tem sua filha?

- Quinze anos.

- Ela quer vir?

- Quer, quer...

Chegam na consulta antes da hora. Agitado, ele fala muito, essa é minha filha, desejo que fale com ela, que a convença a não viajar. A garota, adolescente, mal-humorada, queixo projetado pra cima, boca cerrada com determinação.

- Vamos entrar? Ana convida os dois.

- Não, não, ela entra sozinha.

A menina levanta-se e dirige-se para a sala de consulta.

- O que trouxe vocês aqui?

- Nada, não tenho o que falar, não tenho o que discutir, não queria vir, não preciso vir aqui. Já falei para o meu pai.

- Mas já que veio, não poderia contar do que se trata?

- Quero viajar, encontrar minha mãe que mora fora, quero ir morar com ela. Meus pais são separados, ele não quer me deixar, mas vou assim mesmo.

- Você tentou falar com ele?

- Não adianta, ele não quer ouvir, e por isso que minha mãe foi embora e eu não quero mais falar disso.

(Estaria repetindo o gesto da mãe, indo embora sem conversa, sem explicação?)

- Parece que o diálogo não é bem-vindo em sua casa.

- Não, levanta-se para sair, não é isso.

- Talvez quisesse que seu pai conversasse com você, em vez de lhe trazer para falar com uma psicóloga que não conhece nem pediu pra conhecer.

Esse é o único momento em que Maria olha de fato para Ana.- É isso mesmo, diz e dirige-se à porta. Na sala de espera, Ana diz ao pai:

- Sua filha quer que você fale com ela, quer ser ouvida por você, não por mim. Ela não tem o que falar para mim, mas tem muito a dizer a você.

- Não, não, não sei falar com ela, não entendo o que ela diz, é igual à mãe, por isso a trouxe aqui, para que você fale com ela.

- Vamos então falar juntos?

- Não, não posso.

Levantam-se e saem para nunca mais voltar.

(LOEB, Sylvia. Diálogos. In: ____. Contos do divã. Cotia: Ateliê Editorial, 2007. P. 73)',
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000000101'::uuid, 'e8000000-0000-4000-8000-000000000001'::uuid, 1::smallint, 'A', 'combina com uma prática comum na casa da menina Maia.'),
    ('e8100000-0000-4000-8000-000000000102'::uuid, 'e8000000-0000-4000-8000-000000000001'::uuid, 2::smallint, 'B', 'indica a vontade de Maria de conversar com a psicóloga.'),
    ('e8100000-0000-4000-8000-000000000103'::uuid, 'e8000000-0000-4000-8000-000000000001'::uuid, 3::smallint, 'C', 'mostra o hábito de conversar, típico das famílias.'),
    ('e8100000-0000-4000-8000-000000000104'::uuid, 'e8000000-0000-4000-8000-000000000001'::uuid, 4::smallint, 'D', 'contrasta-se com a incapacidade dialógica do pai.'),
    ('e8100000-0000-4000-8000-000000000105'::uuid, 'e8000000-0000-4000-8000-000000000001'::uuid, 5::smallint, 'E', 'revela os diálogos realizados entre o marido e a ex-mulher.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000001'::uuid)
on conflict (id) do nothing;

-- Q2 - lingua-portuguesa (Língua Portuguesa) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000002'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'IBFC',
  2017,
  2,
  'Assinale a alternativa correta. Em “Chegam na consulta antes da hora.” (7º§), de acordo com a norma padrão, percebe-se um desvio de:',
  'Texto I Diálogos

Ele telefonou aflitíssimo.

- Preciso marcar um horário, não é para mim, é para minha filha.

- Que idade tem sua filha?

- Quinze anos.

- Ela quer vir?

- Quer, quer...

Chegam na consulta antes da hora. Agitado, ele fala muito, essa é minha filha, desejo que fale com ela, que a convença a não viajar. A garota, adolescente, mal-humorada, queixo projetado pra cima, boca cerrada com determinação.

- Vamos entrar? Ana convida os dois.

- Não, não, ela entra sozinha.

A menina levanta-se e dirige-se para a sala de consulta.

- O que trouxe vocês aqui?

- Nada, não tenho o que falar, não tenho o que discutir, não queria vir, não preciso vir aqui. Já falei para o meu pai.

- Mas já que veio, não poderia contar do que se trata?

- Quero viajar, encontrar minha mãe que mora fora, quero ir morar com ela. Meus pais são separados, ele não quer me deixar, mas vou assim mesmo.

- Você tentou falar com ele?

- Não adianta, ele não quer ouvir, e por isso que minha mãe foi embora e eu não quero mais falar disso.

(Estaria repetindo o gesto da mãe, indo embora sem conversa, sem explicação?)

- Parece que o diálogo não é bem-vindo em sua casa.

- Não, levanta-se para sair, não é isso.

- Talvez quisesse que seu pai conversasse com você, em vez de lhe trazer para falar com uma psicóloga que não conhece nem pediu pra conhecer.

Esse é o único momento em que Maria olha de fato para Ana.- É isso mesmo, diz e dirige-se à porta. Na sala de espera, Ana diz ao pai:

- Sua filha quer que você fale com ela, quer ser ouvida por você, não por mim. Ela não tem o que falar para mim, mas tem muito a dizer a você.

- Não, não, não sei falar com ela, não entendo o que ela diz, é igual à mãe, por isso a trouxe aqui, para que você fale com ela.

- Vamos então falar juntos?

- Não, não posso.

Levantam-se e saem para nunca mais voltar.

(LOEB, Sylvia. Diálogos. In: ____. Contos do divã. Cotia: Ateliê Editorial, 2007. P. 73)',
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000000201'::uuid, 'e8000000-0000-4000-8000-000000000002'::uuid, 1::smallint, 'A', 'concordância nominal.'),
    ('e8100000-0000-4000-8000-000000000202'::uuid, 'e8000000-0000-4000-8000-000000000002'::uuid, 2::smallint, 'B', 'regência.'),
    ('e8100000-0000-4000-8000-000000000203'::uuid, 'e8000000-0000-4000-8000-000000000002'::uuid, 3::smallint, 'C', 'acentuação.'),
    ('e8100000-0000-4000-8000-000000000204'::uuid, 'e8000000-0000-4000-8000-000000000002'::uuid, 4::smallint, 'D', 'concordância verbal.'),
    ('e8100000-0000-4000-8000-000000000205'::uuid, 'e8000000-0000-4000-8000-000000000002'::uuid, 5::smallint, 'E', 'ortografia.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000002'::uuid)
on conflict (id) do nothing;

-- Q3 - lingua-portuguesa (Língua Portuguesa) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000003'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'IBFC',
  2017,
  3,
  'Assinale a alternativa correta. Em relação ao texto, pode-se perceber que:',
  'Texto I Diálogos

Ele telefonou aflitíssimo.

- Preciso marcar um horário, não é para mim, é para minha filha.

- Que idade tem sua filha?

- Quinze anos.

- Ela quer vir?

- Quer, quer...

Chegam na consulta antes da hora. Agitado, ele fala muito, essa é minha filha, desejo que fale com ela, que a convença a não viajar. A garota, adolescente, mal-humorada, queixo projetado pra cima, boca cerrada com determinação.

- Vamos entrar? Ana convida os dois.

- Não, não, ela entra sozinha.

A menina levanta-se e dirige-se para a sala de consulta.

- O que trouxe vocês aqui?

- Nada, não tenho o que falar, não tenho o que discutir, não queria vir, não preciso vir aqui. Já falei para o meu pai.

- Mas já que veio, não poderia contar do que se trata?

- Quero viajar, encontrar minha mãe que mora fora, quero ir morar com ela. Meus pais são separados, ele não quer me deixar, mas vou assim mesmo.

- Você tentou falar com ele?

- Não adianta, ele não quer ouvir, e por isso que minha mãe foi embora e eu não quero mais falar disso.

(Estaria repetindo o gesto da mãe, indo embora sem conversa, sem explicação?)

- Parece que o diálogo não é bem-vindo em sua casa.

- Não, levanta-se para sair, não é isso.

- Talvez quisesse que seu pai conversasse com você, em vez de lhe trazer para falar com uma psicóloga que não conhece nem pediu pra conhecer.

Esse é o único momento em que Maria olha de fato para Ana.- É isso mesmo, diz e dirige-se à porta. Na sala de espera, Ana diz ao pai:

- Sua filha quer que você fale com ela, quer ser ouvida por você, não por mim. Ela não tem o que falar para mim, mas tem muito a dizer a você.

- Não, não, não sei falar com ela, não entendo o que ela diz, é igual à mãe, por isso a trouxe aqui, para que você fale com ela.

- Vamos então falar juntos?

- Não, não posso.

Levantam-se e saem para nunca mais voltar.

(LOEB, Sylvia. Diálogos. In: ____. Contos do divã. Cotia: Ateliê Editorial, 2007. P. 73)',
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000000301'::uuid, 'e8000000-0000-4000-8000-000000000003'::uuid, 1::smallint, 'A', 'após inúmeras tentativas, o pai não conseguiu conversar com a filha.'),
    ('e8100000-0000-4000-8000-000000000302'::uuid, 'e8000000-0000-4000-8000-000000000003'::uuid, 2::smallint, 'B', 'o pai procurou uma psicóloga para reforçar o desejo da filha.'),
    ('e8100000-0000-4000-8000-000000000303'::uuid, 'e8000000-0000-4000-8000-000000000003'::uuid, 3::smallint, 'C', 'a psicóloga já conhecia a ex-mulher do homem que foi à consulta.'),
    ('e8100000-0000-4000-8000-000000000304'::uuid, 'e8000000-0000-4000-8000-000000000003'::uuid, 4::smallint, 'D', 'a filha procurou uma psicóloga, pois precisava muito conversar com alguém.'),
    ('e8100000-0000-4000-8000-000000000305'::uuid, 'e8000000-0000-4000-8000-000000000003'::uuid, 5::smallint, 'E', 'o pai não dialogava com a filha, semelhantemente, ao que fazia com sua ex.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000003'::uuid)
on conflict (id) do nothing;

-- Q4 - lingua-portuguesa (Língua Portuguesa) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000004'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'IBFC',
  2017,
  4,
  'Assinale a alternativa correta. Observe a ocorrência de crase em “é igual à mãe” (26º§) e assinale a opção em que a substituição do substantivo “mãe” provocaria a impossibilidade da ocorrência desse fenômeno linguístico.',
  'Texto I Diálogos

Ele telefonou aflitíssimo.

- Preciso marcar um horário, não é para mim, é para minha filha.

- Que idade tem sua filha?

- Quinze anos.

- Ela quer vir?

- Quer, quer...

Chegam na consulta antes da hora. Agitado, ele fala muito, essa é minha filha, desejo que fale com ela, que a convença a não viajar. A garota, adolescente, mal-humorada, queixo projetado pra cima, boca cerrada com determinação.

- Vamos entrar? Ana convida os dois.

- Não, não, ela entra sozinha.

A menina levanta-se e dirige-se para a sala de consulta.

- O que trouxe vocês aqui?

- Nada, não tenho o que falar, não tenho o que discutir, não queria vir, não preciso vir aqui. Já falei para o meu pai.

- Mas já que veio, não poderia contar do que se trata?

- Quero viajar, encontrar minha mãe que mora fora, quero ir morar com ela. Meus pais são separados, ele não quer me deixar, mas vou assim mesmo.

- Você tentou falar com ele?

- Não adianta, ele não quer ouvir, e por isso que minha mãe foi embora e eu não quero mais falar disso.

(Estaria repetindo o gesto da mãe, indo embora sem conversa, sem explicação?)

- Parece que o diálogo não é bem-vindo em sua casa.

- Não, levanta-se para sair, não é isso.

- Talvez quisesse que seu pai conversasse com você, em vez de lhe trazer para falar com uma psicóloga que não conhece nem pediu pra conhecer.

Esse é o único momento em que Maria olha de fato para Ana.- É isso mesmo, diz e dirige-se à porta. Na sala de espera, Ana diz ao pai:

- Sua filha quer que você fale com ela, quer ser ouvida por você, não por mim. Ela não tem o que falar para mim, mas tem muito a dizer a você.

- Não, não, não sei falar com ela, não entendo o que ela diz, é igual à mãe, por isso a trouxe aqui, para que você fale com ela.

- Vamos então falar juntos?

- Não, não posso.

Levantam-se e saem para nunca mais voltar.

(LOEB, Sylvia. Diálogos. In: ____. Contos do divã. Cotia: Ateliê Editorial, 2007. P. 73)',
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000000401'::uuid, 'e8000000-0000-4000-8000-000000000004'::uuid, 1::smallint, 'A', 'é igual à Ana.'),
    ('e8100000-0000-4000-8000-000000000402'::uuid, 'e8000000-0000-4000-8000-000000000004'::uuid, 2::smallint, 'B', 'é igual à sua mãe.'),
    ('e8100000-0000-4000-8000-000000000403'::uuid, 'e8000000-0000-4000-8000-000000000004'::uuid, 3::smallint, 'C', 'é igual à todas.'),
    ('e8100000-0000-4000-8000-000000000404'::uuid, 'e8000000-0000-4000-8000-000000000004'::uuid, 4::smallint, 'D', 'é igual à tia.'),
    ('e8100000-0000-4000-8000-000000000405'::uuid, 'e8000000-0000-4000-8000-000000000004'::uuid, 5::smallint, 'E', 'é igual à minha família.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000004'::uuid)
on conflict (id) do nothing;

-- Q5 - lingua-portuguesa (Língua Portuguesa) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000005'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'IBFC',
  2017,
  5,
  'Assinale a alternativa correta. A informação entre parênteses, presente no décimo oitavo parágrafo, revela:',
  'Texto I Diálogos

Ele telefonou aflitíssimo.

- Preciso marcar um horário, não é para mim, é para minha filha.

- Que idade tem sua filha?

- Quinze anos.

- Ela quer vir?

- Quer, quer...

Chegam na consulta antes da hora. Agitado, ele fala muito, essa é minha filha, desejo que fale com ela, que a convença a não viajar. A garota, adolescente, mal-humorada, queixo projetado pra cima, boca cerrada com determinação.

- Vamos entrar? Ana convida os dois.

- Não, não, ela entra sozinha.

A menina levanta-se e dirige-se para a sala de consulta.

- O que trouxe vocês aqui?

- Nada, não tenho o que falar, não tenho o que discutir, não queria vir, não preciso vir aqui. Já falei para o meu pai.

- Mas já que veio, não poderia contar do que se trata?

- Quero viajar, encontrar minha mãe que mora fora, quero ir morar com ela. Meus pais são separados, ele não quer me deixar, mas vou assim mesmo.

- Você tentou falar com ele?

- Não adianta, ele não quer ouvir, e por isso que minha mãe foi embora e eu não quero mais falar disso.

(Estaria repetindo o gesto da mãe, indo embora sem conversa, sem explicação?)

- Parece que o diálogo não é bem-vindo em sua casa.

- Não, levanta-se para sair, não é isso.

- Talvez quisesse que seu pai conversasse com você, em vez de lhe trazer para falar com uma psicóloga que não conhece nem pediu pra conhecer.

Esse é o único momento em que Maria olha de fato para Ana.- É isso mesmo, diz e dirige-se à porta. Na sala de espera, Ana diz ao pai:

- Sua filha quer que você fale com ela, quer ser ouvida por você, não por mim. Ela não tem o que falar para mim, mas tem muito a dizer a você.

- Não, não, não sei falar com ela, não entendo o que ela diz, é igual à mãe, por isso a trouxe aqui, para que você fale com ela.

- Vamos então falar juntos?

- Não, não posso.

Levantam-se e saem para nunca mais voltar.

(LOEB, Sylvia. Diálogos. In: ____. Contos do divã. Cotia: Ateliê Editorial, 2007. P. 73)',
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000000501'::uuid, 'e8000000-0000-4000-8000-000000000005'::uuid, 1::smallint, 'A', 'a fala de revolta do pai.'),
    ('e8100000-0000-4000-8000-000000000502'::uuid, 'e8000000-0000-4000-8000-000000000005'::uuid, 2::smallint, 'B', 'o diagnóstico verbalizado pela psicóloga à menina.'),
    ('e8100000-0000-4000-8000-000000000503'::uuid, 'e8000000-0000-4000-8000-000000000005'::uuid, 3::smallint, 'C', 'uma confissão da menina à psicóloga.'),
    ('e8100000-0000-4000-8000-000000000504'::uuid, 'e8000000-0000-4000-8000-000000000005'::uuid, 4::smallint, 'D', 'uma intervenção equivocada do narrador.'),
    ('e8100000-0000-4000-8000-000000000505'::uuid, 'e8000000-0000-4000-8000-000000000005'::uuid, 5::smallint, 'E', 'um comentário acessório sugerindo a reflexão do leitor.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000005'::uuid)
on conflict (id) do nothing;

-- Q6 - lingua-portuguesa (Língua Portuguesa) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000006'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'IBFC',
  2017,
  6,
  'Assinale a alternativa correta. No fragmento “Talvez quisesse que seu pai conversasse com você” (21ª§), os verbos estão flexionados no mesmo tempo e modo indicando:',
  'Texto I Diálogos

Ele telefonou aflitíssimo.

- Preciso marcar um horário, não é para mim, é para minha filha.

- Que idade tem sua filha?

- Quinze anos.

- Ela quer vir?

- Quer, quer...

Chegam na consulta antes da hora. Agitado, ele fala muito, essa é minha filha, desejo que fale com ela, que a convença a não viajar. A garota, adolescente, mal-humorada, queixo projetado pra cima, boca cerrada com determinação.

- Vamos entrar? Ana convida os dois.

- Não, não, ela entra sozinha.

A menina levanta-se e dirige-se para a sala de consulta.

- O que trouxe vocês aqui?

- Nada, não tenho o que falar, não tenho o que discutir, não queria vir, não preciso vir aqui. Já falei para o meu pai.

- Mas já que veio, não poderia contar do que se trata?

- Quero viajar, encontrar minha mãe que mora fora, quero ir morar com ela. Meus pais são separados, ele não quer me deixar, mas vou assim mesmo.

- Você tentou falar com ele?

- Não adianta, ele não quer ouvir, e por isso que minha mãe foi embora e eu não quero mais falar disso.

(Estaria repetindo o gesto da mãe, indo embora sem conversa, sem explicação?)

- Parece que o diálogo não é bem-vindo em sua casa.

- Não, levanta-se para sair, não é isso.

- Talvez quisesse que seu pai conversasse com você, em vez de lhe trazer para falar com uma psicóloga que não conhece nem pediu pra conhecer.

Esse é o único momento em que Maria olha de fato para Ana.- É isso mesmo, diz e dirige-se à porta. Na sala de espera, Ana diz ao pai:

- Sua filha quer que você fale com ela, quer ser ouvida por você, não por mim. Ela não tem o que falar para mim, mas tem muito a dizer a você.

- Não, não, não sei falar com ela, não entendo o que ela diz, é igual à mãe, por isso a trouxe aqui, para que você fale com ela.

- Vamos então falar juntos?

- Não, não posso.

Levantam-se e saem para nunca mais voltar.

(LOEB, Sylvia. Diálogos. In: ____. Contos do divã. Cotia: Ateliê Editorial, 2007. P. 73)',
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000000601'::uuid, 'e8000000-0000-4000-8000-000000000006'::uuid, 1::smallint, 'A', 'uma possibilidade em relação ao passado.'),
    ('e8100000-0000-4000-8000-000000000602'::uuid, 'e8000000-0000-4000-8000-000000000006'::uuid, 2::smallint, 'B', 'uma incerteza em relação a um futuro próximo.'),
    ('e8100000-0000-4000-8000-000000000603'::uuid, 'e8000000-0000-4000-8000-000000000006'::uuid, 3::smallint, 'C', 'uma sugestão para um interlocutor específico.'),
    ('e8100000-0000-4000-8000-000000000604'::uuid, 'e8000000-0000-4000-8000-000000000006'::uuid, 4::smallint, 'D', 'um hábito do passado que foi interrompido.'),
    ('e8100000-0000-4000-8000-000000000605'::uuid, 'e8000000-0000-4000-8000-000000000006'::uuid, 5::smallint, 'E', 'uma ação presente que se estende até o futuro. Texto II')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000006'::uuid)
on conflict (id) do nothing;

-- Q11 - raciocinio-logico-matematica (Matemática / Raciocínio Lógico) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000011'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Matemática / Raciocínio Lógico',
  'IBFC',
  2017,
  11,
  'Assinale a alternativa correta. Numa tropa com 80 soldados, sabe-se que 37 deles gostam de natação, 25 gostam de futebol. Sendo que, nesses dois grupos, 8 gostam de ambas as modalidades. Nessas condições, o total de soldados que não gostam de nenhuma dessas modalidades é:',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000001101'::uuid, 'e8000000-0000-4000-8000-000000000011'::uuid, 1::smallint, 'A', '54'),
    ('e8100000-0000-4000-8000-000000001102'::uuid, 'e8000000-0000-4000-8000-000000000011'::uuid, 2::smallint, 'B', '26'),
    ('e8100000-0000-4000-8000-000000001103'::uuid, 'e8000000-0000-4000-8000-000000000011'::uuid, 3::smallint, 'C', '36'),
    ('e8100000-0000-4000-8000-000000001104'::uuid, 'e8000000-0000-4000-8000-000000000011'::uuid, 4::smallint, 'D', '20'),
    ('e8100000-0000-4000-8000-000000001105'::uuid, 'e8000000-0000-4000-8000-000000000011'::uuid, 5::smallint, 'E', '10')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000011'::uuid)
on conflict (id) do nothing;

-- Q12 - raciocinio-logico-matematica (Matemática / Raciocínio Lógico) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000012'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Matemática / Raciocínio Lógico',
  'IBFC',
  2017,
  12,
  'Assinale a alternativa correta. Antônio gastou 50% de dois quintos do valor que possuía e ainda sobraram R$ 160,00 a ele. Nessas circunstâncias o valor gasto por Antônio foi:',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000001201'::uuid, 'e8000000-0000-4000-8000-000000000012'::uuid, 1::smallint, 'A', 'R$ 200,00'),
    ('e8100000-0000-4000-8000-000000001202'::uuid, 'e8000000-0000-4000-8000-000000000012'::uuid, 2::smallint, 'B', 'R$ 160,00'),
    ('e8100000-0000-4000-8000-000000001203'::uuid, 'e8000000-0000-4000-8000-000000000012'::uuid, 3::smallint, 'C', 'R$ 60,00'),
    ('e8100000-0000-4000-8000-000000001204'::uuid, 'e8000000-0000-4000-8000-000000000012'::uuid, 4::smallint, 'D', 'R$ 80,00'),
    ('e8100000-0000-4000-8000-000000001205'::uuid, 'e8000000-0000-4000-8000-000000000012'::uuid, 5::smallint, 'E', 'R$ 40,00')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000012'::uuid)
on conflict (id) do nothing;

-- Q13 - raciocinio-logico-matematica (Matemática / Raciocínio Lógico) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000013'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Matemática / Raciocínio Lógico',
  'IBFC',
  2017,
  13,
  'Assinale a alternativa correta. O nono termo da sequencia lógica 3, - 6, 12, -24,..., representa o total de candidatos presentes num concurso público. Se 210 desses candidatos foram aprovados, então o total de candidatos reprovados foi de:',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000001301'::uuid, 'e8000000-0000-4000-8000-000000000013'::uuid, 1::smallint, 'A', '1426'),
    ('e8100000-0000-4000-8000-000000001302'::uuid, 'e8000000-0000-4000-8000-000000000013'::uuid, 2::smallint, 'B', '878'),
    ('e8100000-0000-4000-8000-000000001303'::uuid, 'e8000000-0000-4000-8000-000000000013'::uuid, 3::smallint, 'C', '558'),
    ('e8100000-0000-4000-8000-000000001304'::uuid, 'e8000000-0000-4000-8000-000000000013'::uuid, 4::smallint, 'D', '768'),
    ('e8100000-0000-4000-8000-000000001305'::uuid, 'e8000000-0000-4000-8000-000000000013'::uuid, 5::smallint, 'E', '174')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000013'::uuid)
on conflict (id) do nothing;

-- Q14 - raciocinio-logico-matematica (Matemática / Raciocínio Lógico) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000014'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Matemática / Raciocínio Lógico',
  'IBFC',
  2017,
  14,
  'Se o valor lógico de uma proposição p é verdade e o valor lógico de uma proposição q é falso, então é correto afirmar que o valor lógico:',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000001401'::uuid, 'e8000000-0000-4000-8000-000000000014'::uuid, 1::smallint, 'A', 'da conjunção entre p e q é falso'),
    ('e8100000-0000-4000-8000-000000001402'::uuid, 'e8000000-0000-4000-8000-000000000014'::uuid, 2::smallint, 'B', 'da disjunção entre p e q é falso'),
    ('e8100000-0000-4000-8000-000000001403'::uuid, 'e8000000-0000-4000-8000-000000000014'::uuid, 3::smallint, 'C', 'do bicondicional entre p e q é verdade'),
    ('e8100000-0000-4000-8000-000000001404'::uuid, 'e8000000-0000-4000-8000-000000000014'::uuid, 4::smallint, 'D', 'do condicional entre p e q, nessa ordem, é verdade'),
    ('e8100000-0000-4000-8000-000000001405'::uuid, 'e8000000-0000-4000-8000-000000000014'::uuid, 5::smallint, 'E', 'da negação entre a disjunção entre p e q é verdade')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000014'::uuid)
on conflict (id) do nothing;

-- Q15 - raciocinio-logico-matematica (Matemática / Raciocínio Lógico) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000015'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Matemática / Raciocínio Lógico',
  'IBFC',
  2017,
  15,
  'A frase: “Se o soldado chegou atrasado, então não fez atividade física” é equivalente à frase:',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000001501'::uuid, 'e8000000-0000-4000-8000-000000000015'::uuid, 1::smallint, 'A', 'O soldado chegou atrasado e não fez atividade física'),
    ('e8100000-0000-4000-8000-000000001502'::uuid, 'e8000000-0000-4000-8000-000000000015'::uuid, 2::smallint, 'B', 'O soldado chegou atrasado e fez atividade física'),
    ('e8100000-0000-4000-8000-000000001503'::uuid, 'e8000000-0000-4000-8000-000000000015'::uuid, 3::smallint, 'C', 'O soldado chegou atrasado ou fez atividade física'),
    ('e8100000-0000-4000-8000-000000001504'::uuid, 'e8000000-0000-4000-8000-000000000015'::uuid, 4::smallint, 'D', 'O soldado não chegou atrasado ou não fez atividade física'),
    ('e8100000-0000-4000-8000-000000001505'::uuid, 'e8000000-0000-4000-8000-000000000015'::uuid, 5::smallint, 'E', 'O soldado chegou atrasado se, e somente se, não fez atividade física')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000015'::uuid)
on conflict (id) do nothing;

-- Q16 - historia (História do Brasil) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000016'::uuid,
  (select id from public.materias where slug = 'historia'),
  'História do Brasil',
  'IBFC',
  2017,
  16,
  'Analise as sentenças abaixo e a seguir e assinale a alternativa correta. I. Em linhas gerais, a economia colonial na América portuguesa caracterizou-se pela mão de obra escrava, pelo latifúndio, pela cultura de produtos tropicais e pela exploração de metais e pedras preciosas. II. Outras atividades também desempenharam importante papel, coexistindo com aquelas que interessavam mais diretamente à política mercantilista metropolitana. III. Embora a agroindústria do açúcar tenha sido uma atividade estratégica importante para a economia colonial, ela foi colocada em segundo plano já que a cultura cafeeira foi priorizada por conta da farta mão de obra escrava existente à época. IV. A implantação da agroindústria cafeeira articulou a exploração da América e África - esta fornecedora de mão de obra - e ajudou a contornar a crise do comércio oriental, num período em que o monopólio português das especiarias orientais era posto em xeque pelos holandeses e ingleses. Estão corretas as sentenças:',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000001601'::uuid, 'e8000000-0000-4000-8000-000000000016'::uuid, 1::smallint, 'A', 'I e II, apenas'),
    ('e8100000-0000-4000-8000-000000001602'::uuid, 'e8000000-0000-4000-8000-000000000016'::uuid, 2::smallint, 'B', 'I e III, apenas'),
    ('e8100000-0000-4000-8000-000000001603'::uuid, 'e8000000-0000-4000-8000-000000000016'::uuid, 3::smallint, 'C', 'III e IV, apenas'),
    ('e8100000-0000-4000-8000-000000001604'::uuid, 'e8000000-0000-4000-8000-000000000016'::uuid, 4::smallint, 'D', 'I, III e IV, apenas'),
    ('e8100000-0000-4000-8000-000000001605'::uuid, 'e8000000-0000-4000-8000-000000000016'::uuid, 5::smallint, 'E', 'I, II, III e IV')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000016'::uuid)
on conflict (id) do nothing;

-- Q17 - historia (História do Brasil) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000017'::uuid,
  (select id from public.materias where slug = 'historia'),
  'História do Brasil',
  'IBFC',
  2017,
  17,
  'Assinale a alternativa que completa corretamente a lacuna. Dentro do universo colonial, é importante destacar o cotidiano das relações escravistas. Embora muitos proprietários vissem os cativos como simples “coisas” e usassem a força e outros recursos para conservá-los nessa categoria, _____________________________.',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000001701'::uuid, 'e8000000-0000-4000-8000-000000000017'::uuid, 1::smallint, 'A', 'os escravos, os libertos e seus descendentes foram agentes passivos mesmo diante das imposições feitas pelos proprietários'),
    ('e8100000-0000-4000-8000-000000001702'::uuid, 'e8000000-0000-4000-8000-000000000017'::uuid, 2::smallint, 'B', 'os escravos, os libertos e seus descendentes foram grandes parceiros dos indígenas no início da colonização portuguesa'),
    ('e8100000-0000-4000-8000-000000001703'::uuid, 'e8000000-0000-4000-8000-000000000017'::uuid, 3::smallint, 'C', 'os escravos, os libertos e seus descendentes também foram agentes transformadores de seu tempo'),
    ('e8100000-0000-4000-8000-000000001704'::uuid, 'e8000000-0000-4000-8000-000000000017'::uuid, 4::smallint, 'D', 'os escravos aceitavam as imposições culturais e religiosas da cultura portuguesa e, em razão disso, não podem ser considerados agentes transformadores de seu tempo'),
    ('e8100000-0000-4000-8000-000000001705'::uuid, 'e8000000-0000-4000-8000-000000000017'::uuid, 5::smallint, 'E', 'os escravos, os libertos e seus descendentes também foram agentes conservadores de seu tempo')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000017'::uuid)
on conflict (id) do nothing;

-- Q19 - historia (História do Brasil) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000019'::uuid,
  (select id from public.materias where slug = 'historia'),
  'História do Brasil',
  'IBFC',
  2017,
  19,
  'Um dos mais graves problemas sociais e ao mesmo tempo econômico que o Brasil enfrenta é a pobreza de sua população. Sabe-se que, comumente, governos brasileiros têm utilizado políticas indutivas de crescimento econômico como medida redutora da pobreza, sem no entanto, obter resultados satisfatórios ou permanentes. Sabe-se também que, dentre as regiões que mais sofrem com a pobreza, no país, estão a Norte e Nordeste. Estudos históricos mostram que, em razão disso, houve um conflito, no Nordeste Brasileiro, liderado por Antônio Conselheiro que ficou conhecido como Guerra de Canudos. Sobre esse assunto, analise as afirmativas abaixo, dê valores Verdadeiro (V) ou Falso (F). ( ) A situação do Nordeste brasileiro, no final do século XIX, era muito precária. Fome, seca, miséria, violência e abandono político afetavam os nordestinos, principalmente a população mais carente. Toda essa situação, em conjunto com o fanatismo religioso, desencadeou um grave problema social. ( ) Em novembro de 1896, no sertão da Bahia, foi iniciado um conflito civil que ficou conhecido como Guerra de Canudos. Esta guerra durou quase um ano, até 05 de outubro de 1897, e, devido à força adquirida, o governo da Bahia pediu o apoio da República para conter este movimento formado por fanáticos, jagunços e sertanejos sem emprego. ( ) O beato Conselheiro, homem que passou a ser conhecido logo depois da Proclamação da República, era quem liderava este movimento. Ele acreditava que havia sido enviado por Deus para acabar com as diferenças sociais e também com os pecados republicanos, entre estes, estavam o casamento civil e a cobrança de impostos. ( ) Antônio Conselheiro por acreditar que era um enviado de Deus conseguiu reunir um grande número de adeptos que acreditavam em sua liderança e, em razão disso, ele, realmente poderia, libertá-los da situação de extrema pobreza na qual se encontravam. ( ) Devido à enorme proporção que este movimento adquiriu, o governo da Bahia não conseguiu por si só segurar a grande revolta que acontecia em seu Estado; por esta razão, pediu a interferência da República. Assinale a alternativa que apresenta a sequência correta de cima para baixo.',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000001901'::uuid, 'e8000000-0000-4000-8000-000000000019'::uuid, 1::smallint, 'A', 'V, F, V, V, V'),
    ('e8100000-0000-4000-8000-000000001902'::uuid, 'e8000000-0000-4000-8000-000000000019'::uuid, 2::smallint, 'B', 'V, F, V, F, V'),
    ('e8100000-0000-4000-8000-000000001903'::uuid, 'e8000000-0000-4000-8000-000000000019'::uuid, 3::smallint, 'C', 'F, F, V, V, F'),
    ('e8100000-0000-4000-8000-000000001904'::uuid, 'e8000000-0000-4000-8000-000000000019'::uuid, 4::smallint, 'D', 'V, V, V, V, V'),
    ('e8100000-0000-4000-8000-000000001905'::uuid, 'e8000000-0000-4000-8000-000000000019'::uuid, 5::smallint, 'E', 'V, F, F, F, V')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000019'::uuid)
on conflict (id) do nothing;

-- Q20 - historia (História do Brasil) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000020'::uuid,
  (select id from public.materias where slug = 'historia'),
  'História do Brasil',
  'IBFC',
  2017,
  20,
  'Considere o trecho: A beleza, o mistério e a pompa dos terreiros de umbanda e candomblé pelo Brasil afora, em particular na Bahia, vêm de longe, no tempo e no espaço. Nasceram da cultura e da religiosidade dos negros que deixaram tantas outras marcas profundas em nossa sociedade, desde que foram retirados à força de suas comunidades e aqui desembarcaram em finais do século XVI, trazendo crenças e ritos cuja prática muitas vezes lhes custou caro. CALAINHO, Daniela Bueno. Nossa história. São Paulo/Rio de Janeiro: Vera Cruz; Biblioteca Nacional. Ano 2, n. 18, abr. 2005, p.67. Com base no exposto, assinale a alternativa INCORRETA.',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000002001'::uuid, 'e8000000-0000-4000-8000-000000000020'::uuid, 1::smallint, 'A', 'A tradicional lavagem das escadarias da igreja do Senhor do Bonfim teria surgido de um culto em homenagem a Oxalá, orixá ioruba responsável pela criação do céu e da terra e de todos os seres'),
    ('e8100000-0000-4000-8000-000000002002'::uuid, 'e8000000-0000-4000-8000-000000000020'::uuid, 2::smallint, 'B', 'À mistura de tradições diferentes, por vezes até opostas, dá-se o nome de fanatismo religioso, presente nas procissões, nas festas populares, no pagamento de promessas e no culto aos santos'),
    ('e8100000-0000-4000-8000-000000002003'::uuid, 'e8000000-0000-4000-8000-000000000020'::uuid, 3::smallint, 'C', 'A convergência de interesses entre a Igreja Católica e a Coroa portuguesa levou à cristianização forçada dos africanos civilizados'),
    ('e8100000-0000-4000-8000-000000002004'::uuid, 'e8000000-0000-4000-8000-000000000020'::uuid, 4::smallint, 'D', 'Como forma de resistência à opressão e para preservarem vivas suas tradições, os escravos incorporaram e adaptaram elementos do catolicismo à tradicional religiosidade africana'),
    ('e8100000-0000-4000-8000-000000002005'::uuid, 'e8000000-0000-4000-8000-000000000020'::uuid, 5::smallint, 'E', 'Os escravos de origem ioruba que vieram para o Brasil trouxeram consigo, seus costumes e a fé em Oxalá')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000020'::uuid)
on conflict (id) do nothing;

-- Q21 - geografia (Geografia do Brasil) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000021'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Geografia do Brasil',
  'IBFC',
  2017,
  21,
  'Assinale a alternativa correta. “que preto, que branco, que índio o quê? que branco, que índio, que preto o quê? que índio, que preto, que branco o quê? (...) aqui somos mulatos cafuzos pardos mamelucos sararás crilouros guaranisseis e judárabes orientupis orientupis (…) somos o que somos inclassificáveis” (adaptado) Inclassificáveis – Arnaldo Antunes A ciência considera que a espécie humana é una e que não existem raças. O fragmento da canção, que expressa a base cultural da população brasileira, indica um processo. Assinale a alternativa que corretamente corresponde a esse processo:',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000002101'::uuid, 'e8000000-0000-4000-8000-000000000021'::uuid, 1::smallint, 'A', 'genocídio indígena'),
    ('e8100000-0000-4000-8000-000000002102'::uuid, 'e8000000-0000-4000-8000-000000000021'::uuid, 2::smallint, 'B', 'hegemonia branca'),
    ('e8100000-0000-4000-8000-000000002103'::uuid, 'e8000000-0000-4000-8000-000000000021'::uuid, 3::smallint, 'C', 'permanência de população quilombola'),
    ('e8100000-0000-4000-8000-000000002104'::uuid, 'e8000000-0000-4000-8000-000000000021'::uuid, 4::smallint, 'D', 'miscigenação'),
    ('e8100000-0000-4000-8000-000000002105'::uuid, 'e8000000-0000-4000-8000-000000000021'::uuid, 5::smallint, 'E', 'europerização')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000021'::uuid)
on conflict (id) do nothing;

-- Q22 - geografia (Geografia do Brasil) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000022'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Geografia do Brasil',
  'IBFC',
  2017,
  22,
  'A classificação do relevo brasileiro elaborada por Jurandir Ross em 1989 se realizou compondo os estudos de Azis Ab’Saber e a análise das imagens de radar do projeto Radambrasil. Ela considera a existência de três grandes unidades de relevo, a saber: planícies, planaltos e depressões. Analise as afirmativas a seguir e assinale a alternativa que relaciona corretamente as unidades de relevo: I. formações marcadas por processos erosivos com grande atuação nas bordas das bacias sedimentares. II. formações geradas por deposição de sedimentos recentes de origem marinha, lacustre ou fluvial. III. formações circundadas por extensas áreas de depressões e que colocam em evidência os relevos mais altos que ofereceram maior dificuldade ao desgaste erosivo. Assinale a alternativa correta.',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000002201'::uuid, 'e8000000-0000-4000-8000-000000000022'::uuid, 1::smallint, 'A', 'I-Planícies; II-Planaltos; III-Depressões'),
    ('e8100000-0000-4000-8000-000000002202'::uuid, 'e8000000-0000-4000-8000-000000000022'::uuid, 2::smallint, 'B', 'I-Planaltos; II-Planícies; III-Depressões'),
    ('e8100000-0000-4000-8000-000000002203'::uuid, 'e8000000-0000-4000-8000-000000000022'::uuid, 3::smallint, 'C', 'I-Planícies; II-Depressões; III-Planaltos'),
    ('e8100000-0000-4000-8000-000000002204'::uuid, 'e8000000-0000-4000-8000-000000000022'::uuid, 4::smallint, 'D', 'I-Depressões; II-Planícies; III-Planaltos'),
    ('e8100000-0000-4000-8000-000000002205'::uuid, 'e8000000-0000-4000-8000-000000000022'::uuid, 5::smallint, 'E', 'I-Depressões; II-Planaltos; III-Planícies')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000022'::uuid)
on conflict (id) do nothing;

-- Q23 - geografia (Geografia do Brasil) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000023'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Geografia do Brasil',
  'IBFC',
  2017,
  23,
  'Assinale a alternativa correta. A chamada Revolução Verde teve início na segunda metade do século XX. Compreende a implantação de mudanças nas técnicas agrícolas e na estrutura fundiária, com vistas a aumentar a produção. Vários países do mundo implementaram suas medidas, incluindo o Brasil. Sobre a Revolução Verde e o seu contexto, assinale a alternativa correta:',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000002301'::uuid, 'e8000000-0000-4000-8000-000000000023'::uuid, 1::smallint, 'A', 'Compreende o cultivo familiar de sementes nãotransgênicas, mediante uso de adubação orgânica e emprego de força animal no preparo do solo'),
    ('e8100000-0000-4000-8000-000000002302'::uuid, 'e8000000-0000-4000-8000-000000000023'::uuid, 2::smallint, 'B', 'Objetiva a diversificação das espécies cultivadas, com uso intenso de adubação orgânica e emprego de força humana no preparo do solo'),
    ('e8100000-0000-4000-8000-000000002303'::uuid, 'e8000000-0000-4000-8000-000000000023'::uuid, 3::smallint, 'C', 'Consiste na política de retorno da população ao campo e preconiza o cultivo de culturas tradicionais'),
    ('e8100000-0000-4000-8000-000000002304'::uuid, 'e8000000-0000-4000-8000-000000000023'::uuid, 4::smallint, 'D', 'Tem início com a introdução de sementes transgênicas resistentes a herbicidas, combinação que facilita o manejo do campo'),
    ('e8100000-0000-4000-8000-000000002305'::uuid, 'e8000000-0000-4000-8000-000000000023'::uuid, 5::smallint, 'E', 'Enfatiza o uso de adubos químicos, fertilizantes e agrotóxicos, e considera a mecanização do preparo do solo')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000023'::uuid)
on conflict (id) do nothing;

-- Q24 - geografia (Geografia do Brasil) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000024'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Geografia do Brasil',
  'IBFC',
  2017,
  24,
  'O estudo da evolução histórica da indústria no Brasil permite compreender o desenvolvimento do setor, seus agentes e os interesses em disputa. Analise as afirmativas a seguir e assinale a alternativa correta: I. O período de 1930 a 1956 é caracterizado pela estratégia governamental de implantação de indústrias estatais nos setores de bens de produção e infraestrutura. II. O Plano de Metas, promovido por Juscelino Kubitschek, privilegiou o transporte rodoviário e acentuou a concentração do parque industrial na região Sudeste, agravando os contrastes regionais. III. A Superintendência do Desenvolvimento do Nordeste (SUDENE) foi criada durante o regime militar em 1970, período conhecido por “milagre econômico”. Estão corretas as afirmativas:',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000002401'::uuid, 'e8000000-0000-4000-8000-000000000024'::uuid, 1::smallint, 'A', 'I, apenas'),
    ('e8100000-0000-4000-8000-000000002402'::uuid, 'e8000000-0000-4000-8000-000000000024'::uuid, 2::smallint, 'B', 'I e II, apenas'),
    ('e8100000-0000-4000-8000-000000002403'::uuid, 'e8000000-0000-4000-8000-000000000024'::uuid, 3::smallint, 'C', 'I e III, apenas'),
    ('e8100000-0000-4000-8000-000000002404'::uuid, 'e8000000-0000-4000-8000-000000000024'::uuid, 4::smallint, 'D', 'II e III, apenas'),
    ('e8100000-0000-4000-8000-000000002405'::uuid, 'e8000000-0000-4000-8000-000000000024'::uuid, 5::smallint, 'E', 'I, II e III')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000024'::uuid)
on conflict (id) do nothing;

-- Q25 - geografia (Geografia do Brasil) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000025'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Geografia do Brasil',
  'IBFC',
  2017,
  25,
  'O Brasil adota o horário de verão em diversas regiões do país com o objetivo de economizar energia. Assinale a alternativa na qual está contida a principal razão para que não haja abrangência nacional desse instituto:',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000002501'::uuid, 'e8000000-0000-4000-8000-000000000025'::uuid, 1::smallint, 'A', 'A maior duração da luminosidade natural durante o verão nos estados brasileiros mais distantes da linha do equador'),
    ('e8100000-0000-4000-8000-000000002502'::uuid, 'e8000000-0000-4000-8000-000000000025'::uuid, 2::smallint, 'B', 'A concentração de pólos consumidores de energia nas regiões Sudeste e Sul'),
    ('e8100000-0000-4000-8000-000000002503'::uuid, 'e8000000-0000-4000-8000-000000000025'::uuid, 3::smallint, 'C', 'O pleno atendimento da rede de energia elétrica nas regiões Norte e Nordeste'),
    ('e8100000-0000-4000-8000-000000002504'::uuid, 'e8000000-0000-4000-8000-000000000025'::uuid, 4::smallint, 'D', 'A vocação regional para o turismo, que não se beneficia do instituto'),
    ('e8100000-0000-4000-8000-000000002505'::uuid, 'e8000000-0000-4000-8000-000000000025'::uuid, 5::smallint, 'E', 'A existência de quatro fusos horários distintos no país, e a complexidade em coordená-los')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000025'::uuid)
on conflict (id) do nothing;

-- Q26 - atualidades (Atualidades) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000026'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Atualidades',
  'IBFC',
  2017,
  26,
  'Assinale a alternativa correta. Em Abril de 2017, os Estados Unidos lançaram pela primeira vez a MOAB GBU-43, considerada a mais potente bomba não nuclear. A bomba foi utilizada em uma operação de combate ao grupo terrorista Estado Islâmico (EI) e ocorreu:',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000002601'::uuid, 'e8000000-0000-4000-8000-000000000026'::uuid, 1::smallint, 'A', 'No Afeganistão'),
    ('e8100000-0000-4000-8000-000000002602'::uuid, 'e8000000-0000-4000-8000-000000000026'::uuid, 2::smallint, 'B', 'Na Síria'),
    ('e8100000-0000-4000-8000-000000002603'::uuid, 'e8000000-0000-4000-8000-000000000026'::uuid, 3::smallint, 'C', 'No Iraque'),
    ('e8100000-0000-4000-8000-000000002604'::uuid, 'e8000000-0000-4000-8000-000000000026'::uuid, 4::smallint, 'D', 'Na Turquia'),
    ('e8100000-0000-4000-8000-000000002605'::uuid, 'e8000000-0000-4000-8000-000000000026'::uuid, 5::smallint, 'E', 'No Irã')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000026'::uuid)
on conflict (id) do nothing;

-- Q27 - atualidades (Atualidades) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000027'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Atualidades',
  'IBFC',
  2017,
  27,
  'Assinale a alternativa correta. Devido à crise política e econômica que vem ocorrendo na Venezuela, a escassez de alimentos, produtos básicos, medicamentos e empregos, milhares de venezuelanos estão imigrando para o Brasil em busca de melhor qualidade de vida. O estado brasileiro que serve como principal porta de entrada para a maioria desses imigrantes venezuelanos é:',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000002701'::uuid, 'e8000000-0000-4000-8000-000000000027'::uuid, 1::smallint, 'A', 'Amazonas'),
    ('e8100000-0000-4000-8000-000000002702'::uuid, 'e8000000-0000-4000-8000-000000000027'::uuid, 2::smallint, 'B', 'Acre'),
    ('e8100000-0000-4000-8000-000000002703'::uuid, 'e8000000-0000-4000-8000-000000000027'::uuid, 3::smallint, 'C', 'Roraima'),
    ('e8100000-0000-4000-8000-000000002704'::uuid, 'e8000000-0000-4000-8000-000000000027'::uuid, 4::smallint, 'D', 'Amapá'),
    ('e8100000-0000-4000-8000-000000002705'::uuid, 'e8000000-0000-4000-8000-000000000027'::uuid, 5::smallint, 'E', 'Rondônia')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000027'::uuid)
on conflict (id) do nothing;

-- Q28 - atualidades (Atualidades) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000028'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Atualidades',
  'IBFC',
  2017,
  28,
  'Assinale a alternativa correta. Em maio de 2017 em um boletim do Ministério da Saúde foram confirmados 756 casos e 259 mortes devido à febre amarela silvestre no Brasil. Esse é o maior surto de febre amarela das últimas décadas. As infecções ocorrem em regiões de mata e/ou rurais, a doença é transmitida pelos mosquitos dos gêneros Sabethes e Haemagogus. A febre amarela silvestre que vem ocorrendo em vários estados brasileiros é uma infecção que ocorre devido a: (Texto adaptado de G1- 15/05/2017)',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000002801'::uuid, 'e8000000-0000-4000-8000-000000000028'::uuid, 1::smallint, 'A', 'Fungo'),
    ('e8100000-0000-4000-8000-000000002802'::uuid, 'e8000000-0000-4000-8000-000000000028'::uuid, 2::smallint, 'B', 'Bactéria'),
    ('e8100000-0000-4000-8000-000000002803'::uuid, 'e8000000-0000-4000-8000-000000000028'::uuid, 3::smallint, 'C', 'Protozoário'),
    ('e8100000-0000-4000-8000-000000002804'::uuid, 'e8000000-0000-4000-8000-000000000028'::uuid, 4::smallint, 'D', 'Vírus'),
    ('e8100000-0000-4000-8000-000000002805'::uuid, 'e8000000-0000-4000-8000-000000000028'::uuid, 5::smallint, 'E', 'Nematelmintos')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000028'::uuid)
on conflict (id) do nothing;

-- Q29 - atualidades (Atualidades) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000029'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Atualidades',
  'IBFC',
  2017,
  29,
  'Assinale a alternativa correta. Em maio de 2017, Emmanuel Macron, de 39 anos, tornou-se o político mais jovem a assumir a Presidência da França. O candidato venceu a disputa após derrotar a líder de extrema direita Marine Le Pen. A candidatura de Marine Le Pen repercutiu internacionalmente principalmente em razão de suas propostas controversas. Dentre as principais promessas de campanha de Marine Le Pen estava:',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000002901'::uuid, 'e8000000-0000-4000-8000-000000000029'::uuid, 1::smallint, 'A', 'Cortar relações diplomáticas com os Estados Unidos, devido à política anti-imigração proposta por Donald Trump'),
    ('e8100000-0000-4000-8000-000000002902'::uuid, 'e8000000-0000-4000-8000-000000000029'::uuid, 2::smallint, 'B', 'A saída da França da União Europeia e combate à imigração ilegal no país'),
    ('e8100000-0000-4000-8000-000000002903'::uuid, 'e8000000-0000-4000-8000-000000000029'::uuid, 3::smallint, 'C', 'Projeto para reformar a União Europeia e fortalecer as relações políticas e comerciais entre os países que fazem parte desse bloco econômico'),
    ('e8100000-0000-4000-8000-000000002904'::uuid, 'e8000000-0000-4000-8000-000000000029'::uuid, 4::smallint, 'D', 'Formar uma aliança com a Alemanha e outros países que sofreram atentados terroristas para enviar tropas armadas à Síria, para combater o grupo extremista Estado Islâmico'),
    ('e8100000-0000-4000-8000-000000002905'::uuid, 'e8000000-0000-4000-8000-000000000029'::uuid, 5::smallint, 'E', 'Encabeçar juntamente com a União Europeia novas sansões econômicas à Rússia devido à anexação da Criméia')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000029'::uuid)
on conflict (id) do nothing;

-- Q30 - atualidades (Atualidades) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000030'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Atualidades',
  'IBFC',
  2017,
  30,
  'Assinale a alternativa correta. “R$ 500 milhões. Esse é o valor estimado pelo empresário, proprietário do grupo JBS, em repasses feitos a políticos nos últimos anos. A afirmação foi feita durante depoimento à Procuradoria-Geral da República gravado em 7 de abril de 2017”. (Uol Notícias - 19/05/2017) O empresário mencionado na notícia acima, investigado na Operação Lava Jato e que também é o autor da gravação do áudio em conversa polêmica com o presidente Michel Temer, no Palácio do Jaburu, em março de 2017 é:',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000003001'::uuid, 'e8000000-0000-4000-8000-000000000030'::uuid, 1::smallint, 'A', 'Geddel Vieira'),
    ('e8100000-0000-4000-8000-000000003002'::uuid, 'e8000000-0000-4000-8000-000000000030'::uuid, 2::smallint, 'B', 'Jorge Rachid'),
    ('e8100000-0000-4000-8000-000000003003'::uuid, 'e8000000-0000-4000-8000-000000000030'::uuid, 3::smallint, 'C', 'Francisco de Assis'),
    ('e8100000-0000-4000-8000-000000003004'::uuid, 'e8000000-0000-4000-8000-000000000030'::uuid, 4::smallint, 'D', 'Osmar Serraglio'),
    ('e8100000-0000-4000-8000-000000003005'::uuid, 'e8000000-0000-4000-8000-000000000030'::uuid, 5::smallint, 'E', 'Joesley Batista')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000030'::uuid)
on conflict (id) do nothing;

-- Q31 - direito-constitucional (Direito Constitucional) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000031'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Direito Constitucional',
  'IBFC',
  2017,
  31,
  'Assinale a alternativa que completa corretamente a lacuna. O poder capaz de criar uma nova realidade a partir da elaboração de uma Constituição Federal é chamado___________________________.',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000003101'::uuid, 'e8000000-0000-4000-8000-000000000031'::uuid, 1::smallint, 'A', 'Poder Constituinte Originário'),
    ('e8100000-0000-4000-8000-000000003102'::uuid, 'e8000000-0000-4000-8000-000000000031'::uuid, 2::smallint, 'B', 'Poder Constituinte Derivado'),
    ('e8100000-0000-4000-8000-000000003103'::uuid, 'e8000000-0000-4000-8000-000000000031'::uuid, 3::smallint, 'C', 'Poder Constituinte de Grau Inicial'),
    ('e8100000-0000-4000-8000-000000003104'::uuid, 'e8000000-0000-4000-8000-000000000031'::uuid, 4::smallint, 'D', 'Poder Constituinte Contextual'),
    ('e8100000-0000-4000-8000-000000003105'::uuid, 'e8000000-0000-4000-8000-000000000031'::uuid, 5::smallint, 'E', 'Poder Constituinte Estruturativo')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000031'::uuid)
on conflict (id) do nothing;

-- Q32 - direito-constitucional (Direito Constitucional) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000032'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Direito Constitucional',
  'IBFC',
  2017,
  32,
  'Assinale a alternativa correta sobre os remédios constitucionais nos termos da Constituição da República Federativa do Brasil.',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000003201'::uuid, 'e8000000-0000-4000-8000-000000000032'::uuid, 1::smallint, 'A', 'Conceder-se-á Habeas Corpus para proteger direito líquido e certo, não amparado por habeas data, quando o responsável pela ilegalidade ou abuso de poder for autoridade pública ou agente de pessoa jurídica no exercício de atribuições do Poder Público'),
    ('e8100000-0000-4000-8000-000000003202'::uuid, 'e8000000-0000-4000-8000-000000000032'::uuid, 2::smallint, 'B', 'Conceder-se-á mandado de segurança para proteger direito líquido e certo, não amparado por habeas corpus ou habeas data, quando o responsável pela ilegalidade ou abuso de poder for autoridade pública, não se aplicando essa regra ao agente de pessoa jurídica no exercício de atribuições do Poder Público'),
    ('e8100000-0000-4000-8000-000000003203'::uuid, 'e8000000-0000-4000-8000-000000000032'::uuid, 3::smallint, 'C', 'Conceder-se-á habeas data para proteger direito líquido e certo, não amparado por habeas corpus, quando o responsável pela ilegalidade ou abuso de poder for autoridade pública, não se aplicando essa regra ao agente de pessoa jurídica no exercício de atribuições do Poder Público'),
    ('e8100000-0000-4000-8000-000000003204'::uuid, 'e8000000-0000-4000-8000-000000000032'::uuid, 4::smallint, 'D', 'Conceder-se-á mandado de segurança para proteger direito líquido e certo, não amparado por habeas corpus ou habeas data, quando o responsável pela ilegalidade ou abuso de poder for autoridade pública ou agente de pessoa jurídica no exercício de atribuições do Poder Público'),
    ('e8100000-0000-4000-8000-000000003205'::uuid, 'e8000000-0000-4000-8000-000000000032'::uuid, 5::smallint, 'E', 'Conceder-se-á mandado de segurança para proteger direito líquido e certo, não amparado por habeas corpus ou habeas data, quando o responsável pela ilegalidade ou abuso de poder for autoridade pública ou agente de pessoa jurídica no exercício de atribuições da iniciativa privada')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000032'::uuid)
on conflict (id) do nothing;

-- Q33 - direito-constitucional (Direito Constitucional) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000033'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Direito Constitucional',
  'IBFC',
  2017,
  33,
  'Assinale a alternativa correta sobre a condição de uma criança nascida no Brasil, enquanto seus pais estejam visitando o país como turistas, nos termos da Constituição da República Federativa do Brasil.',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000003301'::uuid, 'e8000000-0000-4000-8000-000000000033'::uuid, 1::smallint, 'A', 'Brasileira naturalizada'),
    ('e8100000-0000-4000-8000-000000003302'::uuid, 'e8000000-0000-4000-8000-000000000033'::uuid, 2::smallint, 'B', 'Estrangeira'),
    ('e8100000-0000-4000-8000-000000003303'::uuid, 'e8000000-0000-4000-8000-000000000033'::uuid, 3::smallint, 'C', 'Estrangeira residente'),
    ('e8100000-0000-4000-8000-000000003304'::uuid, 'e8000000-0000-4000-8000-000000000033'::uuid, 4::smallint, 'D', 'Brasileira desde que seja sua opção voluntária, assim declarada por pelo menos um dos genitores'),
    ('e8100000-0000-4000-8000-000000003305'::uuid, 'e8000000-0000-4000-8000-000000000033'::uuid, 5::smallint, 'E', 'Brasileira nata')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000033'::uuid)
on conflict (id) do nothing;

-- Q34 - direito-constitucional (Direito Constitucional) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000034'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Direito Constitucional',
  'IBFC',
  2017,
  34,
  'Assinale a alternativa correta sobre a idade mínima para candidatura nos termos da Constituição da República Federativa do Brasil.',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000003401'::uuid, 'e8000000-0000-4000-8000-000000000034'::uuid, 1::smallint, 'A', 'Vinte e um anos para o cargo de Presidente da República e dezoito anos para o cargo de Vereador'),
    ('e8100000-0000-4000-8000-000000003402'::uuid, 'e8000000-0000-4000-8000-000000000034'::uuid, 2::smallint, 'B', 'Trinta e cinco anos para o cargo de Senador e dezoito anos para o cargo de Vereador'),
    ('e8100000-0000-4000-8000-000000003403'::uuid, 'e8000000-0000-4000-8000-000000000034'::uuid, 3::smallint, 'C', 'Trinta e cinco anos para o cargo de Presidente da República e dezoito anos para o cargo de Deputado Estadual'),
    ('e8100000-0000-4000-8000-000000003404'::uuid, 'e8000000-0000-4000-8000-000000000034'::uuid, 4::smallint, 'D', 'Trinta anos para o cargo de Deputado Federal e Vinte e cinco anos para o cargo de Vereador'),
    ('e8100000-0000-4000-8000-000000003405'::uuid, 'e8000000-0000-4000-8000-000000000034'::uuid, 5::smallint, 'E', 'Trinta e cinco anos para o cargo de Presidente da República e dezoito anos para o cargo de Deputado Federal')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000034'::uuid)
on conflict (id) do nothing;

-- Q35 - direito-constitucional (Direito Constitucional) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000035'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Direito Constitucional',
  'IBFC',
  2017,
  35,
  'Assinale a alternativa correta sobre a Administração Pública, nos termos da Constituição da República Federativa do Brasil.',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000003501'::uuid, 'e8000000-0000-4000-8000-000000000035'::uuid, 1::smallint, 'A', 'Os atos de improbidade administrativa importarão a suspensão dos direitos políticos, a perda da função pública, a indisponibilidade dos bens e o ressarcimento ao erário, na forma e gradação previstas em lei, ficando excluída a possibilidade da ação penal cabível'),
    ('e8100000-0000-4000-8000-000000003502'::uuid, 'e8000000-0000-4000-8000-000000000035'::uuid, 2::smallint, 'B', 'Não haverá prescrição para ilícitos praticados por qualquer agente, servidor ou não, que causem prejuízos ao erário'),
    ('e8100000-0000-4000-8000-000000003503'::uuid, 'e8000000-0000-4000-8000-000000000035'::uuid, 3::smallint, 'C', 'A lei estabelecerá os prazos de prescrição para ilícitos praticados por qualquer agente, servidor ou não, que causem prejuízos ao erário, afastadas quaisquer ações de ressarcimento'),
    ('e8100000-0000-4000-8000-000000003504'::uuid, 'e8000000-0000-4000-8000-000000000035'::uuid, 4::smallint, 'D', 'Os atos de improbidade administrativa importarão a suspensão dos direitos políticos, a perda da função pública, a indisponibilidade dos bens e o ressarcimento ao erário, na forma e gradação previstas em lei, sem prejuízo da ação penal cabível'),
    ('e8100000-0000-4000-8000-000000003505'::uuid, 'e8000000-0000-4000-8000-000000000035'::uuid, 5::smallint, 'E', 'As pessoas jurídicas de direito público e as de direito privado prestadoras de serviços públicos responderão pelos danos que seus agentes, nessa qualidade, causarem a terceiros, ficando afastado o direito de regresso contra o responsável nos casos de dolo ou culpa')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000035'::uuid)
on conflict (id) do nothing;

-- Q36 - direito-constitucional (Direito Constitucional) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000036'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Direito Constitucional',
  'IBFC',
  2017,
  36,
  'Assinale a alternativa correta sobre o Servidor Público, nos termos da Constituição da República Federativa do Brasil.',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000003601'::uuid, 'e8000000-0000-4000-8000-000000000036'::uuid, 1::smallint, 'A', 'São estáveis após três anos de efetivo exercício, os servidores nomeados para cargo de provimento efetivo em virtude de concurso público e o servidor público estável só perderá o cargo em virtude de sentença judicial transitada em julgado'),
    ('e8100000-0000-4000-8000-000000003602'::uuid, 'e8000000-0000-4000-8000-000000000036'::uuid, 2::smallint, 'B', 'São estáveis após cinco anos de efetivo exercício os servidores nomeados para cargo de provimento efetivo em virtude de concurso público e o servidor público estável só perderá o cargo em virtude de sentença judicial transitada em julgado'),
    ('e8100000-0000-4000-8000-000000003603'::uuid, 'e8000000-0000-4000-8000-000000000036'::uuid, 3::smallint, 'C', 'São estáveis após três anos de efetivo exercício os servidores nomeados para cargo de provimento efetivo em virtude de concurso público e o servidor público estável perderá o cargo, entre outras hipóteses, em virtude de sentença judicial transitada em julgado'),
    ('e8100000-0000-4000-8000-000000003604'::uuid, 'e8000000-0000-4000-8000-000000000036'::uuid, 4::smallint, 'D', 'São estáveis após cinco anos de efetivo exercício os servidores nomeados para cargo de provimento efetivo em virtude de concurso público e o servidor público estável só perderá o cargo mediante processo administrativo em que lhe seja assegurada ampla defesa'),
    ('e8100000-0000-4000-8000-000000003605'::uuid, 'e8000000-0000-4000-8000-000000000036'::uuid, 5::smallint, 'E', 'São estáveis após três anos de efetivo exercício os servidores nomeados para cargo de provimento efetivo em virtude de concurso público e o servidor público estável só perderá o cargo mediante processo administrativo em que lhe seja assegurada ampla defesa')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000036'::uuid)
on conflict (id) do nothing;

-- Q37 - direito-constitucional (Direito Constitucional) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000037'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Direito Constitucional',
  'IBFC',
  2017,
  37,
  'Assinale a alternativa correta sobre a segurança pública nos termos da Constituição da República Federativa do Brasil.',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000003701'::uuid, 'e8000000-0000-4000-8000-000000000037'::uuid, 1::smallint, 'A', 'A polícia federal, instituída por lei como órgão provisório, organizado e mantido pela União e estruturado em carreira'),
    ('e8100000-0000-4000-8000-000000003702'::uuid, 'e8000000-0000-4000-8000-000000000037'::uuid, 2::smallint, 'B', 'A polícia federal, instituída por lei como órgão permanente, organizado e mantido pela União e pelos Estados e estruturado em carreira'),
    ('e8100000-0000-4000-8000-000000003703'::uuid, 'e8000000-0000-4000-8000-000000000037'::uuid, 3::smallint, 'C', 'A polícia federal, instituída por lei como órgão provisório, organizado e mantido pela União e pelos Estados e estruturado em carreira'),
    ('e8100000-0000-4000-8000-000000003704'::uuid, 'e8000000-0000-4000-8000-000000000037'::uuid, 4::smallint, 'D', 'A polícia federal, instituída por lei como órgão permanente, organizado e mantido pela União e pelos Estados e não estruturado em carreira'),
    ('e8100000-0000-4000-8000-000000003705'::uuid, 'e8000000-0000-4000-8000-000000000037'::uuid, 5::smallint, 'E', 'A polícia federal, instituída por lei como órgão permanente, organizado e mantido pela União e estruturado em carreira')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000037'::uuid)
on conflict (id) do nothing;

-- Q38 - direito-constitucional (Direito Constitucional) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000038'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Direito Constitucional',
  'IBFC',
  2017,
  38,
  'Assinale a alternativa correta sobre a Defensoria Pública nos termos da Constituição do Estado da Bahia.',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000003801'::uuid, 'e8000000-0000-4000-8000-000000000038'::uuid, 1::smallint, 'A', 'O Defensor Público-Geral será nomeado pelo Governador e escolhido, dentre os integrantes da carreira com mais de 35 anos de idade, de lista tríplice composta pelos candidatos mais votados pelos Defensores Públicos, no efetivo exercício de suas funções'),
    ('e8100000-0000-4000-8000-000000003802'::uuid, 'e8000000-0000-4000-8000-000000000038'::uuid, 2::smallint, 'B', 'O Defensor Público-Geral será nomeado pelo Governador e escolhido, dentre os integrantes da carreira com mais de 30 anos de idade, de lista tríplice composta pelos candidatos melhor classificados no Concurso Público específico para a função de Defensor Público-Geral'),
    ('e8100000-0000-4000-8000-000000003803'::uuid, 'e8000000-0000-4000-8000-000000000038'::uuid, 3::smallint, 'C', 'O Defensor Público-Geral será nomeado pelo Presidente da Ordem dos Advogados do Brasil e escolhido, dentre os integrantes da carreira com mais de 35 anos de idade, de lista tríplice composta pelos candidatos mais votados pelos Advogados, no efetivo exercício de suas funções'),
    ('e8100000-0000-4000-8000-000000003804'::uuid, 'e8000000-0000-4000-8000-000000000038'::uuid, 4::smallint, 'D', 'O Defensor Público-Geral será nomeado pelo Presidente do Tribunal de Justiça e escolhido, dentre os integrantes da carreira com mais de 25 anos de idade, de lista tríplice composta pelos candidatos melhor classificados no Concurso Público específico para a função de Defensor Público-Geral'),
    ('e8100000-0000-4000-8000-000000003805'::uuid, 'e8000000-0000-4000-8000-000000000038'::uuid, 5::smallint, 'E', 'O Defensor Público-Geral será nomeado pelo Presidente da Ordem dos Advogados do Brasil e escolhido, dentre os integrantes da carreira com mais de 30 anos de idade, de lista tríplice composta pelos candidatos mais votados pelos Defensores Públicos e Promotores de Justiça, no efetivo exercício de suas funções ou em afastamento')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000038'::uuid)
on conflict (id) do nothing;

-- Q39 - direitos-humanos (Direitos Humanos) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000039'::uuid,
  (select id from public.materias where slug = 'direitos-humanos'),
  'Direitos Humanos',
  'IBFC',
  2017,
  39,
  'Considere as disposições da Declaração Universal dos Direitos Humanos/1948 sobre o respeito aos direitos humanos e assinale a alternativa correta.',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000003901'::uuid, 'e8000000-0000-4000-8000-000000000039'::uuid, 1::smallint, 'A', 'Deve-se considerar que o desprezo e o desrespeito pelos direitos humanos resultaram em atos compreensíveis que ultrajaram a consciência da Humanidade e que o advento de um mundo em que todos gozem de liberdade de palavra, de crença e da liberdade de viverem a salvo do temor e da necessidade foi proclamado como a mais alta aspiração do ser humano comum'),
    ('e8100000-0000-4000-8000-000000003902'::uuid, 'e8000000-0000-4000-8000-000000000039'::uuid, 2::smallint, 'B', 'Deve-se considerar que o desprezo e o desrespeito pelos direitos humanos resultaram em atos compreensíveis que ultrajaram a consciência da Humanidade e que a crença em um mundo em que todos gozem de liberdade de palavra, de crença e da liberdade de viverem a salvo do temor e da necessidade é de impossível aplicação prática'),
    ('e8100000-0000-4000-8000-000000003903'::uuid, 'e8000000-0000-4000-8000-000000000039'::uuid, 3::smallint, 'C', 'Deve-se considerar que o desprezo e o desrespeito pelos direitos humanos resultaram em atos políticos justificáveis que ultrajaram a consciência da Humanidade e que a crença em um mundo em que todos gozem de liberdade de palavra, de crença e da liberdade de viverem a salvo do temor e da necessidade é de impossível aplicação técnica'),
    ('e8100000-0000-4000-8000-000000003904'::uuid, 'e8000000-0000-4000-8000-000000000039'::uuid, 4::smallint, 'D', 'Deve-se considerar que o desprezo e o desrespeito pelos direitos humanos resultaram em atos politicamente aceitáveis que resultam da natureza da Humanidade e que o advento de um mundo em que todos gozem de liberdade de palavra, de crença e da liberdade de viverem a salvo do temor e da necessidade foi proclamado como a mais alta aspiração do ser humano mais evoluído culturalmente'),
    ('e8100000-0000-4000-8000-000000003905'::uuid, 'e8000000-0000-4000-8000-000000000039'::uuid, 5::smallint, 'E', 'Deve-se considerar que o desprezo e o desrespeito pelos direitos humanos resultaram em atos bárbaros que ultrajaram a consciência da Humanidade e que o advento de um mundo em que todos gozem de liberdade de palavra, de crença e da liberdade de viverem a salvo do temor e da necessidade foi proclamado como a mais alta aspiração do ser humano comum')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000039'::uuid)
on conflict (id) do nothing;

-- Q40 - direitos-humanos (Direitos Humanos) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000040'::uuid,
  (select id from public.materias where slug = 'direitos-humanos'),
  'Direitos Humanos',
  'IBFC',
  2017,
  40,
  'Assinale a alternativa correta. Considere as disposições da Declaração Universal dos Direitos Humanos/1948 sobre distinção e assinale a alternativa correta.',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000004001'::uuid, 'e8000000-0000-4000-8000-000000000040'::uuid, 1::smallint, 'A', 'Poderá ser feita qualquer distinção fundada na condição política, jurídica ou internacional do país ou território a que pertença uma pessoa, quer se trate de um território independente, sob tutela, sem governo próprio, quer sujeito a qualquer outra limitação de soberania'),
    ('e8100000-0000-4000-8000-000000004002'::uuid, 'e8000000-0000-4000-8000-000000000040'::uuid, 2::smallint, 'B', 'Poderá ser feita distinção fundada na condição política, vedada qualquer distinção fundada na condição jurídica ou internacional do país ou território a que pertença uma pessoa, quer se trate de um território independente, sob tutela, sem governo próprio, quer sujeito a qualquer outra limitação de soberania'),
    ('e8100000-0000-4000-8000-000000004003'::uuid, 'e8000000-0000-4000-8000-000000000040'::uuid, 3::smallint, 'C', 'Poderá ser feita distinção fundada na condição jurídica, vedada qualquer distinção fundada na condição política ou internacional do país ou território a que pertença uma pessoa, quer se trate de um território independente, sob tutela, sem governo próprio, quer sujeito a qualquer outra limitação de soberania'),
    ('e8100000-0000-4000-8000-000000004004'::uuid, 'e8000000-0000-4000-8000-000000000040'::uuid, 4::smallint, 'D', 'Não será feita nenhuma distinção fundada na condição política, jurídica ou internacional do país ou território a que pertença uma pessoa, quer se trate de um território independente, sob tutela, sem governo próprio, quer sujeito a qualquer outra limitação de soberania'),
    ('e8100000-0000-4000-8000-000000004005'::uuid, 'e8000000-0000-4000-8000-000000000040'::uuid, 5::smallint, 'E', 'Poderá ser feita distinção fundada na condição internacional, vedada qualquer distinção fundada na condição jurídica ou política do país ou território a que pertença uma pessoa, quer se trate de um território independente, sob tutela, sem governo próprio, quer sujeito a qualquer outra limitação de soberania')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000040'::uuid)
on conflict (id) do nothing;

-- Q41 - direitos-humanos (Direitos Humanos) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000041'::uuid,
  (select id from public.materias where slug = 'direitos-humanos'),
  'Direitos Humanos',
  'IBFC',
  2017,
  41,
  'Considere as disposições da Declaração Universal dos Direitos Humanos/1948 sobre a presunção de inocência e assinale a alternativa correta.',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000004101'::uuid, 'e8000000-0000-4000-8000-000000000041'::uuid, 1::smallint, 'A', 'Todo ser humano acusado de um ato delituoso tem o direito de ser presumido inocente até que a sua culpabilidade tenha sido provada de acordo com a lei, em julgamento público no qual lhe tenham sido asseguradas todas as garantias necessárias à sua defesa'),
    ('e8100000-0000-4000-8000-000000004102'::uuid, 'e8000000-0000-4000-8000-000000000041'::uuid, 2::smallint, 'B', 'Todo ser humano com nacionalidade reconhecida em âmbito interno, acusado de um ato delituoso tem o direito de ser presumido inocente até que a sua culpabilidade tenha sido provada de acordo com a lei, em julgamento público no qual lhe tenham sido asseguradas todas as garantias necessárias à sua defesa'),
    ('e8100000-0000-4000-8000-000000004103'::uuid, 'e8000000-0000-4000-8000-000000000041'::uuid, 3::smallint, 'C', 'Todo ser humano com permanência no território interno reconhecida em âmbito judicial, acusado de um ato delituoso tem o direito de ser presumido inocente até que a sua culpabilidade tenha sido questionada de acordo com a lei, em julgamento público no qual lhe tenham sido asseguradas todas as garantias necessárias à sua defesa'),
    ('e8100000-0000-4000-8000-000000004104'::uuid, 'e8000000-0000-4000-8000-000000000041'::uuid, 4::smallint, 'D', 'Todo ser humano, acusado de um ato delituoso tem o direito de ser presumido inocente até que a sua culpabilidade tenha sido provada de acordo com a lei, em julgamento público ou secreto no qual lhe tenham sido asseguradas todas as garantias necessárias à sua defesa'),
    ('e8100000-0000-4000-8000-000000004105'::uuid, 'e8000000-0000-4000-8000-000000000041'::uuid, 5::smallint, 'E', 'Todo ser humano com permanência no território interno reconhecida em âmbito judicial, acusado de um ato delituoso tem o direito de ser presumido inocente até que a sua culpabilidade tenha sido questionada de acordo com a lei, em julgamento público ou secreto no qual lhe tenham sido asseguradas todas as garantias necessárias à sua defesa')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000041'::uuid)
on conflict (id) do nothing;

-- Q42 - direitos-humanos (Direitos Humanos) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000042'::uuid,
  (select id from public.materias where slug = 'direitos-humanos'),
  'Direitos Humanos',
  'IBFC',
  2017,
  42,
  'Considere as disposições da Declaração Universal dos Direitos Humanos/1948 sobre liberdade de locomoção e assinale a alternativa correta.',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000004201'::uuid, 'e8000000-0000-4000-8000-000000000042'::uuid, 1::smallint, 'A', 'Todo ser humano tem direito à liberdade de locomoção, mas não de residência dentro das fronteiras de cada Estado'),
    ('e8100000-0000-4000-8000-000000004202'::uuid, 'e8000000-0000-4000-8000-000000000042'::uuid, 2::smallint, 'B', 'Todo ser humano tem direito à liberdade de residência, mas não de locomoção dentro das fronteiras de cada Estado'),
    ('e8100000-0000-4000-8000-000000004203'::uuid, 'e8000000-0000-4000-8000-000000000042'::uuid, 3::smallint, 'C', 'Todo ser humano tem direito à liberdade de locomoção e residência dentro das fronteiras de cada Estado'),
    ('e8100000-0000-4000-8000-000000004204'::uuid, 'e8000000-0000-4000-8000-000000000042'::uuid, 4::smallint, 'D', 'Todo ser humano tem direito à liberdade de locomoção e residência dentro das fronteiras de cada Estado, apenas se for nacional'),
    ('e8100000-0000-4000-8000-000000004205'::uuid, 'e8000000-0000-4000-8000-000000000042'::uuid, 5::smallint, 'E', 'Todo ser humano tem direito à liberdade de locomoção e residência dentro das fronteiras de cada Estado, apenas se não for nacional')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000042'::uuid)
on conflict (id) do nothing;

-- Q43 - direitos-humanos (Direitos Humanos) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000043'::uuid,
  (select id from public.materias where slug = 'direitos-humanos'),
  'Direitos Humanos',
  'IBFC',
  2017,
  43,
  'Considere as disposições da Declaração Universal dos Direitos Humanos/1948 sobre matrimônio e assinale a alternativa correta.',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000004301'::uuid, 'e8000000-0000-4000-8000-000000000043'::uuid, 1::smallint, 'A', 'Os homens e mulheres de maior idade, sem qualquer restrição de raça, nacionalidade ou religião, têm o direito de contrair matrimônio e fundar uma família'),
    ('e8100000-0000-4000-8000-000000004302'::uuid, 'e8000000-0000-4000-8000-000000000043'::uuid, 2::smallint, 'B', 'Os homens e mulheres com mais de vinte anos de idade, sem qualquer restrição de raça, nacionalidade ou religião, têm o direito de contrair matrimônio e fundar uma família'),
    ('e8100000-0000-4000-8000-000000004303'::uuid, 'e8000000-0000-4000-8000-000000000043'::uuid, 3::smallint, 'C', 'Os homens e mulheres com mais de dezesseis anos de idade, sem qualquer restrição de raça, nacionalidade ou religião, têm o direito de contrair matrimônio e fundar uma família'),
    ('e8100000-0000-4000-8000-000000004304'::uuid, 'e8000000-0000-4000-8000-000000000043'::uuid, 4::smallint, 'D', 'Os homens e mulheres com mais de vinte e um anos de idade, sem qualquer restrição de raça, nacionalidade ou religião, têm o direito de contrair matrimônio e fundar uma família'),
    ('e8100000-0000-4000-8000-000000004305'::uuid, 'e8000000-0000-4000-8000-000000000043'::uuid, 5::smallint, 'E', 'Os homens e mulheres com mais de quinze anos de idade, sem qualquer restrição de raça, nacionalidade ou religião, têm o direito de contrair matrimônio e fundar uma família')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000043'::uuid)
on conflict (id) do nothing;

-- Q44 - direitos-humanos (Direitos Humanos) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000044'::uuid,
  (select id from public.materias where slug = 'direitos-humanos'),
  'Direitos Humanos',
  'IBFC',
  2017,
  44,
  'Considere as disposições do Pacto Internacional dos Direitos Econômicos, Sociais e Culturais sobre o trabalho e assinale a alternativa correta.',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000004401'::uuid, 'e8000000-0000-4000-8000-000000000044'::uuid, 1::smallint, 'A', 'Os Estados Partes do referido Pacto reconhecem o direito de toda pessoa de gozar de condições de trabalho justas e favoráveis, que assegurem especialmente, uma remuneração que proporcione, no mínimo, a todos os trabalhadores registrados um salário equitativo e uma remuneração igual por um trabalho de igual valor, sem qualquer distinção'),
    ('e8100000-0000-4000-8000-000000004402'::uuid, 'e8000000-0000-4000-8000-000000000044'::uuid, 2::smallint, 'B', 'Os Estados Partes do referido Pacto reconhecem o direito de toda pessoa de gozar de condições de trabalho justas e favoráveis, que assegurem especialmente, uma remuneração que proporcione, no mínimo, a todos os trabalhadores um salário equitativo e uma remuneração igual por um trabalho de igual valor, sem qualquer distinção'),
    ('e8100000-0000-4000-8000-000000004403'::uuid, 'e8000000-0000-4000-8000-000000000044'::uuid, 3::smallint, 'C', 'Os Estados Partes do referido Pacto reconhecem o direito de toda pessoa de gozar de condições de trabalho justas e favoráveis, que assegurem especialmente, uma remuneração que proporcione, no mínimo, a todos os trabalhadores registrados um salário equitativo e uma remuneração igual por um trabalho de igual valor, sem qualquer distinção, exceto a de gênero'),
    ('e8100000-0000-4000-8000-000000004404'::uuid, 'e8000000-0000-4000-8000-000000000044'::uuid, 4::smallint, 'D', 'Os Estados Partes do referido Pacto reconhecem o direito de toda pessoa de gozar de condições de trabalho justas e favoráveis, que assegurem especialmente, uma remuneração que proporcione, no mínimo, a todos os trabalhadores registrados um salário equitativo e uma remuneração igual por um trabalho de igual valor, sem qualquer distinção, exceto a cultural'),
    ('e8100000-0000-4000-8000-000000004405'::uuid, 'e8000000-0000-4000-8000-000000000044'::uuid, 5::smallint, 'E', 'Os Estados Partes do referido Pacto reconhecem o direito de toda pessoa de gozar de condições de trabalho justas e favoráveis, que assegurem especialmente, uma remuneração que proporcione, no mínimo, a todos os trabalhadores registrados um salário equitativo e uma remuneração semelhante por um trabalho de igual valor, sem qualquer distinção')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000044'::uuid)
on conflict (id) do nothing;

-- Q45 - direitos-humanos (Direitos Humanos) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000045'::uuid,
  (select id from public.materias where slug = 'direitos-humanos'),
  'Direitos Humanos',
  'IBFC',
  2017,
  45,
  'Considere as disposições do Pacto Internacional dos Direitos Econômicos, Sociais e Culturais sobre participação social e assinale a alternativa correta.',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000004501'::uuid, 'e8000000-0000-4000-8000-000000000045'::uuid, 1::smallint, 'A', 'Os Estados Partes do referido Pacto reconhecem a cada indivíduo, desde que maior de idade, o direito de participar da vida cultural, mas não o de desfrutar o processo cientifico e suas aplicações'),
    ('e8100000-0000-4000-8000-000000004502'::uuid, 'e8000000-0000-4000-8000-000000000045'::uuid, 2::smallint, 'B', 'Os Estados Partes do referido Pacto reconhecem a cada indivíduo o direito de participar da vida cultural e desfrutar o processo cientifico e suas aplicações'),
    ('e8100000-0000-4000-8000-000000004503'::uuid, 'e8000000-0000-4000-8000-000000000045'::uuid, 3::smallint, 'C', 'Os Estados Partes do referido Pacto reconhecem a cada indivíduo, desde que maior de 20 anos de idade, o direito de participar da vida cultural, mas não o de desfrutar o processo cientifico e suas aplicações'),
    ('e8100000-0000-4000-8000-000000004504'::uuid, 'e8000000-0000-4000-8000-000000000045'::uuid, 4::smallint, 'D', 'Os Estados Partes do referido Pacto reconhecem a cada indivíduo, desde que maior de 21 anos de idade, o direito de participar da vida cultural, mas não o de desfrutar o processo cientifico e suas aplicações'),
    ('e8100000-0000-4000-8000-000000004505'::uuid, 'e8000000-0000-4000-8000-000000000045'::uuid, 5::smallint, 'E', 'Os Estados Partes do referido Pacto reconhecem a cada indivíduo, desde que maior de 25 anos de idade, o direito de participar da vida cultural, mas não o de desfrutar o processo cientifico e suas aplicações')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000045'::uuid)
on conflict (id) do nothing;

-- Q46 - direitos-humanos (Direitos Humanos) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000046'::uuid,
  (select id from public.materias where slug = 'direitos-humanos'),
  'Direitos Humanos',
  'IBFC',
  2017,
  46,
  'Considerando que um determinado Estado tome Parte no Pacto Internacional dos Direitos Econômicos, Sociais e Culturais não tenha e que, até tal momento, ainda não tenha garantido em seu próprio território ou territórios sob sua jurisdição a obrigatoriedade e a gratuidade da educação primária, assinale a alternativa correta sobre o prazo em que tal Estado, segundo previsão expressa do mesmo Pacto, terá para elaborar e adotar um plano de ação detalhado destinado à implementação progressiva, dentro de um número razoável de anos estabelecidos no próprio plano, do princípio da educação primária obrigatória e gratuita para todos.',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000004601'::uuid, 'e8000000-0000-4000-8000-000000000046'::uuid, 1::smallint, 'A', 'Qualquer prazo razoável'),
    ('e8100000-0000-4000-8000-000000004602'::uuid, 'e8000000-0000-4000-8000-000000000046'::uuid, 2::smallint, 'B', 'Um ano'),
    ('e8100000-0000-4000-8000-000000004603'::uuid, 'e8000000-0000-4000-8000-000000000046'::uuid, 3::smallint, 'C', 'Dois anos'),
    ('e8100000-0000-4000-8000-000000004604'::uuid, 'e8000000-0000-4000-8000-000000000046'::uuid, 4::smallint, 'D', 'Seis meses'),
    ('e8100000-0000-4000-8000-000000004605'::uuid, 'e8000000-0000-4000-8000-000000000046'::uuid, 5::smallint, 'E', 'Quinze anos')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000046'::uuid)
on conflict (id) do nothing;

-- Q47 - direito-administrativo (Direito Administrativo) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000047'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Direito Administrativo',
  'IBFC',
  2017,
  47,
  'Considere a expressão “Administração Pública” e assinale a alternativa correta sobre como se denomina a atividade que a Administração Pública executa, direta ou indiretamente, para satisfazer a necessidade coletiva, sob regime jurídico predominantemente público.',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000004701'::uuid, 'e8000000-0000-4000-8000-000000000047'::uuid, 1::smallint, 'A', 'Intervenção'),
    ('e8100000-0000-4000-8000-000000004702'::uuid, 'e8000000-0000-4000-8000-000000000047'::uuid, 2::smallint, 'B', 'Serviço público'),
    ('e8100000-0000-4000-8000-000000004703'::uuid, 'e8000000-0000-4000-8000-000000000047'::uuid, 3::smallint, 'C', 'Polícia judiciária'),
    ('e8100000-0000-4000-8000-000000004704'::uuid, 'e8000000-0000-4000-8000-000000000047'::uuid, 4::smallint, 'D', 'Polícia administrativa'),
    ('e8100000-0000-4000-8000-000000004705'::uuid, 'e8000000-0000-4000-8000-000000000047'::uuid, 5::smallint, 'E', 'Intervenção judicial')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000047'::uuid)
on conflict (id) do nothing;

-- Q48 - direito-administrativo (Direito Administrativo) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000048'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Direito Administrativo',
  'IBFC',
  2017,
  48,
  'Assinale a alternativa que corresponde ao atributo do ato administrativo, segundo o qual, presumem-se verdadeiros os fatos alegados pela Administração. Assim ocorre com relação às certidões, atestados, declarações, informações por ela fornecidos, todos dotados de fé pública.',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000004801'::uuid, 'e8000000-0000-4000-8000-000000000048'::uuid, 1::smallint, 'A', 'Presunção de legalidade'),
    ('e8100000-0000-4000-8000-000000004802'::uuid, 'e8000000-0000-4000-8000-000000000048'::uuid, 2::smallint, 'B', 'Presunção de dualidade'),
    ('e8100000-0000-4000-8000-000000004803'::uuid, 'e8000000-0000-4000-8000-000000000048'::uuid, 3::smallint, 'C', 'Presunção de veracidade'),
    ('e8100000-0000-4000-8000-000000004804'::uuid, 'e8000000-0000-4000-8000-000000000048'::uuid, 4::smallint, 'D', 'Presunção de economicidade'),
    ('e8100000-0000-4000-8000-000000004805'::uuid, 'e8000000-0000-4000-8000-000000000048'::uuid, 5::smallint, 'E', 'Presunção de gratuidade')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000048'::uuid)
on conflict (id) do nothing;

-- Q49 - direito-administrativo (Direito Administrativo) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000049'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Direito Administrativo',
  'IBFC',
  2017,
  49,
  'Analise os itens a seguir e considere a classificação dos atos administrativos para assinalar a alternativa correta.',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000004901'::uuid, 'e8000000-0000-4000-8000-000000000049'::uuid, 1::smallint, 'A', 'Quanto às prerrogativas com que atua a Administração, os atos podem ser simples ou compostos, sendo estes últimos os praticados pela Administração em situação de igualdade com os particulares, para a conservação e desenvolvimento do patrimônio público e para a gestão de seus serviços'),
    ('e8100000-0000-4000-8000-000000004902'::uuid, 'e8000000-0000-4000-8000-000000000049'::uuid, 2::smallint, 'B', 'Quanto à formação da vontade, os atos administrativos podem ser simples, complexos e compostos, sendo estes últimos os que decorrem da declaração de vontade de um único órgão, seja ele singular ou colegiado'),
    ('e8100000-0000-4000-8000-000000004903'::uuid, 'e8000000-0000-4000-8000-000000000049'::uuid, 3::smallint, 'C', 'Quanto à formação da vontade, os atos administrativos podem ser unitários, ditados e componentes, sendo estes últimos os que decorrem da declaração de vontade de um único órgão, seja ele singular ou colegiado'),
    ('e8100000-0000-4000-8000-000000004904'::uuid, 'e8000000-0000-4000-8000-000000000049'::uuid, 4::smallint, 'D', 'Quanto às prerrogativas com que atua a Administração, os atos podem ser de império e de gestão, sendo estes últimos os praticados pela Administração em situação de igualdade com os particulares, para a conservação e desenvolvimento do patrimônio público e para a gestão de seus serviços'),
    ('e8100000-0000-4000-8000-000000004905'::uuid, 'e8000000-0000-4000-8000-000000000049'::uuid, 5::smallint, 'E', 'Quanto aos destinatários, os atos administrativos podem ser gerais e individuais, sendo que ambos os casos atingem todas as pessoas que se encontram na mesma situação')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000049'::uuid)
on conflict (id) do nothing;

-- Q50 - direito-administrativo (Direito Administrativo) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000050'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Direito Administrativo',
  'IBFC',
  2017,
  50,
  'Considerando as normas da Lei Estadual da Bahia nº 7.990, de 27 de dezembro de 2001 (Estatuto dos Policiais Militares do Estado da Bahia), assinale a alternativa correta.',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000005001'::uuid, 'e8000000-0000-4000-8000-000000000050'::uuid, 1::smallint, 'A', 'Os integrantes da Polícia Militar do Estado da Bahia constituem a categoria especial de servidores públicos militares estaduais denominados policiais militares, cuja carreira é integrada por cargos técnicos estruturados hierarquicamente, sendo que a hierarquia e a disciplina são a base institucional da Polícia Militar'),
    ('e8100000-0000-4000-8000-000000005002'::uuid, 'e8000000-0000-4000-8000-000000000050'::uuid, 2::smallint, 'B', 'Os integrantes da Polícia Militar do Estado da Bahia constituem a categoria geral de servidores públicos civis estaduais denominados policiais militares, cuja carreira é integrada por cargos técnicos estruturados hierarquicamente, sendo que a hierarquia e a disciplina são a base institucional da Polícia Militar'),
    ('e8100000-0000-4000-8000-000000005003'::uuid, 'e8000000-0000-4000-8000-000000000050'::uuid, 3::smallint, 'C', 'Os integrantes da Polícia Militar do Estado da Bahia constituem a categoria geral de servidores públicos civis estaduais denominados policiais civis militarizados, cuja carreira é integrada por cargos técnicos estruturados hierarquicamente, sendo que a hierarquia e a disciplina são a base institucional da Polícia Militar'),
    ('e8100000-0000-4000-8000-000000005004'::uuid, 'e8000000-0000-4000-8000-000000000050'::uuid, 4::smallint, 'D', 'Os integrantes da Polícia Militar do Estado da Bahia constituem a categoria especial de servidores públicos civis estaduais denominados policiais militares, cuja carreira é integrada por cargos políticos estruturados hierarquicamente, sendo que a hierarquia e a disciplina são a base operacional da Polícia Militar'),
    ('e8100000-0000-4000-8000-000000005005'::uuid, 'e8000000-0000-4000-8000-000000000050'::uuid, 5::smallint, 'E', 'Os integrantes da Polícia Militar do Estado da Bahia constituem a categoria geral de servidores públicos militares estaduais denominados policiais militares, cuja carreira é integrada por cargos políticos estruturados de forma não hierárquica, sendo que a ausência de hierarquia e a disciplina são a base operacional da Polícia Militar')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000050'::uuid)
on conflict (id) do nothing;

-- Q51 - direito-administrativo (Direito Administrativo) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000051'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Direito Administrativo',
  'IBFC',
  2017,
  51,
  'Assinale a alternativa correta sobre os requisitos e condições para o ingresso na Polícia Militar com referência à Lei Estadual da Bahia nº 7.990, de 27 de dezembro de 2001 (Estatuto dos Policiais Militares do Estado da Bahia).',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000005101'::uuid, 'e8000000-0000-4000-8000-000000000051'::uuid, 1::smallint, 'A', 'Ser brasileiro nato ou estrangeiro residente e ter o mínimo de dezoito e o máximo de trinta anos de idade'),
    ('e8100000-0000-4000-8000-000000005102'::uuid, 'e8000000-0000-4000-8000-000000000051'::uuid, 2::smallint, 'B', 'Ser brasileiro nato ou naturalizado e ter o mínimo de vinte e um e o máximo de trinta anos de idade'),
    ('e8100000-0000-4000-8000-000000005103'::uuid, 'e8000000-0000-4000-8000-000000000051'::uuid, 3::smallint, 'C', 'Ser brasileiro nato ou estrangeiro residente e ter o mínimo de vinte e o máximo de quarenta e cinco anos de idade'),
    ('e8100000-0000-4000-8000-000000005104'::uuid, 'e8000000-0000-4000-8000-000000000051'::uuid, 4::smallint, 'D', 'Ser brasileiro nato ou naturalizado e ter o mínimo de dezoito e o máximo de trinta e cinco anos de idade'),
    ('e8100000-0000-4000-8000-000000005105'::uuid, 'e8000000-0000-4000-8000-000000000051'::uuid, 5::smallint, 'E', 'Ser brasileiro nato ou naturalizado e ter o mínimo de dezoito e o máximo de trinta anos de idade')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000051'::uuid)
on conflict (id) do nothing;

-- Q52 - direito-administrativo (Direito Administrativo) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000052'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Direito Administrativo',
  'IBFC',
  2017,
  52,
  'Assinale a alternativa correta sobre escala hierárquica com referência à Lei Estadual da Bahia nº 7.990, de 27 de dezembro de 2001 (Estatuto dos Policiais Militares do Estado da Bahia).',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000005201'::uuid, 'e8000000-0000-4000-8000-000000000052'::uuid, 1::smallint, 'A', 'Posto é o grau hierárquico do Oficial, conferido por ato do Governador do Estado e registrado em Carta Patente; Graduação é o grau hierárquico do Praça conferido pelo Comandante Geral da Polícia Militar'),
    ('e8100000-0000-4000-8000-000000005202'::uuid, 'e8000000-0000-4000-8000-000000000052'::uuid, 2::smallint, 'B', 'Posto e Carta Patente constituem espécies de grau hierárquico do Oficial, conferidos por ato do Governador do Estado'),
    ('e8100000-0000-4000-8000-000000005203'::uuid, 'e8000000-0000-4000-8000-000000000052'::uuid, 3::smallint, 'C', 'Posto e Graduação constituem espécies de grau hierárquico do Oficial, conferidos por ato do Governador do Estado'),
    ('e8100000-0000-4000-8000-000000005204'::uuid, 'e8000000-0000-4000-8000-000000000052'::uuid, 4::smallint, 'D', 'Graduação é o grau hierárquico do Oficial, conferido por ato do Governador do Estado e registrado em Carta Patente; Posto é o grau hierárquico do Praça conferido pelo Comandante Geral da Polícia Militar'),
    ('e8100000-0000-4000-8000-000000005205'::uuid, 'e8000000-0000-4000-8000-000000000052'::uuid, 5::smallint, 'E', 'Posto e Graduação constituem espécies de grau hierárquico do Oficial, conferidos por ato do Comandante Geral da Polícia Militar')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000052'::uuid)
on conflict (id) do nothing;

-- Q53 - direito-administrativo (Direito Administrativo) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000053'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Direito Administrativo',
  'IBFC',
  2017,
  53,
  'Assinale a alternativa correta sobre a estrutura básica da polícia militar com referência à Lei estadual nº 13.201, de 09 de dezembro de 2014 (Reorganização a Polícia Militar da Bahia).',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000005301'::uuid, 'e8000000-0000-4000-8000-000000000053'::uuid, 1::smallint, 'A', 'O único órgão colegiado é o Colégio de Coronéis'),
    ('e8100000-0000-4000-8000-000000005302'::uuid, 'e8000000-0000-4000-8000-000000000053'::uuid, 2::smallint, 'B', 'São órgãos de direção tática, o Comando de Operações Policiais Militares e o Comando de Operações de Inteligência'),
    ('e8100000-0000-4000-8000-000000005303'::uuid, 'e8000000-0000-4000-8000-000000000053'::uuid, 3::smallint, 'C', 'São órgãos colegiados, o Alto Comando e Colégio de Coronéis'),
    ('e8100000-0000-4000-8000-000000005304'::uuid, 'e8000000-0000-4000-8000-000000000053'::uuid, 4::smallint, 'D', 'São órgãos de direção estratégica, Comandos de Policiamento Regionais e Comando de Policiamento Especializado'),
    ('e8100000-0000-4000-8000-000000005305'::uuid, 'e8000000-0000-4000-8000-000000000053'::uuid, 5::smallint, 'E', 'São órgãos de direção tática, o Comando de Operações Policiais Militares e o Comando de Policiamento Especializado')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000053'::uuid)
on conflict (id) do nothing;

-- Q54 - direito-administrativo (Direito Administrativo) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000054'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Direito Administrativo',
  'IBFC',
  2017,
  54,
  'Assinale a alternativa correta sobre qual é o órgão diretivo superior e estratégico, que tem por finalidade planejar, dirigir, executar, avaliar, deliberar e controlar as atividades da Polícia Militar da Bahia nos termos da Lei estadual nº 13.201, de 09 de dezembro de 2014 (Reorganização a Polícia Militar da Bahia).',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000005401'::uuid, 'e8000000-0000-4000-8000-000000000054'::uuid, 1::smallint, 'A', 'Colégio de Coronéis'),
    ('e8100000-0000-4000-8000-000000005402'::uuid, 'e8000000-0000-4000-8000-000000000054'::uuid, 2::smallint, 'B', 'Colégio de Vogais'),
    ('e8100000-0000-4000-8000-000000005403'::uuid, 'e8000000-0000-4000-8000-000000000054'::uuid, 3::smallint, 'C', 'Conselho de Oficiais'),
    ('e8100000-0000-4000-8000-000000005404'::uuid, 'e8000000-0000-4000-8000-000000000054'::uuid, 4::smallint, 'D', 'O Comando-Geral'),
    ('e8100000-0000-4000-8000-000000005405'::uuid, 'e8000000-0000-4000-8000-000000000054'::uuid, 5::smallint, 'E', 'Comando de Oficiais')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000054'::uuid)
on conflict (id) do nothing;

-- Q55 - direito-penal (Direito Penal) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000055'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Direito Penal',
  'IBFC',
  2017,
  55,
  'Assinale a alternativa correta considerando os preceitos normativos e doutrinários básicos sobre a aplicação da lei penal no tempo.',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000005501'::uuid, 'e8000000-0000-4000-8000-000000000055'::uuid, 1::smallint, 'A', 'Uma conduta só pode ser considerada crime se houver preceito legal anterior que assim a defina'),
    ('e8100000-0000-4000-8000-000000005502'::uuid, 'e8000000-0000-4000-8000-000000000055'::uuid, 2::smallint, 'B', 'Uma conduta é considerada crime se for criada norma nesse sentido antes do julgamento ainda que ao tempo da prática não existisse a citada lei'),
    ('e8100000-0000-4000-8000-000000005503'::uuid, 'e8000000-0000-4000-8000-000000000055'::uuid, 3::smallint, 'C', 'Uma conduta é considerada crime se for criada norma nesse sentido antes da prisão ainda que ao tempo da prática não existisse a citada lei'),
    ('e8100000-0000-4000-8000-000000005504'::uuid, 'e8000000-0000-4000-8000-000000000055'::uuid, 4::smallint, 'D', 'Uma conduta é considerada crime se for criada norma nesse sentido a qualquer tempo'),
    ('e8100000-0000-4000-8000-000000005505'::uuid, 'e8000000-0000-4000-8000-000000000055'::uuid, 5::smallint, 'E', 'Uma conduta é considerada crime se for criada norma nesse sentido mesmo após a declaração judicial de inexistência do tipo penal')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000055'::uuid)
on conflict (id) do nothing;

-- Q56 - direito-penal (Direito Penal) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000056'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Direito Penal',
  'IBFC',
  2017,
  56,
  'Assinale a alternativa INCORRETA considerando os preceitos normativos e doutrinários básicos sobre o crime de homicídio.',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000005601'::uuid, 'e8000000-0000-4000-8000-000000000056'::uuid, 1::smallint, 'A', 'Aplica-se a lei brasileira, sem prejuízo de convenções, ao crime cometido no território nacional'),
    ('e8100000-0000-4000-8000-000000005602'::uuid, 'e8000000-0000-4000-8000-000000000056'::uuid, 2::smallint, 'B', 'Considera-se praticado o crime no lugar em que ocorreu a ação ou omissão, no todo ou em parte, bem como onde se produziu ou deveria produzir-se o resultado'),
    ('e8100000-0000-4000-8000-000000005603'::uuid, 'e8000000-0000-4000-8000-000000000056'::uuid, 3::smallint, 'C', 'Aplica-se a lei brasileira, sem prejuízo de tratados, ao crime cometido no território nacional'),
    ('e8100000-0000-4000-8000-000000005604'::uuid, 'e8000000-0000-4000-8000-000000000056'::uuid, 4::smallint, 'D', 'Aplica-se a lei brasileira, sem prejuízo de regras de direito internacional, ao crime cometido no território nacional'),
    ('e8100000-0000-4000-8000-000000005605'::uuid, 'e8000000-0000-4000-8000-000000000056'::uuid, 5::smallint, 'E', 'Aplica-se a lei brasileira, afastando-se convenções, tratados e regras de direito internacional, ao crime cometido no território nacional')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000056'::uuid)
on conflict (id) do nothing;

-- Q57 - direito-penal (Direito Penal) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000057'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Direito Penal',
  'IBFC',
  2017,
  57,
  'Assinale a alternativa correta considerando os preceitos normativos e doutrinários básicos sobre consumação e tentativa do crime.',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000005701'::uuid, 'e8000000-0000-4000-8000-000000000057'::uuid, 1::smallint, 'A', 'O crime é consumado quando lhe faltar apenas um dos elementos de sua definição legal'),
    ('e8100000-0000-4000-8000-000000005702'::uuid, 'e8000000-0000-4000-8000-000000000057'::uuid, 2::smallint, 'B', 'O crime é tentado, quando, iniciada a execução, não se consuma por circunstâncias alheias à vontade do agente'),
    ('e8100000-0000-4000-8000-000000005703'::uuid, 'e8000000-0000-4000-8000-000000000057'::uuid, 3::smallint, 'C', 'O crime é consumado quando lhe faltar menos da metade dos elementos de sua definição legal'),
    ('e8100000-0000-4000-8000-000000005704'::uuid, 'e8000000-0000-4000-8000-000000000057'::uuid, 4::smallint, 'D', 'O crime é tentado, quando, antes de iniciada a execução, não há prosseguimento por circunstâncias alheias à vontade do agente'),
    ('e8100000-0000-4000-8000-000000005705'::uuid, 'e8000000-0000-4000-8000-000000000057'::uuid, 5::smallint, 'E', 'O crime é consumado, quando, iniciada ou não a execução, não se consuma por circunstâncias alheias à vontade do agente')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000057'::uuid)
on conflict (id) do nothing;

-- Q58 - direito-penal (Direito Penal) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000058'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Direito Penal',
  'IBFC',
  2017,
  58,
  'Analise a alternativa correta considerando os preceitos normativos e doutrinários básicos sobre Desistência voluntária e arrependimento eficaz.',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000005801'::uuid, 'e8000000-0000-4000-8000-000000000058'::uuid, 1::smallint, 'A', 'O agente que, voluntariamente, desiste de prosseguir na execução responde pelo crime consumado'),
    ('e8100000-0000-4000-8000-000000005802'::uuid, 'e8000000-0000-4000-8000-000000000058'::uuid, 2::smallint, 'B', 'O agente que, voluntariamente, impede que o resultado se produza, responde pelo crime consumado'),
    ('e8100000-0000-4000-8000-000000005803'::uuid, 'e8000000-0000-4000-8000-000000000058'::uuid, 3::smallint, 'C', 'O agente que, voluntariamente, desiste de prosseguir na execução ou impede que o resultado se produza, só responde pelos atos já praticados'),
    ('e8100000-0000-4000-8000-000000005804'::uuid, 'e8000000-0000-4000-8000-000000000058'::uuid, 4::smallint, 'D', 'Nos crimes cometidos com violência, reparado o dano ou restituída a coisa, até o recebimento da denúncia ou da queixa, por ato voluntário do agente, a pena será reduzida à metade'),
    ('e8100000-0000-4000-8000-000000005805'::uuid, 'e8000000-0000-4000-8000-000000000058'::uuid, 5::smallint, 'E', 'Nos crimes cometidos com grave ameaça à pessoa, reparado o dano ou restituída a coisa, até o recebimento da denúncia ou da queixa, por ato voluntário do agente, a pena será reduzida de dois terços a três quartos')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000058'::uuid)
on conflict (id) do nothing;

-- Q59 - direito-penal (Direito Penal) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000059'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Direito Penal',
  'IBFC',
  2017,
  59,
  'Assinale a alternativa correta considerando os preceitos normativos e doutrinários básicos sobre imputabilidade penal, quanto ao agente que, por doença mental ou desenvolvimento mental incompleto ou retardado, era, ao tempo da ação ou da omissão, inteiramente incapaz de entender o caráter ilícito do fato ou de determinar-se de acordo com esse entendimento.',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000005901'::uuid, 'e8000000-0000-4000-8000-000000000059'::uuid, 1::smallint, 'A', 'O agente é isento da pena'),
    ('e8100000-0000-4000-8000-000000005902'::uuid, 'e8000000-0000-4000-8000-000000000059'::uuid, 2::smallint, 'B', 'O agente terá a pena reduzida de um a dois terços'),
    ('e8100000-0000-4000-8000-000000005903'::uuid, 'e8000000-0000-4000-8000-000000000059'::uuid, 3::smallint, 'C', 'O agente terá a pena reduzida à metade'),
    ('e8100000-0000-4000-8000-000000005904'::uuid, 'e8000000-0000-4000-8000-000000000059'::uuid, 4::smallint, 'D', 'O agente terá a pena reduzida em um sexto'),
    ('e8100000-0000-4000-8000-000000005905'::uuid, 'e8000000-0000-4000-8000-000000000059'::uuid, 5::smallint, 'E', 'O agente terá a pena aumentada de um a dois terços')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000059'::uuid)
on conflict (id) do nothing;

-- Q60 - direito-penal (Direito Penal) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000060'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Direito Penal',
  'IBFC',
  2017,
  60,
  'Assinale a alternativa correta considerando os preceitos normativos e doutrinários básicos sobre a figura jurídica específica que denomina a situação em que não se pune a tentativa quando, por ineficácia absoluta do meio ou por absoluta impropriedade do objeto, é impossível consumar-se o crime.',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000006001'::uuid, 'e8000000-0000-4000-8000-000000000060'::uuid, 1::smallint, 'A', 'Crime irreal'),
    ('e8100000-0000-4000-8000-000000006002'::uuid, 'e8000000-0000-4000-8000-000000000060'::uuid, 2::smallint, 'B', 'Crime consumado'),
    ('e8100000-0000-4000-8000-000000006003'::uuid, 'e8000000-0000-4000-8000-000000000060'::uuid, 3::smallint, 'C', 'Crime hediondo'),
    ('e8100000-0000-4000-8000-000000006004'::uuid, 'e8000000-0000-4000-8000-000000000060'::uuid, 4::smallint, 'D', 'Crime impossível'),
    ('e8100000-0000-4000-8000-000000006005'::uuid, 'e8000000-0000-4000-8000-000000000060'::uuid, 5::smallint, 'E', 'Crime famélico')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000060'::uuid)
on conflict (id) do nothing;

-- Q61 - direito-penal (Direito Penal) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000061'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Direito Penal',
  'IBFC',
  2017,
  61,
  'Assinale a alternativa correta considerando as previsões da Lei federal n° 9.455, de 07 de abril de 1997 (Crimes de tortura) sobre a pena aplicável no caso da conduta de constranger alguém com emprego de violência ou grave ameaça, causando-lhe sofrimento físico ou mental com o fim de obter informação, declaração ou confissão da vítima ou de terceira pessoa.',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000006101'::uuid, 'e8000000-0000-4000-8000-000000000061'::uuid, 1::smallint, 'A', 'Detenção, de quatro a oito anos'),
    ('e8100000-0000-4000-8000-000000006102'::uuid, 'e8000000-0000-4000-8000-000000000061'::uuid, 2::smallint, 'B', 'Reclusão, de três a oito anos'),
    ('e8100000-0000-4000-8000-000000006103'::uuid, 'e8000000-0000-4000-8000-000000000061'::uuid, 3::smallint, 'C', 'Detenção, de dois a dez anos'),
    ('e8100000-0000-4000-8000-000000006104'::uuid, 'e8000000-0000-4000-8000-000000000061'::uuid, 4::smallint, 'D', 'Reclusão, de dois a oito anos'),
    ('e8100000-0000-4000-8000-000000006105'::uuid, 'e8000000-0000-4000-8000-000000000061'::uuid, 5::smallint, 'E', 'Reclusão, de cinco a dez anos')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000061'::uuid)
on conflict (id) do nothing;

-- Q62 - direito-penal (Direito Penal) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000062'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Direito Penal',
  'IBFC',
  2017,
  62,
  'Assinale a alternativa INCORRETA considerando as previsões da Lei federal n° 9.455, de 07 de abril de 1997 (Crimes de tortura).',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000006201'::uuid, 'e8000000-0000-4000-8000-000000000062'::uuid, 1::smallint, 'A', 'A condenação com base na referida lei acarretará a perda do cargo, função ou emprego público e a interdição para seu exercício pelo dobro do prazo da pena aplicada'),
    ('e8100000-0000-4000-8000-000000006202'::uuid, 'e8000000-0000-4000-8000-000000000062'::uuid, 2::smallint, 'B', 'O crime de tortura é inafiançável'),
    ('e8100000-0000-4000-8000-000000006203'::uuid, 'e8000000-0000-4000-8000-000000000062'::uuid, 3::smallint, 'C', 'O crime de tortura é insuscetível de graça'),
    ('e8100000-0000-4000-8000-000000006204'::uuid, 'e8000000-0000-4000-8000-000000000062'::uuid, 4::smallint, 'D', 'O crime de tortura é insuscetível de anistia'),
    ('e8100000-0000-4000-8000-000000006205'::uuid, 'e8000000-0000-4000-8000-000000000062'::uuid, 5::smallint, 'E', 'O condenado por crime previsto na referida lei, em qualquer caso, iniciará o cumprimento da pena em regime fechado')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000062'::uuid)
on conflict (id) do nothing;

-- Q63 - igualdade-racial-e-de-genero (Igualdade Racial e de Gênero) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000063'::uuid,
  (select id from public.materias where slug = 'igualdade-racial-e-de-genero'),
  'Igualdade Racial e de Gênero',
  'IBFC',
  2017,
  63,
  'Considere as disposições da lei federal nº 7.437, de 20 de dezembro de 1985 (Lei Caó) e assinale a alternativa correta.',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000006301'::uuid, 'e8000000-0000-4000-8000-000000000063'::uuid, 1::smallint, 'A', 'Nos casos de reincidência havidos em estabelecimentos públicos ou particulares, poderá o juiz determinar a pena adicional de suspensão do funcionamento, por prazo não superior a 4 (quatro) meses'),
    ('e8100000-0000-4000-8000-000000006302'::uuid, 'e8000000-0000-4000-8000-000000000063'::uuid, 2::smallint, 'B', 'Nos casos de reincidência havidos em estabelecimentos públicos, poderá o juiz determinar a pena adicional de suspensão do funcionamento, por prazo não superior a 6 (seis) meses'),
    ('e8100000-0000-4000-8000-000000006303'::uuid, 'e8000000-0000-4000-8000-000000000063'::uuid, 3::smallint, 'C', 'Nos casos de reincidência havidos em estabelecimentos particulares, poderá o juiz determinar a pena adicional de suspensão do funcionamento, por prazo não superior a 3 (três) meses'),
    ('e8100000-0000-4000-8000-000000006304'::uuid, 'e8000000-0000-4000-8000-000000000063'::uuid, 4::smallint, 'D', 'Nos casos de reincidência havidos em estabelecimentos públicos ou particulares, deverá o juiz determinar a pena adicional de suspensão do funcionamento, por prazo não superior a 9 (nove) meses'),
    ('e8100000-0000-4000-8000-000000006305'::uuid, 'e8000000-0000-4000-8000-000000000063'::uuid, 5::smallint, 'E', 'Nos casos de reincidência havidos em estabelecimentos particulares, deverá o juiz determinar a pena adicional de suspensão do funcionamento, por prazo não superior a 6 (seis) meses')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000063'::uuid)
on conflict (id) do nothing;

-- Q64 - igualdade-racial-e-de-genero (Igualdade Racial e de Gênero) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000064'::uuid,
  (select id from public.materias where slug = 'igualdade-racial-e-de-genero'),
  'Igualdade Racial e de Gênero',
  'IBFC',
  2017,
  64,
  'Assinale a alternativa correta considerando as normas previstas no texto da Constituição do Estado da Bahia sobre veiculação de publicidade estadual.',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000006401'::uuid, 'e8000000-0000-4000-8000-000000000064'::uuid, 1::smallint, 'A', 'Deve haver ao menos uma pessoa da raça negra quando a referida publicidade tiver mais de duas pessoas'),
    ('e8100000-0000-4000-8000-000000006402'::uuid, 'e8000000-0000-4000-8000-000000000064'::uuid, 2::smallint, 'B', 'Sempre deverá haver uma pessoa da raça negra na referida publicidade, independentemente do número de pessoas nela incluídas'),
    ('e8100000-0000-4000-8000-000000006403'::uuid, 'e8000000-0000-4000-8000-000000000064'::uuid, 3::smallint, 'C', 'Só poderá haver pessoas da raça negra na referida publicidade que tiver até cinco pessoas'),
    ('e8100000-0000-4000-8000-000000006404'::uuid, 'e8000000-0000-4000-8000-000000000064'::uuid, 4::smallint, 'D', 'Sempre deverá haver duas pessoas da raça negra na referida publicidade, independentemente do número de pessoas nela incluídas'),
    ('e8100000-0000-4000-8000-000000006405'::uuid, 'e8000000-0000-4000-8000-000000000064'::uuid, 5::smallint, 'E', 'Só poderá haver pessoas da raça negra na referida publicidade que tiver até três pessoas')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000064'::uuid)
on conflict (id) do nothing;

-- Q66 - igualdade-racial-e-de-genero (Igualdade Racial e de Gênero) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000066'::uuid,
  (select id from public.materias where slug = 'igualdade-racial-e-de-genero'),
  'Igualdade Racial e de Gênero',
  'IBFC',
  2017,
  66,
  'Assinale a alternativa correta quanto às previsões da Lei Federal n° 7.716, de 05/01/1989 no tocante aos resultantes de preconceito de raça ou de cor.',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000006601'::uuid, 'e8000000-0000-4000-8000-000000000066'::uuid, 1::smallint, 'A', 'Recusar ou impedir acesso a estabelecimento comercial, negando-se a servir, atender ou receber cliente ou comprador é crime punível com pena de reclusão'),
    ('e8100000-0000-4000-8000-000000006602'::uuid, 'e8000000-0000-4000-8000-000000000066'::uuid, 2::smallint, 'B', 'Recusar acesso a estabelecimento comercial, negandose a servir cliente ou comprador é crime punível com pena de detenção'),
    ('e8100000-0000-4000-8000-000000006603'::uuid, 'e8000000-0000-4000-8000-000000000066'::uuid, 3::smallint, 'C', 'Impedir acesso a estabelecimento comercial, negandose a atender comprador é crime punível com pena de indenização por dano material'),
    ('e8100000-0000-4000-8000-000000006604'::uuid, 'e8000000-0000-4000-8000-000000000066'::uuid, 4::smallint, 'D', 'Recusar acesso a estabelecimento comercial, negandose a servir cliente ou comprador é crime punível com pena de suspensão do funcionamento do estabelecimento particular por quatro anos'),
    ('e8100000-0000-4000-8000-000000006605'::uuid, 'e8000000-0000-4000-8000-000000000066'::uuid, 5::smallint, 'E', 'Impedir acesso a estabelecimento comercial, negandose a atender comprador é crime punível com pena de serviços comunitários')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000066'::uuid)
on conflict (id) do nothing;

-- Q67 - igualdade-racial-e-de-genero (Igualdade Racial e de Gênero) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000067'::uuid,
  (select id from public.materias where slug = 'igualdade-racial-e-de-genero'),
  'Igualdade Racial e de Gênero',
  'IBFC',
  2017,
  67,
  'Assinale a alternativa correta sobre o que a Lei Federal nº 11.340, de 07/08/2006, conhecida como “Lei Maria da Penha” prevê, respectivamente, como qualquer conduta que configure destruição parcial ou total de objetos da mulher pelo seu agressor e como qualquer conduta que configure calúnia, difamação ou injúria.',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000006701'::uuid, 'e8000000-0000-4000-8000-000000000067'::uuid, 1::smallint, 'A', 'Violência física e Violência psicológica'),
    ('e8100000-0000-4000-8000-000000006702'::uuid, 'e8000000-0000-4000-8000-000000000067'::uuid, 2::smallint, 'B', 'Violência moral e Violência psicológica'),
    ('e8100000-0000-4000-8000-000000006703'::uuid, 'e8000000-0000-4000-8000-000000000067'::uuid, 3::smallint, 'C', 'Violência psicológica e Violência moral'),
    ('e8100000-0000-4000-8000-000000006704'::uuid, 'e8000000-0000-4000-8000-000000000067'::uuid, 4::smallint, 'D', 'Violência moral e Violência física'),
    ('e8100000-0000-4000-8000-000000006705'::uuid, 'e8000000-0000-4000-8000-000000000067'::uuid, 5::smallint, 'E', 'Violência patrimonial e Violência moral')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000067'::uuid)
on conflict (id) do nothing;

-- Q68 - igualdade-racial-e-de-genero (Igualdade Racial e de Gênero) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000068'::uuid,
  (select id from public.materias where slug = 'igualdade-racial-e-de-genero'),
  'Igualdade Racial e de Gênero',
  'IBFC',
  2017,
  68,
  'Considere as disposições do Código Penal Brasileiro e assinale a alternativa correta sobre a pena aplicável pela prática do crime de injúria.',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000006801'::uuid, 'e8000000-0000-4000-8000-000000000068'::uuid, 1::smallint, 'A', 'Detenção, de um a seis anos, ou multa, devendo o juiz aplicar a pena mesmo quando o ofendido, de forma reprovável, provocou diretamente a injúria'),
    ('e8100000-0000-4000-8000-000000006802'::uuid, 'e8000000-0000-4000-8000-000000000068'::uuid, 2::smallint, 'B', 'Reclusão, de um a seis anos, ou multa, podendo o juiz deixar de aplicar a pena quando o ofendido, de forma reprovável, provocou diretamente a injúria'),
    ('e8100000-0000-4000-8000-000000006803'::uuid, 'e8000000-0000-4000-8000-000000000068'::uuid, 3::smallint, 'C', 'Reclusão, de dois a oito anos, ou multa, devendo o juiz aplicar a pena mesmo quando o ofendido, de forma reprovável, provocou diretamente a injúria'),
    ('e8100000-0000-4000-8000-000000006804'::uuid, 'e8000000-0000-4000-8000-000000000068'::uuid, 4::smallint, 'D', 'Detenção, de um a seis meses, ou multa, podendo o juiz deixar de aplicar a pena quando o ofendido, de forma reprovável, provocou diretamente a injúria'),
    ('e8100000-0000-4000-8000-000000006805'::uuid, 'e8000000-0000-4000-8000-000000000068'::uuid, 5::smallint, 'E', 'Reclusão, de um a seis anos, ou multa, e Detenção de seis meses a um ano se o ofendido, de forma reprovável, provocou diretamente a injúria')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000068'::uuid)
on conflict (id) do nothing;

-- Q69 - igualdade-racial-e-de-genero (Igualdade Racial e de Gênero) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000069'::uuid,
  (select id from public.materias where slug = 'igualdade-racial-e-de-genero'),
  'Igualdade Racial e de Gênero',
  'IBFC',
  2017,
  69,
  'Considere as disposições da lei federal n° 2.889, de 1º de outubro de 1956 e assinale a alternativa INCORRETA.',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000006901'::uuid, 'e8000000-0000-4000-8000-000000000069'::uuid, 1::smallint, 'A', 'Comete o crime de genocídio quem, com a intenção de destruir, no todo ou em parte, grupo racial, matar membros do grupo'),
    ('e8100000-0000-4000-8000-000000006902'::uuid, 'e8000000-0000-4000-8000-000000000069'::uuid, 2::smallint, 'B', 'Comete o crime de genocídio quem, com a intenção de destruir, no todo ou em parte, grupo nacional, causar lesão grave à integridade física ou mental de membros do grupo'),
    ('e8100000-0000-4000-8000-000000006903'::uuid, 'e8000000-0000-4000-8000-000000000069'::uuid, 3::smallint, 'C', 'Comete o crime de genocídio quem, com a intenção de destruir, no todo ou em parte, grupo étnico, ofender membro do grupo'),
    ('e8100000-0000-4000-8000-000000006904'::uuid, 'e8000000-0000-4000-8000-000000000069'::uuid, 4::smallint, 'D', 'Comete o crime de genocídio quem, com a intenção de destruir, no todo ou em parte, grupo religioso, submeter intencionalmente o grupo a condições de existência capazes de ocasionar-lhe a destruição física total ou parcial'),
    ('e8100000-0000-4000-8000-000000006905'::uuid, 'e8000000-0000-4000-8000-000000000069'::uuid, 5::smallint, 'E', 'Comete o crime de genocídio quem, com a intenção de destruir, no todo ou em parte, grupo étnico ou religioso, adotar medidas destinadas a impedir os nascimentos no seio do grupo')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000069'::uuid)
on conflict (id) do nothing;

-- Q70 - igualdade-racial-e-de-genero (Igualdade Racial e de Gênero) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000070'::uuid,
  (select id from public.materias where slug = 'igualdade-racial-e-de-genero'),
  'Igualdade Racial e de Gênero',
  'IBFC',
  2017,
  70,
  'Considere as disposições da lei federal n° 2.889, de 1º de outubro de 1956 e assinale a alternativa correta.',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000007001'::uuid, 'e8000000-0000-4000-8000-000000000070'::uuid, 1::smallint, 'A', 'A pena prevista para o crime de incitação ao genocídio é aumentada de dois terços, quando a esta for cometida pela imprensa'),
    ('e8100000-0000-4000-8000-000000007002'::uuid, 'e8000000-0000-4000-8000-000000000070'::uuid, 2::smallint, 'B', 'A pena prevista para o crime de incitação ao genocídio é aumentada de um terço, quando a esta for cometida pela imprensa'),
    ('e8100000-0000-4000-8000-000000007003'::uuid, 'e8000000-0000-4000-8000-000000000070'::uuid, 3::smallint, 'C', 'A pena prevista para o crime de incitação ao genocídio é aumentada da metade, quando a esta for cometida pela imprensa'),
    ('e8100000-0000-4000-8000-000000007004'::uuid, 'e8000000-0000-4000-8000-000000000070'::uuid, 4::smallint, 'D', 'A pena prevista para o crime de incitação ao genocídio é diminuída de um terço, quando a esta for cometida pela imprensa'),
    ('e8100000-0000-4000-8000-000000007005'::uuid, 'e8000000-0000-4000-8000-000000000070'::uuid, 5::smallint, 'E', 'A pena prevista para o crime de incitação ao genocídio é diminuída à metade, quando a esta for cometida pela imprensa')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000070'::uuid)
on conflict (id) do nothing;

-- Q71 - direito-penal-militar (Direito Penal Militar) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000071'::uuid,
  (select id from public.materias where slug = 'direito-penal-militar'),
  'Direito Penal Militar',
  'IBFC',
  2017,
  71,
  'Assinale a alternativa correta após analisar os itens I a IV. I. Reunirem-se militares agindo contra a ordem recebida de superior; II. Reunirem-se militares recusando obediência a superior, quando estejam agindo sem ordem ou praticando violência; III. Reunirem-se militares assentindo em recusa conjunta de obediência, ou em resistência ou violência, em comum, contra superior; IV. Reunirem-se militares ocupando quartel.',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000007101'::uuid, 'e8000000-0000-4000-8000-000000000071'::uuid, 1::smallint, 'A', 'Os itens I e II constituem Motim enquanto que os itens III e IV constituem Revolta'),
    ('e8100000-0000-4000-8000-000000007102'::uuid, 'e8000000-0000-4000-8000-000000000071'::uuid, 2::smallint, 'B', 'Os itens I e III constituem Revolta enquanto que os itens II e IV constituem Motim se os agentes estiverem armados'),
    ('e8100000-0000-4000-8000-000000007103'::uuid, 'e8000000-0000-4000-8000-000000000071'::uuid, 3::smallint, 'C', 'Todos os itens constituem Motim exceto no caso dos agentes estarem armados, caso em que se configura a Revolta'),
    ('e8100000-0000-4000-8000-000000007104'::uuid, 'e8000000-0000-4000-8000-000000000071'::uuid, 4::smallint, 'D', 'Apenas o item III constitui Motim e os demais itens constituem Revolta independentemente dos agentes estarem armados'),
    ('e8100000-0000-4000-8000-000000007105'::uuid, 'e8000000-0000-4000-8000-000000000071'::uuid, 5::smallint, 'E', 'Apenas o item II constitui Revolta e os demais itens constituem Motim independentemente dos agentes estarem armados')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000071'::uuid)
on conflict (id) do nothing;

-- Q72 - direito-penal-militar (Direito Penal Militar) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000072'::uuid,
  (select id from public.materias where slug = 'direito-penal-militar'),
  'Direito Penal Militar',
  'IBFC',
  2017,
  72,
  'Considerando a prática de conspiração, assinale a alternativa correta.',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000007201'::uuid, 'e8000000-0000-4000-8000-000000000072'::uuid, 1::smallint, 'A', 'Tal conduta existe no ato de concertarem-se militares ou assemelhados para a prática do crime de Motim'),
    ('e8100000-0000-4000-8000-000000007202'::uuid, 'e8000000-0000-4000-8000-000000000072'::uuid, 2::smallint, 'B', 'Tal conduta não é prevista na legislação penal militar'),
    ('e8100000-0000-4000-8000-000000007203'::uuid, 'e8000000-0000-4000-8000-000000000072'::uuid, 3::smallint, 'C', 'Tal conduta existe no ato de concertarem-se militares e não os assemelhados para a prática do crime de Motim'),
    ('e8100000-0000-4000-8000-000000007204'::uuid, 'e8000000-0000-4000-8000-000000000072'::uuid, 4::smallint, 'D', 'Tal conduta existe no ato de concertarem-se os assemelhados e não os militares para a prática do crime de Motim'),
    ('e8100000-0000-4000-8000-000000007205'::uuid, 'e8000000-0000-4000-8000-000000000072'::uuid, 5::smallint, 'E', 'Tal conduta existe no ato de concertarem-se aqueles que não forem militares ou assemelhados para a prática do crime de Motim')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000072'::uuid)
on conflict (id) do nothing;

-- Q73 - direito-penal-militar (Direito Penal Militar) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000073'::uuid,
  (select id from public.materias where slug = 'direito-penal-militar'),
  'Direito Penal Militar',
  'IBFC',
  2017,
  73,
  'Assinale a alternativa correta sobre a pena aplicável no caso da conduta de aliciar militar para a prática de Motim ou Revolta.',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000007301'::uuid, 'e8000000-0000-4000-8000-000000000073'::uuid, 1::smallint, 'A', 'Reclusão, de dois a quatro anos'),
    ('e8100000-0000-4000-8000-000000007302'::uuid, 'e8000000-0000-4000-8000-000000000073'::uuid, 2::smallint, 'B', 'Detenção, de três a cinco anos'),
    ('e8100000-0000-4000-8000-000000007303'::uuid, 'e8000000-0000-4000-8000-000000000073'::uuid, 3::smallint, 'C', 'Reclusão, de três a quatro anos'),
    ('e8100000-0000-4000-8000-000000007304'::uuid, 'e8000000-0000-4000-8000-000000000073'::uuid, 4::smallint, 'D', 'Detenção, de dois a quatro anos'),
    ('e8100000-0000-4000-8000-000000007305'::uuid, 'e8000000-0000-4000-8000-000000000073'::uuid, 5::smallint, 'E', 'Reclusão, de três a cinco anos')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000073'::uuid)
on conflict (id) do nothing;

-- Q74 - direito-penal-militar (Direito Penal Militar) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000074'::uuid,
  (select id from public.materias where slug = 'direito-penal-militar'),
  'Direito Penal Militar',
  'IBFC',
  2017,
  74,
  'Assinale a alternativa correta sobre qual conduta consiste no crime de Violência contra militar de serviço.',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000007401'::uuid, 'e8000000-0000-4000-8000-000000000074'::uuid, 1::smallint, 'A', 'Praticar violência contra superior'),
    ('e8100000-0000-4000-8000-000000007402'::uuid, 'e8000000-0000-4000-8000-000000000074'::uuid, 2::smallint, 'B', 'Praticar violência contra superior comandante da unidade a que pertence o agente'),
    ('e8100000-0000-4000-8000-000000007403'::uuid, 'e8000000-0000-4000-8000-000000000074'::uuid, 3::smallint, 'C', 'Praticar violência contra superior oficial general'),
    ('e8100000-0000-4000-8000-000000007404'::uuid, 'e8000000-0000-4000-8000-000000000074'::uuid, 4::smallint, 'D', 'Praticar violência contra oficial de dia, de serviço, ou de quarto, ou contra sentinela, vigia ou plantão'),
    ('e8100000-0000-4000-8000-000000007405'::uuid, 'e8000000-0000-4000-8000-000000000074'::uuid, 5::smallint, 'E', 'Praticar violência contra superior comandante da unidade a que pertence o agente ou oficial general')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000074'::uuid)
on conflict (id) do nothing;

-- Q75 - direito-penal-militar (Direito Penal Militar) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000075'::uuid,
  (select id from public.materias where slug = 'direito-penal-militar'),
  'Direito Penal Militar',
  'IBFC',
  2017,
  75,
  'Assinale a alternativa correta sobre qual conduta consiste no crime de recusa de obediência.',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000007501'::uuid, 'e8000000-0000-4000-8000-000000000075'::uuid, 1::smallint, 'A', 'Opor-se às ordens da sentinela'),
    ('e8100000-0000-4000-8000-000000007502'::uuid, 'e8000000-0000-4000-8000-000000000075'::uuid, 2::smallint, 'B', 'Recusar obedecer a ordem do superior sobre assunto ou matéria de serviço, ou relativamente a dever imposto em lei, regulamento ou instrução'),
    ('e8100000-0000-4000-8000-000000007503'::uuid, 'e8000000-0000-4000-8000-000000000075'::uuid, 3::smallint, 'C', 'Promover a reunião de militares para discussão de ato de superior'),
    ('e8100000-0000-4000-8000-000000007504'::uuid, 'e8000000-0000-4000-8000-000000000075'::uuid, 4::smallint, 'D', 'Tomar parte em reunião de militares para discussão de ato de superior'),
    ('e8100000-0000-4000-8000-000000007505'::uuid, 'e8000000-0000-4000-8000-000000000075'::uuid, 5::smallint, 'E', 'Promover a reunião de militares, ou nela tomar parte, para discussão de assunto atinente à disciplina militar')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000075'::uuid)
on conflict (id) do nothing;

-- Q76 - direito-penal-militar (Direito Penal Militar) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000076'::uuid,
  (select id from public.materias where slug = 'direito-penal-militar'),
  'Direito Penal Militar',
  'IBFC',
  2017,
  76,
  'Assinale a alternativa correta sobre a conduta que consiste no crime de resistência mediante ameaça ou violência.',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000007601'::uuid, 'e8000000-0000-4000-8000-000000000076'::uuid, 1::smallint, 'A', 'Opor-se à execução de ato legal, mediante ameaça ou violência ao executor, não havendo crime se a conduta se volta contra quem esteja prestando auxílio'),
    ('e8100000-0000-4000-8000-000000007602'::uuid, 'e8000000-0000-4000-8000-000000000076'::uuid, 2::smallint, 'B', 'Opor-se à execução de ato legal, mediante ameaça ou violência a quem esteja prestando auxílio ao executor, não havendo crime se a conduta se volta contra o executor diretamente'),
    ('e8100000-0000-4000-8000-000000007603'::uuid, 'e8000000-0000-4000-8000-000000000076'::uuid, 3::smallint, 'C', 'Opor-se à execução de ato legal, apenas mediante violência ao executor, não havendo crime se a conduta se volta contra quem esteja prestando auxílio ou mediante grave ameaça'),
    ('e8100000-0000-4000-8000-000000007604'::uuid, 'e8000000-0000-4000-8000-000000000076'::uuid, 4::smallint, 'D', 'Opor-se à execução de ato legal, apenas mediante ameaça a quem esteja prestando auxílio ao executor, não havendo crime se a conduta se volta contra o executor diretamente ou mediante violência'),
    ('e8100000-0000-4000-8000-000000007605'::uuid, 'e8000000-0000-4000-8000-000000000076'::uuid, 5::smallint, 'E', 'Opor-se à execução de ato legal, mediante ameaça ou violência ao executor, ou a quem esteja prestando auxílio')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000076'::uuid)
on conflict (id) do nothing;

-- Q77 - direito-penal-militar (Direito Penal Militar) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000077'::uuid,
  (select id from public.materias where slug = 'direito-penal-militar'),
  'Direito Penal Militar',
  'IBFC',
  2017,
  77,
  'Assinale a alternativa correta sobre a conduta que consiste no crime de deserção após analisar os itens a seguir.',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000007701'::uuid, 'e8000000-0000-4000-8000-000000000077'::uuid, 1::smallint, 'A', 'Ausentar-se o militar, sem licença, da unidade em que serve, ou do lugar em que deve permanecer, por mais de dez dias'),
    ('e8100000-0000-4000-8000-000000007702'::uuid, 'e8000000-0000-4000-8000-000000000077'::uuid, 2::smallint, 'B', 'Ausentar-se o militar, sem licença, da unidade em que serve, ou do lugar em que deve permanecer, por mais de cinco dias'),
    ('e8100000-0000-4000-8000-000000007703'::uuid, 'e8000000-0000-4000-8000-000000000077'::uuid, 3::smallint, 'C', 'Ausentar-se o militar, sem licença, da unidade em que serve, ou do lugar em que deve permanecer, por mais de dois dias'),
    ('e8100000-0000-4000-8000-000000007704'::uuid, 'e8000000-0000-4000-8000-000000000077'::uuid, 4::smallint, 'D', 'Ausentar-se o militar, sem licença, da unidade em que serve, ou do lugar em que deve permanecer, por mais de oito dias'),
    ('e8100000-0000-4000-8000-000000007705'::uuid, 'e8000000-0000-4000-8000-000000000077'::uuid, 5::smallint, 'E', 'Ausentar-se o militar, sem licença, da unidade em que serve, ou do lugar em que deve permanecer, por mais de quatro dias')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000077'::uuid)
on conflict (id) do nothing;

-- Q78 - direito-penal-militar (Direito Penal Militar) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000078'::uuid,
  (select id from public.materias where slug = 'direito-penal-militar'),
  'Direito Penal Militar',
  'IBFC',
  2017,
  78,
  'Assinale a alternativa correta sobre a pena prevista para o crime de abandono de posto.',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000007801'::uuid, 'e8000000-0000-4000-8000-000000000078'::uuid, 1::smallint, 'A', 'Detenção, de seis meses a um ano diminuindo-se a pena se o agente é oficial'),
    ('e8100000-0000-4000-8000-000000007802'::uuid, 'e8000000-0000-4000-8000-000000000078'::uuid, 2::smallint, 'B', 'Reclusão, de um a dois anos diminuindo-se a pena se o agente exercia função de comando'),
    ('e8100000-0000-4000-8000-000000007803'::uuid, 'e8000000-0000-4000-8000-000000000078'::uuid, 3::smallint, 'C', 'Reclusão, de seis meses a um ano diminuindo-se a pena se o agente é oficial'),
    ('e8100000-0000-4000-8000-000000007804'::uuid, 'e8000000-0000-4000-8000-000000000078'::uuid, 4::smallint, 'D', 'Reclusão, de um a dois anos diminuindo-se a pena se o agente é oficial'),
    ('e8100000-0000-4000-8000-000000007805'::uuid, 'e8000000-0000-4000-8000-000000000078'::uuid, 5::smallint, 'E', 'Detenção, de três meses a um ano')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000078'::uuid)
on conflict (id) do nothing;

-- Q79 - direito-penal-militar (Direito Penal Militar) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000079'::uuid,
  (select id from public.materias where slug = 'direito-penal-militar'),
  'Direito Penal Militar',
  'IBFC',
  2017,
  79,
  'Assinale a alternativa correta sobre a conduta prevista para o crime de desacato a superior de posto.',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000007901'::uuid, 'e8000000-0000-4000-8000-000000000079'::uuid, 1::smallint, 'A', 'Comete tal crime o agente que desacatar superior, lhe ofendendo a dignidade, diminuindo-se a pena se o superior é oficial comandante da unidade a que pertence o agente'),
    ('e8100000-0000-4000-8000-000000007902'::uuid, 'e8000000-0000-4000-8000-000000000079'::uuid, 2::smallint, 'B', 'Comete tal crime o agente que desacatar superior, lhe ofendendo a dignidade, agravando-se a pena se o superior é oficial comandante da unidade a que pertence o agente'),
    ('e8100000-0000-4000-8000-000000007903'::uuid, 'e8000000-0000-4000-8000-000000000079'::uuid, 3::smallint, 'C', 'Comete tal crime o agente que desacatar superior, lhe ofendendo a dignidade, não havendo previsão de agravamento da pena'),
    ('e8100000-0000-4000-8000-000000007904'::uuid, 'e8000000-0000-4000-8000-000000000079'::uuid, 4::smallint, 'D', 'Comete tal crime o agente que desacatar superior, lhe ofendendo o decoro, diminuindo-se a pena se o superior é oficial comandante da unidade a que pertence o agente'),
    ('e8100000-0000-4000-8000-000000007905'::uuid, 'e8000000-0000-4000-8000-000000000079'::uuid, 5::smallint, 'E', 'Comete tal crime o agente que desacatar superior, lhe ofendendo o decoro, não importando se o superior é oficial comandante')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000079'::uuid)
on conflict (id) do nothing;

-- Q80 - direito-penal-militar (Direito Penal Militar) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e8000000-0000-4000-8000-000000000080'::uuid,
  (select id from public.materias where slug = 'direito-penal-militar'),
  'Direito Penal Militar',
  'IBFC',
  2017,
  80,
  'Assinale a alternativa correta sobre a conduta prevista para o crime de peculato.',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  null
)
on conflict (id) do nothing;

insert into public.alternativas (id, questao_id, ordem, letra, texto)
select v.id, v.questao_id, v.ordem, v.letra, v.texto
  from (values
    ('e8100000-0000-4000-8000-000000008001'::uuid, 'e8000000-0000-4000-8000-000000000080'::uuid, 1::smallint, 'A', 'Apropriar-se de dinheiro, valor ou qualquer outro bem móvel, desde que público, de que tem a posse ou detenção, em razão do cargo ou comissão, ou desviá-lo em proveito próprio ou alheio'),
    ('e8100000-0000-4000-8000-000000008002'::uuid, 'e8000000-0000-4000-8000-000000000080'::uuid, 2::smallint, 'B', 'Apropriar-se de dinheiro, valor ou qualquer outro bem móvel, desde que particular, de que tem a posse ou detenção, em razão do cargo ou comissão, ou desviá-lo em proveito próprio ou alheio'),
    ('e8100000-0000-4000-8000-000000008003'::uuid, 'e8000000-0000-4000-8000-000000000080'::uuid, 3::smallint, 'C', 'Apropriar-se de dinheiro, valor ou qualquer outro bem móvel, público ou particular, de que tem a posse ou detenção, em razão do cargo ou comissão, ou desviá-lo em proveito próprio ou alheio'),
    ('e8100000-0000-4000-8000-000000008004'::uuid, 'e8000000-0000-4000-8000-000000000080'::uuid, 4::smallint, 'D', 'Apropriar-se de dinheiro, valor ou qualquer outro bem móvel, desde que público, de que tem a posse e não a detenção, em razão do cargo ou comissão, ou desviá-lo em proveito próprio ou alheio'),
    ('e8100000-0000-4000-8000-000000008005'::uuid, 'e8000000-0000-4000-8000-000000000080'::uuid, 5::smallint, 'E', 'Apropriar-se de dinheiro, valor ou qualquer outro bem móvel, desde que particular, de que tem a detenção e não a posse, em razão do cargo ou comissão, ou desviá-lo em proveito próprio ou alheio')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2017_novas n where n.id = 'e8000000-0000-4000-8000-000000000080'::uuid)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 4. Vinculo das questoes NOVAS com o concurso PM-BA
-- ----------------------------------------------------------------------------
insert into public.questao_concursos (questao_id, concurso_id)
select q.id, c.id
  from public.questoes q
  join public.concursos c on c.slug = 'pm-ba'
  join _import_pmba_2017_novas n on n.id = q.id
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- 5. Trava de seguranca: toda questao NOVA precisa ter saido como rascunho
--    ativa, nao-teste, vinculada ao concurso e com as 5 alternativas.
--    Questoes preexistentes NAO entram nesta verificacao nem sao alteradas.
-- ----------------------------------------------------------------------------
do $$
declare
  v_novas integer;
  v_inseridas integer;
  v_fora integer;
  v_alt integer;
  v_vinculos integer;
begin
  select count(*) into v_novas from _import_pmba_2017_novas;
  select count(*) into v_inseridas
    from public.questoes q
    join _import_pmba_2017_novas n on n.id = q.id;
  if v_inseridas <> v_novas then
    raise exception 'Importacao abortada: % de % questoes novas nao foram inseridas.', v_novas - v_inseridas, v_novas;
  end if;
  select count(*) into v_fora
    from public.questoes q
    join _import_pmba_2017_novas n on n.id = q.id
   where q.status <> 'rascunho' or q.is_teste or not q.ativo;
  if v_fora > 0 then
    raise exception 'Importacao abortada: % questao(oes) nova(s) nao ficaram como rascunho ativo e nao-teste.', v_fora;
  end if;
  select count(*) into v_alt
    from public.alternativas a
    join _import_pmba_2017_novas n on n.id = a.questao_id;
  if v_alt <> v_novas * 5 then
    raise exception 'Importacao abortada: esperava % alternativas para as questoes novas, encontrei %.', v_novas * 5, v_alt;
  end if;
  select count(*) into v_vinculos
    from public.questao_concursos qc
    join _import_pmba_2017_novas n on n.id = qc.questao_id
    join public.concursos c on c.id = qc.concurso_id and c.slug = 'pm-ba';
  if v_vinculos <> v_novas then
    raise exception 'Importacao abortada: esperava % vinculos com PM-BA para as questoes novas, encontrei %.', v_novas, v_vinculos;
  end if;
end;
$$;

commit;

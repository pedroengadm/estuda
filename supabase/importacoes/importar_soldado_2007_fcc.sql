-- ============================================================================
-- Importa as questoes do Soldado PM-BA FCC 2007 como rascunho (nao publica).
-- Executar depois das migracoes 001, 002 e 003 e, se aplicavel, depois das
-- importacoes de 2009/2023 (os IDs desta importacao sao proprios e nao colidem).
-- Fonte: supabase/importacoes/soldado_2007_fcc.json
-- Conferido contra: provas-pm-ba/soldado/2007_fcc/prova_tipo-001.pdf e provas-pm-ba/soldado/2007_fcc/gabarito_tipo-1.pdf
-- Gerado por: scripts/gerar-importacoes-soldado-extras.mjs
--
-- Regras desta importacao:
--   * toda questao NOVA nasce com status = 'rascunho', is_teste = false,
--     ativo = true e observacao_importacao = NULL,
--     independentemente de status_inicial do JSON (metadado legado de revisao);
--   * IDs próprios de 2007: questões e7..., alternativas e71...;
--   * INSERT ... ON CONFLICT DO NOTHING: se o registro ja existir (inclusive
--     publicado ou editado pela administracao), NADA e sobrescrito;
--     alternativas e vinculos so sao inseridos para questoes que nao existiam;
--   * a trava final so verifica as questoes NOVAS desta execucao;
--   * o script nao inventa texto, nao desativa constraints e nao altera 001,
--     002, 003 ou os outros SQLs/JSONs de importacao.
--
-- Total importado: 48 questoes e 240 alternativas.
-- Questoes omitidas (12): Q8, Q9, Q11, Q17, Q19, Q21, Q24, Q26, Q36, Q39, Q40, Q44.
--
--   * Q8 NAO e inserida: depende de formatação não preservada (sublinhado).
--   * Q9 NAO e inserida: depende de formatação não preservada (sublinhados).
--   * Q11 NAO e inserida: depende de formatação não preservada (sublinhado).
--   * Q17 NAO e inserida: depende de formatação não preservada (sublinhada).
--   * Q19 NAO e inserida: depende de formatação não preservada (sublinhado).
--   * Q21 NAO e inserida: depende de imagem/figura/tabela não preservada (figuras).
--   * Q24 NAO e inserida: depende de imagem/figura/tabela não preservada (figura).
--   * Q26 NAO e inserida: alternativas não extraídas com segurança; depende de imagem/figura/tabela não preservada (figuras).
--   * Q36 NAO e inserida: depende de imagem/figura/tabela não preservada (mapa); depende de formatação não preservada (destacada).
--   * Q39 NAO e inserida: depende de imagem/figura/tabela não preservada (gráfico).
--   * Q40 NAO e inserida: depende de imagem/figura/tabela não preservada (gráfico); depende de formatação não preservada (destacado).
--   * Q44 NAO e inserida: gabarito oficial sem letra A-E (T); depende de imagem/figura/tabela não preservada (ilustração).
-- ============================================================================
begin;

-- 2. Registra quais questoes desta prova ainda NAO existiam antes desta execucao
create temporary table _import_pmba_2007_novas (
  id uuid primary key
) on commit drop;

insert into _import_pmba_2007_novas (id)
select q.id
  from (values
    ('e7000000-0000-4000-8000-000000000001'::uuid),
    ('e7000000-0000-4000-8000-000000000002'::uuid),
    ('e7000000-0000-4000-8000-000000000003'::uuid),
    ('e7000000-0000-4000-8000-000000000004'::uuid),
    ('e7000000-0000-4000-8000-000000000005'::uuid),
    ('e7000000-0000-4000-8000-000000000006'::uuid),
    ('e7000000-0000-4000-8000-000000000007'::uuid),
    ('e7000000-0000-4000-8000-000000000010'::uuid),
    ('e7000000-0000-4000-8000-000000000012'::uuid),
    ('e7000000-0000-4000-8000-000000000013'::uuid),
    ('e7000000-0000-4000-8000-000000000014'::uuid),
    ('e7000000-0000-4000-8000-000000000015'::uuid),
    ('e7000000-0000-4000-8000-000000000016'::uuid),
    ('e7000000-0000-4000-8000-000000000018'::uuid),
    ('e7000000-0000-4000-8000-000000000020'::uuid),
    ('e7000000-0000-4000-8000-000000000022'::uuid),
    ('e7000000-0000-4000-8000-000000000023'::uuid),
    ('e7000000-0000-4000-8000-000000000025'::uuid),
    ('e7000000-0000-4000-8000-000000000027'::uuid),
    ('e7000000-0000-4000-8000-000000000028'::uuid),
    ('e7000000-0000-4000-8000-000000000029'::uuid),
    ('e7000000-0000-4000-8000-000000000030'::uuid),
    ('e7000000-0000-4000-8000-000000000031'::uuid),
    ('e7000000-0000-4000-8000-000000000032'::uuid),
    ('e7000000-0000-4000-8000-000000000033'::uuid),
    ('e7000000-0000-4000-8000-000000000034'::uuid),
    ('e7000000-0000-4000-8000-000000000035'::uuid),
    ('e7000000-0000-4000-8000-000000000037'::uuid),
    ('e7000000-0000-4000-8000-000000000038'::uuid),
    ('e7000000-0000-4000-8000-000000000041'::uuid),
    ('e7000000-0000-4000-8000-000000000042'::uuid),
    ('e7000000-0000-4000-8000-000000000043'::uuid),
    ('e7000000-0000-4000-8000-000000000045'::uuid),
    ('e7000000-0000-4000-8000-000000000046'::uuid),
    ('e7000000-0000-4000-8000-000000000047'::uuid),
    ('e7000000-0000-4000-8000-000000000048'::uuid),
    ('e7000000-0000-4000-8000-000000000049'::uuid),
    ('e7000000-0000-4000-8000-000000000050'::uuid),
    ('e7000000-0000-4000-8000-000000000051'::uuid),
    ('e7000000-0000-4000-8000-000000000052'::uuid),
    ('e7000000-0000-4000-8000-000000000053'::uuid),
    ('e7000000-0000-4000-8000-000000000054'::uuid),
    ('e7000000-0000-4000-8000-000000000055'::uuid),
    ('e7000000-0000-4000-8000-000000000056'::uuid),
    ('e7000000-0000-4000-8000-000000000057'::uuid),
    ('e7000000-0000-4000-8000-000000000058'::uuid),
    ('e7000000-0000-4000-8000-000000000059'::uuid),
    ('e7000000-0000-4000-8000-000000000060'::uuid)
  ) as q(id)
 where not exists (select 1 from public.questoes x where x.id = q.id);

-- 3. Questoes e alternativas (somente questoes que ainda nao existiam)
-- Q1 - lingua-portuguesa (Língua Portuguesa) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000001'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'FCC',
  2007,
  1,
  'Atente para as seguintes afirmações: I. As experiências adquiridas no passado permitem ao homem remediar as situações mais problemáticas, uma vez que a solução depende sempre de uma ação futura. II. O fenômeno da violência, reconhecido como inerente às ações humanas, tem causas tão profundas que tornam inócuas quaisquer providências tomadas na área da segurança pública. III. Se, por um lado, as ações repressivas são necessárias, as de prevenção são indispensáveis, por outro, para o planejamento e a execução de medidas na área da segurança. Em relação ao texto, está correto o que se afirma APENAS em',
  'Melhor prevenir que remediar

Uma das capacidades do homem é a de prever o rumo de sua própria história, já que é ele quem a constrói. O acúmulo de conhecimentos adquiridos e de experiências vividas ao longo do tempo desenvolve a aptidão para se antecipar aos problemas e solucioná-los, ou ao menos impedir que se agigantem e escapem ao controle. Esse passo da previsão para a prevenção é decisivo para o planejamento das ações em áreas essenciais como a saúde e a educação. Mas sempre é preciso lembrar que, no que tange à área da segurança pública, as ações preventivas devem representar a prioridade máxima. É verdade que o combate à violência, sobretudo àquela que resulta das desigualdades sociais, depende muito de iniciativas de ordem econômica, que visem, por exemplo, a uma melhor distribuição de renda e à criação de novos empregos; mas nem por isso os responsáveis pela área de segurança, sejam os estrategistas, sejam os agentes diretamente envolvidos na execução das tarefas, podem se eximir do cumprimento de seu compromisso básico, que são as ações preventivas. A condição primeira para que estas tenham sucesso é o estabelecimento de laços de confiança entre os policiais e a população. Deve-se reconhecer que esses laços ainda precisam ser bastante fortalecidos, de modo que ambas as partes venham a se sentir integradas num mesmo processo de garantia dos direitos básicos. Quem vê o outro não como um adversário, mas como um aliado, já está aberto para uma parceria preciosa, própria das democracias bem sucedidas, por meio da qual o poder do estado e o do povo integram-se no mesmo objetivo da segurança do indivíduo e da sociedade. É quando as ações repressivas, infelizmente também necessárias, longe de se tornarem casos de violência indiscriminada, de vingança ou de ressentimento, passam a ser legitimadas pelo referendo da população que não deseja render-se ao poder dos contraventores e dos criminosos, e de forma alguma pretende ver neles seus eventuais aliados. A prevenção é sempre inteligente: além de obter resultados mais eficazes, ela afirma a racionalidade do homem, sua atitude positiva diante do futuro, sua confiança na própria ação. A inteligência é sempre prevenida: é por confiar nisso que uma geração toma para si a responsabilidade não apenas de garantir o exercício de seus direitos, mas também os das gerações futuras. A segurança é um direito tão inalienável de todos que, nessa área, a prevenção, além de constituir uma ação de profissionais, deve ter a força de um sentimento coletivo.

(Dário de Almeida Paranhos)',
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
    ('e7100000-0000-4000-8000-000000000101'::uuid, 'e7000000-0000-4000-8000-000000000001'::uuid, 1::smallint, 'A', 'I.'),
    ('e7100000-0000-4000-8000-000000000102'::uuid, 'e7000000-0000-4000-8000-000000000001'::uuid, 2::smallint, 'B', 'II.'),
    ('e7100000-0000-4000-8000-000000000103'::uuid, 'e7000000-0000-4000-8000-000000000001'::uuid, 3::smallint, 'C', 'III.'),
    ('e7100000-0000-4000-8000-000000000104'::uuid, 'e7000000-0000-4000-8000-000000000001'::uuid, 4::smallint, 'D', 'I e II.'),
    ('e7100000-0000-4000-8000-000000000105'::uuid, 'e7000000-0000-4000-8000-000000000001'::uuid, 5::smallint, 'E', 'II e III.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000001'::uuid)
on conflict (id) do nothing;

-- Q2 - lingua-portuguesa (Língua Portuguesa) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000002'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'FCC',
  2007,
  2,
  'Deve-se entender da leitura do primeiro parágrafo que',
  'Melhor prevenir que remediar

Uma das capacidades do homem é a de prever o rumo de sua própria história, já que é ele quem a constrói. O acúmulo de conhecimentos adquiridos e de experiências vividas ao longo do tempo desenvolve a aptidão para se antecipar aos problemas e solucioná-los, ou ao menos impedir que se agigantem e escapem ao controle. Esse passo da previsão para a prevenção é decisivo para o planejamento das ações em áreas essenciais como a saúde e a educação. Mas sempre é preciso lembrar que, no que tange à área da segurança pública, as ações preventivas devem representar a prioridade máxima. É verdade que o combate à violência, sobretudo àquela que resulta das desigualdades sociais, depende muito de iniciativas de ordem econômica, que visem, por exemplo, a uma melhor distribuição de renda e à criação de novos empregos; mas nem por isso os responsáveis pela área de segurança, sejam os estrategistas, sejam os agentes diretamente envolvidos na execução das tarefas, podem se eximir do cumprimento de seu compromisso básico, que são as ações preventivas. A condição primeira para que estas tenham sucesso é o estabelecimento de laços de confiança entre os policiais e a população. Deve-se reconhecer que esses laços ainda precisam ser bastante fortalecidos, de modo que ambas as partes venham a se sentir integradas num mesmo processo de garantia dos direitos básicos. Quem vê o outro não como um adversário, mas como um aliado, já está aberto para uma parceria preciosa, própria das democracias bem sucedidas, por meio da qual o poder do estado e o do povo integram-se no mesmo objetivo da segurança do indivíduo e da sociedade. É quando as ações repressivas, infelizmente também necessárias, longe de se tornarem casos de violência indiscriminada, de vingança ou de ressentimento, passam a ser legitimadas pelo referendo da população que não deseja render-se ao poder dos contraventores e dos criminosos, e de forma alguma pretende ver neles seus eventuais aliados. A prevenção é sempre inteligente: além de obter resultados mais eficazes, ela afirma a racionalidade do homem, sua atitude positiva diante do futuro, sua confiança na própria ação. A inteligência é sempre prevenida: é por confiar nisso que uma geração toma para si a responsabilidade não apenas de garantir o exercício de seus direitos, mas também os das gerações futuras. A segurança é um direito tão inalienável de todos que, nessa área, a prevenção, além de constituir uma ação de profissionais, deve ter a força de um sentimento coletivo.

(Dário de Almeida Paranhos)',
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
    ('e7100000-0000-4000-8000-000000000201'::uuid, 'e7000000-0000-4000-8000-000000000002'::uuid, 1::smallint, 'A', 'antecipar-se aos problemas é garantir que eles jamais venham, de fato, a ocorrer.'),
    ('e7100000-0000-4000-8000-000000000202'::uuid, 'e7000000-0000-4000-8000-000000000002'::uuid, 2::smallint, 'B', 'precaver-se diante de determinadas situações é o mesmo que prever sua ocorrência.'),
    ('e7100000-0000-4000-8000-000000000203'::uuid, 'e7000000-0000-4000-8000-000000000002'::uuid, 3::smallint, 'C', 'precaver-se, na área da segurança pública, é menos importante que a prevenção na área da saúde.'),
    ('e7100000-0000-4000-8000-000000000204'::uuid, 'e7000000-0000-4000-8000-000000000002'::uuid, 4::smallint, 'D', 'antecipar-se aos problemas tem como conseqüência uma melhor compreensão das experiências vividas.'),
    ('e7100000-0000-4000-8000-000000000205'::uuid, 'e7000000-0000-4000-8000-000000000002'::uuid, 5::smallint, 'E', 'precaver-se, na área da segurança pública, deve representar um empenho de importância absoluta.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000002'::uuid)
on conflict (id) do nothing;

-- Q3 - lingua-portuguesa (Língua Portuguesa) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000003'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'FCC',
  2007,
  3,
  'No segundo parágrafo, estabelece-se uma relação direta e necessária entre',
  'Melhor prevenir que remediar

Uma das capacidades do homem é a de prever o rumo de sua própria história, já que é ele quem a constrói. O acúmulo de conhecimentos adquiridos e de experiências vividas ao longo do tempo desenvolve a aptidão para se antecipar aos problemas e solucioná-los, ou ao menos impedir que se agigantem e escapem ao controle. Esse passo da previsão para a prevenção é decisivo para o planejamento das ações em áreas essenciais como a saúde e a educação. Mas sempre é preciso lembrar que, no que tange à área da segurança pública, as ações preventivas devem representar a prioridade máxima. É verdade que o combate à violência, sobretudo àquela que resulta das desigualdades sociais, depende muito de iniciativas de ordem econômica, que visem, por exemplo, a uma melhor distribuição de renda e à criação de novos empregos; mas nem por isso os responsáveis pela área de segurança, sejam os estrategistas, sejam os agentes diretamente envolvidos na execução das tarefas, podem se eximir do cumprimento de seu compromisso básico, que são as ações preventivas. A condição primeira para que estas tenham sucesso é o estabelecimento de laços de confiança entre os policiais e a população. Deve-se reconhecer que esses laços ainda precisam ser bastante fortalecidos, de modo que ambas as partes venham a se sentir integradas num mesmo processo de garantia dos direitos básicos. Quem vê o outro não como um adversário, mas como um aliado, já está aberto para uma parceria preciosa, própria das democracias bem sucedidas, por meio da qual o poder do estado e o do povo integram-se no mesmo objetivo da segurança do indivíduo e da sociedade. É quando as ações repressivas, infelizmente também necessárias, longe de se tornarem casos de violência indiscriminada, de vingança ou de ressentimento, passam a ser legitimadas pelo referendo da população que não deseja render-se ao poder dos contraventores e dos criminosos, e de forma alguma pretende ver neles seus eventuais aliados. A prevenção é sempre inteligente: além de obter resultados mais eficazes, ela afirma a racionalidade do homem, sua atitude positiva diante do futuro, sua confiança na própria ação. A inteligência é sempre prevenida: é por confiar nisso que uma geração toma para si a responsabilidade não apenas de garantir o exercício de seus direitos, mas também os das gerações futuras. A segurança é um direito tão inalienável de todos que, nessa área, a prevenção, além de constituir uma ação de profissionais, deve ter a força de um sentimento coletivo.

(Dário de Almeida Paranhos)',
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
    ('e7100000-0000-4000-8000-000000000301'::uuid, 'e7000000-0000-4000-8000-000000000003'::uuid, 1::smallint, 'A', 'o combate à violência / medidas repressivas.'),
    ('e7100000-0000-4000-8000-000000000302'::uuid, 'e7000000-0000-4000-8000-000000000003'::uuid, 2::smallint, 'B', 'medidas repressivas / desigualdades sociais.'),
    ('e7100000-0000-4000-8000-000000000303'::uuid, 'e7000000-0000-4000-8000-000000000003'::uuid, 3::smallint, 'C', 'iniciativas econômicas / estrategistas da segurança.'),
    ('e7100000-0000-4000-8000-000000000304'::uuid, 'e7000000-0000-4000-8000-000000000003'::uuid, 4::smallint, 'D', 'ações preventivas / laços de confiança.'),
    ('e7100000-0000-4000-8000-000000000305'::uuid, 'e7000000-0000-4000-8000-000000000003'::uuid, 5::smallint, 'E', 'laços de confiança / medidas repressivas.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000003'::uuid)
on conflict (id) do nothing;

-- Q4 - lingua-portuguesa (Língua Portuguesa) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000004'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'FCC',
  2007,
  4,
  'Quem vê o outro não como um adversário, mas como um aliado, já está aberto para uma parceria preciosa (...) Considerando-se o contexto do terceiro parágrafo, devese entender que, na frase acima, a expressão',
  'Melhor prevenir que remediar

Uma das capacidades do homem é a de prever o rumo de sua própria história, já que é ele quem a constrói. O acúmulo de conhecimentos adquiridos e de experiências vividas ao longo do tempo desenvolve a aptidão para se antecipar aos problemas e solucioná-los, ou ao menos impedir que se agigantem e escapem ao controle. Esse passo da previsão para a prevenção é decisivo para o planejamento das ações em áreas essenciais como a saúde e a educação. Mas sempre é preciso lembrar que, no que tange à área da segurança pública, as ações preventivas devem representar a prioridade máxima. É verdade que o combate à violência, sobretudo àquela que resulta das desigualdades sociais, depende muito de iniciativas de ordem econômica, que visem, por exemplo, a uma melhor distribuição de renda e à criação de novos empregos; mas nem por isso os responsáveis pela área de segurança, sejam os estrategistas, sejam os agentes diretamente envolvidos na execução das tarefas, podem se eximir do cumprimento de seu compromisso básico, que são as ações preventivas. A condição primeira para que estas tenham sucesso é o estabelecimento de laços de confiança entre os policiais e a população. Deve-se reconhecer que esses laços ainda precisam ser bastante fortalecidos, de modo que ambas as partes venham a se sentir integradas num mesmo processo de garantia dos direitos básicos. Quem vê o outro não como um adversário, mas como um aliado, já está aberto para uma parceria preciosa, própria das democracias bem sucedidas, por meio da qual o poder do estado e o do povo integram-se no mesmo objetivo da segurança do indivíduo e da sociedade. É quando as ações repressivas, infelizmente também necessárias, longe de se tornarem casos de violência indiscriminada, de vingança ou de ressentimento, passam a ser legitimadas pelo referendo da população que não deseja render-se ao poder dos contraventores e dos criminosos, e de forma alguma pretende ver neles seus eventuais aliados. A prevenção é sempre inteligente: além de obter resultados mais eficazes, ela afirma a racionalidade do homem, sua atitude positiva diante do futuro, sua confiança na própria ação. A inteligência é sempre prevenida: é por confiar nisso que uma geração toma para si a responsabilidade não apenas de garantir o exercício de seus direitos, mas também os das gerações futuras. A segurança é um direito tão inalienável de todos que, nessa área, a prevenção, além de constituir uma ação de profissionais, deve ter a força de um sentimento coletivo.

(Dário de Almeida Paranhos)',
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
    ('e7100000-0000-4000-8000-000000000401'::uuid, 'e7000000-0000-4000-8000-000000000004'::uuid, 1::smallint, 'A', 'o outro indica um distanciamento, que pode e deve ser vencido.'),
    ('e7100000-0000-4000-8000-000000000402'::uuid, 'e7000000-0000-4000-8000-000000000004'::uuid, 2::smallint, 'B', 'o outro designa tão-somente a pessoa do policial.'),
    ('e7100000-0000-4000-8000-000000000403'::uuid, 'e7000000-0000-4000-8000-000000000004'::uuid, 3::smallint, 'C', 'um aliado designa tão somente a pessoa do cidadão civil.'),
    ('e7100000-0000-4000-8000-000000000404'::uuid, 'e7000000-0000-4000-8000-000000000004'::uuid, 4::smallint, 'D', 'parceria preciosa designa a interação entre os policiais.'),
    ('e7100000-0000-4000-8000-000000000405'::uuid, 'e7000000-0000-4000-8000-000000000004'::uuid, 5::smallint, 'E', 'parceria preciosa indica uma interação entre todos os civis.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000004'::uuid)
on conflict (id) do nothing;

-- Q5 - lingua-portuguesa (Língua Portuguesa) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000005'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'FCC',
  2007,
  5,
  'Considerando-se o contexto, traduz-se corretamente o sentido de uma frase ou expressão do texto em:',
  'Melhor prevenir que remediar

Uma das capacidades do homem é a de prever o rumo de sua própria história, já que é ele quem a constrói. O acúmulo de conhecimentos adquiridos e de experiências vividas ao longo do tempo desenvolve a aptidão para se antecipar aos problemas e solucioná-los, ou ao menos impedir que se agigantem e escapem ao controle. Esse passo da previsão para a prevenção é decisivo para o planejamento das ações em áreas essenciais como a saúde e a educação. Mas sempre é preciso lembrar que, no que tange à área da segurança pública, as ações preventivas devem representar a prioridade máxima. É verdade que o combate à violência, sobretudo àquela que resulta das desigualdades sociais, depende muito de iniciativas de ordem econômica, que visem, por exemplo, a uma melhor distribuição de renda e à criação de novos empregos; mas nem por isso os responsáveis pela área de segurança, sejam os estrategistas, sejam os agentes diretamente envolvidos na execução das tarefas, podem se eximir do cumprimento de seu compromisso básico, que são as ações preventivas. A condição primeira para que estas tenham sucesso é o estabelecimento de laços de confiança entre os policiais e a população. Deve-se reconhecer que esses laços ainda precisam ser bastante fortalecidos, de modo que ambas as partes venham a se sentir integradas num mesmo processo de garantia dos direitos básicos. Quem vê o outro não como um adversário, mas como um aliado, já está aberto para uma parceria preciosa, própria das democracias bem sucedidas, por meio da qual o poder do estado e o do povo integram-se no mesmo objetivo da segurança do indivíduo e da sociedade. É quando as ações repressivas, infelizmente também necessárias, longe de se tornarem casos de violência indiscriminada, de vingança ou de ressentimento, passam a ser legitimadas pelo referendo da população que não deseja render-se ao poder dos contraventores e dos criminosos, e de forma alguma pretende ver neles seus eventuais aliados. A prevenção é sempre inteligente: além de obter resultados mais eficazes, ela afirma a racionalidade do homem, sua atitude positiva diante do futuro, sua confiança na própria ação. A inteligência é sempre prevenida: é por confiar nisso que uma geração toma para si a responsabilidade não apenas de garantir o exercício de seus direitos, mas também os das gerações futuras. A segurança é um direito tão inalienável de todos que, nessa área, a prevenção, além de constituir uma ação de profissionais, deve ter a força de um sentimento coletivo.

(Dário de Almeida Paranhos)',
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
    ('e7100000-0000-4000-8000-000000000501'::uuid, 'e7000000-0000-4000-8000-000000000005'::uuid, 1::smallint, 'A', 'desenvolve a aptidão (1o parágrafo) = toma a iniciativa.'),
    ('e7100000-0000-4000-8000-000000000502'::uuid, 'e7000000-0000-4000-8000-000000000005'::uuid, 2::smallint, 'B', 'no que tange à área (1o parágrafo) = no que diz respeito ao campo.'),
    ('e7100000-0000-4000-8000-000000000503'::uuid, 'e7000000-0000-4000-8000-000000000005'::uuid, 3::smallint, 'C', 'violência indiscriminada (3o parágrafo) = autoridade incontestável.'),
    ('e7100000-0000-4000-8000-000000000504'::uuid, 'e7000000-0000-4000-8000-000000000005'::uuid, 4::smallint, 'D', 'legitimadas pelo referendo (3o parágrafo) = atribuídas aos especialistas.'),
    ('e7100000-0000-4000-8000-000000000505'::uuid, 'e7000000-0000-4000-8000-000000000005'::uuid, 5::smallint, 'E', 'um direito tão inalienável (4o parágrafo) = uma prerrogativa tão impensável.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000005'::uuid)
on conflict (id) do nothing;

-- Q6 - lingua-portuguesa (Língua Portuguesa) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000006'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'FCC',
  2007,
  6,
  'As normas de concordância verbal estão plenamente respeitadas na frase:',
  'Melhor prevenir que remediar

Uma das capacidades do homem é a de prever o rumo de sua própria história, já que é ele quem a constrói. O acúmulo de conhecimentos adquiridos e de experiências vividas ao longo do tempo desenvolve a aptidão para se antecipar aos problemas e solucioná-los, ou ao menos impedir que se agigantem e escapem ao controle. Esse passo da previsão para a prevenção é decisivo para o planejamento das ações em áreas essenciais como a saúde e a educação. Mas sempre é preciso lembrar que, no que tange à área da segurança pública, as ações preventivas devem representar a prioridade máxima. É verdade que o combate à violência, sobretudo àquela que resulta das desigualdades sociais, depende muito de iniciativas de ordem econômica, que visem, por exemplo, a uma melhor distribuição de renda e à criação de novos empregos; mas nem por isso os responsáveis pela área de segurança, sejam os estrategistas, sejam os agentes diretamente envolvidos na execução das tarefas, podem se eximir do cumprimento de seu compromisso básico, que são as ações preventivas. A condição primeira para que estas tenham sucesso é o estabelecimento de laços de confiança entre os policiais e a população. Deve-se reconhecer que esses laços ainda precisam ser bastante fortalecidos, de modo que ambas as partes venham a se sentir integradas num mesmo processo de garantia dos direitos básicos. Quem vê o outro não como um adversário, mas como um aliado, já está aberto para uma parceria preciosa, própria das democracias bem sucedidas, por meio da qual o poder do estado e o do povo integram-se no mesmo objetivo da segurança do indivíduo e da sociedade. É quando as ações repressivas, infelizmente também necessárias, longe de se tornarem casos de violência indiscriminada, de vingança ou de ressentimento, passam a ser legitimadas pelo referendo da população que não deseja render-se ao poder dos contraventores e dos criminosos, e de forma alguma pretende ver neles seus eventuais aliados. A prevenção é sempre inteligente: além de obter resultados mais eficazes, ela afirma a racionalidade do homem, sua atitude positiva diante do futuro, sua confiança na própria ação. A inteligência é sempre prevenida: é por confiar nisso que uma geração toma para si a responsabilidade não apenas de garantir o exercício de seus direitos, mas também os das gerações futuras. A segurança é um direito tão inalienável de todos que, nessa área, a prevenção, além de constituir uma ação de profissionais, deve ter a força de um sentimento coletivo.

(Dário de Almeida Paranhos)',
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
    ('e7100000-0000-4000-8000-000000000601'::uuid, 'e7000000-0000-4000-8000-000000000006'::uuid, 1::smallint, 'A', 'Todo aquele que se previne, quaisquer que sejam os problemas a enfrentar, têm mais aptidão para solucioná-los.'),
    ('e7100000-0000-4000-8000-000000000602'::uuid, 'e7000000-0000-4000-8000-000000000006'::uuid, 2::smallint, 'B', 'A reação a manifestações localizadas de extrema violência não implicam o emprego de uma violência proporcional e indiscriminada.'),
    ('e7100000-0000-4000-8000-000000000603'::uuid, 'e7000000-0000-4000-8000-000000000006'::uuid, 3::smallint, 'C', 'É preciso que se valorize na justa medida os laços de confiança que devem haver entre os policiais e a população.'),
    ('e7100000-0000-4000-8000-000000000604'::uuid, 'e7000000-0000-4000-8000-000000000006'::uuid, 4::smallint, 'D', 'Que aos nossos olhos não represente o outro uma permanente ameaça, mas um desejável aliado.'),
    ('e7100000-0000-4000-8000-000000000605'::uuid, 'e7000000-0000-4000-8000-000000000006'::uuid, 5::smallint, 'E', 'Os resultados que se obtém com a prevenção são, comprovadamente, os mais eficazes.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000006'::uuid)
on conflict (id) do nothing;

-- Q7 - lingua-portuguesa (Língua Portuguesa) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000007'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'FCC',
  2007,
  7,
  'Transpondo-se para a voz ativa a frase As ações repressivas passam a ser legitimadas pelo referendo da população, a forma verbal resultante será',
  'Melhor prevenir que remediar

Uma das capacidades do homem é a de prever o rumo de sua própria história, já que é ele quem a constrói. O acúmulo de conhecimentos adquiridos e de experiências vividas ao longo do tempo desenvolve a aptidão para se antecipar aos problemas e solucioná-los, ou ao menos impedir que se agigantem e escapem ao controle. Esse passo da previsão para a prevenção é decisivo para o planejamento das ações em áreas essenciais como a saúde e a educação. Mas sempre é preciso lembrar que, no que tange à área da segurança pública, as ações preventivas devem representar a prioridade máxima. É verdade que o combate à violência, sobretudo àquela que resulta das desigualdades sociais, depende muito de iniciativas de ordem econômica, que visem, por exemplo, a uma melhor distribuição de renda e à criação de novos empregos; mas nem por isso os responsáveis pela área de segurança, sejam os estrategistas, sejam os agentes diretamente envolvidos na execução das tarefas, podem se eximir do cumprimento de seu compromisso básico, que são as ações preventivas. A condição primeira para que estas tenham sucesso é o estabelecimento de laços de confiança entre os policiais e a população. Deve-se reconhecer que esses laços ainda precisam ser bastante fortalecidos, de modo que ambas as partes venham a se sentir integradas num mesmo processo de garantia dos direitos básicos. Quem vê o outro não como um adversário, mas como um aliado, já está aberto para uma parceria preciosa, própria das democracias bem sucedidas, por meio da qual o poder do estado e o do povo integram-se no mesmo objetivo da segurança do indivíduo e da sociedade. É quando as ações repressivas, infelizmente também necessárias, longe de se tornarem casos de violência indiscriminada, de vingança ou de ressentimento, passam a ser legitimadas pelo referendo da população que não deseja render-se ao poder dos contraventores e dos criminosos, e de forma alguma pretende ver neles seus eventuais aliados. A prevenção é sempre inteligente: além de obter resultados mais eficazes, ela afirma a racionalidade do homem, sua atitude positiva diante do futuro, sua confiança na própria ação. A inteligência é sempre prevenida: é por confiar nisso que uma geração toma para si a responsabilidade não apenas de garantir o exercício de seus direitos, mas também os das gerações futuras. A segurança é um direito tão inalienável de todos que, nessa área, a prevenção, além de constituir uma ação de profissionais, deve ter a força de um sentimento coletivo.

(Dário de Almeida Paranhos)',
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
    ('e7100000-0000-4000-8000-000000000701'::uuid, 'e7000000-0000-4000-8000-000000000007'::uuid, 1::smallint, 'A', 'passa a legitimar.'),
    ('e7100000-0000-4000-8000-000000000702'::uuid, 'e7000000-0000-4000-8000-000000000007'::uuid, 2::smallint, 'B', 'passam a legitimar.'),
    ('e7100000-0000-4000-8000-000000000703'::uuid, 'e7000000-0000-4000-8000-000000000007'::uuid, 3::smallint, 'C', 'legitimam-se.'),
    ('e7100000-0000-4000-8000-000000000704'::uuid, 'e7000000-0000-4000-8000-000000000007'::uuid, 4::smallint, 'D', 'têm passado a se legitimar.'),
    ('e7100000-0000-4000-8000-000000000705'::uuid, 'e7000000-0000-4000-8000-000000000007'::uuid, 5::smallint, 'E', 'passam a legitimar-se.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000007'::uuid)
on conflict (id) do nothing;

-- Q10 - lingua-portuguesa (Língua Portuguesa) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000010'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'FCC',
  2007,
  10,
  'Está clara, coerente e correta a redação da seguinte frase:',
  'Melhor prevenir que remediar

Uma das capacidades do homem é a de prever o rumo de sua própria história, já que é ele quem a constrói. O acúmulo de conhecimentos adquiridos e de experiências vividas ao longo do tempo desenvolve a aptidão para se antecipar aos problemas e solucioná-los, ou ao menos impedir que se agigantem e escapem ao controle. Esse passo da previsão para a prevenção é decisivo para o planejamento das ações em áreas essenciais como a saúde e a educação. Mas sempre é preciso lembrar que, no que tange à área da segurança pública, as ações preventivas devem representar a prioridade máxima. É verdade que o combate à violência, sobretudo àquela que resulta das desigualdades sociais, depende muito de iniciativas de ordem econômica, que visem, por exemplo, a uma melhor distribuição de renda e à criação de novos empregos; mas nem por isso os responsáveis pela área de segurança, sejam os estrategistas, sejam os agentes diretamente envolvidos na execução das tarefas, podem se eximir do cumprimento de seu compromisso básico, que são as ações preventivas. A condição primeira para que estas tenham sucesso é o estabelecimento de laços de confiança entre os policiais e a população. Deve-se reconhecer que esses laços ainda precisam ser bastante fortalecidos, de modo que ambas as partes venham a se sentir integradas num mesmo processo de garantia dos direitos básicos. Quem vê o outro não como um adversário, mas como um aliado, já está aberto para uma parceria preciosa, própria das democracias bem sucedidas, por meio da qual o poder do estado e o do povo integram-se no mesmo objetivo da segurança do indivíduo e da sociedade. É quando as ações repressivas, infelizmente também necessárias, longe de se tornarem casos de violência indiscriminada, de vingança ou de ressentimento, passam a ser legitimadas pelo referendo da população que não deseja render-se ao poder dos contraventores e dos criminosos, e de forma alguma pretende ver neles seus eventuais aliados. A prevenção é sempre inteligente: além de obter resultados mais eficazes, ela afirma a racionalidade do homem, sua atitude positiva diante do futuro, sua confiança na própria ação. A inteligência é sempre prevenida: é por confiar nisso que uma geração toma para si a responsabilidade não apenas de garantir o exercício de seus direitos, mas também os das gerações futuras. A segurança é um direito tão inalienável de todos que, nessa área, a prevenção, além de constituir uma ação de profissionais, deve ter a força de um sentimento coletivo.

(Dário de Almeida Paranhos)',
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
    ('e7100000-0000-4000-8000-000000001001'::uuid, 'e7000000-0000-4000-8000-000000000010'::uuid, 1::smallint, 'A', 'Se não se previne, nós estamos sujeitos à errar quando tentarmos remediar uma situação de violência cuja prevenção não fosse de fato necessária.'),
    ('e7100000-0000-4000-8000-000000001002'::uuid, 'e7000000-0000-4000-8000-000000000010'::uuid, 2::smallint, 'B', 'Prevenir é mais preferível do que remediar, além de ser mais eficaz do que se procurar precaver contra determinadas situações.'),
    ('e7100000-0000-4000-8000-000000001003'::uuid, 'e7000000-0000-4000-8000-000000000010'::uuid, 3::smallint, 'C', 'Tomar medidas preventivas é mais inteligente e eficaz do que buscar paliativos para os efeitos da violência.'),
    ('e7100000-0000-4000-8000-000000001004'::uuid, 'e7000000-0000-4000-8000-000000000010'::uuid, 4::smallint, 'D', 'A inteligência da prevenção não se deve antepor-se à violência da repressão cujos os efeitos possam ser igualmente violentos.'),
    ('e7100000-0000-4000-8000-000000001005'::uuid, 'e7000000-0000-4000-8000-000000000010'::uuid, 5::smallint, 'E', 'Quem obstrue a ação dos policiais passa a ser conveniente com a ação daqueles que tem por norma a prática delitosa.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000010'::uuid)
on conflict (id) do nothing;

-- Q12 - lingua-portuguesa (Língua Portuguesa) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000012'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'FCC',
  2007,
  12,
  'Está inteiramente correta a pontuação da seguinte frase:',
  'Melhor prevenir que remediar

Uma das capacidades do homem é a de prever o rumo de sua própria história, já que é ele quem a constrói. O acúmulo de conhecimentos adquiridos e de experiências vividas ao longo do tempo desenvolve a aptidão para se antecipar aos problemas e solucioná-los, ou ao menos impedir que se agigantem e escapem ao controle. Esse passo da previsão para a prevenção é decisivo para o planejamento das ações em áreas essenciais como a saúde e a educação. Mas sempre é preciso lembrar que, no que tange à área da segurança pública, as ações preventivas devem representar a prioridade máxima. É verdade que o combate à violência, sobretudo àquela que resulta das desigualdades sociais, depende muito de iniciativas de ordem econômica, que visem, por exemplo, a uma melhor distribuição de renda e à criação de novos empregos; mas nem por isso os responsáveis pela área de segurança, sejam os estrategistas, sejam os agentes diretamente envolvidos na execução das tarefas, podem se eximir do cumprimento de seu compromisso básico, que são as ações preventivas. A condição primeira para que estas tenham sucesso é o estabelecimento de laços de confiança entre os policiais e a população. Deve-se reconhecer que esses laços ainda precisam ser bastante fortalecidos, de modo que ambas as partes venham a se sentir integradas num mesmo processo de garantia dos direitos básicos. Quem vê o outro não como um adversário, mas como um aliado, já está aberto para uma parceria preciosa, própria das democracias bem sucedidas, por meio da qual o poder do estado e o do povo integram-se no mesmo objetivo da segurança do indivíduo e da sociedade. É quando as ações repressivas, infelizmente também necessárias, longe de se tornarem casos de violência indiscriminada, de vingança ou de ressentimento, passam a ser legitimadas pelo referendo da população que não deseja render-se ao poder dos contraventores e dos criminosos, e de forma alguma pretende ver neles seus eventuais aliados. A prevenção é sempre inteligente: além de obter resultados mais eficazes, ela afirma a racionalidade do homem, sua atitude positiva diante do futuro, sua confiança na própria ação. A inteligência é sempre prevenida: é por confiar nisso que uma geração toma para si a responsabilidade não apenas de garantir o exercício de seus direitos, mas também os das gerações futuras. A segurança é um direito tão inalienável de todos que, nessa área, a prevenção, além de constituir uma ação de profissionais, deve ter a força de um sentimento coletivo.

(Dário de Almeida Paranhos)',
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
    ('e7100000-0000-4000-8000-000000001201'::uuid, 'e7000000-0000-4000-8000-000000000012'::uuid, 1::smallint, 'A', 'Ao longo do tempo, verificou-se que o homem é capaz de se valer de suas experiências, sobretudo as mais marcantes, para se prevenir contra tudo o que possa vir a representar uma ameaça para ele.'),
    ('e7100000-0000-4000-8000-000000001202'::uuid, 'e7000000-0000-4000-8000-000000000012'::uuid, 2::smallint, 'B', 'Ao longo do tempo verificou-se, que o homem, é capaz de se valer de suas experiências, sobretudo as mais marcantes para se prevenir contra tudo, o que possa vir a representar uma ameaça para ele.'),
    ('e7100000-0000-4000-8000-000000001203'::uuid, 'e7000000-0000-4000-8000-000000000012'::uuid, 3::smallint, 'C', 'Ao longo do tempo, verificou-se que o homem é capaz, de se valer de suas experiências, sobretudo, as mais marcantes, para se prevenir, contra tudo o que possa vir a representar, uma ameaça para ele.'),
    ('e7100000-0000-4000-8000-000000001204'::uuid, 'e7000000-0000-4000-8000-000000000012'::uuid, 4::smallint, 'D', 'Ao longo do tempo verificou-se que, o homem, é capaz de se valer, de suas experiências, sobretudo as mais marcantes para se prevenir contra tudo o que o que possa vir a representar: uma ameaça para ele.'),
    ('e7100000-0000-4000-8000-000000001205'::uuid, 'e7000000-0000-4000-8000-000000000012'::uuid, 5::smallint, 'E', 'Ao longo do tempo, verificou-se, que o homem é capaz de se valer de suas experiências, sobretudo as mais marcantes para se prevenir contra tudo o que possa vir a representar: uma ameaça para ele.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000012'::uuid)
on conflict (id) do nothing;

-- Q13 - lingua-portuguesa (Língua Portuguesa) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000013'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'FCC',
  2007,
  13,
  'Está adequada a articulação entre os tempos e os modos verbais na frase:',
  'Melhor prevenir que remediar

Uma das capacidades do homem é a de prever o rumo de sua própria história, já que é ele quem a constrói. O acúmulo de conhecimentos adquiridos e de experiências vividas ao longo do tempo desenvolve a aptidão para se antecipar aos problemas e solucioná-los, ou ao menos impedir que se agigantem e escapem ao controle. Esse passo da previsão para a prevenção é decisivo para o planejamento das ações em áreas essenciais como a saúde e a educação. Mas sempre é preciso lembrar que, no que tange à área da segurança pública, as ações preventivas devem representar a prioridade máxima. É verdade que o combate à violência, sobretudo àquela que resulta das desigualdades sociais, depende muito de iniciativas de ordem econômica, que visem, por exemplo, a uma melhor distribuição de renda e à criação de novos empregos; mas nem por isso os responsáveis pela área de segurança, sejam os estrategistas, sejam os agentes diretamente envolvidos na execução das tarefas, podem se eximir do cumprimento de seu compromisso básico, que são as ações preventivas. A condição primeira para que estas tenham sucesso é o estabelecimento de laços de confiança entre os policiais e a população. Deve-se reconhecer que esses laços ainda precisam ser bastante fortalecidos, de modo que ambas as partes venham a se sentir integradas num mesmo processo de garantia dos direitos básicos. Quem vê o outro não como um adversário, mas como um aliado, já está aberto para uma parceria preciosa, própria das democracias bem sucedidas, por meio da qual o poder do estado e o do povo integram-se no mesmo objetivo da segurança do indivíduo e da sociedade. É quando as ações repressivas, infelizmente também necessárias, longe de se tornarem casos de violência indiscriminada, de vingança ou de ressentimento, passam a ser legitimadas pelo referendo da população que não deseja render-se ao poder dos contraventores e dos criminosos, e de forma alguma pretende ver neles seus eventuais aliados. A prevenção é sempre inteligente: além de obter resultados mais eficazes, ela afirma a racionalidade do homem, sua atitude positiva diante do futuro, sua confiança na própria ação. A inteligência é sempre prevenida: é por confiar nisso que uma geração toma para si a responsabilidade não apenas de garantir o exercício de seus direitos, mas também os das gerações futuras. A segurança é um direito tão inalienável de todos que, nessa área, a prevenção, além de constituir uma ação de profissionais, deve ter a força de um sentimento coletivo.

(Dário de Almeida Paranhos)',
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
    ('e7100000-0000-4000-8000-000000001301'::uuid, 'e7000000-0000-4000-8000-000000000013'::uuid, 1::smallint, 'A', 'Sempre haverá quem prefere ter-se omitido diante da violência de que venha a ser vítima.'),
    ('e7100000-0000-4000-8000-000000001302'::uuid, 'e7000000-0000-4000-8000-000000000013'::uuid, 2::smallint, 'B', 'Houve sempre quem preferisse omitir-se diante da violência de que tivesse sido vítima.'),
    ('e7100000-0000-4000-8000-000000001303'::uuid, 'e7000000-0000-4000-8000-000000000013'::uuid, 3::smallint, 'C', 'Há sempre quem preferia se omitir diante da violência de que tenha sido vítima.'),
    ('e7100000-0000-4000-8000-000000001304'::uuid, 'e7000000-0000-4000-8000-000000000013'::uuid, 4::smallint, 'D', 'Havia sempre quem prefere se omitir diante da violência de que é vítima.'),
    ('e7100000-0000-4000-8000-000000001305'::uuid, 'e7000000-0000-4000-8000-000000000013'::uuid, 5::smallint, 'E', 'Sempre há quem prefere se omitir diante da violência de que viesse a ser vítima.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000013'::uuid)
on conflict (id) do nothing;

-- Q14 - lingua-portuguesa (Língua Portuguesa) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000014'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'FCC',
  2007,
  14,
  'O verbo indicado entre parênteses deverá flexionar-se numa forma do singular para preencher corretamente a lacuna da frase:',
  'Melhor prevenir que remediar

Uma das capacidades do homem é a de prever o rumo de sua própria história, já que é ele quem a constrói. O acúmulo de conhecimentos adquiridos e de experiências vividas ao longo do tempo desenvolve a aptidão para se antecipar aos problemas e solucioná-los, ou ao menos impedir que se agigantem e escapem ao controle. Esse passo da previsão para a prevenção é decisivo para o planejamento das ações em áreas essenciais como a saúde e a educação. Mas sempre é preciso lembrar que, no que tange à área da segurança pública, as ações preventivas devem representar a prioridade máxima. É verdade que o combate à violência, sobretudo àquela que resulta das desigualdades sociais, depende muito de iniciativas de ordem econômica, que visem, por exemplo, a uma melhor distribuição de renda e à criação de novos empregos; mas nem por isso os responsáveis pela área de segurança, sejam os estrategistas, sejam os agentes diretamente envolvidos na execução das tarefas, podem se eximir do cumprimento de seu compromisso básico, que são as ações preventivas. A condição primeira para que estas tenham sucesso é o estabelecimento de laços de confiança entre os policiais e a população. Deve-se reconhecer que esses laços ainda precisam ser bastante fortalecidos, de modo que ambas as partes venham a se sentir integradas num mesmo processo de garantia dos direitos básicos. Quem vê o outro não como um adversário, mas como um aliado, já está aberto para uma parceria preciosa, própria das democracias bem sucedidas, por meio da qual o poder do estado e o do povo integram-se no mesmo objetivo da segurança do indivíduo e da sociedade. É quando as ações repressivas, infelizmente também necessárias, longe de se tornarem casos de violência indiscriminada, de vingança ou de ressentimento, passam a ser legitimadas pelo referendo da população que não deseja render-se ao poder dos contraventores e dos criminosos, e de forma alguma pretende ver neles seus eventuais aliados. A prevenção é sempre inteligente: além de obter resultados mais eficazes, ela afirma a racionalidade do homem, sua atitude positiva diante do futuro, sua confiança na própria ação. A inteligência é sempre prevenida: é por confiar nisso que uma geração toma para si a responsabilidade não apenas de garantir o exercício de seus direitos, mas também os das gerações futuras. A segurança é um direito tão inalienável de todos que, nessa área, a prevenção, além de constituir uma ação de profissionais, deve ter a força de um sentimento coletivo.

(Dário de Almeida Paranhos)',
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
    ('e7100000-0000-4000-8000-000000001401'::uuid, 'e7000000-0000-4000-8000-000000000014'::uuid, 1::smallint, 'A', 'É preciso que se...... (reconhecer) as vantagens de se ter o outro como nosso aliado.'),
    ('e7100000-0000-4000-8000-000000001402'::uuid, 'e7000000-0000-4000-8000-000000000014'::uuid, 2::smallint, 'B', 'O resultado mais eficaz é aquele que...... (costumar) obter as medidas preventivas.'),
    ('e7100000-0000-4000-8000-000000001403'::uuid, 'e7000000-0000-4000-8000-000000000014'::uuid, 3::smallint, 'C', 'O que a todos nós...... (competir) são os esforços para prevenir os problemas.'),
    ('e7100000-0000-4000-8000-000000001404'::uuid, 'e7000000-0000-4000-8000-000000000014'::uuid, 4::smallint, 'D', 'Os direitos humanos sempre...... (haver) de constituir uma prioridade nos regimes democráticos.'),
    ('e7100000-0000-4000-8000-000000001405'::uuid, 'e7000000-0000-4000-8000-000000000014'::uuid, 5::smallint, 'E', '(Caber)...... a cada um de nós as iniciativas para que se alcance eficácia no combate à criminalidade.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000014'::uuid)
on conflict (id) do nothing;

-- Q15 - lingua-portuguesa (Língua Portuguesa) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000015'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'FCC',
  2007,
  15,
  'A prevenção é sempre inteligente. / A inteligência é sempre prevenida. Analisando-se a relação que há entre as formas das duas frases acima, é correto afirmar que idêntica relação ocorrerá entre a frase A responsabilidade é sempre eficaz e a frase',
  'Melhor prevenir que remediar

Uma das capacidades do homem é a de prever o rumo de sua própria história, já que é ele quem a constrói. O acúmulo de conhecimentos adquiridos e de experiências vividas ao longo do tempo desenvolve a aptidão para se antecipar aos problemas e solucioná-los, ou ao menos impedir que se agigantem e escapem ao controle. Esse passo da previsão para a prevenção é decisivo para o planejamento das ações em áreas essenciais como a saúde e a educação. Mas sempre é preciso lembrar que, no que tange à área da segurança pública, as ações preventivas devem representar a prioridade máxima. É verdade que o combate à violência, sobretudo àquela que resulta das desigualdades sociais, depende muito de iniciativas de ordem econômica, que visem, por exemplo, a uma melhor distribuição de renda e à criação de novos empregos; mas nem por isso os responsáveis pela área de segurança, sejam os estrategistas, sejam os agentes diretamente envolvidos na execução das tarefas, podem se eximir do cumprimento de seu compromisso básico, que são as ações preventivas. A condição primeira para que estas tenham sucesso é o estabelecimento de laços de confiança entre os policiais e a população. Deve-se reconhecer que esses laços ainda precisam ser bastante fortalecidos, de modo que ambas as partes venham a se sentir integradas num mesmo processo de garantia dos direitos básicos. Quem vê o outro não como um adversário, mas como um aliado, já está aberto para uma parceria preciosa, própria das democracias bem sucedidas, por meio da qual o poder do estado e o do povo integram-se no mesmo objetivo da segurança do indivíduo e da sociedade. É quando as ações repressivas, infelizmente também necessárias, longe de se tornarem casos de violência indiscriminada, de vingança ou de ressentimento, passam a ser legitimadas pelo referendo da população que não deseja render-se ao poder dos contraventores e dos criminosos, e de forma alguma pretende ver neles seus eventuais aliados. A prevenção é sempre inteligente: além de obter resultados mais eficazes, ela afirma a racionalidade do homem, sua atitude positiva diante do futuro, sua confiança na própria ação. A inteligência é sempre prevenida: é por confiar nisso que uma geração toma para si a responsabilidade não apenas de garantir o exercício de seus direitos, mas também os das gerações futuras. A segurança é um direito tão inalienável de todos que, nessa área, a prevenção, além de constituir uma ação de profissionais, deve ter a força de um sentimento coletivo.

(Dário de Almeida Paranhos)',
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
    ('e7100000-0000-4000-8000-000000001501'::uuid, 'e7000000-0000-4000-8000-000000000015'::uuid, 1::smallint, 'A', 'os responsáveis são sempre eficazes.'),
    ('e7100000-0000-4000-8000-000000001502'::uuid, 'e7000000-0000-4000-8000-000000000015'::uuid, 2::smallint, 'B', 'a responsabilização tem sempre eficácia.'),
    ('e7100000-0000-4000-8000-000000001503'::uuid, 'e7000000-0000-4000-8000-000000000015'::uuid, 3::smallint, 'C', 'o responsável tem muita eficácia.'),
    ('e7100000-0000-4000-8000-000000001504'::uuid, 'e7000000-0000-4000-8000-000000000015'::uuid, 4::smallint, 'D', 'a eficácia é sempre responsável.'),
    ('e7100000-0000-4000-8000-000000001505'::uuid, 'e7000000-0000-4000-8000-000000000015'::uuid, 5::smallint, 'E', 'os eficazes têm sempre responsabilidade.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000015'::uuid)
on conflict (id) do nothing;

-- Q16 - lingua-portuguesa (Língua Portuguesa) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000016'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'FCC',
  2007,
  16,
  'Todas as palavras estão corretamente grafadas na frase:',
  'Melhor prevenir que remediar

Uma das capacidades do homem é a de prever o rumo de sua própria história, já que é ele quem a constrói. O acúmulo de conhecimentos adquiridos e de experiências vividas ao longo do tempo desenvolve a aptidão para se antecipar aos problemas e solucioná-los, ou ao menos impedir que se agigantem e escapem ao controle. Esse passo da previsão para a prevenção é decisivo para o planejamento das ações em áreas essenciais como a saúde e a educação. Mas sempre é preciso lembrar que, no que tange à área da segurança pública, as ações preventivas devem representar a prioridade máxima. É verdade que o combate à violência, sobretudo àquela que resulta das desigualdades sociais, depende muito de iniciativas de ordem econômica, que visem, por exemplo, a uma melhor distribuição de renda e à criação de novos empregos; mas nem por isso os responsáveis pela área de segurança, sejam os estrategistas, sejam os agentes diretamente envolvidos na execução das tarefas, podem se eximir do cumprimento de seu compromisso básico, que são as ações preventivas. A condição primeira para que estas tenham sucesso é o estabelecimento de laços de confiança entre os policiais e a população. Deve-se reconhecer que esses laços ainda precisam ser bastante fortalecidos, de modo que ambas as partes venham a se sentir integradas num mesmo processo de garantia dos direitos básicos. Quem vê o outro não como um adversário, mas como um aliado, já está aberto para uma parceria preciosa, própria das democracias bem sucedidas, por meio da qual o poder do estado e o do povo integram-se no mesmo objetivo da segurança do indivíduo e da sociedade. É quando as ações repressivas, infelizmente também necessárias, longe de se tornarem casos de violência indiscriminada, de vingança ou de ressentimento, passam a ser legitimadas pelo referendo da população que não deseja render-se ao poder dos contraventores e dos criminosos, e de forma alguma pretende ver neles seus eventuais aliados. A prevenção é sempre inteligente: além de obter resultados mais eficazes, ela afirma a racionalidade do homem, sua atitude positiva diante do futuro, sua confiança na própria ação. A inteligência é sempre prevenida: é por confiar nisso que uma geração toma para si a responsabilidade não apenas de garantir o exercício de seus direitos, mas também os das gerações futuras. A segurança é um direito tão inalienável de todos que, nessa área, a prevenção, além de constituir uma ação de profissionais, deve ter a força de um sentimento coletivo.

(Dário de Almeida Paranhos)',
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
    ('e7100000-0000-4000-8000-000000001601'::uuid, 'e7000000-0000-4000-8000-000000000016'::uuid, 1::smallint, 'A', 'Não se pode ter a pretenção de eliminar o problema da violência, mas tudo há de ser feito para que ele seja minimisado.'),
    ('e7100000-0000-4000-8000-000000001602'::uuid, 'e7000000-0000-4000-8000-000000000016'::uuid, 2::smallint, 'B', 'É penoso imaginar que, nos obtuários dos jornais, sempre há nomes de pessoas cuja vida foi seifada pela violência.'),
    ('e7100000-0000-4000-8000-000000001603'::uuid, 'e7000000-0000-4000-8000-000000000016'::uuid, 3::smallint, 'C', 'Há grave prejuízo para a sociabilização, quando vivemos apreensivos diante da falta de garantia dos direitos a que fazemos jus.'),
    ('e7100000-0000-4000-8000-000000001604'::uuid, 'e7000000-0000-4000-8000-000000000016'::uuid, 4::smallint, 'D', 'A inobservânsia dos direitos básicos do homem produz medo e insegurança, constitue um onus para as relações sociais.'),
    ('e7100000-0000-4000-8000-000000001605'::uuid, 'e7000000-0000-4000-8000-000000000016'::uuid, 5::smallint, 'E', 'A segurança não deve ser vista como primasia para alguns ou previlégio de poucos, mas como um dos direitos universais do homem.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000016'::uuid)
on conflict (id) do nothing;

-- Q18 - lingua-portuguesa (Língua Portuguesa) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000018'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'FCC',
  2007,
  18,
  'O uso do sinal da crase é injustificável em:',
  'Melhor prevenir que remediar

Uma das capacidades do homem é a de prever o rumo de sua própria história, já que é ele quem a constrói. O acúmulo de conhecimentos adquiridos e de experiências vividas ao longo do tempo desenvolve a aptidão para se antecipar aos problemas e solucioná-los, ou ao menos impedir que se agigantem e escapem ao controle. Esse passo da previsão para a prevenção é decisivo para o planejamento das ações em áreas essenciais como a saúde e a educação. Mas sempre é preciso lembrar que, no que tange à área da segurança pública, as ações preventivas devem representar a prioridade máxima. É verdade que o combate à violência, sobretudo àquela que resulta das desigualdades sociais, depende muito de iniciativas de ordem econômica, que visem, por exemplo, a uma melhor distribuição de renda e à criação de novos empregos; mas nem por isso os responsáveis pela área de segurança, sejam os estrategistas, sejam os agentes diretamente envolvidos na execução das tarefas, podem se eximir do cumprimento de seu compromisso básico, que são as ações preventivas. A condição primeira para que estas tenham sucesso é o estabelecimento de laços de confiança entre os policiais e a população. Deve-se reconhecer que esses laços ainda precisam ser bastante fortalecidos, de modo que ambas as partes venham a se sentir integradas num mesmo processo de garantia dos direitos básicos. Quem vê o outro não como um adversário, mas como um aliado, já está aberto para uma parceria preciosa, própria das democracias bem sucedidas, por meio da qual o poder do estado e o do povo integram-se no mesmo objetivo da segurança do indivíduo e da sociedade. É quando as ações repressivas, infelizmente também necessárias, longe de se tornarem casos de violência indiscriminada, de vingança ou de ressentimento, passam a ser legitimadas pelo referendo da população que não deseja render-se ao poder dos contraventores e dos criminosos, e de forma alguma pretende ver neles seus eventuais aliados. A prevenção é sempre inteligente: além de obter resultados mais eficazes, ela afirma a racionalidade do homem, sua atitude positiva diante do futuro, sua confiança na própria ação. A inteligência é sempre prevenida: é por confiar nisso que uma geração toma para si a responsabilidade não apenas de garantir o exercício de seus direitos, mas também os das gerações futuras. A segurança é um direito tão inalienável de todos que, nessa área, a prevenção, além de constituir uma ação de profissionais, deve ter a força de um sentimento coletivo.

(Dário de Almeida Paranhos)',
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
    ('e7100000-0000-4000-8000-000000001801'::uuid, 'e7000000-0000-4000-8000-000000000018'::uuid, 1::smallint, 'A', 'Lembrem-se às autoridades de terem sempre em mente o valor da prevenção.'),
    ('e7100000-0000-4000-8000-000000001802'::uuid, 'e7000000-0000-4000-8000-000000000018'::uuid, 2::smallint, 'B', 'Não cabe às pessoas de boa fé repudiar medidas de prevenção ao crime.'),
    ('e7100000-0000-4000-8000-000000001803'::uuid, 'e7000000-0000-4000-8000-000000000018'::uuid, 3::smallint, 'C', 'É penoso assistir às cenas de violência que se multiplicam nas metrópoles.'),
    ('e7100000-0000-4000-8000-000000001804'::uuid, 'e7000000-0000-4000-8000-000000000018'::uuid, 4::smallint, 'D', 'Atribui-se às medidas preventivas uma eficácia maior que a da repressão.'),
    ('e7100000-0000-4000-8000-000000001805'::uuid, 'e7000000-0000-4000-8000-000000000018'::uuid, 5::smallint, 'E', 'À inteligência da prevenção opõem-se aqueles que preferem a força da repressão.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000018'::uuid)
on conflict (id) do nothing;

-- Q20 - lingua-portuguesa (Língua Portuguesa) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000020'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'FCC',
  2007,
  20,
  'É preciso corrigir a redação da frase:',
  'Melhor prevenir que remediar

Uma das capacidades do homem é a de prever o rumo de sua própria história, já que é ele quem a constrói. O acúmulo de conhecimentos adquiridos e de experiências vividas ao longo do tempo desenvolve a aptidão para se antecipar aos problemas e solucioná-los, ou ao menos impedir que se agigantem e escapem ao controle. Esse passo da previsão para a prevenção é decisivo para o planejamento das ações em áreas essenciais como a saúde e a educação. Mas sempre é preciso lembrar que, no que tange à área da segurança pública, as ações preventivas devem representar a prioridade máxima. É verdade que o combate à violência, sobretudo àquela que resulta das desigualdades sociais, depende muito de iniciativas de ordem econômica, que visem, por exemplo, a uma melhor distribuição de renda e à criação de novos empregos; mas nem por isso os responsáveis pela área de segurança, sejam os estrategistas, sejam os agentes diretamente envolvidos na execução das tarefas, podem se eximir do cumprimento de seu compromisso básico, que são as ações preventivas. A condição primeira para que estas tenham sucesso é o estabelecimento de laços de confiança entre os policiais e a população. Deve-se reconhecer que esses laços ainda precisam ser bastante fortalecidos, de modo que ambas as partes venham a se sentir integradas num mesmo processo de garantia dos direitos básicos. Quem vê o outro não como um adversário, mas como um aliado, já está aberto para uma parceria preciosa, própria das democracias bem sucedidas, por meio da qual o poder do estado e o do povo integram-se no mesmo objetivo da segurança do indivíduo e da sociedade. É quando as ações repressivas, infelizmente também necessárias, longe de se tornarem casos de violência indiscriminada, de vingança ou de ressentimento, passam a ser legitimadas pelo referendo da população que não deseja render-se ao poder dos contraventores e dos criminosos, e de forma alguma pretende ver neles seus eventuais aliados. A prevenção é sempre inteligente: além de obter resultados mais eficazes, ela afirma a racionalidade do homem, sua atitude positiva diante do futuro, sua confiança na própria ação. A inteligência é sempre prevenida: é por confiar nisso que uma geração toma para si a responsabilidade não apenas de garantir o exercício de seus direitos, mas também os das gerações futuras. A segurança é um direito tão inalienável de todos que, nessa área, a prevenção, além de constituir uma ação de profissionais, deve ter a força de um sentimento coletivo.

(Dário de Almeida Paranhos)',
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
    ('e7100000-0000-4000-8000-000000002001'::uuid, 'e7000000-0000-4000-8000-000000000020'::uuid, 1::smallint, 'A', 'Não se desculpem medidas repressivas que venham a atingir pessoas inocentes.'),
    ('e7100000-0000-4000-8000-000000002002'::uuid, 'e7000000-0000-4000-8000-000000000020'::uuid, 2::smallint, 'B', 'Ainda precisa de se fortalecer bastante os laços de confiança entre os policiais e a população.'),
    ('e7100000-0000-4000-8000-000000002003'::uuid, 'e7000000-0000-4000-8000-000000000020'::uuid, 3::smallint, 'C', 'Aonde irão os pessimistas, quando as medidas preventivas passarem a dar bons resultados?'),
    ('e7100000-0000-4000-8000-000000002004'::uuid, 'e7000000-0000-4000-8000-000000000020'::uuid, 4::smallint, 'D', 'Esperemos que, em nossas grandes cidades, os índices de violência atinjam níveis mais aceitáveis.'),
    ('e7100000-0000-4000-8000-000000002005'::uuid, 'e7000000-0000-4000-8000-000000000020'::uuid, 5::smallint, 'E', 'Não se pode abdicar da segurança individual, já que é a partir dela que se edifica a segurança coletiva.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000020'::uuid)
on conflict (id) do nothing;

-- Q22 - raciocinio-logico-matematica (Raciocínio Lógico-Quantitativo) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000022'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Raciocínio Lógico-Quantitativo',
  'FCC',
  2007,
  22,
  'Uma pessoa tem R$ 14,00 em sua carteira apenas em cédulas de 1, 2 e 5 reais, sendo pelo menos uma de cada valor. Se X é o total de cédulas que ela possui, quantos são os possíveis valores de X?',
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
    ('e7100000-0000-4000-8000-000000002201'::uuid, 'e7000000-0000-4000-8000-000000000022'::uuid, 1::smallint, 'A', '4'),
    ('e7100000-0000-4000-8000-000000002202'::uuid, 'e7000000-0000-4000-8000-000000000022'::uuid, 2::smallint, 'B', '5'),
    ('e7100000-0000-4000-8000-000000002203'::uuid, 'e7000000-0000-4000-8000-000000000022'::uuid, 3::smallint, 'C', '6'),
    ('e7100000-0000-4000-8000-000000002204'::uuid, 'e7000000-0000-4000-8000-000000000022'::uuid, 4::smallint, 'D', '7'),
    ('e7100000-0000-4000-8000-000000002205'::uuid, 'e7000000-0000-4000-8000-000000000022'::uuid, 5::smallint, 'E', '8')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000022'::uuid)
on conflict (id) do nothing;

-- Q23 - raciocinio-logico-matematica (Raciocínio Lógico-Quantitativo) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000023'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Raciocínio Lógico-Quantitativo',
  'FCC',
  2007,
  23,
  'A sentença seguinte é seguida de um número entre parênteses, o qual corresponde ao número de letras de uma palavra que se aplica à definição dada. “Entrada ilegal de mercadorias no país.” (11) A letra inicial de tal palavra é',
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
    ('e7100000-0000-4000-8000-000000002301'::uuid, 'e7000000-0000-4000-8000-000000000023'::uuid, 1::smallint, 'A', 'T'),
    ('e7100000-0000-4000-8000-000000002302'::uuid, 'e7000000-0000-4000-8000-000000000023'::uuid, 2::smallint, 'B', 'S'),
    ('e7100000-0000-4000-8000-000000002303'::uuid, 'e7000000-0000-4000-8000-000000000023'::uuid, 3::smallint, 'C', 'E'),
    ('e7100000-0000-4000-8000-000000002304'::uuid, 'e7000000-0000-4000-8000-000000000023'::uuid, 4::smallint, 'D', 'B'),
    ('e7100000-0000-4000-8000-000000002305'::uuid, 'e7000000-0000-4000-8000-000000000023'::uuid, 5::smallint, 'E', 'C')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000023'::uuid)
on conflict (id) do nothing;

-- Q25 - raciocinio-logico-matematica (Raciocínio Lógico-Quantitativo) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000025'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Raciocínio Lógico-Quantitativo',
  'FCC',
  2007,
  25,
  'Uma lesma encontra-se no fundo de um poço de 15 metros de profundidade. Suponha que durante o dia, ela suba exatamente 3 metros e à noite, quando está dormindo, ela escorrega exatamente 1 metro pela parede do poço. Nessas condições, quantos dias essa lesma levaria para ir do fundo ao topo desse poço?',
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
    ('e7100000-0000-4000-8000-000000002501'::uuid, 'e7000000-0000-4000-8000-000000000025'::uuid, 1::smallint, 'A', '10'),
    ('e7100000-0000-4000-8000-000000002502'::uuid, 'e7000000-0000-4000-8000-000000000025'::uuid, 2::smallint, 'B', '9'),
    ('e7100000-0000-4000-8000-000000002503'::uuid, 'e7000000-0000-4000-8000-000000000025'::uuid, 3::smallint, 'C', '8'),
    ('e7100000-0000-4000-8000-000000002504'::uuid, 'e7000000-0000-4000-8000-000000000025'::uuid, 4::smallint, 'D', '7'),
    ('e7100000-0000-4000-8000-000000002505'::uuid, 'e7000000-0000-4000-8000-000000000025'::uuid, 5::smallint, 'E', '6')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000025'::uuid)
on conflict (id) do nothing;

-- Q27 - raciocinio-logico-matematica (Raciocínio Lógico-Quantitativo) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000027'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Raciocínio Lógico-Quantitativo',
  'FCC',
  2007,
  27,
  'Observe que na sucessão seguinte os números foram colocados obedecendo a uma lei de formação. 4 4 8 1 2 5 1 0 X Y 7 2 8 1 4 8 4 11 8 2 Os números X e Y, obtidos segundo essa lei, são tais que X + Y é igual a',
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
    ('e7100000-0000-4000-8000-000000002701'::uuid, 'e7000000-0000-4000-8000-000000000027'::uuid, 1::smallint, 'A', '40'),
    ('e7100000-0000-4000-8000-000000002702'::uuid, 'e7000000-0000-4000-8000-000000000027'::uuid, 2::smallint, 'B', '42'),
    ('e7100000-0000-4000-8000-000000002703'::uuid, 'e7000000-0000-4000-8000-000000000027'::uuid, 3::smallint, 'C', '44'),
    ('e7100000-0000-4000-8000-000000002704'::uuid, 'e7000000-0000-4000-8000-000000000027'::uuid, 4::smallint, 'D', '46'),
    ('e7100000-0000-4000-8000-000000002705'::uuid, 'e7000000-0000-4000-8000-000000000027'::uuid, 5::smallint, 'E', '48')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000027'::uuid)
on conflict (id) do nothing;

-- Q28 - raciocinio-logico-matematica (Raciocínio Lógico-Quantitativo) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000028'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Raciocínio Lógico-Quantitativo',
  'FCC',
  2007,
  28,
  'Os dois pares de palavras abaixo foram formados segundo determinado critério. lacração − cal amostra − soma lavrar −? Segundo o mesmo critério, a palavra que deverá ocupar o lugar do ponto de interrogação é',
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
    ('e7100000-0000-4000-8000-000000002801'::uuid, 'e7000000-0000-4000-8000-000000000028'::uuid, 1::smallint, 'A', 'alar.'),
    ('e7100000-0000-4000-8000-000000002802'::uuid, 'e7000000-0000-4000-8000-000000000028'::uuid, 2::smallint, 'B', 'rala.'),
    ('e7100000-0000-4000-8000-000000002803'::uuid, 'e7000000-0000-4000-8000-000000000028'::uuid, 3::smallint, 'C', 'ralar.'),
    ('e7100000-0000-4000-8000-000000002804'::uuid, 'e7000000-0000-4000-8000-000000000028'::uuid, 4::smallint, 'D', 'larva.'),
    ('e7100000-0000-4000-8000-000000002805'::uuid, 'e7000000-0000-4000-8000-000000000028'::uuid, 5::smallint, 'E', 'arval.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000028'::uuid)
on conflict (id) do nothing;

-- Q29 - raciocinio-logico-matematica (Raciocínio Lógico-Quantitativo) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000029'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Raciocínio Lógico-Quantitativo',
  'FCC',
  2007,
  29,
  'Caetano, Gilberto e Eudes, soldados da Polícia Militar do Estado da Bahia, foram designados certo dia para o patrulhamento de trânsito em três bairros − A, B e C − de uma cidade. Indagados sobre seus locais de patrulhamento, forneceram as seguintes informações: − o soldado que vai patrulhar o bairro A disse que Caetano vai patrulhar B; − o soldado que vai patrulhar B disse chamar-se Gilberto; − o soldado que vai patrulhar C afirmou que Eudes vai patrulhar B. Como era sabido que apenas Caetano não mentiu, então os bairros que Caetano, Gilberto e Eudes fizeram patrulhamento em tal dia foram, respectivamente,',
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
    ('e7100000-0000-4000-8000-000000002901'::uuid, 'e7000000-0000-4000-8000-000000000029'::uuid, 1::smallint, 'A', 'A, B e C.'),
    ('e7100000-0000-4000-8000-000000002902'::uuid, 'e7000000-0000-4000-8000-000000000029'::uuid, 2::smallint, 'B', 'A, C e B.'),
    ('e7100000-0000-4000-8000-000000002903'::uuid, 'e7000000-0000-4000-8000-000000000029'::uuid, 3::smallint, 'C', 'B, C e A.'),
    ('e7100000-0000-4000-8000-000000002904'::uuid, 'e7000000-0000-4000-8000-000000000029'::uuid, 4::smallint, 'D', 'C, A e B.'),
    ('e7100000-0000-4000-8000-000000002905'::uuid, 'e7000000-0000-4000-8000-000000000029'::uuid, 5::smallint, 'E', 'C, B e A.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000029'::uuid)
on conflict (id) do nothing;

-- Q30 - raciocinio-logico-matematica (Raciocínio Lógico-Quantitativo) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000030'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Raciocínio Lógico-Quantitativo',
  'FCC',
  2007,
  30,
  'Durante a perícia feita em uma residência assaltada, foram encontrados os seguintes vestígios que, com certeza, haviam sido deixados pelos assaltantes: • uma lata vazia de refrigerante; • uma lata vazia de cerveja; • um fio de cabelo loiro; • um toco de cigarro. Após a realização da perícia, a Polícia concluiu que os assaltantes eram apenas dois e que eles se encontravam entre cinco suspeitos − Alceste, Boni, Calunga, Dorival e Eufrásio − cujas características são as seguintes: − Alceste: só bebe refrigerante, tem cabelos loiros e não fuma; − Boni: bebe cerveja e refrigerante, tem cabelos pretos e não fuma; − Calunga: não bebe refrigerante e nem cerveja, é ruivo e fuma cigarros; − Dorival: só bebe cerveja, tem cabelos loiros e não fuma; − Eufrásio: só bebe refrigerante, é totalmente careca e fuma cigarros. Com base nas informações dadas, é correto afirmar que os assaltantes eram',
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
    ('e7100000-0000-4000-8000-000000003001'::uuid, 'e7000000-0000-4000-8000-000000000030'::uuid, 1::smallint, 'A', 'Alceste e Boni.'),
    ('e7100000-0000-4000-8000-000000003002'::uuid, 'e7000000-0000-4000-8000-000000000030'::uuid, 2::smallint, 'B', 'Dorival e Eufrásio.'),
    ('e7100000-0000-4000-8000-000000003003'::uuid, 'e7000000-0000-4000-8000-000000000030'::uuid, 3::smallint, 'C', 'Boni e Calunga.'),
    ('e7100000-0000-4000-8000-000000003004'::uuid, 'e7000000-0000-4000-8000-000000000030'::uuid, 4::smallint, 'D', 'Calunga e Dorival.'),
    ('e7100000-0000-4000-8000-000000003005'::uuid, 'e7000000-0000-4000-8000-000000000030'::uuid, 5::smallint, 'E', 'Alceste e Eufrásio.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000030'::uuid)
on conflict (id) do nothing;

-- Q31 - historia (História do Brasil) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000031'::uuid,
  (select id from public.materias where slug = 'historia'),
  'História do Brasil',
  'FCC',
  2007,
  31,
  'As Constituições estabelecem princípios fundamentais para a organização política de um país. Algumas características das Constituições do Império e da Primeira República no Brasil estão identificadas, no quadro abaixo, em Constituição de 1824 Constituição de 1891',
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
    ('e7100000-0000-4000-8000-000000003101'::uuid, 'e7000000-0000-4000-8000-000000000031'::uuid, 1::smallint, 'A', 'Voto indireto e censitário Separação entre Estado e Igreja'),
    ('e7100000-0000-4000-8000-000000003102'::uuid, 'e7000000-0000-4000-8000-000000000031'::uuid, 2::smallint, 'B', 'Estado Liberal e Laico Estado Unitário e Republicano'),
    ('e7100000-0000-4000-8000-000000003103'::uuid, 'e7000000-0000-4000-8000-000000000031'::uuid, 3::smallint, 'C', 'Religião católica oficial Voto indireto e censitário'),
    ('e7100000-0000-4000-8000-000000003104'::uuid, 'e7000000-0000-4000-8000-000000000031'::uuid, 4::smallint, 'D', 'Harmonia e independência dos três poderes Estado Brasileiro dividido em Províncias'),
    ('e7100000-0000-4000-8000-000000003105'::uuid, 'e7000000-0000-4000-8000-000000000031'::uuid, 5::smallint, 'E', 'Preponderância do Poder Legislativo Mandato vitalício para os senadores')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000031'::uuid)
on conflict (id) do nothing;

-- Q32 - historia (História do Brasil) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000032'::uuid,
  (select id from public.materias where slug = 'historia'),
  'História do Brasil',
  'FCC',
  2007,
  32,
  'No Brasil, na década de 1890, eclodiu um movimento social no campo que se tornou conhecido por Revolta de Canudos. Considere as afirmações associadas a essa Revolta. I. Os latifundiários apoiaram a destruição de Canudos porque não se conformavam em perder a mão-deobra que poderia estar sendo explorada em suas propriedades. II. Os chefes políticos, denominados coronéis, atuaram na defesa de Antônio Conselheiro e de seus seguidores, pois estavam interessados na manutenção de seus fiéis eleitores. III. A Igreja era contrária à organização do povo de Canudos, uma vez que muitos fiéis abandonavam a instituição oficial religiosa para seguir o líder messiânico. IV. Os fazendeiros forneciam abrigo aos habitantes de Canudos durante a guerra, já que estavam interessados em proteger seus trabalhadores da ira das tropas militares. Está correto o que se afirma APENAS em',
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
    ('e7100000-0000-4000-8000-000000003201'::uuid, 'e7000000-0000-4000-8000-000000000032'::uuid, 1::smallint, 'A', 'I e II.'),
    ('e7100000-0000-4000-8000-000000003202'::uuid, 'e7000000-0000-4000-8000-000000000032'::uuid, 2::smallint, 'B', 'I e III.'),
    ('e7100000-0000-4000-8000-000000003203'::uuid, 'e7000000-0000-4000-8000-000000000032'::uuid, 3::smallint, 'C', 'II e III.'),
    ('e7100000-0000-4000-8000-000000003204'::uuid, 'e7000000-0000-4000-8000-000000000032'::uuid, 4::smallint, 'D', 'II e IV.'),
    ('e7100000-0000-4000-8000-000000003205'::uuid, 'e7000000-0000-4000-8000-000000000032'::uuid, 5::smallint, 'E', 'III e IV.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000032'::uuid)
on conflict (id) do nothing;

-- Q33 - historia (História do Brasil) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000033'::uuid,
  (select id from public.materias where slug = 'historia'),
  'História do Brasil',
  'FCC',
  2007,
  33,
  'Um tipo de Estado nasceu após 1930, distinguindo-se do Estado oligárquico. (Boris Fausto. História do Brasil) Esse novo Estado surgiu a partir da Revolução de 1930 com o objetivo, dentre outros, de',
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
    ('e7100000-0000-4000-8000-000000003301'::uuid, 'e7000000-0000-4000-8000-000000000033'::uuid, 1::smallint, 'A', 'estabelecer prioritariamente uma política de valorização, pelo Estado, da economia cafeeira.'),
    ('e7100000-0000-4000-8000-000000003302'::uuid, 'e7000000-0000-4000-8000-000000000033'::uuid, 2::smallint, 'B', 'garantir aos grandes fazendeiros de café do Estado de São Paulo o controle político do país.'),
    ('e7100000-0000-4000-8000-000000003303'::uuid, 'e7000000-0000-4000-8000-000000000033'::uuid, 3::smallint, 'C', 'ampliar e consolidar o modelo de desenvolvimento baseado no setor agro-exportador.'),
    ('e7100000-0000-4000-8000-000000003304'::uuid, 'e7000000-0000-4000-8000-000000000033'::uuid, 4::smallint, 'D', 'promover leis concedendo alguns direitos trabalhistas sobretudo aos trabalhadores urbanos.'),
    ('e7100000-0000-4000-8000-000000003305'::uuid, 'e7000000-0000-4000-8000-000000000033'::uuid, 5::smallint, 'E', 'implantar o modelo econômico baseado nos princípios da planificação econômica e da coletivização.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000033'::uuid)
on conflict (id) do nothing;

-- Q34 - historia (História do Brasil) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000034'::uuid,
  (select id from public.materias where slug = 'historia'),
  'História do Brasil',
  'FCC',
  2007,
  34,
  'A situação era contraditória: enquanto tropas brasileiras lutavam contra o totalitarismo na Europa, aqui o regime era ditatorial. O texto faz referência, respectivamente, ao regime',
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
    ('e7100000-0000-4000-8000-000000003401'::uuid, 'e7000000-0000-4000-8000-000000000034'::uuid, 1::smallint, 'A', 'liberal e à Ditadura Militar.'),
    ('e7100000-0000-4000-8000-000000003402'::uuid, 'e7000000-0000-4000-8000-000000000034'::uuid, 2::smallint, 'B', 'fascista e à Nova República.'),
    ('e7100000-0000-4000-8000-000000003403'::uuid, 'e7000000-0000-4000-8000-000000000034'::uuid, 3::smallint, 'C', 'nazi-fascista e ao Estado Novo.'),
    ('e7100000-0000-4000-8000-000000003404'::uuid, 'e7000000-0000-4000-8000-000000000034'::uuid, 4::smallint, 'D', 'socialista e ao Período Populista.'),
    ('e7100000-0000-4000-8000-000000003405'::uuid, 'e7000000-0000-4000-8000-000000000034'::uuid, 5::smallint, 'E', 'comunista e à República cafeeira.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000034'::uuid)
on conflict (id) do nothing;

-- Q35 - historia (História do Brasil) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000035'::uuid,
  (select id from public.materias where slug = 'historia'),
  'História do Brasil',
  'FCC',
  2007,
  35,
  'Um dos muitos aspectos trágicos do Ato Institucional n o 5 consistiu no fato de que reforça a tese de grupos de luta armada. O regime parecia incapaz de ceder a pressões sociais e de se reformar. (Boris Fausto. História do Brasil) O Ato Institucional a que o texto se refere concedia ao Presidente da República o poder de I. decretar estado de sítio, desde que fosse aprovado pelo Congresso Nacional. II. suspender o habeas corpus apenas contra crimes comprovados de corrupção. III. fechar o Congresso Nacional, Assembléias Estaduais e Câmaras Municipais. IV. suspender por dez anos os direitos políticos de qualquer cidadão brasileiro. Está correto o que se afirma APENAS em',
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
    ('e7100000-0000-4000-8000-000000003501'::uuid, 'e7000000-0000-4000-8000-000000000035'::uuid, 1::smallint, 'A', 'I e II.'),
    ('e7100000-0000-4000-8000-000000003502'::uuid, 'e7000000-0000-4000-8000-000000000035'::uuid, 2::smallint, 'B', 'I e III.'),
    ('e7100000-0000-4000-8000-000000003503'::uuid, 'e7000000-0000-4000-8000-000000000035'::uuid, 3::smallint, 'C', 'II e III.'),
    ('e7100000-0000-4000-8000-000000003504'::uuid, 'e7000000-0000-4000-8000-000000000035'::uuid, 4::smallint, 'D', 'II e IV.'),
    ('e7100000-0000-4000-8000-000000003505'::uuid, 'e7000000-0000-4000-8000-000000000035'::uuid, 5::smallint, 'E', 'III e IV.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000035'::uuid)
on conflict (id) do nothing;

-- Q37 - geografia (Geografia do Brasil) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000037'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Geografia do Brasil',
  'FCC',
  2007,
  37,
  'Considere as seguintes características da população: I. Ausência de movimentos migratórios internos. II. Taxas de natalidade e mortalidade em declínio. III. Regular distribuição pelo território. IV. Elevada taxa de urbanização. V. Predomínio de adultos e idosos. Caracterizam a atual população brasileira APENAS as características expressas em',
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
    ('e7100000-0000-4000-8000-000000003701'::uuid, 'e7000000-0000-4000-8000-000000000037'::uuid, 1::smallint, 'A', 'I, II e III.'),
    ('e7100000-0000-4000-8000-000000003702'::uuid, 'e7000000-0000-4000-8000-000000000037'::uuid, 2::smallint, 'B', 'I, II e IV.'),
    ('e7100000-0000-4000-8000-000000003703'::uuid, 'e7000000-0000-4000-8000-000000000037'::uuid, 3::smallint, 'C', 'I, III e V.'),
    ('e7100000-0000-4000-8000-000000003704'::uuid, 'e7000000-0000-4000-8000-000000000037'::uuid, 4::smallint, 'D', 'II, IV e V.'),
    ('e7100000-0000-4000-8000-000000003705'::uuid, 'e7000000-0000-4000-8000-000000000037'::uuid, 5::smallint, 'E', 'III, IV e V.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000037'::uuid)
on conflict (id) do nothing;

-- Q38 - geografia (Geografia do Brasil) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000038'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Geografia do Brasil',
  'FCC',
  2007,
  38,
  'Foi, sobretudo, a partir da década de 1990 que o Brasil ingressou no contexto da globalização promovendo inúmeras transformações econômicas. Dentre as transformações observadas na área industrial pode-se citar',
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
    ('e7100000-0000-4000-8000-000000003801'::uuid, 'e7000000-0000-4000-8000-000000000038'::uuid, 1::smallint, 'A', 'o rápido processo de privatizações, principalmente nos setores siderúrgico e petroquímico.'),
    ('e7100000-0000-4000-8000-000000003802'::uuid, 'e7000000-0000-4000-8000-000000000038'::uuid, 2::smallint, 'B', 'a crescente concentração dos setores produtivos nas áreas metropolitanas do Sudeste e Centro-Oeste.'),
    ('e7100000-0000-4000-8000-000000003803'::uuid, 'e7000000-0000-4000-8000-000000000038'::uuid, 3::smallint, 'C', 'a geração de milhares de novos empregos que absorveram grande parte da população desempregada.'),
    ('e7100000-0000-4000-8000-000000003804'::uuid, 'e7000000-0000-4000-8000-000000000038'::uuid, 4::smallint, 'D', 'o uso predominante de tecnologias produzidas nos centros de pesquisas das universidades brasileiras.'),
    ('e7100000-0000-4000-8000-000000003805'::uuid, 'e7000000-0000-4000-8000-000000000038'::uuid, 5::smallint, 'E', 'a redução do peso do capital internacional nos setores de produção de bens de consumo duráveis.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000038'::uuid)
on conflict (id) do nothing;

-- Q41 - atualidades (Atualidades) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000041'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Atualidades',
  'FCC',
  2007,
  41,
  'O Presidente da República do Brasil assinou a Lei no 11.340 de 07/08/06, conhecida como Lei Maria da Penha, que pune a violência doméstica contra a mulher. Esta lei estabelece',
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
    ('e7100000-0000-4000-8000-000000004101'::uuid, 'e7000000-0000-4000-8000-000000000041'::uuid, 1::smallint, 'A', 'o direito de a mulher, casada ou companheira, receber pensão e herdar bens, em caso de morte de seu cônjuge ou companheiro.'),
    ('e7100000-0000-4000-8000-000000004102'::uuid, 'e7000000-0000-4000-8000-000000000041'::uuid, 2::smallint, 'B', 'pena de 6 meses a 6 anos por lesão corporal praticada por qualquer pessoa, seja membro da família ou não.'),
    ('e7100000-0000-4000-8000-000000004103'::uuid, 'e7000000-0000-4000-8000-000000000041'::uuid, 3::smallint, 'C', 'que o agressor pode ser preso se cometer qualquer tipo de violência física, psicológica, moral ou sexual contra a mulher.'),
    ('e7100000-0000-4000-8000-000000004104'::uuid, 'e7000000-0000-4000-8000-000000000041'::uuid, 4::smallint, 'D', 'que o agressor pode solicitar a transformação da pena de prisão em multa, pensão ou cesta básica para a mulher.'),
    ('e7100000-0000-4000-8000-000000004105'::uuid, 'e7000000-0000-4000-8000-000000000041'::uuid, 5::smallint, 'E', 'acompanhamento psicológico para o agressor que for denunciado pela segunda vez pela vítima agredida.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000041'::uuid)
on conflict (id) do nothing;

-- Q42 - atualidades (Atualidades) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000042'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Atualidades',
  'FCC',
  2007,
  42,
  'Novamente o Oriente Médio ocupou as manchetes dos jornais e revistas neste segundo semestre de 2006 − O conflito que gerou centenas de mortos e grandes prejuízos e colocou frente a frente militantes do Hezbollah e soldados de Israel. Sobre esse conflito é correto afirmar:',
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
    ('e7100000-0000-4000-8000-000000004201'::uuid, 'e7000000-0000-4000-8000-000000000042'::uuid, 1::smallint, 'A', 'O governo do Líbano tem apoiado sistematicamente as guerrilhas de iraquianos contra as forças norteamericanas.'),
    ('e7100000-0000-4000-8000-000000004202'::uuid, 'e7000000-0000-4000-8000-000000000042'::uuid, 2::smallint, 'B', 'Ocorreu devido ao apoio econômico e militar do Líbano aos palestinos da Faixa de Gaza.'),
    ('e7100000-0000-4000-8000-000000004203'::uuid, 'e7000000-0000-4000-8000-000000000042'::uuid, 3::smallint, 'C', 'O Hezbollah combateu a ação do grupo Hammas e declarou-se inimigo do Ocidente, incluindo Israel.'),
    ('e7100000-0000-4000-8000-000000004204'::uuid, 'e7000000-0000-4000-8000-000000000042'::uuid, 4::smallint, 'D', 'O principal destaque foi a questão religiosa devido à hegemonia islâmica em toda a região.'),
    ('e7100000-0000-4000-8000-000000004205'::uuid, 'e7000000-0000-4000-8000-000000000042'::uuid, 5::smallint, 'E', 'Uma de suas causas foi o seqüestro de soldados israelenses pelo grupo radical islâmico Hezbollah.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000042'::uuid)
on conflict (id) do nothing;

-- Q43 - atualidades (Atualidades) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000043'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Atualidades',
  'FCC',
  2007,
  43,
  'Os deputados federais são eleitos para a Câmara Federal pelo povo que acaba indicando a composição das bancadas partidárias. Nas eleições de outubro de 2006, os eleitores definiram a nova composição. Os dois partidos com as maiores bancadas são',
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
    ('e7100000-0000-4000-8000-000000004301'::uuid, 'e7000000-0000-4000-8000-000000000043'::uuid, 1::smallint, 'A', 'PMDB e PT.'),
    ('e7100000-0000-4000-8000-000000004302'::uuid, 'e7000000-0000-4000-8000-000000000043'::uuid, 2::smallint, 'B', 'PT e PSDB.'),
    ('e7100000-0000-4000-8000-000000004303'::uuid, 'e7000000-0000-4000-8000-000000000043'::uuid, 3::smallint, 'C', 'PSDB e PFL.'),
    ('e7100000-0000-4000-8000-000000004304'::uuid, 'e7000000-0000-4000-8000-000000000043'::uuid, 4::smallint, 'D', 'PMDB e PFL.'),
    ('e7100000-0000-4000-8000-000000004305'::uuid, 'e7000000-0000-4000-8000-000000000043'::uuid, 5::smallint, 'E', 'PSDB e PMDB.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000043'::uuid)
on conflict (id) do nothing;

-- Q45 - atualidades (Atualidades) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000045'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Atualidades',
  'FCC',
  2007,
  45,
  'Em maio de 2006, uma decisão do governo boliviano provocou grande repercussão na sociedade brasileira, em razão do impacto que poderia causar no setor econômico. Essa decisão estava relacionada',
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
    ('e7100000-0000-4000-8000-000000004501'::uuid, 'e7000000-0000-4000-8000-000000000045'::uuid, 1::smallint, 'A', 'à privatização de todas as empresas petrolíferas multinacionais que produzissem petróleo na Bolívia.'),
    ('e7100000-0000-4000-8000-000000004502'::uuid, 'e7000000-0000-4000-8000-000000000045'::uuid, 2::smallint, 'B', 'à aprovação de uma lei nacionalizando e estatizando a exploração do gás e do petróleo boliviano.'),
    ('e7100000-0000-4000-8000-000000004503'::uuid, 'e7000000-0000-4000-8000-000000000045'::uuid, 3::smallint, 'C', 'à construção, em parceria com o Brasil, de um gasoduto para venda do gás petróleo boliviano.'),
    ('e7100000-0000-4000-8000-000000004504'::uuid, 'e7000000-0000-4000-8000-000000000045'::uuid, 4::smallint, 'D', 'à permissão para que as empresas multinacionais pudessem explorar o petróleo e o gás boliviano.'),
    ('e7100000-0000-4000-8000-000000004505'::uuid, 'e7000000-0000-4000-8000-000000000045'::uuid, 5::smallint, 'E', 'ao incentivo para que as empresas privadas bolivianas comprassem a empresa petrolífera brasileira.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000045'::uuid)
on conflict (id) do nothing;

-- Q46 - direito-constitucional (Direito Constitucional) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000046'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Direito Constitucional',
  'FCC',
  2007,
  46,
  'Conceder-se-á habeas corpus',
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
    ('e7100000-0000-4000-8000-000000004601'::uuid, 'e7000000-0000-4000-8000-000000000046'::uuid, 1::smallint, 'A', 'para assegurar o conhecimento de informações relativas à pessoa do impetrante, constantes de registros de entidades governamentais.'),
    ('e7100000-0000-4000-8000-000000004602'::uuid, 'e7000000-0000-4000-8000-000000000046'::uuid, 2::smallint, 'B', 'para proteger qualquer direito líquido, ainda que incerto, quando o responsável pelo abuso de poder for autoridade pública.'),
    ('e7100000-0000-4000-8000-000000004603'::uuid, 'e7000000-0000-4000-8000-000000000046'::uuid, 3::smallint, 'C', 'sempre que a falta de norma regulamentadora torne inviável o exercício dos direitos e liberdades constitucionais e das prerrogativas inerentes à nacionalidade.'),
    ('e7100000-0000-4000-8000-000000004604'::uuid, 'e7000000-0000-4000-8000-000000000046'::uuid, 4::smallint, 'D', 'sempre que alguém sofrer ou se achar ameaçado de sofrer violência ou coação em sua liberdade de locomoção, por ilegalidade ou abuso de poder.'),
    ('e7100000-0000-4000-8000-000000004605'::uuid, 'e7000000-0000-4000-8000-000000000046'::uuid, 5::smallint, 'E', 'para a retificação de dados, quando não se prefira fazê-lo por processo sigiloso, judicial ou administrativo.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000046'::uuid)
on conflict (id) do nothing;

-- Q47 - direito-constitucional (Direito Constitucional) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000047'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Direito Constitucional',
  'FCC',
  2007,
  47,
  'Mário é brasileiro nato; João é brasileiro naturalizado; e Joaquim é estrangeiro, filho de australianos. De acordo com a Constituição Federal brasileira, os cargos de Ministro de Estado da Defesa e de oficial das Forças Armadas, poderão ser ocupados por',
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
    ('e7100000-0000-4000-8000-000000004701'::uuid, 'e7000000-0000-4000-8000-000000000047'::uuid, 1::smallint, 'A', 'Mário.'),
    ('e7100000-0000-4000-8000-000000004702'::uuid, 'e7000000-0000-4000-8000-000000000047'::uuid, 2::smallint, 'B', 'Mário e João, respectivamente.'),
    ('e7100000-0000-4000-8000-000000004703'::uuid, 'e7000000-0000-4000-8000-000000000047'::uuid, 3::smallint, 'C', 'João e Mário, respectivamente.'),
    ('e7100000-0000-4000-8000-000000004704'::uuid, 'e7000000-0000-4000-8000-000000000047'::uuid, 4::smallint, 'D', 'Mário, João e Joaquim.'),
    ('e7100000-0000-4000-8000-000000004705'::uuid, 'e7000000-0000-4000-8000-000000000047'::uuid, 5::smallint, 'E', 'João.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000047'::uuid)
on conflict (id) do nothing;

-- Q48 - direito-constitucional (Direito Constitucional) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000048'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Direito Constitucional',
  'FCC',
  2007,
  48,
  'Considere as seguintes assertivas a respeito das Forças Armadas: I. As Forças Armadas, constituídas pela Marinha, pelo Exército e pela Aeronáutica, são instituições nacionais permanentes e regulares, organizadas com base na hierarquia e na disciplina. II. O militar das Forças Armadas, em atividade, que tomar posse em cargo ou emprego público civil permanente será transferido para a reserva, nos termos da lei. III. O militar das Forças Armadas, ativo ou em reserva, pode estar filiado a partidos políticos, ser sindicalizado e exercer o direito de greve. De acordo com a Constituição Federal está correto o que se afirma APENAS em',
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
    ('e7100000-0000-4000-8000-000000004801'::uuid, 'e7000000-0000-4000-8000-000000000048'::uuid, 1::smallint, 'A', 'II e III.'),
    ('e7100000-0000-4000-8000-000000004802'::uuid, 'e7000000-0000-4000-8000-000000000048'::uuid, 2::smallint, 'B', 'I e II.'),
    ('e7100000-0000-4000-8000-000000004803'::uuid, 'e7000000-0000-4000-8000-000000000048'::uuid, 3::smallint, 'C', 'I e III.'),
    ('e7100000-0000-4000-8000-000000004804'::uuid, 'e7000000-0000-4000-8000-000000000048'::uuid, 4::smallint, 'D', 'III.'),
    ('e7100000-0000-4000-8000-000000004805'::uuid, 'e7000000-0000-4000-8000-000000000048'::uuid, 5::smallint, 'E', 'I.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000048'::uuid)
on conflict (id) do nothing;

-- Q49 - direito-constitucional (Direito Constitucional) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000049'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Direito Constitucional',
  'FCC',
  2007,
  49,
  'De acordo com a Constituição Federal brasileira, em regra, às polícias militares cabem',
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
    ('e7100000-0000-4000-8000-000000004901'::uuid, 'e7000000-0000-4000-8000-000000000049'::uuid, 1::smallint, 'A', 'exercer as funções de polícia marítima e aeroportuária.'),
    ('e7100000-0000-4000-8000-000000004902'::uuid, 'e7000000-0000-4000-8000-000000000049'::uuid, 2::smallint, 'B', 'apurar infrações penais contra a ordem política e social.'),
    ('e7100000-0000-4000-8000-000000004903'::uuid, 'e7000000-0000-4000-8000-000000000049'::uuid, 3::smallint, 'C', 'a polícia ostensiva e a preservação da ordem pública.'),
    ('e7100000-0000-4000-8000-000000004904'::uuid, 'e7000000-0000-4000-8000-000000000049'::uuid, 4::smallint, 'D', 'exercer, com exclusividade, as funções de polícia judiciária da União.'),
    ('e7100000-0000-4000-8000-000000004905'::uuid, 'e7000000-0000-4000-8000-000000000049'::uuid, 5::smallint, 'E', 'o patrulhamento ostensivo das rodovias federais.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000049'::uuid)
on conflict (id) do nothing;

-- Q50 - direito-constitucional (Direito Constitucional) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000050'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Direito Constitucional',
  'FCC',
  2007,
  50,
  'O Poder Legislativo é exercido',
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
    ('e7100000-0000-4000-8000-000000005001'::uuid, 'e7000000-0000-4000-8000-000000000050'::uuid, 1::smallint, 'A', 'pelo Presidente da República, com o auxílio do Congresso Nacional e do Senado Federal.'),
    ('e7100000-0000-4000-8000-000000005002'::uuid, 'e7000000-0000-4000-8000-000000000050'::uuid, 2::smallint, 'B', 'pela Câmara dos Deputados, que se compõe do Congresso Nacional e do Senado Federal.'),
    ('e7100000-0000-4000-8000-000000005003'::uuid, 'e7000000-0000-4000-8000-000000000050'::uuid, 3::smallint, 'C', 'pelo Senado Federal, que se compõe do Congresso Nacional e da Câmara dos Deputados.'),
    ('e7100000-0000-4000-8000-000000005004'::uuid, 'e7000000-0000-4000-8000-000000000050'::uuid, 4::smallint, 'D', 'pelo Presidente da República, com o auxílio da Câmara dos Deputados e do Senado Federal.'),
    ('e7100000-0000-4000-8000-000000005005'::uuid, 'e7000000-0000-4000-8000-000000000050'::uuid, 5::smallint, 'E', 'pelo Congresso Nacional, que se compõe da Câmara dos Deputados e do Senado Federal.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000050'::uuid)
on conflict (id) do nothing;

-- Q51 - direito-constitucional (Direito Constitucional) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000051'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Direito Constitucional',
  'FCC',
  2007,
  51,
  'Compete privativamente à Câmara dos Deputados',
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
    ('e7100000-0000-4000-8000-000000005101'::uuid, 'e7000000-0000-4000-8000-000000000051'::uuid, 1::smallint, 'A', 'processar e julgar o Procurador-Geral da República nos crimes de responsabilidade.'),
    ('e7100000-0000-4000-8000-000000005102'::uuid, 'e7000000-0000-4000-8000-000000000051'::uuid, 2::smallint, 'B', 'processar e julgar os membros do Conselho Nacional de Justiça e do Conselho Nacional do Ministério Público.'),
    ('e7100000-0000-4000-8000-000000005103'::uuid, 'e7000000-0000-4000-8000-000000000051'::uuid, 3::smallint, 'C', 'autorizar operações externas de natureza financeira, de interesse da União, dos Estados, do Distrito Federal, dos Territórios e dos Municípios.'),
    ('e7100000-0000-4000-8000-000000005104'::uuid, 'e7000000-0000-4000-8000-000000000051'::uuid, 4::smallint, 'D', 'dispor sobre limites e condições para a concessão de garantia da União em operações de crédito ex-terno e interno.'),
    ('e7100000-0000-4000-8000-000000005105'::uuid, 'e7000000-0000-4000-8000-000000000051'::uuid, 5::smallint, 'E', 'autorizar, por dois terços de seus membros, a instauração de processo contra o Presidente e o Vice-Presidente da República e os Ministros de Estado.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000051'::uuid)
on conflict (id) do nothing;

-- Q52 - direitos-humanos (Direitos Humanos) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000052'::uuid,
  (select id from public.materias where slug = 'direitos-humanos'),
  'Direitos Humanos',
  'FCC',
  2007,
  52,
  'De acordo com a Convenção Americana sobre Direitos Humanos/1969 (Pacto de São José da Costa Rica), considere as seguintes assertivas a respeito da pena de morte: I. Em regra, a pena de morte poderá ser restabelecida nos Estados que a hajam abolido, quando houver mudança no sistema político, social ou econômico. II. Em nenhum caso pode a pena de morte ser aplicada a delitos políticos, nem a delitos comuns co-nexos com delitos políticos. III. Não se deve impor a pena de morte a pessoa que, no momento da perpetração do delito, for menor de dezoito anos, ou maior de setenta. Está correto o que se afirma APENAS em',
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
    ('e7100000-0000-4000-8000-000000005201'::uuid, 'e7000000-0000-4000-8000-000000000052'::uuid, 1::smallint, 'A', 'I e II.'),
    ('e7100000-0000-4000-8000-000000005202'::uuid, 'e7000000-0000-4000-8000-000000000052'::uuid, 2::smallint, 'B', 'I e III.'),
    ('e7100000-0000-4000-8000-000000005203'::uuid, 'e7000000-0000-4000-8000-000000000052'::uuid, 3::smallint, 'C', 'II e III.'),
    ('e7100000-0000-4000-8000-000000005204'::uuid, 'e7000000-0000-4000-8000-000000000052'::uuid, 4::smallint, 'D', 'I.'),
    ('e7100000-0000-4000-8000-000000005205'::uuid, 'e7000000-0000-4000-8000-000000000052'::uuid, 5::smallint, 'E', 'II.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000052'::uuid)
on conflict (id) do nothing;

-- Q53 - direitos-humanos (Direitos Humanos) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000053'::uuid,
  (select id from public.materias where slug = 'direitos-humanos'),
  'Direitos Humanos',
  'FCC',
  2007,
  53,
  'De acordo com a Declaração Universal dos Direitos Humanos/1948 é correto afirmar:',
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
    ('e7100000-0000-4000-8000-000000005301'::uuid, 'e7000000-0000-4000-8000-000000000053'::uuid, 1::smallint, 'A', 'Todo ser humano tem direito à propriedade, só ou em sociedade com outros, e ninguém será arbitrariamente privado de sua propriedade.'),
    ('e7100000-0000-4000-8000-000000005302'::uuid, 'e7000000-0000-4000-8000-000000000053'::uuid, 2::smallint, 'B', 'Todo ser humano tem direito à ampla liberdade de locomoção e residência dentro e fora das fronteiras de cada Estado.'),
    ('e7100000-0000-4000-8000-000000005303'::uuid, 'e7000000-0000-4000-8000-000000000053'::uuid, 3::smallint, 'C', 'Qualquer pessoa poderá ser arbitrariamente privada de sua nacionalidade, bem como poderá haver restrições quanto ao direito de mudar de nacionalidade.'),
    ('e7100000-0000-4000-8000-000000005304'::uuid, 'e7000000-0000-4000-8000-000000000053'::uuid, 4::smallint, 'D', 'Todo ser humano tem direito à liberdade de religião, podendo ser restrita, entretanto, através de regras predefinidas, a liberdade de manifestar essa religião pelo culto.'),
    ('e7100000-0000-4000-8000-000000005305'::uuid, 'e7000000-0000-4000-8000-000000000053'::uuid, 5::smallint, 'E', 'Todo ser humano tem direito à instrução gratuita nos graus elementares e fundamentais, sendo a instrução elementar facultativa.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000053'::uuid)
on conflict (id) do nothing;

-- Q54 - direitos-humanos (Direitos Humanos) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000054'::uuid,
  (select id from public.materias where slug = 'direitos-humanos'),
  'Direitos Humanos',
  'FCC',
  2007,
  54,
  'Prevê o Pacto Internacional dos Direitos Civis e Políticos/1966 que ninguém poderá ser preso ou encarcerado arbitrariamente. Com relação à prisão é correto afirmar:',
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
    ('e7100000-0000-4000-8000-000000005401'::uuid, 'e7000000-0000-4000-8000-000000000054'::uuid, 1::smallint, 'A', 'As pessoas processadas, em regra, não deverão ser separadas das pessoas condenadas, obedecendose, assim, ao princípio da igualdade.'),
    ('e7100000-0000-4000-8000-000000005402'::uuid, 'e7000000-0000-4000-8000-000000000054'::uuid, 2::smallint, 'B', 'Qualquer pessoa, ao ser presa, não deverá ser informada das razões da prisão, sendo apenas notificada das acusações formuladas contra ela.'),
    ('e7100000-0000-4000-8000-000000005403'::uuid, 'e7000000-0000-4000-8000-000000000054'::uuid, 3::smallint, 'C', 'A prisão preventiva de pessoas que aguardam julgamento deverá constituir a regra geral.'),
    ('e7100000-0000-4000-8000-000000005404'::uuid, 'e7000000-0000-4000-8000-000000000054'::uuid, 4::smallint, 'D', 'Ninguém poderá ser preso apenas por não poder cumprir uma obrigação contratual.'),
    ('e7100000-0000-4000-8000-000000005405'::uuid, 'e7000000-0000-4000-8000-000000000054'::uuid, 5::smallint, 'E', 'Não há direito à reparação para pessoa vítima de prisão ou encarceramento ilegal, uma vez que o Estado goza de ampla supremacia.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000054'::uuid)
on conflict (id) do nothing;

-- Q55 - direito-administrativo (Direito Administrativo) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000055'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Direito Administrativo',
  'FCC',
  2007,
  55,
  'Considere as seguintes assertivas a respeito da hierarquia policial militar: I. Posto é o grau hierárquico do Praça conferido pelo Comandante Geral da Polícia Militar. II. Graduação é o grau hierárquico do Oficial, conferido por ato do Governador do Estado e registrado em Carta Patente. III. Em igualdade de posto ou graduação, os policiais militares da ativa têm precedência sobre os da inatividade. IV. O Aspirante Oficial é hierarquicamente superior aos praças e o Aluno Oficial é hierarquicamente superior aos Subtenentes. De acordo com o Estatuto dos Policiais Militares do Estado da Bahia, está correto o que se afirma APENAS em',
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
    ('e7100000-0000-4000-8000-000000005501'::uuid, 'e7000000-0000-4000-8000-000000000055'::uuid, 1::smallint, 'A', 'I, II e IV.'),
    ('e7100000-0000-4000-8000-000000005502'::uuid, 'e7000000-0000-4000-8000-000000000055'::uuid, 2::smallint, 'B', 'I e II.'),
    ('e7100000-0000-4000-8000-000000005503'::uuid, 'e7000000-0000-4000-8000-000000000055'::uuid, 3::smallint, 'C', 'I e III.'),
    ('e7100000-0000-4000-8000-000000005504'::uuid, 'e7000000-0000-4000-8000-000000000055'::uuid, 4::smallint, 'D', 'II e IV.'),
    ('e7100000-0000-4000-8000-000000005505'::uuid, 'e7000000-0000-4000-8000-000000000055'::uuid, 5::smallint, 'E', 'III e IV.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000055'::uuid)
on conflict (id) do nothing;

-- Q56 - direito-administrativo (Direito Administrativo) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000056'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Direito Administrativo',
  'FCC',
  2007,
  56,
  'Com relação aos atributos dos atos administrativos é correto afirmar:',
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
    ('e7100000-0000-4000-8000-000000005601'::uuid, 'e7000000-0000-4000-8000-000000000056'::uuid, 1::smallint, 'A', 'A imperatividade está presente em todos os atos administrativos, qualquer que seja a sua categoria ou espécie.'),
    ('e7100000-0000-4000-8000-000000005602'::uuid, 'e7000000-0000-4000-8000-000000000056'::uuid, 2::smallint, 'B', 'A imperatividade decorre da só existência do ato administrativo, não dependendo de sua declaração de validade ou invalidade.'),
    ('e7100000-0000-4000-8000-000000005603'::uuid, 'e7000000-0000-4000-8000-000000000056'::uuid, 3::smallint, 'C', 'A auto-executoriedade consiste na dependência de ordem judicial para que certos atos administrativos sejam executados pela própria Administração.'),
    ('e7100000-0000-4000-8000-000000005604'::uuid, 'e7000000-0000-4000-8000-000000000056'::uuid, 4::smallint, 'D', 'A presunção de legitimidade, sempre dependerá de norma legal que a estabeleça.'),
    ('e7100000-0000-4000-8000-000000005605'::uuid, 'e7000000-0000-4000-8000-000000000056'::uuid, 5::smallint, 'E', 'A presunção de legitimidade não transfere o ônus da prova de invalidade do ato administrativo para quem a invoca, por expressa determinação legal.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000056'::uuid)
on conflict (id) do nothing;

-- Q57 - direito-administrativo (Direito Administrativo) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000057'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Direito Administrativo',
  'FCC',
  2007,
  57,
  'O Poder de que dispõe o Executivo para distribuir e escalonar as funções de seus órgãos, ordenando e revendo a atuação de seus agentes, estabelecendo a relação de subordinação entre os servidores do seu quadro de pessoal é denominado Poder',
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
    ('e7100000-0000-4000-8000-000000005701'::uuid, 'e7000000-0000-4000-8000-000000000057'::uuid, 1::smallint, 'A', 'de polícia.'),
    ('e7100000-0000-4000-8000-000000005702'::uuid, 'e7000000-0000-4000-8000-000000000057'::uuid, 2::smallint, 'B', 'disciplinar.'),
    ('e7100000-0000-4000-8000-000000005703'::uuid, 'e7000000-0000-4000-8000-000000000057'::uuid, 3::smallint, 'C', 'hierárquico.'),
    ('e7100000-0000-4000-8000-000000005704'::uuid, 'e7000000-0000-4000-8000-000000000057'::uuid, 4::smallint, 'D', 'regulamentar.'),
    ('e7100000-0000-4000-8000-000000005705'::uuid, 'e7000000-0000-4000-8000-000000000057'::uuid, 5::smallint, 'E', 'regrado.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000057'::uuid)
on conflict (id) do nothing;

-- Q58 - direito-penal (Direito Penal) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000058'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Direito Penal',
  'FCC',
  2007,
  58,
  'Aquele que solicita, para si ou para outrem, direta ou indiretamente, ainda que fora da função ou antes de assumi-la, mas em razão dela, vantagem indevida comete crime de',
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
    ('e7100000-0000-4000-8000-000000005801'::uuid, 'e7000000-0000-4000-8000-000000000058'::uuid, 1::smallint, 'A', 'corrupção passiva.'),
    ('e7100000-0000-4000-8000-000000005802'::uuid, 'e7000000-0000-4000-8000-000000000058'::uuid, 2::smallint, 'B', 'concussão.'),
    ('e7100000-0000-4000-8000-000000005803'::uuid, 'e7000000-0000-4000-8000-000000000058'::uuid, 3::smallint, 'C', 'corrupção ativa.'),
    ('e7100000-0000-4000-8000-000000005804'::uuid, 'e7000000-0000-4000-8000-000000000058'::uuid, 4::smallint, 'D', 'peculato.'),
    ('e7100000-0000-4000-8000-000000005805'::uuid, 'e7000000-0000-4000-8000-000000000058'::uuid, 5::smallint, 'E', 'prevaricação.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000058'::uuid)
on conflict (id) do nothing;

-- Q59 - direito-penal (Direito Penal) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000059'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Direito Penal',
  'FCC',
  2007,
  59,
  'É causa excludente da ilicitude, dentre outras,',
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
    ('e7100000-0000-4000-8000-000000005901'::uuid, 'e7000000-0000-4000-8000-000000000059'::uuid, 1::smallint, 'A', 'a legítima defesa putativa.'),
    ('e7100000-0000-4000-8000-000000005902'::uuid, 'e7000000-0000-4000-8000-000000000059'::uuid, 2::smallint, 'B', 'a coação irresistível.'),
    ('e7100000-0000-4000-8000-000000005903'::uuid, 'e7000000-0000-4000-8000-000000000059'::uuid, 3::smallint, 'C', 'a obediência hierárquica.'),
    ('e7100000-0000-4000-8000-000000005904'::uuid, 'e7000000-0000-4000-8000-000000000059'::uuid, 4::smallint, 'D', 'o estado de necessidade.'),
    ('e7100000-0000-4000-8000-000000005905'::uuid, 'e7000000-0000-4000-8000-000000000059'::uuid, 5::smallint, 'E', 'o erro inevitável sobre a ilicitude do fato.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000059'::uuid)
on conflict (id) do nothing;

-- Q60 - direito-penal (Direito Penal) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e7000000-0000-4000-8000-000000000060'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Direito Penal',
  'FCC',
  2007,
  60,
  'Aquele que obtém, para outrem, vantagem ilícita, em prejuízo alheio, induzindo ou mantendo alguém em erro, mediante artifício, ardil, ou outro meio fraudulento, comete crime de',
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
    ('e7100000-0000-4000-8000-000000006001'::uuid, 'e7000000-0000-4000-8000-000000000060'::uuid, 1::smallint, 'A', 'extorsão.'),
    ('e7100000-0000-4000-8000-000000006002'::uuid, 'e7000000-0000-4000-8000-000000000060'::uuid, 2::smallint, 'B', 'estelionato.'),
    ('e7100000-0000-4000-8000-000000006003'::uuid, 'e7000000-0000-4000-8000-000000000060'::uuid, 3::smallint, 'C', 'receptação.'),
    ('e7100000-0000-4000-8000-000000006004'::uuid, 'e7000000-0000-4000-8000-000000000060'::uuid, 4::smallint, 'D', 'apropriação indébita.'),
    ('e7100000-0000-4000-8000-000000006005'::uuid, 'e7000000-0000-4000-8000-000000000060'::uuid, 5::smallint, 'E', 'furto.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2007_novas n where n.id = 'e7000000-0000-4000-8000-000000000060'::uuid)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 4. Vinculo das questoes NOVAS com o concurso PM-BA
-- ----------------------------------------------------------------------------
insert into public.questao_concursos (questao_id, concurso_id)
select q.id, c.id
  from public.questoes q
  join public.concursos c on c.slug = 'pm-ba'
  join _import_pmba_2007_novas n on n.id = q.id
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
  select count(*) into v_novas from _import_pmba_2007_novas;
  select count(*) into v_inseridas
    from public.questoes q
    join _import_pmba_2007_novas n on n.id = q.id;
  if v_inseridas <> v_novas then
    raise exception 'Importacao abortada: % de % questoes novas nao foram inseridas.', v_novas - v_inseridas, v_novas;
  end if;
  select count(*) into v_fora
    from public.questoes q
    join _import_pmba_2007_novas n on n.id = q.id
   where q.status <> 'rascunho' or q.is_teste or not q.ativo;
  if v_fora > 0 then
    raise exception 'Importacao abortada: % questao(oes) nova(s) nao ficaram como rascunho ativo e nao-teste.', v_fora;
  end if;
  select count(*) into v_alt
    from public.alternativas a
    join _import_pmba_2007_novas n on n.id = a.questao_id;
  if v_alt <> v_novas * 5 then
    raise exception 'Importacao abortada: esperava % alternativas para as questoes novas, encontrei %.', v_novas * 5, v_alt;
  end if;
  select count(*) into v_vinculos
    from public.questao_concursos qc
    join _import_pmba_2007_novas n on n.id = qc.questao_id
    join public.concursos c on c.id = qc.concurso_id and c.slug = 'pm-ba';
  if v_vinculos <> v_novas then
    raise exception 'Importacao abortada: esperava % vinculos com PM-BA para as questoes novas, encontrei %.', v_novas, v_vinculos;
  end if;
end;
$$;

commit;

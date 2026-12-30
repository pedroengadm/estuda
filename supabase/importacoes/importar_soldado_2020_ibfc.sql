-- ============================================================================
-- Importa as questoes do Soldado PM-BA IBFC 2020 como rascunho (nao publica).
-- Executar depois das migracoes 001, 002 e 003 e, se aplicavel, depois das
-- importacoes de 2009/2023 (os IDs desta importacao sao proprios e nao colidem).
-- Fonte: supabase/importacoes/soldado_2020_ibfc.json
-- Conferido contra: provas-pm-ba/soldado/2020_ibfc/prova.pdf e provas-pm-ba/soldado/2020_ibfc/gabarito.pdf
-- Gerado por: scripts/gerar-importacoes-soldado-extras.mjs
--
-- Regras desta importacao:
--   * toda questao NOVA nasce com status = 'rascunho', is_teste = false,
--     ativo = true e observacao_importacao = NULL,
--     independentemente de status_inicial do JSON (metadado legado de revisao);
--   * IDs próprios de 2020: questões e9..., alternativas e91...;
--   * INSERT ... ON CONFLICT DO NOTHING: se o registro ja existir (inclusive
--     publicado ou editado pela administracao), NADA e sobrescrito;
--     alternativas e vinculos so sao inseridos para questoes que nao existiam;
--   * a trava final so verifica as questoes NOVAS desta execucao;
--   * o script nao inventa texto, nao desativa constraints e nao altera 001,
--     002, 003 ou os outros SQLs/JSONs de importacao.
--
-- Total importado: 68 questoes e 340 alternativas.
-- Questoes omitidas (12): Q1, Q10, Q13, Q15, Q20, Q23, Q29, Q31, Q38, Q59, Q61, Q79.
--
--   * Q1 NAO e inserida: questão anulada no gabarito oficial.
--   * Q10 NAO e inserida: depende de imagem/figura/tabela não preservada (charge); depende de formatação não preservada (destacadas).
--   * Q13 NAO e inserida: questão anulada no gabarito oficial; alternativas em frações e colunas não preservadas.
--   * Q15 NAO e inserida: questão anulada no gabarito oficial.
--   * Q20 NAO e inserida: depende de imagem/figura/tabela não preservada (tabela).
--   * Q23 NAO e inserida: depende de imagem/figura/tabela não preservada (imagem).
--   * Q29 NAO e inserida: depende de imagem/figura/tabela não preservada (figura).
--   * Q31 NAO e inserida: depende de imagem/figura/tabela não preservada (charge).
--   * Q38 NAO e inserida: questão anulada no gabarito oficial.
--   * Q59 NAO e inserida: questão anulada no gabarito oficial.
--   * Q61 NAO e inserida: depende de imagem/figura/tabela não preservada (imagens); depende de formatação não preservada (destacada).
--   * Q79 NAO e inserida: questão anulada no gabarito oficial.
-- ============================================================================
begin;

-- 1. Materias adicionais usadas por esta prova (idempotente por slug)
insert into public.materias (id, slug, nome, ordem) values
  ('ac000000-0000-4000-8000-000000000001'::uuid, 'igualdade-racial-e-de-genero', 'Igualdade Racial e de Gênero', 11),
  ('ac000000-0000-4000-8000-000000000002'::uuid, 'direito-penal-militar', 'Direito Penal Militar', 13)
on conflict (slug) do nothing;

-- 2. Registra quais questoes desta prova ainda NAO existiam antes desta execucao
create temporary table _import_pmba_2020_novas (
  id uuid primary key
) on commit drop;

insert into _import_pmba_2020_novas (id)
select q.id
  from (values
    ('e9000000-0000-4000-8000-000000000002'::uuid),
    ('e9000000-0000-4000-8000-000000000003'::uuid),
    ('e9000000-0000-4000-8000-000000000004'::uuid),
    ('e9000000-0000-4000-8000-000000000005'::uuid),
    ('e9000000-0000-4000-8000-000000000006'::uuid),
    ('e9000000-0000-4000-8000-000000000007'::uuid),
    ('e9000000-0000-4000-8000-000000000008'::uuid),
    ('e9000000-0000-4000-8000-000000000009'::uuid),
    ('e9000000-0000-4000-8000-000000000011'::uuid),
    ('e9000000-0000-4000-8000-000000000012'::uuid),
    ('e9000000-0000-4000-8000-000000000014'::uuid),
    ('e9000000-0000-4000-8000-000000000016'::uuid),
    ('e9000000-0000-4000-8000-000000000017'::uuid),
    ('e9000000-0000-4000-8000-000000000018'::uuid),
    ('e9000000-0000-4000-8000-000000000019'::uuid),
    ('e9000000-0000-4000-8000-000000000021'::uuid),
    ('e9000000-0000-4000-8000-000000000022'::uuid),
    ('e9000000-0000-4000-8000-000000000024'::uuid),
    ('e9000000-0000-4000-8000-000000000025'::uuid),
    ('e9000000-0000-4000-8000-000000000026'::uuid),
    ('e9000000-0000-4000-8000-000000000027'::uuid),
    ('e9000000-0000-4000-8000-000000000028'::uuid),
    ('e9000000-0000-4000-8000-000000000030'::uuid),
    ('e9000000-0000-4000-8000-000000000032'::uuid),
    ('e9000000-0000-4000-8000-000000000033'::uuid),
    ('e9000000-0000-4000-8000-000000000034'::uuid),
    ('e9000000-0000-4000-8000-000000000035'::uuid),
    ('e9000000-0000-4000-8000-000000000036'::uuid),
    ('e9000000-0000-4000-8000-000000000037'::uuid),
    ('e9000000-0000-4000-8000-000000000039'::uuid),
    ('e9000000-0000-4000-8000-000000000040'::uuid),
    ('e9000000-0000-4000-8000-000000000041'::uuid),
    ('e9000000-0000-4000-8000-000000000042'::uuid),
    ('e9000000-0000-4000-8000-000000000043'::uuid),
    ('e9000000-0000-4000-8000-000000000044'::uuid),
    ('e9000000-0000-4000-8000-000000000045'::uuid),
    ('e9000000-0000-4000-8000-000000000046'::uuid),
    ('e9000000-0000-4000-8000-000000000047'::uuid),
    ('e9000000-0000-4000-8000-000000000048'::uuid),
    ('e9000000-0000-4000-8000-000000000049'::uuid),
    ('e9000000-0000-4000-8000-000000000050'::uuid),
    ('e9000000-0000-4000-8000-000000000051'::uuid),
    ('e9000000-0000-4000-8000-000000000052'::uuid),
    ('e9000000-0000-4000-8000-000000000053'::uuid),
    ('e9000000-0000-4000-8000-000000000054'::uuid),
    ('e9000000-0000-4000-8000-000000000055'::uuid),
    ('e9000000-0000-4000-8000-000000000056'::uuid),
    ('e9000000-0000-4000-8000-000000000057'::uuid),
    ('e9000000-0000-4000-8000-000000000058'::uuid),
    ('e9000000-0000-4000-8000-000000000060'::uuid),
    ('e9000000-0000-4000-8000-000000000062'::uuid),
    ('e9000000-0000-4000-8000-000000000063'::uuid),
    ('e9000000-0000-4000-8000-000000000064'::uuid),
    ('e9000000-0000-4000-8000-000000000065'::uuid),
    ('e9000000-0000-4000-8000-000000000066'::uuid),
    ('e9000000-0000-4000-8000-000000000067'::uuid),
    ('e9000000-0000-4000-8000-000000000068'::uuid),
    ('e9000000-0000-4000-8000-000000000069'::uuid),
    ('e9000000-0000-4000-8000-000000000070'::uuid),
    ('e9000000-0000-4000-8000-000000000071'::uuid),
    ('e9000000-0000-4000-8000-000000000072'::uuid),
    ('e9000000-0000-4000-8000-000000000073'::uuid),
    ('e9000000-0000-4000-8000-000000000074'::uuid),
    ('e9000000-0000-4000-8000-000000000075'::uuid),
    ('e9000000-0000-4000-8000-000000000076'::uuid),
    ('e9000000-0000-4000-8000-000000000077'::uuid),
    ('e9000000-0000-4000-8000-000000000078'::uuid),
    ('e9000000-0000-4000-8000-000000000080'::uuid)
  ) as q(id)
 where not exists (select 1 from public.questoes x where x.id = q.id);

-- 3. Questoes e alternativas (somente questoes que ainda nao existiam)
-- Q2 - lingua-portuguesa (Língua Portuguesa) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000002'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'IBFC',
  2020,
  2,
  'A tipologia textual se relaciona com a estrutura e aspectos linguísticos de como um texto se apresenta; já os gêneros textuais são formações advindas de contextos culturais e históricos e possuem função social específica. Quanto ao gênero do texto “Segurança”, assinale a alternativa correta.',
  'Segurança

O ponto de venda mais forte do condomínio era a sua segurança. Havia as mais belas casas, os jardins, os playgrounds, as piscinas, mas havia, acima de tudo, segurança. Toda a área era cercada por um muro alto. Havia um portão principal com muitos guardas que controlavam tudo por um circuito fechado de TV. Só entravam no condomínio os proprietários e visitantes devidamente identificados e crachados. Mas os assaltos começaram assim mesmo. Os ladrões pulavam os muros. Os condôminos decidiram colocar torres com guardas ao longo do muro alto. Nos quatro lados. [...] Agora não só os visitantes eram obrigados a usar crachá. Os proprietários e seus familiares também. Não passava ninguém pelo portão sem se identificar para a guarda. Nem as babás. Nem os bebês. Mas os assaltos continuaram. Decidiram eletrificar os muros. Houve protestos, mas no fim todos concordaram. O mais importante era a segurança. Quem tocasse no fio de alta tensão em cima do muro morreria eletrocutado. Se não morresse, atrairia para o local um batalhão de guardas com ordens de atirar para matar. Mas os assaltos continuaram. Grades nas janelas de todas as casas. Era o jeito. Mesmo se os ladrões ultrapassassem os altos muros, [...] não conseguiriam entrar nas casas. Todas as janelas foram engradadas. Mas os assaltos continuaram. Foi feito um apelo para que as pessoas saíssem de casa o mínimo possível. Dois assaltantes tinham entrado no condomínio no banco de trás do carro de um proprietário, com um revólver apontado para a sua nuca. Assaltaram a casa, depois saíram no carro roubado, com crachás roubados. [...] Foi reforçada a guarda. Construíram uma terceira cerca. As famílias de mais posses, com mais coisas para serem roubadas, mudaram-se para uma chamada área de segurança máxima. E foi tomada uma medida extrema. Ninguém pode entrar no condomínio. Ninguém. Visitas, só num local predeterminado pela guarda, sob sua severa vigilância e por curtos períodos. E ninguém pode sair. Agora, a segurança é completa. Não tem havido mais assaltos. Ninguém precisa temer pelo seu patrimônio. Os ladrões que passam pela calçada só conseguem espiar através do grande portão de ferro e talvez avistar um ou outro condômino agarrado às grades da sua casa, olhando melancolicamente para a rua. [...]

Luis Fernando Veríssimo',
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
    ('e9100000-0000-4000-8000-000000000201'::uuid, 'e9000000-0000-4000-8000-000000000002'::uuid, 1::smallint, 'A', 'Narração.'),
    ('e9100000-0000-4000-8000-000000000202'::uuid, 'e9000000-0000-4000-8000-000000000002'::uuid, 2::smallint, 'B', 'Crônica.'),
    ('e9100000-0000-4000-8000-000000000203'::uuid, 'e9000000-0000-4000-8000-000000000002'::uuid, 3::smallint, 'C', 'Anedota.'),
    ('e9100000-0000-4000-8000-000000000204'::uuid, 'e9000000-0000-4000-8000-000000000002'::uuid, 4::smallint, 'D', 'Relato.'),
    ('e9100000-0000-4000-8000-000000000205'::uuid, 'e9000000-0000-4000-8000-000000000002'::uuid, 5::smallint, 'E', 'Fábula.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000002'::uuid)
on conflict (id) do nothing;

-- Q3 - lingua-portuguesa (Língua Portuguesa) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000003'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'IBFC',
  2020,
  3,
  'Analise as afirmativas abaixo e assinale a alternativa correta. I. O vocábulo “condomínio” recebe acento agudo porque é uma oxítona terminada em ditongo. II. Já o vocábulo “condômino” recebe acento circunflexo porque todas as proparoxítonas devem receber este acento. III. O vocábulo “possível” recebe acento agudo porque é uma paroxítona terminada em “l”.',
  'Segurança

O ponto de venda mais forte do condomínio era a sua segurança. Havia as mais belas casas, os jardins, os playgrounds, as piscinas, mas havia, acima de tudo, segurança. Toda a área era cercada por um muro alto. Havia um portão principal com muitos guardas que controlavam tudo por um circuito fechado de TV. Só entravam no condomínio os proprietários e visitantes devidamente identificados e crachados. Mas os assaltos começaram assim mesmo. Os ladrões pulavam os muros. Os condôminos decidiram colocar torres com guardas ao longo do muro alto. Nos quatro lados. [...] Agora não só os visitantes eram obrigados a usar crachá. Os proprietários e seus familiares também. Não passava ninguém pelo portão sem se identificar para a guarda. Nem as babás. Nem os bebês. Mas os assaltos continuaram. Decidiram eletrificar os muros. Houve protestos, mas no fim todos concordaram. O mais importante era a segurança. Quem tocasse no fio de alta tensão em cima do muro morreria eletrocutado. Se não morresse, atrairia para o local um batalhão de guardas com ordens de atirar para matar. Mas os assaltos continuaram. Grades nas janelas de todas as casas. Era o jeito. Mesmo se os ladrões ultrapassassem os altos muros, [...] não conseguiriam entrar nas casas. Todas as janelas foram engradadas. Mas os assaltos continuaram. Foi feito um apelo para que as pessoas saíssem de casa o mínimo possível. Dois assaltantes tinham entrado no condomínio no banco de trás do carro de um proprietário, com um revólver apontado para a sua nuca. Assaltaram a casa, depois saíram no carro roubado, com crachás roubados. [...] Foi reforçada a guarda. Construíram uma terceira cerca. As famílias de mais posses, com mais coisas para serem roubadas, mudaram-se para uma chamada área de segurança máxima. E foi tomada uma medida extrema. Ninguém pode entrar no condomínio. Ninguém. Visitas, só num local predeterminado pela guarda, sob sua severa vigilância e por curtos períodos. E ninguém pode sair. Agora, a segurança é completa. Não tem havido mais assaltos. Ninguém precisa temer pelo seu patrimônio. Os ladrões que passam pela calçada só conseguem espiar através do grande portão de ferro e talvez avistar um ou outro condômino agarrado às grades da sua casa, olhando melancolicamente para a rua. [...]

Luis Fernando Veríssimo',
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
    ('e9100000-0000-4000-8000-000000000301'::uuid, 'e9000000-0000-4000-8000-000000000003'::uuid, 1::smallint, 'A', 'Apenas a afirmativa III está correta.'),
    ('e9100000-0000-4000-8000-000000000302'::uuid, 'e9000000-0000-4000-8000-000000000003'::uuid, 2::smallint, 'B', 'Apenas as afirmativas I e III estão corretas.'),
    ('e9100000-0000-4000-8000-000000000303'::uuid, 'e9000000-0000-4000-8000-000000000003'::uuid, 3::smallint, 'C', 'Apenas a afirmativa I está correta.'),
    ('e9100000-0000-4000-8000-000000000304'::uuid, 'e9000000-0000-4000-8000-000000000003'::uuid, 4::smallint, 'D', 'Apenas as afirmativas II e III estão corretas.'),
    ('e9100000-0000-4000-8000-000000000305'::uuid, 'e9000000-0000-4000-8000-000000000003'::uuid, 5::smallint, 'E', 'Apenas a afirmativa II está correta.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000003'::uuid)
on conflict (id) do nothing;

-- Q4 - lingua-portuguesa (Língua Portuguesa) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000004'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'IBFC',
  2020,
  4,
  'A vírgula exerce inúmeras funções na comunicação escrita. Analise as justificativas para o seu uso, nas alternativas abaixo, e assinale a incorreta.',
  'Segurança

O ponto de venda mais forte do condomínio era a sua segurança. Havia as mais belas casas, os jardins, os playgrounds, as piscinas, mas havia, acima de tudo, segurança. Toda a área era cercada por um muro alto. Havia um portão principal com muitos guardas que controlavam tudo por um circuito fechado de TV. Só entravam no condomínio os proprietários e visitantes devidamente identificados e crachados. Mas os assaltos começaram assim mesmo. Os ladrões pulavam os muros. Os condôminos decidiram colocar torres com guardas ao longo do muro alto. Nos quatro lados. [...] Agora não só os visitantes eram obrigados a usar crachá. Os proprietários e seus familiares também. Não passava ninguém pelo portão sem se identificar para a guarda. Nem as babás. Nem os bebês. Mas os assaltos continuaram. Decidiram eletrificar os muros. Houve protestos, mas no fim todos concordaram. O mais importante era a segurança. Quem tocasse no fio de alta tensão em cima do muro morreria eletrocutado. Se não morresse, atrairia para o local um batalhão de guardas com ordens de atirar para matar. Mas os assaltos continuaram. Grades nas janelas de todas as casas. Era o jeito. Mesmo se os ladrões ultrapassassem os altos muros, [...] não conseguiriam entrar nas casas. Todas as janelas foram engradadas. Mas os assaltos continuaram. Foi feito um apelo para que as pessoas saíssem de casa o mínimo possível. Dois assaltantes tinham entrado no condomínio no banco de trás do carro de um proprietário, com um revólver apontado para a sua nuca. Assaltaram a casa, depois saíram no carro roubado, com crachás roubados. [...] Foi reforçada a guarda. Construíram uma terceira cerca. As famílias de mais posses, com mais coisas para serem roubadas, mudaram-se para uma chamada área de segurança máxima. E foi tomada uma medida extrema. Ninguém pode entrar no condomínio. Ninguém. Visitas, só num local predeterminado pela guarda, sob sua severa vigilância e por curtos períodos. E ninguém pode sair. Agora, a segurança é completa. Não tem havido mais assaltos. Ninguém precisa temer pelo seu patrimônio. Os ladrões que passam pela calçada só conseguem espiar através do grande portão de ferro e talvez avistar um ou outro condômino agarrado às grades da sua casa, olhando melancolicamente para a rua. [...]

Luis Fernando Veríssimo',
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
    ('e9100000-0000-4000-8000-000000000401'::uuid, 'e9000000-0000-4000-8000-000000000004'::uuid, 1::smallint, 'A', '“Havia as mais belas casas, os jardins, os playgrounds, as piscinas,” [...] É obrigatório o uso da vírgula para separar termos com funções semelhantes.'),
    ('e9100000-0000-4000-8000-000000000402'::uuid, 'e9000000-0000-4000-8000-000000000004'::uuid, 2::smallint, 'B', '“Agora, a segurança é completa”. É facultativo o uso da vírgula para separar adjuntos adverbiais, de pouca extensão, antepostos.'),
    ('e9100000-0000-4000-8000-000000000403'::uuid, 'e9000000-0000-4000-8000-000000000004'::uuid, 3::smallint, 'C', '“Houve protestos, mas no fim todos concordaram”. É obrigatório o uso da vírgula para separar orações coordenadas sindéticas adversativas.'),
    ('e9100000-0000-4000-8000-000000000404'::uuid, 'e9000000-0000-4000-8000-000000000004'::uuid, 4::smallint, 'D', '“Mesmo se os ladrões ultrapassassem os altos muros, não conseguiriam entrar nas casas”. É recomendável o uso da vírgula para separar orações subordinadas adverbiais condicionais quando vierem antes da principal.'),
    ('e9100000-0000-4000-8000-000000000405'::uuid, 'e9000000-0000-4000-8000-000000000004'::uuid, 5::smallint, 'E', '“Se não morresse, atrairia para o local um batalhão de guardas”. É obrigatório o uso da vírgula para separar verbos com tempos e modos diferentes.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000004'::uuid)
on conflict (id) do nothing;

-- Q5 - lingua-portuguesa (Língua Portuguesa) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000005'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'IBFC',
  2020,
  5,
  'Observe o enunciado extraído do texto: “Nem as babás. Nem os bebês”. Assinale a alternativa que apresenta a correta classificação da conjunção em destaque.',
  'Segurança

O ponto de venda mais forte do condomínio era a sua segurança. Havia as mais belas casas, os jardins, os playgrounds, as piscinas, mas havia, acima de tudo, segurança. Toda a área era cercada por um muro alto. Havia um portão principal com muitos guardas que controlavam tudo por um circuito fechado de TV. Só entravam no condomínio os proprietários e visitantes devidamente identificados e crachados. Mas os assaltos começaram assim mesmo. Os ladrões pulavam os muros. Os condôminos decidiram colocar torres com guardas ao longo do muro alto. Nos quatro lados. [...] Agora não só os visitantes eram obrigados a usar crachá. Os proprietários e seus familiares também. Não passava ninguém pelo portão sem se identificar para a guarda. Nem as babás. Nem os bebês. Mas os assaltos continuaram. Decidiram eletrificar os muros. Houve protestos, mas no fim todos concordaram. O mais importante era a segurança. Quem tocasse no fio de alta tensão em cima do muro morreria eletrocutado. Se não morresse, atrairia para o local um batalhão de guardas com ordens de atirar para matar. Mas os assaltos continuaram. Grades nas janelas de todas as casas. Era o jeito. Mesmo se os ladrões ultrapassassem os altos muros, [...] não conseguiriam entrar nas casas. Todas as janelas foram engradadas. Mas os assaltos continuaram. Foi feito um apelo para que as pessoas saíssem de casa o mínimo possível. Dois assaltantes tinham entrado no condomínio no banco de trás do carro de um proprietário, com um revólver apontado para a sua nuca. Assaltaram a casa, depois saíram no carro roubado, com crachás roubados. [...] Foi reforçada a guarda. Construíram uma terceira cerca. As famílias de mais posses, com mais coisas para serem roubadas, mudaram-se para uma chamada área de segurança máxima. E foi tomada uma medida extrema. Ninguém pode entrar no condomínio. Ninguém. Visitas, só num local predeterminado pela guarda, sob sua severa vigilância e por curtos períodos. E ninguém pode sair. Agora, a segurança é completa. Não tem havido mais assaltos. Ninguém precisa temer pelo seu patrimônio. Os ladrões que passam pela calçada só conseguem espiar através do grande portão de ferro e talvez avistar um ou outro condômino agarrado às grades da sua casa, olhando melancolicamente para a rua. [...]

Luis Fernando Veríssimo',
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
    ('e9100000-0000-4000-8000-000000000501'::uuid, 'e9000000-0000-4000-8000-000000000005'::uuid, 1::smallint, 'A', 'coordenativa negativa.'),
    ('e9100000-0000-4000-8000-000000000502'::uuid, 'e9000000-0000-4000-8000-000000000005'::uuid, 2::smallint, 'B', 'coordenativa explicativa.'),
    ('e9100000-0000-4000-8000-000000000503'::uuid, 'e9000000-0000-4000-8000-000000000005'::uuid, 3::smallint, 'C', 'coordenativa conclusiva.'),
    ('e9100000-0000-4000-8000-000000000504'::uuid, 'e9000000-0000-4000-8000-000000000005'::uuid, 4::smallint, 'D', 'coordenativa aditiva.'),
    ('e9100000-0000-4000-8000-000000000505'::uuid, 'e9000000-0000-4000-8000-000000000005'::uuid, 5::smallint, 'E', 'coordenativa causal.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000005'::uuid)
on conflict (id) do nothing;

-- Q6 - lingua-portuguesa (Língua Portuguesa) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000006'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'IBFC',
  2020,
  6,
  'O vocábulo “mas” aparece repetidas vezes no texto. Assinale a alternativa que apresenta corretamente sua relação estabelecida dentro do corpo textual.',
  'Segurança

O ponto de venda mais forte do condomínio era a sua segurança. Havia as mais belas casas, os jardins, os playgrounds, as piscinas, mas havia, acima de tudo, segurança. Toda a área era cercada por um muro alto. Havia um portão principal com muitos guardas que controlavam tudo por um circuito fechado de TV. Só entravam no condomínio os proprietários e visitantes devidamente identificados e crachados. Mas os assaltos começaram assim mesmo. Os ladrões pulavam os muros. Os condôminos decidiram colocar torres com guardas ao longo do muro alto. Nos quatro lados. [...] Agora não só os visitantes eram obrigados a usar crachá. Os proprietários e seus familiares também. Não passava ninguém pelo portão sem se identificar para a guarda. Nem as babás. Nem os bebês. Mas os assaltos continuaram. Decidiram eletrificar os muros. Houve protestos, mas no fim todos concordaram. O mais importante era a segurança. Quem tocasse no fio de alta tensão em cima do muro morreria eletrocutado. Se não morresse, atrairia para o local um batalhão de guardas com ordens de atirar para matar. Mas os assaltos continuaram. Grades nas janelas de todas as casas. Era o jeito. Mesmo se os ladrões ultrapassassem os altos muros, [...] não conseguiriam entrar nas casas. Todas as janelas foram engradadas. Mas os assaltos continuaram. Foi feito um apelo para que as pessoas saíssem de casa o mínimo possível. Dois assaltantes tinham entrado no condomínio no banco de trás do carro de um proprietário, com um revólver apontado para a sua nuca. Assaltaram a casa, depois saíram no carro roubado, com crachás roubados. [...] Foi reforçada a guarda. Construíram uma terceira cerca. As famílias de mais posses, com mais coisas para serem roubadas, mudaram-se para uma chamada área de segurança máxima. E foi tomada uma medida extrema. Ninguém pode entrar no condomínio. Ninguém. Visitas, só num local predeterminado pela guarda, sob sua severa vigilância e por curtos períodos. E ninguém pode sair. Agora, a segurança é completa. Não tem havido mais assaltos. Ninguém precisa temer pelo seu patrimônio. Os ladrões que passam pela calçada só conseguem espiar através do grande portão de ferro e talvez avistar um ou outro condômino agarrado às grades da sua casa, olhando melancolicamente para a rua. [...]

Luis Fernando Veríssimo',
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
    ('e9100000-0000-4000-8000-000000000601'::uuid, 'e9000000-0000-4000-8000-000000000006'::uuid, 1::smallint, 'A', 'consequência.'),
    ('e9100000-0000-4000-8000-000000000602'::uuid, 'e9000000-0000-4000-8000-000000000006'::uuid, 2::smallint, 'B', 'causa.'),
    ('e9100000-0000-4000-8000-000000000603'::uuid, 'e9000000-0000-4000-8000-000000000006'::uuid, 3::smallint, 'C', 'adversidade.'),
    ('e9100000-0000-4000-8000-000000000604'::uuid, 'e9000000-0000-4000-8000-000000000006'::uuid, 4::smallint, 'D', 'explicação.'),
    ('e9100000-0000-4000-8000-000000000605'::uuid, 'e9000000-0000-4000-8000-000000000006'::uuid, 5::smallint, 'E', 'adição.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000006'::uuid)
on conflict (id) do nothing;

-- Q7 - lingua-portuguesa (Língua Portuguesa) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000007'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'IBFC',
  2020,
  7,
  'Analise as afirmativas abaixo e dê valores Verdadeiro (V) ou Falso (F). ( ) O texto possui narrador onisciente em 1ª pessoa. ( ) “Toda a área era cercada por um muro alto.” O enunciado anterior está escrito na voz passiva. ( ) O título do texto sugere proteção e isto é refutado ao longo da obra. Assinale a alternativa que apresenta a sequência correta de cima para baixo.',
  'Segurança

O ponto de venda mais forte do condomínio era a sua segurança. Havia as mais belas casas, os jardins, os playgrounds, as piscinas, mas havia, acima de tudo, segurança. Toda a área era cercada por um muro alto. Havia um portão principal com muitos guardas que controlavam tudo por um circuito fechado de TV. Só entravam no condomínio os proprietários e visitantes devidamente identificados e crachados. Mas os assaltos começaram assim mesmo. Os ladrões pulavam os muros. Os condôminos decidiram colocar torres com guardas ao longo do muro alto. Nos quatro lados. [...] Agora não só os visitantes eram obrigados a usar crachá. Os proprietários e seus familiares também. Não passava ninguém pelo portão sem se identificar para a guarda. Nem as babás. Nem os bebês. Mas os assaltos continuaram. Decidiram eletrificar os muros. Houve protestos, mas no fim todos concordaram. O mais importante era a segurança. Quem tocasse no fio de alta tensão em cima do muro morreria eletrocutado. Se não morresse, atrairia para o local um batalhão de guardas com ordens de atirar para matar. Mas os assaltos continuaram. Grades nas janelas de todas as casas. Era o jeito. Mesmo se os ladrões ultrapassassem os altos muros, [...] não conseguiriam entrar nas casas. Todas as janelas foram engradadas. Mas os assaltos continuaram. Foi feito um apelo para que as pessoas saíssem de casa o mínimo possível. Dois assaltantes tinham entrado no condomínio no banco de trás do carro de um proprietário, com um revólver apontado para a sua nuca. Assaltaram a casa, depois saíram no carro roubado, com crachás roubados. [...] Foi reforçada a guarda. Construíram uma terceira cerca. As famílias de mais posses, com mais coisas para serem roubadas, mudaram-se para uma chamada área de segurança máxima. E foi tomada uma medida extrema. Ninguém pode entrar no condomínio. Ninguém. Visitas, só num local predeterminado pela guarda, sob sua severa vigilância e por curtos períodos. E ninguém pode sair. Agora, a segurança é completa. Não tem havido mais assaltos. Ninguém precisa temer pelo seu patrimônio. Os ladrões que passam pela calçada só conseguem espiar através do grande portão de ferro e talvez avistar um ou outro condômino agarrado às grades da sua casa, olhando melancolicamente para a rua. [...]

Luis Fernando Veríssimo',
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
    ('e9100000-0000-4000-8000-000000000701'::uuid, 'e9000000-0000-4000-8000-000000000007'::uuid, 1::smallint, 'A', 'F, F, V.'),
    ('e9100000-0000-4000-8000-000000000702'::uuid, 'e9000000-0000-4000-8000-000000000007'::uuid, 2::smallint, 'B', 'V, F, F.'),
    ('e9100000-0000-4000-8000-000000000703'::uuid, 'e9000000-0000-4000-8000-000000000007'::uuid, 3::smallint, 'C', 'F, V, F.'),
    ('e9100000-0000-4000-8000-000000000704'::uuid, 'e9000000-0000-4000-8000-000000000007'::uuid, 4::smallint, 'D', 'V, V, F.'),
    ('e9100000-0000-4000-8000-000000000705'::uuid, 'e9000000-0000-4000-8000-000000000007'::uuid, 5::smallint, 'E', 'F, V, V.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000007'::uuid)
on conflict (id) do nothing;

-- Q8 - lingua-portuguesa (Língua Portuguesa) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000008'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'IBFC',
  2020,
  8,
  'Quanto às normas para o uso do acento grave, assinale a alternativa correta.',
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
    ('e9100000-0000-4000-8000-000000000801'::uuid, 'e9000000-0000-4000-8000-000000000008'::uuid, 1::smallint, 'A', 'Os médicos atenderão nas salas de 1 à 5.'),
    ('e9100000-0000-4000-8000-000000000802'::uuid, 'e9000000-0000-4000-8000-000000000008'::uuid, 2::smallint, 'B', 'Desde às duas horas estou no ponto.'),
    ('e9100000-0000-4000-8000-000000000803'::uuid, 'e9000000-0000-4000-8000-000000000008'::uuid, 3::smallint, 'C', 'Eu assisti à cerimônia do casamento de minha sobrinha.'),
    ('e9100000-0000-4000-8000-000000000804'::uuid, 'e9000000-0000-4000-8000-000000000008'::uuid, 4::smallint, 'D', 'As encomendas já foram repassadas à todas as escolas.'),
    ('e9100000-0000-4000-8000-000000000805'::uuid, 'e9000000-0000-4000-8000-000000000008'::uuid, 5::smallint, 'E', 'A moça vai à pé todos os dias para o trabalho.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000008'::uuid)
on conflict (id) do nothing;

-- Q9 - lingua-portuguesa (Língua Portuguesa) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000009'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Língua Portuguesa',
  'IBFC',
  2020,
  9,
  'Assinale a alternativa que apresenta uma palavra grafada de forma incorreta.',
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
    ('e9100000-0000-4000-8000-000000000901'::uuid, 'e9000000-0000-4000-8000-000000000009'::uuid, 1::smallint, 'A', 'A mesa de pingue-pongue está desmontada.'),
    ('e9100000-0000-4000-8000-000000000902'::uuid, 'e9000000-0000-4000-8000-000000000009'::uuid, 2::smallint, 'B', 'Há de ser um super-homem para dar conta de tudo isto.'),
    ('e9100000-0000-4000-8000-000000000903'::uuid, 'e9000000-0000-4000-8000-000000000009'::uuid, 3::smallint, 'C', 'O exército nacional decidiu contra-atacar.'),
    ('e9100000-0000-4000-8000-000000000904'::uuid, 'e9000000-0000-4000-8000-000000000009'::uuid, 4::smallint, 'D', 'É preciso ser muito cara-de-pau para fingir tão bem.'),
    ('e9100000-0000-4000-8000-000000000905'::uuid, 'e9000000-0000-4000-8000-000000000009'::uuid, 5::smallint, 'E', 'Não havia mais lugares no micro-ônibus.')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000009'::uuid)
on conflict (id) do nothing;

-- Q11 - raciocinio-logico-matematica (Raciocínio Lógico) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000011'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Raciocínio Lógico',
  'IBFC',
  2020,
  11,
  'Observe a disjunção: “Marcelo não gosta de futebol ou Bruno não gosta de natação”, assinale a alternativa correta que apresenta a negação dessa disjunção.',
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
    ('e9100000-0000-4000-8000-000000001101'::uuid, 'e9000000-0000-4000-8000-000000000011'::uuid, 1::smallint, 'A', 'Marcelo gosta de futebol e Bruno não gosta de natação'),
    ('e9100000-0000-4000-8000-000000001102'::uuid, 'e9000000-0000-4000-8000-000000000011'::uuid, 2::smallint, 'B', 'Marcelo gosta de futebol se e somente se Bruno gosta de natação'),
    ('e9100000-0000-4000-8000-000000001103'::uuid, 'e9000000-0000-4000-8000-000000000011'::uuid, 3::smallint, 'C', 'Ou Marcelo gosta de futebol ou Bruno gosta de natação'),
    ('e9100000-0000-4000-8000-000000001104'::uuid, 'e9000000-0000-4000-8000-000000000011'::uuid, 4::smallint, 'D', 'Marcelo gosta de futebol e Bruno gosta de natação'),
    ('e9100000-0000-4000-8000-000000001105'::uuid, 'e9000000-0000-4000-8000-000000000011'::uuid, 5::smallint, 'E', 'Marcelo não gosta de futebol e Bruno não gosta de natação')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000011'::uuid)
on conflict (id) do nothing;

-- Q12 - raciocinio-logico-matematica (Raciocínio Lógico) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000012'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Raciocínio Lógico',
  'IBFC',
  2020,
  12,
  'Em uma prateleira de uma biblioteca, deseja-se dispor 4 livros de maneiras distintas. Sabendo que a prateleira possui 10 espaços em que os livros podem ser colocados, assinale a alternativa que apresenta corretamente a quantidade de maneiras que esses livros podem ser dispostos nessa prateleira.',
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
    ('e9100000-0000-4000-8000-000000001201'::uuid, 'e9000000-0000-4000-8000-000000000012'::uuid, 1::smallint, 'A', '3628800'),
    ('e9100000-0000-4000-8000-000000001202'::uuid, 'e9000000-0000-4000-8000-000000000012'::uuid, 2::smallint, 'B', '5040'),
    ('e9100000-0000-4000-8000-000000001203'::uuid, 'e9000000-0000-4000-8000-000000000012'::uuid, 3::smallint, 'C', '151200'),
    ('e9100000-0000-4000-8000-000000001204'::uuid, 'e9000000-0000-4000-8000-000000000012'::uuid, 4::smallint, 'D', '720'),
    ('e9100000-0000-4000-8000-000000001205'::uuid, 'e9000000-0000-4000-8000-000000000012'::uuid, 5::smallint, 'E', '24')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000012'::uuid)
on conflict (id) do nothing;

-- Q14 - raciocinio-logico-matematica (Raciocínio Lógico) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000014'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Raciocínio Lógico',
  'IBFC',
  2020,
  14,
  'Considere a proposição: “Todo pesquisador é estudioso.” Assinale a alternativa que não apresenta uma negação da proposição anterior.',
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
    ('e9100000-0000-4000-8000-000000001401'::uuid, 'e9000000-0000-4000-8000-000000000014'::uuid, 1::smallint, 'A', 'Existe algum pesquisador que não é estudioso'),
    ('e9100000-0000-4000-8000-000000001402'::uuid, 'e9000000-0000-4000-8000-000000000014'::uuid, 2::smallint, 'B', 'Algum pesquisador não é estudioso'),
    ('e9100000-0000-4000-8000-000000001403'::uuid, 'e9000000-0000-4000-8000-000000000014'::uuid, 3::smallint, 'C', 'Pelo menos um pesquisador não é estudioso'),
    ('e9100000-0000-4000-8000-000000001404'::uuid, 'e9000000-0000-4000-8000-000000000014'::uuid, 4::smallint, 'D', 'Existe pesquisador que não é estudioso'),
    ('e9100000-0000-4000-8000-000000001405'::uuid, 'e9000000-0000-4000-8000-000000000014'::uuid, 5::smallint, 'E', 'Nenhum pesquisador é estudioso')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000014'::uuid)
on conflict (id) do nothing;

-- Q16 - raciocinio-logico-matematica (Raciocínio Lógico) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000016'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Raciocínio Lógico',
  'IBFC',
  2020,
  16,
  'Observe as duas proposições P e Q apresentadas a seguir. P: Ana é engenheira. Q: Bianca é arquiteta. Considere que Ana é engenheira somente se Bianca é arquiteta e, assinale a alternativa correta.',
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
    ('e9100000-0000-4000-8000-000000001601'::uuid, 'e9000000-0000-4000-8000-000000000016'::uuid, 1::smallint, 'A', 'Ana ser engenheira não implica Bianca ser arquiteta'),
    ('e9100000-0000-4000-8000-000000001602'::uuid, 'e9000000-0000-4000-8000-000000000016'::uuid, 2::smallint, 'B', 'Ana ser engenheira é condição suficiente para Bianca ser arquiteta'),
    ('e9100000-0000-4000-8000-000000001603'::uuid, 'e9000000-0000-4000-8000-000000000016'::uuid, 3::smallint, 'C', 'Uma condição necessária para Bianca ser arquiteta é Ana ser engenheira'),
    ('e9100000-0000-4000-8000-000000001604'::uuid, 'e9000000-0000-4000-8000-000000000016'::uuid, 4::smallint, 'D', 'Ana é engenheira se e somente se Bianca não é arquiteta'),
    ('e9100000-0000-4000-8000-000000001605'::uuid, 'e9000000-0000-4000-8000-000000000016'::uuid, 5::smallint, 'E', 'Uma condição necessária para Bianca ser arquiteta é Ana não ser engenheira')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000016'::uuid)
on conflict (id) do nothing;

-- Q17 - raciocinio-logico-matematica (Raciocínio Lógico) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000017'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Raciocínio Lógico',
  'IBFC',
  2020,
  17,
  'Conjunções são proposições compostas em que há a presença do conectivo “e” e podem ser representadas pelo símbolo “^”. Sendo assim, assinale a alternativa correta.',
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
    ('e9100000-0000-4000-8000-000000001701'::uuid, 'e9000000-0000-4000-8000-000000000017'::uuid, 1::smallint, 'A', 'Se P é verdadeira e Q é verdadeira, então P^Q é falsa'),
    ('e9100000-0000-4000-8000-000000001702'::uuid, 'e9000000-0000-4000-8000-000000000017'::uuid, 2::smallint, 'B', 'Se P é verdadeira e Q é falsa, então P^Q é falsa'),
    ('e9100000-0000-4000-8000-000000001703'::uuid, 'e9000000-0000-4000-8000-000000000017'::uuid, 3::smallint, 'C', 'Se P é falsa e Q é falsa, então P^Q é verdadeira'),
    ('e9100000-0000-4000-8000-000000001704'::uuid, 'e9000000-0000-4000-8000-000000000017'::uuid, 4::smallint, 'D', 'Se P é falsa e Q é verdadeira, então P^Q é verdadeira'),
    ('e9100000-0000-4000-8000-000000001705'::uuid, 'e9000000-0000-4000-8000-000000000017'::uuid, 5::smallint, 'E', 'P^Q só será verdadeira se P e Q forem falsas')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000017'::uuid)
on conflict (id) do nothing;

-- Q18 - raciocinio-logico-matematica (Raciocínio Lógico) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000018'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Raciocínio Lógico',
  'IBFC',
  2020,
  18,
  'Considere que os símbolos →, ↔, ^ e v representam os operadores lógicos “se…então”, “se e somente se”, “e” e “ou”, respectivamente. Analise as sentenças abaixo e dê valores Verdadeiro (V) ou Falso (F). ( ) (7 – 2 ÷ 2 = 5) v (3 > 2) ( ) (3 + 2 = 4) ↔ (1 > 3) ( ) (3 x 5 + 6 = 21) → (18 ÷ 3 - 1 = 7) ( ) (4 x 4 + 3 = 19) ^ (9 - 2 = 7) Assinale a alternativa que apresenta a sequência correta de cima para baixo.',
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
    ('e9100000-0000-4000-8000-000000001801'::uuid, 'e9000000-0000-4000-8000-000000000018'::uuid, 1::smallint, 'A', 'V, V, F, V'),
    ('e9100000-0000-4000-8000-000000001802'::uuid, 'e9000000-0000-4000-8000-000000000018'::uuid, 2::smallint, 'B', 'F, V, F, V'),
    ('e9100000-0000-4000-8000-000000001803'::uuid, 'e9000000-0000-4000-8000-000000000018'::uuid, 3::smallint, 'C', 'V, V, V, F'),
    ('e9100000-0000-4000-8000-000000001804'::uuid, 'e9000000-0000-4000-8000-000000000018'::uuid, 4::smallint, 'D', 'V, F, F, V'),
    ('e9100000-0000-4000-8000-000000001805'::uuid, 'e9000000-0000-4000-8000-000000000018'::uuid, 5::smallint, 'E', 'V, V, F, F')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000018'::uuid)
on conflict (id) do nothing;

-- Q19 - historia (História do Brasil) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000019'::uuid,
  (select id from public.materias where slug = 'historia'),
  'História do Brasil',
  'IBFC',
  2020,
  19,
  'A chegada dos Europeus à América, no século XV, significou o início da destruição da maioria das organizações sociais, culturais e políticas existentes. Os chamados conquistadores confiscaram as terras indígenas, sua liberdade e, muito frequentemente, suas vidas. Mais da metade dos cerca de 80 milhões de ameríndios que então se distribuíam por todo o continente acabaram mortos em pouco menos de um século de colonização (VICENTINO; DORIGO, 1997). A respeito da chegada dos portugueses ao Brasil, assinale a alternativa incorreta.',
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
    ('e9100000-0000-4000-8000-000000001901'::uuid, 'e9000000-0000-4000-8000-000000000019'::uuid, 1::smallint, 'A', 'Além da submissão à exploração colonial, dos sucessivos confrontos armados e da expulsão de suas terras, os indígenas também foram destruídos pelas doenças trazidas pelos conquistadores'),
    ('e9100000-0000-4000-8000-000000001902'::uuid, 'e9000000-0000-4000-8000-000000000019'::uuid, 2::smallint, 'B', 'Os conquistadores europeus, portadores de uma tecnologia superior e dotados da ambição comercial, impuseram um verdadeiro morticínio às populações nativas'),
    ('e9100000-0000-4000-8000-000000001903'::uuid, 'e9000000-0000-4000-8000-000000000019'::uuid, 3::smallint, 'C', 'O processo de massacre aos indígenas teve início no período colonial, manteve-se pela fase imperial e continuou pelo período republicano, não sendo raro na atualidade'),
    ('e9100000-0000-4000-8000-000000001904'::uuid, 'e9000000-0000-4000-8000-000000000019'::uuid, 4::smallint, 'D', 'Os primeiros séculos de contato entre brancos e índios revestiram-se de alguma amabilidade, pois, os interesses dos colonizadores com o passar do tempo mudaram radicalmente em relação ao dos indígenas'),
    ('e9100000-0000-4000-8000-000000001905'::uuid, 'e9000000-0000-4000-8000-000000000019'::uuid, 5::smallint, 'E', 'No início, os índios do Brasil foram atraídos pelo escambo, isto é, troca de produtos nativos por outra mercadoria')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000019'::uuid)
on conflict (id) do nothing;

-- Q21 - historia (História do Brasil) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000021'::uuid,
  (select id from public.materias where slug = 'historia'),
  'História do Brasil',
  'IBFC',
  2020,
  21,
  'A maior parte dos engenhos aninhava-se na mata, não muito distante dos centros portuários, o que se explica pela maior fertilidade dos terrenos e pela abundância de lenha, necessárias às fornalhas famintas, alimentadas por um trabalho, que às vezes ocupava o dia e a noite, de oito a nove meses, normalmente de julho/agosto de um ano a abril/maio do ano seguinte (DEL PRIORI; VENANCIO, 2010). A respeito dos engenhos de açúcar, leia as afirmativas abaixo e dê valores Verdadeiro (V) ou Falso (F). ( ) As primeiras mudas de canas de açúcar foram trazidas da ilha da Madeira para o Brasil por Martim Afonso de Souza que instalou o primeiro engenho da colônia em São Vicente. ( ) A multiplicação dos engenhos pela costa brasileira foi bastante rápida, chegando a mais de 60 em 1570 e 200 no final do século XVI. ( ) Coube a região Nordeste, destacadamente o litoral de Pernambuco e Bahia, o papel de principal produtora de açúcar da colônia. ( ) O engenho, que em alguns casos chegava a ter perto de 5.000 moradores, era constituído por área extensas de florestas, fornecedoras de madeira; plantações de cana; a residência do proprietário conhecida como casa grande, a capela e a senzala. Assinale a alternativa que apresenta a sequência correta de cima para baixo.',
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
    ('e9100000-0000-4000-8000-000000002101'::uuid, 'e9000000-0000-4000-8000-000000000021'::uuid, 1::smallint, 'A', 'V, F, V, F'),
    ('e9100000-0000-4000-8000-000000002102'::uuid, 'e9000000-0000-4000-8000-000000000021'::uuid, 2::smallint, 'B', 'F, F, F, F'),
    ('e9100000-0000-4000-8000-000000002103'::uuid, 'e9000000-0000-4000-8000-000000000021'::uuid, 3::smallint, 'C', 'F, F, V, V'),
    ('e9100000-0000-4000-8000-000000002104'::uuid, 'e9000000-0000-4000-8000-000000000021'::uuid, 4::smallint, 'D', 'V, V, F, F'),
    ('e9100000-0000-4000-8000-000000002105'::uuid, 'e9000000-0000-4000-8000-000000000021'::uuid, 5::smallint, 'E', 'V, V, V, V')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000021'::uuid)
on conflict (id) do nothing;

-- Q22 - historia (História do Brasil) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000022'::uuid,
  (select id from public.materias where slug = 'historia'),
  'História do Brasil',
  'IBFC',
  2020,
  22,
  'A descoberta do ouro em Minas Gerais pelos bandeirantes paulistas, em finais do século XVII, atraiu para a região milhares de colonos de outras províncias, além de um grande número de europeus. Julgando-se com direito exclusivo de exploração das minas, os paulistas hostilizaram os forasteiros, que apelidaram de emboabas (em tupi, amô-abá significa “estrangeiro”) (GIANPAOLO, 1997). A respeito da Guerra dos Emboabas, assinale a alternativa correta.',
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
    ('e9100000-0000-4000-8000-000000002201'::uuid, 'e9000000-0000-4000-8000-000000000022'::uuid, 1::smallint, 'A', 'Os emboabas enfrentaram os paulistas em vários combates, entre eles, o mais marcante ocorreu no chamado Capão da traição, no qual 300 paulistas foram cercados pelos emboabas'),
    ('e9100000-0000-4000-8000-000000002202'::uuid, 'e9000000-0000-4000-8000-000000000022'::uuid, 2::smallint, 'B', 'O confronto teve como motivo principal a disputa pela exploração do café produzido em grande escala na região de Minas Gerais'),
    ('e9100000-0000-4000-8000-000000002203'::uuid, 'e9000000-0000-4000-8000-000000000022'::uuid, 3::smallint, 'C', 'Os paulistas desejavam ter exclusividade nas terras de Minas, pois diziam que tinham descoberto essa região e pretendiam explorá-la para a plantação de açúcar'),
    ('e9100000-0000-4000-8000-000000002204'::uuid, 'e9000000-0000-4000-8000-000000000022'::uuid, 4::smallint, 'D', 'Em 1750 o governo português interveio e, a fim de pacificar e melhor administrar a região, juntou a capitania de São Paulo e Minas Gerais com a capitania do Rio de Janeiro'),
    ('e9100000-0000-4000-8000-000000002205'::uuid, 'e9000000-0000-4000-8000-000000000022'::uuid, 5::smallint, 'E', 'Após vários conflitos os bandeirantes paulistas partiram em busca de novas explorações na região do Nordeste sob a liderança de Manuel Nunes Viana')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000022'::uuid)
on conflict (id) do nothing;

-- Q24 - historia (História do Brasil) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000024'::uuid,
  (select id from public.materias where slug = 'historia'),
  'História do Brasil',
  'IBFC',
  2020,
  24,
  'Ao contrário de Euclides que, antes de rumar para Canudos, permaneceu o mês de agosto praticamente inteiro em Salvador (aí chegou em 7 de agosto de 1897 e só partiu para o sertão no dia 31 do mesmo mês), Manuel Benício parece ter sido enviado diretamente para o campo da batalha. Pelo menos é o que se conclui com base na carta de 4 de julho, a primeira enviada de Canudos, e publicada a 3 de agosto no Jornal do Comércio. Nela, Benício informa que já se encontrava no sertão da Bahia desde 25 de junho, no combate em Cocorobó, entre as forças da 2º Coluna e os jagunços (AZEVEDO, 2002). A respeito da Guerra de Canudos, assinale a alternativa correta.',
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
    ('e9100000-0000-4000-8000-000000002401'::uuid, 'e9000000-0000-4000-8000-000000000024'::uuid, 1::smallint, 'A', 'Esse movimento refletia a extrema fartura em que viviam as populações do Sertão Nordestino'),
    ('e9100000-0000-4000-8000-000000002402'::uuid, 'e9000000-0000-4000-8000-000000000024'::uuid, 2::smallint, 'B', 'A tensão política foi agravada pela expulsão dos ruralistas que atuavam nas revoltas catarinenses e paranaenses'),
    ('e9100000-0000-4000-8000-000000002403'::uuid, 'e9000000-0000-4000-8000-000000000024'::uuid, 3::smallint, 'C', 'A região onde foi estabelecido o vilarejo de Canudos, no interior de Pernambuco, era marcada por latifúndios improdutivos, pelas secas cíclicas e pelo desemprego'),
    ('e9100000-0000-4000-8000-000000002404'::uuid, 'e9000000-0000-4000-8000-000000000024'::uuid, 4::smallint, 'D', 'Os revoltosos incendiaram Canudos e mataram grande parte do exército, fazendo-os de prisioneiros'),
    ('e9100000-0000-4000-8000-000000002405'::uuid, 'e9000000-0000-4000-8000-000000000024'::uuid, 5::smallint, 'E', 'Foi um movimento de resistência da população sertaneja contra a estrutura agrário-latifundiária e as medidas repressivas oficiais')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000024'::uuid)
on conflict (id) do nothing;

-- Q25 - historia (História do Brasil) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000025'::uuid,
  (select id from public.materias where slug = 'historia'),
  'História do Brasil',
  'IBFC',
  2020,
  25,
  'Assim, na manhã quente de 8 de novembro de 1799, segundo o frei, as tropas de linha ocuparam desde cedo a Praça da Liberdade, amplo quadrilátero localizado no centro de Salvador. O povo curioso não parava de chegar [...]. Logo após, os condenados a degredo caminhavam de mãos atadas às costas, precedidos do porteiro do Conselho, com as insígnias do seu cargo, seguido dos quatro réus condenados à pena capital pelo crime de lesa-majestade de primeira cabeça (VALIM, 2009). A respeito da Conjuração Baiana, assinale a alternativa incorreta.',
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
    ('e9100000-0000-4000-8000-000000002501'::uuid, 'e9000000-0000-4000-8000-000000000025'::uuid, 1::smallint, 'A', 'Condenados por conspirarem contra a Coroa de Portugal, dois alfaiates e dois soldados foram considerados os réus do movimento qualificado pelas autoridades do Tribunal da Relação da Bahia, em 1799, de “Sedição dos Mulatos”'),
    ('e9100000-0000-4000-8000-000000002502'::uuid, 'e9000000-0000-4000-8000-000000000025'::uuid, 2::smallint, 'B', 'Parte dos historiadores que versaram sobre a Conjuração Baiana de 1798, perceberam certo grau de coerência entre a tentativa de participação política dos setores populares e a ideia de república'),
    ('e9100000-0000-4000-8000-000000002503'::uuid, 'e9000000-0000-4000-8000-000000000025'::uuid, 3::smallint, 'C', 'Conjuração Baiana foi uma revolta social de caráter burguês, que ocorreu na Bahia em 1798. Recebeu uma importante influência dos ideais do Renascimento Cultural e Revolução Industrial'),
    ('e9100000-0000-4000-8000-000000002504'::uuid, 'e9000000-0000-4000-8000-000000000025'::uuid, 4::smallint, 'D', 'A Conjuração Baiana de 1798 deixa de ser um evento de identificação regional, para tornar-se o representante das mais profundas aspirações de amplos setores da sociedade brasileira'),
    ('e9100000-0000-4000-8000-000000002505'::uuid, 'e9000000-0000-4000-8000-000000000025'::uuid, 5::smallint, 'E', 'Esse movimento defendia a emancipação política do Brasil, ou seja, o fim do pacto colonial com Portugal e a instauração e implantação da República')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000025'::uuid)
on conflict (id) do nothing;

-- Q26 - historia (História do Brasil) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000026'::uuid,
  (select id from public.materias where slug = 'historia'),
  'História do Brasil',
  'IBFC',
  2020,
  26,
  'A República Velha também foi nomeada “República das Oligarquias”, porque era comandada pela aristocracia dos fazendeiros. A respeito deste período da história brasileira, assinale a alternativa incorreta.',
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
    ('e9100000-0000-4000-8000-000000002601'::uuid, 'e9000000-0000-4000-8000-000000000026'::uuid, 1::smallint, 'A', 'Não havia, da parte das elites, qualquer pretensão de impedir ou retroceder as mudanças ao regime vigente. Era de comum acordo qualquer projeto político substantivamente republicano, isto é, que se alicerçasse numa concepção igualitária, legalista e cívica da Nação'),
    ('e9100000-0000-4000-8000-000000002602'::uuid, 'e9000000-0000-4000-8000-000000000026'::uuid, 2::smallint, 'B', 'O conceito de República era, pois, bastante débil. Ele quase não tinha conteúdo próprio, sendo compreendido essencialmente por oposição à monarquia unitária'),
    ('e9100000-0000-4000-8000-000000002603'::uuid, 'e9000000-0000-4000-8000-000000000026'::uuid, 3::smallint, 'C', 'O exercício do poder político da Primeira República foi marcado pelo autoritarismo que sucessivamente lhe imprimiram as forças que a instauraram'),
    ('e9100000-0000-4000-8000-000000002604'::uuid, 'e9000000-0000-4000-8000-000000000026'::uuid, 4::smallint, 'D', 'O discurso reformista liberal da década de 1870 acabou servindo de fachada, na verdade, para uma reação aristocrática que, esvaziando o poder da Coroa e excluindo as camadas pobres do direito de voto, pretendia instalar um parlamentarismo aristocrático onde apenas as elites estivessem no controle do Estado'),
    ('e9100000-0000-4000-8000-000000002605'::uuid, 'e9000000-0000-4000-8000-000000000026'::uuid, 5::smallint, 'E', 'Na busca de outras fórmulas que eliminassem a autonomia do poder monárquico e, com ela, a possibilidade de uma reforma social pelo alto, a aristocracia rural aderiu sucessivamente ao federalismo e ao republicanismo, especialmente depois da Lei Áurea')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000026'::uuid)
on conflict (id) do nothing;

-- Q27 - geografia (Geografia do Brasil) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000027'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Geografia do Brasil',
  'IBFC',
  2020,
  27,
  '“Bioma é um conjunto de vida vegetal e animal, constituído pelo agrupamento de tipos de vegetação que são próximos e que podem ser identificados em nível regional, com condições de geologia e clima semelhantes e que, historicamente, sofreram os mesmos processos de formação da paisagem, resultando em uma diversidade de flora e fauna própria” (IBGE, 2019). No que concerne aos biomas que estão presentes no estado da Bahia, assinale a alternativa correta.',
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
    ('e9100000-0000-4000-8000-000000002701'::uuid, 'e9000000-0000-4000-8000-000000000027'::uuid, 1::smallint, 'A', 'Amazônia, Cerrado e Mata Atlântica'),
    ('e9100000-0000-4000-8000-000000002702'::uuid, 'e9000000-0000-4000-8000-000000000027'::uuid, 2::smallint, 'B', 'Amazônia, Caatinga e Pampa'),
    ('e9100000-0000-4000-8000-000000002703'::uuid, 'e9000000-0000-4000-8000-000000000027'::uuid, 3::smallint, 'C', 'Amazônia, Mata Atlântica e Pampa'),
    ('e9100000-0000-4000-8000-000000002704'::uuid, 'e9000000-0000-4000-8000-000000000027'::uuid, 4::smallint, 'D', 'Cerrado, Caatinga e Mata Atlântica'),
    ('e9100000-0000-4000-8000-000000002705'::uuid, 'e9000000-0000-4000-8000-000000000027'::uuid, 5::smallint, 'E', 'Cerrado, Caatinga e Pampa')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000027'::uuid)
on conflict (id) do nothing;

-- Q28 - geografia (Geografia do Brasil) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000028'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Geografia do Brasil',
  'IBFC',
  2020,
  28,
  'No que se refere aos aspectos físicos do estado da Bahia, analise as afirmativas abaixo e dê valores Verdadeiro (V) ou Falso (F). ( ) O estado possui relevos com altitudes que podem variar de 0 a 630 metros, sendo que as maiores elevações estão localizadas no Recôncavo Baiano. ( ) A Serra do Espinhaço, a Serra da Canastra, a Chapada Diamantina e a Chapada dos Veadeiros são exemplos de acidentes geográficos localizados no estado. ( ) Grande parte do território do estado é banhado por cursos d’água pertencentes à bacia hidrográfica do rio São Francisco. ( ) A capital do estado, Salvador, está localizada na bacia hidrográfica do rio Jequitinhonha, e Feira de Santana, na bacia do rio Paraná. Assinale a alternativa que apresenta a sequência correta de cima para baixo.',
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
    ('e9100000-0000-4000-8000-000000002801'::uuid, 'e9000000-0000-4000-8000-000000000028'::uuid, 1::smallint, 'A', 'F, F, F, V'),
    ('e9100000-0000-4000-8000-000000002802'::uuid, 'e9000000-0000-4000-8000-000000000028'::uuid, 2::smallint, 'B', 'F, V, V, F'),
    ('e9100000-0000-4000-8000-000000002803'::uuid, 'e9000000-0000-4000-8000-000000000028'::uuid, 3::smallint, 'C', 'F, F, V, F'),
    ('e9100000-0000-4000-8000-000000002804'::uuid, 'e9000000-0000-4000-8000-000000000028'::uuid, 4::smallint, 'D', 'V, V, F, F'),
    ('e9100000-0000-4000-8000-000000002805'::uuid, 'e9000000-0000-4000-8000-000000000028'::uuid, 5::smallint, 'E', 'V, F, F, V')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000028'::uuid)
on conflict (id) do nothing;

-- Q30 - geografia (Geografia do Brasil) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000030'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Geografia do Brasil',
  'IBFC',
  2020,
  30,
  '“O homem chega, já desfaz a natureza Tira gente, põe represa, diz que tudo vai mudar. O São Francisco lá pra cima da Bahia Diz que dia menos dia vai subir bem devagar. Vai ter barragem no salto do Sobradinho E o povo vai-se embora com medo de se afogar. O sertão vai virar mar, dá no coração O medo que algum dia o mar também vire sertão” Guttemberg Guarabyra A canção Sobradinho, cantada pelo trio Sá, Rodrix e Guarabyra, protesta contra a construção da Usina Hidrelétrica de Sobradinho, que foi instalada na década de 70 no rio São Francisco, no estado da Bahia. Sobre os impactos negativos causados pela construção de grandes barragens, que afetam a sociedade e o meio ambiente, assinale a alternativa incorreta.',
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
    ('e9100000-0000-4000-8000-000000003001'::uuid, 'e9000000-0000-4000-8000-000000000030'::uuid, 1::smallint, 'A', 'Desapropriação de propriedades particulares e realocação da população ribeirinha'),
    ('e9100000-0000-4000-8000-000000003002'::uuid, 'e9000000-0000-4000-8000-000000000030'::uuid, 2::smallint, 'B', 'Desintegração dos costumes e tradições históricas da população atingida'),
    ('e9100000-0000-4000-8000-000000003003'::uuid, 'e9000000-0000-4000-8000-000000000030'::uuid, 3::smallint, 'C', 'Perda de terras agricultáveis devido à elevação do nível da água do rio'),
    ('e9100000-0000-4000-8000-000000003004'::uuid, 'e9000000-0000-4000-8000-000000000030'::uuid, 4::smallint, 'D', 'Alteração da dinâmica natural do rio e derrubada de florestas'),
    ('e9100000-0000-4000-8000-000000003005'::uuid, 'e9000000-0000-4000-8000-000000000030'::uuid, 5::smallint, 'E', 'Rebaixamento do lençol freático e poluição radioativa do rio')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000030'::uuid)
on conflict (id) do nothing;

-- Q32 - geografia (Geografia do Brasil) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000032'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Geografia do Brasil',
  'IBFC',
  2020,
  32,
  '“São três vozes de uma gente Que assim solta a garganta Quando triste ou se contente Bate o seu tambor e canta. Olodum, te amo! Ilê, te amo! O seu som e a sua cor Didá, te amo! Neguinho, te amo! Amor, amor.” Daniela Mercury / Marcelo Quintanilha A canção acima homenageia entidades carnavalescas que são patrimônio da cultura baiana. Assinale a alternativa correta que indica, respectivamente, um termo que é utilizado para nomear essas entidades e qual sua representatividade.',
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
    ('e9100000-0000-4000-8000-000000003201'::uuid, 'e9000000-0000-4000-8000-000000000032'::uuid, 1::smallint, 'A', 'Bloco Afro, símbolo da resistência e da valorização negra'),
    ('e9100000-0000-4000-8000-000000003202'::uuid, 'e9000000-0000-4000-8000-000000000032'::uuid, 2::smallint, 'B', 'Trio Elétrico, palco móvel utilizado pelos artistas'),
    ('e9100000-0000-4000-8000-000000003203'::uuid, 'e9000000-0000-4000-8000-000000000032'::uuid, 3::smallint, 'C', 'Escola de Samba, agremiação popular voltada ao samba'),
    ('e9100000-0000-4000-8000-000000003204'::uuid, 'e9000000-0000-4000-8000-000000000032'::uuid, 4::smallint, 'D', 'Samba de Roda, propagador da cultura do Recôncavo da Bahia'),
    ('e9100000-0000-4000-8000-000000003205'::uuid, 'e9000000-0000-4000-8000-000000000032'::uuid, 5::smallint, 'E', 'Filhos de Gandhy, que difundiu o frevo na Bahia')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000032'::uuid)
on conflict (id) do nothing;

-- Q33 - geografia (Geografia do Brasil) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000033'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Geografia do Brasil',
  'IBFC',
  2020,
  33,
  '“Entre 2012 e 2018, a Bahia foi o único estado em que população que se declara preta cresceu (+35,5%) ao mesmo tempo em que os números de pardos (-3,9%) e brancos diminuíram (-6,9%). No país como um todo e na maior parte dos estados, as pessoas que se declaravam pretas e as pardas cresceram numericamente, enquanto o total das que se declaravam brancas diminuiu” (G1, 2019). Assinale a alternativa correta que apresenta a cor ou raça predominantemente autodeclarada pela população do estado da Bahia, de acordo o Censo Demográfico realizado em 2010 pelo Instituto Brasileiro de Geografia e Estatística (IBGE).',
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
    ('e9100000-0000-4000-8000-000000003301'::uuid, 'e9000000-0000-4000-8000-000000000033'::uuid, 1::smallint, 'A', 'Amarela'),
    ('e9100000-0000-4000-8000-000000003302'::uuid, 'e9000000-0000-4000-8000-000000000033'::uuid, 2::smallint, 'B', 'Parda'),
    ('e9100000-0000-4000-8000-000000003303'::uuid, 'e9000000-0000-4000-8000-000000000033'::uuid, 3::smallint, 'C', 'Preta'),
    ('e9100000-0000-4000-8000-000000003304'::uuid, 'e9000000-0000-4000-8000-000000000033'::uuid, 4::smallint, 'D', 'Branca'),
    ('e9100000-0000-4000-8000-000000003305'::uuid, 'e9000000-0000-4000-8000-000000000033'::uuid, 5::smallint, 'E', 'Indígena')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000033'::uuid)
on conflict (id) do nothing;

-- Q34 - geografia (Geografia do Brasil) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000034'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Geografia do Brasil',
  'IBFC',
  2020,
  34,
  'Em relação aos aspectos econômicos e sociais do estado da Bahia, assinale a alternativa correta.',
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
    ('e9100000-0000-4000-8000-000000003401'::uuid, 'e9000000-0000-4000-8000-000000000034'::uuid, 1::smallint, 'A', 'O Produto Interno Bruto (PIB) per capita da Bahia está entre os três maiores do Brasil'),
    ('e9100000-0000-4000-8000-000000003402'::uuid, 'e9000000-0000-4000-8000-000000000034'::uuid, 2::smallint, 'B', 'O Produto Interno Bruto (PIB) per capita da Bahia é o menor entre os estados do Brasil'),
    ('e9100000-0000-4000-8000-000000003403'::uuid, 'e9000000-0000-4000-8000-000000000034'::uuid, 3::smallint, 'C', 'O Índice de Desenvolvimento Humano (IDH) da Bahia está entre os três maiores do Brasil'),
    ('e9100000-0000-4000-8000-000000003404'::uuid, 'e9000000-0000-4000-8000-000000000034'::uuid, 4::smallint, 'D', 'O Índice de Desenvolvimento Humano (IDH) da Bahia é o menor entre os estados do Brasil'),
    ('e9100000-0000-4000-8000-000000003405'::uuid, 'e9000000-0000-4000-8000-000000000034'::uuid, 5::smallint, 'E', 'A expectativa de vida do baiano está crescendo, porém ainda está abaixo da média do brasileiro')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000034'::uuid)
on conflict (id) do nothing;

-- Q35 - atualidades (Atualidades) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000035'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Atualidades',
  'IBFC',
  2020,
  35,
  '“A globalização implica que a produção de empresas transnacionais é para o mercado mundial, como podemos ver no caso da indústria automotiva, da aviação, do comércio na internet e da indústria de entretenimento de Hollywood. A produção econômica nacional de açúcar, soja, carne é destinada à exportação”, disse Luiz Alberto Padilla, ex-embaixador da Guatemala (Jornal da USP, 2019). Assinale a alternativa que indica uma característica incorreta do processo de globalização.',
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
    ('e9100000-0000-4000-8000-000000003501'::uuid, 'e9000000-0000-4000-8000-000000000035'::uuid, 1::smallint, 'A', 'Integração social e econômica'),
    ('e9100000-0000-4000-8000-000000003502'::uuid, 'e9000000-0000-4000-8000-000000000035'::uuid, 2::smallint, 'B', 'Surgimento de blocos econômicos'),
    ('e9100000-0000-4000-8000-000000003503'::uuid, 'e9000000-0000-4000-8000-000000000035'::uuid, 3::smallint, 'C', 'Ampliação dos recursos tecnológicos'),
    ('e9100000-0000-4000-8000-000000003504'::uuid, 'e9000000-0000-4000-8000-000000000035'::uuid, 4::smallint, 'D', 'A instantaneidade e velocidade das informações'),
    ('e9100000-0000-4000-8000-000000003505'::uuid, 'e9000000-0000-4000-8000-000000000035'::uuid, 5::smallint, 'E', 'Redução da concorrência e da competitividade de mercado')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000035'::uuid)
on conflict (id) do nothing;

-- Q36 - atualidades (Atualidades) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000036'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Atualidades',
  'IBFC',
  2020,
  36,
  '“Num plebiscito em 23 de junho de 2016, os britânicos foram perguntados se o Reino Unido deveria permanecer ou deixar a União Europeia (UE). A maioria (52% contra 48%) - decidiu que o país deveria deixar o bloco. O plebiscito foi apenas o começo de um processo. Desde então, negociações foram feitas entre o Reino Unido e os outros países da UE. Março de 2019 chegou, mas a separação não aconteceu” (BBC News, 2019). Assinale a alternativa correta que apresenta o termo comumente utilizado quando se fala sobre a decisão do Reino Unido de deixar UE.',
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
    ('e9100000-0000-4000-8000-000000003601'::uuid, 'e9000000-0000-4000-8000-000000000036'::uuid, 1::smallint, 'A', 'Ukexit'),
    ('e9100000-0000-4000-8000-000000003602'::uuid, 'e9000000-0000-4000-8000-000000000036'::uuid, 2::smallint, 'B', 'Outofue'),
    ('e9100000-0000-4000-8000-000000003603'::uuid, 'e9000000-0000-4000-8000-000000000036'::uuid, 3::smallint, 'C', 'Brexit'),
    ('e9100000-0000-4000-8000-000000003604'::uuid, 'e9000000-0000-4000-8000-000000000036'::uuid, 4::smallint, 'D', 'Brexid'),
    ('e9100000-0000-4000-8000-000000003605'::uuid, 'e9000000-0000-4000-8000-000000000036'::uuid, 5::smallint, 'E', 'British-leave')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000036'::uuid)
on conflict (id) do nothing;

-- Q37 - atualidades (Atualidades) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000037'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Atualidades',
  'IBFC',
  2020,
  37,
  '“O planeta precisa que as emissões de gases do efeito estufa sejam reduzidas com vigor nos próximos anos, e infelizmente nosso cenário de emissões para 2020 é de aumento”, afirmou Tasso Azevedo, coordenadortécnico do Observatório do Clima [...]. (Metrópoles, 2019). Assinale a alternativa que apresenta, de forma incorreta, uma atitude que pode auxiliar na redução de gases do efeito estufa.',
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
    ('e9100000-0000-4000-8000-000000003701'::uuid, 'e9000000-0000-4000-8000-000000000037'::uuid, 1::smallint, 'A', 'Produzir menos lixo'),
    ('e9100000-0000-4000-8000-000000003702'::uuid, 'e9000000-0000-4000-8000-000000000037'::uuid, 2::smallint, 'B', 'Utilizar o transporte público'),
    ('e9100000-0000-4000-8000-000000003703'::uuid, 'e9000000-0000-4000-8000-000000000037'::uuid, 3::smallint, 'C', 'Reduzir a queima de combustíveis fósseis'),
    ('e9100000-0000-4000-8000-000000003704'::uuid, 'e9000000-0000-4000-8000-000000000037'::uuid, 4::smallint, 'D', 'Reduzir o consumo de carne bovina'),
    ('e9100000-0000-4000-8000-000000003705'::uuid, 'e9000000-0000-4000-8000-000000000037'::uuid, 5::smallint, 'E', 'Evitar produtos fabricados de maneira sustentável')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000037'::uuid)
on conflict (id) do nothing;

-- Q39 - atualidades (Atualidades) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000039'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Atualidades',
  'IBFC',
  2020,
  39,
  '“Essas imagens, capturadas pelo Sentinel-1A, mostram que há pequenas quantidades de óleo espalhadas pelo oceano, motivo porque o Brasil precisa estabelecer um monitoramento mais consistente do oceano. Mas a quantidade de petróleo identificada na imagem, próximo à costa da Bahia, é de uma enorme extensão” (ECYCLE, 2019). Instituições de pesquisa utilizaram tecnologia de sensoriamento remoto para explicar a origem e evolução de manchas de óleo que poluíram o litoral Nordeste do Brasil, no segundo semestre de 2019. Assinale a alternativa que indica de maneira correta o tipo de imagem citada no texto acima.',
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
    ('e9100000-0000-4000-8000-000000003901'::uuid, 'e9000000-0000-4000-8000-000000000039'::uuid, 1::smallint, 'A', 'Imagem de GPS'),
    ('e9100000-0000-4000-8000-000000003902'::uuid, 'e9000000-0000-4000-8000-000000000039'::uuid, 2::smallint, 'B', 'Imagem de teodolito'),
    ('e9100000-0000-4000-8000-000000003903'::uuid, 'e9000000-0000-4000-8000-000000000039'::uuid, 3::smallint, 'C', 'Imagem de satélite'),
    ('e9100000-0000-4000-8000-000000003904'::uuid, 'e9000000-0000-4000-8000-000000000039'::uuid, 4::smallint, 'D', 'Imagem de termômetro'),
    ('e9100000-0000-4000-8000-000000003905'::uuid, 'e9000000-0000-4000-8000-000000000039'::uuid, 5::smallint, 'E', 'Imagem de pluviômetro')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000039'::uuid)
on conflict (id) do nothing;

-- Q40 - atualidades (Atualidades) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000040'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Atualidades',
  'IBFC',
  2020,
  40,
  '“O Irã anunciou, nesta segunda (4/11/2019), mais uma medida que desrespeita o Acordo Nuclear Internacional [...]. O vice-presidente anunciou que o país começou a operar 30 novas centrífugas para enriquecimento de urânio, que é matéria-prima para energia nuclear [...]. A preocupação mundial é que o enriquecimento de urânio chegue a um nível que permita produção de _____ ” (G1, 2019). Assinale a alternativa que preencha corretamente a lacuna.',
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
    ('e9100000-0000-4000-8000-000000004001'::uuid, 'e9000000-0000-4000-8000-000000000040'::uuid, 1::smallint, 'A', 'tanques de guerra'),
    ('e9100000-0000-4000-8000-000000004002'::uuid, 'e9000000-0000-4000-8000-000000000040'::uuid, 2::smallint, 'B', 'bombas atômicas'),
    ('e9100000-0000-4000-8000-000000004003'::uuid, 'e9000000-0000-4000-8000-000000000040'::uuid, 3::smallint, 'C', 'bombas de gás lacrimogênio'),
    ('e9100000-0000-4000-8000-000000004004'::uuid, 'e9000000-0000-4000-8000-000000000040'::uuid, 4::smallint, 'D', 'armas biológicas'),
    ('e9100000-0000-4000-8000-000000004005'::uuid, 'e9000000-0000-4000-8000-000000000040'::uuid, 5::smallint, 'E', 'armas de fogo')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000040'::uuid)
on conflict (id) do nothing;

-- Q41 - atualidades (Atualidades) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000041'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Atualidades',
  'IBFC',
  2020,
  41,
  '“O Supremo Tribunal Federal (STF) determinou na quinta-feira, 13 de junho de 2019, que a discriminação por orientação sexual e identidade de gênero passe a ser considerada um crime, [...] por 8 votos a 3, os ministros determinaram que a conduta passe a ser punida pela _____” (BBC, 2019). Assinale a alternativa que preencha corretamente a lacuna.',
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
    ('e9100000-0000-4000-8000-000000004101'::uuid, 'e9000000-0000-4000-8000-000000000041'::uuid, 1::smallint, 'A', 'Lei dos Crimes Hediondos'),
    ('e9100000-0000-4000-8000-000000004102'::uuid, 'e9000000-0000-4000-8000-000000000041'::uuid, 2::smallint, 'B', 'Lei Maria da Penha'),
    ('e9100000-0000-4000-8000-000000004103'::uuid, 'e9000000-0000-4000-8000-000000000041'::uuid, 3::smallint, 'C', 'Lei de Execução Penal'),
    ('e9100000-0000-4000-8000-000000004104'::uuid, 'e9000000-0000-4000-8000-000000000041'::uuid, 4::smallint, 'D', 'Lei de Racismo (define os crimes resultantes de preconceito de raça ou de cor)'),
    ('e9100000-0000-4000-8000-000000004105'::uuid, 'e9000000-0000-4000-8000-000000000041'::uuid, 5::smallint, 'E', 'Lei Menino Bernardo')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000041'::uuid)
on conflict (id) do nothing;

-- Q42 - atualidades (Atualidades) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000042'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Atualidades',
  'IBFC',
  2020,
  42,
  'Os relatos de _____ contra brasileiros em Portugal – maior comunidade estrangeira no país – tiveram aumento expressivo: 150% em 12 meses. A _____ contra brasileiros é a terceira principal causa de discriminação em Portugal. Imigrantes em situação irregular costumam ser as vítimas mais vulneráveis, especialmente no ambiente de trabalho (Folha de São Paulo, 2019). Assinale a alternativa com a palavra que preencha corretamente as duas lacunas.',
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
    ('e9100000-0000-4000-8000-000000004201'::uuid, 'e9000000-0000-4000-8000-000000000042'::uuid, 1::smallint, 'A', 'xenofobia'),
    ('e9100000-0000-4000-8000-000000004202'::uuid, 'e9000000-0000-4000-8000-000000000042'::uuid, 2::smallint, 'B', 'acrofobia'),
    ('e9100000-0000-4000-8000-000000004203'::uuid, 'e9000000-0000-4000-8000-000000000042'::uuid, 3::smallint, 'C', 'claustrofobia'),
    ('e9100000-0000-4000-8000-000000004204'::uuid, 'e9000000-0000-4000-8000-000000000042'::uuid, 4::smallint, 'D', 'homofobia'),
    ('e9100000-0000-4000-8000-000000004205'::uuid, 'e9000000-0000-4000-8000-000000000042'::uuid, 5::smallint, 'E', 'monofobia')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000042'::uuid)
on conflict (id) do nothing;

-- Q43 - informatica (Informática) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000043'::uuid,
  (select id from public.materias where slug = 'informatica'),
  'Informática',
  'IBFC',
  2020,
  43,
  'No MS Excel 2010, idioma português, configuração padrão, existe uma função que permite arredondar um número até uma quantidade especificada de dígitos. Assinale a alternativa correta que corresponda a esta função.',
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
    ('e9100000-0000-4000-8000-000000004301'::uuid, 'e9000000-0000-4000-8000-000000000043'::uuid, 1::smallint, 'A', 'ARRED'),
    ('e9100000-0000-4000-8000-000000004302'::uuid, 'e9000000-0000-4000-8000-000000000043'::uuid, 2::smallint, 'B', 'ARREDMULTB.PRECISO'),
    ('e9100000-0000-4000-8000-000000004303'::uuid, 'e9000000-0000-4000-8000-000000000043'::uuid, 3::smallint, 'C', 'ARREDIG'),
    ('e9100000-0000-4000-8000-000000004304'::uuid, 'e9000000-0000-4000-8000-000000000043'::uuid, 4::smallint, 'D', 'ARRED.PRECISO'),
    ('e9100000-0000-4000-8000-000000004305'::uuid, 'e9000000-0000-4000-8000-000000000043'::uuid, 5::smallint, 'E', 'ARRUMAR')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000043'::uuid)
on conflict (id) do nothing;

-- Q44 - informatica (Informática) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000044'::uuid,
  (select id from public.materias where slug = 'informatica'),
  'Informática',
  'IBFC',
  2020,
  44,
  'Alessandro precisa montar um relatório no MS Excel 2010, idioma português, configuração padrão, que some o intervalo de células de A1 até A5, somente os valores maiores do que vinte. Assinale a alternativa correta que representa a fórmula que Alessandro irá utilizar.',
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
    ('e9100000-0000-4000-8000-000000004401'::uuid, 'e9000000-0000-4000-8000-000000000044'::uuid, 1::smallint, 'A', '=SOMASE(A1:A5;>20)'),
    ('e9100000-0000-4000-8000-000000004402'::uuid, 'e9000000-0000-4000-8000-000000000044'::uuid, 2::smallint, 'B', '=SE(A1:A5>20;SOMA())'),
    ('e9100000-0000-4000-8000-000000004403'::uuid, 'e9000000-0000-4000-8000-000000000044'::uuid, 3::smallint, 'C', '=SOMA(SE(A1:A5>20))'),
    ('e9100000-0000-4000-8000-000000004404'::uuid, 'e9000000-0000-4000-8000-000000000044'::uuid, 4::smallint, 'D', '=SOMASE(A1^A5;">20")'),
    ('e9100000-0000-4000-8000-000000004405'::uuid, 'e9000000-0000-4000-8000-000000000044'::uuid, 5::smallint, 'E', '=SOMASE(A1:A5;">20")')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000044'::uuid)
on conflict (id) do nothing;

-- Q45 - informatica (Informática) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000045'::uuid,
  (select id from public.materias where slug = 'informatica'),
  'Informática',
  'IBFC',
  2020,
  45,
  'Otavio entrou em contato com seu provedor de internet para resolver um problema de conexão com a internet em um computador que utiliza Windows 10, idioma português, configuração padrão. O atendente do suporte técnico solicitou a informação do endereço IP do computador na rede. Assinale a alternativa que apresenta corretamente como obter este endereço em linha de comando.',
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
    ('e9100000-0000-4000-8000-000000004501'::uuid, 'e9000000-0000-4000-8000-000000000045'::uuid, 1::smallint, 'A', 'netsh –a'),
    ('e9100000-0000-4000-8000-000000004502'::uuid, 'e9000000-0000-4000-8000-000000000045'::uuid, 2::smallint, 'B', 'ipconfig'),
    ('e9100000-0000-4000-8000-000000004503'::uuid, 'e9000000-0000-4000-8000-000000000045'::uuid, 3::smallint, 'C', 'getip -a'),
    ('e9100000-0000-4000-8000-000000004504'::uuid, 'e9000000-0000-4000-8000-000000000045'::uuid, 4::smallint, 'D', 'ifconfig'),
    ('e9100000-0000-4000-8000-000000004505'::uuid, 'e9000000-0000-4000-8000-000000000045'::uuid, 5::smallint, 'E', 'ipaddress')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000045'::uuid)
on conflict (id) do nothing;

-- Q46 - informatica (Informática) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000046'::uuid,
  (select id from public.materias where slug = 'informatica'),
  'Informática',
  'IBFC',
  2020,
  46,
  'Sobre as Ferramentas de Lixeira do sistema operacional Windows 10, idioma português, configuração padrão, assinale a alternativa incorreta.',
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
    ('e9100000-0000-4000-8000-000000004601'::uuid, 'e9000000-0000-4000-8000-000000000046'::uuid, 1::smallint, 'A', 'Esvaziar Lixeira'),
    ('e9100000-0000-4000-8000-000000004602'::uuid, 'e9000000-0000-4000-8000-000000000046'::uuid, 2::smallint, 'B', 'Propriedades da Lixeira'),
    ('e9100000-0000-4000-8000-000000004603'::uuid, 'e9000000-0000-4000-8000-000000000046'::uuid, 3::smallint, 'C', 'Compactar Lixeira'),
    ('e9100000-0000-4000-8000-000000004604'::uuid, 'e9000000-0000-4000-8000-000000000046'::uuid, 4::smallint, 'D', 'Restaurar todos os itens'),
    ('e9100000-0000-4000-8000-000000004605'::uuid, 'e9000000-0000-4000-8000-000000000046'::uuid, 5::smallint, 'E', 'Restaurar os itens selecionados')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000046'::uuid)
on conflict (id) do nothing;

-- Q47 - informatica (Informática) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000047'::uuid,
  (select id from public.materias where slug = 'informatica'),
  'Informática',
  'IBFC',
  2020,
  47,
  'No MS Excel 2010, idioma português, configuração padrão, existe a funcionalidade Congelar Painéis. Assinale a alternativa correta sobre o menu no qual encontra-se disponível esta funcionalidade.',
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
    ('e9100000-0000-4000-8000-000000004701'::uuid, 'e9000000-0000-4000-8000-000000000047'::uuid, 1::smallint, 'A', 'Layout de Página'),
    ('e9100000-0000-4000-8000-000000004702'::uuid, 'e9000000-0000-4000-8000-000000000047'::uuid, 2::smallint, 'B', 'Fórmulas'),
    ('e9100000-0000-4000-8000-000000004703'::uuid, 'e9000000-0000-4000-8000-000000000047'::uuid, 3::smallint, 'C', 'Dados'),
    ('e9100000-0000-4000-8000-000000004704'::uuid, 'e9000000-0000-4000-8000-000000000047'::uuid, 4::smallint, 'D', 'Revisão'),
    ('e9100000-0000-4000-8000-000000004705'::uuid, 'e9000000-0000-4000-8000-000000000047'::uuid, 5::smallint, 'E', 'Exibição')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000047'::uuid)
on conflict (id) do nothing;

-- Q48 - informatica (Informática) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000048'::uuid,
  (select id from public.materias where slug = 'informatica'),
  'Informática',
  'IBFC',
  2020,
  48,
  'Assinale a alternativa correta quanto ao conceito de intranet.',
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
    ('e9100000-0000-4000-8000-000000004801'::uuid, 'e9000000-0000-4000-8000-000000000048'::uuid, 1::smallint, 'A', 'rede de propaganda de uma empresa'),
    ('e9100000-0000-4000-8000-000000004802'::uuid, 'e9000000-0000-4000-8000-000000000048'::uuid, 2::smallint, 'B', 'sinônimo de internet'),
    ('e9100000-0000-4000-8000-000000004803'::uuid, 'e9000000-0000-4000-8000-000000000048'::uuid, 3::smallint, 'C', 'rede de telecom'),
    ('e9100000-0000-4000-8000-000000004804'::uuid, 'e9000000-0000-4000-8000-000000000048'::uuid, 4::smallint, 'D', 'rede pública'),
    ('e9100000-0000-4000-8000-000000004805'::uuid, 'e9000000-0000-4000-8000-000000000048'::uuid, 5::smallint, 'E', 'rede de uso interno de uma instituição')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000048'::uuid)
on conflict (id) do nothing;

-- Q49 - informatica (Informática) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000049'::uuid,
  (select id from public.materias where slug = 'informatica'),
  'Informática',
  'IBFC',
  2020,
  49,
  'Eduarda precisa enviar um e-mail com um comunicado geral a vários destinatários, de tal maneira que eles não conheçam uns aos outros. Assinale a alternativa que apresenta corretamente a forma do envio que Eduarda deve utilizar para o comunicado.',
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
    ('e9100000-0000-4000-8000-000000004901'::uuid, 'e9000000-0000-4000-8000-000000000049'::uuid, 1::smallint, 'A', 'Cco'),
    ('e9100000-0000-4000-8000-000000004902'::uuid, 'e9000000-0000-4000-8000-000000000049'::uuid, 2::smallint, 'B', 'Coc'),
    ('e9100000-0000-4000-8000-000000004903'::uuid, 'e9000000-0000-4000-8000-000000000049'::uuid, 3::smallint, 'C', 'Ccc'),
    ('e9100000-0000-4000-8000-000000004904'::uuid, 'e9000000-0000-4000-8000-000000000049'::uuid, 4::smallint, 'D', 'Coo'),
    ('e9100000-0000-4000-8000-000000004905'::uuid, 'e9000000-0000-4000-8000-000000000049'::uuid, 5::smallint, 'E', 'Cc')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000049'::uuid)
on conflict (id) do nothing;

-- Q50 - informatica (Informática) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000050'::uuid,
  (select id from public.materias where slug = 'informatica'),
  'Informática',
  'IBFC',
  2020,
  50,
  'Marcos deseja migrar seu backup de arquivos pessoais, que atualmente encontra-se em seu computador, para nuvem. Assinale a alternativa correta para exemplos de serviços de armazenamento de arquivos em nuvem.',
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
    ('e9100000-0000-4000-8000-000000005001'::uuid, 'e9000000-0000-4000-8000-000000000050'::uuid, 1::smallint, 'A', 'Dropbox e Google Chrome'),
    ('e9100000-0000-4000-8000-000000005002'::uuid, 'e9000000-0000-4000-8000-000000000050'::uuid, 2::smallint, 'B', 'Firefox e Mozilla'),
    ('e9100000-0000-4000-8000-000000005003'::uuid, 'e9000000-0000-4000-8000-000000000050'::uuid, 3::smallint, 'C', 'Google Arq e Team Viewer'),
    ('e9100000-0000-4000-8000-000000005004'::uuid, 'e9000000-0000-4000-8000-000000000050'::uuid, 4::smallint, 'D', 'Dropbox e Google Drive'),
    ('e9100000-0000-4000-8000-000000005005'::uuid, 'e9000000-0000-4000-8000-000000000050'::uuid, 5::smallint, 'E', 'Google Arq e Firefox')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000050'::uuid)
on conflict (id) do nothing;

-- Q51 - direito-constitucional (Direito Constitucional) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000051'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Direito Constitucional',
  'IBFC',
  2020,
  51,
  'Quem deve respeitar os direitos e garantias fundamentais? Essa questão refere-se aos sujeitos passivos ou destinatários das obrigações de observância e proteção ativa que decorrem dos direitos e garantias, por mais abstratos e indefinidos que sejam. Sobre os destinatários dos direitos fundamentais, analise as afirmativas abaixo e dê valores Verdadeiro (V) ou Falso (F). ( ) Os direitos fundamentais, em regra, destinam-se a proteção dos estrangeiros residentes no país e, também, dos de passagem pelo País. ( ) Os direitos fundamentais destinam-se à proteção dos apátridas. ( ) Os direitos fundamentais destinam-se à proteção das pessoas jurídicas, observadas suas particularidades. ( ) O destinatário principal do dever de respeitar os direitos dos indivíduos é o Estado no sentido mais amplo do termo. Sendo, também, atualmente possível ter como destinatário um particular a partir do reconhecimento do efeito horizontal dos direitos fundamentais. Assinale a alternativa que apresenta a sequência correta de cima para baixo.',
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
    ('e9100000-0000-4000-8000-000000005101'::uuid, 'e9000000-0000-4000-8000-000000000051'::uuid, 1::smallint, 'A', 'V, V, V, V'),
    ('e9100000-0000-4000-8000-000000005102'::uuid, 'e9000000-0000-4000-8000-000000000051'::uuid, 2::smallint, 'B', 'V, V, F, F'),
    ('e9100000-0000-4000-8000-000000005103'::uuid, 'e9000000-0000-4000-8000-000000000051'::uuid, 3::smallint, 'C', 'V, F, F, V'),
    ('e9100000-0000-4000-8000-000000005104'::uuid, 'e9000000-0000-4000-8000-000000000051'::uuid, 4::smallint, 'D', 'F, F, V, V'),
    ('e9100000-0000-4000-8000-000000005105'::uuid, 'e9000000-0000-4000-8000-000000000051'::uuid, 5::smallint, 'E', 'F, V, V, F')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000051'::uuid)
on conflict (id) do nothing;

-- Q52 - direito-constitucional (Direito Constitucional) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000052'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Direito Constitucional',
  'IBFC',
  2020,
  52,
  'Os direitos sociais, direitos de segunda dimensão, apresentam-se como prestações positivas a serem implementadas pelo Estado (Social de Direito) e tendem a concretizar a perspectiva de uma isonomia substancial e social na busca de melhores e adequadas condições de vida. Sobre a Ordem Social assinale a alternativa correta.',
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
    ('e9100000-0000-4000-8000-000000005201'::uuid, 'e9000000-0000-4000-8000-000000000052'::uuid, 1::smallint, 'A', 'A educação é direito de todos e dever exclusivo do Estado'),
    ('e9100000-0000-4000-8000-000000005202'::uuid, 'e9000000-0000-4000-8000-000000000052'::uuid, 2::smallint, 'B', 'O Estado protegerá as manifestações das culturas populares, indígenas e afro-brasileiras, e das de grupos participantes do processo civilizatório nacional'),
    ('e9100000-0000-4000-8000-000000005203'::uuid, 'e9000000-0000-4000-8000-000000000052'::uuid, 3::smallint, 'C', 'As ações e serviços públicos de saúde integram uma rede regionalizada e hierarquizada e constituem um sistema único, organizado de forma centralizada, com direção única em cada esfera de governo'),
    ('e9100000-0000-4000-8000-000000005204'::uuid, 'e9000000-0000-4000-8000-000000000052'::uuid, 4::smallint, 'D', 'É dever do Estado fomentar práticas desportivas formais e não formais, como direito de cada um, observado a destinação de recursos públicos para a promoção prioritária do desporto de alto rendimento'),
    ('e9100000-0000-4000-8000-000000005205'::uuid, 'e9000000-0000-4000-8000-000000000052'::uuid, 5::smallint, 'E', 'É livre a manifestação do pensamento, sendo inconstitucional a regulamentação de diversões e espetáculos públicos, mesmo que para a indicação de faixas etárias a que não se recomendem')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000052'::uuid)
on conflict (id) do nothing;

-- Q53 - direito-constitucional (Direito Constitucional) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000053'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Direito Constitucional',
  'IBFC',
  2020,
  53,
  'A segurança pública, dever do Estado, direito e responsabilidade de todos, é exercida para a preservação da ordem pública e da incolumidade das pessoas e do patrimônio. Considerando sua estrutura, assinale a alternativa que não contém um de seus órgãos.',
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
    ('e9100000-0000-4000-8000-000000005301'::uuid, 'e9000000-0000-4000-8000-000000000053'::uuid, 1::smallint, 'A', 'Guardas Municipais'),
    ('e9100000-0000-4000-8000-000000005302'::uuid, 'e9000000-0000-4000-8000-000000000053'::uuid, 2::smallint, 'B', 'Polícia Federal'),
    ('e9100000-0000-4000-8000-000000005303'::uuid, 'e9000000-0000-4000-8000-000000000053'::uuid, 3::smallint, 'C', 'Polícia Rodoviária Federal'),
    ('e9100000-0000-4000-8000-000000005304'::uuid, 'e9000000-0000-4000-8000-000000000053'::uuid, 4::smallint, 'D', 'Polícias Civis'),
    ('e9100000-0000-4000-8000-000000005305'::uuid, 'e9000000-0000-4000-8000-000000000053'::uuid, 5::smallint, 'E', 'Polícias militares e corpos de bombeiros militares')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000053'::uuid)
on conflict (id) do nothing;

-- Q54 - direito-constitucional (Direito Constitucional) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000054'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Direito Constitucional',
  'IBFC',
  2020,
  54,
  'A Polícia Federal, instituída por lei como órgão permanente, é organizada e mantida pela União e estruturada em carreira. Sobre suas atribuições, assinale a alternativa correta.',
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
    ('e9100000-0000-4000-8000-000000005401'::uuid, 'e9000000-0000-4000-8000-000000000054'::uuid, 1::smallint, 'A', 'Dirigida por delegados de polícia de carreira, incumbem, ressalvada a competência da União, as funções de polícia judiciária e a apuração de infrações penais, exceto as militares'),
    ('e9100000-0000-4000-8000-000000005402'::uuid, 'e9000000-0000-4000-8000-000000000054'::uuid, 2::smallint, 'B', 'Cabe a ela o exercício da polícia ostensiva e a preservação da ordem pública'),
    ('e9100000-0000-4000-8000-000000005403'::uuid, 'e9000000-0000-4000-8000-000000000054'::uuid, 3::smallint, 'C', 'Destina-se a apurar infrações penais contra a ordem política e social ou em detrimento de bens, serviços e interesses da União ou de suas entidades autárquicas e empresas públicas, assim como outras infrações cuja prática tenha repercussão interestadual ou internacional e exija repressão uniforme, segundo dispuser em lei'),
    ('e9100000-0000-4000-8000-000000005404'::uuid, 'e9000000-0000-4000-8000-000000000054'::uuid, 4::smallint, 'D', 'Exerce as funções de polícia marítima e execução de atividade da defesa civil'),
    ('e9100000-0000-4000-8000-000000005405'::uuid, 'e9000000-0000-4000-8000-000000000054'::uuid, 5::smallint, 'E', 'Destina-se ao patrulhamento ostensivo das ferrovias federais, bem como prevenir e reprimir o tráfico ilícito de entorpecentes e drogas afins, o contrabando e o descaminho')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000054'::uuid)
on conflict (id) do nothing;

-- Q55 - direito-constitucional (Direito Constitucional) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000055'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Direito Constitucional',
  'IBFC',
  2020,
  55,
  'Nos termos da Constituição do Estado da Bahia, analise as afirmativas abaixo quanto às atribuições do Governador de Estado. I. Compete privativamente ao Governador do Estado exercer, com auxílio dos Secretários de Estado, a direção superior da administração estadual. II. Compete privativamente ao Governador do Estado decretar e fazer executar a intervenção no Município, na forma da Constituição do Estadual. III. Compete privativamente ao Governador do Estado decretar as situações de emergência e estado de calamidade pública. IV. Compete privativamente ao Governador do Estado exercer o comando supremo da Polícia Militar e do Corpo de Bombeiros Militar, promover seus oficiais e nomeá-los para os cargos que lhe são privativos. Assinale a alternativa correta.',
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
    ('e9100000-0000-4000-8000-000000005501'::uuid, 'e9000000-0000-4000-8000-000000000055'::uuid, 1::smallint, 'A', 'Apenas as afirmativas II e IV estão corretas'),
    ('e9100000-0000-4000-8000-000000005502'::uuid, 'e9000000-0000-4000-8000-000000000055'::uuid, 2::smallint, 'B', 'Apenas as afirmativas I, II e IV estão corretas'),
    ('e9100000-0000-4000-8000-000000005503'::uuid, 'e9000000-0000-4000-8000-000000000055'::uuid, 3::smallint, 'C', 'Apenas a afirmativa II está correta'),
    ('e9100000-0000-4000-8000-000000005504'::uuid, 'e9000000-0000-4000-8000-000000000055'::uuid, 4::smallint, 'D', 'As afirmativas I, II, III e IV estão corretas'),
    ('e9100000-0000-4000-8000-000000005505'::uuid, 'e9000000-0000-4000-8000-000000000055'::uuid, 5::smallint, 'E', 'Apenas as afirmativas II e III estão corretas')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000055'::uuid)
on conflict (id) do nothing;

-- Q56 - direitos-humanos (Direitos Humanos) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000056'::uuid,
  (select id from public.materias where slug = 'direitos-humanos'),
  'Direitos Humanos',
  'IBFC',
  2020,
  56,
  'A Declaração Universal de Direitos Humanos de 1948 foi elaborada pela extinta Comissão de Direitos Humanos da Organização das Nações Unidas. Ela era uma das etapas para uma futura elaboração de um “tratado internacional de direitos humanos” que acabou não acontecendo por conta da Guerra Fria. Procurou colocar a dignidade da pessoa humana como núcleo de todos os direitos humanos. Assim, sobre seu âmbito de proteção, assinale a alternativa correta.',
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
    ('e9100000-0000-4000-8000-000000005601'::uuid, 'e9000000-0000-4000-8000-000000000056'::uuid, 1::smallint, 'A', 'Nem todo ser humano tem o direito de ser, em todos os lugares, reconhecido como pessoa perante a lei'),
    ('e9100000-0000-4000-8000-000000005602'::uuid, 'e9000000-0000-4000-8000-000000000056'::uuid, 2::smallint, 'B', 'O exílio é permitido em determinadas situações'),
    ('e9100000-0000-4000-8000-000000005603'::uuid, 'e9000000-0000-4000-8000-000000000056'::uuid, 3::smallint, 'C', 'Reconhece a possibilidade da norma retroagir para prejudicar o réu'),
    ('e9100000-0000-4000-8000-000000005604'::uuid, 'e9000000-0000-4000-8000-000000000056'::uuid, 4::smallint, 'D', 'Todo ser humano acusado de um ato delituoso tem o direito de ser presumido inocente até que a sua culpabilidade tenha sido provada de acordo com a lei, em julgamento público no qual lhe tenha sido asseguradas todas as garantias necessárias à sua defesa'),
    ('e9100000-0000-4000-8000-000000005605'::uuid, 'e9000000-0000-4000-8000-000000000056'::uuid, 5::smallint, 'E', 'A vontade do povo será a base da autoridade do governo; esta vontade será expressa em eleições periódicas e legítimas, por sufrágio censitário, por voto secreto ou processo equivalente que assegure a liberdade de voto')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000056'::uuid)
on conflict (id) do nothing;

-- Q57 - direitos-humanos (Direitos Humanos) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000057'::uuid,
  (select id from public.materias where slug = 'direitos-humanos'),
  'Direitos Humanos',
  'IBFC',
  2020,
  57,
  'A Convenção Americana de Direitos Humanos, também chamado de Pacto de San José da Costa Rica, foi assinado em 22 de novembro de 1969 e ratificado pelo Brasil em setembro de 1992. Ela busca consolidar entre os países americanos um regime de liberdade pessoal e justiça pessoal, fundado no respeito aos direitos humanos essenciais, independentemente do país onde a pessoa resida ou tenha nascido. Assim, quanto ao seu âmbito de proteção, analise as afirmativas abaixo e dê valores Verdadeiro (V) ou Falso (F). ( ) Não existe nenhuma relação entre o Pacto de San Jose da Costa Rica e a Declaração Universal dos Direitos Humanos. ( ) Sobre os deveres das pessoas, determina que toda pessoa tem deveres para com a família, a comunidade e a humanidade. ( ) Toda pessoa tem direito a um recurso simples e rápido ou a qualquer outro recurso efetivo, perante os juízes ou tribunais competentes, que a proteja contra atos que violem seus direitos fundamentais reconhecidos pela constituição, pela lei ou pela presente Convenção, mesmo quando tal violação seja cometida por pessoas que estejam atuando no exercício de suas funções oficiais. ( ) Algumas disposições do Pacto de San José da Costa Rica podem excluir outros direitos e garantias que são inerentes ao ser humano ou que decorrem da forma democrática representativa de governo. Assinale a alternativa que apresenta a sequência correta de cima para baixo.',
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
    ('e9100000-0000-4000-8000-000000005701'::uuid, 'e9000000-0000-4000-8000-000000000057'::uuid, 1::smallint, 'A', 'V, V, V, V'),
    ('e9100000-0000-4000-8000-000000005702'::uuid, 'e9000000-0000-4000-8000-000000000057'::uuid, 2::smallint, 'B', 'V, V, F, F'),
    ('e9100000-0000-4000-8000-000000005703'::uuid, 'e9000000-0000-4000-8000-000000000057'::uuid, 3::smallint, 'C', 'V, F, F, V'),
    ('e9100000-0000-4000-8000-000000005704'::uuid, 'e9000000-0000-4000-8000-000000000057'::uuid, 4::smallint, 'D', 'F, F, V, V'),
    ('e9100000-0000-4000-8000-000000005705'::uuid, 'e9000000-0000-4000-8000-000000000057'::uuid, 5::smallint, 'E', 'F, V, V, F')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000057'::uuid)
on conflict (id) do nothing;

-- Q58 - direitos-humanos (Direitos Humanos) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000058'::uuid,
  (select id from public.materias where slug = 'direitos-humanos'),
  'Direitos Humanos',
  'IBFC',
  2020,
  58,
  'O Pacto Internacional dos Direitos Econômicos, Sociais e Culturais é caracterizado por veicular normas ditas programáticas, cuja implementação haveria de ser progressiva, eis que preconizavam posturas dispendiosas aos Estados-partes. Sobre os direitos e compromissos previstos no referido Pacto, assinale a alternativa incorreta.',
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
    ('e9100000-0000-4000-8000-000000005801'::uuid, 'e9000000-0000-4000-8000-000000000058'::uuid, 1::smallint, 'A', 'A escolha da escola pelos pais, independentemente das indicações das autoridades públicas é um direito'),
    ('e9100000-0000-4000-8000-000000005802'::uuid, 'e9000000-0000-4000-8000-000000000058'::uuid, 2::smallint, 'B', 'Determina o compromisso de todo Estado-parte elaborar um plano de ação para implementação progressiva da educação primária obrigatória e gratuita para todos'),
    ('e9100000-0000-4000-8000-000000005803'::uuid, 'e9000000-0000-4000-8000-000000000058'::uuid, 3::smallint, 'C', 'O direito à escolha do trabalho é limitado a depender das necessidades momentâneas de determinados profissionais'),
    ('e9100000-0000-4000-8000-000000005804'::uuid, 'e9000000-0000-4000-8000-000000000058'::uuid, 4::smallint, 'D', 'A greve é reconhecida como um direito'),
    ('e9100000-0000-4000-8000-000000005805'::uuid, 'e9000000-0000-4000-8000-000000000058'::uuid, 5::smallint, 'E', 'A previdência social é reconhecida como um direito')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000058'::uuid)
on conflict (id) do nothing;

-- Q60 - direitos-humanos (Direitos Humanos) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000060'::uuid,
  (select id from public.materias where slug = 'direitos-humanos'),
  'Direitos Humanos',
  'IBFC',
  2020,
  60,
  'A Declaração de Pequim adotada pela Quarta Conferência Mundial sobre as mulheres, reconheceu as aspirações de todas as mulheres do mundo inteiro e levaram em consideração a diversidade das mulheres, suas funções e circunstâncias. Sobre sua apresentação, assinale a alternativa incorreta.',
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
    ('e9100000-0000-4000-8000-000000006001'::uuid, 'e9000000-0000-4000-8000-000000000060'::uuid, 1::smallint, 'A', 'Reafirma o seu compromisso com o reconhecimento da inalienabilidade, integralidade e indivisibilidade de todos os direitos humanos e liberdades fundamentais'),
    ('e9100000-0000-4000-8000-000000006002'::uuid, 'e9000000-0000-4000-8000-000000000060'::uuid, 2::smallint, 'B', 'Reafirma o compromisso com o reconhecimento do direto de todas as mulheres de controlar todos os aspectos de sua saúde, em particular sua própria fertilidade, exceto no que tange ao aborto, o qual é expressamente proibido'),
    ('e9100000-0000-4000-8000-000000006003'::uuid, 'e9000000-0000-4000-8000-000000000060'::uuid, 3::smallint, 'C', 'Reafirma o compromisso com o impulsionamento do consenso e do progresso alcançados nas anteriores Conferências das Nações Unidas, como sobre as Mulheres, em Nairóbi, sobre as Crianças, em New York e, sobre o Meio Ambiente e o Desenvolvimento, no Rio de Janeiro'),
    ('e9100000-0000-4000-8000-000000006004'::uuid, 'e9000000-0000-4000-8000-000000000060'::uuid, 4::smallint, 'D', 'Reafirma o compromisso com a determinação que é indispensável formular, implementar e monitorar, com a plena participação das mulheres, políticas e programas efetivos, eficientes e reforçadores do enfoque de gênero, incluindo políticas de desenvolvimento e programas que em todos os níveis busquem o fortalecimento e o avanço das mulheres'),
    ('e9100000-0000-4000-8000-000000006005'::uuid, 'e9000000-0000-4000-8000-000000000060'::uuid, 5::smallint, 'E', 'Reafirma o compromisso com a garantia do êxito da Plataforma de Ação em países cujas economias estejam em transição, o que requer continua cooperação e assistência internacional')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000060'::uuid)
on conflict (id) do nothing;

-- Q62 - direito-administrativo (Direito Administrativo) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000062'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Direito Administrativo',
  'IBFC',
  2020,
  62,
  'No que se refere aos atributos dos atos administrativos, analise as afirmativas abaixo e dê valores Verdadeiro (V) ou Falso (F). ( ) A imperatividade é um atributo do ato administrativo. ( ) A autoexecutoriedade é um atributo pelo qual o ato administrativo pode ser posto em execução pela própria Administração Pública, sem necessidade de intervenção do Poder Judiciário. ( ) Para que um ato administrativo esteja em consonância com a lei e seja presumido legítimo é necessário uma intervenção estatal. Assinale a alternativa que apresenta a sequência correta de cima para baixo.',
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
    ('e9100000-0000-4000-8000-000000006201'::uuid, 'e9000000-0000-4000-8000-000000000062'::uuid, 1::smallint, 'A', 'V, V, V'),
    ('e9100000-0000-4000-8000-000000006202'::uuid, 'e9000000-0000-4000-8000-000000000062'::uuid, 2::smallint, 'B', 'V, V, F'),
    ('e9100000-0000-4000-8000-000000006203'::uuid, 'e9000000-0000-4000-8000-000000000062'::uuid, 3::smallint, 'C', 'V, F, V'),
    ('e9100000-0000-4000-8000-000000006204'::uuid, 'e9000000-0000-4000-8000-000000000062'::uuid, 4::smallint, 'D', 'F, F, V'),
    ('e9100000-0000-4000-8000-000000006205'::uuid, 'e9000000-0000-4000-8000-000000000062'::uuid, 5::smallint, 'E', 'F, V, F')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000062'::uuid)
on conflict (id) do nothing;

-- Q63 - direito-administrativo (Direito Administrativo) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000063'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Direito Administrativo',
  'IBFC',
  2020,
  63,
  'Acerca dos Poderes da Administração Pública, em especial o Poder de Polícia, analise as afirmativas abaixo. I. A polícia administrativa rege-se pelo Direito Administrativo, incidindo sobre bens, direitos ou atividades. II. Costuma-se apontar como atributos do poder de polícia a discricionariedade, a autoexecutoriedade e a coercibilidade. III. A polícia judiciária rege-se pelo Direito Processual Penal, incidindo sobre pessoas. Assinale a alternativa correta.',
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
    ('e9100000-0000-4000-8000-000000006301'::uuid, 'e9000000-0000-4000-8000-000000000063'::uuid, 1::smallint, 'A', 'As afirmativas I, II e III estão corretas'),
    ('e9100000-0000-4000-8000-000000006302'::uuid, 'e9000000-0000-4000-8000-000000000063'::uuid, 2::smallint, 'B', 'Apenas as afirmativas I e II estão corretas'),
    ('e9100000-0000-4000-8000-000000006303'::uuid, 'e9000000-0000-4000-8000-000000000063'::uuid, 3::smallint, 'C', 'Apenas as afirmativas II e III estão corretas'),
    ('e9100000-0000-4000-8000-000000006304'::uuid, 'e9000000-0000-4000-8000-000000000063'::uuid, 4::smallint, 'D', 'Apenas a afirmativa I está correta'),
    ('e9100000-0000-4000-8000-000000006305'::uuid, 'e9000000-0000-4000-8000-000000000063'::uuid, 5::smallint, 'E', 'Apenas a afirmativa II está correta')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000063'::uuid)
on conflict (id) do nothing;

-- Q64 - direito-administrativo (Direito Administrativo) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000064'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Direito Administrativo',
  'IBFC',
  2020,
  64,
  'Acerca das disposições da Constituição Federal de 1988 sobre a Administração Pública e os servidores públicos, assinale a alternativa incorreta.',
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
    ('e9100000-0000-4000-8000-000000006401'::uuid, 'e9000000-0000-4000-8000-000000000064'::uuid, 1::smallint, 'A', 'Os cargos, empregos e funções públicas são acessíveis aos brasileiros que preencham os requisitos estabelecidos em lei, assim como aos estrangeiros, na forma da lei'),
    ('e9100000-0000-4000-8000-000000006402'::uuid, 'e9000000-0000-4000-8000-000000000064'::uuid, 2::smallint, 'B', 'A investidura em cargo ou emprego público depende de aprovação prévia em concurso público de provas ou de provas e títulos, de acordo com a natureza e a complexidade do cargo ou emprego, na forma prevista em lei, ressalvadas as nomeações para cargo em comissão declarado em lei de livre nomeação e exoneração'),
    ('e9100000-0000-4000-8000-000000006403'::uuid, 'e9000000-0000-4000-8000-000000000064'::uuid, 3::smallint, 'C', 'É garantido ao servidor público civil o direito à livre associação sindical'),
    ('e9100000-0000-4000-8000-000000006404'::uuid, 'e9000000-0000-4000-8000-000000000064'::uuid, 4::smallint, 'D', 'A Constituição estipula um teto para a remuneração e o subsídio dos ocupantes de cargos, funções e empregos públicos da administração direta, autárquica e fundacional, mas não para os membros de qualquer dos Poderes da União, dos Estados, do Distrito Federal e dos Municípios, dos detentores de mandato eletivo e dos demais agentes políticos'),
    ('e9100000-0000-4000-8000-000000006405'::uuid, 'e9000000-0000-4000-8000-000000000064'::uuid, 5::smallint, 'E', 'A lei reservará percentual dos cargos e empregos públicos para as pessoas portadoras de deficiência e definirá os critérios de sua admissão')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000064'::uuid)
on conflict (id) do nothing;

-- Q65 - direito-administrativo (Direito Administrativo) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000065'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Direito Administrativo',
  'IBFC',
  2020,
  65,
  'Sobre discricionariedade, vinculação e os elementos do ato administrativo, analise as afirmativas abaixo. I. Discricionariedade é sinônimo de arbitrariedade. II. A discricionariedade é verificada quando a lei deixa certa margem de liberdade de decisão diante do caso concreto, de tal modo que a autoridade poderá optar por uma dentre várias soluções possíveis, todas validas perante o direito. III. O exercício da discricionariedade comumente é verificado nos elementos motivo e objeto do ato administrativo. Assinale a alternativa correta.',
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
    ('e9100000-0000-4000-8000-000000006501'::uuid, 'e9000000-0000-4000-8000-000000000065'::uuid, 1::smallint, 'A', 'As afirmativas I, II e III estão corretas'),
    ('e9100000-0000-4000-8000-000000006502'::uuid, 'e9000000-0000-4000-8000-000000000065'::uuid, 2::smallint, 'B', 'Apenas as afirmativas I e II estão corretas'),
    ('e9100000-0000-4000-8000-000000006503'::uuid, 'e9000000-0000-4000-8000-000000000065'::uuid, 3::smallint, 'C', 'Apenas as afirmativas II e III estão corretas'),
    ('e9100000-0000-4000-8000-000000006504'::uuid, 'e9000000-0000-4000-8000-000000000065'::uuid, 4::smallint, 'D', 'Apenas a afirmativa I está correta'),
    ('e9100000-0000-4000-8000-000000006505'::uuid, 'e9000000-0000-4000-8000-000000000065'::uuid, 5::smallint, 'E', 'Apenas a afirmativa II está correta')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000065'::uuid)
on conflict (id) do nothing;

-- Q66 - direito-penal (Direito Penal) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000066'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Direito Penal',
  'IBFC',
  2020,
  66,
  'A entrada em vigor da nova Lei de Drogas, revogando a anterior, fez com que o crime de porte de drogas para consumo pessoal deixasse de prever a aplicação de pena privativa de liberdade, passando a adotar as seguintes como sanções: advertência sobre os efeitos das drogas; prestação de serviços à comunidade e medida educativa de comparecimento a programa ou curso educativo. Nesse sentido, no que tange à pena aplicável ao autor do citado delito, é correto afirmar que a nova lei de drogas constitui um exemplo de:',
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
    ('e9100000-0000-4000-8000-000000006601'::uuid, 'e9000000-0000-4000-8000-000000000066'::uuid, 1::smallint, 'A', 'novatio legis não incriminadora'),
    ('e9100000-0000-4000-8000-000000006602'::uuid, 'e9000000-0000-4000-8000-000000000066'::uuid, 2::smallint, 'B', 'abolito criminis'),
    ('e9100000-0000-4000-8000-000000006603'::uuid, 'e9000000-0000-4000-8000-000000000066'::uuid, 3::smallint, 'C', 'novatio legis in pejus'),
    ('e9100000-0000-4000-8000-000000006604'::uuid, 'e9000000-0000-4000-8000-000000000066'::uuid, 4::smallint, 'D', 'novatio legis in mellius'),
    ('e9100000-0000-4000-8000-000000006605'::uuid, 'e9000000-0000-4000-8000-000000000066'::uuid, 5::smallint, 'E', 'lei intermediária')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000066'::uuid)
on conflict (id) do nothing;

-- Q67 - direito-penal (Direito Penal) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000067'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Direito Penal',
  'IBFC',
  2020,
  67,
  'Em face do crime de associação criminosa, assinale a alternativa correta.',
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
    ('e9100000-0000-4000-8000-000000006701'::uuid, 'e9000000-0000-4000-8000-000000000067'::uuid, 1::smallint, 'A', 'a pena aumenta-se até um terço se houver a participação de criança ou adolescente'),
    ('e9100000-0000-4000-8000-000000006702'::uuid, 'e9000000-0000-4000-8000-000000000067'::uuid, 2::smallint, 'B', 'trata-se de crime de concurso eventual de agentes'),
    ('e9100000-0000-4000-8000-000000006703'::uuid, 'e9000000-0000-4000-8000-000000000067'::uuid, 3::smallint, 'C', 'configura associação criminosa o ato de constituir, organizar ou manter grupo de pessoas com a finalidade de praticar crimes previstos no Código Penal'),
    ('e9100000-0000-4000-8000-000000006704'::uuid, 'e9000000-0000-4000-8000-000000000067'::uuid, 4::smallint, 'D', 'a pena aumenta-se até um terço se a associação é armada'),
    ('e9100000-0000-4000-8000-000000006705'::uuid, 'e9000000-0000-4000-8000-000000000067'::uuid, 5::smallint, 'E', 'configura associação criminosa o ato de associaremse 3 (três) ou mais pessoas, para o fim específico de cometer crimes')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000067'::uuid)
on conflict (id) do nothing;

-- Q68 - direito-penal (Direito Penal) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000068'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Direito Penal',
  'IBFC',
  2020,
  68,
  'Assinale a alternativa que preencha corretamente a lacuna. Apresenta-se como causa excludente de ilicitude _____.',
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
    ('e9100000-0000-4000-8000-000000006801'::uuid, 'e9000000-0000-4000-8000-000000000068'::uuid, 1::smallint, 'A', 'o exercício regular de direito'),
    ('e9100000-0000-4000-8000-000000006802'::uuid, 'e9000000-0000-4000-8000-000000000068'::uuid, 2::smallint, 'B', 'a inimputabilidade'),
    ('e9100000-0000-4000-8000-000000006803'::uuid, 'e9000000-0000-4000-8000-000000000068'::uuid, 3::smallint, 'C', 'a coação moral irresistível'),
    ('e9100000-0000-4000-8000-000000006804'::uuid, 'e9000000-0000-4000-8000-000000000068'::uuid, 4::smallint, 'D', 'a obediência hierárquica'),
    ('e9100000-0000-4000-8000-000000006805'::uuid, 'e9000000-0000-4000-8000-000000000068'::uuid, 5::smallint, 'E', 'o erro sobre a ilicitude do fato')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000068'::uuid)
on conflict (id) do nothing;

-- Q69 - direito-penal (Direito Penal) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000069'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Direito Penal',
  'IBFC',
  2020,
  69,
  'Sobre a definição de crime de importunação sexual, assinale a alternativa correta.',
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
    ('e9100000-0000-4000-8000-000000006901'::uuid, 'e9000000-0000-4000-8000-000000000069'::uuid, 1::smallint, 'A', 'ter conjunção carnal ou praticar outro ato libidinoso com alguém, mediante fraude ou outro meio que impeça ou dificulte a livre manifestação de vontade da vítima'),
    ('e9100000-0000-4000-8000-000000006902'::uuid, 'e9000000-0000-4000-8000-000000000069'::uuid, 2::smallint, 'B', 'constranger alguém, mediante violência ou grave ameaça, a ter conjunção carnal ou a praticar ou permitir que com ele se pratique outro ato libidinoso'),
    ('e9100000-0000-4000-8000-000000006903'::uuid, 'e9000000-0000-4000-8000-000000000069'::uuid, 3::smallint, 'C', 'praticar contra alguém e sem a sua anuência ato libidinoso com o objetivo de satisfazer a própria lascívia ou a de terceiro'),
    ('e9100000-0000-4000-8000-000000006904'::uuid, 'e9000000-0000-4000-8000-000000000069'::uuid, 4::smallint, 'D', 'induzir alguém menor de 14 (catorze) anos a satisfazer a lascívia de outrem'),
    ('e9100000-0000-4000-8000-000000006905'::uuid, 'e9000000-0000-4000-8000-000000000069'::uuid, 5::smallint, 'E', 'constranger alguém com o intuito de obter vantagem ou favorecimento sexual, prevalecendose o agente da sua condição de superior hierárquico ou ascendência inerentes ao exercício de emprego, cargo ou função')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000069'::uuid)
on conflict (id) do nothing;

-- Q70 - direito-penal (Direito Penal) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000070'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Direito Penal',
  'IBFC',
  2020,
  70,
  'Assinale a alternativa correta. Apresenta-se como conduta própria de contravenção penal o ato de:',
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
    ('e9100000-0000-4000-8000-000000007001'::uuid, 'e9000000-0000-4000-8000-000000000070'::uuid, 1::smallint, 'A', 'obter, para si ou para outrem, vantagem ilícita, em prejuízo alheio, induzindo ou mantendo alguém em erro, mediante artifício, ardil ou qualquer outro meio fraudulento'),
    ('e9100000-0000-4000-8000-000000007002'::uuid, 'e9000000-0000-4000-8000-000000000070'::uuid, 2::smallint, 'B', 'recusar à autoridade, quando por esta, justificadamente solicitados ou exigidos, dados ou indicações concernentes à própria identidade, estado, profissão, domicílio e residência'),
    ('e9100000-0000-4000-8000-000000007003'::uuid, 'e9000000-0000-4000-8000-000000000070'::uuid, 3::smallint, 'C', 'adquirir, receber ou ocultar, em proveito próprio ou alheio, coisa que sabe ser produto de crime, ou influir para que terceiro, de boa-fé, a adquira, receba ou oculte'),
    ('e9100000-0000-4000-8000-000000007004'::uuid, 'e9000000-0000-4000-8000-000000000070'::uuid, 4::smallint, 'D', 'destruir, inutilizar ou deteriorar coisa alheia'),
    ('e9100000-0000-4000-8000-000000007005'::uuid, 'e9000000-0000-4000-8000-000000000070'::uuid, 5::smallint, 'E', 'apropriar-se de coisa alheia móvel, de que tem a posse ou a detenção')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000070'::uuid)
on conflict (id) do nothing;

-- Q71 - igualdade-racial-e-de-genero (Igualdade Racial e de Gênero) | gabarito: A
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000071'::uuid,
  (select id from public.materias where slug = 'igualdade-racial-e-de-genero'),
  'Igualdade Racial e de Gênero',
  'IBFC',
  2020,
  71,
  'O artigo 4° da Constituição Federal preocupou-se fundamentalmente com a definição dos princípios que devem orientar o Estado brasileiro nas suas relações internacionais. Nesse ponto, cumpre sublinhar que o relacionamento do Estado brasileiro com países estrangeiros ou organismos internacionais constituise de atos identificadores da soberania do País no plano internacional. Leia atentamente os itens abaixo e, nos termos da Constituição de 1988, assinale a alternativa que não contém princípio regente das relações internacionais brasileiras.',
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
    ('e9100000-0000-4000-8000-000000007101'::uuid, 'e9000000-0000-4000-8000-000000000071'::uuid, 1::smallint, 'A', 'Pluralismo político'),
    ('e9100000-0000-4000-8000-000000007102'::uuid, 'e9000000-0000-4000-8000-000000000071'::uuid, 2::smallint, 'B', 'Prevalência dos direitos humanos'),
    ('e9100000-0000-4000-8000-000000007103'::uuid, 'e9000000-0000-4000-8000-000000000071'::uuid, 3::smallint, 'C', 'Repúdio ao terrorismo e ao racismo'),
    ('e9100000-0000-4000-8000-000000007104'::uuid, 'e9000000-0000-4000-8000-000000000071'::uuid, 4::smallint, 'D', 'Cooperação entre os povos para o progresso da humanidade'),
    ('e9100000-0000-4000-8000-000000007105'::uuid, 'e9000000-0000-4000-8000-000000000071'::uuid, 5::smallint, 'E', 'Concessão de asilo político')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000071'::uuid)
on conflict (id) do nothing;

-- Q72 - igualdade-racial-e-de-genero (Igualdade Racial e de Gênero) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000072'::uuid,
  (select id from public.materias where slug = 'igualdade-racial-e-de-genero'),
  'Igualdade Racial e de Gênero',
  'IBFC',
  2020,
  72,
  'Assinale a alternativa que apresenta corretamente órgão de assessoramento imediato ao Presidente da República nas questões sobre Políticas de promoção da Igualdade Racial',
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
    ('e9100000-0000-4000-8000-000000007201'::uuid, 'e9000000-0000-4000-8000-000000000072'::uuid, 1::smallint, 'A', 'Ministério da Justiça'),
    ('e9100000-0000-4000-8000-000000007202'::uuid, 'e9000000-0000-4000-8000-000000000072'::uuid, 2::smallint, 'B', 'Secretaria Especial de Políticas de Promoção da Igualdade Racial'),
    ('e9100000-0000-4000-8000-000000007203'::uuid, 'e9000000-0000-4000-8000-000000000072'::uuid, 3::smallint, 'C', 'Secretaria de políticas públicas'),
    ('e9100000-0000-4000-8000-000000007204'::uuid, 'e9000000-0000-4000-8000-000000000072'::uuid, 4::smallint, 'D', 'Advogado-Geral da União'),
    ('e9100000-0000-4000-8000-000000007205'::uuid, 'e9000000-0000-4000-8000-000000000072'::uuid, 5::smallint, 'E', 'Secretaria Especial da Defensoria Pública')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000072'::uuid)
on conflict (id) do nothing;

-- Q73 - igualdade-racial-e-de-genero (Igualdade Racial e de Gênero) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000073'::uuid,
  (select id from public.materias where slug = 'igualdade-racial-e-de-genero'),
  'Igualdade Racial e de Gênero',
  'IBFC',
  2020,
  73,
  'A Lei Federal nº 12.288 / 2010, institui o Estatuto da Igualdade Racial, destinado a garantir à população negra a efetivação da igualdade de oportunidades, a defesa dos direitos étnicos individuais, coletivos e difusos e o combate à discriminação e às demais formas de intolerância étnica. Nos termos da lei, assinale a alternativa que indica corretamente o sentido de desigualdade de gênero e raça.',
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
    ('e9100000-0000-4000-8000-000000007301'::uuid, 'e9000000-0000-4000-8000-000000000073'::uuid, 1::smallint, 'A', 'o conjunto de pessoas que se autodeclaram pretas e pardas, conforme o quesito cor ou raça usado pela Fundação Instituto Brasileiro de Geografia e Estatística (IBGE), ou que adotam autodefinição análoga'),
    ('e9100000-0000-4000-8000-000000007302'::uuid, 'e9000000-0000-4000-8000-000000000073'::uuid, 2::smallint, 'B', 'toda situação injustificada de diferenciação de acesso e fruição de bens, serviços e oportunidades, nas esferas pública e privada, em virtude de raça, cor, descendência ou origem nacional ou étnica'),
    ('e9100000-0000-4000-8000-000000007303'::uuid, 'e9000000-0000-4000-8000-000000000073'::uuid, 3::smallint, 'C', 'toda distinção, exclusão, restrição ou preferência baseada em raça, cor, descendência ou origem nacional ou étnica que tenha por objeto anular ou restringir o reconhecimento, gozo ou exercício, em igualdade de condições, de direitos humanos e liberdades fundamentais nos campos político, econômico, social, cultural ou em qualquer outro campo da vida pública ou privada'),
    ('e9100000-0000-4000-8000-000000007304'::uuid, 'e9000000-0000-4000-8000-000000000073'::uuid, 4::smallint, 'D', 'Os programas e medidas especiais adotados pelo Estado e pela iniciativa privada para a correção das desigualdades raciais e para a promoção da igualdade de oportunidades'),
    ('e9100000-0000-4000-8000-000000007305'::uuid, 'e9000000-0000-4000-8000-000000000073'::uuid, 5::smallint, 'E', 'Assimetria existente no âmbito da sociedade que acentua a distância social entre mulheres negras e os demais segmentos sociais')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000073'::uuid)
on conflict (id) do nothing;

-- Q74 - igualdade-racial-e-de-genero (Igualdade Racial e de Gênero) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000074'::uuid,
  (select id from public.materias where slug = 'igualdade-racial-e-de-genero'),
  'Igualdade Racial e de Gênero',
  'IBFC',
  2020,
  74,
  'A Convenção Internacional sobre a eliminação de todas as formas de discriminação racial considera todos os homens iguais perante a lei e têm o direito à igual proteção contra qualquer discriminação e contra qualquer incitamento à discriminação. Sobre o papel dos Estados Partes, assinale a alternativa incorreta.',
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
    ('e9100000-0000-4000-8000-000000007401'::uuid, 'e9000000-0000-4000-8000-000000000074'::uuid, 1::smallint, 'A', 'Cada Estado Parte compromete-se a efetuar nenhum ato ou prática de discriminação racial contra pessoas, grupos de pessoas ou instituições e fazer com que todas as autoridades públicas nacionais ou locais, se conformem com esta obrigação'),
    ('e9100000-0000-4000-8000-000000007402'::uuid, 'e9000000-0000-4000-8000-000000000074'::uuid, 2::smallint, 'B', 'Cada Estado Parte compromete-se a não encorajar, defender ou apoiar a discriminação racial praticada por uma pessoa ou uma organização qualquer'),
    ('e9100000-0000-4000-8000-000000007403'::uuid, 'e9000000-0000-4000-8000-000000000074'::uuid, 3::smallint, 'C', 'Cada Estado Parte só não deverá tomar medidas eficazes a fim de rever as politicas governamentais nacionais e locais e para modificar, ab-rogar ou anular qualquer disposição regulamentar que tenha como objetivo criar a discriminação ou perpetra-la onde já existir'),
    ('e9100000-0000-4000-8000-000000007404'::uuid, 'e9000000-0000-4000-8000-000000000074'::uuid, 4::smallint, 'D', 'Cada Estado Parte deverá, por todos os meios apropriados, inclusive se as circunstâncias o exigirem, as medidas legislativas, proibir e por fim, a discriminação racial praticadas por pessoa, por grupo ou das organizações'),
    ('e9100000-0000-4000-8000-000000007405'::uuid, 'e9000000-0000-4000-8000-000000000074'::uuid, 5::smallint, 'E', 'Cada Estado Parte compromete-se a favorecer, quando for o caso as organizações e movimentos multi-raciais e outros meios próprios a eliminar as barreiras entre as raças e a desencorajar o que tende a fortalecer a divisão racial')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000074'::uuid)
on conflict (id) do nothing;

-- Q75 - igualdade-racial-e-de-genero (Igualdade Racial e de Gênero) | gabarito: D
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000075'::uuid,
  (select id from public.materias where slug = 'igualdade-racial-e-de-genero'),
  'Igualdade Racial e de Gênero',
  'IBFC',
  2020,
  75,
  'O Código Penal prevê, em seu artigo 140, a injúria racial como crime, considerando a ofensa feita a uma determinada pessoa com referência à sua raça, cor, etnia, religião ou origem. Sobre a injúria racial assinale a alternativa correta.',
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
    ('e9100000-0000-4000-8000-000000007501'::uuid, 'e9000000-0000-4000-8000-000000000075'::uuid, 1::smallint, 'A', 'Tem como bem jurídico a dignidade humana da coletividade'),
    ('e9100000-0000-4000-8000-000000007502'::uuid, 'e9000000-0000-4000-8000-000000000075'::uuid, 2::smallint, 'B', 'Trata-se de ação penal pública incondicionada'),
    ('e9100000-0000-4000-8000-000000007503'::uuid, 'e9000000-0000-4000-8000-000000000075'::uuid, 3::smallint, 'C', 'É imprescritível'),
    ('e9100000-0000-4000-8000-000000007504'::uuid, 'e9000000-0000-4000-8000-000000000075'::uuid, 4::smallint, 'D', 'Cabe fiança'),
    ('e9100000-0000-4000-8000-000000007505'::uuid, 'e9000000-0000-4000-8000-000000000075'::uuid, 5::smallint, 'E', 'A pena aplicada é detenção, de um a seis meses, ou multa')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000075'::uuid)
on conflict (id) do nothing;

-- Q76 - direito-penal-militar (Direito Penal Militar) | gabarito: B
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000076'::uuid,
  (select id from public.materias where slug = 'direito-penal-militar'),
  'Direito Penal Militar',
  'IBFC',
  2020,
  76,
  'Sobre o que constitui a conduta típica de crime militar de motim, assinale a alternativa correta.',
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
    ('e9100000-0000-4000-8000-000000007601'::uuid, 'e9000000-0000-4000-8000-000000000076'::uuid, 1::smallint, 'A', 'reunirem-se dois militares, com armamento de propriedade militar, praticando violência à coisa pública ou particular em lugar não sujeito à administração militar'),
    ('e9100000-0000-4000-8000-000000007602'::uuid, 'e9000000-0000-4000-8000-000000000076'::uuid, 2::smallint, 'B', 'reunirem-se militares desarmados agindo contra a ordem recebida de superior, ou negando-se a cumpri-la'),
    ('e9100000-0000-4000-8000-000000007603'::uuid, 'e9000000-0000-4000-8000-000000000076'::uuid, 3::smallint, 'C', 'reunirem-se mais de dois militares ou assemelhados, com material bélico de propriedade militar, praticando violência à pessoa em lugar sujeito à administração militar'),
    ('e9100000-0000-4000-8000-000000007604'::uuid, 'e9000000-0000-4000-8000-000000000076'::uuid, 4::smallint, 'D', 'deixar o militar de levar ao conhecimento do superior conspiração de cuja preparação teve notícia, ou, estando presente ao ato criminoso, não usar de todos os meios ao seu alcance para impedí-lo'),
    ('e9100000-0000-4000-8000-000000007605'::uuid, 'e9000000-0000-4000-8000-000000000076'::uuid, 5::smallint, 'E', 'reunirem-se militares armados, recusando obediência a superior, quando estejam agindo sem ordem ou praticando violência')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000076'::uuid)
on conflict (id) do nothing;

-- Q77 - direito-penal-militar (Direito Penal Militar) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000077'::uuid,
  (select id from public.materias where slug = 'direito-penal-militar'),
  'Direito Penal Militar',
  'IBFC',
  2020,
  77,
  'Sobre o que configura conduta típica do crime de recusa de obediência, assinale a alternativa correta.',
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
    ('e9100000-0000-4000-8000-000000007701'::uuid, 'e9000000-0000-4000-8000-000000000077'::uuid, 1::smallint, 'A', 'desrespeitar superior diante de outro militar'),
    ('e9100000-0000-4000-8000-000000007702'::uuid, 'e9000000-0000-4000-8000-000000000077'::uuid, 2::smallint, 'B', 'despojar-se de uniforme, condecoração militar, insígnia ou distintivo, por menosprezo ou vilipêndio'),
    ('e9100000-0000-4000-8000-000000007703'::uuid, 'e9000000-0000-4000-8000-000000000077'::uuid, 3::smallint, 'C', 'recusar obedecer a ordem do superior sobre assunto ou matéria de serviço, ou relativamente a dever imposto em lei, regulamento ou instrução'),
    ('e9100000-0000-4000-8000-000000007704'::uuid, 'e9000000-0000-4000-8000-000000000077'::uuid, 4::smallint, 'D', 'promover a reunião de militares, ou nela tomar parte, para discussão de ato de superior ou assunto atinente à disciplina militar'),
    ('e9100000-0000-4000-8000-000000007705'::uuid, 'e9000000-0000-4000-8000-000000000077'::uuid, 5::smallint, 'E', 'praticar o militar diante da tropa, ou em lugar sujeito à administração militar, ato que se traduza em ultraje a símbolo nacional')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000077'::uuid)
on conflict (id) do nothing;

-- Q78 - direito-penal-militar (Direito Penal Militar) | gabarito: E
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000078'::uuid,
  (select id from public.materias where slug = 'direito-penal-militar'),
  'Direito Penal Militar',
  'IBFC',
  2020,
  78,
  'O ato de “retardar ou deixar de praticar, indevidamente, ato de ofício, ou praticá-lo contra expressa disposição de lei, para satisfazer interesse ou sentimento pessoal” configura o crime militar de:',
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
    ('e9100000-0000-4000-8000-000000007801'::uuid, 'e9000000-0000-4000-8000-000000000078'::uuid, 1::smallint, 'A', 'abuso de confiança'),
    ('e9100000-0000-4000-8000-000000007802'::uuid, 'e9000000-0000-4000-8000-000000000078'::uuid, 2::smallint, 'B', 'condescendência criminosa'),
    ('e9100000-0000-4000-8000-000000007803'::uuid, 'e9000000-0000-4000-8000-000000000078'::uuid, 3::smallint, 'C', 'omissão de dever funcional'),
    ('e9100000-0000-4000-8000-000000007804'::uuid, 'e9000000-0000-4000-8000-000000000078'::uuid, 4::smallint, 'D', 'retardamento de ato de ofício'),
    ('e9100000-0000-4000-8000-000000007805'::uuid, 'e9000000-0000-4000-8000-000000000078'::uuid, 5::smallint, 'E', 'prevaricação')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000078'::uuid)
on conflict (id) do nothing;

-- Q80 - direito-penal-militar (Direito Penal Militar) | gabarito: C
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'e9000000-0000-4000-8000-000000000080'::uuid,
  (select id from public.materias where slug = 'direito-penal-militar'),
  'Direito Penal Militar',
  'IBFC',
  2020,
  80,
  'A ofensa à dignidade ou ao decoro são elementares que se fazem presentes expressamente no crime militar de:',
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
    ('e9100000-0000-4000-8000-000000008001'::uuid, 'e9000000-0000-4000-8000-000000000080'::uuid, 1::smallint, 'A', 'desacato a assemelhado ou funcionário'),
    ('e9100000-0000-4000-8000-000000008002'::uuid, 'e9000000-0000-4000-8000-000000000080'::uuid, 2::smallint, 'B', 'ingresso clandestino'),
    ('e9100000-0000-4000-8000-000000008003'::uuid, 'e9000000-0000-4000-8000-000000000080'::uuid, 3::smallint, 'C', 'desacato a superior'),
    ('e9100000-0000-4000-8000-000000008004'::uuid, 'e9000000-0000-4000-8000-000000000080'::uuid, 4::smallint, 'D', 'desobediência'),
    ('e9100000-0000-4000-8000-000000008005'::uuid, 'e9000000-0000-4000-8000-000000000080'::uuid, 5::smallint, 'E', 'desacato a militar')
  ) as v(id, questao_id, ordem, letra, texto)
 where exists (select 1 from _import_pmba_2020_novas n where n.id = 'e9000000-0000-4000-8000-000000000080'::uuid)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 4. Vinculo das questoes NOVAS com o concurso PM-BA
-- ----------------------------------------------------------------------------
insert into public.questao_concursos (questao_id, concurso_id)
select q.id, c.id
  from public.questoes q
  join public.concursos c on c.slug = 'pm-ba'
  join _import_pmba_2020_novas n on n.id = q.id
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
  select count(*) into v_novas from _import_pmba_2020_novas;
  select count(*) into v_inseridas
    from public.questoes q
    join _import_pmba_2020_novas n on n.id = q.id;
  if v_inseridas <> v_novas then
    raise exception 'Importacao abortada: % de % questoes novas nao foram inseridas.', v_novas - v_inseridas, v_novas;
  end if;
  select count(*) into v_fora
    from public.questoes q
    join _import_pmba_2020_novas n on n.id = q.id
   where q.status <> 'rascunho' or q.is_teste or not q.ativo;
  if v_fora > 0 then
    raise exception 'Importacao abortada: % questao(oes) nova(s) nao ficaram como rascunho ativo e nao-teste.', v_fora;
  end if;
  select count(*) into v_alt
    from public.alternativas a
    join _import_pmba_2020_novas n on n.id = a.questao_id;
  if v_alt <> v_novas * 5 then
    raise exception 'Importacao abortada: esperava % alternativas para as questoes novas, encontrei %.', v_novas * 5, v_alt;
  end if;
  select count(*) into v_vinculos
    from public.questao_concursos qc
    join _import_pmba_2020_novas n on n.id = qc.questao_id
    join public.concursos c on c.id = qc.concurso_id and c.slug = 'pm-ba';
  if v_vinculos <> v_novas then
    raise exception 'Importacao abortada: esperava % vinculos com PM-BA para as questoes novas, encontrei %.', v_novas, v_vinculos;
  end if;
end;
$$;

commit;

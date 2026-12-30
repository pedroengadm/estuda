-- ============================================================================
-- Importa as questoes do Soldado PM-BA FCC 2009 como rascunho (nao publica).
-- Executar depois das migracoes 001, 002 e 003.
-- Fonte: supabase/importacoes/soldado_2009_fcc.json
-- Conferido contra: provas-pm-ba/soldado/2009_fcc/prova.pdf e gabarito.pdf
-- Gerado por: scripts/gerar-importacao-soldado-2009.mjs
--
-- Compatibilidade com a 003 revisada:
--   * questoes.status = 'rascunho' em todas as linhas importadas,
--     independentemente de status_inicial/observacao_importacao do JSON;
--   * questoes.is_teste = false em todas as linhas importadas;
--   * observacao_importacao recebe o texto original do JSON (ou NULL);
--   * uma trava no fim da transacao aborta a importacao se qualquer linha
--     importada nao terminar como rascunho ativo e nao-teste.
--
-- Q25 NAO e inserida: alternativa(s) sem texto no JSON: A, B, C, D, E (figuras no PDF).
-- O script nao inventa texto, nao desativa constraints e nao altera 001, 002 nem 003.
-- Total importado: 59 questoes e 295 alternativas.
-- Questoes omitidas: Q25.
--
-- Ajustes aplicados somente neste script, conferidos no prova.pdf:
--   * Q35: enunciado termina em "governo." (o JSON traz "governo:");
--   * Q52: alternativa E termina em "residência." (o JSON traz, por engano,
--     o cabecalho da secao seguinte: "Noções de Direito Administrativo").
-- O JSON nao foi alterado; ver relatorio_divergencias.md.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1. Materias adicionais usadas pela prova (as demais ja vem do seed 002)
-- ----------------------------------------------------------------------------
insert into public.materias (id, slug, nome, ordem) values
  ('ab000000-0000-4000-8000-000000000007'::uuid, 'historia', 'História', 5),
  ('ab000000-0000-4000-8000-000000000008'::uuid, 'geografia', 'Geografia', 6),
  ('ab000000-0000-4000-8000-000000000009'::uuid, 'atualidades', 'Atualidades', 7),
  ('ab000000-0000-4000-8000-000000000010'::uuid, 'direitos-humanos', 'Direitos Humanos', 10),
  ('ab000000-0000-4000-8000-000000000011'::uuid, 'direito-penal', 'Direito Penal', 12)
on conflict (slug) do update
  set nome = excluded.nome,
      ordem = excluded.ordem;

-- ----------------------------------------------------------------------------
-- 2. Questoes e alternativas
--    (questoes omitidas: Q25; ver cabecalho)
-- ----------------------------------------------------------------------------

-- Q1 - lingua-portuguesa (Interpretação de texto) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000001'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Interpretação de texto',
  'FCC',
  2009,
  1,
  'De acordo com o texto, os benefícios trazidos pela evolução tecnológica',
  'Na sociedade tecnológica se desfaz a noção de espaço, pois, graças à rapidez das informações, o tempo real exerce tirania sobre o espaço real: o mundo está em cada local. Assumem relevo o imediatismo e a interatividade, em razão de que na civilização da pressa não há lugar para a meditação, para a vivência do hábito da leitura e da análise da realidade, para o aprofundamento de dúvidas existenciais.

O habitante do tempo, e não mais do espaço, vive o desenraizamento: está a todo o tempo em toda parte. Como destinatário de completas informações sobre o acontecido a cada instante, não mais se permitem ao homem o silêncio, o recolhimento, a reflexão, a intimidade. Na época do Orkut e do YouTube se torna público o privado e ocorre a rápida obsolescência do up to date*. A sociedade torna-se histérica à procura do novo que satisfaça, sôfrega na procura de emoções que não sejam virtuais, por meios virtuais.

Dentro dessa atmosfera, as relações interpessoais fundam-se apenas na possibilidade de o outro satisfazer necessidades sensíveis. O outro se torna um objeto e logo cada qual vira também objeto do outro, com perda do recíproco respeito. Este quadro moral levou a duas situações dramáticas: o gosto do mal e o mau gosto.

O gosto do mal consiste na busca crescente de registros na internet de filmes sobre sevícias, torturas e até assassinatos reais, efetivamente ocorridos, muitas vezes só para serem divulgados. O horror vira espetáculo. Hoje se multiplicam as filmagens ou fotografias com celular de cenas de brutalidade contra as pessoas, para puro e simples divertimento.

De outra parte, os meios de comunicação, na busca desenfreada de audiência, recorrem a programações que satisfaçam mais facilmente os instintos do telespectador. Os índices de audiência passam a ser a régua pela qual se faz o juízo positivo ou negativo de um programa televisivo. Rompem-se, na conquista de índices de popularidade, as fronteiras da ética. Instala-se o império do mau gosto.

O gosto do mal e o mau gosto são igualmente sinais dos tempos, caracterizados pela decomposição dos valores da pessoa humana, portadora de dignidade só realizável se fixados limites intransponíveis de respeito a si próprio e ao próximo, de preservação da privacidade e de vivência da solidariedade na comunhão social. O grande desafio de hoje é de ordem ética: construir uma vida em que o outro não valha apenas por satisfazer necessidades sensíveis. *up to date = em dia, atualizado. (Miguel Reale Junior. O Estado de S.Paulo, A2 Espaço Aberto, 2 de fevereiro de 2008, com adaptações)',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000000101'::uuid, 'aa000000-0000-4000-8000-000000000001'::uuid, 1, 'A', 'reforçam o sentimento de orgulho pelo local onde se vive, com a divulgação, pela mídia, de fatos reais e positivos.'),
  ('ab000000-0000-4000-8000-000000000102'::uuid, 'aa000000-0000-4000-8000-000000000001'::uuid, 2, 'B', 'possibilitam o surgimento de incertezas, em grande parte das pessoas, quanto à realidade dos fatos divulgados a todo momento.'),
  ('ab000000-0000-4000-8000-000000000103'::uuid, 'aa000000-0000-4000-8000-000000000001'::uuid, 3, 'C', 'permitem a troca de ideias em todo o mundo, por facilitar a exposição pública das pessoas, até mesmo de sua intimidade.'),
  ('ab000000-0000-4000-8000-000000000104'::uuid, 'aa000000-0000-4000-8000-000000000001'::uuid, 4, 'D', 'dificultam a percepção individual de fazer parte de uma realidade, já que ela se altera continuamente em todo lugar.'),
  ('ab000000-0000-4000-8000-000000000105'::uuid, 'aa000000-0000-4000-8000-000000000001'::uuid, 5, 'E', 'facilitam uma valorização do sentimento de solidariedade, pela projeção constante de fatos, tanto os reais quanto os virtuais.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q2 - lingua-portuguesa (Interpretação de texto) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000002'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Interpretação de texto',
  'FCC',
  2009,
  2,
  'Considerando-se o título do texto, é correto afirmar, após a leitura, que',
  'Na sociedade tecnológica se desfaz a noção de espaço, pois, graças à rapidez das informações, o tempo real exerce tirania sobre o espaço real: o mundo está em cada local. Assumem relevo o imediatismo e a interatividade, em razão de que na civilização da pressa não há lugar para a meditação, para a vivência do hábito da leitura e da análise da realidade, para o aprofundamento de dúvidas existenciais.

O habitante do tempo, e não mais do espaço, vive o desenraizamento: está a todo o tempo em toda parte. Como destinatário de completas informações sobre o acontecido a cada instante, não mais se permitem ao homem o silêncio, o recolhimento, a reflexão, a intimidade. Na época do Orkut e do YouTube se torna público o privado e ocorre a rápida obsolescência do up to date*. A sociedade torna-se histérica à procura do novo que satisfaça, sôfrega na procura de emoções que não sejam virtuais, por meios virtuais.

Dentro dessa atmosfera, as relações interpessoais fundam-se apenas na possibilidade de o outro satisfazer necessidades sensíveis. O outro se torna um objeto e logo cada qual vira também objeto do outro, com perda do recíproco respeito. Este quadro moral levou a duas situações dramáticas: o gosto do mal e o mau gosto.

O gosto do mal consiste na busca crescente de registros na internet de filmes sobre sevícias, torturas e até assassinatos reais, efetivamente ocorridos, muitas vezes só para serem divulgados. O horror vira espetáculo. Hoje se multiplicam as filmagens ou fotografias com celular de cenas de brutalidade contra as pessoas, para puro e simples divertimento.

De outra parte, os meios de comunicação, na busca desenfreada de audiência, recorrem a programações que satisfaçam mais facilmente os instintos do telespectador. Os índices de audiência passam a ser a régua pela qual se faz o juízo positivo ou negativo de um programa televisivo. Rompem-se, na conquista de índices de popularidade, as fronteiras da ética. Instala-se o império do mau gosto.

O gosto do mal e o mau gosto são igualmente sinais dos tempos, caracterizados pela decomposição dos valores da pessoa humana, portadora de dignidade só realizável se fixados limites intransponíveis de respeito a si próprio e ao próximo, de preservação da privacidade e de vivência da solidariedade na comunhão social. O grande desafio de hoje é de ordem ética: construir uma vida em que o outro não valha apenas por satisfazer necessidades sensíveis. *up to date = em dia, atualizado. (Miguel Reale Junior. O Estado de S.Paulo, A2 Espaço Aberto, 2 de fevereiro de 2008, com adaptações)',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000000201'::uuid, 'aa000000-0000-4000-8000-000000000002'::uuid, 1, 'A', 'a diferença de sentidos ocorre com a alteração na colocação da palavra gosto.'),
  ('ab000000-0000-4000-8000-000000000202'::uuid, 'aa000000-0000-4000-8000-000000000002'::uuid, 2, 'B', 'não se percebe alteração de sentido entre gosto do mal e mau gosto.'),
  ('ab000000-0000-4000-8000-000000000203'::uuid, 'aa000000-0000-4000-8000-000000000002'::uuid, 3, 'C', 'o sentido particular atribuído a cada uma das expressões é desenvolvido ao longo do texto.'),
  ('ab000000-0000-4000-8000-000000000204'::uuid, 'aa000000-0000-4000-8000-000000000002'::uuid, 4, 'D', 'nenhuma das expressões utilizadas estabelece relação coerente com o contexto.'),
  ('ab000000-0000-4000-8000-000000000205'::uuid, 'aa000000-0000-4000-8000-000000000002'::uuid, 5, 'E', 'ambas as expressões explicam perfeitamente o raciocínio exposto no 1º parágrafo.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q3 - lingua-portuguesa (Interpretação de texto) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000003'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Interpretação de texto',
  'FCC',
  2009,
  3,
  'Considere as afirmativas seguintes:
I. O 1º parágrafo constitui uma denúncia da superficialidade resultante da rapidez na divulgação dos fatos.
II. No 2º parágrafo aponta-se o predomínio da exterioridade e da exposição pública nas relações sociais.
III. O 3º parágrafo apresenta-se como um desdobramento do que foi exposto nos dois primeiros. Está correto o que se afirma em',
  'Na sociedade tecnológica se desfaz a noção de espaço, pois, graças à rapidez das informações, o tempo real exerce tirania sobre o espaço real: o mundo está em cada local. Assumem relevo o imediatismo e a interatividade, em razão de que na civilização da pressa não há lugar para a meditação, para a vivência do hábito da leitura e da análise da realidade, para o aprofundamento de dúvidas existenciais.

O habitante do tempo, e não mais do espaço, vive o desenraizamento: está a todo o tempo em toda parte. Como destinatário de completas informações sobre o acontecido a cada instante, não mais se permitem ao homem o silêncio, o recolhimento, a reflexão, a intimidade. Na época do Orkut e do YouTube se torna público o privado e ocorre a rápida obsolescência do up to date*. A sociedade torna-se histérica à procura do novo que satisfaça, sôfrega na procura de emoções que não sejam virtuais, por meios virtuais.

Dentro dessa atmosfera, as relações interpessoais fundam-se apenas na possibilidade de o outro satisfazer necessidades sensíveis. O outro se torna um objeto e logo cada qual vira também objeto do outro, com perda do recíproco respeito. Este quadro moral levou a duas situações dramáticas: o gosto do mal e o mau gosto.

O gosto do mal consiste na busca crescente de registros na internet de filmes sobre sevícias, torturas e até assassinatos reais, efetivamente ocorridos, muitas vezes só para serem divulgados. O horror vira espetáculo. Hoje se multiplicam as filmagens ou fotografias com celular de cenas de brutalidade contra as pessoas, para puro e simples divertimento.

De outra parte, os meios de comunicação, na busca desenfreada de audiência, recorrem a programações que satisfaçam mais facilmente os instintos do telespectador. Os índices de audiência passam a ser a régua pela qual se faz o juízo positivo ou negativo de um programa televisivo. Rompem-se, na conquista de índices de popularidade, as fronteiras da ética. Instala-se o império do mau gosto.

O gosto do mal e o mau gosto são igualmente sinais dos tempos, caracterizados pela decomposição dos valores da pessoa humana, portadora de dignidade só realizável se fixados limites intransponíveis de respeito a si próprio e ao próximo, de preservação da privacidade e de vivência da solidariedade na comunhão social. O grande desafio de hoje é de ordem ética: construir uma vida em que o outro não valha apenas por satisfazer necessidades sensíveis. *up to date = em dia, atualizado. (Miguel Reale Junior. O Estado de S.Paulo, A2 Espaço Aberto, 2 de fevereiro de 2008, com adaptações)',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000000301'::uuid, 'aa000000-0000-4000-8000-000000000003'::uuid, 1, 'A', 'II, apenas.'),
  ('ab000000-0000-4000-8000-000000000302'::uuid, 'aa000000-0000-4000-8000-000000000003'::uuid, 2, 'B', 'I e II, apenas.'),
  ('ab000000-0000-4000-8000-000000000303'::uuid, 'aa000000-0000-4000-8000-000000000003'::uuid, 3, 'C', 'II e III, apenas.'),
  ('ab000000-0000-4000-8000-000000000304'::uuid, 'aa000000-0000-4000-8000-000000000003'::uuid, 4, 'D', 'I e III, apenas.'),
  ('ab000000-0000-4000-8000-000000000305'::uuid, 'aa000000-0000-4000-8000-000000000003'::uuid, 5, 'E', 'I, II e III.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q4 - lingua-portuguesa (Interpretação de texto) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000004'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Interpretação de texto',
  'FCC',
  2009,
  4,
  'O grande desafio referido no final do texto consiste, em suma, na',
  'Na sociedade tecnológica se desfaz a noção de espaço, pois, graças à rapidez das informações, o tempo real exerce tirania sobre o espaço real: o mundo está em cada local. Assumem relevo o imediatismo e a interatividade, em razão de que na civilização da pressa não há lugar para a meditação, para a vivência do hábito da leitura e da análise da realidade, para o aprofundamento de dúvidas existenciais.

O habitante do tempo, e não mais do espaço, vive o desenraizamento: está a todo o tempo em toda parte. Como destinatário de completas informações sobre o acontecido a cada instante, não mais se permitem ao homem o silêncio, o recolhimento, a reflexão, a intimidade. Na época do Orkut e do YouTube se torna público o privado e ocorre a rápida obsolescência do up to date*. A sociedade torna-se histérica à procura do novo que satisfaça, sôfrega na procura de emoções que não sejam virtuais, por meios virtuais.

Dentro dessa atmosfera, as relações interpessoais fundam-se apenas na possibilidade de o outro satisfazer necessidades sensíveis. O outro se torna um objeto e logo cada qual vira também objeto do outro, com perda do recíproco respeito. Este quadro moral levou a duas situações dramáticas: o gosto do mal e o mau gosto.

O gosto do mal consiste na busca crescente de registros na internet de filmes sobre sevícias, torturas e até assassinatos reais, efetivamente ocorridos, muitas vezes só para serem divulgados. O horror vira espetáculo. Hoje se multiplicam as filmagens ou fotografias com celular de cenas de brutalidade contra as pessoas, para puro e simples divertimento.

De outra parte, os meios de comunicação, na busca desenfreada de audiência, recorrem a programações que satisfaçam mais facilmente os instintos do telespectador. Os índices de audiência passam a ser a régua pela qual se faz o juízo positivo ou negativo de um programa televisivo. Rompem-se, na conquista de índices de popularidade, as fronteiras da ética. Instala-se o império do mau gosto.

O gosto do mal e o mau gosto são igualmente sinais dos tempos, caracterizados pela decomposição dos valores da pessoa humana, portadora de dignidade só realizável se fixados limites intransponíveis de respeito a si próprio e ao próximo, de preservação da privacidade e de vivência da solidariedade na comunhão social. O grande desafio de hoje é de ordem ética: construir uma vida em que o outro não valha apenas por satisfazer necessidades sensíveis. *up to date = em dia, atualizado. (Miguel Reale Junior. O Estado de S.Paulo, A2 Espaço Aberto, 2 de fevereiro de 2008, com adaptações)',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000000401'::uuid, 'aa000000-0000-4000-8000-000000000004'::uuid, 1, 'A', 'aceitação de que os inúmeros recursos oferecidos pela tecnologia possam despertar com eficácia a atenção do público.'),
  ('ab000000-0000-4000-8000-000000000402'::uuid, 'aa000000-0000-4000-8000-000000000004'::uuid, 2, 'B', 'revalorização da dignidade das pessoas em uma sociedade marcada pelo imediatismo e até mesmo pela inconsequência.'),
  ('ab000000-0000-4000-8000-000000000403'::uuid, 'aa000000-0000-4000-8000-000000000004'::uuid, 3, 'C', 'divulgação pela mídia de programações que possam realmente divertir um público cada vez maior, sejam elas positivas, sejam negativas.'),
  ('ab000000-0000-4000-8000-000000000404'::uuid, 'aa000000-0000-4000-8000-000000000004'::uuid, 4, 'D', 'transformação em espetáculos virtuais, com os recursos tecnológicos acessíveis à televisão, dos fatos verdadeiramente ocorridos.'),
  ('ab000000-0000-4000-8000-000000000405'::uuid, 'aa000000-0000-4000-8000-000000000004'::uuid, 5, 'E', 'percepção de que o mundo globalizado tem tornado cada vez mais difícil o acompanhamento do que ocorre diariamente.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q5 - lingua-portuguesa (Interpretação de texto) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000005'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Interpretação de texto',
  'FCC',
  2009,
  5,
  'A sociedade torna-se histérica à procura do novo que satisfaça. (linhas 15 a 17) O sentido da afirmativa acima está corretamente reproduzido, com outras palavras, em:',
  'Na sociedade tecnológica se desfaz a noção de espaço, pois, graças à rapidez das informações, o tempo real exerce tirania sobre o espaço real: o mundo está em cada local. Assumem relevo o imediatismo e a interatividade, em razão de que na civilização da pressa não há lugar para a meditação, para a vivência do hábito da leitura e da análise da realidade, para o aprofundamento de dúvidas existenciais.

O habitante do tempo, e não mais do espaço, vive o desenraizamento: está a todo o tempo em toda parte. Como destinatário de completas informações sobre o acontecido a cada instante, não mais se permitem ao homem o silêncio, o recolhimento, a reflexão, a intimidade. Na época do Orkut e do YouTube se torna público o privado e ocorre a rápida obsolescência do up to date*. A sociedade torna-se histérica à procura do novo que satisfaça, sôfrega na procura de emoções que não sejam virtuais, por meios virtuais.

Dentro dessa atmosfera, as relações interpessoais fundam-se apenas na possibilidade de o outro satisfazer necessidades sensíveis. O outro se torna um objeto e logo cada qual vira também objeto do outro, com perda do recíproco respeito. Este quadro moral levou a duas situações dramáticas: o gosto do mal e o mau gosto.

O gosto do mal consiste na busca crescente de registros na internet de filmes sobre sevícias, torturas e até assassinatos reais, efetivamente ocorridos, muitas vezes só para serem divulgados. O horror vira espetáculo. Hoje se multiplicam as filmagens ou fotografias com celular de cenas de brutalidade contra as pessoas, para puro e simples divertimento.

De outra parte, os meios de comunicação, na busca desenfreada de audiência, recorrem a programações que satisfaçam mais facilmente os instintos do telespectador. Os índices de audiência passam a ser a régua pela qual se faz o juízo positivo ou negativo de um programa televisivo. Rompem-se, na conquista de índices de popularidade, as fronteiras da ética. Instala-se o império do mau gosto.

O gosto do mal e o mau gosto são igualmente sinais dos tempos, caracterizados pela decomposição dos valores da pessoa humana, portadora de dignidade só realizável se fixados limites intransponíveis de respeito a si próprio e ao próximo, de preservação da privacidade e de vivência da solidariedade na comunhão social. O grande desafio de hoje é de ordem ética: construir uma vida em que o outro não valha apenas por satisfazer necessidades sensíveis. *up to date = em dia, atualizado. (Miguel Reale Junior. O Estado de S.Paulo, A2 Espaço Aberto, 2 de fevereiro de 2008, com adaptações)',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000000501'::uuid, 'aa000000-0000-4000-8000-000000000005'::uuid, 1, 'A', 'Os fatos sociais, especialmente os mais recentes, são interpretados com a devida importância por um público curioso.'),
  ('ab000000-0000-4000-8000-000000000502'::uuid, 'aa000000-0000-4000-8000-000000000005'::uuid, 2, 'B', 'Há uma curiosidade generalizada por tudo aquilo que possa ter significado real para os espectadores.'),
  ('ab000000-0000-4000-8000-000000000503'::uuid, 'aa000000-0000-4000-8000-000000000005'::uuid, 3, 'C', 'As pessoas manifestam ânsia incontida por novidades que correspondam a seus desejos.'),
  ('ab000000-0000-4000-8000-000000000504'::uuid, 'aa000000-0000-4000-8000-000000000005'::uuid, 4, 'D', 'É quase impossível a qualquer pessoa contentar-se com as novidades que acontecem a todo instante.'),
  ('ab000000-0000-4000-8000-000000000505'::uuid, 'aa000000-0000-4000-8000-000000000005'::uuid, 5, 'E', 'A acomodação no meio social surge a cada nova informação veiculada.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q6 - lingua-portuguesa (Semântica) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000006'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Semântica',
  'FCC',
  2009,
  6,
  'O segmento cujo sentido está reproduzido corretamente com outras palavras é:',
  'Na sociedade tecnológica se desfaz a noção de espaço, pois, graças à rapidez das informações, o tempo real exerce tirania sobre o espaço real: o mundo está em cada local. Assumem relevo o imediatismo e a interatividade, em razão de que na civilização da pressa não há lugar para a meditação, para a vivência do hábito da leitura e da análise da realidade, para o aprofundamento de dúvidas existenciais.

O habitante do tempo, e não mais do espaço, vive o desenraizamento: está a todo o tempo em toda parte. Como destinatário de completas informações sobre o acontecido a cada instante, não mais se permitem ao homem o silêncio, o recolhimento, a reflexão, a intimidade. Na época do Orkut e do YouTube se torna público o privado e ocorre a rápida obsolescência do up to date*. A sociedade torna-se histérica à procura do novo que satisfaça, sôfrega na procura de emoções que não sejam virtuais, por meios virtuais.

Dentro dessa atmosfera, as relações interpessoais fundam-se apenas na possibilidade de o outro satisfazer necessidades sensíveis. O outro se torna um objeto e logo cada qual vira também objeto do outro, com perda do recíproco respeito. Este quadro moral levou a duas situações dramáticas: o gosto do mal e o mau gosto.

O gosto do mal consiste na busca crescente de registros na internet de filmes sobre sevícias, torturas e até assassinatos reais, efetivamente ocorridos, muitas vezes só para serem divulgados. O horror vira espetáculo. Hoje se multiplicam as filmagens ou fotografias com celular de cenas de brutalidade contra as pessoas, para puro e simples divertimento.

De outra parte, os meios de comunicação, na busca desenfreada de audiência, recorrem a programações que satisfaçam mais facilmente os instintos do telespectador. Os índices de audiência passam a ser a régua pela qual se faz o juízo positivo ou negativo de um programa televisivo. Rompem-se, na conquista de índices de popularidade, as fronteiras da ética. Instala-se o império do mau gosto.

O gosto do mal e o mau gosto são igualmente sinais dos tempos, caracterizados pela decomposição dos valores da pessoa humana, portadora de dignidade só realizável se fixados limites intransponíveis de respeito a si próprio e ao próximo, de preservação da privacidade e de vivência da solidariedade na comunhão social. O grande desafio de hoje é de ordem ética: construir uma vida em que o outro não valha apenas por satisfazer necessidades sensíveis. *up to date = em dia, atualizado. (Miguel Reale Junior. O Estado de S.Paulo, A2 Espaço Aberto, 2 de fevereiro de 2008, com adaptações)',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000000601'::uuid, 'aa000000-0000-4000-8000-000000000006'::uuid, 1, 'A', 'exerce tirania sobre = recebe a influência de'),
  ('ab000000-0000-4000-8000-000000000602'::uuid, 'aa000000-0000-4000-8000-000000000006'::uuid, 2, 'B', 'aprofundamento das dúvidas existenciais = surgimento de questões não explicadas'),
  ('ab000000-0000-4000-8000-000000000603'::uuid, 'aa000000-0000-4000-8000-000000000006'::uuid, 3, 'C', 'vive o desenraizamento = não compreende o mundo'),
  ('ab000000-0000-4000-8000-000000000604'::uuid, 'aa000000-0000-4000-8000-000000000006'::uuid, 4, 'D', 'na busca desenfreada de audiência = para aumentar a qualquer preço o número de espectadores'),
  ('ab000000-0000-4000-8000-000000000605'::uuid, 'aa000000-0000-4000-8000-000000000006'::uuid, 5, 'E', 'de preservação da privacidade = tornando público o que deveria ser privativo')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q7 - lingua-portuguesa (Relações de sentido) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000007'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Relações de sentido',
  'FCC',
  2009,
  7,
  'Há noção de causa em:',
  'Na sociedade tecnológica se desfaz a noção de espaço, pois, graças à rapidez das informações, o tempo real exerce tirania sobre o espaço real: o mundo está em cada local. Assumem relevo o imediatismo e a interatividade, em razão de que na civilização da pressa não há lugar para a meditação, para a vivência do hábito da leitura e da análise da realidade, para o aprofundamento de dúvidas existenciais.

O habitante do tempo, e não mais do espaço, vive o desenraizamento: está a todo o tempo em toda parte. Como destinatário de completas informações sobre o acontecido a cada instante, não mais se permitem ao homem o silêncio, o recolhimento, a reflexão, a intimidade. Na época do Orkut e do YouTube se torna público o privado e ocorre a rápida obsolescência do up to date*. A sociedade torna-se histérica à procura do novo que satisfaça, sôfrega na procura de emoções que não sejam virtuais, por meios virtuais.

Dentro dessa atmosfera, as relações interpessoais fundam-se apenas na possibilidade de o outro satisfazer necessidades sensíveis. O outro se torna um objeto e logo cada qual vira também objeto do outro, com perda do recíproco respeito. Este quadro moral levou a duas situações dramáticas: o gosto do mal e o mau gosto.

O gosto do mal consiste na busca crescente de registros na internet de filmes sobre sevícias, torturas e até assassinatos reais, efetivamente ocorridos, muitas vezes só para serem divulgados. O horror vira espetáculo. Hoje se multiplicam as filmagens ou fotografias com celular de cenas de brutalidade contra as pessoas, para puro e simples divertimento.

De outra parte, os meios de comunicação, na busca desenfreada de audiência, recorrem a programações que satisfaçam mais facilmente os instintos do telespectador. Os índices de audiência passam a ser a régua pela qual se faz o juízo positivo ou negativo de um programa televisivo. Rompem-se, na conquista de índices de popularidade, as fronteiras da ética. Instala-se o império do mau gosto.

O gosto do mal e o mau gosto são igualmente sinais dos tempos, caracterizados pela decomposição dos valores da pessoa humana, portadora de dignidade só realizável se fixados limites intransponíveis de respeito a si próprio e ao próximo, de preservação da privacidade e de vivência da solidariedade na comunhão social. O grande desafio de hoje é de ordem ética: construir uma vida em que o outro não valha apenas por satisfazer necessidades sensíveis. *up to date = em dia, atualizado. (Miguel Reale Junior. O Estado de S.Paulo, A2 Espaço Aberto, 2 de fevereiro de 2008, com adaptações)',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000000701'::uuid, 'aa000000-0000-4000-8000-000000000007'::uuid, 1, 'A', '... graças à rapidez das informações (linha 2) .'),
  ('ab000000-0000-4000-8000-000000000702'::uuid, 'aa000000-0000-4000-8000-000000000007'::uuid, 2, 'B', '... as relações interpessoais fundam-se apenas na possibilidade... (linhas 19 e 20)'),
  ('ab000000-0000-4000-8000-000000000703'::uuid, 'aa000000-0000-4000-8000-000000000007'::uuid, 3, 'C', '... e logo cada qual vira também objeto do outro... (linhas 21 e 22)'),
  ('ab000000-0000-4000-8000-000000000704'::uuid, 'aa000000-0000-4000-8000-000000000007'::uuid, 4, 'D', '... caracterizados pela decomposição dos valores da pessoa humana... (linhas 40 e 41)'),
  ('ab000000-0000-4000-8000-000000000705'::uuid, 'aa000000-0000-4000-8000-000000000007'::uuid, 5, 'E', '... se fixados limites intransponíveis de respeito... (linhas 41 e 42)')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q8 - lingua-portuguesa (Concordância verbal) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000008'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Concordância verbal',
  'FCC',
  2009,
  8,
  'Passando para o plural o segmento grifado, o verbo que deverá permanecer no singular está em:',
  'Na sociedade tecnológica se desfaz a noção de espaço, pois, graças à rapidez das informações, o tempo real exerce tirania sobre o espaço real: o mundo está em cada local. Assumem relevo o imediatismo e a interatividade, em razão de que na civilização da pressa não há lugar para a meditação, para a vivência do hábito da leitura e da análise da realidade, para o aprofundamento de dúvidas existenciais.

O habitante do tempo, e não mais do espaço, vive o desenraizamento: está a todo o tempo em toda parte. Como destinatário de completas informações sobre o acontecido a cada instante, não mais se permitem ao homem o silêncio, o recolhimento, a reflexão, a intimidade. Na época do Orkut e do YouTube se torna público o privado e ocorre a rápida obsolescência do up to date*. A sociedade torna-se histérica à procura do novo que satisfaça, sôfrega na procura de emoções que não sejam virtuais, por meios virtuais.

Dentro dessa atmosfera, as relações interpessoais fundam-se apenas na possibilidade de o outro satisfazer necessidades sensíveis. O outro se torna um objeto e logo cada qual vira também objeto do outro, com perda do recíproco respeito. Este quadro moral levou a duas situações dramáticas: o gosto do mal e o mau gosto.

O gosto do mal consiste na busca crescente de registros na internet de filmes sobre sevícias, torturas e até assassinatos reais, efetivamente ocorridos, muitas vezes só para serem divulgados. O horror vira espetáculo. Hoje se multiplicam as filmagens ou fotografias com celular de cenas de brutalidade contra as pessoas, para puro e simples divertimento.

De outra parte, os meios de comunicação, na busca desenfreada de audiência, recorrem a programações que satisfaçam mais facilmente os instintos do telespectador. Os índices de audiência passam a ser a régua pela qual se faz o juízo positivo ou negativo de um programa televisivo. Rompem-se, na conquista de índices de popularidade, as fronteiras da ética. Instala-se o império do mau gosto.

O gosto do mal e o mau gosto são igualmente sinais dos tempos, caracterizados pela decomposição dos valores da pessoa humana, portadora de dignidade só realizável se fixados limites intransponíveis de respeito a si próprio e ao próximo, de preservação da privacidade e de vivência da solidariedade na comunhão social. O grande desafio de hoje é de ordem ética: construir uma vida em que o outro não valha apenas por satisfazer necessidades sensíveis. *up to date = em dia, atualizado. (Miguel Reale Junior. O Estado de S.Paulo, A2 Espaço Aberto, 2 de fevereiro de 2008, com adaptações)',
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  'O PDF destaca um trecho sublinhado/em negrito que não é preservado na extração de texto; confira a formatação no PDF original antes de aprovar.'
)
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000000801'::uuid, 'aa000000-0000-4000-8000-000000000008'::uuid, 1, 'A', '... se desfaz a noção de espaço...'),
  ('ab000000-0000-4000-8000-000000000802'::uuid, 'aa000000-0000-4000-8000-000000000008'::uuid, 2, 'B', '... não há lugar para a meditação...'),
  ('ab000000-0000-4000-8000-000000000803'::uuid, 'aa000000-0000-4000-8000-000000000008'::uuid, 3, 'C', '... à procura do novo que satisfaça...'),
  ('ab000000-0000-4000-8000-000000000804'::uuid, 'aa000000-0000-4000-8000-000000000008'::uuid, 4, 'D', 'Este quadro moral levou a duas situações dramáticas...'),
  ('ab000000-0000-4000-8000-000000000805'::uuid, 'aa000000-0000-4000-8000-000000000008'::uuid, 5, 'E', '... pela qual se faz o juízo positivo ou negativo...')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q9 - lingua-portuguesa (Tempos verbais) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000009'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Tempos verbais',
  'FCC',
  2009,
  9,
  '... construir uma vida em que o outro não valha apenas por satisfazer necessidades sensíveis. (linhas 45 e 46) O verbo que se encontra nos mesmos tempo e modo que os do grifado acima está na frase:',
  'Na sociedade tecnológica se desfaz a noção de espaço, pois, graças à rapidez das informações, o tempo real exerce tirania sobre o espaço real: o mundo está em cada local. Assumem relevo o imediatismo e a interatividade, em razão de que na civilização da pressa não há lugar para a meditação, para a vivência do hábito da leitura e da análise da realidade, para o aprofundamento de dúvidas existenciais.

O habitante do tempo, e não mais do espaço, vive o desenraizamento: está a todo o tempo em toda parte. Como destinatário de completas informações sobre o acontecido a cada instante, não mais se permitem ao homem o silêncio, o recolhimento, a reflexão, a intimidade. Na época do Orkut e do YouTube se torna público o privado e ocorre a rápida obsolescência do up to date*. A sociedade torna-se histérica à procura do novo que satisfaça, sôfrega na procura de emoções que não sejam virtuais, por meios virtuais.

Dentro dessa atmosfera, as relações interpessoais fundam-se apenas na possibilidade de o outro satisfazer necessidades sensíveis. O outro se torna um objeto e logo cada qual vira também objeto do outro, com perda do recíproco respeito. Este quadro moral levou a duas situações dramáticas: o gosto do mal e o mau gosto.

O gosto do mal consiste na busca crescente de registros na internet de filmes sobre sevícias, torturas e até assassinatos reais, efetivamente ocorridos, muitas vezes só para serem divulgados. O horror vira espetáculo. Hoje se multiplicam as filmagens ou fotografias com celular de cenas de brutalidade contra as pessoas, para puro e simples divertimento.

De outra parte, os meios de comunicação, na busca desenfreada de audiência, recorrem a programações que satisfaçam mais facilmente os instintos do telespectador. Os índices de audiência passam a ser a régua pela qual se faz o juízo positivo ou negativo de um programa televisivo. Rompem-se, na conquista de índices de popularidade, as fronteiras da ética. Instala-se o império do mau gosto.

O gosto do mal e o mau gosto são igualmente sinais dos tempos, caracterizados pela decomposição dos valores da pessoa humana, portadora de dignidade só realizável se fixados limites intransponíveis de respeito a si próprio e ao próximo, de preservação da privacidade e de vivência da solidariedade na comunhão social. O grande desafio de hoje é de ordem ética: construir uma vida em que o outro não valha apenas por satisfazer necessidades sensíveis. *up to date = em dia, atualizado. (Miguel Reale Junior. O Estado de S.Paulo, A2 Espaço Aberto, 2 de fevereiro de 2008, com adaptações)',
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  'O PDF destaca o verbo grifado com formatação que não é preservada na extração; confira no PDF original antes de aprovar.'
)
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000000901'::uuid, 'aa000000-0000-4000-8000-000000000009'::uuid, 1, 'A', '... o mundo está em cada local.'),
  ('ab000000-0000-4000-8000-000000000902'::uuid, 'aa000000-0000-4000-8000-000000000009'::uuid, 2, 'B', 'O outro se torna um objeto...'),
  ('ab000000-0000-4000-8000-000000000903'::uuid, 'aa000000-0000-4000-8000-000000000009'::uuid, 3, 'C', '... muitas vezes só para serem divulgados.'),
  ('ab000000-0000-4000-8000-000000000904'::uuid, 'aa000000-0000-4000-8000-000000000009'::uuid, 4, 'D', '... que satisfaçam mais facilmente os instintos do telespectador.'),
  ('ab000000-0000-4000-8000-000000000905'::uuid, 'aa000000-0000-4000-8000-000000000009'::uuid, 5, 'E', 'Os índices de audiência passam a ser a régua...')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q10 - lingua-portuguesa (Pontuação) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000010'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Pontuação',
  'FCC',
  2009,
  10,
  'Este quadro moral levou a duas situações dramáticas: o gosto do mal e o mau gosto. (linhas 23 e 24) O grande desafio de hoje é de ordem ética: construir uma vida em que o outro não valha apenas por satisfazer necessidades sensíveis. (linhas 44 a 46) Considerando-se o emprego dos dois-pontos nos períodos acima, é correto o que se afirma em:',
  'Na sociedade tecnológica se desfaz a noção de espaço, pois, graças à rapidez das informações, o tempo real exerce tirania sobre o espaço real: o mundo está em cada local. Assumem relevo o imediatismo e a interatividade, em razão de que na civilização da pressa não há lugar para a meditação, para a vivência do hábito da leitura e da análise da realidade, para o aprofundamento de dúvidas existenciais.

O habitante do tempo, e não mais do espaço, vive o desenraizamento: está a todo o tempo em toda parte. Como destinatário de completas informações sobre o acontecido a cada instante, não mais se permitem ao homem o silêncio, o recolhimento, a reflexão, a intimidade. Na época do Orkut e do YouTube se torna público o privado e ocorre a rápida obsolescência do up to date*. A sociedade torna-se histérica à procura do novo que satisfaça, sôfrega na procura de emoções que não sejam virtuais, por meios virtuais.

Dentro dessa atmosfera, as relações interpessoais fundam-se apenas na possibilidade de o outro satisfazer necessidades sensíveis. O outro se torna um objeto e logo cada qual vira também objeto do outro, com perda do recíproco respeito. Este quadro moral levou a duas situações dramáticas: o gosto do mal e o mau gosto.

O gosto do mal consiste na busca crescente de registros na internet de filmes sobre sevícias, torturas e até assassinatos reais, efetivamente ocorridos, muitas vezes só para serem divulgados. O horror vira espetáculo. Hoje se multiplicam as filmagens ou fotografias com celular de cenas de brutalidade contra as pessoas, para puro e simples divertimento.

De outra parte, os meios de comunicação, na busca desenfreada de audiência, recorrem a programações que satisfaçam mais facilmente os instintos do telespectador. Os índices de audiência passam a ser a régua pela qual se faz o juízo positivo ou negativo de um programa televisivo. Rompem-se, na conquista de índices de popularidade, as fronteiras da ética. Instala-se o império do mau gosto.

O gosto do mal e o mau gosto são igualmente sinais dos tempos, caracterizados pela decomposição dos valores da pessoa humana, portadora de dignidade só realizável se fixados limites intransponíveis de respeito a si próprio e ao próximo, de preservação da privacidade e de vivência da solidariedade na comunhão social. O grande desafio de hoje é de ordem ética: construir uma vida em que o outro não valha apenas por satisfazer necessidades sensíveis. *up to date = em dia, atualizado. (Miguel Reale Junior. O Estado de S.Paulo, A2 Espaço Aberto, 2 de fevereiro de 2008, com adaptações)',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000001001'::uuid, 'aa000000-0000-4000-8000-000000000010'::uuid, 1, 'A', 'Os dois-pontos introduzem segmentos de sentido enumerativo e conclusivo, respectivamente, assinalando uma pausa maior em cada um deles.'),
  ('ab000000-0000-4000-8000-000000001002'::uuid, 'aa000000-0000-4000-8000-000000000010'::uuid, 2, 'B', 'Os segmentos introduzidos pelos dois-pontos apresentam sentido idêntico, de realce.'),
  ('ab000000-0000-4000-8000-000000001003'::uuid, 'aa000000-0000-4000-8000-000000000010'::uuid, 3, 'C', 'Os sinais marcam a presença de afirmativas redundantes no contexto, mas que reforçam a opinião do autor.'),
  ('ab000000-0000-4000-8000-000000001004'::uuid, 'aa000000-0000-4000-8000-000000000010'::uuid, 4, 'D', 'Os dois-pontos indicam a interferência de um novo interlocutor no contexto, representando o diálogo com o leitor.'),
  ('ab000000-0000-4000-8000-000000001005'::uuid, 'aa000000-0000-4000-8000-000000000010'::uuid, 5, 'E', 'Os dois segmentos introduzidos pelos dois-pontos são inteiramente dispensáveis, pois seu sentido está exposto com clareza nas afirmativas anteriores a eles. Atenção: As questões de números 11 a 19 baseiam-se no texto apresentado abaixo. 5 10 15 20 25 30 35 40 Alguns personagens históricos se tornaram conhecidos por terem ouvidos de pedra. Os presidentes americanos Ulysses Grant e Theodore Roosevelt, e o guerrilheiro argentino Che Guevara fazem parte desse grupo, assim como o romancista russo Vladimir Nabokov, que registrou: “A música me afeta como uma sucessão arbitrária de sons mais ou menos irritantes.” Por muito tempo, eles foram considerados exemplos da surdez para tons, uma insensibilidade relativa para a música que se estima estar presente em 5% da população. Para a maioria das pessoas, é difícil conceber uma situação como essa. A música carrega memórias e emoções e está profundamente entranhada em nossa experiência íntima. Mais do que isso. Nenhuma cultura conhecida foi desprovida de música, e alguns dos artefatos mais antigos encontrados em sítios arqueológicos são flautas e tambores. Ao nascer, os bebês já distinguem escalas musicais, preferem a harmonia à dissonância e são capazes de reconhecer canções. Seu cérebro está pronto para decifrar musicalmente o mundo. Diversos estudos recentes demonstram como o cérebro é esculpido pela música. Descobertas a esse respeito levaram alguns a sugerir que expor crianças pequenas à música clássica lhes daria uma vantagem intelectual, mas essa ideia não é corroborada pela neurociência. As mudanças causadas pela música são específicas e talvez se deem à custa de outras funções cerebrais. Ouvir Mozart na infância certamente ajuda a ouvir Mozart na idade adulta − mas não traz necessariamente outros ganhos cognitivos. O que esses estudos ressaltam é a plasticidade do cérebro e como ele é moldado pela experiência individual. Outra pesquisa aponta que crianças chinesas têm mais chance de adquirir ouvido absoluto, que identifica automaticamente a altura de qualquer nota. Não pela raça, mas porque crescem ouvindo chinês, língua com grandes alterações tonais. Um enigma desvendado é a razão fisiológica dos prazeres causados pela música. Experiências permitem concluir que os aspectos agradáveis e estimulantes da audição musical parecem ser resultado do aumento de dopamina no cérebro e da contribuição do cerebelo na regulação das emoções. A música é uma forma de melhorar o ânimo das pessoas e agora os pesquisadores acreditam saber por quê. (Adaptado de Carlos Graieb. Veja, 26 de setembro de 2007, p. 103-105)')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q11 - lingua-portuguesa (Interpretação de texto) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000011'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Interpretação de texto',
  'FCC',
  2009,
  11,
  'Mais do que isso. (linha 14) A afirmativa acima significa, no contexto, que',
  'Alguns personagens históricos se tornaram conhecidos por terem ouvidos de pedra. Os presidentes americanos Ulysses Grant e Theodore Roosevelt, e o guerrilheiro argentino Che Guevara fazem parte desse grupo, assim como o romancista russo Vladimir Nabokov, que registrou: “A música me afeta como uma sucessão arbitrária de sons mais ou menos irritantes.” Por muito tempo, eles foram considerados exemplos da surdez para tons, uma insensibilidade relativa para a música que se estima estar presente em 5% da população.

Para a maioria das pessoas, é difícil conceber uma situação como essa. A música carrega memórias e emoções e está profundamente entranhada em nossa experiência íntima. Mais do que isso. Nenhuma cultura conhecida foi desprovida de música, e alguns dos artefatos mais antigos encontrados em sítios arqueológicos são flautas e tambores. Ao nascer, os bebês já distinguem escalas musicais, preferem a harmonia à dissonância e são capazes de reconhecer canções. Seu cérebro está pronto para decifrar musicalmente o mundo.

Diversos estudos recentes demonstram como o cérebro é esculpido pela música. Descobertas a esse respeito levaram alguns a sugerir que expor crianças pequenas à música clássica lhes daria uma vantagem intelectual, mas essa ideia não é corroborada pela neurociência. As mudanças causadas pela música são específicas e talvez se deem à custa de outras funções cerebrais. Ouvir Mozart na infância certamente ajuda a ouvir Mozart na idade adulta − mas não traz necessariamente outros ganhos cognitivos. O que esses estudos ressaltam é a plasticidade do cérebro e como ele é moldado pela experiência individual. Outra pesquisa aponta que crianças chinesas têm mais chance de adquirir ouvido absoluto, que identifica automaticamente a altura de qualquer nota. Não pela raça, mas porque crescem ouvindo chinês, língua com grandes alterações tonais.

Um enigma desvendado é a razão fisiológica dos prazeres causados pela música. Experiências permitem concluir que os aspectos agradáveis e estimulantes da audição musical parecem ser resultado do aumento de dopamina no cérebro e da contribuição do cerebelo na regulação das emoções. A música é uma forma de melhorar o ânimo das pessoas e agora os pesquisadores acreditam saber por quê. (Adaptado de Carlos Graieb. Veja, 26 de setembro de 2007, p. 103-105)',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000001101'::uuid, 'aa000000-0000-4000-8000-000000000011'::uuid, 1, 'A', 'os seres humanos são perfeitamente capazes de ouvir e reconhecer os sons musicais.'),
  ('ab000000-0000-4000-8000-000000001102'::uuid, 'aa000000-0000-4000-8000-000000000011'::uuid, 2, 'B', 'a música não é somente expressão de sentimentos pessoais, pois faz parte da história da humanidade.'),
  ('ab000000-0000-4000-8000-000000001103'::uuid, 'aa000000-0000-4000-8000-000000000011'::uuid, 3, 'C', 'o desenvolvimento da arte, em especial da música, foi garantia do processo evolutivo do homem.'),
  ('ab000000-0000-4000-8000-000000001104'::uuid, 'aa000000-0000-4000-8000-000000000011'::uuid, 4, 'D', 'um número bem maior de pessoas, além do previsto por pesquisadores, é incapaz de reconhecer os sons musicais.'),
  ('ab000000-0000-4000-8000-000000001105'::uuid, 'aa000000-0000-4000-8000-000000000011'::uuid, 5, 'E', 'o gosto pela música deve ser reconhecido unicamente como uma experiência bastante pessoal e íntima.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q12 - lingua-portuguesa (Interpretação de texto) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000012'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Interpretação de texto',
  'FCC',
  2009,
  12,
  'Seu cérebro está pronto para decifrar musicalmente o mundo. (linhas 19 e 20) É correto concluir da afirmativa acima que',
  'Alguns personagens históricos se tornaram conhecidos por terem ouvidos de pedra. Os presidentes americanos Ulysses Grant e Theodore Roosevelt, e o guerrilheiro argentino Che Guevara fazem parte desse grupo, assim como o romancista russo Vladimir Nabokov, que registrou: “A música me afeta como uma sucessão arbitrária de sons mais ou menos irritantes.” Por muito tempo, eles foram considerados exemplos da surdez para tons, uma insensibilidade relativa para a música que se estima estar presente em 5% da população.

Para a maioria das pessoas, é difícil conceber uma situação como essa. A música carrega memórias e emoções e está profundamente entranhada em nossa experiência íntima. Mais do que isso. Nenhuma cultura conhecida foi desprovida de música, e alguns dos artefatos mais antigos encontrados em sítios arqueológicos são flautas e tambores. Ao nascer, os bebês já distinguem escalas musicais, preferem a harmonia à dissonância e são capazes de reconhecer canções. Seu cérebro está pronto para decifrar musicalmente o mundo.

Diversos estudos recentes demonstram como o cérebro é esculpido pela música. Descobertas a esse respeito levaram alguns a sugerir que expor crianças pequenas à música clássica lhes daria uma vantagem intelectual, mas essa ideia não é corroborada pela neurociência. As mudanças causadas pela música são específicas e talvez se deem à custa de outras funções cerebrais. Ouvir Mozart na infância certamente ajuda a ouvir Mozart na idade adulta − mas não traz necessariamente outros ganhos cognitivos. O que esses estudos ressaltam é a plasticidade do cérebro e como ele é moldado pela experiência individual. Outra pesquisa aponta que crianças chinesas têm mais chance de adquirir ouvido absoluto, que identifica automaticamente a altura de qualquer nota. Não pela raça, mas porque crescem ouvindo chinês, língua com grandes alterações tonais.

Um enigma desvendado é a razão fisiológica dos prazeres causados pela música. Experiências permitem concluir que os aspectos agradáveis e estimulantes da audição musical parecem ser resultado do aumento de dopamina no cérebro e da contribuição do cerebelo na regulação das emoções. A música é uma forma de melhorar o ânimo das pessoas e agora os pesquisadores acreditam saber por quê. (Adaptado de Carlos Graieb. Veja, 26 de setembro de 2007, p. 103-105)',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000001201'::uuid, 'aa000000-0000-4000-8000-000000000012'::uuid, 1, 'A', 'o gosto particular pela audição de obras musicais de diferentes compositores se instala já desde o berço.'),
  ('ab000000-0000-4000-8000-000000001202'::uuid, 'aa000000-0000-4000-8000-000000000012'::uuid, 2, 'B', 'a comunicação com bebês é bastante facilitada com o uso de canções entoadas pelos adultos.'),
  ('ab000000-0000-4000-8000-000000001203'::uuid, 'aa000000-0000-4000-8000-000000000012'::uuid, 3, 'C', 'a ausência da música não impede o desenvolvimento pleno do cérebro do ser humano.'),
  ('ab000000-0000-4000-8000-000000001204'::uuid, 'aa000000-0000-4000-8000-000000000012'::uuid, 4, 'D', 'até mesmo os bebês conseguem reconhecer sons de tambores e de flautas, desde seu nascimento.'),
  ('ab000000-0000-4000-8000-000000001205'::uuid, 'aa000000-0000-4000-8000-000000000012'::uuid, 5, 'E', 'a percepção musical dos bebês resulta de todo um processo evolutivo do ser humano.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q13 - lingua-portuguesa (Figuras de linguagem) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000013'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Figuras de linguagem',
  'FCC',
  2009,
  13,
  'O sentido de por terem ouvidos de pedra (linha 2), reaparece em:',
  'Alguns personagens históricos se tornaram conhecidos por terem ouvidos de pedra. Os presidentes americanos Ulysses Grant e Theodore Roosevelt, e o guerrilheiro argentino Che Guevara fazem parte desse grupo, assim como o romancista russo Vladimir Nabokov, que registrou: “A música me afeta como uma sucessão arbitrária de sons mais ou menos irritantes.” Por muito tempo, eles foram considerados exemplos da surdez para tons, uma insensibilidade relativa para a música que se estima estar presente em 5% da população.

Para a maioria das pessoas, é difícil conceber uma situação como essa. A música carrega memórias e emoções e está profundamente entranhada em nossa experiência íntima. Mais do que isso. Nenhuma cultura conhecida foi desprovida de música, e alguns dos artefatos mais antigos encontrados em sítios arqueológicos são flautas e tambores. Ao nascer, os bebês já distinguem escalas musicais, preferem a harmonia à dissonância e são capazes de reconhecer canções. Seu cérebro está pronto para decifrar musicalmente o mundo.

Diversos estudos recentes demonstram como o cérebro é esculpido pela música. Descobertas a esse respeito levaram alguns a sugerir que expor crianças pequenas à música clássica lhes daria uma vantagem intelectual, mas essa ideia não é corroborada pela neurociência. As mudanças causadas pela música são específicas e talvez se deem à custa de outras funções cerebrais. Ouvir Mozart na infância certamente ajuda a ouvir Mozart na idade adulta − mas não traz necessariamente outros ganhos cognitivos. O que esses estudos ressaltam é a plasticidade do cérebro e como ele é moldado pela experiência individual. Outra pesquisa aponta que crianças chinesas têm mais chance de adquirir ouvido absoluto, que identifica automaticamente a altura de qualquer nota. Não pela raça, mas porque crescem ouvindo chinês, língua com grandes alterações tonais.

Um enigma desvendado é a razão fisiológica dos prazeres causados pela música. Experiências permitem concluir que os aspectos agradáveis e estimulantes da audição musical parecem ser resultado do aumento de dopamina no cérebro e da contribuição do cerebelo na regulação das emoções. A música é uma forma de melhorar o ânimo das pessoas e agora os pesquisadores acreditam saber por quê. (Adaptado de Carlos Graieb. Veja, 26 de setembro de 2007, p. 103-105)',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000001301'::uuid, 'aa000000-0000-4000-8000-000000000013'::uuid, 1, 'A', '... eles foram considerados exemplos da surdez para tons...'),
  ('ab000000-0000-4000-8000-000000001302'::uuid, 'aa000000-0000-4000-8000-000000000013'::uuid, 2, 'B', '... preferem a harmonia à dissonância...'),
  ('ab000000-0000-4000-8000-000000001303'::uuid, 'aa000000-0000-4000-8000-000000000013'::uuid, 3, 'C', '... e talvez se deem à custa de outras funções cerebrais.'),
  ('ab000000-0000-4000-8000-000000001304'::uuid, 'aa000000-0000-4000-8000-000000000013'::uuid, 4, 'D', '... mas não traz necessariamente outros ganhos cognitivos.'),
  ('ab000000-0000-4000-8000-000000001305'::uuid, 'aa000000-0000-4000-8000-000000000013'::uuid, 5, 'E', '... mas porque crescem ouvindo chinês...')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q14 - lingua-portuguesa (Pontuação) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000014'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Pontuação',
  'FCC',
  2009,
  14,
  'O emprego das aspas, no 1º parágrafo, assinala',
  'Alguns personagens históricos se tornaram conhecidos por terem ouvidos de pedra. Os presidentes americanos Ulysses Grant e Theodore Roosevelt, e o guerrilheiro argentino Che Guevara fazem parte desse grupo, assim como o romancista russo Vladimir Nabokov, que registrou: “A música me afeta como uma sucessão arbitrária de sons mais ou menos irritantes.” Por muito tempo, eles foram considerados exemplos da surdez para tons, uma insensibilidade relativa para a música que se estima estar presente em 5% da população.

Para a maioria das pessoas, é difícil conceber uma situação como essa. A música carrega memórias e emoções e está profundamente entranhada em nossa experiência íntima. Mais do que isso. Nenhuma cultura conhecida foi desprovida de música, e alguns dos artefatos mais antigos encontrados em sítios arqueológicos são flautas e tambores. Ao nascer, os bebês já distinguem escalas musicais, preferem a harmonia à dissonância e são capazes de reconhecer canções. Seu cérebro está pronto para decifrar musicalmente o mundo.

Diversos estudos recentes demonstram como o cérebro é esculpido pela música. Descobertas a esse respeito levaram alguns a sugerir que expor crianças pequenas à música clássica lhes daria uma vantagem intelectual, mas essa ideia não é corroborada pela neurociência. As mudanças causadas pela música são específicas e talvez se deem à custa de outras funções cerebrais. Ouvir Mozart na infância certamente ajuda a ouvir Mozart na idade adulta − mas não traz necessariamente outros ganhos cognitivos. O que esses estudos ressaltam é a plasticidade do cérebro e como ele é moldado pela experiência individual. Outra pesquisa aponta que crianças chinesas têm mais chance de adquirir ouvido absoluto, que identifica automaticamente a altura de qualquer nota. Não pela raça, mas porque crescem ouvindo chinês, língua com grandes alterações tonais.

Um enigma desvendado é a razão fisiológica dos prazeres causados pela música. Experiências permitem concluir que os aspectos agradáveis e estimulantes da audição musical parecem ser resultado do aumento de dopamina no cérebro e da contribuição do cerebelo na regulação das emoções. A música é uma forma de melhorar o ânimo das pessoas e agora os pesquisadores acreditam saber por quê. (Adaptado de Carlos Graieb. Veja, 26 de setembro de 2007, p. 103-105)',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000001401'::uuid, 'aa000000-0000-4000-8000-000000000014'::uuid, 1, 'A', 'presença de frase cujo sentido é desnecessário no contexto.'),
  ('ab000000-0000-4000-8000-000000001402'::uuid, 'aa000000-0000-4000-8000-000000000014'::uuid, 2, 'B', 'síntese importante do que vem sendo exposto desde o início.'),
  ('ab000000-0000-4000-8000-000000001403'::uuid, 'aa000000-0000-4000-8000-000000000014'::uuid, 3, 'C', 'reprodução fiel das palavras do escritor citado.'),
  ('ab000000-0000-4000-8000-000000001404'::uuid, 'aa000000-0000-4000-8000-000000000014'::uuid, 4, 'D', 'diálogo entre as personagens citadas no parágrafo.'),
  ('ab000000-0000-4000-8000-000000001405'::uuid, 'aa000000-0000-4000-8000-000000000014'::uuid, 5, 'E', 'emprego de palavras e expressões oriundas de outro idioma.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q15 - lingua-portuguesa (Regência verbal) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000015'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Regência verbal',
  'FCC',
  2009,
  15,
  '... que expor crianças pequenas à música clássica... (linhas 23 e 24) Considerando-se a regência verbal, o mesmo tipo de construção está em:',
  'Alguns personagens históricos se tornaram conhecidos por terem ouvidos de pedra. Os presidentes americanos Ulysses Grant e Theodore Roosevelt, e o guerrilheiro argentino Che Guevara fazem parte desse grupo, assim como o romancista russo Vladimir Nabokov, que registrou: “A música me afeta como uma sucessão arbitrária de sons mais ou menos irritantes.” Por muito tempo, eles foram considerados exemplos da surdez para tons, uma insensibilidade relativa para a música que se estima estar presente em 5% da população.

Para a maioria das pessoas, é difícil conceber uma situação como essa. A música carrega memórias e emoções e está profundamente entranhada em nossa experiência íntima. Mais do que isso. Nenhuma cultura conhecida foi desprovida de música, e alguns dos artefatos mais antigos encontrados em sítios arqueológicos são flautas e tambores. Ao nascer, os bebês já distinguem escalas musicais, preferem a harmonia à dissonância e são capazes de reconhecer canções. Seu cérebro está pronto para decifrar musicalmente o mundo.

Diversos estudos recentes demonstram como o cérebro é esculpido pela música. Descobertas a esse respeito levaram alguns a sugerir que expor crianças pequenas à música clássica lhes daria uma vantagem intelectual, mas essa ideia não é corroborada pela neurociência. As mudanças causadas pela música são específicas e talvez se deem à custa de outras funções cerebrais. Ouvir Mozart na infância certamente ajuda a ouvir Mozart na idade adulta − mas não traz necessariamente outros ganhos cognitivos. O que esses estudos ressaltam é a plasticidade do cérebro e como ele é moldado pela experiência individual. Outra pesquisa aponta que crianças chinesas têm mais chance de adquirir ouvido absoluto, que identifica automaticamente a altura de qualquer nota. Não pela raça, mas porque crescem ouvindo chinês, língua com grandes alterações tonais.

Um enigma desvendado é a razão fisiológica dos prazeres causados pela música. Experiências permitem concluir que os aspectos agradáveis e estimulantes da audição musical parecem ser resultado do aumento de dopamina no cérebro e da contribuição do cerebelo na regulação das emoções. A música é uma forma de melhorar o ânimo das pessoas e agora os pesquisadores acreditam saber por quê. (Adaptado de Carlos Graieb. Veja, 26 de setembro de 2007, p. 103-105)',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000001501'::uuid, 'aa000000-0000-4000-8000-000000000015'::uuid, 1, 'A', '... fazem parte desse grupo...'),
  ('ab000000-0000-4000-8000-000000001502'::uuid, 'aa000000-0000-4000-8000-000000000015'::uuid, 2, 'B', '... e está profundamente entranhada em nossa experiência íntima.'),
  ('ab000000-0000-4000-8000-000000001503'::uuid, 'aa000000-0000-4000-8000-000000000015'::uuid, 3, 'C', '... para decifrar musicalmente o mundo.'),
  ('ab000000-0000-4000-8000-000000001504'::uuid, 'aa000000-0000-4000-8000-000000000015'::uuid, 4, 'D', '... lhes daria uma vantagem intelectual...'),
  ('ab000000-0000-4000-8000-000000001505'::uuid, 'aa000000-0000-4000-8000-000000000015'::uuid, 5, 'E', '... que identifica automaticamente a altura de qualquer nota.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q16 - lingua-portuguesa (Voz verbal) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000016'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Voz verbal',
  'FCC',
  2009,
  16,
  '... como o cérebro é esculpido pela música. (linhas 21 e 22) O verbo que admite o mesmo tipo de construção que o grifado acima está também grifado em:',
  'Alguns personagens históricos se tornaram conhecidos por terem ouvidos de pedra. Os presidentes americanos Ulysses Grant e Theodore Roosevelt, e o guerrilheiro argentino Che Guevara fazem parte desse grupo, assim como o romancista russo Vladimir Nabokov, que registrou: “A música me afeta como uma sucessão arbitrária de sons mais ou menos irritantes.” Por muito tempo, eles foram considerados exemplos da surdez para tons, uma insensibilidade relativa para a música que se estima estar presente em 5% da população.

Para a maioria das pessoas, é difícil conceber uma situação como essa. A música carrega memórias e emoções e está profundamente entranhada em nossa experiência íntima. Mais do que isso. Nenhuma cultura conhecida foi desprovida de música, e alguns dos artefatos mais antigos encontrados em sítios arqueológicos são flautas e tambores. Ao nascer, os bebês já distinguem escalas musicais, preferem a harmonia à dissonância e são capazes de reconhecer canções. Seu cérebro está pronto para decifrar musicalmente o mundo.

Diversos estudos recentes demonstram como o cérebro é esculpido pela música. Descobertas a esse respeito levaram alguns a sugerir que expor crianças pequenas à música clássica lhes daria uma vantagem intelectual, mas essa ideia não é corroborada pela neurociência. As mudanças causadas pela música são específicas e talvez se deem à custa de outras funções cerebrais. Ouvir Mozart na infância certamente ajuda a ouvir Mozart na idade adulta − mas não traz necessariamente outros ganhos cognitivos. O que esses estudos ressaltam é a plasticidade do cérebro e como ele é moldado pela experiência individual. Outra pesquisa aponta que crianças chinesas têm mais chance de adquirir ouvido absoluto, que identifica automaticamente a altura de qualquer nota. Não pela raça, mas porque crescem ouvindo chinês, língua com grandes alterações tonais.

Um enigma desvendado é a razão fisiológica dos prazeres causados pela música. Experiências permitem concluir que os aspectos agradáveis e estimulantes da audição musical parecem ser resultado do aumento de dopamina no cérebro e da contribuição do cerebelo na regulação das emoções. A música é uma forma de melhorar o ânimo das pessoas e agora os pesquisadores acreditam saber por quê. (Adaptado de Carlos Graieb. Veja, 26 de setembro de 2007, p. 103-105)',
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  'O PDF usa grifo/negrito que não é preservado na extração de texto; confira a formatação no PDF original antes de aprovar.'
)
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000001601'::uuid, 'aa000000-0000-4000-8000-000000000016'::uuid, 1, 'A', 'Somente uma pequena parte das pessoas não gosta de música.'),
  ('ab000000-0000-4000-8000-000000001602'::uuid, 'aa000000-0000-4000-8000-000000000016'::uuid, 2, 'B', 'Crianças reconhecem harmonia musical desde o nascimento.'),
  ('ab000000-0000-4000-8000-000000001603'::uuid, 'aa000000-0000-4000-8000-000000000016'::uuid, 3, 'C', 'Os sons de uma música permanecem na memória dos ouvintes.'),
  ('ab000000-0000-4000-8000-000000001604'::uuid, 'aa000000-0000-4000-8000-000000000016'::uuid, 4, 'D', 'Nem sempre o estudo da música resulta em diferenças relevantes.'),
  ('ab000000-0000-4000-8000-000000001605'::uuid, 'aa000000-0000-4000-8000-000000000016'::uuid, 5, 'E', 'O cérebro responde aos estímulos do mundo externo com incrível elasticidade.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q17 - lingua-portuguesa (Concordância verbal e nominal) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000017'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Concordância verbal e nominal',
  'FCC',
  2009,
  17,
  'A concordância verbal e nominal está inteiramente correta na frase:',
  'Alguns personagens históricos se tornaram conhecidos por terem ouvidos de pedra. Os presidentes americanos Ulysses Grant e Theodore Roosevelt, e o guerrilheiro argentino Che Guevara fazem parte desse grupo, assim como o romancista russo Vladimir Nabokov, que registrou: “A música me afeta como uma sucessão arbitrária de sons mais ou menos irritantes.” Por muito tempo, eles foram considerados exemplos da surdez para tons, uma insensibilidade relativa para a música que se estima estar presente em 5% da população.

Para a maioria das pessoas, é difícil conceber uma situação como essa. A música carrega memórias e emoções e está profundamente entranhada em nossa experiência íntima. Mais do que isso. Nenhuma cultura conhecida foi desprovida de música, e alguns dos artefatos mais antigos encontrados em sítios arqueológicos são flautas e tambores. Ao nascer, os bebês já distinguem escalas musicais, preferem a harmonia à dissonância e são capazes de reconhecer canções. Seu cérebro está pronto para decifrar musicalmente o mundo.

Diversos estudos recentes demonstram como o cérebro é esculpido pela música. Descobertas a esse respeito levaram alguns a sugerir que expor crianças pequenas à música clássica lhes daria uma vantagem intelectual, mas essa ideia não é corroborada pela neurociência. As mudanças causadas pela música são específicas e talvez se deem à custa de outras funções cerebrais. Ouvir Mozart na infância certamente ajuda a ouvir Mozart na idade adulta − mas não traz necessariamente outros ganhos cognitivos. O que esses estudos ressaltam é a plasticidade do cérebro e como ele é moldado pela experiência individual. Outra pesquisa aponta que crianças chinesas têm mais chance de adquirir ouvido absoluto, que identifica automaticamente a altura de qualquer nota. Não pela raça, mas porque crescem ouvindo chinês, língua com grandes alterações tonais.

Um enigma desvendado é a razão fisiológica dos prazeres causados pela música. Experiências permitem concluir que os aspectos agradáveis e estimulantes da audição musical parecem ser resultado do aumento de dopamina no cérebro e da contribuição do cerebelo na regulação das emoções. A música é uma forma de melhorar o ânimo das pessoas e agora os pesquisadores acreditam saber por quê. (Adaptado de Carlos Graieb. Veja, 26 de setembro de 2007, p. 103-105)',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000001701'::uuid, 'aa000000-0000-4000-8000-000000000017'::uuid, 1, 'A', 'Exames como a ressonância magnética permite localizar áreas cerebrais envolvido em funções elevadas como raciocínio, decisão moral e prazer estético.'),
  ('ab000000-0000-4000-8000-000000001702'::uuid, 'aa000000-0000-4000-8000-000000000017'::uuid, 2, 'B', 'O cérebro foi considerado por séculos a sede da razão, mas avanços recentes da neurociência abriu caminho para que se obtenha explicações sobre a criação artística.'),
  ('ab000000-0000-4000-8000-000000001703'::uuid, 'aa000000-0000-4000-8000-000000000017'::uuid, 3, 'C', 'Não é só os estudos de música que oferece vantagens no desenvolvimento do cérebro, porque importa também o tipo de aprendizado, voltado a um determinado instrumento.'),
  ('ab000000-0000-4000-8000-000000001704'::uuid, 'aa000000-0000-4000-8000-000000000017'::uuid, 4, 'D', 'Pesquisas recentes comprovaram que tratamentos realizados com uso de música mostra surpreendente resultado na recuperação do cérebro em casos de perda de memória.'),
  ('ab000000-0000-4000-8000-000000001705'::uuid, 'aa000000-0000-4000-8000-000000000017'::uuid, 5, 'E', 'Enquanto procuram compor uma teoria geral do cérebro, cientistas interessados em arte encontram respostas para questões antes formuladas por filósofos e críticos.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q18 - lingua-portuguesa (Ortografia) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000018'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Ortografia',
  'FCC',
  2009,
  18,
  'Todas as palavras estão escritas corretamente em:',
  'Alguns personagens históricos se tornaram conhecidos por terem ouvidos de pedra. Os presidentes americanos Ulysses Grant e Theodore Roosevelt, e o guerrilheiro argentino Che Guevara fazem parte desse grupo, assim como o romancista russo Vladimir Nabokov, que registrou: “A música me afeta como uma sucessão arbitrária de sons mais ou menos irritantes.” Por muito tempo, eles foram considerados exemplos da surdez para tons, uma insensibilidade relativa para a música que se estima estar presente em 5% da população.

Para a maioria das pessoas, é difícil conceber uma situação como essa. A música carrega memórias e emoções e está profundamente entranhada em nossa experiência íntima. Mais do que isso. Nenhuma cultura conhecida foi desprovida de música, e alguns dos artefatos mais antigos encontrados em sítios arqueológicos são flautas e tambores. Ao nascer, os bebês já distinguem escalas musicais, preferem a harmonia à dissonância e são capazes de reconhecer canções. Seu cérebro está pronto para decifrar musicalmente o mundo.

Diversos estudos recentes demonstram como o cérebro é esculpido pela música. Descobertas a esse respeito levaram alguns a sugerir que expor crianças pequenas à música clássica lhes daria uma vantagem intelectual, mas essa ideia não é corroborada pela neurociência. As mudanças causadas pela música são específicas e talvez se deem à custa de outras funções cerebrais. Ouvir Mozart na infância certamente ajuda a ouvir Mozart na idade adulta − mas não traz necessariamente outros ganhos cognitivos. O que esses estudos ressaltam é a plasticidade do cérebro e como ele é moldado pela experiência individual. Outra pesquisa aponta que crianças chinesas têm mais chance de adquirir ouvido absoluto, que identifica automaticamente a altura de qualquer nota. Não pela raça, mas porque crescem ouvindo chinês, língua com grandes alterações tonais.

Um enigma desvendado é a razão fisiológica dos prazeres causados pela música. Experiências permitem concluir que os aspectos agradáveis e estimulantes da audição musical parecem ser resultado do aumento de dopamina no cérebro e da contribuição do cerebelo na regulação das emoções. A música é uma forma de melhorar o ânimo das pessoas e agora os pesquisadores acreditam saber por quê. (Adaptado de Carlos Graieb. Veja, 26 de setembro de 2007, p. 103-105)',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000001801'::uuid, 'aa000000-0000-4000-8000-000000000018'::uuid, 1, 'A', 'O dezempenho musical depende não só de treino, mas também de uma disposição cerebral apta a capitar sons.'),
  ('ab000000-0000-4000-8000-000000001802'::uuid, 'aa000000-0000-4000-8000-000000000018'::uuid, 2, 'B', 'Em suas pesquisas, cientistas vizualisam uma espécie de orquestração do cérebro a partir da susseção de sons musicais.'),
  ('ab000000-0000-4000-8000-000000001803'::uuid, 'aa000000-0000-4000-8000-000000000018'::uuid, 3, 'C', 'O fascínio exercido pela música é explicado pelas conexões cerebrais que ativam as áreas envolvidas na sensação de prazer.'),
  ('ab000000-0000-4000-8000-000000001804'::uuid, 'aa000000-0000-4000-8000-000000000018'::uuid, 4, 'D', 'A assossiação entre pesquisas no campo da neurologia e refinados modelos de computador das redes de neurônios levou a descobertas sobre a produção artistica.'),
  ('ab000000-0000-4000-8000-000000001805'::uuid, 'aa000000-0000-4000-8000-000000000018'::uuid, 5, 'E', 'Algumas áreas do cérebro mostram atividade mais intença diante da beleza de quadros espostos numa galeria, enquanto outras preparam o corpo para fugir do grotesco.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q19 - lingua-portuguesa (Crase) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000019'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Crase',
  'FCC',
  2009,
  19,
  'Quem pensa nas artes como um produto do cérebro logo chega ...... outras questões. Darwin concluiu que a música teve importante papel na evolução, como uma ferramenta ...... mais no processo de seleção natural, porque ajudava ...... atrair o sexo oposto. As lacunas do trecho acima estão corretamente preenchidas, respectivamente, por',
  'Alguns personagens históricos se tornaram conhecidos por terem ouvidos de pedra. Os presidentes americanos Ulysses Grant e Theodore Roosevelt, e o guerrilheiro argentino Che Guevara fazem parte desse grupo, assim como o romancista russo Vladimir Nabokov, que registrou: “A música me afeta como uma sucessão arbitrária de sons mais ou menos irritantes.” Por muito tempo, eles foram considerados exemplos da surdez para tons, uma insensibilidade relativa para a música que se estima estar presente em 5% da população.

Para a maioria das pessoas, é difícil conceber uma situação como essa. A música carrega memórias e emoções e está profundamente entranhada em nossa experiência íntima. Mais do que isso. Nenhuma cultura conhecida foi desprovida de música, e alguns dos artefatos mais antigos encontrados em sítios arqueológicos são flautas e tambores. Ao nascer, os bebês já distinguem escalas musicais, preferem a harmonia à dissonância e são capazes de reconhecer canções. Seu cérebro está pronto para decifrar musicalmente o mundo.

Diversos estudos recentes demonstram como o cérebro é esculpido pela música. Descobertas a esse respeito levaram alguns a sugerir que expor crianças pequenas à música clássica lhes daria uma vantagem intelectual, mas essa ideia não é corroborada pela neurociência. As mudanças causadas pela música são específicas e talvez se deem à custa de outras funções cerebrais. Ouvir Mozart na infância certamente ajuda a ouvir Mozart na idade adulta − mas não traz necessariamente outros ganhos cognitivos. O que esses estudos ressaltam é a plasticidade do cérebro e como ele é moldado pela experiência individual. Outra pesquisa aponta que crianças chinesas têm mais chance de adquirir ouvido absoluto, que identifica automaticamente a altura de qualquer nota. Não pela raça, mas porque crescem ouvindo chinês, língua com grandes alterações tonais.

Um enigma desvendado é a razão fisiológica dos prazeres causados pela música. Experiências permitem concluir que os aspectos agradáveis e estimulantes da audição musical parecem ser resultado do aumento de dopamina no cérebro e da contribuição do cerebelo na regulação das emoções. A música é uma forma de melhorar o ânimo das pessoas e agora os pesquisadores acreditam saber por quê. (Adaptado de Carlos Graieb. Veja, 26 de setembro de 2007, p. 103-105)',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000001901'::uuid, 'aa000000-0000-4000-8000-000000000019'::uuid, 1, 'A', 'a - a - a'),
  ('ab000000-0000-4000-8000-000000001902'::uuid, 'aa000000-0000-4000-8000-000000000019'::uuid, 2, 'B', 'a - à - a'),
  ('ab000000-0000-4000-8000-000000001903'::uuid, 'aa000000-0000-4000-8000-000000000019'::uuid, 3, 'C', 'à - a - à'),
  ('ab000000-0000-4000-8000-000000001904'::uuid, 'aa000000-0000-4000-8000-000000000019'::uuid, 4, 'D', 'à - a - a'),
  ('ab000000-0000-4000-8000-000000001905'::uuid, 'aa000000-0000-4000-8000-000000000019'::uuid, 5, 'E', 'à - à - a')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q20 - lingua-portuguesa (Redação oficial) | status_inicial: possivelmente_desatualizada
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000020'::uuid,
  (select id from public.materias where slug = 'lingua-portuguesa'),
  'Redação oficial',
  'FCC',
  2009,
  20,
  'Ato com força de lei, expedido pelo Presidente da República em casos de urgência ou de interesse público relevantes. Tem vigência imediata com posterior apreciação do Congresso Nacional, que poderá aprovar ou rejeitar tal Ato. 

O texto acima identifica corretamente, considerando-se os padrões de Redação Oficial,',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000002001'::uuid, 'aa000000-0000-4000-8000-000000000020'::uuid, 1, 'A', 'Ofício.'),
  ('ab000000-0000-4000-8000-000000002002'::uuid, 'aa000000-0000-4000-8000-000000000020'::uuid, 2, 'B', 'Parecer.'),
  ('ab000000-0000-4000-8000-000000002003'::uuid, 'aa000000-0000-4000-8000-000000000020'::uuid, 3, 'C', 'Memorando.'),
  ('ab000000-0000-4000-8000-000000002004'::uuid, 'aa000000-0000-4000-8000-000000000020'::uuid, 4, 'D', 'Exposição de Motivos.'),
  ('ab000000-0000-4000-8000-000000002005'::uuid, 'aa000000-0000-4000-8000-000000000020'::uuid, 5, 'E', 'Medida Provisória.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q21 - raciocinio-logico-matematica (Sentenças lógicas) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000021'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Sentenças lógicas',
  'FCC',
  2009,
  21,
  'Define-se sentença como qualquer oração que tem sujeito (o termo a respeito do qual se declara alguma coisa) e predicado (o que se declara sobre o sujeito). Na relação que segue há expressões e sentenças:

1. Tomara que chova!
2. Que horas são?
3. Três vezes dois são cinco.
4. Quarenta e dois detentos.
5. Policiais são confiáveis.
6. Exercícios físicos são saudáveis.

De acordo com a definição dada, é correto afirmar que, dos itens da relação acima, são sentenças APENAS os de números',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000002101'::uuid, 'aa000000-0000-4000-8000-000000000021'::uuid, 1, 'A', '1, 3 e 5.'),
  ('ab000000-0000-4000-8000-000000002102'::uuid, 'aa000000-0000-4000-8000-000000000021'::uuid, 2, 'B', '2, 3 e 5.'),
  ('ab000000-0000-4000-8000-000000002103'::uuid, 'aa000000-0000-4000-8000-000000000021'::uuid, 3, 'C', '3, 5 e 6.'),
  ('ab000000-0000-4000-8000-000000002104'::uuid, 'aa000000-0000-4000-8000-000000000021'::uuid, 4, 'D', '4 e 6.'),
  ('ab000000-0000-4000-8000-000000002105'::uuid, 'aa000000-0000-4000-8000-000000000021'::uuid, 5, 'E', '5 e 6.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q22 - raciocinio-logico-matematica (Raciocínio lógico) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000022'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Raciocínio lógico',
  'FCC',
  2009,
  22,
  'As letras que aparecem no quadriculado abaixo devem ser substituídas por números a fim de que, em cada uma das linhas, colunas e diagonais, a soma dos três números seja a mesma.

X  7  2
Y  5  W
8  Z  4

Se X, Y, W e Z satisfazem as condições do problema, então X + Y + W + Z é igual a',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000002201'::uuid, 'aa000000-0000-4000-8000-000000000022'::uuid, 1, 'A', '19'),
  ('ab000000-0000-4000-8000-000000002202'::uuid, 'aa000000-0000-4000-8000-000000000022'::uuid, 2, 'B', '18'),
  ('ab000000-0000-4000-8000-000000002203'::uuid, 'aa000000-0000-4000-8000-000000000022'::uuid, 3, 'C', '17'),
  ('ab000000-0000-4000-8000-000000002204'::uuid, 'aa000000-0000-4000-8000-000000000022'::uuid, 4, 'D', '16'),
  ('ab000000-0000-4000-8000-000000002205'::uuid, 'aa000000-0000-4000-8000-000000000022'::uuid, 5, 'E', '15')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q23 - raciocinio-logico-matematica (Analogia) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000023'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Analogia',
  'FCC',
  2009,
  23,
  'Observe que na sentença abaixo há duas palavras sublinhadas e dois espaços em branco.

Cachorro está para . . . . . assim como pernilongo está para . . . . . .

Preenchidos corretamente os espaços, a primeira palavra deve ter com a segunda a mesma relação que a terceira tem com a quarta. Nessas condições, as respectivas palavras que devem ocupar as lacunas são:',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  'O PDF sublinha as duas palavras da analogia; o sublinhado não é preservado na extração. Confira no PDF original antes de aprovar.'
)
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000002301'::uuid, 'aa000000-0000-4000-8000-000000000023'::uuid, 1, 'A', 'cadela − pernalonga'),
  ('ab000000-0000-4000-8000-000000002302'::uuid, 'aa000000-0000-4000-8000-000000000023'::uuid, 2, 'B', 'pelo − garra'),
  ('ab000000-0000-4000-8000-000000002303'::uuid, 'aa000000-0000-4000-8000-000000000023'::uuid, 3, 'C', 'mordida − ferrolhada'),
  ('ab000000-0000-4000-8000-000000002304'::uuid, 'aa000000-0000-4000-8000-000000000023'::uuid, 4, 'D', 'latido − zumbido'),
  ('ab000000-0000-4000-8000-000000002305'::uuid, 'aa000000-0000-4000-8000-000000000023'::uuid, 5, 'E', 'raiva − picada')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q24 - raciocinio-logico-matematica (Raciocínio lógico) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000024'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Raciocínio lógico',
  'FCC',
  2009,
  24,
  'O esquema abaixo mostra parte de certo bairro de uma cidade, em que um feixe de ruas paralelas às direções I e II intercepta a avenida Brasil nos cruzamentos A, B, C, D, E e F.

Considere que, certo dia, 32 policiais de um destacamento da Polícia Militar partiram do ponto P em direção à Av. Brasil, caminhando metade deles na direção I e a outra metade na direção II. Se a partir de então, a cada cruzamento atingido o grupo se dividia, seguindo a metade na direção I e os demais na direção II, então é correto afirmar que o total de pessoas que chegaram em B e D foi',
  null,
  null,
  null,
  'definitivo',
  'B',
  false,
  false,
  true,
  'rascunho',
  'O esquema de ruas (figura) não foi extraído do PDF; sem ele a questão não pode ser publicada.'
)
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000002401'::uuid, 'aa000000-0000-4000-8000-000000000024'::uuid, 1, 'A', '10'),
  ('ab000000-0000-4000-8000-000000002402'::uuid, 'aa000000-0000-4000-8000-000000000024'::uuid, 2, 'B', '15'),
  ('ab000000-0000-4000-8000-000000002403'::uuid, 'aa000000-0000-4000-8000-000000000024'::uuid, 3, 'C', '16'),
  ('ab000000-0000-4000-8000-000000002404'::uuid, 'aa000000-0000-4000-8000-000000000024'::uuid, 4, 'D', '18'),
  ('ab000000-0000-4000-8000-000000002405'::uuid, 'aa000000-0000-4000-8000-000000000024'::uuid, 5, 'E', '20')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q26 - raciocinio-logico-matematica (Sequências) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000026'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Sequências',
  'FCC',
  2009,
  26,
  'Os termos da sequência (25; 22; 11; 33; 30; 15; 45; 42; 21; 63; . . .) são obtidos segundo um determinado padrão. De acordo com esse padrão o décimo terceiro termo da sequência deverá ser um número',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000002601'::uuid, 'aa000000-0000-4000-8000-000000000026'::uuid, 1, 'A', 'não inteiro.'),
  ('ab000000-0000-4000-8000-000000002602'::uuid, 'aa000000-0000-4000-8000-000000000026'::uuid, 2, 'B', 'ímpar.'),
  ('ab000000-0000-4000-8000-000000002603'::uuid, 'aa000000-0000-4000-8000-000000000026'::uuid, 3, 'C', 'maior do que 80.'),
  ('ab000000-0000-4000-8000-000000002604'::uuid, 'aa000000-0000-4000-8000-000000000026'::uuid, 4, 'D', 'divisível por 4.'),
  ('ab000000-0000-4000-8000-000000002605'::uuid, 'aa000000-0000-4000-8000-000000000026'::uuid, 5, 'E', 'múltiplo de 11.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q27 - raciocinio-logico-matematica (Sequências) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000027'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Sequências',
  'FCC',
  2009,
  27,
  'Na figura abaixo, as letras do alfabeto foram dispostas na forma de um triângulo, obedecendo a determinado critério.

Considerando que nessa figura não foram usadas as letras K, W e Y, então, segundo tal critério, a letra que substituiria corretamente o ponto de interrogação é',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  'A figura triangular com as letras não foi extraída do PDF; sem ela a sequência não pode ser avaliada.'
)
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000002701'::uuid, 'aa000000-0000-4000-8000-000000000027'::uuid, 1, 'A', 'P'),
  ('ab000000-0000-4000-8000-000000002702'::uuid, 'aa000000-0000-4000-8000-000000000027'::uuid, 2, 'B', 'Q'),
  ('ab000000-0000-4000-8000-000000002703'::uuid, 'aa000000-0000-4000-8000-000000000027'::uuid, 3, 'C', 'R'),
  ('ab000000-0000-4000-8000-000000002704'::uuid, 'aa000000-0000-4000-8000-000000000027'::uuid, 4, 'D', 'S'),
  ('ab000000-0000-4000-8000-000000002705'::uuid, 'aa000000-0000-4000-8000-000000000027'::uuid, 5, 'E', 'T')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q28 - raciocinio-logico-matematica (Lógica proposicional) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000028'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Lógica proposicional',
  'FCC',
  2009,
  28,
  'Sejam as afirmações:

– “Todo policial é forte.”
– “Existem policiais altos.”

Considerando que as duas afirmações são verdadeiras, então, com certeza, é correto afirmar que:',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000002801'::uuid, 'aa000000-0000-4000-8000-000000000028'::uuid, 1, 'A', 'Todo policial alto não é forte.'),
  ('ab000000-0000-4000-8000-000000002802'::uuid, 'aa000000-0000-4000-8000-000000000028'::uuid, 2, 'B', 'Todo policial forte é alto.'),
  ('ab000000-0000-4000-8000-000000002803'::uuid, 'aa000000-0000-4000-8000-000000000028'::uuid, 3, 'C', 'Existem policiais baixos e fracos.'),
  ('ab000000-0000-4000-8000-000000002804'::uuid, 'aa000000-0000-4000-8000-000000000028'::uuid, 4, 'D', 'Algum policial alto não é forte.'),
  ('ab000000-0000-4000-8000-000000002805'::uuid, 'aa000000-0000-4000-8000-000000000028'::uuid, 5, 'E', 'Algum policial forte é alto.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q29 - raciocinio-logico-matematica (Análise combinatória) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000029'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Análise combinatória',
  'FCC',
  2009,
  29,
  'Certo dia, um automóvel passou em alta velocidade por uma avenida, excedendo o limite ali permitido. Um policial de plantão no local tentou anotar o número da placa do carro do infrator, mas não conseguiu fazê-lo por completo: memorizou apenas o prefixo (CSA) e, da parte numérica, lembrava somente que o algarismo da esquerda era ímpar e o da direita era par. Com base nessas informações, o total de possibilidades para o número da placa de tal automóvel é',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000002901'::uuid, 'aa000000-0000-4000-8000-000000000029'::uuid, 1, 'A', '2 500'),
  ('ab000000-0000-4000-8000-000000002902'::uuid, 'aa000000-0000-4000-8000-000000000029'::uuid, 2, 'B', '2 000'),
  ('ab000000-0000-4000-8000-000000002903'::uuid, 'aa000000-0000-4000-8000-000000000029'::uuid, 3, 'C', '1 000'),
  ('ab000000-0000-4000-8000-000000002904'::uuid, 'aa000000-0000-4000-8000-000000000029'::uuid, 4, 'D', '250'),
  ('ab000000-0000-4000-8000-000000002905'::uuid, 'aa000000-0000-4000-8000-000000000029'::uuid, 5, 'E', '100')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q30 - raciocinio-logico-matematica (Lógica de ordenação) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000030'::uuid,
  (select id from public.materias where slug = 'raciocinio-logico-matematica'),
  'Lógica de ordenação',
  'FCC',
  2009,
  30,
  'Certo dia, três policiais militares − Alceste, Belo e Guerra − foram designados para cumprir tarefas distintas entre si.

Considere as seguintes informações:
− seus tempos de serviço na Corporação eram: 12, 15 e 19 anos, não respectivamente;
− as tarefas para as quais eles foram designados eram: patrulhamento de um bairro, acompanhamento de um evento e patrulhamento do trânsito em uma região;
− a Alceste coube exercer o acompanhamento do evento;
− na ocasião, Guerra tinha 19 anos de serviço na Corporação;
− aquele que tinha 12 anos de serviço fez o patrulhamento do trânsito.

Com base nas informações dadas, é correto afirmar que',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000003001'::uuid, 'aa000000-0000-4000-8000-000000000030'::uuid, 1, 'A', 'Alceste tinha 12 anos de serviço na Corporação.'),
  ('ab000000-0000-4000-8000-000000003002'::uuid, 'aa000000-0000-4000-8000-000000000030'::uuid, 2, 'B', 'Belo tinha 12 anos de serviço na Corporação.'),
  ('ab000000-0000-4000-8000-000000003003'::uuid, 'aa000000-0000-4000-8000-000000000030'::uuid, 3, 'C', 'Belo fez o patrulhamento do bairro.'),
  ('ab000000-0000-4000-8000-000000003004'::uuid, 'aa000000-0000-4000-8000-000000000030'::uuid, 4, 'D', 'Alceste não tinha 15 anos de serviço na Corporação.'),
  ('ab000000-0000-4000-8000-000000003005'::uuid, 'aa000000-0000-4000-8000-000000000030'::uuid, 5, 'E', 'Guerra fez o patrulhamento do trânsito.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q31 - historia (Constituição de 1824) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000031'::uuid,
  (select id from public.materias where slug = 'historia'),
  'Constituição de 1824',
  'FCC',
  2009,
  31,
  'A Constituição de 1824 estabeleceu os princípios fundamentais da organização do Estado Brasileiro. Com base nessa Constituição, o Brasil',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000003101'::uuid, 'aa000000-0000-4000-8000-000000000031'::uuid, 1, 'A', 'tornou-se uma Monarquia constitucional regida por três poderes: Conselho de Estado, Senado e Câmara dos deputados.'),
  ('ab000000-0000-4000-8000-000000003102'::uuid, 'aa000000-0000-4000-8000-000000000031'::uuid, 2, 'B', 'passou a ter um chefe de Estado e um chefe de governo, representados, respectivamente, pelo poder executivo e pelo primeiro ministro.'),
  ('ab000000-0000-4000-8000-000000003103'::uuid, 'aa000000-0000-4000-8000-000000000031'::uuid, 3, 'C', 'foi dividido em vários estados e municípios, cujos governantes eram eleitos pelo voto direto dos eleitores dessas regiões.'),
  ('ab000000-0000-4000-8000-000000003104'::uuid, 'aa000000-0000-4000-8000-000000000031'::uuid, 4, 'D', 'tornou-se um Estado Laico, em que o governo federal assegurava a liberdade de manifestação religiosa aos cidadãos.'),
  ('ab000000-0000-4000-8000-000000003105'::uuid, 'aa000000-0000-4000-8000-000000000031'::uuid, 5, 'E', 'passou a ter um imperador que utilizava o poder moderador para exercer o controle sobre os demais poderes.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q32 - historia (Brasil Colônia) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000032'::uuid,
  (select id from public.materias where slug = 'historia'),
  'Brasil Colônia',
  'FCC',
  2009,
  32,
  'Analise o texto. Não era possível explorar a colônia sem, de certo modo, desenvolvê-la; ainda que esse "desenvolvimento" se fizesse nas linhas de uma economia dependente, não podia deixar de envolver um aumento necessário de população na colônia, e uma complexidade crescente da sociedade colonial – o que começava a abrir a possibilidade de pouco a pouco se manifestar oposição de interesses entre os colonos e a metrópole. Nesse sentido, o perigo secessionista é inerente ao processo de colonização, e com ele se defrontaram todas as metrópoles. Mas, num segundo plano, e dadas as peculiaridades de relação colônia-metrópole, no caso Brasil-Portugal, o simples crescimento demográfico da colônia já se apresentava como algo ameaçador: quando a descoberta dos metais nobres e o início da mineração provocaram um forte movimento populacional para as Minas Gerais, atemorizam-se os dirigentes metropolitanos. (Fernando A. Novais. Portugal e Brasil na crise do antigo sistema colonial. São Paulo: Hucitec, 1981. p. 142) Uma análise do texto permite afirmar que, no processo de colonização do Brasil,',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000003201'::uuid, 'aa000000-0000-4000-8000-000000000032'::uuid, 1, 'A', 'Portugal, para explorar a colônia, teve que estabelecer as bases do desenvolvimento que, contraditoriamente, acabou despertando ideais de libertação na colônia.'),
  ('ab000000-0000-4000-8000-000000003202'::uuid, 'aa000000-0000-4000-8000-000000000032'::uuid, 2, 'B', 'Portugal, por medo da ameaça dos invasores, deu autonomia às capitanias hereditárias para desenvolverem uma economia diversificada na colônia.'),
  ('ab000000-0000-4000-8000-000000003203'::uuid, 'aa000000-0000-4000-8000-000000000032'::uuid, 3, 'C', 'a Coroa portuguesa, ao permitir, desde o início, a criação de indústrias na colônia, possibilitou o surgimento de grupos políticos interessados na acumulação de riquezas.'),
  ('ab000000-0000-4000-8000-000000003204'::uuid, 'aa000000-0000-4000-8000-000000000032'::uuid, 4, 'D', 'a Coroa portuguesa, para impedir a divisão da colônia, estimulou o crescimento da população com o objetivo de assegurar a posse do território americano.'),
  ('ab000000-0000-4000-8000-000000003205'::uuid, 'aa000000-0000-4000-8000-000000000032'::uuid, 5, 'E', 'a Metrópole portuguesa, com o intuito de promover o desenvolvimento autônomo da colônia, criou um sistema de controle e de fiscalização nas regiões mineradoras.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q33 - historia (Era Vargas) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000033'::uuid,
  (select id from public.materias where slug = 'historia'),
  'Era Vargas',
  'FCC',
  2009,
  33,
  'No período da Segunda Guerra Mundial, o governo de Getúlio Vargas adotou uma política externa de acordo com os seus interesses políticos e econômicos. Com base nessa consideração, é correto afirmar que,
I. no início da guerra, o governo manteve-se neutro, apesar de o presidente ter manifestado posições políticas que o aproximavam dos países do Eixo;
II. desde o início da guerra, o governo manteve seu apoio incondicional aos países Aliados, pois defendia princípios políticos do liberalismo clássico;
III. a partir de 1942, o governo decidiu, depois de sofrer muitas pressões dos Estados Unidos, alinhar-se ao bloco dos Aliados contra os países do Eixo;
IV. no final da guerra, o governo resolveu declarar apoio aos países do Eixo, pois percebeu que os Aliados estavam sendo influenciados pela União Soviética.

Está correto o que se afirma APENAS em',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000003301'::uuid, 'aa000000-0000-4000-8000-000000000033'::uuid, 1, 'A', 'I e II.'),
  ('ab000000-0000-4000-8000-000000003302'::uuid, 'aa000000-0000-4000-8000-000000000033'::uuid, 2, 'B', 'I e III.'),
  ('ab000000-0000-4000-8000-000000003303'::uuid, 'aa000000-0000-4000-8000-000000000033'::uuid, 3, 'C', 'II e III.'),
  ('ab000000-0000-4000-8000-000000003304'::uuid, 'aa000000-0000-4000-8000-000000000033'::uuid, 4, 'D', 'II e IV.'),
  ('ab000000-0000-4000-8000-000000003305'::uuid, 'aa000000-0000-4000-8000-000000000033'::uuid, 5, 'E', 'III e IV.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q34 - historia (História do Brasil) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000034'::uuid,
  (select id from public.materias where slug = 'historia'),
  'História do Brasil',
  'FCC',
  2009,
  34,
  'Considere a foto. Ernesto "Che" Guevara chega ao Brasil para uma visita oficial. ( In: Antonio Pedro, Lizânias S. Lima e Yone de Carvalho. História do mundo Ocidental.) No momento histórico em que chegou ao Brasil, “Che” Guevara foi condecorado com a Ordem do Cruzeiro do Sul por um presidente brasileiro que',
  null,
  null,
  null,
  'definitivo',
  'C',
  false,
  false,
  true,
  'rascunho',
  'A foto citada no enunciado não foi extraída do PDF. Confira a imagem original antes de aprovar ou descarte.'
)
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000003401'::uuid, 'aa000000-0000-4000-8000-000000000034'::uuid, 1, 'A', 'foi deposto por um golpe de Estado porque pretendia realizar, com amplo apoio popular, as reformas de base no país.'),
  ('ab000000-0000-4000-8000-000000003402'::uuid, 'aa000000-0000-4000-8000-000000000034'::uuid, 2, 'B', 'renunciou ao mandato porque foi pressionado pelos poderes legislativo e judiciário, em razão de sua política ultra-esquerdista.'),
  ('ab000000-0000-4000-8000-000000003403'::uuid, 'aa000000-0000-4000-8000-000000000034'::uuid, 3, 'C', 'adotou uma política externa baseada nos princípios da autodeterminação dos povos, agradando com isso setores progressistas.'),
  ('ab000000-0000-4000-8000-000000003404'::uuid, 'aa000000-0000-4000-8000-000000000034'::uuid, 4, 'D', 'rompeu relações diplomáticas com a União Soviética porque realizou acordos bilaterais com os Estados Unidos da América.'),
  ('ab000000-0000-4000-8000-000000003405'::uuid, 'aa000000-0000-4000-8000-000000000034'::uuid, 5, 'E', 'desenvolveu a industrialização com capital externo e com emissões de moeda, criando atrito com o Fundo Monetário Internacional.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q35 - historia (Ditadura Militar) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000035'::uuid,
  (select id from public.materias where slug = 'historia'),
  'Ditadura Militar',
  'FCC',
  2009,
  35,
  'Os governos militares tiveram em comum o fato de manterem no país um regime político que contrariava os princípios de Estado de direito. Entretanto, cada um desses governos adotou medidas que os diferenciaram. Identifique a alternativa que associa corretamente o presidente e uma decisão política de seu governo.',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000003501'::uuid, 'aa000000-0000-4000-8000-000000000035'::uuid, 1, 'A', 'Arthur da Costa e Silva
Ampliou os poderes do executivo, que poderia fechar o Congresso Nacional, cassar mandatos e suspender direitos em caso de violações à Lei de Imprensa e à Lei de Segurança Nacional.'),
  ('ab000000-0000-4000-8000-000000003502'::uuid, 'aa000000-0000-4000-8000-000000000035'::uuid, 2, 'B', 'Ernesto Geisel
Decidiu romper relações diplomáticas com os Estados Unidos da América devido aos protestos realizados pelo governo desse país por causa do seqüestro do embaixador estadunidense.'),
  ('ab000000-0000-4000-8000-000000003503'::uuid, 'aa000000-0000-4000-8000-000000000035'::uuid, 3, 'C', 'Garrastazu Médici
Promoveu uma restrita abertura política, quando aprovou uma lei concedendo anistia aos exilados e presos políticos da oposição e aos que participaram de órgãos de repressão e de tortura.'),
  ('ab000000-0000-4000-8000-000000003504'::uuid, 'aa000000-0000-4000-8000-000000000035'::uuid, 4, 'D', 'Humberto A. Castelo Branco
Deixou claro para a nação que seu sucessor seria escolhido por eleição direta, mas não pôde realizar a sua meta política porque acabou sofrendo um golpe dos setores militares de "linha dura".'),
  ('ab000000-0000-4000-8000-000000003505'::uuid, 'aa000000-0000-4000-8000-000000000035'::uuid, 5, 'E', 'João B. Figueiredo
Enviou, no final do seu mandato político, proposta de eleições diretas para presidente do Congresso Nacional, pois pretendia completar o processo de transição democrática no país.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q36 - geografia (Movimentos de massa) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000036'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Movimentos de massa',
  'FCC',
  2009,
  36,
  'Anualmente, quando tem início o período de chuvas, ocorrem em várias partes do Brasil cenas de escorregamento como esta. http://correio24horas.com

Sobre a situação apresentada, são feitas as seguintes afirmações:
I. Problemas de deslizamentos de terra em áreas íngremes ocorrem por causa das chuvas e não pela ocupação indevida da área.
II. As encostas dos morros tornam-se, muitas vezes, a única alternativa de moradia para a população mais pobre.
III. As encostas de morros, quando desmatadas e ocupadas por construções irregulares, são consideradas áreas de risco.

Está correto o que se afirma APENAS em',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  'A foto citada no enunciado não foi extraída do PDF. Confira a imagem original antes de aprovar ou descarte.'
)
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000003601'::uuid, 'aa000000-0000-4000-8000-000000000036'::uuid, 1, 'A', 'I.'),
  ('ab000000-0000-4000-8000-000000003602'::uuid, 'aa000000-0000-4000-8000-000000000036'::uuid, 2, 'B', 'I e II.'),
  ('ab000000-0000-4000-8000-000000003603'::uuid, 'aa000000-0000-4000-8000-000000000036'::uuid, 3, 'C', 'I e III.'),
  ('ab000000-0000-4000-8000-000000003604'::uuid, 'aa000000-0000-4000-8000-000000000036'::uuid, 4, 'D', 'II e III.'),
  ('ab000000-0000-4000-8000-000000003605'::uuid, 'aa000000-0000-4000-8000-000000000036'::uuid, 5, 'E', 'II.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q37 - geografia (Geografia agrária) | status_inicial: possivelmente_desatualizada
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000037'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Geografia agrária',
  'FCC',
  2009,
  37,
  'Esse produto agrícola foi responsável por uma verdadeira revolução socioeconômica no Brasil moderno. O produto responde por uma entrada de dinheiro para o Brasil de mais de sete bilhões de dólares anuais mais cinco vezes esse valor, se considerados os benefícios que gera ao longo da sua extensa cadeia produtiva. (...) O explosivo crescimento da produção, de quase 260 vezes no transcorrer de apenas quatro décadas, determinou uma série de mudanças sem precedentes na história do país. (<http://:www.embrapa.gov.br>

O produto a que o texto se refere é',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000003701'::uuid, 'aa000000-0000-4000-8000-000000000037'::uuid, 1, 'A', 'o café.'),
  ('ab000000-0000-4000-8000-000000003702'::uuid, 'aa000000-0000-4000-8000-000000000037'::uuid, 2, 'B', 'a cana-de-açúcar.'),
  ('ab000000-0000-4000-8000-000000003703'::uuid, 'aa000000-0000-4000-8000-000000000037'::uuid, 3, 'C', 'a soja.'),
  ('ab000000-0000-4000-8000-000000003704'::uuid, 'aa000000-0000-4000-8000-000000000037'::uuid, 4, 'D', 'o algodão.'),
  ('ab000000-0000-4000-8000-000000003705'::uuid, 'aa000000-0000-4000-8000-000000000037'::uuid, 5, 'E', 'a laranja.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q38 - geografia (Geografia da população) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000038'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Geografia da população',
  'FCC',
  2009,
  38,
  'Considere as pirâmides etárias da população brasileira (1980 e 2005).

A comparação entre as pirâmides etárias revela que no período analisado ocorreu',
  null,
  null,
  null,
  'definitivo',
  'D',
  false,
  false,
  true,
  'rascunho',
  'As pirâmides etárias (1980 e 2005) não foram extraídas do PDF; a comparação depende das figuras.'
)
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000003801'::uuid, 'aa000000-0000-4000-8000-000000000038'::uuid, 1, 'A', 'inversão na tendência normal, pois em 2005 havia o predomínio da população adulta e idosa masculina.'),
  ('ab000000-0000-4000-8000-000000003802'::uuid, 'aa000000-0000-4000-8000-000000000038'::uuid, 2, 'B', 'aumento do número de crianças e jovens devido à acentuada queda nas taxas de mortalidade infantil.'),
  ('ab000000-0000-4000-8000-000000003803'::uuid, 'aa000000-0000-4000-8000-000000000038'::uuid, 3, 'C', 'pequeno aumento na faixa de idosos, mas a população continuou com predomínio de crianças e jovens.'),
  ('ab000000-0000-4000-8000-000000003804'::uuid, 'aa000000-0000-4000-8000-000000000038'::uuid, 4, 'D', 'sensível aumento da população adulta, consequência da gradativa diminuição da taxa de natalidade.'),
  ('ab000000-0000-4000-8000-000000003805'::uuid, 'aa000000-0000-4000-8000-000000000038'::uuid, 5, 'E', 'diminuição da população adulta masculina em 2005, resultado da grande violência nas áreas urbanas.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q39 - geografia (Relevo) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000039'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Relevo',
  'FCC',
  2009,
  39,
  'Considere o perfil topográfico e o mapa do Nordeste apresentados a seguir.

O perfil apresentado destaca as formas de relevo atravessadas pela linha',
  null,
  null,
  null,
  'definitivo',
  'E',
  false,
  false,
  true,
  'rascunho',
  'O perfil topográfico e o mapa do Nordeste não foram extraídos do PDF; a questão depende das figuras.'
)
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000003901'::uuid, 'aa000000-0000-4000-8000-000000000039'::uuid, 1, 'A', '1.'),
  ('ab000000-0000-4000-8000-000000003902'::uuid, 'aa000000-0000-4000-8000-000000000039'::uuid, 2, 'B', '2.'),
  ('ab000000-0000-4000-8000-000000003903'::uuid, 'aa000000-0000-4000-8000-000000000039'::uuid, 3, 'C', '3.'),
  ('ab000000-0000-4000-8000-000000003904'::uuid, 'aa000000-0000-4000-8000-000000000039'::uuid, 4, 'D', '4.'),
  ('ab000000-0000-4000-8000-000000003905'::uuid, 'aa000000-0000-4000-8000-000000000039'::uuid, 5, 'E', '5.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q40 - geografia (Agricultura irrigada) | status_inicial: pendente_revisao
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000040'::uuid,
  (select id from public.materias where slug = 'geografia'),
  'Agricultura irrigada',
  'FCC',
  2009,
  40,
  'A região de agricultura irrigada aparece como um verdadeiro oásis, após quilômetros e quilômetros de paisagens áridas, com solos endurecidos e quebradiços e arbustos ressecados. Com seus pomares e hortas cultivados em solos umedecidos, graças a numerosos canais que transportam água em todas as direções. Na paisagem vemos cultivos de frutas variadas, justificando o que dizem seus moradores: “Isso aqui é uma grande salada de frutas”.

O texto faz referência à área baiana indicada pelo número',
  null,
  null,
  null,
  'definitivo',
  'A',
  false,
  false,
  true,
  'rascunho',
  'O mapa com as áreas numeradas não foi extraído do PDF; a questão depende da figura.'
)
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000004001'::uuid, 'aa000000-0000-4000-8000-000000000040'::uuid, 1, 'A', '1.'),
  ('ab000000-0000-4000-8000-000000004002'::uuid, 'aa000000-0000-4000-8000-000000000040'::uuid, 2, 'B', '2.'),
  ('ab000000-0000-4000-8000-000000004003'::uuid, 'aa000000-0000-4000-8000-000000000040'::uuid, 3, 'C', '3.'),
  ('ab000000-0000-4000-8000-000000004004'::uuid, 'aa000000-0000-4000-8000-000000000040'::uuid, 4, 'D', '4.'),
  ('ab000000-0000-4000-8000-000000004005'::uuid, 'aa000000-0000-4000-8000-000000000040'::uuid, 5, 'E', '5.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q41 - atualidades (Atualidades internacionais) | status_inicial: possivelmente_desatualizada
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000041'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Atualidades internacionais',
  'FCC',
  2009,
  41,
  'A Folha de S. Paulo, em 03/12/2008, informava que o ataque filmado pelas câmeras de um hotel era um “dos diversos ataques coordenados que os terroristas realizaram pelas regiões mais nobres de Mumbai, há uma semana. Em três dos alvos − nos hotéis luxuosos Oberoi Trident e Taj Mahal Palace e no centro judaico Chabad Lubavitch − eles mantiveram centenas de pessoas reféns, até sextafeira (28)”. Segundo o jornal, “os ataques, que mataram 172 e feriram cerca de 300, foram assumidos por um grupo desconhecido, Mujahedin de Deccan”. Mumbai é uma das mais importantes cidades',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000004101'::uuid, 'aa000000-0000-4000-8000-000000000041'::uuid, 1, 'A', 'da Turquia.'),
  ('ab000000-0000-4000-8000-000000004102'::uuid, 'aa000000-0000-4000-8000-000000000041'::uuid, 2, 'B', 'do Paquistão.'),
  ('ab000000-0000-4000-8000-000000004103'::uuid, 'aa000000-0000-4000-8000-000000000041'::uuid, 3, 'C', 'do Azerbaijão.'),
  ('ab000000-0000-4000-8000-000000004104'::uuid, 'aa000000-0000-4000-8000-000000000041'::uuid, 4, 'D', 'do Afeganistão.'),
  ('ab000000-0000-4000-8000-000000004105'::uuid, 'aa000000-0000-4000-8000-000000000041'::uuid, 5, 'E', 'da Índia.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q42 - atualidades (Atualidades internacionais) | status_inicial: possivelmente_desatualizada
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000042'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Atualidades internacionais',
  'FCC',
  2009,
  42,
  'Os piratas que dominaram o navio petroleiro “Sirius Star” e seqüestraram os seus 25 tripulantes pediram, no dia 20 de novembro de 2008, um resgate de US$ 25 milhões de dólares, que deveriam ser pagos em dez dias a partir daquela data. O navio estava carregado com 300 mil toneladas de petróleo, avaliadas em cerca de 100 milhões de dólares. Os sequestradores são piratas',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000004201'::uuid, 'aa000000-0000-4000-8000-000000000042'::uuid, 1, 'A', 'sudaneses.'),
  ('ab000000-0000-4000-8000-000000004202'::uuid, 'aa000000-0000-4000-8000-000000000042'::uuid, 2, 'B', 'jordanianos.'),
  ('ab000000-0000-4000-8000-000000004203'::uuid, 'aa000000-0000-4000-8000-000000000042'::uuid, 3, 'C', 'somalis.'),
  ('ab000000-0000-4000-8000-000000004204'::uuid, 'aa000000-0000-4000-8000-000000000042'::uuid, 4, 'D', 'sauditas.'),
  ('ab000000-0000-4000-8000-000000004205'::uuid, 'aa000000-0000-4000-8000-000000000042'::uuid, 5, 'E', 'djibutianos.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q43 - atualidades (Atualidades nacionais) | status_inicial: possivelmente_desatualizada
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000043'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Atualidades nacionais',
  'FCC',
  2009,
  43,
  'O presidente do Supremo Tribunal Federal, Gilmar Mendes, solicitou que o juiz Fausto De Sanctis fosse intimado pela Corregedoria para se explicar sobre os motivos que o levaram a solicitar a prisão de famoso banqueiro brasileiro. No dia 8 de julho de 2008, De Sanctis decretou, pela primeira vez, a prisão do banqueiro, que foi solto, no dia seguinte, a pedido de Gilmar Mendes. O banqueiro não completou 24 horas em liberdade e teve a sua prisão ordenada por De Sanctis, novamente. A segunda prisão aconteceu por suposta tentativa de suborno de um policial com US$ 1 milhão, feita a pedido do banqueiro',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000004301'::uuid, 'aa000000-0000-4000-8000-000000000043'::uuid, 1, 'A', 'Daniel Dantas.'),
  ('ab000000-0000-4000-8000-000000004302'::uuid, 'aa000000-0000-4000-8000-000000000043'::uuid, 2, 'B', 'Salvatore Cacciola.'),
  ('ab000000-0000-4000-8000-000000004303'::uuid, 'aa000000-0000-4000-8000-000000000043'::uuid, 3, 'C', 'Lucio Fábio Godoy de Sá.'),
  ('ab000000-0000-4000-8000-000000004304'::uuid, 'aa000000-0000-4000-8000-000000000043'::uuid, 4, 'D', 'Hugo Chicaroni.'),
  ('ab000000-0000-4000-8000-000000004305'::uuid, 'aa000000-0000-4000-8000-000000000043'::uuid, 5, 'E', 'Naji Nahas.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q44 - atualidades (Atualidades internacionais) | status_inicial: possivelmente_desatualizada
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000044'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Atualidades internacionais',
  'FCC',
  2009,
  44,
  'No dia 21 de novembro de 2008, o Brasil convocou para consultas o embaixador Antonino Marques Porto após a decisão do presidente do Equador, Rafael Correa, de iniciar um processo internacional para',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000004401'::uuid, 'aa000000-0000-4000-8000-000000000044'::uuid, 1, 'A', 'não pagar 261 milhões de dólares relativos à compra de 10 aviões modelo tucano para as forças armadas equatorianas.'),
  ('ab000000-0000-4000-8000-000000004402'::uuid, 'aa000000-0000-4000-8000-000000000044'::uuid, 2, 'B', 'não honrar o pagamento de empréstimo de 243 milhões de dólares ao BNDES feito para a construção de usina hidrelética.'),
  ('ab000000-0000-4000-8000-000000004403'::uuid, 'aa000000-0000-4000-8000-000000000044'::uuid, 3, 'C', 'expulsar os mais de 20 mil brasileiros que vivem em território equatoriano.'),
  ('ab000000-0000-4000-8000-000000004404'::uuid, 'aa000000-0000-4000-8000-000000000044'::uuid, 4, 'D', 'interromper o fornecimento de gás natural contratado pelo Brasil para os próximos dez anos, alegando necessidade de reajuste de preços.'),
  ('ab000000-0000-4000-8000-000000004405'::uuid, 'aa000000-0000-4000-8000-000000000044'::uuid, 5, 'E', 'tomar posse das duas refinarias que a Petrobrás mantém em território equatoriano para nacionalizar a exploração de bens naturais.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q45 - atualidades (Atualidades culturais) | status_inicial: possivelmente_desatualizada
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000045'::uuid,
  (select id from public.materias where slug = 'atualidades'),
  'Atualidades culturais',
  'FCC',
  2009,
  45,
  'E se alguém nascesse velho? É este o mote para o novo filme de David Fincher, que começou a ser exibido no Brasil em 16 de janeiro deste ano. Baseado num conto de F. Scott Fitzgerald, o filme conta a história de um homem que nasceu com aparência de 80 anos e que fica jovem à medida que o tempo passa. Indicado para o Oscar de melhor filme, no Brasil ele recebeu o título de',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000004501'::uuid, 'aa000000-0000-4000-8000-000000000045'::uuid, 1, 'A', 'O curioso caso de Benjamin Button.'),
  ('ab000000-0000-4000-8000-000000004502'::uuid, 'aa000000-0000-4000-8000-000000000045'::uuid, 2, 'B', 'Milk – a voz da liberdade.'),
  ('ab000000-0000-4000-8000-000000004503'::uuid, 'aa000000-0000-4000-8000-000000000045'::uuid, 3, 'C', 'A vida dos outros.'),
  ('ab000000-0000-4000-8000-000000004504'::uuid, 'aa000000-0000-4000-8000-000000000045'::uuid, 4, 'D', 'O cavaleiro das trevas.'),
  ('ab000000-0000-4000-8000-000000004505'::uuid, 'aa000000-0000-4000-8000-000000000045'::uuid, 5, 'E', 'Foi apenas um sonho.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q46 - direito-constitucional (Direitos e garantias fundamentais) | status_inicial: possivelmente_desatualizada
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000046'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Direitos e garantias fundamentais',
  'FCC',
  2009,
  46,
  'Considere as seguintes assertivas a respeito dos direitos e garantias fundamentais:
I. Ninguém será preso senão em flagrante delito ou por ordem escrita e fundamentada de autoridade judiciária competente, inclusive nos casos de transgressão militar ou crime propriamente militar, definidos em lei.
II. Conceder-se-á mandado de segurança para proteger direito líquido e certo amparado por "habeas-corpus" ou "habeas-data", quando o responsável pela ilegalidade ou abuso de poder for autoridade pública.
III. O preso será informado de seus direitos, entre os quais o de permanecer calado, sendo-lhe assegurada a assistência da família e de advogado.
IV. É assegurada, nos termos da lei, a prestação de assistência religiosa nas entidades civis e militares de internação coletiva.

De acordo com a Constituição Federal brasileira, está correto o que se afirma APENAS em',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000004601'::uuid, 'aa000000-0000-4000-8000-000000000046'::uuid, 1, 'A', 'I e II.'),
  ('ab000000-0000-4000-8000-000000004602'::uuid, 'aa000000-0000-4000-8000-000000000046'::uuid, 2, 'B', 'I, II e III.'),
  ('ab000000-0000-4000-8000-000000004603'::uuid, 'aa000000-0000-4000-8000-000000000046'::uuid, 3, 'C', 'I, III e IV.'),
  ('ab000000-0000-4000-8000-000000004604'::uuid, 'aa000000-0000-4000-8000-000000000046'::uuid, 4, 'D', 'II, III e IV.'),
  ('ab000000-0000-4000-8000-000000004605'::uuid, 'aa000000-0000-4000-8000-000000000046'::uuid, 5, 'E', 'III e IV.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q47 - direito-constitucional (Sucessão presidencial) | status_inicial: possivelmente_desatualizada
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000047'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Sucessão presidencial',
  'FCC',
  2009,
  47,
  'Em caso de impedimento do Presidente e do Vice-Presidente, ou vacância dos respectivos cargos, serão sucessivamente chamados ao exercício da Presidência o Presidente',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000004701'::uuid, 'aa000000-0000-4000-8000-000000000047'::uuid, 1, 'A', 'da Câmara dos Deputados, o do Senado Federal e o do Supremo Tribunal Federal.'),
  ('ab000000-0000-4000-8000-000000004702'::uuid, 'aa000000-0000-4000-8000-000000000047'::uuid, 2, 'B', 'do Supremo Tribunal Federal, o da Câmara dos Deputados e o do Senado Federal.'),
  ('ab000000-0000-4000-8000-000000004703'::uuid, 'aa000000-0000-4000-8000-000000000047'::uuid, 3, 'C', 'do Senado Federal, o do Supremo Tribunal Federal e o da Câmara dos Deputados.'),
  ('ab000000-0000-4000-8000-000000004704'::uuid, 'aa000000-0000-4000-8000-000000000047'::uuid, 4, 'D', 'da Câmara dos Deputados, o do Supremo Tribunal Federal e o do Senado Federal.'),
  ('ab000000-0000-4000-8000-000000004705'::uuid, 'aa000000-0000-4000-8000-000000000047'::uuid, 5, 'E', 'do Supremo Tribunal Federal, o do Senado Federal e o da Câmara dos Deputados.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q48 - direito-constitucional (Estado de Defesa) | status_inicial: possivelmente_desatualizada
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000048'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Estado de Defesa',
  'FCC',
  2009,
  48,
  'Com relação ao Estado de Defesa, é correto afirmar:',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000004801'::uuid, 'aa000000-0000-4000-8000-000000000048'::uuid, 1, 'A', 'O tempo de duração do estado de defesa não será superior a trinta dias, podendo ser prorrogado uma vez, por igual período, se persistirem as razões que justificaram a sua decretação.'),
  ('ab000000-0000-4000-8000-000000004802'::uuid, 'aa000000-0000-4000-8000-000000000048'::uuid, 2, 'B', 'Na vigência do estado de defesa é permitida a incomunicabilidade do preso, havendo dispositivo constitucional expresso.'),
  ('ab000000-0000-4000-8000-000000004803'::uuid, 'aa000000-0000-4000-8000-000000000048'::uuid, 3, 'C', 'Na vigência do estado de defesa, em regra, a prisão ou detenção de qualquer pessoa não poderá ser superior a sessenta dias.'),
  ('ab000000-0000-4000-8000-000000004804'::uuid, 'aa000000-0000-4000-8000-000000000048'::uuid, 4, 'D', 'Decretado o estado de defesa ou sua prorrogação, o Presidente da República, dentro de vinte e quatro horas, submeterá o ato com a respectiva justificação ao Senado Federal.'),
  ('ab000000-0000-4000-8000-000000004805'::uuid, 'aa000000-0000-4000-8000-000000000048'::uuid, 5, 'E', 'Na vigência do Estado de Defesa é vedada, em qualquer hipótese, restrição aos direitos de sigilo de correspondência e de comunicação telegráfica e telefônica.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q49 - direito-constitucional (Segurança pública) | status_inicial: possivelmente_desatualizada
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000049'::uuid,
  (select id from public.materias where slug = 'direito-constitucional'),
  'Segurança pública',
  'FCC',
  2009,
  49,
  'Considere as seguintes assertivas a respeito da Segurança Pública:
I. Às polícias militares cabem a polícia ostensiva e a preservação da ordem pública; aos corpos de bombeiros militares, além das atribuições definidas em lei, incumbe a execução de atividades de defesa civil.
II. As polícias militares e corpos de bombeiros militares, subordinam-se, juntamente com as polícias civis, aos Governadores dos Estados e do Distrito Federal.
III. A polícia ferroviária federal, órgão temporário, organizado e mantido pelos Estados e Distrito Federal, destina-se, na forma da lei, ao patrulhamento ostensivo das ferrovias federais.
IV. Às polícias civis, dirigidas por delegados de polícia de carreira, incumbem, ressalvada a competência da União, as funções de polícia judiciária e a apuração de infrações penais, exceto as militares.

De acordo com a Constituição Federal brasileira, está correto o que se afirma APENAS em',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000004901'::uuid, 'aa000000-0000-4000-8000-000000000049'::uuid, 1, 'A', 'I, II e III.'),
  ('ab000000-0000-4000-8000-000000004902'::uuid, 'aa000000-0000-4000-8000-000000000049'::uuid, 2, 'B', 'I, II e IV.'),
  ('ab000000-0000-4000-8000-000000004903'::uuid, 'aa000000-0000-4000-8000-000000000049'::uuid, 3, 'C', 'I e IV.'),
  ('ab000000-0000-4000-8000-000000004904'::uuid, 'aa000000-0000-4000-8000-000000000049'::uuid, 4, 'D', 'II e III.'),
  ('ab000000-0000-4000-8000-000000004905'::uuid, 'aa000000-0000-4000-8000-000000000049'::uuid, 5, 'E', 'II, III e IV.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q50 - direitos-humanos (Direito à vida) | status_inicial: possivelmente_desatualizada
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000050'::uuid,
  (select id from public.materias where slug = 'direitos-humanos'),
  'Direito à vida',
  'FCC',
  2009,
  50,
  'Considere as seguintes assertivas a respeito do Direito à Vida previsto no Pacto de São José da Costa Rica:
I. Não se pode restabelecer a pena de morte nos Estados que a hajam abolido.
II. Em nenhum caso pode a pena de morte ser aplicada a delitos políticos, nem a delitos comuns conexos com delitos políticos.
III. Não se deve impor a pena de morte a pessoa que, no momento da perpetração do delito, for menor de vinte e um anos, ou maior de sessenta.
IV. Toda pessoa condenada à morte tem direito a solicitar anistia, indulto ou comutação da pena, os quais podem ser concedidos em todos os casos. Está correto o que se afirma APENAS em',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000005001'::uuid, 'aa000000-0000-4000-8000-000000000050'::uuid, 1, 'A', 'I e IV.'),
  ('ab000000-0000-4000-8000-000000005002'::uuid, 'aa000000-0000-4000-8000-000000000050'::uuid, 2, 'B', 'I, II e IV.'),
  ('ab000000-0000-4000-8000-000000005003'::uuid, 'aa000000-0000-4000-8000-000000000050'::uuid, 3, 'C', 'II e III.'),
  ('ab000000-0000-4000-8000-000000005004'::uuid, 'aa000000-0000-4000-8000-000000000050'::uuid, 4, 'D', 'II, III e IV.'),
  ('ab000000-0000-4000-8000-000000005005'::uuid, 'aa000000-0000-4000-8000-000000000050'::uuid, 5, 'E', 'I, II e III.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q51 - direitos-humanos (Declaração Universal dos Direitos Humanos) | status_inicial: possivelmente_desatualizada
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000051'::uuid,
  (select id from public.materias where slug = 'direitos-humanos'),
  'Declaração Universal dos Direitos Humanos',
  'FCC',
  2009,
  51,
  'Considere as seguintes assertivas:
I. Ninguém será sujeito à interferência em sua vida privada, em sua família, em seu lar ou em sua correspondência, nem a ataque à sua honra e reputação.
II. Ninguém será arbitrariamente privado de sua nacionalidade, mas poderá, a critério de cada Nação, ser privado do direito de mudar de nacionalidade.
III. Todo ser humano tem direito à liberdade de religião; este direito inclui a liberdade de manifestar essa religião ou crença, pelo ensino, pela prática, pelo culto e pela observância, em público ou em particular.
IV. Todo ser humano tem direito à liberdade de opinião e expressão; este direito inclui a liberdade de, sem interferência, ter opiniões e de procurar, receber e transmitir informações e ideias por quaisquer meios e independentemente de fronteiras.

De acordo com a Declaração Universal dos Direitos Humanos está correto o que se afirma APENAS em',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000005101'::uuid, 'aa000000-0000-4000-8000-000000000051'::uuid, 1, 'A', 'I, III e IV.'),
  ('ab000000-0000-4000-8000-000000005102'::uuid, 'aa000000-0000-4000-8000-000000000051'::uuid, 2, 'B', 'I, II e III.'),
  ('ab000000-0000-4000-8000-000000005103'::uuid, 'aa000000-0000-4000-8000-000000000051'::uuid, 3, 'C', 'II, III e IV.'),
  ('ab000000-0000-4000-8000-000000005104'::uuid, 'aa000000-0000-4000-8000-000000000051'::uuid, 4, 'D', 'I e II.'),
  ('ab000000-0000-4000-8000-000000005105'::uuid, 'aa000000-0000-4000-8000-000000000051'::uuid, 5, 'E', 'III e IV.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q52 - direitos-humanos (Pacto Internacional dos Direitos Civis e Políticos) | status_inicial: possivelmente_desatualizada
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000052'::uuid,
  (select id from public.materias where slug = 'direitos-humanos'),
  'Pacto Internacional dos Direitos Civis e Políticos',
  'FCC',
  2009,
  52,
  'De acordo com o Pacto Internacional dos Direitos Civis e Políticos/1966, é INCORRETO afirmar que',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000005201'::uuid, 'aa000000-0000-4000-8000-000000000052'::uuid, 1, 'A', 'ninguém poderá ser processado ou punido por um delito pelo qual já foi absolvido ou condenado por sentença passada em julgado, em conformidade com a lei e com os procedimentos penais de cada país.'),
  ('ab000000-0000-4000-8000-000000005202'::uuid, 'aa000000-0000-4000-8000-000000000052'::uuid, 2, 'B', 'toda pessoa terá o direito, em qualquer lugar, ao reconhecimento de sua personalidade jurídica.'),
  ('ab000000-0000-4000-8000-000000005203'::uuid, 'aa000000-0000-4000-8000-000000000052'::uuid, 3, 'C', 'ninguém poderá ser preso apenas por não poder cumprir com uma obrigação contratual.'),
  ('ab000000-0000-4000-8000-000000005204'::uuid, 'aa000000-0000-4000-8000-000000000052'::uuid, 4, 'D', 'toda pessoa terá o direito de sair livremente de qualquer país, exceto de seu próprio país.'),
  ('ab000000-0000-4000-8000-000000005205'::uuid, 'aa000000-0000-4000-8000-000000000052'::uuid, 5, 'E', 'toda pessoa que se encontre legalmente no território de um estado terá o direito de nele livremente circular e escolher sua residência.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q53 - direito-administrativo (Estatuto dos Policiais Militares da Bahia) | status_inicial: possivelmente_desatualizada
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000053'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Estatuto dos Policiais Militares da Bahia',
  'FCC',
  2009,
  53,
  'Considere as seguintes assertivas a respeito da atribuição de responsabilidades na violação das obrigações e dos deveres policiais militares:
I. A responsabilidade penal abrange os crimes militares, bem como os crimes de competência da Justiça comum e as contravenções imputados ao policial militar nessa qualidade.
II. As responsabilidades civil, penal e administrativa poderão cumular-se, sendo independentes entre si.
III. A abertura de sindicância ou a instauração de processo disciplinar não interrompe a prescrição até a decisão final por autoridade competente.
IV. As infrações punidas com demissão prescrevem em três anos, sendo que o prazo de prescrição começa a correr da data em que o fato se tornou conhecido.

De acordo com o Estatuto dos Policiais Militares do Estado da Bahia está correto o que se afirma APENAS em',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000005301'::uuid, 'aa000000-0000-4000-8000-000000000053'::uuid, 1, 'A', 'I e II.'),
  ('ab000000-0000-4000-8000-000000005302'::uuid, 'aa000000-0000-4000-8000-000000000053'::uuid, 2, 'B', 'I, II e III.'),
  ('ab000000-0000-4000-8000-000000005303'::uuid, 'aa000000-0000-4000-8000-000000000053'::uuid, 3, 'C', 'I e IV.'),
  ('ab000000-0000-4000-8000-000000005304'::uuid, 'aa000000-0000-4000-8000-000000000053'::uuid, 4, 'D', 'II, III e IV.'),
  ('ab000000-0000-4000-8000-000000005305'::uuid, 'aa000000-0000-4000-8000-000000000053'::uuid, 5, 'E', 'III e IV.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q54 - direito-administrativo (Estatuto dos Policiais Militares da Bahia) | status_inicial: possivelmente_desatualizada
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000054'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Estatuto dos Policiais Militares da Bahia',
  'FCC',
  2009,
  54,
  'De acordo com o Estatuto dos Policiais Militares do Estado da Bahia, considera-se posto de maior escala hierárquica o',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000005401'::uuid, 'aa000000-0000-4000-8000-000000000054'::uuid, 1, 'A', 'Major PM.'),
  ('ab000000-0000-4000-8000-000000005402'::uuid, 'aa000000-0000-4000-8000-000000000054'::uuid, 2, 'B', 'Tenente Coronel PM.'),
  ('ab000000-0000-4000-8000-000000005403'::uuid, 'aa000000-0000-4000-8000-000000000054'::uuid, 3, 'C', 'Coronel PM.'),
  ('ab000000-0000-4000-8000-000000005404'::uuid, 'aa000000-0000-4000-8000-000000000054'::uuid, 4, 'D', 'Capitão PM.'),
  ('ab000000-0000-4000-8000-000000005405'::uuid, 'aa000000-0000-4000-8000-000000000054'::uuid, 5, 'E', '1º Tenente PM.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q55 - direito-administrativo (Atos administrativos) | status_inicial: possivelmente_desatualizada
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000055'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Atos administrativos',
  'FCC',
  2009,
  55,
  'No tocante à classificação dos Atos Administrativos, com relação aos efeitos, considera ato constitutivo',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000005501'::uuid, 'aa000000-0000-4000-8000-000000000055'::uuid, 1, 'A', 'a homologação.'),
  ('ab000000-0000-4000-8000-000000005502'::uuid, 'aa000000-0000-4000-8000-000000000055'::uuid, 2, 'B', 'a licença.'),
  ('ab000000-0000-4000-8000-000000005503'::uuid, 'aa000000-0000-4000-8000-000000000055'::uuid, 3, 'C', 'a anulação.'),
  ('ab000000-0000-4000-8000-000000005504'::uuid, 'aa000000-0000-4000-8000-000000000055'::uuid, 4, 'D', 'as certidões.'),
  ('ab000000-0000-4000-8000-000000005505'::uuid, 'aa000000-0000-4000-8000-000000000055'::uuid, 5, 'E', 'a permissão.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q56 - direito-administrativo (Organização administrativa) | status_inicial: possivelmente_desatualizada
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000056'::uuid,
  (select id from public.materias where slug = 'direito-administrativo'),
  'Organização administrativa',
  'FCC',
  2009,
  56,
  'Com relação à Classificação dos Órgãos Públicos, quanto à posição estatal, as Casas Legislativas e as Secretarias de Estado são, respectivamente, órgãos',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000005601'::uuid, 'aa000000-0000-4000-8000-000000000056'::uuid, 1, 'A', 'independentes e superiores.'),
  ('ab000000-0000-4000-8000-000000005602'::uuid, 'aa000000-0000-4000-8000-000000000056'::uuid, 2, 'B', 'independentes e autônomos.'),
  ('ab000000-0000-4000-8000-000000005603'::uuid, 'aa000000-0000-4000-8000-000000000056'::uuid, 3, 'C', 'autônomos e superiores.'),
  ('ab000000-0000-4000-8000-000000005604'::uuid, 'aa000000-0000-4000-8000-000000000056'::uuid, 4, 'D', 'autônomos e independentes.'),
  ('ab000000-0000-4000-8000-000000005605'::uuid, 'aa000000-0000-4000-8000-000000000056'::uuid, 5, 'E', 'superiores e subalternos.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q57 - direito-penal (Arrependimento eficaz) | status_inicial: possivelmente_desatualizada
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000057'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Arrependimento eficaz',
  'FCC',
  2009,
  57,
  'Tício, movido pela intenção de matar seu desafeto Paulus, atraiu-o para local ermo e lhe desferiu um golpe de faca, causando-lhe grave ferimento no abdome, com intensa hemorragia e perigo de vida. Ao perceber a gravidade do ferimento causado, Tício se arrependeu e levou Paulus a um hospital, onde este foi operado e salvo. Nesse caso, Tício',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000005701'::uuid, 'aa000000-0000-4000-8000-000000000057'::uuid, 1, 'A', 'responderá por tentativa de homicídio, pois, apesar do arrependimento posterior, a intenção inicial de Tício era de matar Paulus.'),
  ('ab000000-0000-4000-8000-000000005702'::uuid, 'aa000000-0000-4000-8000-000000000057'::uuid, 2, 'B', 'responderá por lesões corporais leves, porque, em razão da intervenção cirúrgica, a vítima se recuperou.'),
  ('ab000000-0000-4000-8000-000000005703'::uuid, 'aa000000-0000-4000-8000-000000000057'::uuid, 3, 'C', 'não responderá por nenhum delito, porque ocorreu arrependimento eficaz e a vítima se recuperou da lesão sofrida.'),
  ('ab000000-0000-4000-8000-000000005704'::uuid, 'aa000000-0000-4000-8000-000000000057'::uuid, 4, 'D', 'responderá por lesão corporal de natureza grave, pois, apesar do arrependimento eficaz, a vítima recebeu ferimento de que resultou perigo de vida.'),
  ('ab000000-0000-4000-8000-000000005705'::uuid, 'aa000000-0000-4000-8000-000000000057'::uuid, 5, 'E', 'responderá por homicídio consumado, pois a lesão era apta a causar a morte de Paulus, que só não morreu em razão da intervenção cirúrgica a que foi submetido.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q58 - direito-penal (Roubo) | status_inicial: possivelmente_desatualizada
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000058'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Roubo',
  'FCC',
  2009,
  58,
  'João aproximou-se de José numa via pública, enfiou a mão no bolso traseiro de sua calça e subtraiu-lhe a carteira. José, no entanto, percebeu a ação de João e agarrou-lhe a mão. João desferiu vários socos e pontapés em José, causando-lhe ferimentos leves, conseguiu desvencilhar-se e fugir de posse do produto do crime. Nesse caso, João responderá por',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000005801'::uuid, 'aa000000-0000-4000-8000-000000000058'::uuid, 1, 'A', 'tentativa de roubo.'),
  ('ab000000-0000-4000-8000-000000005802'::uuid, 'aa000000-0000-4000-8000-000000000058'::uuid, 2, 'B', 'furto qualificado pela destreza.'),
  ('ab000000-0000-4000-8000-000000005803'::uuid, 'aa000000-0000-4000-8000-000000000058'::uuid, 3, 'C', 'roubo consumado.'),
  ('ab000000-0000-4000-8000-000000005804'::uuid, 'aa000000-0000-4000-8000-000000000058'::uuid, 4, 'D', 'furto simples.'),
  ('ab000000-0000-4000-8000-000000005805'::uuid, 'aa000000-0000-4000-8000-000000000058'::uuid, 5, 'E', 'tentativa de furto qualificado pela destreza.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q59 - direito-penal (Concussão) | status_inicial: possivelmente_desatualizada
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000059'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Concussão',
  'FCC',
  2009,
  59,
  'Paulo, policial no exercício de fiscalização de trânsito, surpreendeu um motorista dirigindo alcoolizado e pela contramão de direção. Em seguida, exigiu do infrator a quantia de R$ 200,00 para deixá-lo prosseguir livremente. Nesse caso, Paulo responderá pelo crime de',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000005901'::uuid, 'aa000000-0000-4000-8000-000000000059'::uuid, 1, 'A', 'corrupção ativa.'),
  ('ab000000-0000-4000-8000-000000005902'::uuid, 'aa000000-0000-4000-8000-000000000059'::uuid, 2, 'B', 'concussão.'),
  ('ab000000-0000-4000-8000-000000005903'::uuid, 'aa000000-0000-4000-8000-000000000059'::uuid, 3, 'C', 'corrupção passiva.'),
  ('ab000000-0000-4000-8000-000000005904'::uuid, 'aa000000-0000-4000-8000-000000000059'::uuid, 4, 'D', 'prevaricação.'),
  ('ab000000-0000-4000-8000-000000005905'::uuid, 'aa000000-0000-4000-8000-000000000059'::uuid, 5, 'E', 'peculato.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- Q60 - direito-penal (Excludentes de ilicitude e culpabilidade) | status_inicial: possivelmente_desatualizada
insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)
values (
  'aa000000-0000-4000-8000-000000000060'::uuid,
  (select id from public.materias where slug = 'direito-penal'),
  'Excludentes de ilicitude e culpabilidade',
  'FCC',
  2009,
  60,
  'A coação irresistível, o estado de necessidade e a obediência hierárquica são causas excludentes da',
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
on conflict (id) do update set
  materia_id = excluded.materia_id,
  assunto = excluded.assunto,
  banca = excluded.banca,
  ano = excluded.ano,
  numero = excluded.numero,
  enunciado = excluded.enunciado,
  texto_apoio = excluded.texto_apoio,
  imagem_url = excluded.imagem_url,
  origem_url = excluded.origem_url,
  gabarito_tipo = excluded.gabarito_tipo,
  correta = excluded.correta,
  anulada = excluded.anulada,
  is_teste = excluded.is_teste,
  ativo = excluded.ativo,
  status = excluded.status,
  observacao_importacao = excluded.observacao_importacao;

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  ('ab000000-0000-4000-8000-000000006001'::uuid, 'aa000000-0000-4000-8000-000000000060'::uuid, 1, 'A', 'culpabilidade.'),
  ('ab000000-0000-4000-8000-000000006002'::uuid, 'aa000000-0000-4000-8000-000000000060'::uuid, 2, 'B', 'ilicitude, da culpabilidade e da ilicitude, respectivamente.'),
  ('ab000000-0000-4000-8000-000000006003'::uuid, 'aa000000-0000-4000-8000-000000000060'::uuid, 3, 'C', 'ilicitude, da ilicitude e da culpabilidade, respectivamente.'),
  ('ab000000-0000-4000-8000-000000006004'::uuid, 'aa000000-0000-4000-8000-000000000060'::uuid, 4, 'D', 'ilicitude.'),
  ('ab000000-0000-4000-8000-000000006005'::uuid, 'aa000000-0000-4000-8000-000000000060'::uuid, 5, 'E', 'culpabilidade, da ilicitude e da culpabilidade, respectivamente.')
on conflict (id) do update set
  questao_id = excluded.questao_id,
  ordem = excluded.ordem,
  letra = excluded.letra,
  texto = excluded.texto;

-- ----------------------------------------------------------------------------
-- 3. Vinculo das questoes importadas com o concurso PM-BA
-- ----------------------------------------------------------------------------
insert into public.questao_concursos (questao_id, concurso_id)
select q.id, c.id
  from public.questoes q
  join public.concursos c on c.slug = 'pm-ba'
 where q.id in (
   'aa000000-0000-4000-8000-000000000001'::uuid,
   'aa000000-0000-4000-8000-000000000002'::uuid,
   'aa000000-0000-4000-8000-000000000003'::uuid,
   'aa000000-0000-4000-8000-000000000004'::uuid,
   'aa000000-0000-4000-8000-000000000005'::uuid,
   'aa000000-0000-4000-8000-000000000006'::uuid,
   'aa000000-0000-4000-8000-000000000007'::uuid,
   'aa000000-0000-4000-8000-000000000008'::uuid,
   'aa000000-0000-4000-8000-000000000009'::uuid,
   'aa000000-0000-4000-8000-000000000010'::uuid,
   'aa000000-0000-4000-8000-000000000011'::uuid,
   'aa000000-0000-4000-8000-000000000012'::uuid,
   'aa000000-0000-4000-8000-000000000013'::uuid,
   'aa000000-0000-4000-8000-000000000014'::uuid,
   'aa000000-0000-4000-8000-000000000015'::uuid,
   'aa000000-0000-4000-8000-000000000016'::uuid,
   'aa000000-0000-4000-8000-000000000017'::uuid,
   'aa000000-0000-4000-8000-000000000018'::uuid,
   'aa000000-0000-4000-8000-000000000019'::uuid,
   'aa000000-0000-4000-8000-000000000020'::uuid,
   'aa000000-0000-4000-8000-000000000021'::uuid,
   'aa000000-0000-4000-8000-000000000022'::uuid,
   'aa000000-0000-4000-8000-000000000023'::uuid,
   'aa000000-0000-4000-8000-000000000024'::uuid,
   'aa000000-0000-4000-8000-000000000026'::uuid,
   'aa000000-0000-4000-8000-000000000027'::uuid,
   'aa000000-0000-4000-8000-000000000028'::uuid,
   'aa000000-0000-4000-8000-000000000029'::uuid,
   'aa000000-0000-4000-8000-000000000030'::uuid,
   'aa000000-0000-4000-8000-000000000031'::uuid,
   'aa000000-0000-4000-8000-000000000032'::uuid,
   'aa000000-0000-4000-8000-000000000033'::uuid,
   'aa000000-0000-4000-8000-000000000034'::uuid,
   'aa000000-0000-4000-8000-000000000035'::uuid,
   'aa000000-0000-4000-8000-000000000036'::uuid,
   'aa000000-0000-4000-8000-000000000037'::uuid,
   'aa000000-0000-4000-8000-000000000038'::uuid,
   'aa000000-0000-4000-8000-000000000039'::uuid,
   'aa000000-0000-4000-8000-000000000040'::uuid,
   'aa000000-0000-4000-8000-000000000041'::uuid,
   'aa000000-0000-4000-8000-000000000042'::uuid,
   'aa000000-0000-4000-8000-000000000043'::uuid,
   'aa000000-0000-4000-8000-000000000044'::uuid,
   'aa000000-0000-4000-8000-000000000045'::uuid,
   'aa000000-0000-4000-8000-000000000046'::uuid,
   'aa000000-0000-4000-8000-000000000047'::uuid,
   'aa000000-0000-4000-8000-000000000048'::uuid,
   'aa000000-0000-4000-8000-000000000049'::uuid,
   'aa000000-0000-4000-8000-000000000050'::uuid,
   'aa000000-0000-4000-8000-000000000051'::uuid,
   'aa000000-0000-4000-8000-000000000052'::uuid,
   'aa000000-0000-4000-8000-000000000053'::uuid,
   'aa000000-0000-4000-8000-000000000054'::uuid,
   'aa000000-0000-4000-8000-000000000055'::uuid,
   'aa000000-0000-4000-8000-000000000056'::uuid,
   'aa000000-0000-4000-8000-000000000057'::uuid,
   'aa000000-0000-4000-8000-000000000058'::uuid,
   'aa000000-0000-4000-8000-000000000059'::uuid,
   'aa000000-0000-4000-8000-000000000060'::uuid
 )
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- 4. Trava de seguranca: nenhuma questao importada pode sair como publicada
-- ----------------------------------------------------------------------------
do $$
declare
  v_fora integer;
begin
  select count(*) into v_fora
    from public.questoes q
   where q.id in (
   'aa000000-0000-4000-8000-000000000001'::uuid,
   'aa000000-0000-4000-8000-000000000002'::uuid,
   'aa000000-0000-4000-8000-000000000003'::uuid,
   'aa000000-0000-4000-8000-000000000004'::uuid,
   'aa000000-0000-4000-8000-000000000005'::uuid,
   'aa000000-0000-4000-8000-000000000006'::uuid,
   'aa000000-0000-4000-8000-000000000007'::uuid,
   'aa000000-0000-4000-8000-000000000008'::uuid,
   'aa000000-0000-4000-8000-000000000009'::uuid,
   'aa000000-0000-4000-8000-000000000010'::uuid,
   'aa000000-0000-4000-8000-000000000011'::uuid,
   'aa000000-0000-4000-8000-000000000012'::uuid,
   'aa000000-0000-4000-8000-000000000013'::uuid,
   'aa000000-0000-4000-8000-000000000014'::uuid,
   'aa000000-0000-4000-8000-000000000015'::uuid,
   'aa000000-0000-4000-8000-000000000016'::uuid,
   'aa000000-0000-4000-8000-000000000017'::uuid,
   'aa000000-0000-4000-8000-000000000018'::uuid,
   'aa000000-0000-4000-8000-000000000019'::uuid,
   'aa000000-0000-4000-8000-000000000020'::uuid,
   'aa000000-0000-4000-8000-000000000021'::uuid,
   'aa000000-0000-4000-8000-000000000022'::uuid,
   'aa000000-0000-4000-8000-000000000023'::uuid,
   'aa000000-0000-4000-8000-000000000024'::uuid,
   'aa000000-0000-4000-8000-000000000026'::uuid,
   'aa000000-0000-4000-8000-000000000027'::uuid,
   'aa000000-0000-4000-8000-000000000028'::uuid,
   'aa000000-0000-4000-8000-000000000029'::uuid,
   'aa000000-0000-4000-8000-000000000030'::uuid,
   'aa000000-0000-4000-8000-000000000031'::uuid,
   'aa000000-0000-4000-8000-000000000032'::uuid,
   'aa000000-0000-4000-8000-000000000033'::uuid,
   'aa000000-0000-4000-8000-000000000034'::uuid,
   'aa000000-0000-4000-8000-000000000035'::uuid,
   'aa000000-0000-4000-8000-000000000036'::uuid,
   'aa000000-0000-4000-8000-000000000037'::uuid,
   'aa000000-0000-4000-8000-000000000038'::uuid,
   'aa000000-0000-4000-8000-000000000039'::uuid,
   'aa000000-0000-4000-8000-000000000040'::uuid,
   'aa000000-0000-4000-8000-000000000041'::uuid,
   'aa000000-0000-4000-8000-000000000042'::uuid,
   'aa000000-0000-4000-8000-000000000043'::uuid,
   'aa000000-0000-4000-8000-000000000044'::uuid,
   'aa000000-0000-4000-8000-000000000045'::uuid,
   'aa000000-0000-4000-8000-000000000046'::uuid,
   'aa000000-0000-4000-8000-000000000047'::uuid,
   'aa000000-0000-4000-8000-000000000048'::uuid,
   'aa000000-0000-4000-8000-000000000049'::uuid,
   'aa000000-0000-4000-8000-000000000050'::uuid,
   'aa000000-0000-4000-8000-000000000051'::uuid,
   'aa000000-0000-4000-8000-000000000052'::uuid,
   'aa000000-0000-4000-8000-000000000053'::uuid,
   'aa000000-0000-4000-8000-000000000054'::uuid,
   'aa000000-0000-4000-8000-000000000055'::uuid,
   'aa000000-0000-4000-8000-000000000056'::uuid,
   'aa000000-0000-4000-8000-000000000057'::uuid,
   'aa000000-0000-4000-8000-000000000058'::uuid,
   'aa000000-0000-4000-8000-000000000059'::uuid,
   'aa000000-0000-4000-8000-000000000060'::uuid
   )
     and (q.status <> 'rascunho' or q.is_teste or not q.ativo);
  if v_fora > 0 then
    raise exception 'Importacao abortada: % questao(oes) importada(s) nao ficaram como rascunho ativo e nao-teste.', v_fora;
  end if;
end;
$$;

commit;

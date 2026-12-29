-- ============================================================================
-- Estuda — Seed v1
--
--   * Catálogo: concurso PM Bahia (slug pm-ba) + cargo Soldado + 6 matérias.
--   * 20 questões FICTÍCIAS, todas com banca = 'Teste' e is_teste = true.
--     Não são provas reais de nenhuma banca; servem apenas para demonstrar o
--     produto. Por isso origem_url é nulo.
--   * O seed é idempotente (IDs fixos + upsert): pode ser executado de novo.
--
-- Tipos de gabarito: 19 definitivas + 1 preliminar (q12).
-- Anulada: q20 (sem gabarito; fica fora dos simulados).
-- Alternativas: 5 (nove questões), 4 (dez) e 3 (uma) — o modelo não fixa 5.
-- Recursos exercitados: texto_apoio compartilhado (q1/q2), imagem (q8),
-- número original (1..20), ano, banca, matéria e assunto.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- Catálogo
-- ----------------------------------------------------------------------------

insert into public.concursos (id, slug, nome, uf, ativo) values
  ('c0000000-0000-4000-8000-000000000001', 'pm-ba', 'Polícia Militar da Bahia (PM-BA)', 'BA', true)
on conflict (id) do update
  set slug = excluded.slug, nome = excluded.nome, uf = excluded.uf, ativo = excluded.ativo;

insert into public.cargos (id, concurso_id, slug, nome, ativo) values
  ('ca000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'soldado', 'Soldado', true)
on conflict (id) do update
  set concurso_id = excluded.concurso_id, slug = excluded.slug, nome = excluded.nome, ativo = excluded.ativo;

insert into public.materias (id, slug, nome, ordem) values
  ('ab000000-0000-4000-8000-000000000001', 'lingua-portuguesa', 'Língua Portuguesa', 1),
  ('ab000000-0000-4000-8000-000000000002', 'raciocinio-logico-matematica', 'Raciocínio Lógico e Matemática', 2),
  ('ab000000-0000-4000-8000-000000000003', 'direito-constitucional', 'Direito Constitucional', 3),
  ('ab000000-0000-4000-8000-000000000004', 'direito-administrativo', 'Direito Administrativo', 4),
  ('ab000000-0000-4000-8000-000000000005', 'historia-atualidades', 'História e Atualidades', 5),
  ('ab000000-0000-4000-8000-000000000006', 'informatica', 'Informática', 6)
on conflict (id) do update
  set slug = excluded.slug, nome = excluded.nome, ordem = excluded.ordem;

-- ----------------------------------------------------------------------------
-- 20 questões fictícias (banca "Teste")
-- ----------------------------------------------------------------------------

insert into public.questoes
  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo)
values
  -- Língua Portuguesa (4)
  ('a0000000-0000-4000-8000-000000000001', 'ab000000-0000-4000-8000-000000000001', 'Interpretação de texto', 'Teste', 2025, 1,
   'De acordo com o texto, qual foi o motivo que levou Dona Marlene a voltar para casa?',
   'Texto de apoio (fictício): A fila do posto de atendimento começava a se formar antes das sete horas. Dona Marlene, que havia levado o comprovante de residência, percebeu, quando chegou ao guichê, que também seria necessário apresentar um documento com foto. Voltou para casa, pegou o documento e, ao retornar, descobriu que o sistema estava fora do ar. “Paciência”, disse ela, “amanhã eu volto mais cedo”.',
   null, null, 'definitivo', 'B', false, true, true),

  ('a0000000-0000-4000-8000-000000000002', 'ab000000-0000-4000-8000-000000000001', 'Tempos verbais', 'Teste', 2025, 2,
   'Na frase “Dona Marlene, que havia levado o comprovante de residência, percebeu...”, a forma verbal “havia levado” está no:',
   'Texto de apoio (fictício): A fila do posto de atendimento começava a se formar antes das sete horas. Dona Marlene, que havia levado o comprovante de residência, percebeu, quando chegou ao guichê, que também seria necessário apresentar um documento com foto. Voltou para casa, pegou o documento e, ao retornar, descobriu que o sistema estava fora do ar. “Paciência”, disse ela, “amanhã eu volto mais cedo”.',
   null, null, 'definitivo', 'B', false, true, true),

  ('a0000000-0000-4000-8000-000000000003', 'ab000000-0000-4000-8000-000000000001', 'Crase', 'Teste', 2024, 3,
   'Assinale a alternativa em que o uso da crase é obrigatório.',
   null, null, null, 'definitivo', 'A', false, true, true),

  ('a0000000-0000-4000-8000-000000000004', 'ab000000-0000-4000-8000-000000000001', 'Concordância verbal', 'Teste', 2024, 4,
   'Assinale a alternativa em que a concordância verbal está de acordo com a norma-padrão.',
   null, null, null, 'definitivo', 'B', false, true, true),

  -- Raciocínio Lógico e Matemática (4)
  ('a0000000-0000-4000-8000-000000000005', 'ab000000-0000-4000-8000-000000000002', 'Porcentagem', 'Teste', 2025, 5,
   'Um candidato acertou 35 das 50 questões de uma prova. Qual foi o percentual de acertos?',
   null, null, null, 'definitivo', 'C', false, true, true),

  ('a0000000-0000-4000-8000-000000000006', 'ab000000-0000-4000-8000-000000000002', 'Regra de três', 'Teste', 2025, 6,
   'Se 4 policiais militares atendem 120 ocorrências em um dia, mantendo o mesmo ritmo de trabalho, quantas ocorrências 6 policiais atenderiam no mesmo período?',
   null, null, null, 'definitivo', 'D', false, true, true),

  ('a0000000-0000-4000-8000-000000000007', 'ab000000-0000-4000-8000-000000000002', 'Probabilidade', 'Teste', 2025, 7,
   'Um sorteio será feito com os números inteiros de 1 a 20. Qual é a probabilidade de o número sorteado ser múltiplo de 4?',
   null, null, null, 'definitivo', 'B', false, true, true),

  ('a0000000-0000-4000-8000-000000000008', 'ab000000-0000-4000-8000-000000000002', 'Geometria plana', 'Teste', 2025, 8,
   'Na figura abaixo, cada quadradinho tem 1 cm de lado. Qual é o perímetro da região sombreada?',
   null,
   'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyODAiIGhlaWdodD0iMTUwIiB2aWV3Qm94PSIwIDAgMjgwIDE1MCIgcm9sZT0iaW1nIiBhcmlhLWxhYmVsPSJEb2lzIHF1YWRyYWRpbmhvcyBzb21icmVhZG9zIGxhZG8gYSBsYWRvIj48cmVjdCB3aWR0aD0iMjgwIiBoZWlnaHQ9IjE1MCIgcng9IjEyIiBmaWxsPSIjZjhmYWZjIi8+PGcgZmlsbD0iI2JmZGJmZSIgc3Ryb2tlPSIjMWQ0ZWQ4IiBzdHJva2Utd2lkdGg9IjIuNSI+PHJlY3QgeD0iODAiIHk9IjI1IiB3aWR0aD0iNjAiIGhlaWdodD0iNjAiLz48cmVjdCB4PSIxNDAiIHk9IjI1IiB3aWR0aD0iNjAiIGhlaWdodD0iNjAiLz48L2c+PHRleHQgeD0iMTQwIiB5PSIxMTIiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxMyIgZmlsbD0iIzMzNDE1NSI+Q2FkYSBxdWFkcmFkaW5obyB0ZW0gMSBjbSBkZSBsYWRvLjwvdGV4dD48L3N2Zz4=',
   null, 'definitivo', 'C', false, true, true),

  -- Direito Constitucional (3)
  ('a0000000-0000-4000-8000-000000000009', 'ab000000-0000-4000-8000-000000000003', 'Direitos e garantias fundamentais', 'Teste', 2025, 9,
   'Conforme a Constituição Federal, a casa é asilo inviolável do indivíduo, ninguém nela podendo penetrar sem consentimento do morador, salvo:',
   null, null, null, 'definitivo', 'A', false, true, true),

  ('a0000000-0000-4000-8000-000000000010', 'ab000000-0000-4000-8000-000000000003', 'Segurança pública', 'Teste', 2025, 10,
   'De acordo com o art. 144 da Constituição Federal, a segurança pública é:',
   null, null, null, 'definitivo', 'A', false, true, true),

  ('a0000000-0000-4000-8000-000000000011', 'ab000000-0000-4000-8000-000000000003', 'Princípios fundamentais', 'Teste', 2025, 11,
   'Assinale a alternativa que apresenta somente fundamentos da República Federativa do Brasil previstos no art. 1º da Constituição Federal.',
   null, null, null, 'definitivo', 'A', false, true, true),

  -- Direito Administrativo (3)
  ('a0000000-0000-4000-8000-000000000012', 'ab000000-0000-4000-8000-000000000004', 'Princípios da Administração Pública', 'Teste', 2024, 12,
   'O princípio segundo o qual a Administração Pública deve agir com probidade, honestidade e boa-fé, não se admitindo que o agente público se utilize da função para obter vantagens indevidas, é o da:',
   null, null, null, 'preliminar', 'C', false, true, true),

  ('a0000000-0000-4000-8000-000000000013', 'ab000000-0000-4000-8000-000000000004', 'Atos administrativos', 'Teste', 2024, 13,
   'Assinale a alternativa que apresenta atributos do ato administrativo.',
   null, null, null, 'definitivo', 'A', false, true, true),

  ('a0000000-0000-4000-8000-000000000014', 'ab000000-0000-4000-8000-000000000004', 'Poderes administrativos', 'Teste', 2024, 14,
   'O poder administrativo que permite à Administração Pública condicionar e restringir o uso e o gozo de bens, atividades e direitos individuais, em benefício da coletividade ou do próprio Estado, é o poder:',
   null, null, null, 'definitivo', 'C', false, true, true),

  -- História e Atualidades (3)
  ('a0000000-0000-4000-8000-000000000015', 'ab000000-0000-4000-8000-000000000005', 'História da Bahia', 'Teste', 2025, 15,
   'Em 1798, ocorreu em Salvador um movimento de caráter republicano e abolicionista, formado por homens pobres, escravizados e mestiços, que ficou conhecido como:',
   null, null, null, 'definitivo', 'C', false, true, true),

  ('a0000000-0000-4000-8000-000000000016', 'ab000000-0000-4000-8000-000000000005', 'História do Brasil', 'Teste', 2024, 16,
   'A Lei Áurea, que aboliu a escravidão no Brasil em 13 de maio de 1888, foi assinada por:',
   null, null, null, 'definitivo', 'B', false, true, true),

  ('a0000000-0000-4000-8000-000000000017', 'ab000000-0000-4000-8000-000000000005', 'Geografia do Brasil', 'Teste', 2024, 17,
   'Qual bioma brasileiro é caracterizado por vegetação adaptada à escassez de água, com cactáceas e arbustos espinhosos, e predomina no interior do Nordeste, incluindo parte da Bahia?',
   null, null, null, 'definitivo', 'B', false, true, true),

  -- Informática (3)
  ('a0000000-0000-4000-8000-000000000018', 'ab000000-0000-4000-8000-000000000006', 'Segurança da informação', 'Teste', 2025, 18,
   'Um usuário recebe um e-mail que simula ser de seu banco, com um link para uma página falsa que solicita senha e dados do cartão. Esse tipo de golpe é conhecido como:',
   null, null, null, 'definitivo', 'A', false, true, true),

  ('a0000000-0000-4000-8000-000000000019', 'ab000000-0000-4000-8000-000000000006', 'Planilhas eletrônicas', 'Teste', 2024, 19,
   'No Microsoft Excel, a fórmula =SOMA(A1:A5) retorna:',
   null, null, null, 'definitivo', 'A', false, true, true),

  -- Questão anulada (fica fora dos simulados; sem gabarito)
  ('a0000000-0000-4000-8000-000000000020', 'ab000000-0000-4000-8000-000000000006', 'Redes de computadores', 'Teste', 2024, 20,
   'Assinale a alternativa que apresenta uma afirmação correta sobre a diferença entre internet e intranet.',
   null, null, null, 'definitivo', null, true, true, true)
on conflict (id) do update
  set materia_id    = excluded.materia_id,
      assunto       = excluded.assunto,
      banca         = excluded.banca,
      ano           = excluded.ano,
      numero        = excluded.numero,
      enunciado     = excluded.enunciado,
      texto_apoio   = excluded.texto_apoio,
      imagem_url    = excluded.imagem_url,
      origem_url    = excluded.origem_url,
      gabarito_tipo = excluded.gabarito_tipo,
      correta       = excluded.correta,
      anulada       = excluded.anulada,
      is_teste      = excluded.is_teste,
      ativo         = excluded.ativo;

-- Vínculo com o concurso (permite que a mesma questão pertença a outros concursos).
insert into public.questao_concursos (questao_id, concurso_id)
select q.id, 'c0000000-0000-4000-8000-000000000001'
  from public.questoes q
 where q.id between 'a0000000-0000-4000-8000-000000000001' and 'a0000000-0000-4000-8000-000000000020'
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- Alternativas (3, 4 ou 5 por questão)
-- ----------------------------------------------------------------------------

insert into public.alternativas (id, questao_id, ordem, letra, texto) values
  -- q1
  ('b0000000-0000-4000-8000-000000000101', 'a0000000-0000-4000-8000-000000000001', 1, 'A', 'Ela havia esquecido o comprovante de residência em casa.'),
  ('b0000000-0000-4000-8000-000000000102', 'a0000000-0000-4000-8000-000000000001', 2, 'B', 'O guichê exigiu um documento com foto que ela não tinha consigo.'),
  ('b0000000-0000-4000-8000-000000000103', 'a0000000-0000-4000-8000-000000000001', 3, 'C', 'O sistema estava fora do ar e ela desistiu do atendimento naquele dia.'),
  ('b0000000-0000-4000-8000-000000000104', 'a0000000-0000-4000-8000-000000000001', 4, 'D', 'A fila só começava a ser atendida depois das sete horas.'),
  ('b0000000-0000-4000-8000-000000000105', 'a0000000-0000-4000-8000-000000000001', 5, 'E', 'Ela precisava buscar a certidão de nascimento dos filhos.'),

  -- q2
  ('b0000000-0000-4000-8000-000000000201', 'a0000000-0000-4000-8000-000000000002', 1, 'A', 'pretérito perfeito do indicativo.'),
  ('b0000000-0000-4000-8000-000000000202', 'a0000000-0000-4000-8000-000000000002', 2, 'B', 'pretérito mais-que-perfeito composto do indicativo.'),
  ('b0000000-0000-4000-8000-000000000203', 'a0000000-0000-4000-8000-000000000002', 3, 'C', 'futuro do pretérito composto do indicativo.'),
  ('b0000000-0000-4000-8000-000000000204', 'a0000000-0000-4000-8000-000000000002', 4, 'D', 'pretérito imperfeito do subjuntivo.'),

  -- q3
  ('b0000000-0000-4000-8000-000000000301', 'a0000000-0000-4000-8000-000000000003', 1, 'A', 'A candidata entregou o documento à banca examinadora.'),
  ('b0000000-0000-4000-8000-000000000302', 'a0000000-0000-4000-8000-000000000003', 2, 'B', 'O fiscal pediu a todos que aguardassem na fila.'),
  ('b0000000-0000-4000-8000-000000000303', 'a0000000-0000-4000-8000-000000000003', 3, 'C', 'Ele começou a estudar cedo para a prova.'),
  ('b0000000-0000-4000-8000-000000000304', 'a0000000-0000-4000-8000-000000000003', 4, 'D', 'A prova será aplicada a partir das oito horas.'),

  -- q4
  ('b0000000-0000-4000-8000-000000000401', 'a0000000-0000-4000-8000-000000000004', 1, 'A', 'Fazem dois anos que o candidato estuda para o concurso.'),
  ('b0000000-0000-4000-8000-000000000402', 'a0000000-0000-4000-8000-000000000004', 2, 'B', 'Havia muitos candidatos na sala de prova.'),
  ('b0000000-0000-4000-8000-000000000403', 'a0000000-0000-4000-8000-000000000004', 3, 'C', 'Existe pessoas que deixam a prova em branco.'),
  ('b0000000-0000-4000-8000-000000000404', 'a0000000-0000-4000-8000-000000000004', 4, 'D', 'Fazem dez questões o simulado diário.'),

  -- q5
  ('b0000000-0000-4000-8000-000000000501', 'a0000000-0000-4000-8000-000000000005', 1, 'A', '60%'),
  ('b0000000-0000-4000-8000-000000000502', 'a0000000-0000-4000-8000-000000000005', 2, 'B', '65%'),
  ('b0000000-0000-4000-8000-000000000503', 'a0000000-0000-4000-8000-000000000005', 3, 'C', '70%'),
  ('b0000000-0000-4000-8000-000000000504', 'a0000000-0000-4000-8000-000000000005', 4, 'D', '75%'),
  ('b0000000-0000-4000-8000-000000000505', 'a0000000-0000-4000-8000-000000000005', 5, 'E', '80%'),

  -- q6
  ('b0000000-0000-4000-8000-000000000601', 'a0000000-0000-4000-8000-000000000006', 1, 'A', '150'),
  ('b0000000-0000-4000-8000-000000000602', 'a0000000-0000-4000-8000-000000000006', 2, 'B', '160'),
  ('b0000000-0000-4000-8000-000000000603', 'a0000000-0000-4000-8000-000000000006', 3, 'C', '170'),
  ('b0000000-0000-4000-8000-000000000604', 'a0000000-0000-4000-8000-000000000006', 4, 'D', '180'),
  ('b0000000-0000-4000-8000-000000000605', 'a0000000-0000-4000-8000-000000000006', 5, 'E', '200'),

  -- q7
  ('b0000000-0000-4000-8000-000000000701', 'a0000000-0000-4000-8000-000000000007', 1, 'A', '20%'),
  ('b0000000-0000-4000-8000-000000000702', 'a0000000-0000-4000-8000-000000000007', 2, 'B', '25%'),
  ('b0000000-0000-4000-8000-000000000703', 'a0000000-0000-4000-8000-000000000007', 3, 'C', '30%'),
  ('b0000000-0000-4000-8000-000000000704', 'a0000000-0000-4000-8000-000000000007', 4, 'D', '40%'),
  ('b0000000-0000-4000-8000-000000000705', 'a0000000-0000-4000-8000-000000000007', 5, 'E', '50%'),

  -- q8
  ('b0000000-0000-4000-8000-000000000801', 'a0000000-0000-4000-8000-000000000008', 1, 'A', '4 cm'),
  ('b0000000-0000-4000-8000-000000000802', 'a0000000-0000-4000-8000-000000000008', 2, 'B', '5 cm'),
  ('b0000000-0000-4000-8000-000000000803', 'a0000000-0000-4000-8000-000000000008', 3, 'C', '6 cm'),
  ('b0000000-0000-4000-8000-000000000804', 'a0000000-0000-4000-8000-000000000008', 4, 'D', '8 cm'),

  -- q9
  ('b0000000-0000-4000-8000-000000000901', 'a0000000-0000-4000-8000-000000000009', 1, 'A', 'em caso de flagrante delito ou desastre, ou para prestar socorro, ou, durante o dia, por determinação judicial.'),
  ('b0000000-0000-4000-8000-000000000902', 'a0000000-0000-4000-8000-000000000009', 2, 'B', 'em caso de flagrante delito ou desastre, a qualquer hora do dia ou da noite, por determinação judicial.'),
  ('b0000000-0000-4000-8000-000000000903', 'a0000000-0000-4000-8000-000000000009', 3, 'C', 'somente com mandado judicial, em qualquer horário.'),
  ('b0000000-0000-4000-8000-000000000904', 'a0000000-0000-4000-8000-000000000009', 4, 'D', 'apenas em caso de flagrante delito, durante o dia.'),
  ('b0000000-0000-4000-8000-000000000905', 'a0000000-0000-4000-8000-000000000009', 5, 'E', 'por determinação judicial, a qualquer hora do dia ou da noite.'),

  -- q10
  ('b0000000-0000-4000-8000-000000001001', 'a0000000-0000-4000-8000-000000000010', 1, 'A', 'dever do Estado, direito e responsabilidade de todos, e é exercida para a preservação da ordem pública e da incolumidade das pessoas e do patrimônio.'),
  ('b0000000-0000-4000-8000-000000001002', 'a0000000-0000-4000-8000-000000000010', 2, 'B', 'direito exclusivo dos cidadãos, cabendo ao Estado apenas fiscalizar.'),
  ('b0000000-0000-4000-8000-000000001003', 'a0000000-0000-4000-8000-000000000010', 3, 'C', 'dever exclusivo dos municípios, com apoio da União.'),
  ('b0000000-0000-4000-8000-000000001004', 'a0000000-0000-4000-8000-000000000010', 4, 'D', 'responsabilidade exclusiva das polícias civis dos estados.'),

  -- q11
  ('b0000000-0000-4000-8000-000000001101', 'a0000000-0000-4000-8000-000000000011', 1, 'A', 'soberania, cidadania e dignidade da pessoa humana'),
  ('b0000000-0000-4000-8000-000000001102', 'a0000000-0000-4000-8000-000000000011', 2, 'B', 'soberania, moralidade e publicidade'),
  ('b0000000-0000-4000-8000-000000001103', 'a0000000-0000-4000-8000-000000000011', 3, 'C', 'cidadania, eficiência e impessoalidade'),
  ('b0000000-0000-4000-8000-000000001104', 'a0000000-0000-4000-8000-000000000011', 4, 'D', 'dignidade da pessoa humana, legalidade e igualdade'),
  ('b0000000-0000-4000-8000-000000001105', 'a0000000-0000-4000-8000-000000000011', 5, 'E', 'soberania, federação e bicameralismo'),

  -- q12
  ('b0000000-0000-4000-8000-000000001201', 'a0000000-0000-4000-8000-000000000012', 1, 'A', 'legalidade'),
  ('b0000000-0000-4000-8000-000000001202', 'a0000000-0000-4000-8000-000000000012', 2, 'B', 'impessoalidade'),
  ('b0000000-0000-4000-8000-000000001203', 'a0000000-0000-4000-8000-000000000012', 3, 'C', 'moralidade'),
  ('b0000000-0000-4000-8000-000000001204', 'a0000000-0000-4000-8000-000000000012', 4, 'D', 'publicidade'),
  ('b0000000-0000-4000-8000-000000001205', 'a0000000-0000-4000-8000-000000000012', 5, 'E', 'eficiência'),

  -- q13
  ('b0000000-0000-4000-8000-000000001301', 'a0000000-0000-4000-8000-000000000013', 1, 'A', 'presunção de legitimidade, imperatividade, autoexecutoriedade e tipicidade'),
  ('b0000000-0000-4000-8000-000000001302', 'a0000000-0000-4000-8000-000000000013', 2, 'B', 'bilateralidade, onerosidade, gratuidade e informalidade'),
  ('b0000000-0000-4000-8000-000000001303', 'a0000000-0000-4000-8000-000000000013', 3, 'C', 'subjetividade, gratuidade, publicidade e discricionariedade'),
  ('b0000000-0000-4000-8000-000000001304', 'a0000000-0000-4000-8000-000000000013', 4, 'D', 'presunção de ilegitimidade, impessoalidade, moralidade e eficiência'),

  -- q14
  ('b0000000-0000-4000-8000-000000001401', 'a0000000-0000-4000-8000-000000000014', 1, 'A', 'disciplinar'),
  ('b0000000-0000-4000-8000-000000001402', 'a0000000-0000-4000-8000-000000000014', 2, 'B', 'regulamentar'),
  ('b0000000-0000-4000-8000-000000001403', 'a0000000-0000-4000-8000-000000000014', 3, 'C', 'de polícia'),
  ('b0000000-0000-4000-8000-000000001404', 'a0000000-0000-4000-8000-000000000014', 4, 'D', 'hierárquico'),

  -- q15
  ('b0000000-0000-4000-8000-000000001501', 'a0000000-0000-4000-8000-000000000015', 1, 'A', 'Inconfidência Mineira'),
  ('b0000000-0000-4000-8000-000000001502', 'a0000000-0000-4000-8000-000000000015', 2, 'B', 'Revolta dos Malês'),
  ('b0000000-0000-4000-8000-000000001503', 'a0000000-0000-4000-8000-000000000015', 3, 'C', 'Revolta dos Búzios'),
  ('b0000000-0000-4000-8000-000000001504', 'a0000000-0000-4000-8000-000000000015', 4, 'D', 'Farroupilha'),
  ('b0000000-0000-4000-8000-000000001505', 'a0000000-0000-4000-8000-000000000015', 5, 'E', 'Cabanagem'),

  -- q16 (3 alternativas)
  ('b0000000-0000-4000-8000-000000001601', 'a0000000-0000-4000-8000-000000000016', 1, 'A', 'Dom Pedro II'),
  ('b0000000-0000-4000-8000-000000001602', 'a0000000-0000-4000-8000-000000000016', 2, 'B', 'Princesa Isabel'),
  ('b0000000-0000-4000-8000-000000001603', 'a0000000-0000-4000-8000-000000000016', 3, 'C', 'Marechal Deodoro da Fonseca'),

  -- q17
  ('b0000000-0000-4000-8000-000000001701', 'a0000000-0000-4000-8000-000000000017', 1, 'A', 'Cerrado'),
  ('b0000000-0000-4000-8000-000000001702', 'a0000000-0000-4000-8000-000000000017', 2, 'B', 'Caatinga'),
  ('b0000000-0000-4000-8000-000000001703', 'a0000000-0000-4000-8000-000000000017', 3, 'C', 'Mata Atlântica'),
  ('b0000000-0000-4000-8000-000000001704', 'a0000000-0000-4000-8000-000000000017', 4, 'D', 'Pantanal'),

  -- q18
  ('b0000000-0000-4000-8000-000000001801', 'a0000000-0000-4000-8000-000000000018', 1, 'A', 'phishing'),
  ('b0000000-0000-4000-8000-000000001802', 'a0000000-0000-4000-8000-000000000018', 2, 'B', 'ransomware'),
  ('b0000000-0000-4000-8000-000000001803', 'a0000000-0000-4000-8000-000000000018', 3, 'C', 'backup'),
  ('b0000000-0000-4000-8000-000000001804', 'a0000000-0000-4000-8000-000000000018', 4, 'D', 'firewall'),
  ('b0000000-0000-4000-8000-000000001805', 'a0000000-0000-4000-8000-000000000018', 5, 'E', 'spam'),

  -- q19
  ('b0000000-0000-4000-8000-000000001901', 'a0000000-0000-4000-8000-000000000019', 1, 'A', 'a soma dos valores das células de A1 até A5.'),
  ('b0000000-0000-4000-8000-000000001902', 'a0000000-0000-4000-8000-000000000019', 2, 'B', 'a média dos valores das células de A1 até A5.'),
  ('b0000000-0000-4000-8000-000000001903', 'a0000000-0000-4000-8000-000000000019', 3, 'C', 'o maior valor entre as células de A1 até A5.'),
  ('b0000000-0000-4000-8000-000000001904', 'a0000000-0000-4000-8000-000000000019', 4, 'D', 'a quantidade de células preenchidas de A1 até A5.'),

  -- q20 (anulada, 4 alternativas, sem gabarito)
  ('b0000000-0000-4000-8000-000000002001', 'a0000000-0000-4000-8000-000000000020', 1, 'A', 'A intranet é uma rede privada restrita a uma organização, enquanto a internet é uma rede mundial de acesso público.'),
  ('b0000000-0000-4000-8000-000000002002', 'a0000000-0000-4000-8000-000000000020', 2, 'B', 'A intranet é exclusivamente sem fio, e a internet funciona apenas por cabos.'),
  ('b0000000-0000-4000-8000-000000002003', 'a0000000-0000-4000-8000-000000000020', 3, 'C', 'A internet é restrita a uma organização, e a intranet é pública.'),
  ('b0000000-0000-4000-8000-000000002004', 'a0000000-0000-4000-8000-000000000020', 4, 'D', 'Intranet e internet são sinônimos, pois ambas exigem login.')
on conflict (id) do update
  set questao_id = excluded.questao_id,
      ordem      = excluded.ordem,
      letra      = excluded.letra,
      texto      = excluded.texto;

commit;

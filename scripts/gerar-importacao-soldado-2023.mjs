// Gera o SQL de importação da prova Soldado PM-BA FCC 2023 como rascunho.
//
// Uso: node scripts/gerar-importacao-soldado-2023.mjs [caminho-de-saida]
//
// Fontes (lidas somente para conferência; nada é alterado nelas):
//   * supabase/importacoes/soldado_2023_fcc.json
//   * ../provas-pm-ba/soldado/2023_fcc/prova.pdf
//   * ../provas-pm-ba/soldado/2023_fcc/gabarito.pdf
//
// Saída:
//   * supabase/importacoes/importar_soldado_2023_fcc.sql
//
// Regras:
//   * nunca inventa nem completa texto ou gabarito;
//   * toda questão traz do JSON a decisão explícita importar=true/false;
//     quando importar=false, motivo_exclusao precisa explicar o motivo e a
//     questão fica FORA do SQL (lista no cabeçalho e na saída do gerador);
//   * questão incluída precisa ter enunciado, 5 alternativas A-E com texto e
//     gabarito oficial A-E existente entre as alternativas;
//   * o gabarito de TODAS as 80 questões (inclusive as excluídas) precisa
//     bater com o gabarito.pdf (a Q55 tem "T", que não é letra de alternativa);
//   * os tokens de enunciado/alternativas/texto_apoio precisam existir, em
//     ordem, no prova.pdf (ignorando acentos, pontuação, caixa, hifenização
//     de linha e diferenças de extração de sobrescrito como "m²" x "m 2").
//     Duas exceções de ORDEM de extração, conferidas visualmente no PDF, estão
//     documentadas em EXCECOES_EXTRACAO_PDF (Q15 e Q18);
//   * o SQL usa IDs próprios de 2023 e INSERT ... ON CONFLICT DO NOTHING:
//     registros existentes (publicados/editados) nunca são sobrescritos.

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDFParse } from 'pdf-parse';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const jsonPath = path.join(root, 'supabase/importacoes/soldado_2023_fcc.json');
const outPath = process.argv[2]
  ? path.resolve(process.cwd(), process.argv[2])
  : path.join(root, 'supabase/importacoes/importar_soldado_2023_fcc.sql');
const provaPath = path.resolve(root, '../provas-pm-ba/soldado/2023_fcc/prova.pdf');
const gabaritoPath = path.resolve(root, '../provas-pm-ba/soldado/2023_fcc/gabarito.pdf');

const STATUS_IMPORTACAO = 'rascunho';

// Exceções de extração do PDF: o texto visual está na ordem correta, mas a
// camada de texto do PDF entrega os tokens fora de ordem. A conferência dessas
// duas questões usa cobertura de tokens sem ordem (multiconjunto).
const EXCECOES_EXTRACAO_PDF = new Map([
  [
    15,
    'equação extraída fora de ordem pela camada de texto (") 16 x ( 2 +"); no PDF visual lê-se x (x − 1) . (x + 3) . (x² + 16) = 0.',
  ],
  [
    18,
    'frações das alternativas C, D e E extraídas com denominador antes do numerador; no PDF visual lê-se 3/2, 4/3 e 5/2.',
  ],
]);

const stripAccents = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const normTokens = (s) =>
  stripAccents(s)
    .toLowerCase()
    .replace(/²/g, '2')
    .replace(/³/g, '3')
    .replace(/º/g, ' o')
    .replace(/ª/g, ' a')
    .replace(/([a-z])(\d)/g, '$1 $2')
    .match(/[a-z0-9]+/g) ?? [];

function prepPdf(s) {
  return String(s)
    .replace(/([\p{L}\p{N}])-\s*\n\s*([\p{L}\p{N}])/gu, '$1$2')
    .replace(/\s+/g, ' ');
}

// Tokens de `jsonText` que não aparecem, na mesma ordem, em `pdfText`.
function tokensNaoCobertos(jsonText, pdfText) {
  const a = normTokens(jsonText);
  const b = normTokens(prepPdf(pdfText));
  const n = a.length;
  const m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const faltando = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      faltando.push(a[i]);
      i += 1;
    } else {
      j += 1;
    }
  }
  while (i < n) {
    faltando.push(a[i]);
    i += 1;
  }
  return faltando;
}

// Cobertura por multiconjunto (ignora ordem), usada só nas exceções acima.
function tokensNaoCobertosSemOrdem(jsonText, pdfText) {
  const contagem = new Map();
  for (const t of normTokens(prepPdf(pdfText))) contagem.set(t, (contagem.get(t) ?? 0) + 1);
  const faltando = [];
  for (const t of normTokens(jsonText)) {
    const atual = contagem.get(t) ?? 0;
    if (atual > 0) contagem.set(t, atual - 1);
    else faltando.push(t);
  }
  return faltando;
}

async function extrairTextoPdf(pdfPath) {
  const data = await fs.readFile(pdfPath);
  const parser = new PDFParse({ data });
  try {
    const res = await parser.getText();
    return res.text;
  } finally {
    await parser.destroy();
  }
}

function parseGabarito(texto) {
  const mapa = new Map();
  for (const linha of texto.split(/\r?\n/)) {
    const m = linha.match(/^\s*(\d{3})\s*-\s*([A-Z])\s*$/);
    if (m) mapa.set(Number(m[1]), m[2]);
  }
  return mapa;
}

const HEADINGS = new Set([
  'Língua Portuguesa',
  'Matemática',
  'História do Brasil',
  'Geografia do Brasil',
  'Atualidades',
  'Informática',
  'Direito Constitucional',
  'Direitos Humanos',
  'Direito Administrativo',
  'Direito Penal',
  'Igualdade Racial e de Gênero',
  'Direito Penal Militar',
  'CONHECIMENTOS GERAIS',
  'CONHECIMENTOS ESPECÍFICOS',
]);
const NOISE = [
  /^-- \d+ of \d+ --$/,
  /^\d+\s+GOVBA-Soldado-Polícia Militar-PMBA$/,
  /^GOVBA-Soldado-Polícia Militar-PMBA\s+\d+$/,
  /^GOVBA-Soldado-Polícia Militar-PMBA$/,
  /^Caderno de Prova .PMM., Tipo 001$/,
];
const cleanLine = (linha) => linha.replace(/\t+/g, ' ').replace(/\s+/g, ' ').trim();

function parseQuestoesProva(texto) {
  const linhas = texto.split(/\r?\n/).filter((linha) => {
    const c = cleanLine(linha);
    return !HEADINGS.has(c) && !NOISE.some((r) => r.test(c));
  });
  // O corpo da prova começa depois da crônica (Q1-Q8) e termina na redação.
  // Sem esse recorte, os parágrafos numerados 1..25 da crônica seriam
  // confundidos com inícios de questão.
  const inicioCorpo = linhas.findIndex((l) => l.includes('(Adaptado de: ANDRADE'));
  if (inicioCorpo < 0) throw new Error('Não encontrei o fim da crônica no prova.pdf.');
  const fimCorpo = linhas.findIndex((l, i) => i > inicioCorpo && l.trim() === 'Prova Discursiva-Redação');
  const body = linhas.slice(inicioCorpo + 1, fimCorpo > 0 ? fimCorpo : linhas.length);

  const inicios = [];
  let cursor = 0;
  for (let n = 1; n <= 80; n += 1) {
    let encontrado = -1;
    for (let i = cursor; i < body.length; i += 1) {
      const m = body[i].match(/^(\d{1,2})\.(?:\s|$)/);
      if (m && Number(m[1]) === n) {
        encontrado = i;
        break;
      }
    }
    if (encontrado < 0) throw new Error(`Não foi possível localizar o início da Q${n} no prova.pdf.`);
    inicios.push({ n, i: encontrado });
    cursor = encontrado + 1;
  }

  const segmentos = new Map();
  for (let k = 0; k < inicios.length; k += 1) {
    const fim = k + 1 < inicios.length ? inicios[k + 1].i : body.length;
    segmentos.set(inicios[k].n, body.slice(inicios[k].i, fim).join('\n'));
  }
  return { segmentos, textoLimpo: linhas.join('\n') };
}

const sqlText = (v) => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const qid = (n) => `ba000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const aid = (n, ordem) => `bb000000-0000-4000-8000-${String(n * 100 + ordem).padStart(12, '0')}`;
const materiaId = (indice) => `ac000000-0000-4000-8000-${String(indice + 1).padStart(12, '0')}`;

const json = JSON.parse(await fs.readFile(jsonPath, 'utf8'));
const gabaritoTexto = await extrairTextoPdf(gabaritoPath);
const provaTexto = await extrairTextoPdf(provaPath);
const gabaritoPdf = parseGabarito(gabaritoTexto);
if (gabaritoPdf.size !== 80) throw new Error(`gabarito.pdf: esperava 80 gabaritos, encontrei ${gabaritoPdf.size}.`);

const { segmentos, textoLimpo } = parseQuestoesProva(provaTexto);

const problemas = [];
const alertas = [];
const excluidas = [];
const incluidas = [];

const numerosJson = json.questoes.map((q) => q.numero);
for (let n = 1; n <= 80; n += 1) {
  const ocorrencias = numerosJson.filter((x) => x === n).length;
  if (ocorrencias !== 1) problemas.push(`JSON deveria ter exatamente 1 questão de número ${n} (tem ${ocorrencias}).`);
}
const materiasJson = Array.isArray(json.materias) ? json.materias : [];
const slugsMateriasJson = new Set(materiasJson.map((m) => m.slug));
if (slugsMateriasJson.size !== materiasJson.length) problemas.push('JSON tem matérias adicionais repetidas.');
for (const m of materiasJson) {
  if (!m.slug || !m.nome || !Number.isInteger(m.ordem)) problemas.push(`Matéria inválida no JSON: ${JSON.stringify(m)}.`);
  if (['lingua-portuguesa', 'raciocinio-logico-matematica', 'historia', 'geografia', 'atualidades', 'informatica', 'direito-constitucional', 'direitos-humanos', 'direito-administrativo', 'direito-penal'].includes(m.slug)) {
    problemas.push(`Matéria ${m.slug} já existe no seed/2009 e não deve ser redefinida no JSON de 2023.`);
  }
}

for (const original of json.questoes) {
  const numero = original.numero;
  if (gabaritoPdf.get(numero) !== original.gabarito_original) {
    problemas.push(
      `Q${numero}: gabarito do JSON (${original.gabarito_original}) difere do gabarito.pdf (${gabaritoPdf.get(numero)}).`,
    );
    continue;
  }

  const alternativas = Array.isArray(original.alternativas) ? original.alternativas : [];
  const letrasEsperadas = ['A', 'B', 'C', 'D', 'E'];
  const letras = alternativas.map((a) => a.letra);
  if (letras.join(',') !== letrasEsperadas.join(',')) {
    problemas.push(`Q${numero}: alternativas devem ser exatamente A, B, C, D, E nesta ordem (veio ${letras.join(',') || 'nenhuma'}).`);
    continue;
  }
  const alternativasVazias = alternativas.filter((a) => !a.texto || !a.texto.trim()).map((a) => a.letra);
  if (alternativasVazias.length) {
    problemas.push(`Q${numero}: alternativa(s) sem texto no JSON: ${alternativasVazias.join(', ')}.`);
    continue;
  }
  if (!original.enunciado || !original.enunciado.trim()) {
    problemas.push(`Q${numero}: enunciado vazio no JSON.`);
    continue;
  }
  if (typeof original.importar !== 'boolean') {
    problemas.push(`Q${numero}: campo importar precisa ser booleano.`);
    continue;
  }

  // O texto precisa existir no PDF mesmo para as questões excluídas (o JSON
  // não pode conter texto inventado); só a ordem é relaxada nas exceções.
  const conferirSemOrdem = EXCECOES_EXTRACAO_PDF.has(numero);
  const cobertura = (texto, alvo, rotulo) => {
    const faltando = conferirSemOrdem
      ? tokensNaoCobertosSemOrdem(texto, alvo)
      : tokensNaoCobertos(texto, alvo);
    if (faltando.length) problemas.push(`Q${numero}${rotulo}: tokens ausentes/fora de ordem no prova.pdf: ${faltando.join(', ')}.`);
  };

  const segmento = segmentos.get(numero) ?? '';
  cobertura(original.enunciado, segmento, ' enunciado');
  for (const alt of alternativas) {
    cobertura(alt.texto, segmento, ` alternativa ${alt.letra}`);
  }
  if (original.texto_apoio) cobertura(original.texto_apoio, textoLimpo, ' texto_apoio');

  if (!original.importar) {
    if (!original.motivo_exclusao || !String(original.motivo_exclusao).trim()) {
      problemas.push(`Q${numero}: importar=false sem motivo_exclusao.`);
      continue;
    }
    excluidas.push({
      numero,
      motivo: original.motivo_exclusao,
      gabarito: original.gabarito_original,
      materia_slug: original.materia_slug,
    });
    continue;
  }

  if (original.motivo_exclusao) problemas.push(`Q${numero}: importar=true não pode ter motivo_exclusao.`);
  if (!/^[A-E]$/.test(original.gabarito_original)) {
    problemas.push(`Q${numero}: importar=true com gabarito_original "${original.gabarito_original}" que não é letra A-E.`);
    continue;
  }
  if (!alternativas.some((a) => a.letra === original.gabarito_original)) {
    problemas.push(`Q${numero}: gabarito ${original.gabarito_original} não existe entre as alternativas.`);
    continue;
  }
  if (original.anulada_original) problemas.push(`Q${numero}: anulada_original=true não previsto nesta importação.`);
  if (original.materia_slug && !['lingua-portuguesa', 'raciocinio-logico-matematica', 'historia', 'geografia', 'atualidades', 'informatica', 'direito-constitucional', 'direitos-humanos', 'direito-administrativo', 'direito-penal'].includes(original.materia_slug) && !slugsMateriasJson.has(original.materia_slug)) {
    problemas.push(`Q${numero}: materia_slug "${original.materia_slug}" não está no seed/2009 nem nas matérias adicionais do JSON.`);
  }
  if (!original.assunto || !String(original.assunto).trim()) problemas.push(`Q${numero}: assunto vazio.`);

  incluidas.push(structuredClone(original));
}

if (problemas.length) {
  console.error('FALHA na conferência com o PDF/gabarito:');
  for (const p of problemas) console.error(`  - ${p}`);
  process.exit(1);
}
if (!incluidas.length) {
  console.error('Nenhuma questão para importar.');
  process.exit(1);
}

const totalAlternativas = incluidas.reduce((soma, q) => soma + q.alternativas.length, 0);
const banca = json.prova.banca;
const ano = json.prova.ano;
const gabaritoTipo = json.prova.gabarito_tipo;
const omitidas = excluidas.map((e) => `Q${e.numero}`).join(', ') || 'nenhuma';

// ---------------------------------------------------------------------------
// Monta o SQL
// ---------------------------------------------------------------------------
const linhas = [];
const push = (...xs) => linhas.push(...xs);
const novosIds = incluidas.map((q) => `'${qid(q.numero)}'::uuid`);

push(
  '-- ============================================================================',
  '-- Importa as questoes do Soldado PM-BA FCC 2023 como rascunho (nao publica).',
  '-- Executar depois das migracoes 001, 002 e 003 e, se aplicavel, depois da',
  '-- importacao de 2009 (os IDs desta importacao sao proprios e nao colidem).',
  '-- Fonte: supabase/importacoes/soldado_2023_fcc.json',
  '-- Conferido contra: provas-pm-ba/soldado/2023_fcc/prova.pdf e gabarito.pdf',
  '-- Gerado por: scripts/gerar-importacao-soldado-2023.mjs',
  '--',
  '-- Regras desta importacao:',
  `--   * toda questao NOVA nasce com status = '${STATUS_IMPORTACAO}', is_teste = false,`,
  '--     ativo = true e observacao_importacao do JSON (NULL nas incluidas),',
  '--     independentemente de status_inicial do JSON (metadado legado de revisao);',
  '--   * IDs proprios de 2023: questoes ba..., alternativas bb..., materias ac...;',
  '--     os IDs de 2009 (aa..., ab...) nao sao reutilizados nem alterados;',
  '--   * INSERT ... ON CONFLICT DO NOTHING: se o registro ja existir (inclusive',
  '--     publicado ou editado pela administracao), NADA e sobrescrito;',
  '--     alternativas e vinculos so sao inseridos para questoes que nao existiam;',
  '--   * a trava final so verifica as questoes NOVAS desta execucao;',
  '--   * o script nao inventa texto, nao desativa constraints e nao altera 001,',
  '--     002, 003, o JSON ou o SQL de 2009.',
  '--',
  `-- Total importado: ${incluidas.length} questoes e ${totalAlternativas} alternativas.`,
  `-- Questoes omitidas (${excluidas.length}): ${omitidas}.`,
  '--',
);
for (const e of excluidas) {
  push(`--   * Q${e.numero} NAO e inserida: ${e.motivo}`);
}
push(
  '-- ============================================================================',
  '',
  'begin;',
  '',
  '-- ----------------------------------------------------------------------------',
  '-- 1. Materias novas usadas pela prova (as existentes nao sao alteradas)',
  '-- ----------------------------------------------------------------------------',
  'insert into public.materias (id, slug, nome, ordem) values',
);
materiasJson.forEach((m, i) => {
  const fim = i + 1 < materiasJson.length ? ',' : '';
  push(`  ('${materiaId(i)}'::uuid, ${sqlText(m.slug)}, ${sqlText(m.nome)}, ${m.ordem})${fim}`);
});
push(
  'on conflict (slug) do nothing;',
  '',
  '-- ----------------------------------------------------------------------------',
  '-- 2. Registra quais questoes de 2023 ainda NAO existiam antes desta execucao',
  '--    (somente elas recebem questoes/alternativas/vinculos nesta rodada)',
  '-- ----------------------------------------------------------------------------',
  'create temporary table _import_pmba_2023_novas (',
  '  id uuid primary key',
  ') on commit drop;',
  '',
  'insert into _import_pmba_2023_novas (id)',
  'select v.id',
  '  from (values',
);
novosIds.forEach((id, i) => {
  const fim = i + 1 < novosIds.length ? ',' : '';
  push(`    (${id})${fim}`);
});
push(
  ') as v(id)',
  ' where not exists (select 1 from public.questoes q where q.id = v.id);',
  '',
  '-- ----------------------------------------------------------------------------',
  '-- 3. Questoes e alternativas (somente questoes novas; nada e sobrescrito)',
  '--    Questoes omitidas: ' + omitidas + '; ver cabecalho',
  '-- ----------------------------------------------------------------------------',
  '',
);

for (const q of incluidas) {
  push(`-- Q${q.numero} - ${q.materia_slug} (${q.assunto}) | status_inicial: ${q.status_inicial}`);
  push(
    'insert into public.questoes',
    '  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)',
    'values (',
    `  '${qid(q.numero)}'::uuid,`,
    `  (select id from public.materias where slug = ${sqlText(q.materia_slug)}),`,
    `  ${sqlText(q.assunto)},`,
    `  ${sqlText(banca)},`,
    `  ${ano},`,
    `  ${q.numero},`,
    `  ${sqlText(q.enunciado)},`,
    `  ${sqlText(q.texto_apoio ?? null)},`,
    '  null,',
    '  null,',
    `  ${sqlText(gabaritoTipo)},`,
    `  ${sqlText(q.gabarito_original)},`,
    `  ${q.anulada_original ? 'true' : 'false'},`,
    '  false,',
    '  true,',
    `  ${sqlText(STATUS_IMPORTACAO)},`,
    `  ${sqlText(q.observacao_importacao ?? null)}`,
    ')',
    'on conflict (id) do nothing;',
    '',
    'insert into public.alternativas (id, questao_id, ordem, letra, texto)',
    'select v.id, v.questao_id, v.ordem, v.letra, v.texto',
    '  from (values',
  );
  q.alternativas.forEach((alt, i) => {
    const fim = i + 1 < q.alternativas.length ? ',' : '';
    push(
      `    ('${aid(q.numero, i + 1)}'::uuid, '${qid(q.numero)}'::uuid, ${i + 1}::smallint, ${sqlText(alt.letra)}, ${sqlText(alt.texto)})${fim}`,
    );
  });
  push(
    '  ) as v(id, questao_id, ordem, letra, texto)',
    ` where exists (select 1 from _import_pmba_2023_novas n where n.id = '${qid(q.numero)}'::uuid)`,
    'on conflict (id) do nothing;',
    '',
  );
}

push(
  '-- ----------------------------------------------------------------------------',
  '-- 4. Vinculo das questoes NOVAS com o concurso PM-BA',
  '-- ----------------------------------------------------------------------------',
  'insert into public.questao_concursos (questao_id, concurso_id)',
  'select q.id, c.id',
  '  from public.questoes q',
  '  join public.concursos c on c.slug = \'pm-ba\'',
  '  join _import_pmba_2023_novas n on n.id = q.id',
  'on conflict do nothing;',
  '',
  '-- ----------------------------------------------------------------------------',
  '-- 5. Trava de seguranca: toda questao NOVA precisa ter saido como rascunho',
  '--    ativa, nao-teste, vinculada ao concurso e com as 5 alternativas.',
  '--    Questoes preexistentes NAO entram nesta verificacao nem sao alteradas.',
  '-- ----------------------------------------------------------------------------',
  'do $$',
  'declare',
  '  v_novas integer;',
  '  v_inseridas integer;',
  '  v_fora integer;',
  '  v_alt integer;',
  '  v_vinculos integer;',
  'begin',
  '  select count(*) into v_novas from _import_pmba_2023_novas;',
  '  select count(*) into v_inseridas',
  '    from public.questoes q',
  '    join _import_pmba_2023_novas n on n.id = q.id;',
  '  if v_inseridas <> v_novas then',
  "    raise exception 'Importacao abortada: % de % questoes novas nao foram inseridas.', v_novas - v_inseridas, v_novas;",
  '  end if;',
  '  select count(*) into v_fora',
  '    from public.questoes q',
  '    join _import_pmba_2023_novas n on n.id = q.id',
  `   where q.status <> ${sqlText(STATUS_IMPORTACAO)} or q.is_teste or not q.ativo;`,
  '  if v_fora > 0 then',
  "    raise exception 'Importacao abortada: % questao(oes) nova(s) nao ficaram como rascunho ativo e nao-teste.', v_fora;",
  '  end if;',
  '  select count(*) into v_alt',
  '    from public.alternativas a',
  '    join _import_pmba_2023_novas n on n.id = a.questao_id;',
  '  if v_alt <> v_novas * 5 then',
  "    raise exception 'Importacao abortada: esperava % alternativas para as questoes novas, encontrei %.', v_novas * 5, v_alt;",
  '  end if;',
  '  select count(*) into v_vinculos',
  '    from public.questao_concursos qc',
  '    join _import_pmba_2023_novas n on n.id = qc.questao_id',
  "    join public.concursos c on c.id = qc.concurso_id and c.slug = 'pm-ba';",
  '  if v_vinculos <> v_novas then',
  "    raise exception 'Importacao abortada: esperava % vinculos com PM-BA para as questoes novas, encontrei %.', v_novas, v_vinculos;",
  '  end if;',
  'end;',
  '$$;',
  '',
  'commit;',
  '',
);

const sql = linhas.join('\n');
await fs.writeFile(outPath, sql, 'utf8');

console.log(`SQL gerado: ${path.relative(root, outPath)}`);
console.log(`Questões incluídas: ${incluidas.length} | alternativas: ${totalAlternativas}`);
console.log(`Gabaritos conferidos com o PDF: ${json.questoes.length}/80 (inclui as excluídas)`);
console.log(`Questões fora do script (${excluidas.length}):`);
for (const e of excluidas) console.log(`  - Q${e.numero} (gabarito ${e.gabarito}): ${e.motivo}`);
if (EXCECOES_EXTRACAO_PDF.size) {
  console.log('Exceções de extração do PDF conferidas visualmente (cobertura sem ordem):');
  for (const [n, motivo] of EXCECOES_EXTRACAO_PDF) console.log(`  - Q${n}: ${motivo}`);
}
if (alertas.length) {
  console.log('Alertas:');
  for (const a of alertas) console.log(`  - ${a}`);
}

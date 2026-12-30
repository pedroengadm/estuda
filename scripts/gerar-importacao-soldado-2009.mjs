// Gera o SQL de importação da prova Soldado PM-BA FCC 2009 como rascunho.
//
// Uso: node scripts/gerar-importacao-soldado-2009.mjs [caminho-de-saida]
//
// Fontes (lidas somente para conferência; nada é alterado nelas):
//   * supabase/importacoes/soldado_2009_fcc.json
//   * ../provas-pm-ba/soldado/2009_fcc/prova.pdf
//   * ../provas-pm-ba/soldado/2009_fcc/gabarito.pdf
//
// Saída:
//   * supabase/importacoes/importar_soldado_2009_fcc.sql
//
// Regras:
//   * nunca inventa nem completa texto ou gabarito;
//   * questão com enunciado vazio, alternativa com texto vazio ou menos de
//     2 alternativas fica FORA do script e é listada para revisão manual;
//   * gabarito de cada questão precisa bater com o gabarito.pdf;
//   * enunciado/alternativas das questões sem pendência visual precisam
//     aparecer no prova.pdf (ignorando espaços, hifenização de linha e
//     diferenças de extração como "1 o" x "1º");
//   * as únicas correções de texto são as duas divergências objetivas já
//     conferidas no PDF (Q35 e Q52), aplicadas explicitamente abaixo.

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDFParse } from 'pdf-parse';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const jsonPath = path.join(root, 'supabase/importacoes/soldado_2009_fcc.json');
const outPath = process.argv[2]
  ? path.resolve(process.cwd(), process.argv[2])
  : path.join(root, 'supabase/importacoes/importar_soldado_2009_fcc.sql');
const provaPath = path.resolve(root, '../provas-pm-ba/soldado/2009_fcc/prova.pdf');
const gabaritoPath = path.resolve(root, '../provas-pm-ba/soldado/2009_fcc/gabarito.pdf');

const stripAccents = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const normTokens = (s) => stripAccents(String(s ?? '')).toLowerCase().match(/[a-z0-9]+/g) ?? [];

function normKeep(s) {
  return String(s ?? '')
    .normalize('NFC')
    .replace(/([\p{L}\p{N}])-\s*\n\s*([\p{L}\p{N}])/gu, '$1$2')
    .replace(/\b(\d{1,2})\s+o\b/g, '$1º')
    .replace(/\b(\d{1,2})\s+a\b/g, '$1ª')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—−]/g, '-')
    .toLowerCase()
    .replace(/\s+/g, '');
}

function prepPdf(s) {
  return String(s)
    .replace(/([\p{L}\p{N}])-\s*\n\s*([\p{L}\p{N}])/gu, '$1$2')
    .replace(/\s+/g, ' ');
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

function parseQuestoesProva(texto) {
  const linhas = texto.split(/\r?\n/).filter((linha) => {
    const t = linha.trim();
    if (/^-- \d+ of \d+ --$/.test(t)) return false;
    if (/^Caderno de Prova, Tipo 001$/.test(t)) return false;
    if (/^(?:\d+\s+)?GOVBA-Soldado-PMBA(?:\s+\d+)?$/.test(t)) return false;
    return true;
  });
  const inicios = [];
  let cursor = 0;
  for (let n = 1; n <= 60; n += 1) {
    let encontrado = -1;
    for (let i = cursor; i < linhas.length; i += 1) {
      const m = linhas[i].match(/^(\d{1,2})\.(?:\s|$)/);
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
    const fim = k + 1 < inicios.length ? inicios[k + 1].i : linhas.length;
    segmentos.set(inicios[k].n, linhas.slice(inicios[k].i, fim).join('\n'));
  }
  return { segmentos, textoLimpo: linhas.join('\n') };
}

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

const sqlText = (v) => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const qid = (n) => `aa000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const aid = (n, ordem) => `ab000000-0000-4000-8000-${String(n * 100 + ordem).padStart(12, '0')}`;

// Regra fixa da importação: TODA questão importada nasce em rascunho.
// `status_inicial` e `observacao_importacao` do JSON são apenas metadados de
// origem e nunca decidem o status no banco (48 questões não têm observação).
const STATUS_IMPORTACAO = 'rascunho';

const json = JSON.parse(await fs.readFile(jsonPath, 'utf8'));
const gabaritoTexto = await extrairTextoPdf(gabaritoPath);
const provaTexto = await extrairTextoPdf(provaPath);
const gabaritoPdf = parseGabarito(gabaritoTexto);
if (gabaritoPdf.size !== 60) throw new Error(`gabarito.pdf: esperava 60 gabaritos, encontrei ${gabaritoPdf.size}.`);

const { segmentos, textoLimpo } = parseQuestoesProva(provaTexto);
const pdfCompletoNorm = normKeep(textoLimpo);

const problemas = [];
const alertas = [];
const excluidas = [];
const incluidas = [];

const numerosJson = json.questoes.map((q) => q.numero);
for (let n = 1; n <= 60; n += 1) {
  const ocorrencias = numerosJson.filter((x) => x === n).length;
  if (ocorrencias !== 1) problemas.push(`JSON deveria ter exatamente 1 questão de número ${n} (tem ${ocorrencias}).`);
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
  const alternativasVazias = alternativas.filter((a) => !a.texto || !a.texto.trim()).map((a) => a.letra);
  if (!original.enunciado || !original.enunciado.trim()) {
    excluidas.push({ numero, motivo: 'enunciado vazio no JSON' });
    continue;
  }
  if (alternativas.length < 2 || alternativas.length > 26) {
    excluidas.push({ numero, motivo: `quantidade de alternativas fora de 2..26 (${alternativas.length})` });
    continue;
  }
  if (alternativasVazias.length) {
    excluidas.push({
      numero,
      motivo: `alternativa(s) sem texto no JSON: ${alternativasVazias.join(', ')} (figuras no PDF)`,
    });
    continue;
  }

  const q = structuredClone(original);

  // Correções objetivas, conferidas no prova.pdf:
  if (q.numero === 35) {
    if (/governo:\s*$/.test(q.enunciado)) {
      q.enunciado = q.enunciado.replace(/governo:\s*$/, 'governo.');
    }
    const trecho = normKeep(q.enunciado).slice(-120);
    if (!normKeep(segmentos.get(35)).includes(trecho)) {
      problemas.push('Q35: enunciado ajustado para "governo." não foi encontrado no prova.pdf.');
    }
  }
  if (q.numero === 52) {
    const altE = q.alternativas.find((a) => a.letra === 'E');
    if (!altE) {
      problemas.push('Q52: alternativa E ausente no JSON.');
    } else {
      altE.texto = altE.texto.replace(/\s*Noções de Direito Administrativo\s*$/, '');
    }
  }

  const segmentoNorm = normKeep(segmentos.get(numero) ?? '');
  const pendenteVisual = Boolean(q.observacao_importacao);

  // Alternativas: todas (inclusive as de pendência visual) têm de aparecer no PDF.
  for (const alt of q.alternativas) {
    if (!segmentoNorm.includes(normKeep(alt.texto))) {
      problemas.push(`Q${numero} alternativa ${alt.letra}: texto não confere com o prova.pdf.`);
    }
  }

  if (!pendenteVisual) {
    if (!segmentoNorm.includes(normKeep(q.enunciado))) {
      problemas.push(`Q${numero}: enunciado não confere com o prova.pdf.`);
    }
  } else {
    const faltando = tokensNaoCobertos(
      [q.enunciado, ...q.alternativas.map((a) => a.texto)].join(' '),
      segmentos.get(numero) ?? '',
    );
    if (faltando.length) {
      alertas.push(`Q${numero} (pendência visual): tokens do JSON não localizados em ordem no PDF: ${faltando.join(', ')}`);
    }
  }

  if (q.texto_apoio && !pdfCompletoNorm.includes(normKeep(q.texto_apoio))) {
    problemas.push(`Q${numero}: texto_apoio não confere com o prova.pdf.`);
  }

  incluidas.push(q);
}

if (problemas.length) {
  console.error('FALHA na conferência com o PDF/gabarito:');
  for (const p of problemas) console.error(`  - ${p}`);
  process.exit(1);
}

const totalAlternativas = incluidas.reduce((soma, q) => soma + q.alternativas.length, 0);
const banca = json.prova.banca;
const ano = json.prova.ano;
const gabaritoTipo = json.prova.gabarito_tipo;

// ---------------------------------------------------------------------------
// Monta o SQL
// ---------------------------------------------------------------------------
const linhas = [];
const push = (...xs) => linhas.push(...xs);

const omitidas = excluidas.map((e) => `Q${e.numero}`).join(', ') || 'nenhuma';
push(
  '-- ============================================================================',
  '-- Importa as questoes do Soldado PM-BA FCC 2009 como rascunho (nao publica).',
  '-- Executar depois das migracoes 001, 002 e 003.',
  '-- Fonte: supabase/importacoes/soldado_2009_fcc.json',
  '-- Conferido contra: provas-pm-ba/soldado/2009_fcc/prova.pdf e gabarito.pdf',
  '-- Gerado por: scripts/gerar-importacao-soldado-2009.mjs',
  '--',
  '-- Compatibilidade com a 003 revisada:',
  `--   * questoes.status = '${STATUS_IMPORTACAO}' em todas as linhas importadas,`,
  '--     independentemente de status_inicial/observacao_importacao do JSON;',
  '--   * questoes.is_teste = false em todas as linhas importadas;',
  '--   * observacao_importacao recebe o texto original do JSON (ou NULL);',
  '--   * uma trava no fim da transacao aborta a importacao se qualquer linha',
  '--     importada nao terminar como rascunho ativo e nao-teste.',
  '--',
);
for (const e of excluidas) {
  push(`-- Q${e.numero} NAO e inserida: ${e.motivo}.`);
}
push(
  '-- O script nao inventa texto, nao desativa constraints e nao altera 001, 002 nem 003.',
  `-- Total importado: ${incluidas.length} questoes e ${totalAlternativas} alternativas.`,
  `-- Questoes omitidas: ${omitidas}.`,
  '--',
  '-- Ajustes aplicados somente neste script, conferidos no prova.pdf:',
  '--   * Q35: enunciado termina em "governo." (o JSON traz "governo:");',
  '--   * Q52: alternativa E termina em "residência." (o JSON traz, por engano,',
  '--     o cabecalho da secao seguinte: "Noções de Direito Administrativo").',
  '-- O JSON nao foi alterado; ver relatorio_divergencias.md.',
  '-- ============================================================================',
  '',
  'begin;',
  '',
  '-- ----------------------------------------------------------------------------',
  '-- 1. Materias adicionais usadas pela prova (as demais ja vem do seed 002)',
  '-- ----------------------------------------------------------------------------',
  'insert into public.materias (id, slug, nome, ordem) values',
);
json.materias.forEach((m, i) => {
  const id = `ab000000-0000-4000-8000-${String(7 + i).padStart(12, '0')}`;
  const fim = i + 1 < json.materias.length ? ',' : '';
  push(`  ('${id}'::uuid, ${sqlText(m.slug)}, ${sqlText(m.nome)}, ${m.ordem})${fim}`);
});
push(
  'on conflict (slug) do update',
  '  set nome = excluded.nome,',
  '      ordem = excluded.ordem;',
  '',
  '-- ----------------------------------------------------------------------------',
  '-- 2. Questoes e alternativas',
  '--    (questoes omitidas: ' + omitidas + '; ver cabecalho)',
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
    'on conflict (id) do update set',
    '  materia_id = excluded.materia_id,',
    '  assunto = excluded.assunto,',
    '  banca = excluded.banca,',
    '  ano = excluded.ano,',
    '  numero = excluded.numero,',
    '  enunciado = excluded.enunciado,',
    '  texto_apoio = excluded.texto_apoio,',
    '  imagem_url = excluded.imagem_url,',
    '  origem_url = excluded.origem_url,',
    '  gabarito_tipo = excluded.gabarito_tipo,',
    '  correta = excluded.correta,',
    '  anulada = excluded.anulada,',
    '  is_teste = excluded.is_teste,',
    '  ativo = excluded.ativo,',
    '  status = excluded.status,',
    '  observacao_importacao = excluded.observacao_importacao;',
    '',
    'insert into public.alternativas (id, questao_id, ordem, letra, texto) values',
  );
  q.alternativas.forEach((alt, i) => {
    const fim = i + 1 < q.alternativas.length ? ',' : '';
    push(
      `  ('${aid(q.numero, i + 1)}'::uuid, '${qid(q.numero)}'::uuid, ${i + 1}, ${sqlText(alt.letra)}, ${sqlText(alt.texto)})${fim}`,
    );
  });
  push(
    'on conflict (id) do update set',
    '  questao_id = excluded.questao_id,',
    '  ordem = excluded.ordem,',
    '  letra = excluded.letra,',
    '  texto = excluded.texto;',
    '',
  );
}

push(
  '-- ----------------------------------------------------------------------------',
  '-- 3. Vinculo das questoes importadas com o concurso PM-BA',
  '-- ----------------------------------------------------------------------------',
  'insert into public.questao_concursos (questao_id, concurso_id)',
  'select q.id, c.id',
  '  from public.questoes q',
  "  join public.concursos c on c.slug = 'pm-ba'",
  ' where q.id in (',
);
incluidas.forEach((q, i) => {
  const fim = i + 1 < incluidas.length ? ',' : '';
  push(`   '${qid(q.numero)}'::uuid${fim}`);
});
push(
  ' )',
  'on conflict do nothing;',
  '',
  '-- ----------------------------------------------------------------------------',
  '-- 4. Trava de seguranca: nenhuma questao importada pode sair como publicada',
  '-- ----------------------------------------------------------------------------',
  'do $$',
  'declare',
  '  v_fora integer;',
  'begin',
  '  select count(*) into v_fora',
  '    from public.questoes q',
  '   where q.id in (',
);
incluidas.forEach((q, i) => {
  const fim = i + 1 < incluidas.length ? ',' : '';
  push(`   '${qid(q.numero)}'::uuid${fim}`);
});
push(
  '   )',
  `     and (q.status <> ${sqlText(STATUS_IMPORTACAO)} or q.is_teste or not q.ativo);`,
  '  if v_fora > 0 then',
  "    raise exception 'Importacao abortada: % questao(oes) importada(s) nao ficaram como rascunho ativo e nao-teste.', v_fora;",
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
console.log(`Gabaritos conferidos com o PDF: ${json.questoes.length}/60`);
console.log(`Questões fora do script (${excluidas.length}):`);
for (const e of excluidas) console.log(`  - Q${e.numero}: ${e.motivo}`);
if (alertas.length) {
  console.log('Alertas (pendências visuais):');
  for (const a of alertas) console.log(`  - ${a}`);
}

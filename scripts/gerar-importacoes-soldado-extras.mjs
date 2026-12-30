// Gera os JSONs e SQLs de importação das provas de Soldado PM-BA:
//   * 2007 FCC (prova_tipo-001 / gabarito_tipo-1)
//   * 2017 IBFC (prova / gabarito pós-recurso, IBFC_01 PM)
//   * 2020 IBFC (prova / gabarito pós-recurso, IBFC_01 PM)
//
// Uso: node scripts/gerar-importacoes-soldado-extras.mjs
//
// Regras:
//   * nunca inventa texto nem gabarito: tudo sai do PDF e é conferido por
//     cobertura de tokens (multiconjunto) contra o texto extraído;
//   * questões com dependência de imagem/figura/tabela, formatação perdida
//     (sublinhado/negrito), gabarito sem letra A-E, anuladas ou alternativas
//     que não foram extraídas com segurança ficam fora (importar=false) com o
//     motivo explícito no JSON e no cabeçalho do SQL;
//   * toda questão nova nasce como rascunho ativo, não-teste, e o SQL usa
//     INSERT ... ON CONFLICT DO NOTHING para não sobrescrever registros já
//     existentes (inclusive publicados/editados pela administração);
//   * a prova de 2012 FCC é digitalizada sem camada de texto e não é gerada
//     aqui (exigiria OCR revisado manualmente).

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDFParse } from 'pdf-parse';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const acervo = path.resolve(root, '../provas-pm-ba');
const importDir = path.join(root, 'supabase/importacoes');

const SUBJECT_HEADERS = [
  /^CONHECIMENTOS GERAIS$/,
  /^CONHECIMENTOS ESPECÍFICOS$/,
  /^LÍNGUA PORTUGUESA$/,
  /^MATEMÁTICA \/ RACIOCÍNIO LÓGICO$/,
  /^RACIOCÍNIO LÓGICO-QUANTITATIVO$/,
  /^RACIOCÍNIO LÓGICO$/,
  /^HISTÓRIA DO BRASIL$/,
  /^GEOGRAFIA DO BRASIL$/,
  /^ATUALIDADES$/,
  /^INFORMÁTICA$/,
  /^NOÇÕES DE DIREITO CONSTITUCIONAL$/,
  /^DIREITO CONSTITUCIONAL$/,
  /^NOÇÕES DE DIREITOS HUMANOS$/,
  /^DIREITOS HUMANOS$/,
  /^NOÇÕES DE DIREITO ADMINISTRATIVO$/,
  /^DIREITO ADMINISTRATIVO$/,
  /^NOÇÕES DE DIREITO PENAL$/,
  /^DIREITO PENAL$/,
  /^NOÇÕES DE IGUALDADE RACIAL E DE GÊNERO$/,
  /^IGUALDADE RACIAL E DE GÊNERO$/,
  /^NOÇÕES DE DIREITO PENAL MILITAR$/,
  /^DIREITO PENAL MILITAR$/,
];

const CONFIGS = [
  {
    slug: 'soldado-pm-ba-2007-fcc',
    nomeBase: 'soldado_2007_fcc',
    titulo: 'Soldado PM-BA — FCC 2007',
    banca: 'FCC',
    ano: 2007,
    data_prova: '2007-02-04',
    edital: 'Edital SAEB/01/2006 (Curso de Formação de Soldado PM/2006)',
    arquivo_prova: 'soldado/2007_fcc/prova_tipo-001.pdf',
    arquivo_gabarito: 'soldado/2007_fcc/gabarito_tipo-1.pdf',
    observacoes:
      'Caderno tipo 001 (equivalente ao tipo 1) e gabarito oficial FCC tipo 1. A questão 44 é atribuída a todos (T), sem letra A-E, e fica fora. Prova discursiva não faz parte do simulado.',
    kind: 'fcc',
    maxN: 60,
    qPrefix: 'e7000000-0000-4000-8000-',
    altPrefix: 'e7100000-0000-4000-8000-',
    tempTable: '_import_pmba_2007_novas',
    oldPrefixNote: 'IDs próprios de 2007: questões e7..., alternativas e71...',
    subjects: [
      [1, 20, 'lingua-portuguesa', 'Língua Portuguesa'],
      [21, 30, 'raciocinio-logico-matematica', 'Raciocínio Lógico-Quantitativo'],
      [31, 35, 'historia', 'História do Brasil'],
      [36, 40, 'geografia', 'Geografia do Brasil'],
      [41, 45, 'atualidades', 'Atualidades'],
      [46, 51, 'direito-constitucional', 'Direito Constitucional'],
      [52, 54, 'direitos-humanos', 'Direitos Humanos'],
      [55, 57, 'direito-administrativo', 'Direito Administrativo'],
      [58, 60, 'direito-penal', 'Direito Penal'],
    ],
    materias: [],
    shared: {
      from: 1,
      to: 20,
      start: /^Melhor prevenir que remediar$/,
      endBefore: /^\s*1\.\s/,
      style: 'prose',
    },
    allowlist: [],
  },
  {
    slug: 'soldado-pm-ba-2017-ibfc',
    nomeBase: 'soldado_2017_ibfc',
    titulo: 'Soldado PM-BA — IBFC 2017',
    banca: 'IBFC',
    ano: 2017,
    data_prova: '2017-08-06',
    edital: 'Edital SAEB/01/2017',
    arquivo_prova: 'soldado/2017_ibfc/prova.pdf',
    arquivo_gabarito: 'soldado/2017_ibfc/gabarito.pdf',
    observacoes:
      'Caderno IBFC_01 — Aluno Soldado PMBA; gabarito oficial após recurso (IBFC_01 PM). Anuladas na PM: 10, 18 e 65. Prova discursiva não faz parte do simulado.',
    kind: 'ibfc',
    maxN: 80,
    qPrefix: 'e8000000-0000-4000-8000-',
    altPrefix: 'e8100000-0000-4000-8000-',
    tempTable: '_import_pmba_2017_novas',
    oldPrefixNote: 'IDs próprios de 2017: questões e8..., alternativas e81...',
    subjects: [
      [1, 10, 'lingua-portuguesa', 'Língua Portuguesa'],
      [11, 15, 'raciocinio-logico-matematica', 'Matemática / Raciocínio Lógico'],
      [16, 20, 'historia', 'História do Brasil'],
      [21, 25, 'geografia', 'Geografia do Brasil'],
      [26, 30, 'atualidades', 'Atualidades'],
      [31, 38, 'direito-constitucional', 'Direito Constitucional'],
      [39, 46, 'direitos-humanos', 'Direitos Humanos'],
      [47, 54, 'direito-administrativo', 'Direito Administrativo'],
      [55, 62, 'direito-penal', 'Direito Penal'],
      [63, 70, 'igualdade-racial-e-de-genero', 'Igualdade Racial e de Gênero'],
      [71, 80, 'direito-penal-militar', 'Direito Penal Militar'],
    ],
    materias: [
      {
        id: 'ac000000-0000-4000-8000-000000000001',
        slug: 'igualdade-racial-e-de-genero',
        nome: 'Igualdade Racial e de Gênero',
        ordem: 11,
      },
      {
        id: 'ac000000-0000-4000-8000-000000000002',
        slug: 'direito-penal-militar',
        nome: 'Direito Penal Militar',
        ordem: 13,
      },
    ],
    shared: {
      from: 1,
      to: 6,
      start: /^Texto I Diálogos$/,
      endBefore: /^\s*1\)\s/,
      style: 'dialogue',
    },
    allowlist: [22, 60],
  },
  {
    slug: 'soldado-pm-ba-2020-ibfc',
    nomeBase: 'soldado_2020_ibfc',
    titulo: 'Soldado PM-BA — IBFC 2020',
    banca: 'IBFC',
    ano: 2020,
    data_prova: '2020-01-19',
    edital: 'Edital SAEB/02/2019',
    arquivo_prova: 'soldado/2020_ibfc/prova.pdf',
    arquivo_gabarito: 'soldado/2020_ibfc/gabarito.pdf',
    observacoes:
      'Caderno IBFC_01 — Aluno Soldado PMBA; gabarito oficial pós-recurso. Anuladas: 1, 13, 15, 38, 59 e 79. Prova discursiva não faz parte do simulado.',
    kind: 'ibfc',
    maxN: 80,
    qPrefix: 'e9000000-0000-4000-8000-',
    altPrefix: 'e9100000-0000-4000-8000-',
    tempTable: '_import_pmba_2020_novas',
    oldPrefixNote: 'IDs próprios de 2020: questões e9..., alternativas e91...',
    subjects: [
      [1, 10, 'lingua-portuguesa', 'Língua Portuguesa'],
      [11, 18, 'raciocinio-logico-matematica', 'Raciocínio Lógico'],
      [19, 26, 'historia', 'História do Brasil'],
      [27, 34, 'geografia', 'Geografia do Brasil'],
      [35, 42, 'atualidades', 'Atualidades'],
      [43, 50, 'informatica', 'Informática'],
      [51, 55, 'direito-constitucional', 'Direito Constitucional'],
      [56, 60, 'direitos-humanos', 'Direitos Humanos'],
      [61, 65, 'direito-administrativo', 'Direito Administrativo'],
      [66, 70, 'direito-penal', 'Direito Penal'],
      [71, 75, 'igualdade-racial-e-de-genero', 'Igualdade Racial e de Gênero'],
      [76, 80, 'direito-penal-militar', 'Direito Penal Militar'],
    ],
    materias: [
      {
        id: 'ac000000-0000-4000-8000-000000000001',
        slug: 'igualdade-racial-e-de-genero',
        nome: 'Igualdade Racial e de Gênero',
        ordem: 11,
      },
      {
        id: 'ac000000-0000-4000-8000-000000000002',
        slug: 'direito-penal-militar',
        nome: 'Direito Penal Militar',
        ordem: 13,
      },
    ],
    shared: {
      from: 1,
      to: 7,
      start: /^Segurança$/,
      endBefore: /^\s*1\)\s/,
      style: 'prose',
    },
    allowlist: [39],
  },
];

const stripAccents = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const normTokens = (s) =>
  stripAccents(s)
    .toLowerCase()
    .replace(/²/g, '2')
    .replace(/³/g, '3')
    .replace(/º/g, ' o')
    .replace(/ª/g, ' a')
    .replace(/-/g, '')
    .replace(/([a-z])(\d)/g, '$1 $2')
    .match(/[a-z0-9]+/g) ?? [];

function prepPdf(s) {
  return String(s)
    .replace(/([\p{L}\p{N}])-\s*\n\s*([\p{L}\p{N}])/gu, '$1-$2')
    .replace(/\s+/g, ' ');
}

function missingTokens(text, source) {
  const contagem = new Map();
  for (const t of normTokens(prepPdf(source))) contagem.set(t, (contagem.get(t) ?? 0) + 1);
  const faltando = [];
  for (const t of normTokens(text)) {
    const atual = contagem.get(t) ?? 0;
    if (atual > 0) contagem.set(t, atual - 1);
    else faltando.push(t);
  }
  return faltando;
}

const sqlText = (v) => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const qid = (cfg, n) => `${cfg.qPrefix}${String(n).padStart(12, '0')}`;
const aid = (cfg, n, ordem) => `${cfg.altPrefix}${String(n * 100 + ordem).padStart(12, '0')}`;

async function extrairTextoPdf(caminho) {
  const data = await fs.readFile(caminho);
  const parser = new PDFParse({ data });
  try {
    const res = await parser.getText();
    return res.text ?? '';
  } finally {
    await parser.destroy();
  }
}

function isNoise(line) {
  const t = line.trim();
  if (!t) return true;
  if (/^-- \d+ of \d+ --$/.test(t)) return true;
  if (/^\d*\s*IBFC_01(?:\s+\d+)?$/.test(t)) return true;
  if (/^GOVBA-Soldado-PM(?:\s+\d+)?$/.test(t)) return true;
  if (/^\d+\s+GOVBA-Soldado-PM$/.test(t)) return true;
  if (/^MODELO\b/.test(t)) return true;
  if (/^_+$/.test(t)) return true;
  if (/^\d+\s+IBFC_01\s*-\s*DISCURSIVA$/.test(t)) return true;
  if (SUBJECT_HEADERS.some((r) => r.test(t))) return true;
  return false;
}

const HYPHEN_PREFIX =
  /^(ex|vice|pré|pós|anti|auto|semi|sub|super|co|contra|entre|multi|pluri|inter|intra|extra|ultra|neo|pseudo|micro|macro|mini|maxi|hiper|hipo|iso|tele|eletro|socio|psico|bio|geo|foto|agro|hidro|aero|arqui|circun)-$/i;

function juntarHifen(out, line) {
  const prev = out[out.length - 1];
  if (!/[A-Za-zÀ-ÿ]-$/.test(prev) || !/^[A-Za-zÀ-ÿ]/.test(line)) return false;
  const ultimaPalavra = prev.split(' ').pop();
  if (HYPHEN_PREFIX.test(ultimaPalavra) || !/^[a-zà-ÿ]/.test(line)) {
    out[out.length - 1] = prev + line;
  } else {
    out[out.length - 1] = prev.slice(0, -1) + line;
  }
  return true;
}

function joinLines(lines) {
  const out = [];
  for (const raw of lines) {
    const line = raw.replace(/\s+/g, ' ').trim();
    if (!line || /^_+$/.test(line)) continue;
    if (out.length && juntarHifen(out, line)) continue;
    out.push(line);
  }
  return out
    .join(' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseGabaritoFcc(text) {
  const map = new Map();
  for (const m of text.matchAll(/(\d{3})\s*-\s*([A-Z*])/g)) map.set(Number(m[1]), m[2]);
  return map;
}

function parseGabaritoIbcf(text, is2020) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const vals = [];
  if (is2020) {
    for (let i = 0; i < lines.length - 1; i += 1) {
      const t = lines[i];
      const next = lines[i + 1];
      if (!/\d/.test(t)) continue;
      const lets = next.split(/\s+/).filter((x) => /^[A-E*]$/.test(x));
      if (lets.length > 0 && next.split(/\s+/).every((x) => /^[A-E*]$/.test(x))) {
        vals.push(...lets);
        i += 1;
      }
    }
  } else {
    const end = lines.findIndex((l) => l.includes('IBFC_02'));
    const sec = end > 0 ? lines.slice(0, end) : lines;
    for (let i = 0; i < sec.length - 1; i += 1) {
      const nums = [...sec[i].matchAll(/\b\d{1,2}\b/g)].map((m) => m[0]);
      const lets = sec[i + 1].split(/\s+/).filter((x) => /^[A-E*]$/.test(x));
      if (
        nums.length > 0 &&
        lets.length === nums.length &&
        sec[i + 1].split(/\s+/).every((x) => /^[A-E*]$/.test(x))
      ) {
        vals.push(...lets);
        i += 1;
      }
    }
  }
  return new Map(vals.map((v, i) => [i + 1, v]));
}

function formatSharedText(rawLines, style) {
  const out = [];
  for (const raw of rawLines) {
    const line = raw.replace(/\s+/g, ' ').trim();
    if (!line || /^-- \d+ of \d+ --$/.test(line) || /^_+$/.test(line)) continue;
    if (out.length && juntarHifen(out, line)) continue;
    out.push(line);
  }
  if (out.length === 0) return null;
  if (style === 'dialogue') {
    const title = out[0];
    const paragraphs = [];
    let current = '';
    for (const line of out.slice(1)) {
      const inicioFala = line.startsWith('- ');
      const inicioFonte = line.startsWith('(');
      const novaNarracao =
        current.startsWith('- ') && /^[A-ZÀ-Ý]/.test(line) && !inicioFala;
      if (inicioFala || inicioFonte || novaNarracao) {
        if (current) paragraphs.push(current);
        current = line;
      } else {
        current = current ? `${current} ${line}` : line;
      }
    }
    if (current) paragraphs.push(current);
    return `${title}\n\n${paragraphs.join('\n\n')}`;
  }
  const title = out[0];
  const source = out.length > 1 ? out[out.length - 1] : '';
  const body = out.slice(1, -1).join(' ');
  return `${title}\n\n${body}\n\n${source}`.trim();
}

function subjectFor(cfg, numero) {
  const faixa = cfg.subjects.find(([de, ate]) => numero >= de && numero <= ate);
  if (!faixa) throw new Error(`${cfg.nomeBase}: questão ${numero} sem matéria configurada`);
  return { slug: faixa[2], assunto: faixa[3] };
}

function extractShared(cfg, lines) {
  let startIdx = lines.findIndex((l) => cfg.shared.start.test(l.trim()));
  if (startIdx < 0) throw new Error(`${cfg.nomeBase}: início do texto de apoio não encontrado`);
  let endIdx = -1;
  for (let i = startIdx + 1; i < lines.length; i += 1) {
    if (cfg.shared.endBefore.test(lines[i].trim())) {
      endIdx = i;
      break;
    }
  }
  if (endIdx < 0) throw new Error(`${cfg.nomeBase}: fim do texto de apoio não encontrado`);
  return formatSharedText(lines.slice(startIdx, endIdx), cfg.shared.style);
}

async function processar(cfg) {
  const textoProva = await extrairTextoPdf(path.join(acervo, cfg.arquivo_prova));
  const textoGab = await extrairTextoPdf(path.join(acervo, cfg.arquivo_gabarito));
  const gab = cfg.kind === 'fcc' ? parseGabaritoFcc(textoGab) : parseGabaritoIbcf(textoGab, cfg.ano === 2020);
  if (gab.size !== cfg.maxN) {
    throw new Error(`${cfg.nomeBase}: esperava ${cfg.maxN} gabaritos, encontrei ${gab.size}`);
  }

  const lines = textoProva.replace(/\r/g, '').split('\n');
  const sharedText = extractShared(cfg, lines);

  const blocks = [];
  let cur = null;
  let expected = 1;
  for (const raw of lines) {
    const t = raw.trim();
    if (!t) continue;
    if (expected > cfg.maxN && /^(PROVA DISCURSIVA|PROVA DISCURSIVA\s*[-(]|RASCUNHO)/i.test(t)) break;
    if (isNoise(raw)) continue;
    if (expected > cfg.maxN && /^A partir da leitura|^Tema \d|^Tema I|^Tema II/i.test(t)) break;
    const m =
      cfg.kind === 'fcc' ? t.match(/^(\d{1,2})\.\s+(.*)$/) : t.match(/^(\d{1,2})\)\s*(.*)$/);
    if (m && Number(m[1]) === expected) {
      if (cur) blocks.push(cur);
      cur = { n: expected, lines: [m[2]] };
      expected += 1;
    } else if (cur) {
      cur.lines.push(t);
    }
  }
  if (cur && !blocks.some((b) => b.n === cfg.maxN)) blocks.push(cur);
  if (blocks.length !== cfg.maxN) {
    throw new Error(`${cfg.nomeBase}: esperava ${cfg.maxN} questões, encontrei ${blocks.length}`);
  }

  const visRe =
    /\b(figura|figuras|gráfico|gráficos|tabela|tabelas|mapa|mapas|charge|tirinha|tirinhas|quadrinho|quadrinhos|imagem|imagens|ilustração|ilustrações|esquema|esquemas|fotografia|diagrama|fluxograma)\b/i;
  const undRe = /\b(sublinhad[oa]s?|grifad[oa]s?|destacad[oa]s?|em negrito|negritad[oa]s?|itálico)\b/i;
  const permitidas = new Set(cfg.allowlist);

  const questoes = [];
  const excluidas = [];
  for (const b of blocks) {
    const altStartFcc = /^\(([A-E])\)\s*(.*)$/;
    const altStartIb = /(?:^|\s)([a-e])\)\s*/g;
    let firstAlt = -1;
    const alts = new Map();
    if (cfg.kind === 'fcc') {
      for (let i = 0; i < b.lines.length; i += 1) {
        if (altStartFcc.test(b.lines[i])) {
          firstAlt = i;
          break;
        }
      }
      let curLet = null;
      for (const line of firstAlt >= 0 ? b.lines.slice(firstAlt) : []) {
        const mm = line.match(altStartFcc);
        if (mm) {
          curLet = mm[1];
          alts.set(curLet, [mm[2]]);
        } else if (curLet) {
          alts.get(curLet).push(line);
        }
      }
    } else {
      for (let i = 0; i < b.lines.length; i += 1) {
        altStartIb.lastIndex = 0;
        if (altStartIb.test(b.lines[i])) {
          firstAlt = i;
          break;
        }
      }
      let curLet = null;
      for (const line of firstAlt >= 0 ? b.lines.slice(firstAlt) : []) {
        altStartIb.lastIndex = 0;
        const ms = [...line.matchAll(altStartIb)];
        if (ms.length === 0) {
          if (curLet) alts.get(curLet).push(line);
          continue;
        }
        if (ms[0].index > 0 && curLet) {
          alts.get(curLet).push(line.slice(0, ms[0].index).trim());
        }
        for (let j = 0; j < ms.length; j += 1) {
          const letra = ms[j][1].toUpperCase();
          const start = ms[j].index + ms[j][0].length;
          const end = j + 1 < ms.length ? ms[j + 1].index : line.length;
          curLet = letra;
          alts.set(letra, [line.slice(start, end).trim()]);
        }
      }
    }

    const enunciado = joinLines(firstAlt >= 0 ? b.lines.slice(0, firstAlt) : b.lines);
    const alternativas = ['A', 'B', 'C', 'D', 'E'].map((letra) => ({
      letra,
      texto: alts.has(letra) ? joinLines(alts.get(letra)) : '',
    }));
    const altOk =
      firstAlt >= 0 &&
      alternativas.every((a) => a.texto.trim().length > 0) &&
      alts.size === 5;
    const full = b.lines.join(' ');
    const g = gab.get(b.n) ?? null;
    const motivo = [];

    if (!altOk) motivo.push('alternativas não extraídas com segurança');
    if (!enunciado) motivo.push('enunciado vazio');
    if (!g || !/^[A-E]$/.test(g)) {
      motivo.push(
        g === '*'
          ? 'questão anulada no gabarito oficial'
          : `gabarito oficial sem letra A-E (${g ?? '?'})`,
      );
    }
    if (!permitidas.has(b.n) && visRe.test(full)) {
      motivo.push(`depende de imagem/figura/tabela não preservada (${(full.match(visRe) ?? [''])[0]})`);
    }
    if (!permitidas.has(b.n) && undRe.test(full)) {
      motivo.push(`depende de formatação não preservada (${(full.match(undRe) ?? [''])[0]})`);
    }
    if (cfg.ano === 2020 && b.n === 13) {
      motivo.push('alternativas em frações e colunas não preservadas');
    }

    const subj = subjectFor(cfg, b.n);
    const textoApoio =
      b.n >= cfg.shared.from && b.n <= cfg.shared.to ? sharedText : null;
    const importar = motivo.length === 0;
    const item = {
      numero: b.n,
      materia_slug: subj.slug,
      assunto: subj.assunto,
      enunciado,
      texto_apoio: textoApoio,
      gabarito_original: g,
      anulada_original: g === '*',
      status_inicial: 'pendente_revisao',
      bloqueio_aprovacao: null,
      importar,
      motivo_exclusao: importar ? null : motivo.join('; '),
      observacao_importacao: null,
      alternativas,
    };
    questoes.push(item);
    if (!importar) excluidas.push(item);
  }

  // Conferência de cobertura: todo texto incluído precisa existir no PDF.
  for (const q of questoes.filter((x) => x.importar)) {
    const alvo = [
      q.enunciado,
      q.texto_apoio ?? '',
      ...q.alternativas.map((a) => a.texto),
    ].join(' ');
    const faltando = missingTokens(alvo, textoProva);
    if (faltando.length > 0) {
      throw new Error(
        `${cfg.nomeBase} Q${q.numero}: tokens ausentes no PDF: ${faltando.slice(0, 12).join(' ')}`,
      );
    }
  }

  const json = {
    prova: {
      slug: cfg.slug,
      titulo: cfg.titulo,
      concurso_slug: 'pm-ba',
      cargo_slug: 'soldado',
      banca: cfg.banca,
      ano: cfg.ano,
      data_prova: cfg.data_prova,
      edital: cfg.edital,
      arquivo_prova: `provas-pm-ba/${cfg.arquivo_prova}`,
      arquivo_gabarito: `provas-pm-ba/${cfg.arquivo_gabarito}`,
      gabarito_tipo: 'definitivo',
      fonte_url: null,
      observacoes: cfg.observacoes,
    },
    materias: cfg.materias,
    questoes,
  };

  const jsonPath = path.join(importDir, `${cfg.nomeBase}.json`);
  await fs.writeFile(jsonPath, `${JSON.stringify(json, null, 2)}\n`, 'utf8');

  const incluidas = questoes.filter((q) => q.importar);
  const sql = [];
  const push = (...linhas) => sql.push(...linhas);
  const totalAlternativas = incluidas.reduce((s, q) => s + q.alternativas.length, 0);
  const omitidas = excluidas.map((q) => `Q${q.numero}`).join(', ');

  push(
    '-- ============================================================================',
    `-- Importa as questoes do Soldado PM-BA ${cfg.banca} ${cfg.ano} como rascunho (nao publica).`,
    '-- Executar depois das migracoes 001, 002 e 003 e, se aplicavel, depois das',
    '-- importacoes de 2009/2023 (os IDs desta importacao sao proprios e nao colidem).',
    `-- Fonte: supabase/importacoes/${cfg.nomeBase}.json`,
    `-- Conferido contra: provas-pm-ba/${cfg.arquivo_prova} e provas-pm-ba/${cfg.arquivo_gabarito}`,
    '-- Gerado por: scripts/gerar-importacoes-soldado-extras.mjs',
    '--',
    '-- Regras desta importacao:',
    "--   * toda questao NOVA nasce com status = 'rascunho', is_teste = false,",
    '--     ativo = true e observacao_importacao = NULL,',
    '--     independentemente de status_inicial do JSON (metadado legado de revisao);',
    `--   * ${cfg.oldPrefixNote};`,
    '--   * INSERT ... ON CONFLICT DO NOTHING: se o registro ja existir (inclusive',
    '--     publicado ou editado pela administracao), NADA e sobrescrito;',
    '--     alternativas e vinculos so sao inseridos para questoes que nao existiam;',
    '--   * a trava final so verifica as questoes NOVAS desta execucao;',
    '--   * o script nao inventa texto, nao desativa constraints e nao altera 001,',
    '--     002, 003 ou os outros SQLs/JSONs de importacao.',
    '--',
    `-- Total importado: ${incluidas.length} questoes e ${totalAlternativas} alternativas.`,
    `-- Questoes omitidas (${excluidas.length}): ${omitidas}.`,
    '--',
  );
  for (const q of excluidas) {
    push(`--   * Q${q.numero} NAO e inserida: ${q.motivo_exclusao}.`);
  }
  push('-- ============================================================================', 'begin;', '');

  if (cfg.materias.length > 0) {
    push('-- 1. Materias adicionais usadas por esta prova (idempotente por slug)');
    push('insert into public.materias (id, slug, nome, ordem) values');
    cfg.materias.forEach((m, i) => {
      const fim = i + 1 < cfg.materias.length ? ',' : '';
      push(`  ('${m.id}'::uuid, ${sqlText(m.slug)}, ${sqlText(m.nome)}, ${m.ordem})${fim}`);
    });
    push('on conflict (slug) do nothing;', '');
  }

  push('-- 2. Registra quais questoes desta prova ainda NAO existiam antes desta execucao');
  push(`create temporary table ${cfg.tempTable} (`);
  push('  id uuid primary key');
  push(') on commit drop;', '');
  push(`insert into ${cfg.tempTable} (id)`);
  push('select q.id');
  push('  from (values');
  incluidas.forEach((q, i) => {
    const fim = i + 1 < incluidas.length ? ',' : '';
    push(`    ('${qid(cfg, q.numero)}'::uuid)${fim}`);
  });
  push('  ) as q(id)');
  push(' where not exists (select 1 from public.questoes x where x.id = q.id);', '');

  push('-- 3. Questoes e alternativas (somente questoes que ainda nao existiam)');
  for (const q of incluidas) {
    const id = qid(cfg, q.numero);
    push(
      `-- Q${q.numero} - ${q.materia_slug} (${q.assunto}) | gabarito: ${q.gabarito_original}`,
      'insert into public.questoes',
      '  (id, materia_id, assunto, banca, ano, numero, enunciado, texto_apoio, imagem_url, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status, observacao_importacao)',
      'values (',
      `  '${id}'::uuid,`,
      `  (select id from public.materias where slug = ${sqlText(q.materia_slug)}),`,
      `  ${sqlText(q.assunto)},`,
      `  ${sqlText(cfg.banca)},`,
      `  ${cfg.ano},`,
      `  ${q.numero},`,
      `  ${sqlText(q.enunciado)},`,
      `  ${sqlText(q.texto_apoio)},`,
      '  null,',
      '  null,',
      '  \'definitivo\',',
      `  ${sqlText(q.gabarito_original)},`,
      `  ${q.anulada_original ? 'true' : 'false'},`,
      '  false,',
      '  true,',
      '  \'rascunho\',',
      '  null',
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
        `    ('${aid(cfg, q.numero, i + 1)}'::uuid, '${id}'::uuid, ${i + 1}::smallint, ${sqlText(alt.letra)}, ${sqlText(alt.texto)})${fim}`,
      );
    });
    push(
      '  ) as v(id, questao_id, ordem, letra, texto)',
      ` where exists (select 1 from ${cfg.tempTable} n where n.id = '${id}'::uuid)`,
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
    "  join public.concursos c on c.slug = 'pm-ba'",
    `  join ${cfg.tempTable} n on n.id = q.id`,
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
    `  select count(*) into v_novas from ${cfg.tempTable};`,
    '  select count(*) into v_inseridas',
    '    from public.questoes q',
    `    join ${cfg.tempTable} n on n.id = q.id;`,
    '  if v_inseridas <> v_novas then',
    "    raise exception 'Importacao abortada: % de % questoes novas nao foram inseridas.', v_novas - v_inseridas, v_novas;",
    '  end if;',
    '  select count(*) into v_fora',
    '    from public.questoes q',
    `    join ${cfg.tempTable} n on n.id = q.id`,
    "   where q.status <> 'rascunho' or q.is_teste or not q.ativo;",
    '  if v_fora > 0 then',
    "    raise exception 'Importacao abortada: % questao(oes) nova(s) nao ficaram como rascunho ativo e nao-teste.', v_fora;",
    '  end if;',
    '  select count(*) into v_alt',
    '    from public.alternativas a',
    `    join ${cfg.tempTable} n on n.id = a.questao_id;`,
    '  if v_alt <> v_novas * 5 then',
    "    raise exception 'Importacao abortada: esperava % alternativas para as questoes novas, encontrei %.', v_novas * 5, v_alt;",
    '  end if;',
    '  select count(*) into v_vinculos',
    '    from public.questao_concursos qc',
    `    join ${cfg.tempTable} n on n.id = qc.questao_id`,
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

  const sqlPath = path.join(importDir, `importar_${cfg.nomeBase}.sql`);
  await fs.writeFile(sqlPath, sql.join('\n'), 'utf8');
  console.log(
    `${cfg.nomeBase}: ${incluidas.length} incluidas, ${excluidas.length} excluidas (${omitidas})`,
  );
}

for (const cfg of CONFIGS) {
  await processar(cfg);
}

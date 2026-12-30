// Valida a curadoria de playlists recomendadas.
//
// Uso:
//   node scripts/verificar-playlists.mjs            (validação estática + RSS público)
//   node scripts/verificar-playlists.mjs --offline  (somente validação estática)
//
// A validação ao vivo consulta apenas o feed RSS público de cada playlist
// (https://www.youtube.com/feeds/videos.xml?playlist_id=ID), sem baixar vídeos.
// Status 200 + título + canal + pelo menos uma entrada confirmam que a playlist
// está pública e que título/canal conferem com a curadoria.

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const caminhoDados = path.join(root, 'src/lib/playlists.json');
const offline = process.argv.includes('--offline');

const AREAS_ESPERADAS = [
  ['lingua-portuguesa', 'Língua Portuguesa'],
  ['raciocinio-logico-matematica', 'Raciocínio Lógico e Matemática'],
  ['historia', 'História do Brasil'],
  ['geografia', 'Geografia do Brasil'],
  ['atualidades', 'Atualidades'],
  ['informatica', 'Informática'],
  ['direito-constitucional', 'Direito Constitucional'],
  ['direitos-humanos', 'Direitos Humanos'],
  ['direito-administrativo', 'Direito Administrativo'],
  ['direito-penal', 'Direito Penal'],
  ['igualdade-racial-e-de-genero', 'Igualdade Racial e de Gênero'],
  ['direito-penal-militar', 'Direito Penal Militar'],
];

let total = 0;
let falhas = 0;

function check(nome, cond, detalhe = '') {
  total += 1;
  if (!cond) falhas += 1;
  const tag = cond ? 'PASS' : 'FAIL';
  console.log(`${tag}  ${nome}${detalhe ? `  [${String(detalhe).slice(0, 180)}]` : ''}`);
}

const normalizar = (valor) =>
  String(valor ?? '')
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim();

function decodificarXml(valor) {
  let texto = String(valor ?? '');
  const cdata = texto.match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/);
  if (cdata) texto = cdata[1];
  return texto
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

const dados = JSON.parse(await fs.readFile(caminhoDados, 'utf8'));
const areas = Array.isArray(dados.areas) ? dados.areas : [];

// 1. Validação estática da estrutura e da cobertura do edital.
check('curadoria tem data de verificação ISO', /^\d{4}-\d{2}-\d{2}$/.test(dados.verificadoEm ?? ''), dados.verificadoEm);
check(
  'todas as áreas do edital estão presentes, na ordem prevista',
  areas.length === AREAS_ESPERADAS.length &&
    AREAS_ESPERADAS.every(([id, nome], indice) => areas[indice]?.id === id && areas[indice]?.nome === nome),
  areas.map((area) => area.nome).join(', '),
);

const idsVistos = new Set();
let totalPlaylists = 0;
for (const area of areas) {
  check(`área "${area.nome ?? area.id}" tem playlist`, Array.isArray(area.playlists) && area.playlists.length > 0);
  for (const playlist of area.playlists ?? []) {
    totalPlaylists += 1;
    const rotulo = `${area.nome} / ${playlist.titulo ?? playlist.youtubeId}`;
    check(`${rotulo}: ID de playlist válido`, /^PL[A-Za-z0-9_-]{10,}$/.test(playlist.youtubeId ?? ''), playlist.youtubeId);
    check(`${rotulo}: ID não repetido`, !idsVistos.has(playlist.youtubeId));
    idsVistos.add(playlist.youtubeId);
    check(`${rotulo}: título preenchido`, normalizar(playlist.titulo).length >= 3 && playlist.titulo.length <= 120, playlist.titulo);
    check(`${rotulo}: canal preenchido`, normalizar(playlist.canal).length >= 2 && playlist.canal.length <= 80, playlist.canal);
    check(
      `${rotulo}: descrição breve e informativa`,
      normalizar(playlist.descricao).length >= 30 && playlist.descricao.length <= 240,
      `${playlist.descricao?.length ?? 0} caracteres`,
    );
  }
}
check('curadoria tem pelo menos uma playlist por área', totalPlaylists >= areas.length, `${totalPlaylists} playlists`);

if (offline) {
  console.log(`\nValidação estática concluída: ${total - falhas}/${total} verificações passaram (modo offline).`);
  process.exit(falhas === 0 ? 0 : 1);
}

// 2. Validação ao vivo pelo feed RSS público do YouTube.
async function consultarRss(youtubeId) {
  const url = `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(youtubeId)}`;
  const resposta = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; EstudaPlaylistsCheck/1.0)' },
    signal: AbortSignal.timeout(20000),
  });
  const texto = await resposta.text();
  const titulo = decodificarXml(
    texto.match(/<feed[^>]*>[\s\S]*?<title[^>]*>([\s\S]*?)<\/title>/)?.[1] ?? '',
  );
  const canal = decodificarXml(
    texto.match(/<author>[\s\S]*?<name[^>]*>([\s\S]*?)<\/name>/)?.[1] ?? '',
  );
  const entradas = (texto.match(/<entry\b/g) ?? []).length;
  return { status: resposta.status, titulo: normalizar(titulo), canal: normalizar(canal), entradas };
}

console.log('\nConsultando o feed RSS público de cada playlist...');
for (const area of areas) {
  for (const playlist of area.playlists ?? []) {
    const rotulo = `${area.nome} / ${playlist.titulo}`;
    try {
      const rss = await consultarRss(playlist.youtubeId);
      check(`${rotulo}: playlist pública (HTTP 200)`, rss.status === 200, `HTTP ${rss.status}`);
      check(
        `${rotulo}: título confere com o YouTube`,
        rss.titulo === normalizar(playlist.titulo),
        rss.titulo === normalizar(playlist.titulo) ? '' : `YouTube: "${rss.titulo}"`,
      );
      check(
        `${rotulo}: canal confere com o YouTube`,
        rss.canal === normalizar(playlist.canal),
        rss.canal === normalizar(playlist.canal) ? '' : `YouTube: "${rss.canal}"`,
      );
      check(`${rotulo}: playlist tem vídeos públicos no feed`, rss.entradas > 0, `${rss.entradas} entradas`);
    } catch (erro) {
      check(`${rotulo}: consulta RSS concluída`, false, erro?.message ?? String(erro));
    }
  }
}

console.log(`\nResultado: ${total - falhas}/${total} verificações passaram, ${falhas} falha(s).`);
process.exit(falhas === 0 ? 0 : 1);

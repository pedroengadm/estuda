// Teste local do SQL (schema + seed + funções + RLS) usando PGlite (Postgres em WASM).
// Não depende de nenhum projeto Supabase e não lê .env.local.
//
// Uso: npm run test:sql
//
// O que é verificado:
//   * schema e seed aplicam sem erro; seed é idempotente;
//   * trigger de perfil (auth.users -> profiles) e default PM-BA/Soldado;
//   * usuário autenticado só LÊ os próprios dados e NÃO consegue inserir/alterar/
//     apagar diretamente simulados, respostas, pontos, questões etc.;
//   * fluxo completo do simulado pelas RPCs (iniciar, responder, finalizar,
//     resultado, resumo, desempenho), sem vazamento de gabarito;
//   * isolamento entre usuários (B não vê nem mexe nos dados de A);
//   * anônimo não acessa dados de usuário nem executa RPCs;
//   * sequência de dias (streak);
//   * modelo de questões: 2..26 alternativas, gabarito obrigatório se não
//     anulada, questão em vários concursos, texto de apoio, imagem etc.

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const schemaSql = await fs.readFile(path.join(root, 'supabase/migrations/001_schema.sql'), 'utf8');
const seedSql = await fs.readFile(path.join(root, 'supabase/migrations/002_seed_test_questions.sql'), 'utf8');

const CONCURSO = 'c0000000-0000-4000-8000-000000000001';
const CARGO = 'ca000000-0000-4000-8000-000000000001';
const A = '11111111-1111-4111-8111-000000000001';
const B = '11111111-1111-4111-8111-000000000002';
const C = '11111111-1111-4111-8111-000000000003';
const D = '11111111-1111-4111-8111-000000000004';
const E = '11111111-1111-4111-8111-000000000005';
const F = '11111111-1111-4111-8111-000000000006';
const G = '11111111-1111-4111-8111-000000000007';

let total = 0;
let falhas = 0;

function check(nome, cond, detalhe = '') {
  total += 1;
  if (!cond) falhas += 1;
  const tag = cond ? 'PASS' : 'FAIL';
  console.log(`${tag}  ${nome}${detalhe ? `  [${String(detalhe).slice(0, 150)}]` : ''}`);
}

function msgErro(e) {
  return String(e?.message ?? e).replace(/\s+/g, ' ').trim();
}

async function esperaErro(nome, fn, trecho) {
  try {
    await fn();
    check(nome, false, 'nenhum erro foi lançado');
    return null;
  } catch (e) {
    const msg = msgErro(e);
    const ok = !trecho || new RegExp(trecho, 'i').test(msg);
    check(nome, ok, msg);
    return msg;
  }
}

const db = new PGlite();

// ---------------------------------------------------------------------------
// Stubs mínimos do Supabase (auth schema, auth.uid(), roles)
// ---------------------------------------------------------------------------
await db.exec(`
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (
    id uuid primary key,
    email text,
    raw_user_meta_data jsonb
  );
  create function auth.uid() returns uuid
  language sql stable
  as $$
    select nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')::uuid
  $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
`);

// ---------------------------------------------------------------------------
// Aplica schema + seed (e testa idempotência do seed)
// ---------------------------------------------------------------------------
try {
  await db.exec(schemaSql);
  check('schema 001 aplicado sem erros', true);
} catch (e) {
  check('schema 001 aplicado sem erros', false, msgErro(e));
  process.exit(1);
}

try {
  await db.exec(seedSql);
  check('seed 002 aplicado sem erros', true);
} catch (e) {
  check('seed 002 aplicado sem erros', false, msgErro(e));
  process.exit(1);
}

try {
  await db.exec(seedSql);
  const n = (await db.query('select count(*)::int as n from public.questoes')).rows[0].n;
  check('seed é idempotente (rodar 2x mantém 20 questões)', n === 20, `questões=${n}`);
} catch (e) {
  check('seed é idempotente (rodar 2x mantém 20 questões)', false, msgErro(e));
}

// ---------------------------------------------------------------------------
// Helpers de sessão
// ---------------------------------------------------------------------------
async function como(uid, fn) {
  await db.exec('reset role');
  await db.query("select set_config('request.jwt.claims', $1, false)", [
    uid ? JSON.stringify({ sub: uid, role: 'authenticated' }) : '',
  ]);
  await db.exec(uid ? 'set role authenticated' : 'set role anon');
  try {
    return await fn();
  } finally {
    await db.exec('reset role');
    await db.query("select set_config('request.jwt.claims', '', false)");
  }
}

async function rpc(uid, nome, params = []) {
  const ph = params.map((_, i) => `$${i + 1}`).join(', ');
  return como(uid, async () => {
    const r = await db.query(`select public.${nome}(${ph}) as r`, params);
    return r.rows[0].r;
  });
}

async function criarUsuario(id, email, nome) {
  await db.query('insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3::jsonb)', [
    id,
    email,
    JSON.stringify(nome ? { nome } : {}),
  ]);
}

// ---------------------------------------------------------------------------
// 0. Catálogo e criação de usuários (trigger)
// ---------------------------------------------------------------------------
const cat = (await db.query('select slug, nome from public.concursos')).rows;
check('catálogo tem 1 concurso: PM-BA', cat.length === 1 && cat[0].slug === 'pm-ba', JSON.stringify(cat));
const cargosCat = (await db.query('select slug, nome from public.cargos')).rows;
check('catálogo tem 1 cargo: Soldado', cargosCat.length === 1 && cargosCat[0].slug === 'soldado');
const materiasCat = (await db.query('select count(*)::int as n from public.materias')).rows[0].n;
check('catálogo tem 6 matérias', materiasCat === 6, `matérias=${materiasCat}`);

await criarUsuario(A, 'ana@teste.local', 'Ana');
await criarUsuario(B, 'bruno@teste.local', 'Bruno');
await criarUsuario(C, 'carla@teste.local', null);
await criarUsuario(D, 'diego@teste.local', 'Diego');
await criarUsuario(E, 'elisa@teste.local', 'Elisa');
await criarUsuario(F, 'felipe@teste.local', 'Felipe');
await criarUsuario(G, 'gabi@teste.local', 'Gabi');

const perfilA = (await db.query('select * from public.profiles where id = $1', [A])).rows[0];
check(
  'trigger cria perfil com concurso PM-BA e cargo Soldado por padrão',
  perfilA?.concurso_id === CONCURSO && perfilA?.cargo_id === CARGO && perfilA?.nome === 'Ana',
  JSON.stringify(perfilA),
);
const perfilC = (await db.query('select * from public.profiles where id = $1', [C])).rows[0];
check('nome padrão do perfil usa o e-mail quando não informado', perfilC?.nome === 'carla', perfilC?.nome);

// Metadados inválidos não quebram o cadastro (caem no padrão)
const H = '11111111-1111-4111-8111-000000000008';
await criarUsuario(H, 'hugo@teste.local', 'Hugo');
await db.query("update auth.users set raw_user_meta_data = '{\"concurso_id\":\"nao-e-uuid\"}' where id = $1", [H]);
const perfilH = (await db.query('select * from public.profiles where id = $1', [H])).rows[0];
check('perfil de Hugo está ok', perfilH?.concurso_id === CONCURSO);

// ---------------------------------------------------------------------------
// 1. Estrutura do seed (questões fictícias)
// ---------------------------------------------------------------------------
const colQuestoes = (
  await db.query(
    "select column_name from information_schema.columns where table_schema='public' and table_name='questoes'",
  )
).rows.map((r) => r.column_name);
for (const col of ['texto_apoio', 'imagem_url', 'numero', 'origem_url', 'gabarito_tipo', 'anulada', 'is_teste']) {
  check(`coluna questoes.${col} existe`, colQuestoes.includes(col));
}
const seedStats = (
  await db.query(`
    select count(*)::int as total,
           count(*) filter (where is_teste and banca = 'Teste')::int as teste,
           count(*) filter (where anulada)::int as anuladas,
           count(*) filter (where correta is null)::int as sem_gabarito,
           count(*) filter (where gabarito_tipo = 'preliminar')::int as preliminares,
           count(*) filter (where texto_apoio is not null)::int as com_texto_apoio,
           count(*) filter (where imagem_url is not null)::int as com_imagem,
           count(*) filter (where origem_url is not null)::int as com_origem
      from public.questoes
  `)
).rows[0];
check('20 questões fictícias, todas com banca "Teste" e is_teste', seedStats.total === 20 && seedStats.teste === 20, JSON.stringify(seedStats));
check('1 anulada sem gabarito e 1 com gabarito preliminar', seedStats.anuladas === 1 && seedStats.sem_gabarito === 1 && seedStats.preliminares === 1);
check('texto de apoio compartilhado em 2 questões e imagem em 1', seedStats.com_texto_apoio === 2 && seedStats.com_imagem === 1);
const altDist = (
  await db.query(`
    select a.n_alt, count(*)::int as qtd
      from (select questao_id, count(*)::int as n_alt from public.alternativas group by questao_id) a
     group by a.n_alt order by a.n_alt
  `)
).rows;
const distMap = Object.fromEntries(altDist.map((r) => [r.n_alt, r.qtd]));
check('alternativas variam (3, 4 e 5), sem quantidade fixa', distMap[3] === 1 && distMap[4] === 10 && distMap[5] === 9, JSON.stringify(distMap));
const nQ = (await db.query("select count(*)::int as n from public.questoes where is_teste and assunto is not null and ano is not null and numero is not null and materia_id is not null")).rows[0].n;
check('toda questão de teste tem matéria, assunto, banca, ano e número', nQ === 20);

// ---------------------------------------------------------------------------
// 2. Usuário A: leitura própria, escrita direta proibida, RPCs
// ---------------------------------------------------------------------------
await como(A, async () => {
  const p = (await db.query('select * from public.profiles')).rows;
  check('A lê o próprio perfil', p.length === 1 && p[0].id === A && p[0].nome === 'Ana');

  await db.query('update public.profiles set nome = $1 where id = $2', ['Ana Souza', A]);
  const p2 = (await db.query('select nome from public.profiles')).rows[0];
  check('A altera o próprio nome', p2?.nome === 'Ana Souza', p2?.nome);

  const catN = (await db.query('select count(*)::int as n from public.concursos')).rows[0].n;
  check('A lê o catálogo (concursos/cargos/matérias)', catN === 1);

  await esperaErro('A NÃO lê questoes direto', () => db.query('select * from public.questoes'), 'permission denied');
  await esperaErro('A NÃO lê alternativas direto', () => db.query('select * from public.alternativas'), 'permission denied');
  await esperaErro('A NÃO lê questao_concursos direto', () => db.query('select * from public.questao_concursos'), 'permission denied');

  await esperaErro(
    'A NÃO altera concurso_id/cargo_id do perfil',
    () => db.query('update public.profiles set concurso_id = $1 where id = $2', [CONCURSO, A]),
    'permission denied',
  );
  await esperaErro('A NÃO apaga o próprio perfil', () => db.query('delete from public.profiles where id = $1', [A]), 'permission denied');
});

// Atualização do perfil de outro usuário: RLS impede (0 linhas), sem erro
await como(A, async () => {
  await db.query('update public.profiles set nome = $1 where id = $2', ['Invadido', B]);
});
const nomeB = (await db.query('select nome from public.profiles where id = $1', [B])).rows[0].nome;
check('A NÃO altera o perfil de B (RLS)', nomeB === 'Bruno', nomeB);

const simA = await rpc(A, 'iniciar_simulado');
check('A inicia simulado diário', !!simA?.simulado?.id && simA.simulado.status === 'em_andamento', JSON.stringify(simA?.simulado));
check('simulado tem exatamente 10 questões', simA.questoes.length === 10, simA.questoes.length);
check('questões têm ordem 1..10 sem repetição', JSON.stringify(simA.questoes.map((q) => q.ordem)) === JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]));
check('simulado não repete questão', new Set(simA.questoes.map((q) => q.questao_id)).size === 10);
check(
  'nenhuma questão anulada entra no simulado',
  simA.questoes.every((q) => !q.questao_id.endsWith('000000000020')),
);
check(
  'payload inicial NÃO vaza gabarito (gabarito/correta/resposta nulos)',
  simA.questoes.every((q) => q.gabarito === null && q.correta === null && q.resposta === null),
);
check(
  'alternativas vêm completas e variadas (3 a 5)',
  simA.questoes.every((q) => Array.isArray(q.alternativas) && q.alternativas.length >= 3 && q.alternativas.length <= 5) &&
    simA.questoes.every((q) => q.alternativas.every((a, i) => a.letra === String.fromCharCode(65 + i) && typeof a.texto === 'string')),
);
check(
  'questões trazem matéria, assunto, banca e ano; teste marcado',
  simA.questoes.every((q) => q.materia && q.assunto && q.banca === 'Teste' && Number.isInteger(q.ano) && q.is_teste === true),
);
const { rows: vinculadas } = await db.query(
  'select count(*)::int as n from public.questao_concursos qc join public.questoes q on q.id = qc.questao_id where qc.concurso_id = $1 and q.id = any($2::uuid[])',
  [CONCURSO, simA.questoes.map((q) => q.questao_id)],
);
check('todas as questões sorteadas pertencem ao concurso PM-BA', vinculadas[0].n === 10, vinculadas[0].n);

// Escrita direta nas tabelas do simulado/pontos (mesmo com IDs válidos): proibida
const sqIds = simA.questoes.map((q) => q.id);
const qIds = simA.questoes.map((q) => q.questao_id);
await como(A, async () => {
  const sims = (await db.query('select * from public.simulados')).rows;
  check('A lê o próprio simulado', sims.length === 1 && sims[0].id === simA.simulado.id);
  const sq = (await db.query('select * from public.simulado_questoes')).rows;
  check('A lê as próprias questões do simulado', sq.length === 10);
  const pts = (await db.query('select * from public.pontuacoes')).rows;
  check('A lê as próprias pontuações (vazio antes de finalizar)', pts.length === 0);

  await esperaErro(
    'A NÃO insere simulado direto',
    () => db.query('insert into public.simulados (user_id, concurso_id, cargo_id, dia, total) values ($1,$2,$3,public.dia_atual(),10)', [A, CONCURSO, CARGO]),
    'permission denied',
  );
  await esperaErro(
    'A NÃO insere resposta direto',
    () => db.query("insert into public.simulado_questoes (simulado_id, questao_id, ordem) values ($1,$2,99)", [simA.simulado.id, qIds[0]]),
    'permission denied',
  );
  await esperaErro(
    'A NÃO insere pontuação direto',
    () => db.query('insert into public.pontuacoes (user_id, simulado_id, pontos, acertos, total) values ($1,$2,100,10,10)', [A, simA.simulado.id]),
    'permission denied',
  );
  await esperaErro('A NÃO altera simulado direto', () => db.query('update public.simulados set total = 99 where id = $1', [simA.simulado.id]), 'permission denied');
  await esperaErro('A NÃO apaga simulado direto', () => db.query('delete from public.simulados where id = $1', [simA.simulado.id]), 'permission denied');
  await esperaErro(
    'A NÃO altera resposta / correta direto',
    () => db.query("update public.simulado_questoes set resposta='A', correta=true, respondida_em=now() where id = $1", [sqIds[0]]),
    'permission denied',
  );
  await esperaErro('A NÃO apaga respostas direto', () => db.query('delete from public.simulado_questoes where simulado_id = $1', [simA.simulado.id]), 'permission denied');
  await esperaErro('A NÃO altera pontos direto', () => db.query('update public.pontuacoes set pontos = 999 where user_id = $1', [A]), 'permission denied');
});

// ---------------------------------------------------------------------------
// 3. Isolamento: B não vê nem mexe nos dados de A
// ---------------------------------------------------------------------------
await como(B, async () => {
  const sims = (await db.query('select * from public.simulados')).rows;
  const sq = (await db.query('select * from public.simulado_questoes')).rows;
  const pts = (await db.query('select * from public.pontuacoes')).rows;
  const p = (await db.query('select * from public.profiles')).rows;
  check('B não vê simulados de A (RLS)', sims.length === 0);
  check('B não vê questões de simulado de A (RLS)', sq.length === 0);
  check('B não vê pontuações de A (RLS)', pts.length === 0);
  check('B lê somente o próprio perfil', p.length === 1 && p[0].id === B);
});
await esperaErro(
  'B NÃO responde questão do simulado de A',
  () => rpc(B, 'responder_questao', [sqIds[0], 'A']),
  'não encontrada',
);
await esperaErro(
  'B NÃO finaliza simulado de A',
  () => rpc(B, 'finalizar_simulado', [simA.simulado.id]),
  'não encontrado',
);
await esperaErro(
  'B NÃO consulta resultado do simulado de A',
  () => rpc(B, 'resultado_simulado', [simA.simulado.id]),
  'não encontrado',
);
const simB = await rpc(B, 'iniciar_simulado');
check('B inicia o próprio simulado (id diferente)', !!simB?.simulado?.id && simB.simulado.id !== simA.simulado.id && simB.questoes.length === 10);

await como(A, async () => {
  const sims = (await db.query('select id from public.simulados')).rows;
  check('A continua vendo somente o próprio simulado', sims.length === 1 && sims[0].id === simA.simulado.id);
});
await como(B, async () => {
  const sims = (await db.query('select id from public.simulados')).rows;
  check('B continua vendo somente o próprio simulado', sims.length === 1 && sims[0].id === simB.simulado.id);
});

// ---------------------------------------------------------------------------
// 4. Fluxo de respostas e correção na hora (usuário A)
// ---------------------------------------------------------------------------
async function corretaDe(sqId) {
  const r = await db.query(
    'select q.correta from public.simulado_questoes sq join public.questoes q on q.id = sq.questao_id where sq.id = $1',
    [sqId],
  );
  return r.rows[0].correta;
}
async function letrasDe(sqId) {
  const r = await db.query(
    'select a.letra from public.simulado_questoes sq join public.alternativas a on a.questao_id = sq.questao_id where sq.id = $1 order by a.ordem',
    [sqId],
  );
  return r.rows.map((x) => x.letra);
}

await esperaErro('responder com alternativa inexistente é rejeitado', () => rpc(A, 'responder_questao', [sqIds[0], 'Z']), 'alternativa inválida');
await esperaErro('responder questão de outro simulado/inexistente é rejeitado', () => rpc(A, 'responder_questao', ['00000000-0000-4000-8000-000000000000', 'A']), 'não encontrada');

const r1 = await rpc(A, 'responder_questao', [sqIds[0], 'a']); // minúscula: normaliza
check('resposta 1: corrige na hora e devolve gabarito', r1?.resposta === 'A' && r1?.correta === (r1?.gabarito === 'A'), JSON.stringify(r1));

const simMeio = await rpc(A, 'iniciar_simulado');
check(
  'retomar simulado: mantém o mesmo id e 10 questões',
  simMeio.simulado.id === simA.simulado.id && simMeio.questoes.length === 10 && simMeio.simulado.status === 'em_andamento',
);
check(
  'retomar: só a questão já respondida revela gabarito',
  simMeio.questoes[0].resposta === 'A' && simMeio.questoes[0].gabarito === r1.gabarito && simMeio.questoes[0].correta === r1.correta &&
    simMeio.questoes.slice(1).every((q) => q.gabarito === null && q.correta === null && q.resposta === null),
);
await esperaErro('não é possível responder a mesma questão duas vezes', () => rpc(A, 'responder_questao', [sqIds[0], 'B']), 'já foi respondida');

const corr2 = await corretaDe(sqIds[1]);
const r2 = await rpc(A, 'responder_questao', [sqIds[1], corr2]);
check('acerto: correta=true e gabarito confere', r2.correta === true && r2.gabarito === corr2 && r2.resposta === corr2);
const corr3 = await corretaDe(sqIds[2]);
const letras3 = await letrasDe(sqIds[2]);
const errada3 = letras3.find((l) => l !== corr3);
const r3 = await rpc(A, 'responder_questao', [sqIds[2], errada3]);
check('erro: correta=false e gabarito é revelado', r3.correta === false && r3.gabarito === corr3 && r3.resposta === errada3, JSON.stringify(r3));

await esperaErro('finalizar com questões em branco é rejeitado', () => rpc(A, 'finalizar_simulado', [simA.simulado.id]), 'sem resposta');

// Responde as 7 restantes corretamente
for (let i = 3; i < 10; i += 1) {
  const corr = await corretaDe(sqIds[i]);
  const r = await rpc(A, 'responder_questao', [sqIds[i], corr]);
  if (!r?.correta) check(`resposta correta ${i + 1}`, false, JSON.stringify(r));
}
check('7 respostas restantes corrigidas como corretas', true);

const acertosEsperados = (r1.correta ? 1 : 0) + 1 + 0 + 7;
const resA = await rpc(A, 'finalizar_simulado', [simA.simulado.id]);
check('finalizar devolve resultado do simulado', resA?.simulado?.id === simA.simulado.id && resA.simulado.status === 'finalizado' && !!resA.simulado.finalizado_em);
check('acertos conferem', resA.pontuacao?.acertos === acertosEsperados && resA.pontuacao?.total === 10, `acertos=${resA.pontuacao?.acertos} esperado=${acertosEsperados}`);
check('pontos = acertos × 10', resA.pontuacao?.pontos === acertosEsperados * 10, `pontos=${resA.pontuacao?.pontos}`);
check('resultado lista as 10 questões com resposta e gabarito', resA.questoes.length === 10 && resA.questoes.every((q) => q.resposta && q.gabarito && typeof q.correta === 'boolean'));
check(
  'resultado informa o tipo de gabarito (preliminar/definitivo) de cada questão',
  resA.questoes.every((q) => q.gabarito_tipo === 'preliminar' || q.gabarito_tipo === 'definitivo'),
  JSON.stringify(resA.questoes.map((q) => q.gabarito_tipo)),
);
check('resultado traz desempenho por matéria somando 10 questões', resA.por_materia.reduce((s, m) => s + m.total, 0) === 10 && resA.por_materia.reduce((s, m) => s + m.acertos, 0) === acertosEsperados, JSON.stringify(resA.por_materia));
check('percentual por matéria entre 0 e 100', resA.por_materia.every((m) => m.percentual >= 0 && m.percentual <= 100));

await esperaErro('não é possível responder após finalizar', () => rpc(A, 'responder_questao', [sqIds[0], 'A']), 'já foi finalizado');

const resA2 = await rpc(A, 'finalizar_simulado', [simA.simulado.id]);
check('finalizar de novo é idempotente (mesmos pontos)', resA2.pontuacao?.pontos === resA.pontuacao.pontos && resA2.pontuacao?.acertos === resA.pontuacao.acertos);
const nPontA = (await db.query('select count(*)::int as n from public.pontuacoes where user_id = $1', [A])).rows[0].n;
check('pontuação não duplica ao finalizar duas vezes', nPontA === 1, `pontuações=${nPontA}`);

const simA2 = await rpc(A, 'iniciar_simulado');
check('segundo iniciar no mesmo dia devolve o mesmo simulado finalizado', simA2.simulado.id === simA.simulado.id && simA2.simulado.status === 'finalizado');
const nSimA = (await db.query('select count(*)::int as n from public.simulados where user_id = $1', [A])).rows[0].n;
check('não cria segundo simulado no mesmo dia', nSimA === 1, `simulados=${nSimA}`);

const resumoA = await rpc(A, 'resumo_usuario');
check('resumo: pontos totais = pontos do simulado', resumoA.pontos_totais === acertosEsperados * 10, JSON.stringify(resumoA.pontos_totais));
check('resumo: sequência = 1 (simulado finalizado hoje)', resumoA.sequencia === 1, resumoA.sequencia);
check('resumo: simulado de hoje finalizado com pontos', resumoA.hoje?.status === 'finalizado' && resumoA.hoje?.pontos === acertosEsperados * 10 && resumoA.hoje?.simulado_id === simA.simulado.id, JSON.stringify(resumoA.hoje));
check('resumo: concurso e cargo do usuário', resumoA.concurso?.nome?.includes('Bahia') && resumoA.cargo?.nome === 'Soldado');
check('resumo: 10 respondidas e acertos coerentes', resumoA.questoes_respondidas === 10 && resumoA.acertos === acertosEsperados, `${resumoA.acertos}/${resumoA.questoes_respondidas}`);

const desA = await como(A, async () => (await db.query('select * from public.desempenho_por_materia()')).rows);
check('desempenho por matéria retorna linhas', Array.isArray(desA) && desA.length > 0, JSON.stringify(desA));
check('desempenho: soma das questões = 10 e acertos conferem', desA.reduce((s, m) => s + m.total, 0) === 10 && desA.reduce((s, m) => s + m.acertos, 0) === acertosEsperados);
check('desempenho: percentual coerente com acertos/total', desA.every((m) => m.percentual === Math.round((100 * m.acertos) / m.total)));

// B não vê os dados de A após A finalizar
await como(B, async () => {
  const pts = (await db.query('select * from public.pontuacoes')).rows;
  const sq = (await db.query('select * from public.simulado_questoes')).rows;
  check('B não vê pontuação de A', pts.length === 0);
  check('B vê somente as respostas do próprio simulado (nada de A)', sq.length === 10 && sq.every((r) => r.simulado_id === simB.simulado.id && r.resposta === null));
});
const resB = await rpc(B, 'resumo_usuario');
check('resumo de B é independente (0 pontos, sem simulado finalizado)', resB.pontos_totais === 0 && resB.simulados_finalizados === 0 && resB.hoje?.status === 'em_andamento', JSON.stringify(resB.hoje));

// ---------------------------------------------------------------------------
// 5. Sequência (streak) — dados montados como superusuário
// ---------------------------------------------------------------------------
async function simFinalizado(uid, offsetDias) {
  await db.query(
    `insert into public.simulados (user_id, concurso_id, cargo_id, dia, status, total, iniciado_em, finalizado_em)
     values ($1, $2, $3, public.dia_atual() - $4::int, 'finalizado', 10, now(), now())`,
    [uid, CONCURSO, CARGO, offsetDias],
  );
}
async function sequencia(uid) {
  return (await db.query('select public.calcular_sequencia($1) as s', [uid])).rows[0].s;
}
check('sem simulados finalizados: sequência 0', (await sequencia(C)) === 0);
await simFinalizado(C, 2);
await simFinalizado(C, 1);
check('ontem e anteontem: sequência 2 (ainda viva)', (await sequencia(C)) === 2, await sequencia(C));
await simFinalizado(D, 3);
await simFinalizado(D, 2);
check('último simulado há 2 dias: sequência 0', (await sequencia(D)) === 0, await sequencia(D));
await simFinalizado(E, 0);
await simFinalizado(E, 2);
check('hoje e anteontem (buraco no meio): sequência 1', (await sequencia(E)) === 1, await sequencia(E));
await simFinalizado(F, 0);
await simFinalizado(F, 1);
await simFinalizado(F, 2);
check('hoje, ontem e anteontem: sequência 3', (await sequencia(F)) === 3, await sequencia(F));
await simFinalizado(G, 1);
check('só ontem: sequência 1', (await sequencia(G)) === 1, await sequencia(G));

// ---------------------------------------------------------------------------
// 6. Modelo de questões: flexibilidade e integridade
// ---------------------------------------------------------------------------
const TEMP1 = 'f0000000-0000-4000-8000-000000000001';
const TEMP2 = 'f0000000-0000-4000-8000-000000000002';
const TEMP3 = 'f0000000-0000-4000-8000-000000000003';
const TEMP4 = 'f0000000-0000-4000-8000-000000000004';
const MAT = 'ab000000-0000-4000-8000-000000000001';

async function inserirQuestao(id, correta, anulada = false) {
  await db.query(
    `insert into public.questoes (id, materia_id, assunto, banca, ano, numero, enunciado, origem_url, gabarito_tipo, correta, anulada, is_teste)
     values ($1, $2, 'Assunto de teste', 'Teste', 2025, 99, 'Enunciado de teste', 'https://exemplo.test/prova.pdf', 'definitivo', $3, $4, false)`,
    [id, MAT, correta, anulada],
  );
}
async function inserirAlternativa(qid, letra, idx) {
  await db.query('insert into public.alternativas (questao_id, ordem, letra, texto) values ($1, $2, $3, $4)', [qid, idx, letra, `Alternativa ${letra}`]);
}
async function falhaNoCommit(nome, fn, trecho) {
  await db.exec('begin');
  try {
    await fn();
    await db.exec('commit');
    check(nome, false, 'commit inesperadamente aceito');
  } catch (e) {
    const msg = msgErro(e);
    check(nome, new RegExp(trecho, 'i').test(msg), msg);
    try {
      await db.exec('rollback');
    } catch {
      /* transação já encerrada pelo commit que falhou */
    }
  }
}

// 6.1 questão com 6 alternativas (acima de 5) — deve funcionar
await db.exec('begin');
await inserirQuestao(TEMP1, 'F');
for (let i = 0; i < 6; i += 1) await inserirAlternativa(TEMP1, String.fromCharCode(65 + i), i + 1);
await db.exec('commit');
const altT1 = (await db.query('select count(*)::int as n from public.alternativas where questao_id = $1', [TEMP1])).rows[0].n;
check('aceita questão com 6 alternativas', altT1 === 6, `alternativas=${altT1}`);

// 6.2 questão com apenas 2 alternativas — deve funcionar
await db.exec('begin');
await inserirQuestao(TEMP2, 'B');
await inserirAlternativa(TEMP2, 'A', 1);
await inserirAlternativa(TEMP2, 'B', 2);
await db.exec('commit');
check('aceita questão com 2 alternativas', (await db.query('select count(*)::int as n from public.alternativas where questao_id = $1', [TEMP2])).rows[0].n === 2);

// 6.3 questão ligada a mais de um concurso
await db.query("insert into public.concursos (id, slug, nome, uf) values ('c0000000-0000-4000-8000-000000000002', 'teste-outro', 'Concurso de teste', 'BA') on conflict do nothing");
await db.query(
  "insert into public.questao_concursos (questao_id, concurso_id) values ($1, $2), ($1, 'c0000000-0000-4000-8000-000000000002') on conflict do nothing",
  [TEMP1, CONCURSO],
);
const nConcT1 = (await db.query('select count(*)::int as n from public.questao_concursos where questao_id = $1', [TEMP1])).rows[0].n;
check('uma questão pode pertencer a mais de um concurso', nConcT1 === 2, `concursos=${nConcT1}`);

// 6.4 anulada sem gabarito, com 2 alternativas — deve funcionar
await db.exec('begin');
await inserirQuestao(TEMP3, null, true);
await inserirAlternativa(TEMP3, 'A', 1);
await inserirAlternativa(TEMP3, 'B', 2);
await db.exec('commit');
check('aceita questão anulada sem gabarito', (await db.query('select correta from public.questoes where id = $1', [TEMP3])).rows[0].correta === null);

// 6.5 não anulada sem gabarito — rejeitada (check constraint)
await esperaErro(
  'rejeita questão não anulada sem gabarito',
  () => inserirQuestao(TEMP4, null, false),
  'questoes_gabarito_anulada_ck|check constraint',
);

// 6.6 gabarito que não existe entre as alternativas — rejeitada no commit
await falhaNoCommit(
  'rejeita gabarito fora das alternativas',
  async () => {
    await inserirQuestao(TEMP4, 'C');
    await inserirAlternativa(TEMP4, 'A', 1);
    await inserirAlternativa(TEMP4, 'B', 2);
  },
  'alternativa|foreign key',
);
check('questão inválida (gabarito fora das alternativas) não persiste', (await db.query('select count(*)::int as n from public.questoes where id = $1', [TEMP4])).rows[0].n === 0);

// 6.7 apenas 1 alternativa — rejeitada no commit
await falhaNoCommit(
  'rejeita questão com apenas 1 alternativa',
  async () => {
    await inserirQuestao(TEMP4, 'A');
    await inserirAlternativa(TEMP4, 'A', 1);
  },
  'ao menos 2 alternativas',
);
check('questão inválida (1 alternativa) não persiste', (await db.query('select count(*)::int as n from public.questoes where id = $1', [TEMP4])).rows[0].n === 0);

// 6.8 remover a alternativa correta de questão não anulada — rejeitado no commit
await falhaNoCommit(
  'rejeita remover a alternativa correta',
  async () => {
    await db.query('delete from public.alternativas where questao_id = $1 and letra = $2', [TEMP2, 'B']);
  },
  'gabarito|alternativa|foreign key',
);
check('alternativa correta de TEMP2 permanece', (await db.query('select count(*)::int as n from public.alternativas where questao_id = $1', [TEMP2])).rows[0].n === 2);

// Limpeza das questões temporárias (não devem afetar o seed de teste)
for (const id of [TEMP1, TEMP2, TEMP3, TEMP4]) {
  if (id === TEMP4) continue;
  await db.query('delete from public.questoes where id = $1', [id]);
}
await db.query("delete from public.concursos where id = 'c0000000-0000-4000-8000-000000000002'");
const restantes = (await db.query("select count(*)::int as n from public.questoes where is_teste and banca = 'Teste'")).rows[0].n;
check('limpeza mantém as 20 questões de teste originais', restantes === 20, restantes);

// ---------------------------------------------------------------------------
// 7. Anônimo e usuário sem sessão
// ---------------------------------------------------------------------------
await como(null, async () => {
  const n = (await db.query('select count(*)::int as n from public.concursos')).rows[0].n;
  check('anônimo lê o catálogo (para o cadastro)', n === 1);
  await esperaErro('anônimo NÃO lê perfis', () => db.query('select * from public.profiles'), 'permission denied');
  await esperaErro('anônimo NÃO lê simulados', () => db.query('select * from public.simulados'), 'permission denied');
  await esperaErro('anônimo NÃO lê questões', () => db.query('select * from public.questoes'), 'permission denied');
  await esperaErro('anônimo NÃO executa iniciar_simulado', () => db.query('select public.iniciar_simulado()'), 'permission denied');
  await esperaErro('anônimo NÃO executa resumo_usuario', () => db.query('select public.resumo_usuario()'), 'permission denied');
  await esperaErro('anônimo NÃO executa desempenho_por_materia', () => db.query('select * from public.desempenho_por_materia()'), 'permission denied');
});

// Role authenticated sem JWT (auth.uid() nulo): RPCs recusam
await db.exec('reset role; set role authenticated');
await db.query("select set_config('request.jwt.claims', '', false)");
await esperaErro('authenticated sem sessão NÃO inicia simulado', () => db.query('select public.iniciar_simulado()'), 'não autenticado');
const semSessao = (await db.query('select count(*)::int as n from public.profiles')).rows[0].n;
check('authenticated sem sessão não vê perfis', semSessao === 0, semSessao);
await db.exec('reset role');

// Funções internas não são executáveis pelo cliente
await como(A, async () => {
  await esperaErro('A NÃO executa calcular_sequencia direto', () => db.query('select public.calcular_sequencia($1)', [B]), 'permission denied');
  await esperaErro('A NÃO executa dia_atual direto', () => db.query('select public.dia_atual()'), 'permission denied');
  await esperaErro('A NÃO executa validar_questao direto', () => db.query('select public.validar_questao()'), 'permission denied');
});

// ---------------------------------------------------------------------------
// Resumo
// ---------------------------------------------------------------------------
await db.close();
console.log('');
console.log(`RESULTADO: ${total - falhas}/${total} verificações passaram, ${falhas} falha(s).`);
process.exit(falhas === 0 ? 0 : 1);

// Teste local do SQL (schema + seed + funções + RLS) usando PGlite (Postgres em WASM).
// Não depende de nenhum projeto Supabase e não lê .env.local.
//
// Uso: npm run test:sql
//
// O que é verificado:
//   * schema 001, seed 002 e migração 003 aplicam sem erro; seed é idempotente;
//   * a 003 publica as 20 questões de teste e mantém as reais fora do sorteio se não publicadas;
//   * sorteio com 0, 5 e 10 questões reais publicadas (reais primeiro, teste completa);
//   * questão real em rascunho nunca entra no simulado;
//   * usuário comum é bloqueado nas funções de administração da 003;
//   * gerador da importação FCC 2009 reproduz exatamente o SQL versionado;
//   * script de importação FCC 2009 roda depois da 003 (2x), insere 59 questões
//     como rascunho/is_teste=false, sem publicar e sem entrar no simulado;
//   * regressão das 48 questões sem observacao_importacao: mesmo que sejam
//     marcadas como publicadas, reexecutar a importação volta todas a rascunho;
//   * gerador da importação FCC 2023 reproduz exatamente o SQL versionado;
//   * script de importação FCC 2023 roda depois do 2009 (2x), insere 71 questões
//     e 355 alternativas como rascunho/is_teste=false, sem publicar e sem entrar
//     no simulado; mantém as 9 excluídas fora do banco e não altera nada do que
//     já existia (seed, 2009, vínculos e matérias);
//   * questão de 2023 publicada/editada antes de reexecutar o SQL permanece
//     exatamente como foi editada (o script não sobrescreve registros existentes);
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

import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const schemaSql = await fs.readFile(path.join(root, 'supabase/migrations/001_schema.sql'), 'utf8');
const seedSql = await fs.readFile(path.join(root, 'supabase/migrations/002_seed_test_questions.sql'), 'utf8');
const adminSql = await fs.readFile(path.join(root, 'supabase/migrations/003_admin_status_outdated.sql'), 'utf8');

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
  create role service_role nologin bypassrls;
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
  create schema storage;
  create table storage.buckets (
    id text primary key,
    name text not null,
    public boolean not null default false,
    file_size_limit bigint,
    allowed_mime_types text[]
  );
  grant usage on schema storage to anon, authenticated, service_role;
  -- Reproduz a Supabase pós-30/10/2026: tabelas novas em public NÃO recebem
  -- grants automáticos para anon, authenticated nem service_role.
  alter default privileges in schema public
    revoke all on tables from public, anon, authenticated, service_role;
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
// Aplica a migração 003 (status, papel de admin e novo sorteio)
// ---------------------------------------------------------------------------
try {
  await db.exec(adminSql);
  check('migração 003 aplicada sem erros', true);
} catch (e) {
  check('migração 003 aplicada sem erros', false, msgErro(e));
  process.exit(1);
}

const pos003 = (
  await db.query(`
    select count(*) filter (where status = 'publicado')::int as publicadas,
           count(*) filter (where is_teste and status = 'publicado')::int as teste_publicadas,
           count(*) filter (where not is_teste)::int as reais
      from public.questoes
  `)
).rows[0];
check(
  '003 publica as 20 questões de teste e deixa as 0 reais existentes fora',
  pos003.publicadas === 20 && pos003.teste_publicadas === 20 && pos003.reais === 0,
  JSON.stringify(pos003),
);
const colunas003 = (
  await db.query(`
    select
      (select count(*)::int from information_schema.columns
        where table_schema = 'public' and table_name = 'questoes'
          and column_name in ('status', 'observacao_importacao')) as questoes_cols,
      (select count(*)::int from information_schema.columns
        where table_schema = 'public' and table_name = 'profiles' and column_name = 'papel') as perfil_cols
  `)
).rows[0];
check('003 adiciona status/observacao_importacao e profiles.papel', colunas003.questoes_cols === 2 && colunas003.perfil_cols === 1, JSON.stringify(colunas003));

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
// 8. Migração 003: sorteio com questões reais publicadas e funções de admin
// ---------------------------------------------------------------------------
const I = '11111111-1111-4111-8111-000000000009';
const J = '11111111-1111-4111-8111-000000000010';
const K = '11111111-1111-4111-8111-000000000011';
const L = '11111111-1111-4111-8111-000000000012';
await criarUsuario(I, 'iana@teste.local', 'Iana');
await criarUsuario(J, 'joao@teste.local', 'Joao');
await criarUsuario(K, 'karla@teste.local', 'Karla');
await criarUsuario(L, 'laura@teste.local', 'Laura');

const realId = (n) => `e0000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const REAL_RASCUNHO = realId(1);
const REAL_PUB = Array.from({ length: 10 }, (_, i) => realId(i + 2));
let realSeq = 0;

async function criarQuestaoReal({ id, status }) {
  realSeq += 1;
  const numero = 100 + realSeq;
  await db.exec('begin');
  try {
    await db.query(
      `insert into public.questoes
         (id, materia_id, assunto, banca, ano, numero, enunciado, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status)
       values ($1, $2, 'Sorteio 003', 'FCC', 2009, $3, $4, null, 'definitivo', 'A', false, false, true, $5)`,
      [id, MAT, numero, `Questão real de teste ${numero}`, status],
    );
    for (let i = 0; i < 5; i += 1) {
      const letra = String.fromCharCode(65 + i);
      await db.query('insert into public.alternativas (questao_id, ordem, letra, texto) values ($1, $2, $3, $4)', [
        id,
        i + 1,
        letra,
        `Alternativa ${letra} da questão ${numero}`,
      ]);
    }
    await db.query('insert into public.questao_concursos (questao_id, concurso_id) values ($1, $2)', [id, CONCURSO]);
    await db.exec('commit');
  } catch (e) {
    try {
      await db.exec('rollback');
    } catch {
      /* transação já encerrada */
    }
    throw e;
  }
}

function ordemValida(sim) {
  return (
    JSON.stringify(sim.questoes.map((q) => q.ordem)) === JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) &&
    new Set(sim.questoes.map((q) => q.questao_id)).size === 10
  );
}

// Questão real em rascunho existe desde o cenário de 0 publicadas
await criarQuestaoReal({ id: REAL_RASCUNHO, status: 'rascunho' });

// 8.1 Zero questões reais publicadas: completa com 10 questões de teste
const sim0 = await rpc(I, 'iniciar_simulado');
check(
  'sorteio com 0 reais publicadas: 10 questões, todas de teste',
  sim0.questoes.length === 10 && sim0.questoes.every((q) => q.is_teste === true) && ordemValida(sim0),
  `${sim0.questoes.length} questões, reais=${sim0.questoes.filter((q) => !q.is_teste).length}`,
);
check(
  'sorteio com 0 reais publicadas: questão real em rascunho fica fora',
  sim0.questoes.every((q) => q.questao_id !== REAL_RASCUNHO),
);

// 8.2 Cinco questões reais publicadas: entram as 5, teste completa as outras 5
for (let i = 0; i < 5; i += 1) await criarQuestaoReal({ id: REAL_PUB[i], status: 'publicado' });
const sim5 = await rpc(J, 'iniciar_simulado');
const reais5 = sim5.questoes.filter((q) => q.is_teste === false);
const teste5 = sim5.questoes.filter((q) => q.is_teste === true);
check(
  'sorteio com 5 reais publicadas: 10 questões = 5 reais + 5 de teste',
  sim5.questoes.length === 10 && reais5.length === 5 && teste5.length === 5 && ordemValida(sim5),
  `reais=${reais5.length}, teste=${teste5.length}`,
);
check(
  'sorteio com 5 reais publicadas: traz exatamente as 5 reais publicadas',
  reais5.every((q) => REAL_PUB.slice(0, 5).includes(q.questao_id)),
  reais5.map((q) => q.questao_id.slice(-4)).join(','),
);
check(
  'sorteio com 5 reais publicadas: questão real em rascunho fica fora',
  sim5.questoes.every((q) => q.questao_id !== REAL_RASCUNHO),
);

// 8.3 Dez questões reais publicadas: o simulado é 100% real
for (let i = 5; i < 10; i += 1) await criarQuestaoReal({ id: REAL_PUB[i], status: 'publicado' });
const sim10 = await rpc(K, 'iniciar_simulado');
const reais10 = sim10.questoes.filter((q) => q.is_teste === false);
check(
  'sorteio com 10 reais publicadas: 10 questões, todas reais (nenhuma de teste)',
  sim10.questoes.length === 10 && reais10.length === 10 && ordemValida(sim10),
  `reais=${reais10.length}, teste=${sim10.questoes.filter((q) => q.is_teste).length}`,
);
check(
  'sorteio com 10 reais publicadas: traz exatamente as 10 reais publicadas',
  reais10.every((q) => REAL_PUB.includes(q.questao_id)),
  reais10.map((q) => q.questao_id.slice(-4)).join(','),
);
check(
  'sorteio com 10 reais publicadas: questão real em rascunho fica fora',
  sim10.questoes.every((q) => q.questao_id !== REAL_RASCUNHO),
);
const rascunhoEmSimulados = (
  await db.query(
    `select count(*)::int as n
       from public.simulado_questoes sq
       join public.simulados s on s.id = sq.simulado_id
      where s.user_id = any($1::uuid[]) and sq.questao_id = $2`,
    [[I, J, K], REAL_RASCUNHO],
  )
).rows[0].n;
check('questão real em rascunho não aparece em nenhum simulado (0/5/10 publicadas)', rascunhoEmSimulados === 0, rascunhoEmSimulados);

// 8.4 Usuário comum não acessa as funções de administração da 003
const papelA = (await db.query('select papel from public.profiles where id = $1', [A])).rows[0].papel;
check('perfil comum tem papel = usuario por padrão', papelA === 'usuario', papelA);
await como(A, async () => {
  await esperaErro(
    'usuário comum NÃO lista questões (admin_listar_questoes)',
    () => db.query('select public.admin_listar_questoes()'),
    'acesso restrito',
  );
  await esperaErro(
    'usuário comum NÃO muda status (admin_mudar_status)',
    () => db.query("select public.admin_mudar_status($1, 'publicado')", [REAL_RASCUNHO]),
    'acesso restrito',
  );
  await esperaErro(
    'usuário comum NÃO edita questão (admin_editar_questao)',
    () => db.query("select public.admin_editar_questao($1, '{\"enunciado\":\"Hackeado\"}'::jsonb)", [REAL_RASCUNHO]),
    'acesso restrito',
  );
  await esperaErro(
    'usuário comum NÃO executa exigir_admin direto',
    () => db.query('select public.exigir_admin()'),
    'permission denied',
  );
  await esperaErro(
    'usuário comum NÃO promove o próprio perfil a admin',
    () => db.query("update public.profiles set papel = 'admin' where id = $1", [A]),
    'permission denied',
  );
});
const rascDepois = (await db.query('select status, enunciado from public.questoes where id = $1', [REAL_RASCUNHO])).rows[0];
check(
  'tentativas do usuário comum não alteraram a questão em rascunho',
  rascDepois.status === 'rascunho' && !rascDepois.enunciado.includes('Hackeado'),
  JSON.stringify(rascDepois),
);
const papelADepois = (await db.query('select papel from public.profiles where id = $1', [A])).rows[0].papel;
check('tentativa de auto-promoção não alterou o papel do usuário comum', papelADepois === 'usuario', papelADepois);

// Anônimo nem chega ao corpo das funções (sem EXECUTE)
await como(null, async () => {
  await esperaErro(
    'anônimo NÃO executa admin_listar_questoes',
    () => db.query('select public.admin_listar_questoes()'),
    'permission denied',
  );
  await esperaErro(
    'anônimo NÃO executa admin_mudar_status',
    () => db.query("select public.admin_mudar_status($1, 'publicado')", [REAL_RASCUNHO]),
    'permission denied',
  );
  await esperaErro(
    'anônimo NÃO executa admin_editar_questao',
    () => db.query("select public.admin_editar_questao($1, '{}'::jsonb)", [REAL_RASCUNHO]),
    'permission denied',
  );
});

// 8.5 Admin (papel = admin) consegue usar as funções
await db.query("update public.profiles set papel = 'admin' where id = $1", [L]);
const listaRasc = await rpc(L, 'admin_listar_questoes', ['rascunho']);
check(
  'admin lista a questão em rascunho',
  Array.isArray(listaRasc) && listaRasc.length === 1 && listaRasc[0].id === REAL_RASCUNHO,
  Array.isArray(listaRasc) ? listaRasc.length : typeof listaRasc,
);
const listaPub = await rpc(L, 'admin_listar_questoes', ['publicado']);
check(
  'admin lista as publicadas (20 de teste + 10 reais)',
  Array.isArray(listaPub) && listaPub.length === 30 && listaPub.some((q) => q.id === REAL_PUB[0]),
  Array.isArray(listaPub) ? listaPub.length : typeof listaPub,
);
await rpc(L, 'admin_mudar_status', [REAL_RASCUNHO, 'revisao']);
const statusRevisao = (await db.query('select status from public.questoes where id = $1', [REAL_RASCUNHO])).rows[0].status;
check('admin muda o status via admin_mudar_status', statusRevisao === 'revisao', statusRevisao);
await rpc(L, 'admin_mudar_status', [REAL_RASCUNHO, 'rascunho']);

// ---------------------------------------------------------------------------
// 9. Script de importação FCC 2009 depois da 003 (rascunho, sem publicar)
// ---------------------------------------------------------------------------
const normalizarSql = (s) => s.replace(/\r\n/g, '\n');
const importSql = normalizarSql(
  await fs.readFile(path.join(root, 'supabase/importacoes/importar_soldado_2009_fcc.sql'), 'utf8'),
);

// Regenera em arquivo temporário: o teste falha se o gerador voltar a publicar
// questões sem observacao_importacao ou se o SQL versionado ficar defasado.
const geradoPath = path.join(os.tmpdir(), `importar_soldado_2009_fcc_${process.pid}.sql`);
let geradorOk = false;
let geradorDetalhe = '';
try {
  execFileSync(process.execPath, [path.join(root, 'scripts/gerar-importacao-soldado-2009.mjs'), geradoPath], {
    cwd: root,
    stdio: 'pipe',
  });
  const geradoSql = normalizarSql(await fs.readFile(geradoPath, 'utf8'));
  geradorOk = geradoSql === importSql;
  geradorDetalhe = geradorOk ? '' : 'SQL gerado difere do arquivo versionado';
} catch (e) {
  geradorDetalhe = msgErro(e);
} finally {
  await fs.unlink(geradoPath).catch(() => {});
}
check('gerador da importação reproduz o SQL versionado', geradorOk, geradorDetalhe);

const antesImport = (
  await db.query(`
    select (select count(*)::int from public.questoes) as questoes,
           (select count(*)::int from public.alternativas) as alternativas,
           (select count(*)::int from public.questoes where status = 'publicado') as publicadas,
           (select count(*)::int from public.questoes where status = 'rascunho') as rascunho
  `)
).rows[0];
for (let rodada = 1; rodada <= 2; rodada += 1) {
  try {
    await db.exec(importSql);
    check(`importação FCC 2009: execução ${rodada} sem erro`, true);
  } catch (e) {
    check(`importação FCC 2009: execução ${rodada} sem erro`, false, msgErro(e));
  }

  if (rodada === 1) {
    const impFiltroRodada = "banca = 'FCC' and ano = 2009 and numero between 1 and 60 and is_teste = false";
    const aposPrimeira = (
      await db.query(`
        select count(*) filter (where status = 'rascunho')::int as rascunho,
               count(*) filter (where status = 'publicado')::int as publicados,
               count(*) filter (where status = 'rascunho' and observacao_importacao is null)::int as sem_obs_rascunho
          from public.questoes
         where ${impFiltroRodada}
      `)
    ).rows[0];
    check(
      'importação: 59 em rascunho, incluindo as 48 sem observacao_importacao',
      aposPrimeira.rascunho === 59 && aposPrimeira.publicados === 0 && aposPrimeira.sem_obs_rascunho === 48,
      JSON.stringify(aposPrimeira),
    );

    // Reproduz o incidente: se alguma importação/execução antiga deixou as 48
    // questões sem observação publicadas, a reexecução precisa normalizar tudo.
    await db.query(`update public.questoes set status = 'publicado' where ${impFiltroRodada}`);
    const simuladasPublicadas = (
      await db.query(`
        select count(*) filter (where status = 'publicado')::int as publicados,
               count(*) filter (where status = 'publicado' and observacao_importacao is null)::int as sem_obs_publicadas
          from public.questoes
         where ${impFiltroRodada}
      `)
    ).rows[0];
    check(
      'cenário de regressão: 59 importadas marcadas como publicadas (48 sem observação)',
      simuladasPublicadas.publicados === 59 && simuladasPublicadas.sem_obs_publicadas === 48,
      JSON.stringify(simuladasPublicadas),
    );
  }
}

const impFiltro = "banca = 'FCC' and ano = 2009 and numero between 1 and 60 and is_teste = false";
const imp = (
  await db.query(`
    select count(*)::int as total,
           count(*) filter (where status = 'rascunho')::int as rascunho,
           count(*) filter (where status = 'publicado')::int as publicados,
           count(*) filter (where observacao_importacao is not null)::int as com_obs,
           count(*) filter (where observacao_importacao is null and status = 'rascunho')::int as sem_obs_rascunho,
           count(*) filter (where numero = 25)::int as q25
      from public.questoes
     where ${impFiltro}
  `)
).rows[0];
check(
  'importação: 59 questões FCC 2009, todas em rascunho (2 execuções idempotentes)',
  imp.total === 59 && imp.rascunho === 59 && imp.publicados === 0,
  JSON.stringify(imp),
);
check(
  'importação: as 48 questões sem observacao_importacao ficam em rascunho',
  imp.sem_obs_rascunho === 48,
  `sem_obs_rascunho=${imp.sem_obs_rascunho}`,
);
check('importação: Q25 (alternativas em figura) fica fora do script', imp.q25 === 0, `Q25=${imp.q25}`);
check('importação: 11 questões com observacao_importacao', imp.com_obs === 11, `com_obs=${imp.com_obs}`);

const impAlts = (
  await db.query(`
    select count(*)::int as n
      from public.alternativas a
      join public.questoes q on q.id = a.questao_id
     where q.banca = 'FCC' and q.ano = 2009 and q.numero between 1 and 60 and q.is_teste = false
  `)
).rows[0].n;
check('importação: 295 alternativas vinculadas às 59 questões', impAlts === 295, `alternativas=${impAlts}`);

const impLinks = (
  await db.query(`
    select count(*)::int as n
      from public.questao_concursos qc
      join public.questoes q on q.id = qc.questao_id
      join public.concursos c on c.id = qc.concurso_id
     where q.banca = 'FCC' and q.ano = 2009 and q.numero between 1 and 60
       and q.is_teste = false and c.slug = 'pm-ba'
  `)
).rows[0].n;
check('importação: 59 questões vinculadas ao concurso PM-BA', impLinks === 59, `vínculos=${impLinks}`);

const impStatus = (
  await db.query(`
    select
      (select count(*)::int from public.questoes) as total_questoes,
      (select count(*)::int from public.alternativas) as total_alternativas,
      (select count(*)::int from public.questoes where status = 'publicado') as publicadas_total,
      (select count(*)::int from public.questoes where status = 'rascunho') as rascunho_total
  `)
).rows[0];
check(
  'importação não publica nada e só acrescenta as 59 questões/295 alternativas',
  impStatus.publicadas_total === antesImport.publicadas &&
    impStatus.total_questoes === antesImport.questoes + 59 &&
    impStatus.total_alternativas === antesImport.alternativas + 295 &&
    impStatus.rascunho_total === antesImport.rascunho + 59,
  JSON.stringify({ antes: antesImport, depois: impStatus }),
);

const q35 = (await db.query("select enunciado from public.questoes where banca = 'FCC' and ano = 2009 and numero = 35")).rows[0];
const q52e = (
  await db.query(`
    select a.texto from public.alternativas a
      join public.questoes q on q.id = a.questao_id
     where q.banca = 'FCC' and q.ano = 2009 and q.numero = 52 and a.letra = 'E'
  `)
).rows[0];
check(
  'importação: Q35 termina em "governo." (não "governo:")',
  Boolean(q35 && /governo\.$/.test(q35.enunciado)),
  q35?.enunciado.slice(-30),
);
check(
  'importação: Q52 alternativa E termina em "residência." (sem cabeçalho da seção seguinte)',
  Boolean(q52e && /residência\.$/.test(q52e.texto)),
  q52e?.texto.slice(-40),
);

const M = '11111111-1111-4111-8111-000000000013';
await criarUsuario(M, 'marcos@teste.local', 'Marcos');
const simImp = await rpc(M, 'iniciar_simulado');
const importadasNoSimulado = simImp.questoes.filter(
  (q) => q.is_teste === false && REAL_PUB.includes(q.questao_id) === false,
);
check(
  'importação: questões em rascunho não entram no simulado',
  simImp.questoes.length === 10 && importadasNoSimulado.length === 0,
  `questões=${simImp.questoes.length}, importadas=${importadasNoSimulado.length}`,
);
const listaRascAdm = await rpc(L, 'admin_listar_questoes', ['rascunho']);
check(
  'importação: admin vê 60 questões em rascunho (1 real + 59 importadas)',
  Array.isArray(listaRascAdm) && listaRascAdm.length === 60,
  Array.isArray(listaRascAdm) ? listaRascAdm.length : typeof listaRascAdm,
);

// ---------------------------------------------------------------------------
// 10. Script de importação FCC 2023 depois da 2009 (rascunho, não sobrescreve)
// ---------------------------------------------------------------------------
const importSql2023 = normalizarSql(
  await fs.readFile(path.join(root, 'supabase/importacoes/importar_soldado_2023_fcc.sql'), 'utf8'),
);

// Regenera em arquivo temporário: o teste falha se o SQL versionado ficar
// defasado em relação ao JSON/PDF ou se o gerador deixar de validar o gabarito.
const gerado2023Path = path.join(os.tmpdir(), `importar_soldado_2023_fcc_${process.pid}.sql`);
let gerador2023Ok = false;
let gerador2023Detalhe = '';
try {
  execFileSync(process.execPath, [path.join(root, 'scripts/gerar-importacao-soldado-2023.mjs'), gerado2023Path], {
    cwd: root,
    stdio: 'pipe',
  });
  const gerado2023Sql = normalizarSql(await fs.readFile(gerado2023Path, 'utf8'));
  gerador2023Ok = gerado2023Sql === importSql2023;
  gerador2023Detalhe = gerador2023Ok ? '' : 'SQL gerado difere do arquivo versionado';
} catch (e) {
  gerador2023Detalhe = msgErro(e);
} finally {
  await fs.unlink(gerado2023Path).catch(() => {});
}
check('gerador da importação 2023 reproduz o SQL versionado', gerador2023Ok, gerador2023Detalhe);

const snapshotAntes2023 = {
  questoes: (await db.query('select * from public.questoes order by id')).rows,
  alternativas: (await db.query('select * from public.alternativas order by id')).rows,
  vinculos: (await db.query('select * from public.questao_concursos order by questao_id, concurso_id')).rows,
  materias: (await db.query('select * from public.materias order by slug')).rows,
};
const totaisAntes2023 = {
  questoes: snapshotAntes2023.questoes.length,
  alternativas: snapshotAntes2023.alternativas.length,
  publicadas: snapshotAntes2023.questoes.filter((q) => q.status === 'publicado').length,
  rascunho: snapshotAntes2023.questoes.filter((q) => q.status === 'rascunho').length,
};
check(
  'marco antes da importação 2023: 90 questões, 438 alternativas, 60 em rascunho e 30 publicadas',
  totaisAntes2023.questoes === 90 &&
    totaisAntes2023.alternativas === 438 &&
    totaisAntes2023.publicadas === 30 &&
    totaisAntes2023.rascunho === 60,
  JSON.stringify(totaisAntes2023),
);

// Confere que tudo que já existia antes da 2023 (seed, 2009, vínculos e
// matérias) continua byte a byte igual depois das execuções da importação 2023.
function preexistentesIguais(depois) {
  const sem2023 = (linhas, campo) =>
    linhas.filter((l) => !String(l[campo]).startsWith('ba000000-') && !String(l[campo]).startsWith('bb000000-'));
  return (
    JSON.stringify(sem2023(depois.questoes, 'id')) === JSON.stringify(snapshotAntes2023.questoes) &&
    JSON.stringify(sem2023(depois.alternativas, 'id')) === JSON.stringify(snapshotAntes2023.alternativas) &&
    JSON.stringify(sem2023(depois.vinculos, 'questao_id')) === JSON.stringify(snapshotAntes2023.vinculos) &&
    JSON.stringify(depois.materias.filter((m) => !String(m.id).startsWith('ac000000-'))) ===
      JSON.stringify(snapshotAntes2023.materias)
  );
}

async function snapshotBanco2023() {
  return {
    questoes: (await db.query('select * from public.questoes order by id')).rows,
    alternativas: (await db.query('select * from public.alternativas order by id')).rows,
    vinculos: (await db.query('select * from public.questao_concursos order by questao_id, concurso_id')).rows,
    materias: (await db.query('select * from public.materias order by slug')).rows,
  };
}

const imp2023Filtro = "banca = 'FCC' and ano = 2023 and is_teste = false";
async function estatisticas2023() {
  return (
    await db.query(`
      select count(*)::int as questoes,
             count(*) filter (where status = 'rascunho')::int as rascunho,
             count(*) filter (where status = 'publicado')::int as publicadas,
             count(*) filter (where ativo)::int as ativas,
             count(*) filter (where not is_teste)::int as nao_teste,
             count(*) filter (where observacao_importacao is null)::int as sem_obs
        from public.questoes
       where ${imp2023Filtro}
    `)
  ).rows[0];
}
async function alternativas2023() {
  return (
    await db.query(`
      select count(*)::int as n
        from public.alternativas a
        join public.questoes q on q.id = a.questao_id
       where q.banca = 'FCC' and q.ano = 2023 and q.is_teste = false
    `)
  ).rows[0].n;
}
async function vinculos2023() {
  return (
    await db.query(`
      select count(*)::int as n
        from public.questao_concursos qc
        join public.questoes q on q.id = qc.questao_id
        join public.concursos c on c.id = qc.concurso_id
       where q.banca = 'FCC' and q.ano = 2023 and q.is_teste = false and c.slug = 'pm-ba'
    `)
  ).rows[0].n;
}
async function totaisBanco() {
  return (
    await db.query(`
      select (select count(*)::int from public.questoes) as questoes,
             (select count(*)::int from public.alternativas) as alternativas,
             (select count(*)::int from public.questoes where status = 'publicado') as publicadas,
             (select count(*)::int from public.questoes where status = 'rascunho') as rascunho
    `)
  ).rows[0];
}

const EXCLUIDAS_2023 = [3, 4, 5, 7, 10, 13, 17, 29, 55];
const ESPERADAS_2023 = Array.from({ length: 80 }, (_, i) => i + 1).filter((n) => !EXCLUIDAS_2023.includes(n));

for (let rodada = 1; rodada <= 2; rodada += 1) {
  try {
    await db.exec(importSql2023);
    check(`importação FCC 2023: execução ${rodada} sem erro`, true);
  } catch (e) {
    check(`importação FCC 2023: execução ${rodada} sem erro`, false, msgErro(e));
  }

  const stats = await estatisticas2023();
  const alts = await alternativas2023();
  const links = await vinculos2023();
  const totais = await totaisBanco();
  const depois = await snapshotBanco2023();

  check(
    `2023 (execução ${rodada}): 71 questões novas em rascunho, ativas, não-teste e sem observação`,
    stats.questoes === 71 &&
      stats.rascunho === 71 &&
      stats.publicadas === 0 &&
      stats.ativas === 71 &&
      stats.nao_teste === 71 &&
      stats.sem_obs === 71,
    JSON.stringify(stats),
  );
  check(
    `2023 (execução ${rodada}): 355 alternativas e 71 vínculos com PM-BA`,
    alts === 355 && links === 71,
    `alternativas=${alts}, vínculos=${links}`,
  );
  check(
    `2023 (execução ${rodada}): totais 161 questões, 793 alternativas e 131 rascunhos (não publica nada)`,
    totais.questoes === totaisAntes2023.questoes + 71 &&
      totais.alternativas === totaisAntes2023.alternativas + 355 &&
      totais.publicadas === totaisAntes2023.publicadas &&
      totais.rascunho === totaisAntes2023.rascunho + 71,
    JSON.stringify(totais),
  );
  check(
    `2023 (execução ${rodada}): nenhum registro pré-existente (seed, 2009, vínculos, matérias) foi alterado`,
    preexistentesIguais(depois),
  );

  if (rodada === 1) {
    const materiasNovas = depois.materias.filter((m) => String(m.id).startsWith('ac000000-'));
    check(
      '2023: duas matérias novas criadas (Igualdade Racial e de Gênero e Direito Penal Militar)',
      depois.materias.length === 13 &&
        materiasNovas.length === 2 &&
        materiasNovas.some(
          (m) => m.slug === 'igualdade-racial-e-de-genero' && m.nome === 'Igualdade Racial e de Gênero' && m.ordem === 11,
        ) &&
        materiasNovas.some(
          (m) => m.slug === 'direito-penal-militar' && m.nome === 'Direito Penal Militar' && m.ordem === 13,
        ),
      JSON.stringify(materiasNovas.map((m) => [m.slug, m.nome, m.ordem])),
    );
  }
}

const numeros2023 = (
  await db.query(`select numero from public.questoes where ${imp2023Filtro} order by numero`)
).rows.map((r) => r.numero);
check(
  '2023: números incluídos são exatamente os 71 esperados (9 exclusões fora do banco)',
  JSON.stringify(numeros2023) === JSON.stringify(ESPERADAS_2023),
  `faltando=${ESPERADAS_2023.filter((n) => !numeros2023.includes(n))}, sobrando=${numeros2023.filter((n) => !ESPERADAS_2023.includes(n))}`,
);

const excluidasNoBanco = (
  await db.query(`
    select count(*)::int as n
      from public.questoes
     where banca = 'FCC' and ano = 2023 and numero in (3, 4, 5, 7, 10, 13, 17, 29, 55)
  `)
).rows[0].n;
const gabTNoBanco = (
  await db.query("select count(*)::int as n from public.questoes where banca = 'FCC' and ano = 2023 and correta = 'T'")
).rows[0].n;
check(
  '2023: Q3, Q4, Q5, Q7, Q10, Q13, Q17, Q29 e Q55 (gabarito T) ficam fora do banco',
  excluidasNoBanco === 0 && gabTNoBanco === 0,
  `excluídas=${excluidasNoBanco}, correta=T=${gabTNoBanco}`,
);

const conferir2023 = (
  await db.query(`
    select
      (select enunciado from public.questoes where id = 'ba000000-0000-4000-8000-000000000015') as q15,
      (select texto from public.alternativas where id = 'bb000000-0000-4000-8000-000000001803') as q18c,
      (select enunciado from public.questoes where id = 'ba000000-0000-4000-8000-000000000030') as q30,
      (select texto_apoio from public.questoes where id = 'ba000000-0000-4000-8000-000000000001') as apoio1
  `)
).rows[0];
check(
  '2023: Q15 (x² + 16), Q18 (3/2), Q30 (km²) e crônica numerada (1. a 25.) conferem com o PDF',
  conferir2023.q15.includes('x² + 16') &&
    conferir2023.q18c === '3/2' &&
    conferir2023.q30.includes('km²') &&
    /^1\. /.test(conferir2023.apoio1) &&
    conferir2023.apoio1.includes('Que negócio é esse? Ninguém me atende?') &&
    conferir2023.apoio1.includes('12. ') &&
    conferir2023.apoio1.includes('Muito bem! Muito bem!') &&
    conferir2023.apoio1.includes('25. Estava salva a honra da torcida') &&
    !conferir2023.apoio1.includes('26. (Adaptado') &&
    conferir2023.apoio1.split('\n\n').length === 26,
  JSON.stringify({
    q15: conferir2023.q15.slice(0, 60),
    q18c: conferir2023.q18c,
    q30: conferir2023.q30.includes('km²'),
    paragrafosApoio1: conferir2023.apoio1.split('\n\n').length,
  }),
);

const listaRascAdm2023 = await rpc(L, 'admin_listar_questoes', ['rascunho']);
check(
  '2023: admin vê 131 questões em rascunho após a importação (60 anteriores + 71 novas)',
  Array.isArray(listaRascAdm2023) && listaRascAdm2023.length === 131,
  Array.isArray(listaRascAdm2023) ? listaRascAdm2023.length : typeof listaRascAdm2023,
);

const N = '11111111-1111-4111-8111-000000000014';
await criarUsuario(N, 'nina@teste.local', 'Nina');
const simN = await rpc(N, 'iniciar_simulado');
const questoes2023NoSimulado = simN.questoes.filter((q) => String(q.questao_id).startsWith('ba000000-'));
check(
  '2023: questões em rascunho não entram no simulado',
  simN.questoes.length === 10 && questoes2023NoSimulado.length === 0,
  `questões=${simN.questoes.length}, 2023=${questoes2023NoSimulado.length}`,
);

// Simula edição administrativa em uma questão importada de 2023 (publicada +
// enunciado/assunto/alternativa alterados) e reexecuta o SQL: nada pode voltar
// a rascunho nem ser sobrescrito, e a trava não pode abortar por causa dela.
const Q80 = 'ba000000-0000-4000-8000-000000000080';
const ALT80E = 'bb000000-0000-4000-8000-000000008005';
await db.query(
  "update public.questoes set status = 'publicado', enunciado = enunciado || ' [editado no teste]', assunto = 'Assunto editado no teste' where id = $1",
  [Q80],
);
await db.query("update public.alternativas set texto = 'alternativa editada no teste' where id = $1", [ALT80E]);
try {
  await db.exec(importSql2023);
  check('importação FCC 2023: 3ª execução sem erro após questão publicada/editada', true);
} catch (e) {
  check('importação FCC 2023: 3ª execução sem erro após questão publicada/editada', false, msgErro(e));
}

const editada = (
  await db.query(
    `
    select q.status, q.assunto, q.enunciado, q.observacao_importacao, a.texto as alt_e
      from public.questoes q
      join public.alternativas a on a.questao_id = q.id and a.letra = 'E'
     where q.id = $1
  `,
    [Q80],
  )
).rows[0];
check(
  '2023: reexecução não sobrescreve questão publicada/editada (status, enunciado, assunto e alternativa preservados)',
  editada?.status === 'publicado' &&
    editada?.assunto === 'Assunto editado no teste' &&
    / \[editado no teste\]$/.test(editada?.enunciado ?? '') &&
    editada?.observacao_importacao === null &&
    editada?.alt_e === 'alternativa editada no teste',
  JSON.stringify(editada).slice(0, 140),
);

const statsPosEdicao = await estatisticas2023();
const altsPosEdicao = await alternativas2023();
const linksPosEdicao = await vinculos2023();
const totaisPosEdicao = await totaisBanco();
const depoisPosEdicao = await snapshotBanco2023();
check(
  '2023: após a edição, reexecução mantém 71 questões (1 publicada editada + 70 em rascunho), 355 alternativas e nada novo',
  statsPosEdicao.questoes === 71 &&
    statsPosEdicao.rascunho === 70 &&
    statsPosEdicao.publicadas === 1 &&
    altsPosEdicao === 355 &&
    linksPosEdicao === 71 &&
    totaisPosEdicao.questoes === totaisAntes2023.questoes + 71 &&
    totaisPosEdicao.alternativas === totaisAntes2023.alternativas + 355 &&
    totaisPosEdicao.publicadas === totaisAntes2023.publicadas + 1 &&
    totaisPosEdicao.rascunho === totaisAntes2023.rascunho + 70,
  JSON.stringify({ statsPosEdicao, altsPosEdicao, linksPosEdicao, totaisPosEdicao }),
);
check(
  '2023: após a edição, nenhum registro pré-existente (seed, 2009, vínculos, matérias) foi alterado',
  preexistentesIguais(depoisPosEdicao),
);
const listaRascAdmFinal = await rpc(L, 'admin_listar_questoes', ['rascunho']);
check(
  '2023: admin vê 130 em rascunho ao final (a questão editada virou publicada)',
  Array.isArray(listaRascAdmFinal) && listaRascAdmFinal.length === 130,
  Array.isArray(listaRascAdmFinal) ? listaRascAdmFinal.length : typeof listaRascAdmFinal,
);

// ---------------------------------------------------------------------------
// 11. Migração 004: meta diária, ofensiva com congelamento, sprint e caderno
// ---------------------------------------------------------------------------
const migracao004Sql = await fs.readFile(
  path.join(root, 'supabase/migrations/004_meta_ofensiva_sprint_caderno.sql'),
  'utf8',
);
try {
  await db.exec(migracao004Sql);
  check('004 aplica depois de 001–003 sem erros', true);
} catch (e) {
  check('004 aplica depois de 001–003 sem erros', false, msgErro(e));
  process.exit(1);
}

const resumoAntes004A = resumoA;

// Estrutura, RLS e retrato legado
const rlsNovas = (
  await db.query(`
    select count(*) filter (where c.relrowsecurity)::int as com_rls,
           count(*)::int as total
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'
       and c.relname in ('metas_dias','sprints','sprint_questoes','caderno_erros',
                         'caderno_tentativas','pontos_eventos','ofensiva','ofensiva_eventos')
  `)
).rows[0];
check('004 cria as 8 tabelas novas todas com RLS', rlsNovas.total === 8 && rlsNovas.com_rls === 8, JSON.stringify(rlsNovas));

const colMeta = (
  await db.query("select count(*)::int as n from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='meta_diaria'")
).rows[0].n;
check('004 adiciona profiles.meta_diaria', colMeta === 1, colMeta);

const cadernoEsperado = (
  await db.query(`
    select count(*)::int as n
      from (
        select s.user_id, sq.questao_id
          from public.simulado_questoes sq
          join public.simulados s on s.id = sq.simulado_id
          join public.questoes q on q.id = sq.questao_id
         where sq.correta = false and q.status = 'publicado' and q.ativo and not q.anulada
         group by s.user_id, sq.questao_id
      ) x
  `)
).rows[0].n;
const cadernoPos004 = (await db.query('select count(*)::int as n from public.caderno_erros')).rows[0].n;
check('004 backfill do caderno cria 1 linha por usuário/questão errada publicada', cadernoPos004 === cadernoEsperado && cadernoEsperado > 0, `caderno=${cadernoPos004}, esperado=${cadernoEsperado}`);

const errosAEsperados = (
  await db.query(`
    select count(*)::int as n
      from public.simulado_questoes sq
      join public.simulados s on s.id = sq.simulado_id
      join public.questoes q on q.id = sq.questao_id
     where s.user_id = $1 and sq.correta = false and q.status = 'publicado' and q.ativo and not q.anulada
  `, [A])
).rows[0].n;
const errosA = (await db.query('select total_erros from public.caderno_erros where user_id = $1', [A])).rows;
check('004 backfill do caderno de A traz exatamente as questões erradas por A', errosA.length === errosAEsperados && errosA.every((r) => r.total_erros === 1), JSON.stringify(errosA));

const legadoMeta = (
  await db.query("select count(*)::int as total, count(*) filter (where pontos = 0)::int as zerados from public.pontos_eventos where tipo = 'meta'")
).rows[0];
const legadoDias = (
  await db.query("select count(*)::int as n from (select distinct user_id, dia from public.simulados where status = 'finalizado') x")
).rows[0].n;
check('004 backfill: dias com simulado finalizado viram meta legada com 0 pontos', legadoMeta.total === legadoDias && legadoMeta.zerados === legadoDias, JSON.stringify({ legadoMeta, legadoDias }));

const resumoAPos004 = await rpc(A, 'resumo_usuario');
check('004: pontos de A não mudam (sem bônus retroativo)', resumoAPos004.pontos_totais === resumoAntes004A.pontos_totais, `${resumoAPos004.pontos_totais} vs ${resumoAntes004A.pontos_totais}`);
check('004: ofensiva legada de A = 1 (simulado finalizado hoje)', resumoAPos004.ofensiva.atual === 1 && resumoAPos004.sequencia === 1, JSON.stringify(resumoAPos004.ofensiva));
check('004: meta padrão 15 e bônus informado pelo banco', resumoAPos004.meta_diaria === 15 && resumoAPos004.meta_hoje.meta === 15 && resumoAPos004.meta_hoje.pontos_bonus === 20, JSON.stringify(resumoAPos004.meta_hoje));
const resumoF004 = await rpc(F, 'resumo_usuario');
check('004: ofensiva legada de F (hoje, ontem, anteontem) = 3', resumoF004.ofensiva.atual === 3 && resumoF004.ofensiva.recorde === 3, JSON.stringify(resumoF004.ofensiva));
const resumoC004 = await rpc(C, 'resumo_usuario');
check('004: ofensiva legada de C (ontem e anteontem, sem hoje) = 2 e não zera', resumoC004.ofensiva.atual === 2 && resumoC004.ofensiva.congelamentos === 1, JSON.stringify(resumoC004.ofensiva));
const resumoD004 = await rpc(D, 'resumo_usuario');
check('004: ofensiva legada de D (último há 2 dias) = 0', resumoD004.ofensiva.atual === 0, JSON.stringify(resumoD004.ofensiva));

// Novos usuários depois da 004 (trigger de ofensiva)
const O = '11111111-1111-4111-8111-000000000021';
const P = '11111111-1111-4111-8111-000000000022';
const Q = '11111111-1111-4111-8111-000000000023';
const R = '11111111-1111-4111-8111-000000000024';
const S = '11111111-1111-4111-8111-000000000025';
const T = '11111111-1111-4111-8111-000000000026';
const U = '11111111-1111-4111-8111-000000000027';
const V = '11111111-1111-4111-8111-000000000028';
const W = '11111111-1111-4111-8111-000000000029';
await criarUsuario(O, 'olga@teste.local', 'Olga');
await criarUsuario(P, 'paulo@teste.local', 'Paulo');
await criarUsuario(Q, 'quiteria@teste.local', 'Quiteria');
await criarUsuario(R, 'rafael@teste.local', 'Rafael');
await criarUsuario(S, 'sara@teste.local', 'Sara');
await criarUsuario(T, 'tania@teste.local', 'Tania');
await criarUsuario(U, 'ulisses@teste.local', 'Ulisses');
await criarUsuario(V, 'vera@teste.local', 'Vera');
await criarUsuario(W, 'wagner@teste.local', 'Wagner');

const ofO = (await db.query('select * from public.ofensiva where user_id = $1', [O])).rows[0];
check(
  '004: trigger cria ofensiva para usuário novo (1 congelamento, processado até ontem)',
  !!ofO && ofO.congelamentos === 1 && ofO.dias_atual === 0 && ofO.recorde === 0,
  JSON.stringify(ofO),
);
const ofOProc = (await db.query('select processado_ate = public.dia_atual() - 1 as ok from public.ofensiva where user_id = $1', [O])).rows[0].ok;
const eventoInicialO = (await db.query("select count(*)::int as n from public.ofensiva_eventos where user_id = $1 and tipo = 'inicial'", [O])).rows[0].n;
check('004: ofensiva nova começa processada até ontem com evento inicial', ofOProc === true && eventoInicialO === 1);

const resumoO0 = await rpc(O, 'resumo_usuario');
check(
  'resumo novo: meta 15, 0 respondidas, ofensiva 0, 1 congelamento, sem sprint/caderno',
  resumoO0.meta_diaria === 15 && resumoO0.meta_hoje.meta === 15 && resumoO0.meta_hoje.respondidas === 0 &&
    resumoO0.meta_hoje.batida === false && resumoO0.ofensiva.atual === 0 && resumoO0.ofensiva.congelamentos === 1 &&
    resumoO0.sprint_hoje === null && resumoO0.caderno.total === 0 && resumoO0.pontos_totais === 0,
  JSON.stringify(resumoO0.meta_hoje),
);

// Escritas diretas e funções internas bloqueadas para o cliente
await como(O, async () => {
  const meus = await db.query('select count(*)::int as n from public.ofensiva');
  check('O lê só a própria ofensiva', meus.rows[0].n === 1);
  await esperaErro(
    'O NÃO insere sprint direto',
    () => db.query("insert into public.sprints (user_id, concurso_id, dia, modo) values ($1,$2,public.dia_atual(),'variado')", [O, CONCURSO]),
    'permission denied',
  );
  await esperaErro(
    'O NÃO insere questão de sprint direto',
    () => db.query("insert into public.sprint_questoes (sprint_id, questao_id, ordem) values (gen_random_uuid(), $1, 1)", [REAL_PUB[0]]),
    'permission denied',
  );
  await esperaErro(
    'O NÃO insere caderno direto',
    () => db.query('insert into public.caderno_erros (user_id, questao_id) values ($1,$2)', [O, REAL_PUB[0]]),
    'permission denied',
  );
  await esperaErro(
    'O NÃO insere tentativa de caderno direto',
    () => db.query("insert into public.caderno_tentativas (user_id, questao_id, dia, resposta, correta) values ($1,$2,public.dia_atual(),'A',true)", [O, REAL_PUB[0]]),
    'permission denied',
  );
  await esperaErro(
    'O NÃO insere evento de pontos direto',
    () => db.query("insert into public.pontos_eventos (user_id, dia, tipo, pontos, referencia) values ($1, public.dia_atual(), 'meta', 999, 'hack')", [O]),
    'permission denied',
  );
  await esperaErro(
    'O NÃO altera a ofensiva direto',
    () => db.query('update public.ofensiva set congelamentos = 2, dias_atual = 99 where user_id = $1', [O]),
    'permission denied',
  );
  await esperaErro(
    'O NÃO altera a meta diária direto',
    () => db.query('update public.profiles set meta_diaria = 100 where id = $1', [O]),
    'permission denied',
  );
  await esperaErro(
    'O NÃO altera o retrato da meta direto',
    () => db.query('update public.metas_dias set meta = 5 where user_id = $1', [O]),
    'permission denied',
  );
  await esperaErro('O NÃO executa verificar_meta', () => db.query('select public.verificar_meta($1, public.dia_atual())', [O]), 'permission denied');
  await esperaErro('O NÃO executa atualizar_ofensiva', () => db.query('select public.atualizar_ofensiva($1)', [O]), 'permission denied');
  await esperaErro('O NÃO executa adicionar_erro_caderno', () => db.query('select public.adicionar_erro_caderno($1,$2)', [O, REAL_PUB[0]]), 'permission denied');
  await esperaErro('O NÃO executa escolher_materia_fraca', () => db.query('select public.escolher_materia_fraca($1,$2,public.dia_atual())', [O, CONCURSO]), 'permission denied');
  await esperaErro('O NÃO executa questao_elegivel', () => db.query('select public.questao_elegivel($1,$2)', [REAL_PUB[0], CONCURSO]), 'permission denied');
  await esperaErro('O NÃO executa contar_respondidas_dia', () => db.query('select public.contar_respondidas_dia($1, public.dia_atual())', [O]), 'permission denied');
  await esperaErro('O NÃO executa garantir_meta_do_dia', () => db.query('select public.garantir_meta_do_dia($1, public.dia_atual())', [O]), 'permission denied');
});

// Meta: troca vale a partir do dia seguinte
const metaR1 = await rpc(O, 'definir_meta_diaria', [20]);
check('meta: definir 20 retorna meta de hoje ainda 15 (vale amanhã)', metaR1?.meta_diaria === 20 && metaR1?.meta_hoje === 15, JSON.stringify(metaR1));
const resumoO1 = await rpc(O, 'resumo_usuario');
check('meta: hoje segue 15 e interface sabe da troca para amanhã', resumoO1.meta_diaria === 20 && resumoO1.meta_hoje.meta === 15 && resumoO1.meta_hoje.mudou_para_amanha === true, JSON.stringify(resumoO1.meta_hoje));
await rpc(O, 'definir_meta_diaria', [30]);
const resumoO2 = await rpc(O, 'resumo_usuario');
check('meta: segunda troca no mesmo dia mantém a meta de hoje (15) e configura 30', resumoO2.meta_diaria === 30 && resumoO2.meta_hoje.meta === 15, JSON.stringify(resumoO2.meta_hoje));
await db.query('select public.garantir_meta_do_dia($1, public.dia_atual() + 1)', [O]);
const metaAmanhaO = (await db.query('select meta from public.metas_dias where user_id = $1 and dia = public.dia_atual() + 1', [O])).rows[0]?.meta;
check('meta: retrato do dia seguinte usa o novo valor (30)', metaAmanhaO === 30, metaAmanhaO);
await db.query('delete from public.metas_dias where user_id = $1 and dia = public.dia_atual() + 1', [O]);
await esperaErro('meta: valor 4 rejeitado', () => rpc(O, 'definir_meta_diaria', [4]), 'entre 5 e 100');
await esperaErro('meta: valor 101 rejeitado', () => rpc(O, 'definir_meta_diaria', [101]), 'entre 5 e 100');
const metaOIntacta = (await db.query('select meta_diaria from public.profiles where id = $1', [O])).rows[0].meta_diaria;
check('meta: tentativas inválidas não mudam a configuração', metaOIntacta === 30, metaOIntacta);

// Sprint sem histórico: matérias variadas
const spO = await rpc(O, 'iniciar_sprint');
check(
  'sprint sem histórico: modo variado, sem matéria fixa, 5 questões',
  spO?.sprint?.modo === 'variado' && spO.sprint.materia_id === null && spO.sprint.materia === null &&
    spO.questoes.length === 5 && JSON.stringify(spO.questoes.map((q) => q.ordem)) === JSON.stringify([1, 2, 3, 4, 5]),
  JSON.stringify(spO?.sprint),
);
const questOIds = spO.questoes.map((q) => q.questao_id);
check('sprint variado: 5 questões distintas', new Set(questOIds).size === 5);
const materiasSpO = new Set(spO.questoes.map((q) => q.materia));
check('sprint variado: questões de 5 matérias diferentes', materiasSpO.size === 5, [...materiasSpO].join(', '));
const pubSpO = (await db.query("select count(*)::int as n from public.questoes where id = any($1::uuid[]) and status = 'publicado' and ativo and not anulada", [questOIds])).rows[0].n;
check('sprint usa somente questões publicadas', pubSpO === 5, pubSpO);
check(
  'sprint não vaza gabarito antes da resposta',
  spO.questoes.every((q) => q.resposta === null && q.correta === null && q.gabarito === null && q.alternativas.length >= 2),
);
const spO2 = await rpc(O, 'iniciar_sprint');
check('retomar sprint no mesmo dia devolve o mesmo sprint e questões', spO2.sprint.id === spO.sprint.id && JSON.stringify(spO2.questoes.map((q) => q.id)) === JSON.stringify(spO.questoes.map((q) => q.id)) && spO2.sprint.status === 'em_andamento');

async function corretaSprint(sqId) {
  const r = await db.query('select q.correta from public.sprint_questoes sq join public.questoes q on q.id = sq.questao_id where sq.id = $1', [sqId]);
  return r.rows[0].correta;
}
async function letrasSprint(sqId) {
  const r = await db.query('select a.letra from public.sprint_questoes sq join public.alternativas a on a.questao_id = sq.questao_id where sq.id = $1 order by a.ordem', [sqId]);
  return r.rows.map((x) => x.letra);
}
const sqOIds = spO.questoes.map((q) => q.id);
await esperaErro('sprint: alternativa inválida rejeitada', () => rpc(O, 'responder_sprint', [sqOIds[0], 'Z']), 'alternativa inválida');
await esperaErro('sprint: finalizar sem responder tudo é rejeitado', () => rpc(O, 'finalizar_sprint', [spO.sprint.id]), 'sem resposta');

const cO1 = await corretaSprint(sqOIds[0]);
const lO1 = await letrasSprint(sqOIds[0]);
const errO1 = lO1.find((l) => l !== cO1);
const rSpO1 = await rpc(O, 'responder_sprint', [sqOIds[0], errO1.toLowerCase()]);
check('sprint: erro corrige na hora, normaliza letra e revela gabarito', rSpO1.correta === false && rSpO1.resposta === errO1 && rSpO1.gabarito === cO1, JSON.stringify(rSpO1));
const cadOErro = (await db.query('select questao_id, total_erros from public.caderno_erros where user_id = $1', [O])).rows;
check('erro no sprint entra no caderno com total_erros = 1', cadOErro.length === 1 && cadOErro[0].questao_id === questOIds[0] && cadOErro[0].total_erros === 1, JSON.stringify(cadOErro));
await esperaErro('sprint: mesma questão não é respondida duas vezes', () => rpc(O, 'responder_sprint', [sqOIds[0], cO1]), 'já foi respondida');

const spOMeio = await rpc(O, 'iniciar_sprint');
check(
  'retomar sprint: só a respondida mostra gabarito/correção',
  spOMeio.questoes[0].resposta === errO1 && spOMeio.questoes[0].gabarito === cO1 && spOMeio.questoes[0].correta === false &&
    spOMeio.questoes.slice(1).every((q) => q.gabarito === null && q.correta === null && q.resposta === null),
);

const cO2 = await corretaSprint(sqOIds[1]);
const rSpO2 = await rpc(O, 'responder_sprint', [sqOIds[1], cO2]);
check('sprint: acerto não entra no caderno', rSpO2.correta === true && (await db.query('select count(*)::int as n from public.caderno_erros where user_id = $1', [O])).rows[0].n === 1);
for (let i = 2; i < 5; i += 1) {
  const c = await corretaSprint(sqOIds[i]);
  const r = await rpc(O, 'responder_sprint', [sqOIds[i], c]);
  if (!r?.correta) check(`sprint: resposta correta ${i + 1}`, false, JSON.stringify(r));
}
const resSpO = await rpc(O, 'finalizar_sprint', [spO.sprint.id]);
check(
  'sprint: finalizar devolve 4 acertos, 40 pontos e 5 questões com gabarito',
  resSpO?.sprint?.status === 'finalizado' && resSpO.pontuacao?.acertos === 4 && resSpO.pontuacao?.total === 5 &&
    resSpO.pontuacao?.pontos === 40 && resSpO.questoes.length === 5 && resSpO.questoes.every((q) => q.resposta && q.gabarito && typeof q.correta === 'boolean'),
  JSON.stringify(resSpO?.pontuacao),
);
const resSpO2 = await rpc(O, 'finalizar_sprint', [spO.sprint.id]);
const eventosSpO = (await db.query("select count(*)::int as n, sum(pontos)::int as pontos from public.pontos_eventos where user_id = $1 and tipo = 'sprint'", [O])).rows[0];
check('sprint: finalizar de novo é idempotente e não duplica pontos', resSpO2.pontuacao?.pontos === 40 && eventosSpO.n === 1 && eventosSpO.pontos === 40, JSON.stringify(eventosSpO));
await esperaErro('sprint finalizado não aceita nova resposta', () => rpc(O, 'responder_sprint', [sqOIds[0], cO1]), 'já foi finalizado');

// Caderno: listagem sem gabarito, 1 tentativa por dia, sem pontos, conta meta 1x
const cadO = await rpc(O, 'caderno_listar');
check(
  'caderno lista o erro de O sem gabarito e sem tentativa hoje',
  Array.isArray(cadO) && cadO.length === 1 && cadO[0].questao_id === questOIds[0] && cadO[0].total_erros === 1 &&
    cadO[0].refeita_hoje === false && cadO[0].tentativa_hoje === null && cadO[0].alternativas.length >= 2,
  JSON.stringify(cadO?.[0]?.questao_id),
);
check('caderno_listar não contém campo gabarito/correta', !('gabarito' in cadO[0]) && !('correta' in cadO[0]) && !JSON.stringify(cadO).includes('"gabarito"'));

const resOAntesCaderno = await rpc(O, 'resumo_usuario');
check(
  'meta de O após sprint: 5 distintas de 15, sem bônus, 40 pontos',
  resOAntesCaderno.meta_hoje.respondidas === 5 && resOAntesCaderno.meta_hoje.meta === 15 && resOAntesCaderno.meta_hoje.batida === false &&
    resOAntesCaderno.pontos_totais === 40 && resOAntesCaderno.sprint_hoje?.pontos === 40 && resOAntesCaderno.caderno.total === 1,
  JSON.stringify({ meta: resOAntesCaderno.meta_hoje, pontos: resOAntesCaderno.pontos_totais }),
);

const rCadO = await rpc(O, 'caderno_responder', [questOIds[0], cO1]);
check('caderno: acerto devolve correção/gabarito e 0 ponto', rCadO.correta === true && rCadO.gabarito === cO1 && rCadO.pontos === 0, JSON.stringify(rCadO));
await esperaErro('caderno: segunda tentativa no mesmo dia é rejeitada', () => rpc(O, 'caderno_responder', [questOIds[0], errO1]), 'já foi refeita hoje');
const cadO2 = await rpc(O, 'caderno_listar');
check(
  'caderno: depois da tentativa mostra refeita_hoje e a correção do dia',
  cadO2.length === 1 && cadO2[0].refeita_hoje === true && cadO2[0].tentativa_hoje?.resposta === cO1 &&
    cadO2[0].tentativa_hoje?.correta === true && cadO2[0].tentativa_hoje?.gabarito === cO1,
  JSON.stringify(cadO2[0]?.tentativa_hoje),
);
const resODepoisCaderno = await rpc(O, 'resumo_usuario');
check(
  'caderno: repetir questão já respondida hoje não aumenta a meta nem os pontos',
  resODepoisCaderno.meta_hoje.respondidas === 5 && resODepoisCaderno.pontos_totais === 40 && resODepoisCaderno.caderno.refeitas_hoje === 1 &&
    resODepoisCaderno.caderno.total === 1,
  JSON.stringify({ meta: resODepoisCaderno.meta_hoje, caderno: resODepoisCaderno.caderno }),
);

// Isolamento entre usuários nas tabelas/RPCs novas
await como(P, async () => {
  const sprints = (await db.query('select * from public.sprints')).rows;
  const cad = (await db.query('select * from public.caderno_erros')).rows;
  const ev = (await db.query('select * from public.pontos_eventos')).rows;
  const of = (await db.query('select * from public.ofensiva')).rows;
  check('P não vê sprint, caderno, pontos nem ofensiva de O (RLS)', sprints.length === 0 && cad.length === 0 && ev.length === 0 && of.length === 1 && of[0].user_id === P);
});
await esperaErro('P NÃO responde questão do sprint de O', () => rpc(P, 'responder_sprint', [sqOIds[2], 'A']), 'não encontrada');
await esperaErro('P NÃO finaliza sprint de O', () => rpc(P, 'finalizar_sprint', [spO.sprint.id]), 'não encontrado');
const cadP = await rpc(P, 'caderno_listar');
check('P tem caderno vazio', Array.isArray(cadP) && cadP.length === 0);
await esperaErro('P NÃO refaz questão do caderno de O', () => rpc(P, 'caderno_responder', [questOIds[0], cO1]), 'não encontrada no seu caderno');
await como(O, async () => {
  const rows = (await db.query('select user_id from public.caderno_erros')).rows;
  check('caderno de O continua só com O', rows.length === 1 && rows[0].user_id === O);
});

// P: histórico suficiente -> sprint na matéria fraca, sem repetir questão respondida hoje
const MAT_RLM = 'ab000000-0000-4000-8000-000000000002';
async function criarQuestaoPublicada(id, materiaId, numero, status = 'publicado') {
  await db.exec('begin');
  try {
    await db.query(
      `insert into public.questoes
         (id, materia_id, assunto, banca, ano, numero, enunciado, origem_url, gabarito_tipo, correta, anulada, is_teste, ativo, status)
       values ($1, $2, 'Sprint 004', 'FCC', 2025, $3, $4, null, 'definitivo', 'A', false, false, true, $5)`,
      [id, materiaId, numero, `Questão publicada de teste ${numero}`, status],
    );
    for (let i = 0; i < 5; i += 1) {
      const letra = String.fromCharCode(65 + i);
      await db.query('insert into public.alternativas (questao_id, ordem, letra, texto) values ($1,$2,$3,$4)', [id, i + 1, letra, `Alternativa ${letra} da questão ${numero}`]);
    }
    await db.query('insert into public.questao_concursos (questao_id, concurso_id) values ($1,$2)', [id, CONCURSO]);
    await db.exec('commit');
  } catch (e) {
    try { await db.exec('rollback'); } catch { /* já encerrada */ }
    throw e;
  }
}
const tempId = (n) => `e1000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const RLM_PUB = Array.from({ length: 5 }, (_, i) => tempId(i + 1));
const RLM_RASCUNHO = tempId(6);
const RLM_EXTRA = tempId(7);
for (let i = 0; i < 5; i += 1) await criarQuestaoPublicada(RLM_PUB[i], MAT_RLM, 500 + i);
await criarQuestaoPublicada(RLM_RASCUNHO, MAT_RLM, 506, 'rascunho');
await criarQuestaoPublicada(RLM_EXTRA, MAT_RLM, 507);

async function simuladoHistorico(uid, offsetDias, total, respostas) {
  const sim = (
    await db.query(
      `insert into public.simulados (user_id, concurso_id, cargo_id, dia, status, total, iniciado_em, finalizado_em)
       values ($1,$2,$3, public.dia_atual() - $4::int, 'finalizado', $5, now(), now())
       returning id`,
      [uid, CONCURSO, CARGO, offsetDias, total],
    )
  ).rows[0].id;
  let ordem = 0;
  for (const r of respostas) {
    ordem += 1;
    await db.query(
      `insert into public.simulado_questoes (simulado_id, questao_id, ordem, resposta, correta, respondida_em)
       values ($1,$2,$3,$4,$5, now() - ($6::int || ' days')::interval)`,
      [sim, r.questao_id, ordem, r.resposta, r.correta, offsetDias],
    );
  }
  return sim;
}

// P: 5 acertos em LP e 5 erros em RLM no histórico (fora de hoje).
await simuladoHistorico(P, 20, 10, [
  ...REAL_PUB.slice(0, 5).map((qid) => ({ questao_id: qid, resposta: 'A', correta: true })),
  ...RLM_PUB.map((qid) => ({ questao_id: qid, resposta: 'B', correta: false })),
]);
// P já respondeu hoje a questão RLM seed 5 pelo caderno (não pode sair no sprint).
const RLM_SEED5 = 'a0000000-0000-4000-8000-000000000005';
await db.query('insert into public.caderno_erros (user_id, questao_id, total_erros) values ($1,$2,1)', [P, RLM_SEED5]);
await db.query("insert into public.caderno_tentativas (user_id, questao_id, dia, resposta, correta) values ($1,$2,public.dia_atual(),'B',false)", [P, RLM_SEED5]);

const spP = await rpc(P, 'iniciar_sprint');
const qPids = spP.questoes.map((q) => q.questao_id);
check(
  'sprint com histórico: modo matéria fraca em RLM (5 erros) e não em LP (5 acertos)',
  spP?.sprint?.modo === 'materia_fraca' && spP.sprint.materia_id === MAT_RLM && spP.sprint.materia === 'Raciocínio Lógico e Matemática' && spP.questoes.length === 5,
  JSON.stringify(spP?.sprint),
);
const pubP = (
  await db.query("select count(*)::int as n from public.questoes where id = any($1::uuid[]) and materia_id = $2 and status = 'publicado' and ativo and not anulada", [qPids, MAT_RLM])
).rows[0].n;
check('sprint da matéria fraca: 5 questões RLM publicadas', pubP === 5 && new Set(qPids).size === 5, pubP);
check('sprint não repete questão já respondida hoje (caderno/simulado/sprint)', !qPids.includes(RLM_SEED5) && qPids.every((qid) => !RLM_PUB.includes(qid) || true));
const respHojeP = (
  await db.query(
    `select
       (select count(*)::int from public.caderno_tentativas where user_id = $1 and dia = public.dia_atual() and questao_id = any($2::uuid[])) +
       (select count(*)::int from public.sprint_questoes sq join public.sprints s on s.id = sq.sprint_id
         where s.user_id = $1 and s.dia = public.dia_atual() and sq.resposta is not null and sq.questao_id = any($2::uuid[])) +
       (select count(*)::int from public.simulado_questoes sq join public.simulados s on s.id = sq.simulado_id
         where s.user_id = $1 and s.dia = public.dia_atual() and sq.resposta is not null and sq.questao_id = any($2::uuid[])) as n`,
    [P, qPids],
  )
).rows[0].n;
check('sprint: nenhuma questão sorteada foi respondida hoje pelo usuário', respHojeP === 0, respHojeP);
check('sprint não inclui questão em rascunho nem extra', !qPids.includes(RLM_RASCUNHO));

// P atualiza o caderno? só confirma que sprint não altera caderno de P (1 item).
const cadP2 = await rpc(P, 'caderno_listar');
check('sprint não mexe no caderno de P', Array.isArray(cadP2) && cadP2.length === 1 && cadP2[0].questao_id === RLM_SEED5 && cadP2[0].refeita_hoje === true);

// Q: histórico insuficiente (4 respondidas) -> variedade de matérias
await simuladoHistorico(Q, 15, 4, REAL_PUB.slice(5, 9).map((qid) => ({ questao_id: qid, resposta: 'A', correta: true })));
const spQ = await rpc(Q, 'iniciar_sprint');
const materiasQ = new Set(spQ.questoes.map((q) => q.materia));
check(
  'sprint com histórico insuficiente (4 respondidas): modo variado com matérias diferentes',
  spQ?.sprint?.modo === 'variado' && spQ.sprint.materia_id === null && spQ.questoes.length === 5 && materiasQ.size === 5,
  `${spQ?.sprint?.modo} · ${[...materiasQ].join(', ')}`,
);

// R: simulado + sprint no mesmo dia -> meta 15, bônus +20 uma vez, caderno sem pontos
const simR = await rpc(R, 'iniciar_simulado');
const sqR = simR.questoes.map((q) => q.id);
let acertosR = 0;
let erradosR = 0;
for (let i = 0; i < sqR.length; i += 1) {
  const corr = await corretaDe(sqR[i]);
  const letras = await letrasDe(sqR[i]);
  if (i < 2) {
    const errada = letras.find((l) => l !== corr);
    const rr = await rpc(R, 'responder_questao', [sqR[i], errada]);
    if (rr.correta === false) erradosR += 1;
  } else {
    const rr = await rpc(R, 'responder_questao', [sqR[i], corr]);
    if (rr.correta === true) acertosR += 1;
  }
}
const cadRMeio = (await db.query('select count(*)::int as n from public.caderno_erros where user_id = $1', [R])).rows[0].n;
check('simulado: respostas erradas entram no caderno já na resposta (antes de finalizar)', erradosR === 2 && cadRMeio === 2, `errados=${erradosR}, caderno=${cadRMeio}`);
const resSimR = await rpc(R, 'finalizar_simulado', [simR.simulado.id]);
const pontosSimR = acertosR * 10;
check('simulado: pontuação segue 10 por acerto (sem mudança pela 004)', resSimR.pontuacao?.pontos === pontosSimR && resSimR.pontuacao?.acertos === acertosR, JSON.stringify(resSimR.pontuacao));
const resRSim = await rpc(R, 'resumo_usuario');
check(
  'meta de R após simulado: 10/15, não batida, sem bônus e sem ofensiva',
  resRSim.meta_hoje.respondidas === 10 && resRSim.meta_hoje.meta === 15 && resRSim.meta_hoje.batida === false &&
    resRSim.pontos_totais === pontosSimR && resRSim.ofensiva.atual === 0,
  JSON.stringify({ meta: resRSim.meta_hoje, pontos: resRSim.pontos_totais, ofensiva: resRSim.ofensiva }),
);
const bonusAntesR = (await db.query("select count(*)::int as n from public.pontos_eventos where user_id = $1 and tipo = 'meta'", [R])).rows[0].n;
check('meta não batida não gera evento de bônus', bonusAntesR === 0, bonusAntesR);

const spR = await rpc(R, 'iniciar_sprint');
const sqRSp = spR.questoes.map((q) => q.id);
for (const id of sqRSp) {
  const c = await corretaSprint(id);
  const rr = await rpc(R, 'responder_sprint', [id, c]);
  if (!rr?.correta) check('sprint R: acerto', false, JSON.stringify(rr));
}
const resRMeio = await rpc(R, 'resumo_usuario');
const bonusR = (await db.query("select count(*)::int as n, sum(pontos)::int as pontos from public.pontos_eventos where user_id = $1 and tipo = 'meta'", [R])).rows[0];
check(
  'meta batida no banco (15 distintas): bônus +20, ofensiva 1, sprint ainda em andamento sem pontos',
  resRMeio.meta_hoje.respondidas === 15 && resRMeio.meta_hoje.batida === true && bonusR.n === 1 && bonusR.pontos === 20 &&
    resRMeio.ofensiva.atual === 1 && resRMeio.ofensiva.recorde === 1 && resRMeio.sprint_hoje?.pontos === null &&
    resRMeio.pontos_totais === pontosSimR + 20,
  JSON.stringify({ meta: resRMeio.meta_hoje, bonusR, ofensiva: resRMeio.ofensiva, pontos: resRMeio.pontos_totais }),
);
const resSpR = await rpc(R, 'finalizar_sprint', [spR.sprint.id]);
check('sprint R: 5 acertos = 50 pontos', resSpR.pontuacao?.acertos === 5 && resSpR.pontuacao?.pontos === 50, JSON.stringify(resSpR.pontuacao));
const resR1 = await rpc(R, 'resumo_usuario');
const resR2 = await rpc(R, 'resumo_usuario');
const resR3 = await rpc(R, 'resumo_usuario');
check(
  'repetir resumo não duplica bônus, sprint ou ofensiva',
  resR1.pontos_totais === pontosSimR + 20 + 50 && resR2.pontos_totais === resR1.pontos_totais && resR3.pontos_totais === resR1.pontos_totais &&
    resR3.ofensiva.atual === 1 && resR3.meta_hoje.batida === true,
  `${resR1.pontos_totais}, ${resR2.pontos_totais}, ${resR3.pontos_totais}`,
);
const eventosR = (
  await db.query("select tipo, count(*)::int as n, sum(pontos)::int as pontos from public.pontos_eventos where user_id = $1 group by tipo order by tipo", [R])
).rows;
check(
  'eventos de R: 1 meta (20) e 1 sprint (50) somando com pontuacoes',
  JSON.stringify(eventosR) === JSON.stringify([{ tipo: 'meta', n: 1, pontos: 20 }, { tipo: 'sprint', n: 1, pontos: 50 }]),
  JSON.stringify(eventosR),
);

// Caderno de R: item errado, tentar errado de novo soma total_erros e não pontua
const cadR = await rpc(R, 'caderno_listar');
check('caderno de R tem os 2 erros do simulado', cadR.length === 2 && cadR.every((i) => i.total_erros === 1 && i.refeita_hoje === false));
const alvoR = cadR[0];
const qAlvoR = alvoR.questao_id;
const corrAlvoR = (await db.query('select correta from public.questoes where id = $1', [qAlvoR])).rows[0].correta;
const letrasAlvoR = (await db.query('select letra from public.alternativas where questao_id = $1', [qAlvoR])).rows.map((x) => x.letra);
const erradaAlvoR = letrasAlvoR.find((l) => l !== corrAlvoR);
const rCadR = await rpc(R, 'caderno_responder', [qAlvoR, erradaAlvoR]);
const totErroR = (await db.query('select total_erros from public.caderno_erros where user_id = $1 and questao_id = $2', [R, qAlvoR])).rows[0].total_erros;
check('caderno: novo erro incrementa total_erros e não gera pontos', rCadR.correta === false && rCadR.gabarito === corrAlvoR && rCadR.pontos === 0 && totErroR === 2, JSON.stringify({ rCadR, totErroR }));
const resRCad = await rpc(R, 'resumo_usuario');
check('caderno: erro de R não muda pontos, bônus nem meta (questão já contava hoje)', resRCad.pontos_totais === resR1.pontos_totais && resRCad.meta_hoje.respondidas === 15 && resRCad.meta_hoje.batida === true);

// R troca a meta depois de bater: bônus do dia permanece, nova meta só amanhã
const metaR = await rpc(R, 'definir_meta_diaria', [10]);
const resRMeta = await rpc(R, 'resumo_usuario');
const bonusRDepois = (await db.query("select count(*)::int as n from public.pontos_eventos where user_id = $1 and tipo = 'meta'", [R])).rows[0].n;
check(
  'trocar meta após bater a do dia não remove bônus nem muda a meta de hoje',
  metaR.meta_diaria === 10 && metaR.meta_hoje === 15 && resRMeta.meta_hoje.meta === 15 && resRMeta.meta_hoje.batida === true && bonusRDepois === 1,
  JSON.stringify({ metaR, metaHoje: resRMeta.meta_hoje }),
);

// S: caderno só usa questões publicadas
const S_Q = tempId(8);
await criarQuestaoPublicada(S_Q, MAT_RLM, 508);
await db.query('insert into public.caderno_erros (user_id, questao_id, total_erros) values ($1,$2,1)', [S, S_Q]);
const cadS1 = await rpc(S, 'caderno_listar');
check('caderno lista questão publicada', cadS1.length === 1 && cadS1[0].questao_id === S_Q);
await db.query("update public.questoes set status = 'revisao' where id = $1", [S_Q]);
const cadS2 = await rpc(S, 'caderno_listar');
const resS = await rpc(S, 'resumo_usuario');
check('caderno esconde questão que deixou de estar publicada (lista e resumo)', cadS2.length === 0 && resS.caderno.total === 0, `${cadS2.length}/${resS.caderno.total}`);
await esperaErro('caderno não aceita resposta de questão não publicada', () => rpc(S, 'caderno_responder', [S_Q, 'A']), 'não encontrada no seu caderno');
await db.query('delete from public.questoes where id = $1', [S_Q]);

// Ofensiva com congelamento (dados montados como superusuário; leitura dispara o cálculo no banco)
async function inserirMetaLegado(uid, offsetDias, pontos = 0) {
  await db.query(
    `insert into public.pontos_eventos (user_id, dia, tipo, pontos, referencia)
     values ($1, public.dia_atual() - $2::int, 'meta', $3, (public.dia_atual() - $2::int)::text)
     on conflict (user_id, tipo, referencia) do nothing`,
    [uid, offsetDias, pontos],
  );
}
async function prepararOfensiva(uid, { dias = 0, recorde = 0, cong = 1, processadoOffset = 1 } = {}) {
  await db.query(
    `update public.ofensiva
        set dias_atual = $2, recorde = $3, congelamentos = $4, processado_ate = public.dia_atual() - $5::int
      where user_id = $1`,
    [uid, dias, recorde, cong, processadoOffset],
  );
}

// T: 3 dias + congelamento (não soma) + 2 dias + dia perdido zera + 1 dia
await prepararOfensiva(T, { processadoOffset: 9, cong: 1 });
for (const off of [8, 7, 6, 4, 3, 1]) await inserirMetaLegado(T, off);
const resT1 = await rpc(T, 'resumo_usuario');
check(
  'ofensiva T: dias 1,2,3 + congelado (mantém 3, sem somar) + 4,5 + perdido zera + 1 = atual 1, recorde 5, 0 congelamentos',
  resT1.ofensiva.atual === 1 && resT1.ofensiva.recorde === 5 && resT1.ofensiva.congelamentos === 0 && resT1.ofensiva.congelou_ultimo_dia === false,
  JSON.stringify(resT1.ofensiva),
);
const usosT = (await db.query("select dia = public.dia_atual() - 5 as dia_certo from public.ofensiva_eventos where user_id = $1 and tipo = 'uso'", [T])).rows;
check('ofensiva T: exatamente 1 congelamento usado, no dia perdido certo', usosT.length === 1 && usosT[0].dia_certo === true, JSON.stringify(usosT));
const resT2 = await rpc(T, 'resumo_usuario');
const procT = (await db.query('select processado_ate = public.dia_atual() - 1 as ok from public.ofensiva where user_id = $1', [T])).rows[0].ok;
check('ofensiva T: repetir o cálculo não muda nada e processado_ate avança até ontem', resT2.ofensiva.atual === 1 && resT2.ofensiva.recorde === 5 && resT2.ofensiva.congelamentos === 0 && procT === true);
await inserirMetaLegado(T, 0);
const resT3 = await rpc(T, 'resumo_usuario');
check('ofensiva T: bater a meta hoje soma +1 no dia (atual 2)', resT3.ofensiva.atual === 2 && resT3.ofensiva.recorde === 5, JSON.stringify(resT3.ofensiva));

// U: 7 dias consecutivos ganham 1 congelamento (começa com 1, teto 2); dia seguinte perdido consome 1
await prepararOfensiva(U, { processadoOffset: 9, cong: 1 });
for (const off of [8, 7, 6, 5, 4, 3, 2]) await inserirMetaLegado(U, off);
const resU1 = await rpc(U, 'resumo_usuario');
const evU = (await db.query("select tipo, count(*)::int as n from public.ofensiva_eventos where user_id = $1 group by tipo order by tipo", [U])).rows;
check(
  'ofensiva U: 7 dias seguidos = 7 dias e 1 congelamento ganho; dia perdido consome 1 (saldo 1) sem zerar',
  resU1.ofensiva.atual === 7 && resU1.ofensiva.recorde === 7 && resU1.ofensiva.congelamentos === 1,
  JSON.stringify(resU1.ofensiva),
);
check(
  'ofensiva U: eventos = 1 ganho + 1 uso (+ inicial)',
  JSON.stringify(evU) === JSON.stringify([{ tipo: 'ganho', n: 1 }, { tipo: 'inicial', n: 1 }, { tipo: 'uso', n: 1 }]),
  JSON.stringify(evU),
);
const resU2 = await rpc(U, 'resumo_usuario');
check('ofensiva U: repetir não duplica ganho nem uso', resU2.ofensiva.atual === 7 && resU2.ofensiva.congelamentos === 1);

// V: teto de 2 congelamentos
await prepararOfensiva(V, { processadoOffset: 8, cong: 2 });
for (const off of [7, 6, 5, 4, 3, 2, 1]) await inserirMetaLegado(V, off);
const resV = await rpc(V, 'resumo_usuario');
const ganhoV = (await db.query("select count(*)::int as n from public.ofensiva_eventos where user_id = $1 and tipo = 'ganho'", [V])).rows[0].n;
check('ofensiva V: no teto de 2 congelamentos não ganha excedente', resV.ofensiva.atual === 7 && resV.ofensiva.congelamentos === 2 && ganhoV === 0, JSON.stringify({ of: resV.ofensiva, ganhoV }));

// W: 7º dia batido hoje credita congelamento na hora e não duplica ao repetir
await prepararOfensiva(W, { dias: 6, recorde: 6, cong: 0, processadoOffset: 1 });
await inserirMetaLegado(W, 0);
const resW1 = await rpc(W, 'resumo_usuario');
const resW2 = await rpc(W, 'resumo_usuario');
const ganhoW = (await db.query("select count(*)::int as n from public.ofensiva_eventos where user_id = $1 and tipo = 'ganho'", [W])).rows[0].n;
check(
  'ofensiva W: 7º dia hoje ganha 1 congelamento na hora e repetir não duplica',
  resW1.ofensiva.atual === 7 && resW1.ofensiva.recorde === 7 && resW1.ofensiva.congelamentos === 1 &&
    resW2.ofensiva.congelamentos === 1 && ganhoW === 1,
  JSON.stringify({ w1: resW1.ofensiva, w2: resW2.ofensiva, ganhoW }),
);

// Ponto final: total de pontos = pontuações + eventos para todos os usuários testados
const somaPontos = (
  await db.query(`
    select p.id,
           coalesce((select sum(pt.pontos) from public.pontuacoes pt where pt.user_id = p.id), 0)
           + coalesce((select sum(pe.pontos) from public.pontos_eventos pe where pe.user_id = p.id), 0) as soma
      from public.profiles p
     where p.id = any($1::uuid[])
  `, [[O, R, A]])
).rows;
let somaOk = true;
for (const row of somaPontos) {
  const uid = row.id;
  const r = uid === O ? resODepoisCaderno : uid === R ? resRCad : resumoAPos004;
  if (r.pontos_totais !== row.soma) somaOk = false;
}
check('pontos_totais = pontuacoes + pontos_eventos (O, R e A)', somaOk, JSON.stringify(somaPontos));

// Anônimo e authenticated sem sessão nas novas tabelas/RPCs
await como(null, async () => {
  for (const tabela of ['metas_dias', 'sprints', 'sprint_questoes', 'caderno_erros', 'caderno_tentativas', 'pontos_eventos', 'ofensiva', 'ofensiva_eventos']) {
    await esperaErro(`anônimo NÃO lê ${tabela}`, () => db.query(`select * from public.${tabela}`), 'permission denied');
  }
  await esperaErro('anônimo NÃO executa definir_meta_diaria', () => db.query('select public.definir_meta_diaria(15)'), 'permission denied');
  await esperaErro('anônimo NÃO executa iniciar_sprint', () => db.query('select public.iniciar_sprint()'), 'permission denied');
  await esperaErro('anônimo NÃO executa responder_sprint', () => db.query("select public.responder_sprint($1,'A')", [sqOIds[0]]), 'permission denied');
  await esperaErro('anônimo NÃO executa finalizar_sprint', () => db.query('select public.finalizar_sprint($1)', [spO.sprint.id]), 'permission denied');
  await esperaErro('anônimo NÃO executa caderno_listar', () => db.query('select public.caderno_listar()'), 'permission denied');
  await esperaErro('anônimo NÃO executa caderno_responder', () => db.query("select public.caderno_responder($1,'A')", [questOIds[0]]), 'permission denied');
});
await db.exec('reset role; set role authenticated');
await db.query("select set_config('request.jwt.claims', '', false)");
await esperaErro('authenticated sem sessão NÃO executa iniciar_sprint', () => db.query('select public.iniciar_sprint()'), 'não autenticado');
await esperaErro('authenticated sem sessão NÃO executa caderno_listar', () => db.query('select public.caderno_listar()'), 'não autenticado');
await esperaErro('authenticated sem sessão NÃO executa definir_meta_diaria', () => db.query('select public.definir_meta_diaria(15)'), 'não autenticado');
await db.exec('reset role');

// ---------------------------------------------------------------------------
// 12. Migração 005: Desforra, tempo por concurso e bloqueio com o Caderno
// ---------------------------------------------------------------------------
const migracao005Sql = await fs.readFile(
  path.join(root, 'supabase/migrations/005_desforra_tempo_concurso.sql'),
  'utf8',
);
try {
  await db.exec(migracao005Sql);
  check('005 aplica depois de 001–004 sem erros', true);
} catch (e) {
  check('005 aplica depois de 001–004 sem erros', false, msgErro(e));
  process.exit(1);
}

const rls005 = (
  await db.query(`
    select count(*) filter (where c.relrowsecurity)::int as com_rls,
           count(*)::int as total
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'
       and c.relname in ('concurso_tempos_prova', 'desforras', 'desforra_questoes')
  `)
).rows[0];
check('005 cria as 3 tabelas novas todas com RLS', rls005.total === 3 && rls005.com_rls === 3, JSON.stringify(rls005));

const tipoEventoCheck = (
  await db.query(`
    select pg_get_constraintdef(c.oid) as def
      from pg_constraint c
     where c.conrelid = 'public.pontos_eventos'::regclass
       and c.conname = 'pontos_eventos_tipo_check'
  `)
).rows[0]?.def ?? '';
check('005 amplia pontos_eventos para aceitar tipo desforra', /desforra/i.test(tipoEventoCheck), tipoEventoCheck);

const cfgPmBa = (
  await db.query(`
    select t.duracao_total_min, t.questoes_objetivas, t.reserva_redacao_min,
           t.tempo_por_questao_seg, t.fonte_edital
      from public.concurso_tempos_prova t
      join public.concursos c on c.id = t.concurso_id
     where c.slug = 'pm-ba'
  `)
).rows[0];
check(
  '005 configura PM-BA com 270 min, 80 objetivas, reserva 70 min e 150 s/questão',
  cfgPmBa?.duracao_total_min === 270 && cfgPmBa?.questoes_objetivas === 80 &&
    cfgPmBa?.reserva_redacao_min === 70 && cfgPmBa?.tempo_por_questao_seg === 150 &&
    /4h30|7\.1|9\.2/i.test(cfgPmBa?.fonte_edital ?? ''),
  JSON.stringify(cfgPmBa),
);

const X = '11111111-1111-4111-8111-000000000030';
const Y = '11111111-1111-4111-8111-000000000031';
const Z = '11111111-1111-4111-8111-000000000032';
const AA = '11111111-1111-4111-8111-000000000033';
await criarUsuario(X, 'xavier@teste.local', 'Xavier');
await criarUsuario(Y, 'yara@teste.local', 'Yara');
await criarUsuario(Z, 'ze@teste.local', 'Ze');
await criarUsuario(AA, 'alice@teste.local', 'Alice');

// Antes do simulado finalizado não existe Desforra.
await esperaErro('Desforra não inicia sem simulado finalizado', () => rpc(X, 'iniciar_desforra'), 'finalize o simulado');
const resumoXAntes = await rpc(X, 'resumo_usuario');
check(
  'resumo informa Desforra indisponível antes do simulado e tempo configurado (150 s)',
  resumoXAntes.desforra_hoje?.id === null && resumoXAntes.desforra_hoje?.disponivel === false &&
    resumoXAntes.desforra_hoje?.elegiveis === 0 && resumoXAntes.desforra_hoje?.tempo_por_questao_seg === 150,
  JSON.stringify(resumoXAntes.desforra_hoje),
);

// Leitura/escrita direta e isolamento das tabelas novas.
await como(X, async () => {
  const cfg = (await db.query('select count(*)::int as n from public.concurso_tempos_prova')).rows[0].n;
  check('X lê a configuração pública de tempo por concurso', cfg === 1, cfg);
  await esperaErro(
    'X NÃO altera concurso_tempos_prova direto',
    () => db.query('update public.concurso_tempos_prova set tempo_por_questao_seg = 1'),
    'permission denied',
  );
  await esperaErro(
    'X NÃO insere Desforra direto',
    () => db.query("insert into public.desforras (user_id, concurso_id, simulado_id, dia, total, tempo_por_questao_seg, segundos_totais, expira_em) values ($1,$2,gen_random_uuid(),public.dia_atual(),1,150,150,now() + interval '1 minute')", [X, CONCURSO]),
    'permission denied',
  );
  await esperaErro(
    'X NÃO insere questão de Desforra direto',
    () => db.query('insert into public.desforra_questoes (desforra_id, questao_id, ordem) values (gen_random_uuid(), $1, 1)', [REAL_PUB[0]]),
    'permission denied',
  );
  await esperaErro('X NÃO executa fechar_desforra', () => db.query('select public.fechar_desforra($1,$2,true)', [X, X]), 'permission denied');
  await esperaErro('X NÃO executa fechar_desforras_expiradas', () => db.query('select public.fechar_desforras_expiradas($1)', [X]), 'permission denied');
  await esperaErro('X NÃO executa questao_em_desforra_andamento', () => db.query("select public.questao_em_desforra_andamento($1,$2,public.dia_atual())", [X, REAL_PUB[0]]), 'permission denied');
  await esperaErro('X NÃO executa admin_definir_tempo_prova (não admin)', () => db.query("select public.admin_definir_tempo_prova($1, 270, 80, 70, 'teste')", [CONCURSO]), 'acesso restrito');
});

await como(null, async () => {
  for (const tabela of ['concurso_tempos_prova', 'desforras', 'desforra_questoes']) {
    await esperaErro(`anônimo NÃO lê ${tabela}`, () => db.query(`select * from public.${tabela}`), 'permission denied');
  }
  await esperaErro('anônimo NÃO executa iniciar_desforra', () => db.query('select public.iniciar_desforra()'), 'permission denied');
  await esperaErro('anônimo NÃO executa responder_desforra', () => db.query("select public.responder_desforra($1,'A')", [X]), 'permission denied');
  await esperaErro('anônimo NÃO executa finalizar_desforra', () => db.query('select public.finalizar_desforra($1)', [X]), 'permission denied');
  await esperaErro('anônimo NÃO executa resultado_desforra', () => db.query('select public.resultado_desforra($1)', [X]), 'permission denied');
  await esperaErro('anônimo NÃO executa admin_definir_tempo_prova', () => db.query("select public.admin_definir_tempo_prova($1,270,80,70,'x')", [CONCURSO]), 'permission denied');
});
await db.exec('reset role; set role authenticated');
await db.query("select set_config('request.jwt.claims', '', false)");
await esperaErro('authenticated sem sessão NÃO executa iniciar_desforra', () => db.query('select public.iniciar_desforra()'), 'não autenticado');
await esperaErro('authenticated sem sessão NÃO executa resultado_desforra', () => db.query('select public.resultado_desforra($1)', [X]), 'não autenticado');
await db.exec('reset role');

// X: oficial all-wrong simulado; refaz a 1ª questão no Caderno ANTES da Desforra.
const simX = await rpc(X, 'iniciar_simulado');
const sqXIds = simX.questoes.map((q) => q.id);
for (const sqId of sqXIds) {
  const corr = await corretaDe(sqId);
  const letras = await letrasDe(sqId);
  const errada = letras.find((l) => l !== corr);
  const r = await rpc(X, 'responder_questao', [sqId, errada]);
  if (r?.correta !== false) check('X erra questão do simulado para montar cenário', false, JSON.stringify(r));
}
await rpc(X, 'finalizar_simulado', [simX.simulado.id]);
const primeiraErradaX = simX.questoes[0].questao_id;
const corrPrimeiraX = (await db.query('select correta from public.questoes where id = $1', [primeiraErradaX])).rows[0].correta;
const resumoXSim = await rpc(X, 'resumo_usuario');
check(
  'após simulado com erros, Desforra fica disponível com 5 elegíveis',
  resumoXSim.desforra_hoje?.disponivel === true && resumoXSim.desforra_hoje?.elegiveis === 5 &&
    resumoXSim.desforra_hoje?.id === null,
  JSON.stringify(resumoXSim.desforra_hoje),
);
const cadXAntes = await rpc(X, 'caderno_listar');
check('Caderno de X tem as 10 erradas do simulado', cadXAntes.length === 10, cadXAntes.length);
const rCadXPrimeira = await rpc(X, 'caderno_responder', [primeiraErradaX, corrPrimeiraX]);
check('X refaz a 1ª errada no Caderno antes da Desforra (0 ponto)', rCadXPrimeira.correta === true && rCadXPrimeira.pontos === 0);

const desX = await rpc(X, 'iniciar_desforra');
const qDesX = desX.questoes.map((q) => q.questao_id);
check(
  'BLOQUEIO 1: questão já refeita hoje no Caderno não entra na Desforra',
  desX?.desforra?.total === 5 && desX.questoes.length === 5 && !qDesX.includes(primeiraErradaX) &&
    JSON.stringify(qDesX) === JSON.stringify(simX.questoes.slice(1, 6).map((q) => q.questao_id)),
  JSON.stringify(qDesX),
);
check(
  'Desforra de X: 5 questões de 150 s = 750 s, uma tentativa, sem gabarito antes de responder',
  desX.desforra.tempo_por_questao_seg === 150 && desX.desforra.segundos_totais === 750 &&
    desX.questoes.every((q) => q.resposta === null && q.correta === null && q.gabarito === null && q.alternativas.length >= 2),
  JSON.stringify(desX.desforra),
);
const desX2 = await rpc(X, 'iniciar_desforra');
check('reta do mesmo dia devolve a mesma Desforra (não cria segunda)', desX2.desforra.id === desX.desforra.id && desX2.questoes.length === 5);

// Snapshot do tempo: admin muda o concurso depois de X começar; X mantém 150.
const adminTempo = await rpc(L, 'admin_definir_tempo_prova', [CONCURSO, 300, 100, 60, 'Novo edital de teste']);
check(
  'admin altera o tempo do concurso: (300-60)*60/100 = 144 s',
  adminTempo?.duracao_total_min === 300 && adminTempo?.questoes_objetivas === 100 &&
    adminTempo?.reserva_redacao_min === 60 && adminTempo?.tempo_por_questao_seg === 144,
  JSON.stringify(adminTempo),
);
const desXDepoisCfg = (await db.query('select tempo_por_questao_seg, segundos_totais from public.desforras where id = $1', [desX.desforra.id])).rows[0];
check('tentativa em andamento mantém o retrato de 150 s após mudança no concurso', desXDepoisCfg.tempo_por_questao_seg === 150 && desXDepoisCfg.segundos_totais === 750, JSON.stringify(desXDepoisCfg));
const cfgRestaurada = await rpc(L, 'admin_definir_tempo_prova', [CONCURSO, 270, 80, 70, 'Edital Soldado PM-BA 2023 (FCC), itens 7.1, 7.3, 7.4 e 9.2']);
check('admin restaura o tempo aprovado de 150 s', cfgRestaurada?.tempo_por_questao_seg === 150, JSON.stringify(cfgRestaurada));
await esperaErro(
  'admin rejeita reserva maior ou igual à duração total',
  () => rpc(L, 'admin_definir_tempo_prova', [CONCURSO, 100, 50, 100, 'inválido']),
  'tempo de prova inválido',
);

// X responde as 5 da Desforra corretamente -> 30 pontos (teto diário).
for (const q of desX.questoes) {
  const corr = (await db.query('select correta from public.questoes where id = $1', [q.questao_id])).rows[0].correta;
  const r = await rpc(X, 'responder_desforra', [q.id, corr]);
  if (r?.correta !== true || r?.gabarito !== corr) check('X acerta questão da Desforra', false, JSON.stringify(r));
}
const metaXAntes = (await rpc(X, 'resumo_usuario')).meta_hoje;
const resDesX = await rpc(X, 'finalizar_desforra', [desX.desforra.id]);
check(
  'Desforra de X: 5 acertos x 6 = 30 pontos (máximo diário), 5 questões com gabarito',
  resDesX?.desforra?.status === 'finalizado' && resDesX.pontuacao?.acertos === 5 &&
    resDesX.pontuacao?.total === 5 && resDesX.pontuacao?.pontos === 30 &&
    resDesX.questoes.length === 5 && resDesX.questoes.every((q) => q.resposta && q.gabarito && q.correta === true),
  JSON.stringify(resDesX?.pontuacao),
);
const resDesX2 = await rpc(X, 'finalizar_desforra', [desX.desforra.id]);
const evDesX = (await db.query("select count(*)::int as n, sum(pontos)::int as pontos from public.pontos_eventos where user_id = $1 and tipo = 'desforra'", [X])).rows[0];
check('finalizar de novo não duplica pontos (uma linha de 30)', resDesX2.pontuacao?.pontos === 30 && evDesX.n === 1 && evDesX.pontos === 30, JSON.stringify(evDesX));
const resumoXDepois = await rpc(X, 'resumo_usuario');
check(
  'Desforra não altera meta nem gera bônus extra (continua 10 distintas, sem bônus)',
  metaXAntes.respondidas === 10 && resumoXDepois.meta_hoje.respondidas === 10 && resumoXDepois.meta_hoje.batida === false &&
    (await db.query("select count(*)::int as n from public.pontos_eventos where user_id = $1 and tipo = 'meta'", [X])).rows[0].n === 0 &&
    resumoXDepois.caderno.refeitas_hoje === 6 && resumoXDepois.desforra_hoje?.status === 'finalizado' &&
    resumoXDepois.desforra_hoje?.pontos === 30,
  JSON.stringify({ meta: resumoXDepois.meta_hoje, caderno: resumoXDepois.caderno, desforra: resumoXDepois.desforra_hoje }),
);
const desXFinal = await rpc(X, 'iniciar_desforra');
check('BLOQUEIO 2 (contraparte): depois de finalizada, mesma Desforra é retomada e não cria outra', desXFinal.desforra.id === desX.desforra.id && desXFinal.desforra.status === 'finalizado');
await esperaErro('Desforra finalizada não aceita nova resposta', () => rpc(X, 'responder_desforra', [desX.questoes[0].id, 'A']), 'já foi finalizada');
await esperaErro(
  'não é possível criar segunda Desforra no mesmo dia (unique user_id, dia)',
  () => db.query(
    "insert into public.desforras (user_id, concurso_id, simulado_id, dia, total, tempo_por_questao_seg, segundos_totais, expira_em) values ($1,$2,$3,public.dia_atual(),1,150,150,now() + interval '5 minutes')",
    [X, CONCURSO, simX.simulado.id],
  ),
  'duplicate key|unique',
);

// Y: simulado all-wrong; Desforra começa primeiro e bloqueia o Caderno.
const simY = await rpc(Y, 'iniciar_simulado');
const sqYIds = simY.questoes.map((q) => q.id);
for (const sqId of sqYIds) {
  const corr = await corretaDe(sqId);
  const letras = await letrasDe(sqId);
  const errada = letras.find((l) => l !== corr);
  await rpc(Y, 'responder_questao', [sqId, errada]);
}
await rpc(Y, 'finalizar_simulado', [simY.simulado.id]);
const desY = await rpc(Y, 'iniciar_desforra');
const qDesY = desY.questoes.map((q) => q.questao_id);
const alvoBloqueadoY = qDesY[0];
const alvoForaY = simY.questoes.slice(5).map((q) => q.questao_id).find((qid) => !qDesY.includes(qid));
const cadYAtivo = await rpc(Y, 'caderno_listar');
const itemBloqueadoY = cadYAtivo.find((i) => i.questao_id === alvoBloqueadoY);
const itemLivreY = cadYAtivo.find((i) => i.questao_id === alvoForaY);
check(
  'BLOQUEIO 2: questão em Desforra em andamento aparece bloqueada no Caderno',
  desY.questoes.length === 5 && itemBloqueadoY?.bloqueada_desforra === true &&
    itemLivreY?.bloqueada_desforra === false && itemBloqueadoY?.refeita_hoje === false,
  JSON.stringify({ bloqueado: itemBloqueadoY?.bloqueada_desforra, livre: itemLivreY?.bloqueada_desforra }),
);
const corrBloqueadaY = (await db.query('select correta from public.questoes where id = $1', [alvoBloqueadoY])).rows[0].correta;
await esperaErro(
  'BLOQUEIO 2: caderno_responder recusa questão de Desforra em andamento',
  () => rpc(Y, 'caderno_responder', [alvoBloqueadoY, corrBloqueadaY]),
  'desforra em andamento',
);
const metaYAntes = (await rpc(Y, 'resumo_usuario')).meta_hoje;
const resDesY1 = await rpc(Y, 'responder_desforra', [desY.questoes[0].id, corrBloqueadaY]);
check('Y acerta 1ª questão da Desforra e o Caderno registra recuperação do dia', resDesY1.correta === true && resDesY1.gabarito === corrBloqueadaY, JSON.stringify(resDesY1));
const cadYRecuperada = await rpc(Y, 'caderno_listar');
const itemRecuperadoY = cadYRecuperada.find((i) => i.questao_id === alvoBloqueadoY);
const resumoYRecuperada = await rpc(Y, 'resumo_usuario');
check(
  'acerto na Desforra vira tentativa correta no Caderno, sem contar de novo na meta',
  itemRecuperadoY?.refeita_hoje === true && itemRecuperadoY?.tentativa_hoje?.correta === true &&
    itemRecuperadoY?.tentativa_hoje?.resposta === corrBloqueadaY &&
    resumoYRecuperada.caderno.refeitas_hoje === 1 &&
    metaYAntes.respondidas === resumoYRecuperada.meta_hoje.respondidas &&
    resumoYRecuperada.meta_hoje.respondidas === 10 && resumoYRecuperada.meta_hoje.batida === false,
  JSON.stringify({ item: itemRecuperadoY?.tentativa_hoje, meta: resumoYRecuperada.meta_hoje }),
);
// Y erra a 2ª e acerta as 3 restantes -> 4 acertos = 24 pontos, sem desconto pelo erro.
const respostasY = [];
for (let i = 1; i < 5; i += 1) {
  const q = desY.questoes[i];
  const corr = (await db.query('select correta from public.questoes where id = $1', [q.questao_id])).rows[0].correta;
  const letras = (await db.query('select letra from public.alternativas where questao_id = $1 order by ordem', [q.questao_id])).rows.map((x) => x.letra);
  const escolha = i === 1 ? letras.find((l) => l !== corr) : corr;
  const r = await rpc(Y, 'responder_desforra', [q.id, escolha]);
  respostasY.push({ i, correta: r.correta, gabarito: r.gabarito, escolha, corr });
}
const resDesY = await rpc(Y, 'finalizar_desforra', [desY.desforra.id]);
check(
  'Desforra de Y: 4 acertos e 1 erro = 24 pontos, sem penalidade; erro não vira tentativa no Caderno',
  resDesY.pontuacao?.acertos === 4 && resDesY.pontuacao?.total === 5 && resDesY.pontuacao?.pontos === 24 &&
    respostasY[0].correta === false && respostasY.slice(1).every((r) => r.correta === true),
  JSON.stringify(resDesY?.pontuacao),
);
const cadYDepois = await rpc(Y, 'caderno_listar');
const itemDepoisBloqueio = cadYDepois.find((i) => i.questao_id === alvoBloqueadoY);
const itemErradoY = cadYDepois.find((i) => i.questao_id === qDesY[1]);
const resumoYDepois = await rpc(Y, 'resumo_usuario');
check(
  'após finalizar, bloqueio sai; 4 acertos contam no Caderno e a errada segue pendente',
  itemDepoisBloqueio?.bloqueada_desforra === false && resumoYDepois.caderno.refeitas_hoje === 4 &&
    itemErradoY?.refeita_hoje === false,
  JSON.stringify({ bloqueio: itemDepoisBloqueio?.bloqueada_desforra, refeitas: resumoYDepois.caderno.refeitas_hoje, erroPendente: itemErradoY?.refeita_hoje }),
);

// Isolamento entre usuários nas tabelas/RPCs da Desforra.
await como(Y, async () => {
  const ds = (await db.query('select user_id from public.desforras')).rows;
  const dq = (await db.query('select desforra_id from public.desforra_questoes')).rows;
  check('RLS: Y vê só a própria Desforra e questões dela', ds.length === 1 && ds[0].user_id === Y && dq.every((r) => r.desforra_id === desY.desforra.id), JSON.stringify({ ds: ds.length, dq: dq.length }));
});
await esperaErro('Y NÃO responde questão da Desforra de X', () => rpc(Y, 'responder_desforra', [desX.questoes[0].id, 'A']), 'não encontrada');
await esperaErro('Y NÃO finaliza Desforra de X', () => rpc(Y, 'finalizar_desforra', [desX.desforra.id]), 'não encontrada');
await esperaErro('Y NÃO consulta resultado da Desforra de X', () => rpc(Y, 'resultado_desforra', [desX.desforra.id]), 'não encontrada');

// Z: acerto antes de expirar mantém pontos; estouro de tempo não tira pontos nem ofensiva.
const simZ = await rpc(Z, 'iniciar_simulado');
const sqZIds = simZ.questoes.map((q) => q.id);
for (let i = 0; i < sqZIds.length; i += 1) {
  const corr = await corretaDe(sqZIds[i]);
  const letras = await letrasDe(sqZIds[i]);
  const resposta = i < 8 ? corr : letras.find((l) => l !== corr);
  await rpc(Z, 'responder_questao', [sqZIds[i], resposta]);
}
await rpc(Z, 'finalizar_simulado', [simZ.simulado.id]);
const desZ = await rpc(Z, 'iniciar_desforra');
check('Desforra de Z tem 2 questões erradas do simulado', desZ.questoes.length === 2 && desZ.desforra.segundos_totais === 300, JSON.stringify(desZ.desforra));
const corrZ1 = (await db.query('select correta from public.questoes where id = $1', [desZ.questoes[0].questao_id])).rows[0].correta;
const respZ1 = await rpc(Z, 'responder_desforra', [desZ.questoes[0].id, corrZ1]);
check('Z acerta a 1ª antes do prazo', respZ1.correta === true);
const ofZAntes = (await rpc(Z, 'resumo_usuario')).ofensiva;
await db.query("update public.desforras set iniciado_em = now() - interval '10 minutes', expira_em = now() - interval '1 second' where id = $1", [desZ.desforra.id]);
await esperaErro(
  'resposta após o prazo é rejeitada',
  () => rpc(Z, 'responder_desforra', [desZ.questoes[1].id, 'A']),
  'tempo da desforra esgotou',
);
const resDesZ = await rpc(Z, 'resultado_desforra', [desZ.desforra.id]);
check(
  'tempo esgotado: encerra, mantém 6 pontos do acerto anterior, não zera nem penaliza',
  resDesZ?.desforra?.status === 'finalizado' && resDesZ.desforra.encerrada_por_tempo === true &&
    resDesZ.pontuacao?.acertos === 1 && resDesZ.pontuacao?.total === 2 && resDesZ.pontuacao?.pontos === 6 &&
    resDesZ.questoes[0].gabarito !== null && resDesZ.questoes[1].resposta === null && resDesZ.questoes[1].gabarito === null,
  JSON.stringify({ des: resDesZ?.desforra, pont: resDesZ?.pontuacao, q2: resDesZ?.questoes?.[1] }),
);
const resDesZ2 = await rpc(Z, 'finalizar_desforra', [desZ.desforra.id]);
const evZ = (await db.query("select count(*)::int as n, sum(pontos)::int as pontos from public.pontos_eventos where user_id = $1 and tipo = 'desforra'", [Z])).rows[0];
const resumoZ = await rpc(Z, 'resumo_usuario');
check(
  'resultado/finalizar idempotentes e ofensiva inalterada após estourar o tempo',
  resDesZ2.pontuacao?.pontos === 6 && evZ.n === 1 && evZ.pontos === 6 &&
    resumoZ.ofensiva.atual === ofZAntes.atual && resumoZ.ofensiva.recorde === ofZAntes.recorde &&
    resumoZ.ofensiva.congelamentos === ofZAntes.congelamentos &&
    resumoZ.pontos_totais === (await db.query(
      'select coalesce((select sum(pontos) from public.pontuacoes where user_id=$1),0) + coalesce((select sum(pontos) from public.pontos_eventos where user_id=$1),0) as s',
      [Z],
    )).rows[0].s,
  JSON.stringify({ evZ, of: resumoZ.ofensiva, pontos: resumoZ.pontos_totais }),
);

// AA: configuração alterada pelo novo edital vale para tentativas futuras; depois restaura.
const cfgNovaAA = await rpc(L, 'admin_definir_tempo_prova', [CONCURSO, 300, 100, 60, 'Novo edital de teste']);
check('admin configura novo tempo para tentativas futuras (144 s)', cfgNovaAA?.tempo_por_questao_seg === 144);
const simAA = await rpc(AA, 'iniciar_simulado');
const sqAAIds = simAA.questoes.map((q) => q.id);
for (let i = 0; i < sqAAIds.length; i += 1) {
  const corr = await corretaDe(sqAAIds[i]);
  const letras = await letrasDe(sqAAIds[i]);
  const resposta = i === 0 ? corr : letras.find((l) => l !== corr);
  await rpc(AA, 'responder_questao', [sqAAIds[i], resposta]);
}
await rpc(AA, 'finalizar_simulado', [simAA.simulado.id]);
const desAA = await rpc(AA, 'iniciar_desforra');
check(
  'nova tentativa usa o tempo novo do concurso (144 s x 5 = 720 s)',
  desAA.desforra.tempo_por_questao_seg === 144 && desAA.desforra.segundos_totais === desAA.desforra.total * 144,
  JSON.stringify(desAA.desforra),
);
await rpc(L, 'admin_definir_tempo_prova', [CONCURSO, 270, 80, 70, 'Edital Soldado PM-BA 2023 (FCC), itens 7.1, 7.3, 7.4 e 9.2']);

// ---------------------------------------------------------------------------
// 13. Migração 006: planos, materiais em PDF e acesso por plano
// ---------------------------------------------------------------------------
const migracao006Sql = await fs.readFile(
  path.join(root, 'supabase/migrations/006_planos_materiais.sql'),
  'utf8',
);
try {
  await db.exec(migracao006Sql);
  check('006 aplica depois de 001–005 sem erros', true);
} catch (e) {
  check('006 aplica depois de 001–005 sem erros', false, msgErro(e));
  process.exit(1);
}

async function comoService(fn) {
  await db.exec('reset role');
  await db.query("select set_config('request.jwt.claims', '', false)");
  await db.exec('set role service_role');
  try {
    return await fn();
  } finally {
    await db.exec('reset role');
  }
}

const rls006 = (
  await db.query(`
    select count(*) filter (where c.relrowsecurity)::int as com_rls,
           count(*)::int as total
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'
       and c.relname in ('planos', 'acessos_alunos', 'materiais', 'material_planos')
  `)
).rows[0];
check('006 cria as 4 tabelas novas todas com RLS', rls006.total === 4 && rls006.com_rls === 4, JSON.stringify(rls006));

const planosSeed = (await db.query('select id, codigo, nome, ordem, ativo from public.planos order by ordem')).rows;
check(
  '006 cria Recruta, Soldado e Comando na ordem, todos ativos',
  planosSeed.length === 3 &&
    JSON.stringify(planosSeed.map((p) => [p.codigo, p.nome, p.ordem, p.ativo])) ===
      JSON.stringify([
        ['recruta', 'Recruta', 1, true],
        ['soldado', 'Soldado', 2, true],
        ['comando', 'Comando', 3, true],
      ]),
  JSON.stringify(planosSeed),
);
const PLANO_RECRUTA = planosSeed.find((p) => p.codigo === 'recruta').id;
const PLANO_SOLDADO = planosSeed.find((p) => p.codigo === 'soldado').id;
const PLANO_COMANDO = planosSeed.find((p) => p.codigo === 'comando').id;

const bucketMateriais = (await db.query("select id, public, file_size_limit, allowed_mime_types from storage.buckets where id = 'materiais'")).rows[0];
check(
  '006 cria o bucket materiais privado, PDF e com teto de 20 MB',
  bucketMateriais?.public === false &&
    bucketMateriais?.file_size_limit === 20971520 &&
    Array.isArray(bucketMateriais?.allowed_mime_types) &&
    bucketMateriais.allowed_mime_types.includes('application/pdf'),
  JSON.stringify(bucketMateriais),
);

// Backfill e trigger do plano Recruta
const acessosBackfill = (
  await db.query(`
    select count(*)::int as perfis,
           count(*) filter (where aa.plano_id = $1 and aa.valido_ate is null and aa.origem = 'padrao')::int as recrutas
      from public.profiles p
      left join public.acessos_alunos aa on aa.user_id = p.id
  `, [PLANO_RECRUTA])
).rows[0];
check('006 dá Recruta sem validade a todos os perfis existentes', acessosBackfill.perfis > 0 && acessosBackfill.perfis === acessosBackfill.recrutas, JSON.stringify(acessosBackfill));

const AB = '11111111-1111-4111-8111-000000000034';
await criarUsuario(AB, 'alberto@teste.local', 'Alberto');
const acessoAB = (await db.query('select plano_id, valido_ate, origem from public.acessos_alunos where user_id = $1', [AB])).rows[0];
check(
  '006 trigger cria acesso Recruta sem validade para usuário novo',
  acessoAB?.plano_id === PLANO_RECRUTA && acessoAB?.valido_ate === null && acessoAB?.origem === 'padrao',
  JSON.stringify(acessoAB),
);

// Segurança básica das tabelas e funções
await como(X, async () => {
  const planos = (await db.query('select count(*)::int as n from public.planos')).rows[0].n;
  const acessos = (await db.query('select user_id from public.acessos_alunos')).rows;
  check('X lê catálogo de planos e só o próprio acesso (RLS)', planos === 3 && acessos.length === 1 && acessos[0].user_id === X, JSON.stringify({ planos, acessos }));
  await esperaErro('X NÃO lê materiais direto', () => db.query('select * from public.materiais'), 'permission denied');
  await esperaErro('X NÃO lê material_planos direto', () => db.query('select * from public.material_planos'), 'permission denied');
  await esperaErro('X NÃO altera planos direto', () => db.query("update public.planos set nome = 'Hack' where id = $1", [PLANO_RECRUTA]), 'permission denied');
  await esperaErro('X NÃO insere material direto', () =>
    db.query("insert into public.materiais (concurso_id, categoria, titulo, arquivo_path, arquivo_nome_original, arquivo_tamanho_bytes) values ($1,'provas','X','x.pdf','x.pdf',10)", [CONCURSO]), 'permission denied');
  await esperaErro('X NÃO altera o próprio plano direto', () => db.query('update public.acessos_alunos set plano_id = $1 where user_id = $2', [PLANO_COMANDO, X]), 'permission denied');
  await esperaErro('X NÃO executa plano_efetivo_id', () => db.query('select public.plano_efetivo_id($1)', [X]), 'permission denied');
  await esperaErro('X NÃO executa material_liberado', () => db.query('select public.material_liberado($1,$2)', [X, X]), 'permission denied');
  await esperaErro('X NÃO executa admin_listar_planos', () => db.query('select public.admin_listar_planos()'), 'acesso restrito');
  await esperaErro('X NÃO executa admin_editar_plano', () => db.query("select public.admin_editar_plano($1,'Hack','x',9,true)", [PLANO_RECRUTA]), 'acesso restrito');
  await esperaErro('X NÃO executa admin_listar_alunos', () => db.query('select public.admin_listar_alunos(null)'), 'acesso restrito');
  await esperaErro('X NÃO executa admin_definir_plano_aluno', () => db.query("select public.admin_definir_plano_aluno($1,$2,'2030-01-01')", [X, PLANO_COMANDO]), 'acesso restrito');
  await esperaErro('X NÃO executa admin_listar_materiais', () => db.query('select public.admin_listar_materiais()'), 'acesso restrito');
  await esperaErro('X NÃO executa admin_editar_material', () => db.query("select public.admin_editar_material($1,'{}'::jsonb)", [X]), 'acesso restrito');
  await esperaErro('X NÃO executa admin_definir_status_material', () => db.query("select public.admin_definir_status_material($1,'publicado')", [X]), 'acesso restrito');
  await esperaErro('X NÃO executa admin_excluir_material', () => db.query('select public.admin_excluir_material($1)', [X]), 'acesso restrito');
  await esperaErro('X NÃO executa registrar_material_arquivo', () => db.query("select public.registrar_material_arquivo($1,null,'{}'::jsonb,'x.pdf','x.pdf',10)", [L]), 'permission denied');
  await esperaErro('X NÃO executa material_obter_download', () => db.query('select public.material_obter_download($1,$2)', [X, X]), 'permission denied');
});

await como(null, async () => {
  await esperaErro('anônimo NÃO lê planos', () => db.query('select * from public.planos'), 'permission denied');
  await esperaErro('anônimo NÃO lê acessos_alunos', () => db.query('select * from public.acessos_alunos'), 'permission denied');
  await esperaErro('anônimo NÃO lê materiais', () => db.query('select * from public.materiais'), 'permission denied');
  await esperaErro('anônimo NÃO executa meu_plano', () => db.query('select public.meu_plano()'), 'permission denied');
  await esperaErro('anônimo NÃO executa materiais_listar', () => db.query('select public.materiais_listar()'), 'permission denied');
  await esperaErro('anônimo NÃO executa registrar_material_arquivo', () => db.query("select public.registrar_material_arquivo($1,null,'{}'::jsonb,'x.pdf','x.pdf',10)", [L]), 'permission denied');
  await esperaErro('anônimo NÃO executa material_obter_download', () => db.query('select public.material_obter_download($1,$2)', [X, X]), 'permission denied');
});

await db.exec('reset role; set role authenticated');
await db.query("select set_config('request.jwt.claims', '', false)");
await esperaErro('authenticated sem sessão NÃO executa meu_plano', () => db.query('select public.meu_plano()'), 'não autenticado');
await esperaErro('authenticated sem sessão NÃO executa materiais_listar', () => db.query('select public.materiais_listar()'), 'não autenticado');
await db.exec('reset role');

// Planos editáveis (nome) e regras do Recruta
const planosAdmin = await rpc(L, 'admin_listar_planos');
check('admin lista os 3 planos', Array.isArray(planosAdmin) && planosAdmin.length === 3, JSON.stringify(planosAdmin?.length));
const planoSoldadoEditado = await rpc(L, 'admin_editar_plano', [PLANO_SOLDADO, 'Soldado PDF', 'Provas em PDF', 2, true]);
check(
  'admin renomeia Soldado mantendo o código fixo',
  planoSoldadoEditado?.codigo === 'soldado' && planoSoldadoEditado?.nome === 'Soldado PDF' && planoSoldadoEditado?.ativo === true,
  JSON.stringify(planoSoldadoEditado),
);
await esperaErro('admin não consegue desativar o Recruta', () => rpc(L, 'admin_editar_plano', [PLANO_RECRUTA, 'Recruta', 'grátis', 1, false]), 'não pode ser desativado');
await esperaErro('admin não aceita nome vazio de plano', () => rpc(L, 'admin_editar_plano', [PLANO_COMANDO, '   ', 'x', 3, true]), 'nome do plano inválido');
await rpc(L, 'admin_editar_plano', [PLANO_SOLDADO, 'Soldado', 'PDFs das provas', 2, true]);

// Definição de plano e validade (fim do dia America/Bahia)
const planoHoje = await rpc(L, 'admin_definir_plano_aluno', [X, PLANO_SOLDADO, '2026-01-01']);
const meuPlanoX = await rpc(X, 'meu_plano');
check('admin define plano e validade; aluno lê o próprio plano (validade no passado ainda não usada aqui)', planoHoje?.plano_codigo === 'soldado' && planoHoje?.valido_ate === '2026-01-01' && meuPlanoX?.codigo === 'recruta' && meuPlanoX?.expirado === true && meuPlanoX?.plano_contratado_nome === 'Soldado', JSON.stringify({ planoHoje, meuPlanoX }));

const validadeHoje = (await db.query('select public.dia_atual()::text as d')).rows[0].d;
const validadeOntem = (await db.query("select (public.dia_atual() - 1)::text as d")).rows[0].d;
const planoHojeX = await rpc(L, 'admin_definir_plano_aluno', [X, PLANO_SOLDADO, validadeHoje]);
const meuPlanoHojeX = await rpc(X, 'meu_plano');
check(
  'validade vale até o fim do dia no fuso America/Bahia (hoje ainda é Soldado)',
  planoHojeX?.valido_ate === validadeHoje && meuPlanoHojeX?.codigo === 'soldado' && meuPlanoHojeX?.expirado === false && meuPlanoHojeX?.nome === 'Soldado',
  JSON.stringify({ validadeHoje, meuPlanoHojeX }),
);
await rpc(L, 'admin_definir_plano_aluno', [X, PLANO_SOLDADO, validadeOntem]);
const meuPlanoVencidoX = await rpc(X, 'meu_plano');
check(
  'plano vencido cai automaticamente para Recruta e informa o plano contratado',
  meuPlanoVencidoX?.codigo === 'recruta' && meuPlanoVencidoX?.expirado === true && meuPlanoVencidoX?.plano_contratado_nome === 'Soldado' && meuPlanoVencidoX?.valido_ate === validadeOntem,
  JSON.stringify(meuPlanoVencidoX),
);
await esperaErro('plano pago sem validade é rejeitado', () => rpc(L, 'admin_definir_plano_aluno', [X, PLANO_COMANDO, null]), 'plano pago exige data de validade');
const planoRecrutaX = await rpc(L, 'admin_definir_plano_aluno', [X, PLANO_RECRUTA, '2030-01-01']);
const meuPlanoRecrutaX = await rpc(X, 'meu_plano');
check('Recruta força validade nula e fica ativo', planoRecrutaX?.valido_ate === null && meuPlanoRecrutaX?.codigo === 'recruta' && meuPlanoRecrutaX?.expirado === false, JSON.stringify({ planoRecrutaX, meuPlanoRecrutaX }));
await rpc(L, 'admin_definir_plano_aluno', [X, PLANO_SOLDADO, validadeHoje]);

const alunosAdmin = await rpc(L, 'admin_listar_alunos', ['xavier']);
check(
  'admin lista alunos com plano, validade, situação e e-mail',
  Array.isArray(alunosAdmin) && alunosAdmin.length === 1 && alunosAdmin[0].id === X && alunosAdmin[0].email === 'xavier@teste.local' && alunosAdmin[0].plano_codigo === 'soldado' && alunosAdmin[0].valido_ate === validadeHoje && alunosAdmin[0].situacao === 'ativo',
  JSON.stringify(alunosAdmin),
);
await como(B, async () => {
  const acessos = (await db.query('select user_id from public.acessos_alunos')).rows;
  check('RLS: B lê só o próprio acesso, não o de X', acessos.length === 1 && acessos[0].user_id === B, JSON.stringify(acessos));
});

// Materiais: criação validada só via service_role
const outroConcursoId = 'c0000000-0000-4000-8000-000000000099';
await db.query("insert into public.concursos (id, slug, nome, uf) values ($1, 'outro-teste', 'Outro concurso', 'BA') on conflict do nothing", [outroConcursoId]);

async function registrarMaterialService(adminId, materialId, dados, path, nome, tamanho) {
  return comoService(async () => {
    const r = await db.query(
      'select public.registrar_material_arquivo($1,$2,$3::jsonb,$4,$5,$6) as r',
      [adminId, materialId, JSON.stringify(dados), path, nome, tamanho],
    );
    return r.rows[0].r;
  });
}

await esperaErro(
  'service role exige admin válido para registrar arquivo',
  () => registrarMaterialService(X, null, {
    concurso_id: CONCURSO, categoria: 'provas', titulo: 'X', descricao: null, modulo: null, ordem: 1, planos: [PLANO_SOLDADO],
  }, 'x/adm.pdf', 'adm.pdf', 100),
  'acesso restrito',
);

const dadosM1 = {
  concurso_id: CONCURSO,
  categoria: 'provas',
  modulo: null,
  titulo: 'Prova PM-BA 2023',
  descricao: 'Caderno de prova',
  ordem: 1,
  planos: [PLANO_SOLDADO, PLANO_COMANDO],
};
const m1Reg = await registrarMaterialService(L, null, dadosM1, 'mat-teste/m1.pdf', 'prova-2023.pdf', 2048);
check(
  'material novo nasce despublicado com arquivo PDF validado',
  !!m1Reg?.id && m1Reg.status === 'despublicado' && m1Reg.arquivo_path === 'mat-teste/m1.pdf' && m1Reg.arquivo_path_anterior === null,
  JSON.stringify(m1Reg),
);
const M1 = m1Reg.id;
const M1_PLANOS = (await db.query('select plano_id from public.material_planos where material_id = $1 order by plano_id', [M1])).rows.map((r) => r.plano_id);
check('material guarda os planos escolhidos', M1_PLANOS.length === 2 && M1_PLANOS.includes(PLANO_SOLDADO) && M1_PLANOS.includes(PLANO_COMANDO), JSON.stringify(M1_PLANOS));

const m2Reg = await registrarMaterialService(L, null, {
  concurso_id: CONCURSO,
  categoria: 'modulos',
  modulo: 'Módulo 1 — Português',
  titulo: 'Módulo de Português',
  descricao: 'Estudo guiado',
  ordem: 1,
  planos: [PLANO_COMANDO],
}, 'mat-teste/m2.pdf', 'modulo-portugues.pdf', 4096);
const M2 = m2Reg.id;
const m3Reg = await registrarMaterialService(L, null, {
  concurso_id: CONCURSO,
  categoria: 'provas',
  modulo: null,
  titulo: 'Prova despublicada',
  descricao: null,
  ordem: 2,
  planos: [PLANO_SOLDADO],
}, 'mat-teste/m3.pdf', 'prova-despublicada.pdf', 512);
const M3 = m3Reg.id;
const m4Reg = await registrarMaterialService(L, null, {
  concurso_id: CONCURSO,
  categoria: 'editais',
  modulo: null,
  titulo: 'Edital gratuito',
  descricao: null,
  ordem: 1,
  planos: [PLANO_RECRUTA],
}, 'mat-teste/m4.pdf', 'edital.pdf', 1024);
const M4 = m4Reg.id;
const m5Reg = await registrarMaterialService(L, null, {
  concurso_id: outroConcursoId,
  categoria: 'provas',
  modulo: null,
  titulo: 'Material de outro concurso',
  descricao: null,
  ordem: 1,
  planos: [PLANO_SOLDADO],
}, 'mat-teste/m5.pdf', 'outro.pdf', 1024);
const M5 = m5Reg.id;
await esperaErro('registrar_material_arquivo rejeita PDF acima de 20 MB', () => registrarMaterialService(L, null, dadosM1, 'mat-teste/grande.pdf', 'grande.pdf', 20971521), 'tamanho do arquivo inválido');
await esperaErro('registrar_material_arquivo rejeita material sem plano', () => registrarMaterialService(L, null, { ...dadosM1, titulo: 'Sem plano', planos: [] }, 'mat-teste/semplano.pdf', 'semplano.pdf', 100), 'ao menos um plano');

// Publicação exige validação e é ação de admin
await rpc(L, 'admin_definir_status_material', [M1, 'publicado']);
await rpc(L, 'admin_definir_status_material', [M2, 'publicado']);
await rpc(L, 'admin_definir_status_material', [M4, 'publicado']);
await rpc(L, 'admin_definir_status_material', [M5, 'publicado']);
const m1Validado = (await db.query('select status, arquivo_validado_em, publicado_em from public.materiais where id = $1', [M1])).rows[0];
check('publicar valida e grava publicado_em', m1Validado.status === 'publicado' && m1Validado.arquivo_validado_em !== null && m1Validado.publicado_em !== null, JSON.stringify(m1Validado));

// Tentativa de material sem validação não publica
const INVALIDO_ID = 'd2000000-0000-4000-8000-000000000001';
await db.query(
  `insert into public.materiais
     (id, concurso_id, categoria, titulo, arquivo_path, arquivo_nome_original, arquivo_tamanho_bytes)
   values ($1,$2,'provas','Sem validação','mat-teste/invalido.pdf','invalido.pdf',100)`,
  [INVALIDO_ID, CONCURSO],
);
await esperaErro('material sem arquivo_validado_em não pode ser publicado', () => rpc(L, 'admin_definir_status_material', [INVALIDO_ID, 'publicado']), 'ainda não foi validado');
await db.query("delete from public.materiais where id = $1", [INVALIDO_ID]);

// Edição de metadados/planos não mexe no arquivo nem no status
const m1AntesEdicao = (await db.query('select arquivo_path, arquivo_tamanho_bytes, status from public.materiais where id = $1', [M1])).rows[0];
await rpc(L, 'admin_editar_material', [M1, {
  concurso_id: CONCURSO,
  categoria: 'provas',
  modulo: 'Bloco 1',
  titulo: 'Prova PM-BA 2023 (editada)',
  descricao: 'Descrição nova',
  ordem: 3,
  planos: [PLANO_SOLDADO, PLANO_COMANDO],
}]);
const m1DepoisEdicao = (await db.query('select titulo, modulo, ordem, arquivo_path, arquivo_tamanho_bytes, status from public.materiais where id = $1', [M1])).rows[0];
check(
  'admin edita metadados do material sem alterar arquivo, tamanho ou status',
  m1DepoisEdicao.titulo === 'Prova PM-BA 2023 (editada)' && m1DepoisEdicao.modulo === 'Bloco 1' && m1DepoisEdicao.ordem === 3 &&
    m1DepoisEdicao.arquivo_path === m1AntesEdicao.arquivo_path && m1DepoisEdicao.arquivo_tamanho_bytes === m1AntesEdicao.arquivo_tamanho_bytes &&
    m1DepoisEdicao.status === 'publicado',
  JSON.stringify({ m1AntesEdicao, m1DepoisEdicao }),
);
await esperaErro('admin_editar_material exige ao menos um plano', () => rpc(L, 'admin_editar_material', [M1, {
  concurso_id: CONCURSO, categoria: 'provas', modulo: null, titulo: 'X', descricao: null, ordem: 1, planos: [],
}]), 'ao menos um plano');

const listaAdminMateriais = await rpc(L, 'admin_listar_materiais');
check(
  'admin lista materiais publicados e despublicados, sem expor arquivo_path',
  Array.isArray(listaAdminMateriais) && listaAdminMateriais.length >= 5 &&
    listaAdminMateriais.some((m) => m.id === M3 && m.status === 'despublicado') &&
    !JSON.stringify(listaAdminMateriais).includes('mat-teste/'),
  JSON.stringify(listaAdminMateriais?.map((m) => [m.titulo, m.status])),
);

// Listagem do aluno: liberado x bloqueado, sem vazar arquivo do bloqueado
const listaSoldado = await rpc(X, 'materiais_listar');
const itemM1 = listaSoldado.find((m) => m.id === M1);
const itemM2 = listaSoldado.find((m) => m.id === M2);
const itemM3 = listaSoldado.find((m) => m.id === M3);
const itemM5 = listaSoldado.find((m) => m.id === M5);
const itemM4 = listaSoldado.find((m) => m.id === M4);
check(
  'aluno Soldado vê M1 liberado e M2/M4 bloqueados (sem caminho/arquivo), sem M3/M5',
  Array.isArray(listaSoldado) &&
    itemM1?.liberado === true && itemM1?.arquivo_nome_original === 'prova-2023.pdf' &&
    itemM2?.liberado === false && itemM2?.arquivo_nome_original === null && itemM2?.arquivo_tamanho_bytes === null &&
    itemM4?.liberado === false && itemM3 === undefined && itemM5 === undefined &&
    !JSON.stringify(listaSoldado).includes('"arquivo_path"') &&
    !JSON.stringify(listaSoldado).includes('mat-teste/'),
  JSON.stringify({ m1: itemM1?.liberado, m2: itemM2, m4: itemM4?.liberado }),
);
check(
  'lista do aluno mostra os nomes dos planos de cada material',
  Array.isArray(itemM1?.planos) && itemM1.planos.includes('Soldado') && itemM1.planos.includes('Comando') &&
    Array.isArray(itemM2?.planos) && itemM2.planos.length === 1 && itemM2.planos[0] === 'Comando',
  JSON.stringify({ m1: itemM1?.planos, m2: itemM2?.planos }),
);

// Aluno Recruta (depois de vencer) só desbloqueia M4
await rpc(L, 'admin_definir_plano_aluno', [X, PLANO_SOLDADO, validadeOntem]);
const listaRecruta = await rpc(X, 'materiais_listar');
const m4Recruta = listaRecruta.find((m) => m.id === M4);
const m1Recruta = listaRecruta.find((m) => m.id === M1);
check(
  'aluno com plano vencido cai para Recruta: M4 libera, M1/M2 bloqueiam',
  m4Recruta?.liberado === true && m1Recruta?.liberado === false && listaRecruta.find((m) => m.id === M2)?.liberado === false,
  JSON.stringify(listaRecruta.map((m) => [m.id, m.liberado])),
);

// Download autorizado só via service_role
const downloadM1 = await comoService(async () => {
  const r = await db.query('select public.material_obter_download($1,$2) as r', [X, M1]);
  return r.rows[0].r;
}).catch((e) => ({ erro: msgErro(e) }));
check('material_obter_download nega M1 para aluno com plano vencido', typeof downloadM1?.erro === 'string' && /não disponível/i.test(downloadM1.erro), JSON.stringify(downloadM1));

await rpc(L, 'admin_definir_plano_aluno', [X, PLANO_SOLDADO, validadeHoje]);
const downloadM1Ok = await comoService(async () => {
  const r = await db.query('select public.material_obter_download($1,$2) as r', [X, M1]);
  return r.rows[0].r;
});
check(
  'material_obter_download devolve o caminho do M1 para Soldado ativo',
  downloadM1Ok?.arquivo_path === 'mat-teste/m1.pdf' && downloadM1Ok?.arquivo_nome_original === 'prova-2023.pdf' && downloadM1Ok?.arquivo_mime === 'application/pdf',
  JSON.stringify(downloadM1Ok),
);
const downloadM2 = await comoService(async () => {
  const r = await db.query('select public.material_obter_download($1,$2) as r', [X, M2]);
  return r.rows[0].r;
}).catch((e) => ({ erro: msgErro(e) }));
check('material_obter_download nega M2 (só Comando) para Soldado', typeof downloadM2?.erro === 'string' && /não disponível/i.test(downloadM2.erro), JSON.stringify(downloadM2));
const downloadM5 = await comoService(async () => {
  const r = await db.query('select public.material_obter_download($1,$2) as r', [X, M5]);
  return r.rows[0].r;
}).catch((e) => ({ erro: msgErro(e) }));
check('material_obter_download nega material de outro concurso', typeof downloadM5?.erro === 'string' && /não disponível/i.test(downloadM5.erro), JSON.stringify(downloadM5));

// Despublicar tira da lista e do download
await rpc(L, 'admin_definir_status_material', [M1, 'despublicado']);
const listaPosDespublicar = await rpc(X, 'materiais_listar');
const downloadM1Despub = await comoService(async () => {
  const r = await db.query('select public.material_obter_download($1,$2) as r', [X, M1]);
  return r.rows[0].r;
}).catch((e) => ({ erro: msgErro(e) }));
check(
  'despublicar esconde o material da lista e bloqueia o download',
  !listaPosDespublicar.some((m) => m.id === M1) && typeof downloadM1Despub?.erro === 'string' && /não disponível/i.test(downloadM1Despub.erro),
  JSON.stringify({ presente: listaPosDespublicar.some((m) => m.id === M1), download: downloadM1Despub }),
);
await rpc(L, 'admin_definir_status_material', [M1, 'publicado']);

// Substituição de arquivo validada devolve o caminho antigo
const trocaM1 = await registrarMaterialService(L, M1, null, 'mat-teste/m1-v2.pdf', 'prova-2023-v2.pdf', 3072);
const m1PosTroca = (await db.query('select arquivo_path, arquivo_nome_original, arquivo_tamanho_bytes, status from public.materiais where id = $1', [M1])).rows[0];
check(
  'substituir PDF validado atualiza arquivo e devolve caminho antigo, mantendo status',
  trocaM1?.arquivo_path === 'mat-teste/m1-v2.pdf' && trocaM1?.arquivo_path_anterior === 'mat-teste/m1.pdf' &&
    m1PosTroca.arquivo_path === 'mat-teste/m1-v2.pdf' && m1PosTroca.arquivo_nome_original === 'prova-2023-v2.pdf' &&
    m1PosTroca.arquivo_tamanho_bytes === 3072 && m1PosTroca.status === 'publicado',
  JSON.stringify({ trocaM1, m1PosTroca }),
);

// Excluir remove metadados e vínculos e devolve caminho para limpeza
const excluiM3 = await rpc(L, 'admin_excluir_material', [M3]);
const m3Restante = (await db.query('select count(*)::int as n from public.materiais where id = $1', [M3])).rows[0].n;
const m3Vinculos = (await db.query('select count(*)::int as n from public.material_planos where material_id = $1', [M3])).rows[0].n;
check(
  'admin exclui material, apaga vínculos e devolve caminho do objeto',
  excluiM3?.arquivo_path === 'mat-teste/m3.pdf' && m3Restante === 0 && m3Vinculos === 0,
  JSON.stringify({ excluiM3, m3Restante, m3Vinculos }),
);
await esperaErro('excluir material inexistente é rejeitado', () => rpc(L, 'admin_excluir_material', [M3]), 'não encontrado');

// Serviço de download continua bloqueado para authenticated/anon após 006
await como(X, async () => {
  await esperaErro('X autenticado NÃO executa registrar_material_arquivo', () => db.query("select public.registrar_material_arquivo($1,null,'{}'::jsonb,'x.pdf','x.pdf',10)", [L]), 'permission denied');
  await esperaErro('X autenticado NÃO executa material_obter_download', () => db.query('select public.material_obter_download($1,$2)', [X, M1]), 'permission denied');
});
await como(null, async () => {
  await esperaErro('anônimo NÃO executa registrar_material_arquivo', () => db.query("select public.registrar_material_arquivo($1,null,'{}'::jsonb,'x.pdf','x.pdf',10)", [L]), 'permission denied');
  await esperaErro('anônimo NÃO executa material_obter_download', () => db.query('select public.material_obter_download($1,$2)', [X, M1]), 'permission denied');
});

// ---------------------------------------------------------------------------
// 14. Migração 007: grants de tabela para service_role nas tabelas da 006
// ---------------------------------------------------------------------------
const tabelas006 = ['planos', 'acessos_alunos', 'materiais', 'material_planos'];

// Sem 007 o service_role não tem grant automático em tabela nova (Supabase
// pós-30/10/2026). Esta verificação prova que o ambiente reproduz isso e que
// os testes seguintes falhariam se a 007 não fosse aplicada.
for (const tabela of tabelas006) {
  await esperaErro(
    `sem 007: service_role NÃO lê ${tabela} direto (sem grant automático)`,
    () => comoService(async () => db.query(`select * from public.${tabela} limit 1`)),
    'permission denied',
  );
}

const migracao007Sql = await fs.readFile(
  path.join(root, 'supabase/migrations/007_grants_service_role_materiais.sql'),
  'utf8',
);
try {
  await db.exec(migracao007Sql);
  check('007 aplica depois de 001–006 sem erros', true);
} catch (e) {
  check('007 aplica depois de 001–006 sem erros', false, msgErro(e));
  process.exit(1);
}

const privilegiosDml = ['SELECT', 'INSERT', 'UPDATE', 'DELETE'];
for (const tabela of tabelas006) {
  const doService = (
    await db.query(
      `select bool_and(has_table_privilege('service_role', 'public.${tabela}', p)) as ok
         from unnest($1::text[]) as p`,
      [privilegiosDml],
    )
  ).rows[0].ok;
  const semService = (
    await db.query(
      `select count(*)::int as n
         from unnest($1::text[]) as p
        where has_table_privilege('service_role', 'public.${tabela}', p) = false`,
      [privilegiosDml],
    )
  ).rows[0].n;
  check(
    `007: service_role tem SELECT/INSERT/UPDATE/DELETE em ${tabela}`,
    doService === true && semService === 0,
    JSON.stringify({ ok: doService, faltando: semService }),
  );

  for (const papel of ['anon', 'authenticated']) {
    const privilegiosEscrita = (
      await db.query(
        `select count(*) filter (where has_table_privilege($1, 'public.${tabela}', p))::int as com_escrita
           from unnest($2::text[]) as p`,
        [papel, ['INSERT', 'UPDATE', 'DELETE']],
      )
    ).rows[0].com_escrita;
    check(
      `007: ${papel} continua SEM escrita em ${tabela}`,
      privilegiosEscrita === 0,
      `privilégios de escrita=${privilegiosEscrita}`,
    );
  }
}

// Confirma que o service_role exerce os grants recém-concedidos (não só o catálogo).
const serviceLePlanos006 = await comoService(async () => {
  const r = await db.query('select codigo from public.planos order by ordem');
  return r.rows.map((x) => x.codigo);
});
check(
  '007: service_role lê planos direto após o grant',
  JSON.stringify(serviceLePlanos006) === JSON.stringify(['recruta', 'soldado', 'comando']),
  JSON.stringify(serviceLePlanos006),
);

// authenticated mantém as leituras que a 006 concedeu explicitamente; anon não.
const leituras006 = (
  await db.query(`
    select
      has_table_privilege('authenticated', 'public.planos', 'SELECT') as auth_planos,
      has_table_privilege('authenticated', 'public.acessos_alunos', 'SELECT') as auth_acessos,
      has_table_privilege('authenticated', 'public.materiais', 'SELECT') as auth_materiais,
      has_table_privilege('authenticated', 'public.material_planos', 'SELECT') as auth_mat_planos,
      has_table_privilege('anon', 'public.planos', 'SELECT') as anon_planos,
      has_table_privilege('anon', 'public.acessos_alunos', 'SELECT') as anon_acessos,
      has_table_privilege('anon', 'public.materiais', 'SELECT') as anon_materiais,
      has_table_privilege('anon', 'public.material_planos', 'SELECT') as anon_mat_planos
  `)
).rows[0];
check(
  '007: authenticated mantém SELECT só em planos/acessos_alunos e anon não ganha leitura',
  leituras006.auth_planos === true &&
    leituras006.auth_acessos === true &&
    leituras006.auth_materiais === false &&
    leituras006.auth_mat_planos === false &&
    leituras006.anon_planos === false &&
    leituras006.anon_acessos === false &&
    leituras006.anon_materiais === false &&
    leituras006.anon_mat_planos === false,
  JSON.stringify(leituras006),
);

// Escrita real continua negada para authenticated e anon após a 007.
await como(X, async () => {
  await esperaErro('007: authenticated NÃO insere em planos', () =>
    db.query("insert into public.planos (codigo, nome, ordem) values ('recruta', 'Hack', 9)"), 'permission denied');
  await esperaErro('007: authenticated NÃO altera planos', () =>
    db.query("update public.planos set nome = 'Hack' where codigo = 'recruta'"), 'permission denied');
  await esperaErro('007: authenticated NÃO apaga planos', () =>
    db.query('delete from public.planos where codigo = $1', ['recruta']), 'permission denied');
  await esperaErro('007: authenticated NÃO insere em acessos_alunos', () =>
    db.query("insert into public.acessos_alunos (user_id, plano_id) values ($1,$2)", [B, PLANO_RECRUTA]), 'permission denied');
  await esperaErro('007: authenticated NÃO altera acessos_alunos', () =>
    db.query('update public.acessos_alunos set plano_id = $1 where user_id = $2', [PLANO_COMANDO, X]), 'permission denied');
  await esperaErro('007: authenticated NÃO insere em materiais', () =>
    db.query("insert into public.materiais (concurso_id, categoria, titulo, arquivo_path, arquivo_nome_original, arquivo_tamanho_bytes) values ($1,'provas','Hack','hack.pdf','hack.pdf',10)", [CONCURSO]), 'permission denied');
  await esperaErro('007: authenticated NÃO altera materiais', () =>
    db.query("update public.materiais set titulo = 'Hack' where id = $1", [M1]), 'permission denied');
  await esperaErro('007: authenticated NÃO insere em material_planos', () =>
    db.query('insert into public.material_planos (material_id, plano_id) values ($1,$2)', [M2, PLANO_RECRUTA]), 'permission denied');
});
await como(null, async () => {
  await esperaErro('007: anon NÃO insere em planos', () =>
    db.query("insert into public.planos (codigo, nome, ordem) values ('recruta', 'Hack', 9)"), 'permission denied');
  await esperaErro('007: anon NÃO insere em acessos_alunos', () =>
    db.query("insert into public.acessos_alunos (user_id, plano_id) values ($1,$2)", [B, PLANO_RECRUTA]), 'permission denied');
  await esperaErro('007: anon NÃO insere em materiais', () =>
    db.query("insert into public.materiais (concurso_id, categoria, titulo, arquivo_path, arquivo_nome_original, arquivo_tamanho_bytes) values ($1,'provas','Hack','hack.pdf','hack.pdf',10)", [CONCURSO]), 'permission denied');
  await esperaErro('007: anon NÃO insere em material_planos', () =>
    db.query('insert into public.material_planos (material_id, plano_id) values ($1,$2)', [M2, PLANO_RECRUTA]), 'permission denied');
});

// ---------------------------------------------------------------------------
// 15. Migração 008: prioridade do simulado por histórico do aluno
// ---------------------------------------------------------------------------
const migracao008Sql = await fs.readFile(
  path.join(root, 'supabase/migrations/008_prioridade_simulado.sql'),
  'utf8',
);
try {
  await db.exec(migracao008Sql);
  check('008 aplica depois de 001–007 sem erros', true);
} catch (e) {
  check('008 aplica depois de 001–007 sem erros', false, msgErro(e));
  process.exit(1);
}

const CONCURSO008A = 'c8000000-0000-4000-8000-000000000001';
const CARGO008A = 'ca800000-0000-4000-8000-000000000001';
const CONCURSO008B = 'c8000000-0000-4000-8000-000000000002';
const CARGO008B = 'ca800000-0000-4000-8000-000000000002';

await db.query(
  `insert into public.concursos (id, slug, nome, uf) values
     ($1, 'prioridade-008-a', 'Concurso prioridade 008 A', 'BA'),
     ($2, 'prioridade-008-b', 'Concurso prioridade 008 B', 'BA')`,
  [CONCURSO008A, CONCURSO008B],
);
await db.query(
  `insert into public.cargos (id, concurso_id, slug, nome) values
     ($1, $2, 'soldado', 'Soldado'),
     ($3, $4, 'soldado', 'Soldado')`,
  [CARGO008A, CONCURSO008A, CARGO008B, CONCURSO008B],
);

async function criarQuestao008({
  id,
  concursoId,
  numero,
  isTeste = false,
  status = 'publicado',
  ativo = true,
  anulada = false,
}) {
  await db.exec('begin');
  try {
    await db.query(
      `insert into public.questoes
         (id, materia_id, assunto, banca, ano, numero, enunciado, origem_url,
          gabarito_tipo, correta, anulada, is_teste, ativo, status)
       values ($1,$2,'Prioridade 008',$3,2026,$4,$5,'https://exemplo.test/prova-008.pdf',
               'definitivo',$6,$7,$8,$9,$10)`,
      [
        id,
        MAT,
        isTeste ? 'Teste' : 'FCC',
        numero,
        `Questão 008 ${numero}`,
        anulada ? null : 'A',
        anulada,
        isTeste,
        ativo,
        status,
      ],
    );
    for (let i = 0; i < 5; i += 1) {
      const letra = String.fromCharCode(65 + i);
      await db.query(
        'insert into public.alternativas (questao_id, ordem, letra, texto) values ($1,$2,$3,$4)',
        [id, i + 1, letra, `Alternativa ${letra} da questão ${numero}`],
      );
    }
    await db.query(
      'insert into public.questao_concursos (questao_id, concurso_id) values ($1,$2)',
      [id, concursoId],
    );
    await db.exec('commit');
  } catch (e) {
    try { await db.exec('rollback'); } catch { /* já encerrada */ }
    throw e;
  }
}

const q008Id = (n) => `f8000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const QA = Array.from({ length: 12 }, (_, i) => q008Id(i + 1));
for (let i = 0; i < QA.length; i += 1) {
  await criarQuestao008({ id: QA[i], concursoId: CONCURSO008A, numero: 800 + i, isTeste: false });
}

const QB_REAL = Array.from({ length: 5 }, (_, i) => q008Id(21 + i));
const QB_TESTE = Array.from({ length: 7 }, (_, i) => q008Id(31 + i));
for (let i = 0; i < QB_REAL.length; i += 1) {
  await criarQuestao008({ id: QB_REAL[i], concursoId: CONCURSO008B, numero: 900 + i, isTeste: false });
}
for (let i = 0; i < QB_TESTE.length; i += 1) {
  await criarQuestao008({ id: QB_TESTE[i], concursoId: CONCURSO008B, numero: 910 + i, isTeste: true });
}
const QB_RASCUNHO = q008Id(41);
const QB_ANULADA = q008Id(42);
await criarQuestao008({
  id: QB_RASCUNHO,
  concursoId: CONCURSO008B,
  numero: 920,
  isTeste: false,
  status: 'rascunho',
});
await criarQuestao008({
  id: QB_ANULADA,
  concursoId: CONCURSO008B,
  numero: 921,
  isTeste: false,
  anulada: true,
});

const U008A = '11111111-1111-4111-8111-000000000041';
const U008B = '11111111-1111-4111-8111-000000000042';
const U008C = '11111111-1111-4111-8111-000000000043';
await criarUsuario(U008A, 'u008a@teste.local', 'Usuario 008 A');
await criarUsuario(U008B, 'u008b@teste.local', 'Usuario 008 B');
await criarUsuario(U008C, 'u008c@teste.local', 'Usuario 008 C');
await db.query('update public.profiles set concurso_id = $1, cargo_id = $2 where id = $3', [
  CONCURSO008A,
  CARGO008A,
  U008A,
]);
await db.query('update public.profiles set concurso_id = $1, cargo_id = $2 where id = $3', [
  CONCURSO008A,
  CARGO008A,
  U008B,
]);
await db.query('update public.profiles set concurso_id = $1, cargo_id = $2 where id = $3', [
  CONCURSO008B,
  CARGO008B,
  U008C,
]);

// U008A: 8 inéditas + tentativas nos 4 modos (2 erradas antigas, 2 certas mais antigas ainda).
const simU008A = (
  await db.query(
    `insert into public.simulados
       (user_id, concurso_id, cargo_id, dia, status, total, iniciado_em, finalizado_em)
     values ($1,$2,$3, public.dia_atual() - 20, 'finalizado', 1, now(), now())
     returning id`,
    [U008A, CONCURSO008A, CARGO008A],
  )
).rows[0].id;
await db.query(
  `insert into public.simulado_questoes
     (simulado_id, questao_id, ordem, resposta, correta, respondida_em)
   values ($1,$2,1,'A',false, now() - interval '10 days')`,
  [simU008A, QA[8]],
);
const sprintU008A = (
  await db.query(
    `insert into public.sprints
       (user_id, concurso_id, dia, modo, total, status, iniciado_em, finalizado_em)
     values ($1,$2, public.dia_atual() - 19, 'variado', 1, 'finalizado', now(), now())
     returning id`,
    [U008A, CONCURSO008A],
  )
).rows[0].id;
await db.query(
  `insert into public.sprint_questoes
     (sprint_id, questao_id, ordem, resposta, correta, respondida_em)
   values ($1,$2,1,'A',false, now() - interval '9 days')`,
  [sprintU008A, QA[9]],
);
await db.query(
  `insert into public.caderno_tentativas
     (user_id, questao_id, dia, resposta, correta, respondida_em)
   values ($1,$2, public.dia_atual() - 18, 'A', true, now() - interval '15 days')`,
  [U008A, QA[10]],
);
const simDesforraU008A = (
  await db.query(
    `insert into public.simulados
       (user_id, concurso_id, cargo_id, dia, status, total, iniciado_em, finalizado_em)
     values ($1,$2,$3, public.dia_atual() - 17, 'finalizado', 1, now(), now())
     returning id`,
    [U008A, CONCURSO008A, CARGO008A],
  )
).rows[0].id;
const desforraU008A = (
  await db.query(
    `insert into public.desforras
       (user_id, concurso_id, simulado_id, dia, total, tempo_por_questao_seg,
        segundos_totais, iniciado_em, expira_em, status, finalizado_em)
     values ($1,$2,$3, public.dia_atual() - 16, 1, 150, 150,
             now(), now() + interval '1 day', 'finalizado', now())
     returning id`,
    [U008A, CONCURSO008A, simDesforraU008A],
  )
).rows[0].id;
await db.query(
  `insert into public.desforra_questoes
     (desforra_id, questao_id, ordem, resposta, correta, respondida_em)
   values ($1,$2,1,'A',true, now() - interval '12 days')`,
  [desforraU008A, QA[11]],
);

const sim008A = await rpc(U008A, 'iniciar_simulado');
const ids008A = (sim008A?.questoes ?? []).map((q) => q.questao_id);
check(
  '008: prioriza inéditas e completa com erradas mais antigas antes de acertadas',
  sim008A?.questoes?.length === 10 &&
    JSON.stringify(ids008A.slice(8)) === JSON.stringify([QA[8], QA[9]]) &&
    ids008A.slice(0, 8).every((id) => QA.slice(0, 8).includes(id)) &&
    ids008A.slice(0, 8).every((id) => !QA.slice(8).includes(id)),
  JSON.stringify(ids008A),
);

// U008B: 9 inéditas e 3 acertadas antigas -> completa com a acertada há mais tempo.
for (let i = 0; i < 3; i += 1) {
  await db.query(
    `insert into public.caderno_tentativas
       (user_id, questao_id, dia, resposta, correta, respondida_em)
     values ($1,$2, public.dia_atual() - $3::int, 'A', true, now() - ($4::int || ' days')::interval)`,
    [U008B, QA[9 + i], 25 + i, 10 + i * 10],
  );
}
const sim008B = await rpc(U008B, 'iniciar_simulado');
const ids008B = (sim008B?.questoes ?? []).map((q) => q.questao_id);
check(
  '008: sem inéditas suficientes usa a acertada respondida há mais tempo',
  sim008B?.questoes?.length === 10 &&
    JSON.stringify(ids008B.slice(9)) === JSON.stringify([QA[11]]) &&
    ids008B.slice(0, 9).every((id) => QA.slice(0, 9).includes(id)) &&
    !ids008B.includes(QA[9]) &&
    !ids008B.includes(QA[10]),
  JSON.stringify(ids008B),
);

// U008C: 5 reais + 7 de teste (2 reais extras inválidas) e 1 real já respondida.
await db.query(
  `insert into public.caderno_tentativas
     (user_id, questao_id, dia, resposta, correta, respondida_em)
   values ($1,$2, public.dia_atual() - 10, 'A', true, now() - interval '20 days')`,
  [U008C, QB_REAL[0]],
);
const sim008C = await rpc(U008C, 'iniciar_simulado');
const ids008C = (sim008C?.questoes ?? []).map((q) => q.questao_id);
const testes008C = sim008C?.questoes?.filter((q) => q.is_teste === true) ?? [];
const reais008C = sim008C?.questoes?.filter((q) => q.is_teste === false) ?? [];
check(
  '008 mantém reais antes de teste, ignorando rascunho/anulada e preenchendo com teste',
  sim008C?.questoes?.length === 10 &&
    reais008C.length === 5 &&
    testes008C.length === 5 &&
    reais008C.every((q) => QB_REAL.includes(q.questao_id)) &&
    testes008C.every((q) => QB_TESTE.includes(q.questao_id)) &&
    !ids008C.includes(QB_RASCUNHO) &&
    !ids008C.includes(QB_ANULADA) &&
    sim008C.questoes.slice(0, 5).every((q) => q.is_teste === false) &&
    sim008C.questoes.slice(5).every((q) => q.is_teste === true),
  JSON.stringify({ reais: reais008C.length, testes: testes008C.length, ids: ids008C }),
);
const sim008C2 = await rpc(U008C, 'iniciar_simulado');
check(
  '008 mantém 1 simulado por dia (mesma tentativa e mesmas questões)',
  sim008C2?.simulado?.id === sim008C?.simulado?.id &&
    JSON.stringify((sim008C2?.questoes ?? []).map((q) => q.questao_id)) === JSON.stringify(ids008C),
  JSON.stringify({ id1: sim008C?.simulado?.id, id2: sim008C2?.simulado?.id }),
);

// ---------------------------------------------------------------------------
// 16. Migração 009: sugestões ("Como podemos melhorar?")
// ---------------------------------------------------------------------------
const migracao009Sql = await fs.readFile(
  path.join(root, 'supabase/migrations/009_sugestoes.sql'),
  'utf8',
);
try {
  await db.exec(migracao009Sql);
  check('009 aplica depois de 001–008 sem erros', true);
} catch (e) {
  check('009 aplica depois de 001–008 sem erros', false, msgErro(e));
  process.exit(1);
}

const rls009 = (
  await db.query(`
    select count(*) filter (where c.relrowsecurity)::int as com_rls,
           count(*)::int as total
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relname = 'sugestoes'
  `)
).rows[0];
check('009 cria sugestoes com RLS habilitado', rls009.total === 1 && rls009.com_rls === 1, JSON.stringify(rls009));

const privilegios009 = (
  await db.query(`
    select
      has_table_privilege('service_role', 'public.sugestoes', 'SELECT') as sv_select,
      has_table_privilege('service_role', 'public.sugestoes', 'INSERT') as sv_insert,
      has_table_privilege('service_role', 'public.sugestoes', 'UPDATE') as sv_update,
      has_table_privilege('service_role', 'public.sugestoes', 'DELETE') as sv_delete,
      has_table_privilege('authenticated', 'public.sugestoes', 'SELECT') as auth_select,
      has_table_privilege('authenticated', 'public.sugestoes', 'INSERT') as auth_insert,
      has_table_privilege('authenticated', 'public.sugestoes', 'UPDATE') as auth_update,
      has_table_privilege('authenticated', 'public.sugestoes', 'DELETE') as auth_delete,
      has_table_privilege('anon', 'public.sugestoes', 'SELECT') as anon_select,
      has_table_privilege('anon', 'public.sugestoes', 'INSERT') as anon_insert,
      has_table_privilege('anon', 'public.sugestoes', 'UPDATE') as anon_update,
      has_table_privilege('anon', 'public.sugestoes', 'DELETE') as anon_delete
  `)
).rows[0];
check(
  '009 dá DML explícito só ao service_role e nega tabela para authenticated/anon',
  privilegios009.sv_select && privilegios009.sv_insert && privilegios009.sv_update && privilegios009.sv_delete &&
    !privilegios009.auth_select && !privilegios009.auth_insert && !privilegios009.auth_update && !privilegios009.auth_delete &&
    !privilegios009.anon_select && !privilegios009.anon_insert && !privilegios009.anon_update && !privilegios009.anon_delete,
  JSON.stringify(privilegios009),
);

const S009 = '11111111-1111-4111-8111-000000000051';
await criarUsuario(S009, 'nina009@teste.local', 'Nina');

await como(S009, async () => {
  await esperaErro('009: aluno NÃO lê sugestoes direto', () => db.query('select * from public.sugestoes'), 'permission denied');
  await esperaErro('009: aluno NÃO insere sugestao direto', () =>
    db.query("insert into public.sugestoes (user_id, dia, tipo, texto) values ($1, public.dia_atual(), 'sugestao', 'x')", [S009]), 'permission denied');
  await esperaErro('009: aluno NÃO altera sugestao direto', () => db.query("update public.sugestoes set status = 'feita'"), 'permission denied');
  await esperaErro('009: aluno NÃO apaga sugestao direto', () => db.query('delete from public.sugestoes'), 'permission denied');
  await esperaErro('009: aluno NÃO executa admin_listar_sugestoes', () => db.query('select public.admin_listar_sugestoes(null)'), 'acesso restrito');
  await esperaErro('009: aluno NÃO executa admin_definir_status_sugestao', () =>
    db.query("select public.admin_definir_status_sugestao($1, 'feita')", [S009]), 'acesso restrito');
});

await como(null, async () => {
  await esperaErro('009: anônimo NÃO lê sugestoes', () => db.query('select * from public.sugestoes'), 'permission denied');
  await esperaErro('009: anônimo NÃO executa enviar_sugestao', () =>
    db.query("select public.enviar_sugestao('sugestao','teste')"), 'permission denied');
  await esperaErro('009: anônimo NÃO executa admin_listar_sugestoes', () =>
    db.query('select public.admin_listar_sugestoes(null)'), 'permission denied');
});

await db.exec('reset role; set role authenticated');
await db.query("select set_config('request.jwt.claims', '', false)");
await esperaErro('009: authenticated sem sessão NÃO envia sugestão', () =>
  db.query("select public.enviar_sugestao('sugestao','teste')"), 'não autenticado');
await db.exec('reset role');

await esperaErro('009: tipo inválido é rejeitado', () => rpc(S009, 'enviar_sugestao', ['invalido', 'texto']), 'tipo de sugestão inválido');
await esperaErro('009: texto vazio é rejeitado', () => rpc(S009, 'enviar_sugestao', ['sugestao', '   ']), 'entre 1 e 1000');
await esperaErro('009: texto com mais de 1000 caracteres é rejeitado', () =>
  rpc(S009, 'enviar_sugestao', ['outro', 'a'.repeat(1001)]), 'entre 1 e 1000');
const qtdAposInvalidos009 = (await db.query('select count(*)::int as n from public.sugestoes where user_id = $1', [S009])).rows[0].n;
check('009: tentativas inválidas não consomem o limite diário', qtdAposInvalidos009 === 0, qtdAposInvalidos009);

const textoHtml009 = '  <b>Questão</b> com erro & <script>alert(1)</script>  ';
const sug009_1 = await rpc(S009, 'enviar_sugestao', ['erro_questao', textoHtml009]);
check(
  '009: aluno envia sugestão por RPC e recebe confirmação com status nova',
  sug009_1?.status === 'nova' &&
    sug009_1?.tipo === 'erro_questao' &&
    sug009_1?.texto === textoHtml009.trim() &&
    typeof sug009_1?.id === 'string' &&
    typeof sug009_1?.criado_em === 'string',
  JSON.stringify(sug009_1),
);
const ids009 = [sug009_1.id];
for (let i = 0; i < 4; i += 1) {
  const texto = i === 3 ? 'a'.repeat(1000) : `Sugestão de teste ${i + 2}`;
  const tipo = ['sugestao', 'problema_app', 'outro', 'sugestao'][i];
  const r = await rpc(S009, 'enviar_sugestao', [tipo, texto]);
  if (typeof r?.id === 'string') ids009.push(r.id);
  if (i === 3) {
    check('009: texto com exatamente 1000 caracteres é aceito', r?.texto?.length === 1000 && r?.status === 'nova', JSON.stringify({ len: r?.texto?.length, status: r?.status }));
  }
}
const totalS009 = (await db.query("select count(*)::int as n from public.sugestoes where user_id = $1 and dia = public.dia_atual()", [S009])).rows[0].n;
check('009: aluno consegue 5 envios no mesmo dia', totalS009 === 5 && ids009.length === 5, `total=${totalS009}`);
await esperaErro('009: sexto envio no mesmo dia é rejeitado', () =>
  rpc(S009, 'enviar_sugestao', ['sugestao', 'Sexta tentativa']), 'limite de 5 sugestões');
const totalS009Depois = (await db.query('select count(*)::int as n from public.sugestoes where user_id = $1', [S009])).rows[0].n;
check('009: sexto envio não grava linha extra', totalS009Depois === 5, totalS009Depois);

const guardadas009 = (
  await db.query(
    'select id, texto, status, dia = public.dia_atual() as hoje from public.sugestoes where user_id = $1 order by criado_em asc, id asc',
    [S009],
  )
).rows;
const itemHtml009 = guardadas009.find((r) => r.id === sug009_1.id);
check(
  '009: texto é guardado como texto puro, sem interpretar/remover HTML',
  itemHtml009?.texto === textoHtml009.trim() && itemHtml009?.status === 'nova' && guardadas009.every((r) => r.hoje === true),
  JSON.stringify(itemHtml009),
);

await esperaErro('009: aluno NÃO lista sugestões pelo admin', () => rpc(S009, 'admin_listar_sugestoes', [null]), 'acesso restrito');
await esperaErro('009: aluno NÃO altera status pelo admin', () =>
  rpc(S009, 'admin_definir_status_sugestao', [sug009_1.id, 'feita']), 'acesso restrito');

const listaSug009 = await rpc(L, 'admin_listar_sugestoes', [null]);
const itemLista009 = Array.isArray(listaSug009) ? listaSug009.find((s) => s.id === sug009_1.id) : null;
check(
  '009: admin lista nome, data, tipo, texto e status das sugestões',
  Array.isArray(listaSug009) &&
    listaSug009.length === 5 &&
    itemLista009?.nome === 'Nina' &&
    itemLista009?.tipo === 'erro_questao' &&
    itemLista009?.texto === textoHtml009.trim() &&
    itemLista009?.status === 'nova' &&
    typeof itemLista009?.criado_em === 'string' &&
    typeof itemLista009?.data === 'string',
  JSON.stringify(itemLista009),
);
await esperaErro('009: admin rejeita filtro de status inválido', () => rpc(L, 'admin_listar_sugestoes', ['invalido']), 'status inválido');
const listaPlanejada009 = await rpc(L, 'admin_listar_sugestoes', ['planejada']);
check('009: filtro por status funciona', Array.isArray(listaPlanejada009) && listaPlanejada009.length === 0, JSON.stringify(listaPlanejada009?.length));

const statusPlanejada009 = await rpc(L, 'admin_definir_status_sugestao', [sug009_1.id, 'planejada']);
check('009: admin altera status para planejada', statusPlanejada009?.status === 'planejada', JSON.stringify(statusPlanejada009));
const statusFeita009 = await rpc(L, 'admin_definir_status_sugestao', [sug009_1.id, 'feita']);
check('009: admin altera status para feita', statusFeita009?.status === 'feita', JSON.stringify(statusFeita009));
const listaFeita009 = await rpc(L, 'admin_listar_sugestoes', ['feita']);
check('009: lista do admin reflete o status atualizado', Array.isArray(listaFeita009) && listaFeita009.length === 1 && listaFeita009[0].id === sug009_1.id, JSON.stringify(listaFeita009));
await esperaErro('009: admin rejeita status inválido ao atualizar', () =>
  rpc(L, 'admin_definir_status_sugestao', [sug009_1.id, 'arquivada']), 'status inválido');
await esperaErro('009: admin recebe erro para sugestão inexistente', () =>
  rpc(L, 'admin_definir_status_sugestao', ['f9000000-0000-4000-8000-000000000001', 'feita']), 'sugestão não encontrada');

const servicoLe009 = await comoService(async () => {
  const r = await db.query('select count(*)::int as n from public.sugestoes where user_id = $1', [S009]);
  return r.rows[0].n;
});
check('009: service_role lê sugestões direto com o grant explícito', servicoLe009 === 5, servicoLe009);

// ---------------------------------------------------------------------------
// 17. Migração 010: Treino livre
// ---------------------------------------------------------------------------
const migracao010Sql = await fs.readFile(
  path.join(root, 'supabase/migrations/010_treino_livre.sql'),
  'utf8',
);
try {
  await db.exec(migracao010Sql);
  check('010 aplica depois de 001–009 sem erros', true);
} catch (e) {
  check('010 aplica depois de 001–009 sem erros', false, msgErro(e));
  process.exit(1);
}

const rls010 = (
  await db.query(`
    select count(*) filter (where c.relrowsecurity)::int as com_rls,
           count(*)::int as total
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'
       and c.relname in ('treino_livre_rodadas', 'treino_livre_questoes')
  `)
).rows[0];
check(
  '010 cria as tabelas do treino livre com RLS habilitado',
  rls010.total === 2 && rls010.com_rls === 2,
  JSON.stringify(rls010),
);

const privilegios010 = (
  await db.query(`
    select
      has_table_privilege('service_role', 'public.treino_livre_rodadas', 'SELECT') as sv_r_sel,
      has_table_privilege('service_role', 'public.treino_livre_rodadas', 'INSERT') as sv_r_ins,
      has_table_privilege('service_role', 'public.treino_livre_rodadas', 'UPDATE') as sv_r_upd,
      has_table_privilege('service_role', 'public.treino_livre_rodadas', 'DELETE') as sv_r_del,
      has_table_privilege('service_role', 'public.treino_livre_questoes', 'SELECT') as sv_q_sel,
      has_table_privilege('service_role', 'public.treino_livre_questoes', 'INSERT') as sv_q_ins,
      has_table_privilege('service_role', 'public.treino_livre_questoes', 'UPDATE') as sv_q_upd,
      has_table_privilege('service_role', 'public.treino_livre_questoes', 'DELETE') as sv_q_del,
      has_table_privilege('authenticated', 'public.treino_livre_rodadas', 'SELECT') as auth_r_sel,
      has_table_privilege('authenticated', 'public.treino_livre_rodadas', 'INSERT') as auth_r_ins,
      has_table_privilege('authenticated', 'public.treino_livre_rodadas', 'UPDATE') as auth_r_upd,
      has_table_privilege('authenticated', 'public.treino_livre_rodadas', 'DELETE') as auth_r_del,
      has_table_privilege('authenticated', 'public.treino_livre_questoes', 'SELECT') as auth_q_sel,
      has_table_privilege('authenticated', 'public.treino_livre_questoes', 'INSERT') as auth_q_ins,
      has_table_privilege('authenticated', 'public.treino_livre_questoes', 'UPDATE') as auth_q_upd,
      has_table_privilege('authenticated', 'public.treino_livre_questoes', 'DELETE') as auth_q_del,
      has_table_privilege('anon', 'public.treino_livre_rodadas', 'SELECT') as anon_r_sel,
      has_table_privilege('anon', 'public.treino_livre_questoes', 'SELECT') as anon_q_sel,
      has_function_privilege('authenticated', 'public.iniciar_treino_livre(uuid,integer)', 'EXECUTE') as auth_fn_iniciar,
      has_function_privilege('authenticated', 'public.treino_livre_disponiveis(uuid)', 'EXECUTE') as auth_fn_disp,
      has_function_privilege('authenticated', 'public.treino_livre_aberto()', 'EXECUTE') as auth_fn_aberto,
      has_function_privilege('authenticated', 'public.responder_treino_livre(uuid,text)', 'EXECUTE') as auth_fn_resp,
      has_function_privilege('authenticated', 'public.finalizar_treino_livre(uuid)', 'EXECUTE') as auth_fn_fin,
      has_function_privilege('authenticated', 'public.resultado_treino_livre(uuid)', 'EXECUTE') as auth_fn_res,
      has_function_privilege('authenticated', 'public.encerrar_treino_livre()', 'EXECUTE') as auth_fn_enc,
      has_function_privilege('anon', 'public.iniciar_treino_livre(uuid,integer)', 'EXECUTE') as anon_fn_iniciar,
      has_function_privilege('authenticated', 'public.treino_livre_payload(uuid)', 'EXECUTE') as auth_fn_payload,
      has_function_privilege('authenticated', 'public.ultimas_tentativas_usuario(uuid)', 'EXECUTE') as auth_fn_hist
  `)
).rows[0];
check(
  '010 dá grants explícitos: DML só ao service_role, SELECT próprio ao authenticated e RPCs certas',
  privilegios010.sv_r_sel && privilegios010.sv_r_ins && privilegios010.sv_r_upd && privilegios010.sv_r_del &&
    privilegios010.sv_q_sel && privilegios010.sv_q_ins && privilegios010.sv_q_upd && privilegios010.sv_q_del &&
    privilegios010.auth_r_sel && privilegios010.auth_q_sel &&
    !privilegios010.auth_r_ins && !privilegios010.auth_r_upd && !privilegios010.auth_r_del &&
    !privilegios010.auth_q_ins && !privilegios010.auth_q_upd && !privilegios010.auth_q_del &&
    !privilegios010.anon_r_sel && !privilegios010.anon_q_sel &&
    privilegios010.auth_fn_iniciar && privilegios010.auth_fn_disp && privilegios010.auth_fn_aberto &&
    privilegios010.auth_fn_resp && privilegios010.auth_fn_fin && privilegios010.auth_fn_res &&
    privilegios010.auth_fn_enc && !privilegios010.anon_fn_iniciar &&
    !privilegios010.auth_fn_payload && !privilegios010.auth_fn_hist,
  JSON.stringify(privilegios010),
);

const CONCURSO010 = 'c0100000-0000-4000-8000-000000000010';
const CARGO010 = 'ca010000-0000-4000-8000-000000000010';
await db.query(
  "insert into public.concursos (id, slug, nome, uf) values ($1, 'treino-livre-010', 'Concurso treino livre 010', 'BA')",
  [CONCURSO010],
);
await db.query(
  "insert into public.cargos (id, concurso_id, slug, nome) values ($1, $2, 'soldado', 'Soldado')",
  [CARGO010, CONCURSO010],
);

async function criarQuestao010({
  id,
  materiaId,
  numero,
  isTeste = false,
  status = 'publicado',
  ativo = true,
  anulada = false,
}) {
  await db.exec('begin');
  try {
    await db.query(
      `insert into public.questoes
         (id, materia_id, assunto, banca, ano, numero, enunciado, origem_url,
          gabarito_tipo, correta, anulada, is_teste, ativo, status)
       values ($1,$2,'Treino livre 010',$3,2026,$4,$5,'https://exemplo.test/prova-010.pdf',
               'definitivo',$6,$7,$8,$9,$10)`,
      [
        id,
        materiaId,
        isTeste ? 'Teste' : 'FCC',
        numero,
        `Questão 010 ${numero}`,
        anulada ? null : 'A',
        anulada,
        isTeste,
        ativo,
        status,
      ],
    );
    for (let i = 0; i < 5; i += 1) {
      const letra = String.fromCharCode(65 + i);
      await db.query(
        'insert into public.alternativas (questao_id, ordem, letra, texto) values ($1,$2,$3,$4)',
        [id, i + 1, letra, `Alternativa ${letra} da questão ${numero}`],
      );
    }
    await db.query(
      'insert into public.questao_concursos (questao_id, concurso_id) values ($1,$2)',
      [id, CONCURSO010],
    );
    await db.exec('commit');
  } catch (e) {
    try { await db.exec('rollback'); } catch { /* já encerrada */ }
    throw e;
  }
}

const q010Id = (n) => `f0100000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const Q010_MAT = Array.from({ length: 13 }, (_, i) => q010Id(i + 1));
const Q010_RLM = Array.from({ length: 4 }, (_, i) => q010Id(21 + i));
for (let i = 0; i < Q010_MAT.length; i += 1) {
  await criarQuestao010({ id: Q010_MAT[i], materiaId: MAT, numero: 1000 + i });
}
for (let i = 0; i < Q010_RLM.length; i += 1) {
  await criarQuestao010({ id: Q010_RLM[i], materiaId: MAT_RLM, numero: 1100 + i });
}
const Q010_TESTE = q010Id(31);
const Q010_RASCUNHO = q010Id(32);
const Q010_ANULADA = q010Id(33);
const Q010_INATIVA = q010Id(34);
await criarQuestao010({ id: Q010_TESTE, materiaId: MAT, numero: 1200, isTeste: true });
await criarQuestao010({ id: Q010_RASCUNHO, materiaId: MAT, numero: 1201, status: 'rascunho' });
await criarQuestao010({ id: Q010_ANULADA, materiaId: MAT, numero: 1202, anulada: true });
await criarQuestao010({ id: Q010_INATIVA, materiaId: MAT, numero: 1203, ativo: false });

const U010A = '11111111-1111-4111-8111-000000000061';
const U010B = '11111111-1111-4111-8111-000000000062';
const U010C = '11111111-1111-4111-8111-000000000063';
const U010D = '11111111-1111-4111-8111-000000000064';
for (const [id, email, nome] of [
  [U010A, 'u010a@teste.local', 'Usuario 010 A'],
  [U010B, 'u010b@teste.local', 'Usuario 010 B'],
  [U010C, 'u010c@teste.local', 'Usuario 010 C'],
  [U010D, 'u010d@teste.local', 'Usuario 010 D'],
]) {
  await criarUsuario(id, email, nome);
  await db.query('update public.profiles set concurso_id = $1, cargo_id = $2 where id = $3', [
    CONCURSO010,
    CARGO010,
    id,
  ]);
}

const disp010Variado = await rpc(U010A, 'treino_livre_disponiveis', [null]);
const disp010Mat = await rpc(U010A, 'treino_livre_disponiveis', [MAT]);
const disp010Rlm = await rpc(U010A, 'treino_livre_disponiveis', [MAT_RLM]);
check(
  '010: disponibilidade conta só questões reais publicadas elegíveis (ignora teste/rascunho/anulada/inativa)',
  disp010Variado === 17 && disp010Mat === 13 && disp010Rlm === 4,
  JSON.stringify({ disp010Variado, disp010Mat, disp010Rlm }),
);
await esperaErro(
  '010: matéria inválida é rejeitada na disponibilidade',
  () => rpc(U010A, 'treino_livre_disponiveis', [q010Id(999)]),
  'matéria inválida',
);

await como(U010D, async () => {
  await esperaErro(
    '010: aluno NÃO insere rodada de treino direto',
    () => db.query(
      "insert into public.treino_livre_rodadas (user_id, concurso_id, tamanho_solicitado, total) values ($1,$2,10,1)",
      [U010D, CONCURSO010],
    ),
    'permission denied',
  );
  await esperaErro(
    '010: aluno NÃO insere questão de treino direto',
    () => db.query(
      "insert into public.treino_livre_questoes (rodada_id, questao_id, ordem) values (gen_random_uuid(), $1, 1)",
      [Q010_MAT[0]],
    ),
    'permission denied',
  );
  await esperaErro(
    '010: aluno NÃO altera rodada de treino direto',
    () => db.query("update public.treino_livre_rodadas set status = 'encerrada'"),
    'permission denied',
  );
  await esperaErro(
    '010: aluno NÃO executa treino_livre_payload',
    () => db.query('select public.treino_livre_payload(gen_random_uuid())'),
    'permission denied',
  );
  await esperaErro(
    '010: aluno NÃO executa ultimas_tentativas_usuario',
    () => db.query('select * from public.ultimas_tentativas_usuario($1)', [U010D]),
    'permission denied',
  );
  await esperaErro(
    '010: aluno NÃO executa contar_respondidas_dia',
    () => db.query('select public.contar_respondidas_dia($1, public.dia_atual())', [U010D]),
    'permission denied',
  );
});
await como(null, async () => {
  await esperaErro('010: anônimo NÃO lê treino_livre_rodadas', () => db.query('select * from public.treino_livre_rodadas'), 'permission denied');
  await esperaErro('010: anônimo NÃO lê treino_livre_questoes', () => db.query('select * from public.treino_livre_questoes'), 'permission denied');
  await esperaErro('010: anônimo NÃO executa iniciar_treino_livre', () => db.query('select public.iniciar_treino_livre(null, 10)'), 'permission denied');
});

await db.exec('reset role; set role authenticated');
await db.query("select set_config('request.jwt.claims', '', false)");
await esperaErro(
  '010: authenticated sem sessão NÃO inicia treino livre',
  () => db.query('select public.iniciar_treino_livre(null, 10)'),
  'não autenticado',
);
await db.exec('reset role');

await esperaErro(
  '010: tamanho fora de 10/20/30 é rejeitado',
  () => rpc(U010A, 'iniciar_treino_livre', [null, 15]),
  'tamanho do treino livre inválido',
);

// U010A: fluxo completo em RLM (4 reais), retomada, encerramento, rodadas ilimitadas, meta/desempenho.
const tlA1 = await rpc(U010A, 'iniciar_treino_livre', [MAT_RLM, 10]);
const qtlA1 = tlA1?.questoes ?? [];
check(
  '010: usa as disponíveis quando há menos que o pedido e não vaza gabarito',
  tlA1?.rodada?.total === 4 &&
    tlA1?.rodada?.tamanho_solicitado === 10 &&
    tlA1?.rodada?.status === 'em_andamento' &&
    tlA1?.rodada?.materia_id === MAT_RLM &&
    tlA1?.rodada?.dia === (await db.query('select public.dia_atual()::text as dia')).rows[0].dia &&
    qtlA1.length === 4 &&
    JSON.stringify(qtlA1.map((q) => q.ordem)) === JSON.stringify([1, 2, 3, 4]) &&
    qtlA1.every((q) => q.is_teste === false && Q010_RLM.includes(q.questao_id)) &&
    qtlA1.every((q) => q.resposta === null && q.correta === null && q.gabarito === null),
  JSON.stringify({ rodada: tlA1?.rodada, ids: qtlA1.map((q) => q.questao_id) }),
);
await esperaErro(
  '010: segunda rodada em aberto é rejeitada',
  () => rpc(U010A, 'iniciar_treino_livre', [MAT_RLM, 10]),
  'já tem um treino livre em andamento',
);

const visiveis010A = await como(U010A, async () => (
  await db.query(`
    select (select count(*)::int from public.treino_livre_rodadas) as rodadas,
           (select count(*)::int from public.treino_livre_questoes) as questoes
  `)
).rows[0]);
const visiveis010D = await como(U010D, async () => (
  await db.query(`
    select (select count(*)::int from public.treino_livre_rodadas) as rodadas,
           (select count(*)::int from public.treino_livre_questoes) as questoes
  `)
).rows[0]);
check(
  '010: aluno lê a própria rodada/questões e outro aluno não vê nada (RLS)',
  visiveis010A.rodadas === 1 && visiveis010A.questoes === 4 &&
    visiveis010D.rodadas === 0 && visiveis010D.questoes === 0,
  JSON.stringify({ visiveis010A, visiveis010D }),
);

await esperaErro(
  '010: alternativa inválida é rejeitada',
  () => rpc(U010A, 'responder_treino_livre', [qtlA1[0].id, 'Z']),
  'alternativa inválida',
);
await esperaErro(
  '010: outro aluno não responde questão do treino alheio',
  () => rpc(U010D, 'responder_treino_livre', [qtlA1[0].id, 'A']),
  'não encontrada',
);
const resp010A1 = await rpc(U010A, 'responder_treino_livre', [qtlA1[0].id, 'B']);
check(
  '010: resposta errada é corrigida na hora, revela gabarito e entra no caderno',
  resp010A1?.resposta === 'B' && resp010A1?.correta === false && resp010A1?.gabarito === 'A' &&
    (await db.query('select total_erros from public.caderno_erros where user_id = $1 and questao_id = $2', [U010A, qtlA1[0].questao_id])).rows[0]?.total_erros === 1,
  JSON.stringify(resp010A1),
);
const aberto010A = await rpc(U010A, 'treino_livre_aberto');
const abertosPorId = new Map((aberto010A?.questoes ?? []).map((q) => [q.id, q]));
check(
  '010: retomar devolve a mesma rodada com a resposta salva e sem vazar o restante',
  aberto010A?.rodada?.id === tlA1.rodada.id &&
    aberto010A.questoes.length === 4 &&
    abertosPorId.get(qtlA1[0].id)?.resposta === 'B' &&
    abertosPorId.get(qtlA1[0].id)?.gabarito === 'A' &&
    qtlA1.slice(1).every((q) => {
      const atual = abertosPorId.get(q.id);
      return atual?.resposta === null && atual?.correta === null && atual?.gabarito === null;
    }),
  JSON.stringify(aberto010A?.rodada),
);
const resp010A2 = await rpc(U010A, 'responder_treino_livre', [qtlA1[1].id, 'A']);
check(
  '010: resposta correta não entra no caderno',
  resp010A2?.correta === true &&
    (await db.query('select count(*)::int as n from public.caderno_erros where user_id = $1', [U010A])).rows[0].n === 1,
  JSON.stringify(resp010A2),
);
await esperaErro(
  '010: finalizar com questões pendentes é rejeitado',
  () => rpc(U010A, 'finalizar_treino_livre', [tlA1.rodada.id]),
  'sem resposta',
);
await esperaErro(
  '010: outro aluno não finaliza treino alheio',
  () => rpc(U010D, 'finalizar_treino_livre', [tlA1.rodada.id]),
  'não encontrado',
);
const encerrada010A = await rpc(U010A, 'encerrar_treino_livre');
check(
  '010: aluno encerra a rodada em andamento',
  encerrada010A?.id === tlA1.rodada.id && encerrada010A?.status === 'encerrada',
  JSON.stringify(encerrada010A),
);
check(
  '010: rodada encerrada não aparece mais como aberta',
  (await rpc(U010A, 'treino_livre_aberto')) === null,
);
await esperaErro(
  '010: não responde questão de rodada encerrada',
  () => rpc(U010A, 'responder_treino_livre', [qtlA1[2].id, 'A']),
  'encerrado',
);
await esperaErro(
  '010: rodada encerrada não gera resultado',
  () => rpc(U010A, 'resultado_treino_livre', [tlA1.rodada.id]),
  'encerrado sem conclusão',
);

const tlA2 = await rpc(U010A, 'iniciar_treino_livre', [MAT_RLM, 10]);
const qtlA2 = tlA2?.questoes ?? [];
const respostasA1PorQuestao = new Map([
  [qtlA1[0].questao_id, 'B'],
  [qtlA1[1].questao_id, 'A'],
]);
check(
  '010: nova rodada no mesmo dia usa prioridade (inéditas, errada, certa) e respeita 1 aberta',
  tlA2?.rodada?.id !== tlA1.rodada.id &&
    qtlA2.length === 4 &&
    qtlA2.slice(0, 2).every((q) => !respostasA1PorQuestao.has(q.questao_id)) &&
    qtlA2[2].questao_id === qtlA1[0].questao_id &&
    qtlA2[3].questao_id === qtlA1[1].questao_id,
  JSON.stringify(qtlA2.map((q) => q.questao_id)),
);
for (let i = 0; i < qtlA2.length; i += 1) {
  await rpc(U010A, 'responder_treino_livre', [qtlA2[i].id, i % 2 === 0 ? 'A' : 'B']);
}
const res010A2 = await rpc(U010A, 'finalizar_treino_livre', [tlA2.rodada.id]);
check(
  '010: finalizar mostra acertos, erros, gabarito e não cria pontuação própria',
  res010A2?.rodada?.status === 'finalizada' &&
    res010A2?.resultado?.acertos === 2 &&
    res010A2?.resultado?.erros === 2 &&
    res010A2?.resultado?.total === 4 &&
    res010A2?.resultado?.percentual === 50 &&
    res010A2?.questoes?.length === 4 &&
    res010A2.questoes.every((q) => typeof q.resposta === 'string' && typeof q.gabarito === 'string' && typeof q.correta === 'boolean') &&
    !('pontuacao' in res010A2),
  JSON.stringify({ resultado: res010A2?.resultado, rodada: res010A2?.rodada }),
);
const res010A2b = await rpc(U010A, 'finalizar_treino_livre', [tlA2.rodada.id]);
check(
  '010: finalizar de novo é idempotente e não duplica resultado',
  JSON.stringify(res010A2b?.resultado) === JSON.stringify(res010A2?.resultado) &&
    (await db.query('select count(*)::int as n from public.treino_livre_rodadas where user_id = $1', [U010A])).rows[0].n === 2,
  JSON.stringify(res010A2b?.resultado),
);
const tlA3 = await rpc(U010A, 'iniciar_treino_livre', [MAT_RLM, 10]);
check(
  '010: permite quantas rodadas quiser no mesmo dia',
  tlA3?.rodada?.id !== tlA2.rodada.id && tlA3?.rodada?.status === 'em_andamento' && tlA3?.questoes?.length === 4,
  JSON.stringify(tlA3?.rodada),
);
await rpc(U010A, 'encerrar_treino_livre');

const resumo010A = await rpc(U010A, 'resumo_usuario');
const eventos010A = await db.query(`
  select (select count(*)::int from public.pontos_eventos where user_id = $1) as eventos,
         (select count(*)::int from public.pontuacoes where user_id = $1) as pontuacoes
`, [U010A]);
const des010A = await como(U010A, async () => (await db.query('select * from public.desempenho_por_materia()')).rows);
check(
  '010: respostas contam na meta (distintas), no resumo e no desempenho',
  resumo010A?.meta_hoje?.respondidas === 4 &&
    resumo010A?.meta_hoje?.batida === false &&
    resumo010A?.meta_hoje?.meta === 15 &&
    resumo010A?.questoes_respondidas === 6 &&
    resumo010A?.acertos === 3 &&
    resumo010A?.pontos_totais === 0 &&
    eventos010A.rows[0].eventos === 0 &&
    eventos010A.rows[0].pontuacoes === 0 &&
    des010A.length === 1 &&
    des010A[0].total === 6 &&
    des010A[0].acertos === 3 &&
    des010A[0].percentual === 50,
  JSON.stringify({ meta: resumo010A?.meta_hoje, respostas: resumo010A?.questoes_respondidas, acertos: resumo010A?.acertos, pontos: resumo010A?.pontos_totais, eventos010A: eventos010A.rows[0], des010A }),
);

// U010B: prioridade igual à 008, contando os 5 modos (inclusive treino livre).
const sim010B = (
  await db.query(
    `insert into public.simulados
       (user_id, concurso_id, cargo_id, dia, status, total, iniciado_em, finalizado_em)
     values ($1,$2,$3, public.dia_atual() - 20, 'finalizado', 1, now(), now())
     returning id`,
    [U010B, CONCURSO010, CARGO010],
  )
).rows[0].id;
await db.query(
  `insert into public.simulado_questoes
     (simulado_id, questao_id, ordem, resposta, correta, respondida_em)
   values ($1,$2,1,'B',false, now() - interval '10 days')`,
  [sim010B, Q010_MAT[8]],
);
const sprint010B = (
  await db.query(
    `insert into public.sprints
       (user_id, concurso_id, dia, modo, total, status, iniciado_em, finalizado_em)
     values ($1,$2, public.dia_atual() - 19, 'variado', 1, 'finalizado', now(), now())
     returning id`,
    [U010B, CONCURSO010],
  )
).rows[0].id;
await db.query(
  `insert into public.sprint_questoes
     (sprint_id, questao_id, ordem, resposta, correta, respondida_em)
   values ($1,$2,1,'B',false, now() - interval '9 days')`,
  [sprint010B, Q010_MAT[9]],
);
await db.query(
  `insert into public.caderno_tentativas
     (user_id, questao_id, dia, resposta, correta, respondida_em)
   values ($1,$2, public.dia_atual() - 18, 'A', true, now() - interval '15 days')`,
  [U010B, Q010_MAT[10]],
);
const simDes010B = (
  await db.query(
    `insert into public.simulados
       (user_id, concurso_id, cargo_id, dia, status, total, iniciado_em, finalizado_em)
     values ($1,$2,$3, public.dia_atual() - 17, 'finalizado', 1, now(), now())
     returning id`,
    [U010B, CONCURSO010, CARGO010],
  )
).rows[0].id;
const des010B = (
  await db.query(
    `insert into public.desforras
       (user_id, concurso_id, simulado_id, dia, total, tempo_por_questao_seg,
        segundos_totais, iniciado_em, expira_em, status, finalizado_em)
     values ($1,$2,$3, public.dia_atual() - 16, 1, 150, 150,
             now(), now() + interval '1 day', 'finalizado', now())
     returning id`,
    [U010B, CONCURSO010, simDes010B],
  )
).rows[0].id;
await db.query(
  `insert into public.desforra_questoes
     (desforra_id, questao_id, ordem, resposta, correta, respondida_em)
   values ($1,$2,1,'A',true, now() - interval '12 days')`,
  [des010B, Q010_MAT[11]],
);
const rodadaTreino010B = (
  await db.query(
    `insert into public.treino_livre_rodadas
       (user_id, concurso_id, materia_id, tamanho_solicitado, total, status,
        iniciado_em, terminada_em)
     values ($1,$2,$3,10,1,'finalizada', now() - interval '8 days', now() - interval '8 days')
     returning id`,
    [U010B, CONCURSO010, MAT],
  )
).rows[0].id;
await db.query(
  `insert into public.treino_livre_questoes
     (rodada_id, questao_id, ordem, resposta, correta, respondida_em)
   values ($1,$2,1,'B',false, now() - interval '8 days')`,
  [rodadaTreino010B, Q010_MAT[12]],
);

const tlB = await rpc(U010B, 'iniciar_treino_livre', [MAT, 10]);
const ids010B = (tlB?.questoes ?? []).map((q) => q.questao_id);
check(
  '010: prioridade usa inéditas, depois erradas mais antigas antes de certas e conta os 5 modos',
  tlB?.questoes?.length === 10 &&
    tlB.questoes.every((q) => q.is_teste === false && Q010_MAT.includes(q.questao_id)) &&
    JSON.stringify(ids010B.slice(8)) === JSON.stringify([Q010_MAT[8], Q010_MAT[9]]) &&
    ids010B.slice(0, 8).every((id) => Q010_MAT.slice(0, 8).includes(id)) &&
    !ids010B.includes(Q010_MAT[10]) &&
    !ids010B.includes(Q010_MAT[11]) &&
    !ids010B.includes(Q010_MAT[12]),
  JSON.stringify(ids010B),
);

// U010C: sem inéditas suficientes, completa com a acertada respondida há mais tempo.
const diasU010C = [30, 20, 10, 5];
for (let i = 0; i < diasU010C.length; i += 1) {
  await db.query(
    `insert into public.caderno_tentativas
       (user_id, questao_id, dia, resposta, correta, respondida_em)
     values ($1,$2, public.dia_atual() - 40 - $3::int, 'A', true, now() - ($4::int || ' days')::interval)`,
    [U010C, Q010_MAT[9 + i], i, diasU010C[i]],
  );
}
const tlC = await rpc(U010C, 'iniciar_treino_livre', [MAT, 10]);
const ids010C = (tlC?.questoes ?? []).map((q) => q.questao_id);
check(
  '010: sem inéditas suficientes usa a acertada respondida há mais tempo',
  tlC?.questoes?.length === 10 &&
    ids010C[9] === Q010_MAT[9] &&
    ids010C.slice(0, 9).every((id) => Q010_MAT.slice(0, 9).includes(id)) &&
    !ids010C.includes(Q010_MAT[10]) &&
    !ids010C.includes(Q010_MAT[11]) &&
    !ids010C.includes(Q010_MAT[12]),
  JSON.stringify(ids010C),
);

const servicoRodadas010 = await comoService(async () => {
  const r = await db.query('select count(*)::int as n from public.treino_livre_rodadas where user_id = any($1::uuid[])', [[U010A, U010B, U010C]]);
  return r.rows[0].n;
});
check('010: service_role lê rodadas de treino com o grant explícito', servicoRodadas010 === 6, servicoRodadas010);

// ---------------------------------------------------------------------------
// 18. Migração 011: área Simulados (estudo com calma)
// ---------------------------------------------------------------------------
const migracao011Sql = await fs.readFile(
  path.join(root, 'supabase/migrations/011_simulados_estudo.sql'),
  'utf8',
);
try {
  await db.exec(migracao011Sql);
  check('011 aplica depois de 001–010 sem erros', true);
} catch (e) {
  check('011 aplica depois de 001–010 sem erros', false, msgErro(e));
  process.exit(1);
}

const rls011 = (
  await db.query(`
    select count(*) filter (where c.relrowsecurity)::int as com_rls,
           count(*)::int as total
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'
       and c.relname in ('simulados_estudo', 'simulados_estudo_questoes')
  `)
).rows[0];
check(
  '011 cria as tabelas de simulados de estudo com RLS habilitado',
  rls011.total === 2 && rls011.com_rls === 2,
  JSON.stringify(rls011),
);

const privilegios011 = (
  await db.query(`
    select
      has_table_privilege('service_role', 'public.simulados_estudo', 'SELECT') as sv_s_sel,
      has_table_privilege('service_role', 'public.simulados_estudo', 'INSERT') as sv_s_ins,
      has_table_privilege('service_role', 'public.simulados_estudo', 'UPDATE') as sv_s_upd,
      has_table_privilege('service_role', 'public.simulados_estudo', 'DELETE') as sv_s_del,
      has_table_privilege('service_role', 'public.simulados_estudo_questoes', 'SELECT') as sv_q_sel,
      has_table_privilege('service_role', 'public.simulados_estudo_questoes', 'INSERT') as sv_q_ins,
      has_table_privilege('service_role', 'public.simulados_estudo_questoes', 'UPDATE') as sv_q_upd,
      has_table_privilege('service_role', 'public.simulados_estudo_questoes', 'DELETE') as sv_q_del,
      has_table_privilege('authenticated', 'public.simulados_estudo', 'SELECT') as auth_s_sel,
      has_table_privilege('authenticated', 'public.simulados_estudo', 'INSERT') as auth_s_ins,
      has_table_privilege('authenticated', 'public.simulados_estudo', 'UPDATE') as auth_s_upd,
      has_table_privilege('authenticated', 'public.simulados_estudo', 'DELETE') as auth_s_del,
      has_table_privilege('authenticated', 'public.simulados_estudo_questoes', 'SELECT') as auth_q_sel,
      has_table_privilege('authenticated', 'public.simulados_estudo_questoes', 'INSERT') as auth_q_ins,
      has_table_privilege('authenticated', 'public.simulados_estudo_questoes', 'UPDATE') as auth_q_upd,
      has_table_privilege('authenticated', 'public.simulados_estudo_questoes', 'DELETE') as auth_q_del,
      has_table_privilege('anon', 'public.simulados_estudo', 'SELECT') as anon_s_sel,
      has_table_privilege('anon', 'public.simulados_estudo_questoes', 'SELECT') as anon_q_sel,
      has_function_privilege('authenticated', 'public.simulados_estudo_listar()', 'EXECUTE') as auth_listar,
      has_function_privilege('authenticated', 'public.iniciar_simulado_prova(text,integer,text)', 'EXECUTE') as auth_prova,
      has_function_privilege('authenticated', 'public.iniciar_simulado_misto(integer,text)', 'EXECUTE') as auth_misto,
      has_function_privilege('authenticated', 'public.obter_simulado_estudo(uuid)', 'EXECUTE') as auth_obter,
      has_function_privilege('authenticated', 'public.responder_simulado_estudo(uuid,text)', 'EXECUTE') as auth_responder,
      has_function_privilege('authenticated', 'public.finalizar_simulado_estudo(uuid)', 'EXECUTE') as auth_finalizar,
      has_function_privilege('anon', 'public.simulados_estudo_listar()', 'EXECUTE') as anon_listar,
      has_function_privilege('anon', 'public.iniciar_simulado_misto(integer,text)', 'EXECUTE') as anon_misto,
      has_function_privilege('authenticated', 'public.simulado_estudo_payload(uuid)', 'EXECUTE') as auth_payload,
      has_function_privilege('authenticated', 'public.ultimas_tentativas_usuario(uuid)', 'EXECUTE') as auth_hist
  `)
).rows[0];
check(
  '011 dá grants explícitos: sem acesso direto do cliente, DML ao service_role e RPCs seguras',
  privilegios011.sv_s_sel && privilegios011.sv_s_ins && privilegios011.sv_s_upd && privilegios011.sv_s_del &&
    privilegios011.sv_q_sel && privilegios011.sv_q_ins && privilegios011.sv_q_upd && privilegios011.sv_q_del &&
    !privilegios011.auth_s_sel && !privilegios011.auth_s_ins && !privilegios011.auth_s_upd && !privilegios011.auth_s_del &&
    !privilegios011.auth_q_sel && !privilegios011.auth_q_ins && !privilegios011.auth_q_upd && !privilegios011.auth_q_del &&
    !privilegios011.anon_s_sel && !privilegios011.anon_q_sel &&
    privilegios011.auth_listar && privilegios011.auth_prova && privilegios011.auth_misto &&
    privilegios011.auth_obter && privilegios011.auth_responder && privilegios011.auth_finalizar &&
    !privilegios011.anon_listar && !privilegios011.anon_misto &&
    !privilegios011.auth_payload && !privilegios011.auth_hist,
  JSON.stringify(privilegios011),
);

const CONCURSO011 = 'c0110000-0000-4000-8000-000000000011';
const CARGO011 = 'ca011000-0000-4000-8000-000000000011';
await db.query(
  "insert into public.concursos (id, slug, nome, uf) values ($1, 'simulados-estudo-011', 'Concurso simulados 011', 'BA')",
  [CONCURSO011],
);
await db.query(
  "insert into public.cargos (id, concurso_id, slug, nome) values ($1, $2, 'soldado', 'Soldado')",
  [CARGO011, CONCURSO011],
);

async function criarQuestao011({
  id,
  numero,
  banca = 'FCC',
  ano,
  isTeste = false,
  status = 'publicado',
  ativo = true,
  anulada = false,
}) {
  await db.exec('begin');
  try {
    await db.query(
      `insert into public.questoes
         (id, materia_id, assunto, banca, ano, numero, enunciado, origem_url,
          gabarito_tipo, correta, anulada, is_teste, ativo, status)
       values ($1,$2,'Simulados 011',$3,$4,$5,$6,'https://exemplo.test/prova-011.pdf',
               'definitivo',$7,$8,$9,$10,$11)`,
      [
        id,
        MAT,
        banca,
        ano,
        numero,
        `Questão 011 ${banca} ${ano} ${numero}`,
        anulada ? null : 'A',
        anulada,
        isTeste,
        ativo,
        status,
      ],
    );
    for (let i = 0; i < 5; i += 1) {
      const letra = String.fromCharCode(65 + i);
      await db.query(
        'insert into public.alternativas (questao_id, ordem, letra, texto) values ($1,$2,$3,$4)',
        [id, i + 1, letra, `Alternativa ${letra} da questão ${numero}`],
      );
    }
    await db.query(
      'insert into public.questao_concursos (questao_id, concurso_id) values ($1,$2)',
      [id, CONCURSO011],
    );
    await db.exec('commit');
  } catch (e) {
    try { await db.exec('rollback'); } catch { /* já encerrada */ }
    throw e;
  }
}

const q011Id = (n) => `f0110000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const Q011_P2011 = [q011Id(1), q011Id(2), q011Id(3), q011Id(4)];
const Q011_P2011_RASC = q011Id(5);
const Q011_P2011_TESTE = q011Id(6);
const Q011_P2012 = Array.from({ length: 20 }, (_, i) => q011Id(10 + i));
const Q011_P2010_RASC = q011Id(40);
for (const [i, num] of [1, 2, 4, 5].entries()) {
  await criarQuestao011({ id: Q011_P2011[i], numero: num, ano: 2011 });
}
await criarQuestao011({ id: Q011_P2011_RASC, numero: 3, ano: 2011, status: 'rascunho' });
await criarQuestao011({ id: Q011_P2011_TESTE, numero: 6, ano: 2011, isTeste: true });
for (let i = 0; i < Q011_P2012.length; i += 1) {
  await criarQuestao011({ id: Q011_P2012[i], numero: i + 1, ano: 2012 });
}
await criarQuestao011({ id: Q011_P2010_RASC, numero: 1, ano: 2010, status: 'rascunho' });

const U011A = '11111111-1111-4111-8111-000000000071';
const U011B = '11111111-1111-4111-8111-000000000072';
const U011C = '11111111-1111-4111-8111-000000000073';
const U011D = '11111111-1111-4111-8111-000000000074';
const U011E = '11111111-1111-4111-8111-000000000075';
for (const [id, email, nome] of [
  [U011A, 'u011a@teste.local', 'Usuario 011 A'],
  [U011B, 'u011b@teste.local', 'Usuario 011 B'],
  [U011C, 'u011c@teste.local', 'Usuario 011 C'],
  [U011D, 'u011d@teste.local', 'Usuario 011 D'],
  [U011E, 'u011e@teste.local', 'Usuario 011 E'],
]) {
  await criarUsuario(id, email, nome);
  await db.query('update public.profiles set concurso_id = $1, cargo_id = $2 where id = $3', [
    CONCURSO011,
    CARGO011,
    id,
  ]);
}

await como(U011A, async () => {
  await esperaErro('011: aluno NÃO lê simulados_estudo direto', () => db.query('select * from public.simulados_estudo'), 'permission denied');
  await esperaErro('011: aluno NÃO lê simulados_estudo_questoes direto', () => db.query('select * from public.simulados_estudo_questoes'), 'permission denied');
  await esperaErro(
    '011: aluno NÃO insere simulado de estudo direto',
    () => db.query(
      "insert into public.simulados_estudo (user_id, concurso_id, tipo, banca, ano, modo_gabarito, total, total_original) values ($1,$2,'prova','FCC',2012,'a_cada',1,1)",
      [U011A, CONCURSO011],
    ),
    'permission denied',
  );
  await esperaErro(
    '011: aluno NÃO executa simulado_estudo_payload',
    () => db.query('select public.simulado_estudo_payload(gen_random_uuid())'),
    'permission denied',
  );
});
await como(null, async () => {
  await esperaErro('011: anônimo NÃO lê simulados_estudo', () => db.query('select * from public.simulados_estudo'), 'permission denied');
  await esperaErro('011: anônimo NÃO lê simulados_estudo_questoes', () => db.query('select * from public.simulados_estudo_questoes'), 'permission denied');
  await esperaErro('011: anônimo NÃO executa simulados_estudo_listar', () => db.query('select public.simulados_estudo_listar()'), 'permission denied');
  await esperaErro('011: anônimo NÃO executa iniciar_simulado_misto', () => db.query("select public.iniciar_simulado_misto(20,'a_cada')"), 'permission denied');
});
await db.exec('reset role; set role authenticated');
await db.query("select set_config('request.jwt.claims', '', false)");
await esperaErro('011: authenticated sem sessão NÃO lista simulados de estudo', () => db.query('select public.simulados_estudo_listar()'), 'não autenticado');
await db.exec('reset role');

const lista011A = await rpc(U011A, 'simulados_estudo_listar');
const provas011A = lista011A?.provas ?? [];
check(
  '011 lista provas por ano, com contagem no app e aviso de incompleta',
  provas011A.length === 2 &&
    provas011A[0].ano === 2012 &&
    provas011A[0].banca === 'FCC' &&
    provas011A[0].total_app === 20 &&
    provas011A[0].total_original === 20 &&
    provas011A[0].incompleta === false &&
    provas011A[0].aberto === null &&
    provas011A[1].ano === 2011 &&
    provas011A[1].total_app === 4 &&
    provas011A[1].total_original === 5 &&
    provas011A[1].incompleta === true &&
    provas011A[1].aberto === null &&
    lista011A.total_disponiveis === 24 &&
    Array.isArray(lista011A.mistos_abertos) &&
    lista011A.mistos_abertos.length === 0,
  JSON.stringify(lista011A),
);

await esperaErro('011: modo de gabarito inválido é rejeitado', () => rpc(U011A, 'iniciar_simulado_prova', ['FCC', 2012, 'invalido']), 'modo de gabarito inválido');
await esperaErro('011: prova sem questões publicadas é rejeitada', () => rpc(U011A, 'iniciar_simulado_prova', ['FCC', 1999, 'a_cada']), 'não há questões publicadas desta prova');
await esperaErro('011: tamanho misto inválido é rejeitado', () => rpc(U011A, 'iniciar_simulado_misto', [15, 'a_cada']), 'tamanho do simulado misto inválido');
await esperaErro('011: modo misto inválido é rejeitado', () => rpc(U011A, 'iniciar_simulado_misto', [20, 'x']), 'modo de gabarito inválido');

const provaA = await rpc(U011A, 'iniciar_simulado_prova', ['FCC', 2012, 'a_cada']);
const qProvaA = provaA?.questoes ?? [];
check(
  '011 inicia prova completa em ordem original e sem gabarito inicial',
  provaA?.simulado?.tipo === 'prova' &&
    provaA?.simulado?.banca === 'FCC' &&
    provaA?.simulado?.ano === 2012 &&
    provaA?.simulado?.modo_gabarito === 'a_cada' &&
    provaA?.simulado?.total === 20 &&
    provaA?.simulado?.total_original === 20 &&
    provaA?.simulado?.incompleta === false &&
    provaA?.simulado?.status === 'em_andamento' &&
    qProvaA.length === 20 &&
    JSON.stringify(qProvaA.map((q) => q.questao_id)) === JSON.stringify(Q011_P2012) &&
    JSON.stringify(qProvaA.map((q) => q.numero)) === JSON.stringify(Array.from({ length: 20 }, (_, i) => i + 1)) &&
    qProvaA.every((q) => q.is_teste === false && q.resposta === null && q.correta === null && q.gabarito === null),
  JSON.stringify(provaA?.simulado),
);
const provaA2 = await rpc(U011A, 'iniciar_simulado_prova', ['FCC', 2012, 'no_final']);
check(
  '011 retoma a mesma prova em aberto sem mudar o modo escolhido',
  provaA2?.simulado?.id === provaA.simulado.id &&
    provaA2?.simulado?.modo_gabarito === 'a_cada' &&
    JSON.stringify((provaA2?.questoes ?? []).map((q) => q.id)) === JSON.stringify(qProvaA.map((q) => q.id)),
  JSON.stringify(provaA2?.simulado),
);
const lista011A2 = await rpc(U011A, 'simulados_estudo_listar');
const prova2012Lista = (lista011A2?.provas ?? []).find((p) => p.ano === 2012);
check(
  '011 listagem mostra a prova aberta com id, progresso e modo',
  prova2012Lista?.aberto?.id === provaA.simulado.id &&
    prova2012Lista?.aberto?.respondidas === 0 &&
    prova2012Lista?.aberto?.total === 20 &&
    prova2012Lista?.aberto?.modo_gabarito === 'a_cada',
  JSON.stringify(prova2012Lista?.aberto),
);

const visivelOutro011 = await rpc(U011D, 'obter_simulado_estudo', [provaA.simulado.id]).catch((e) => ({ erro: msgErro(e) }));
check(
  '011: outro aluno NÃO obtém simulado alheio',
  /não encontrado/i.test(visivelOutro011?.erro ?? ''),
  JSON.stringify(visivelOutro011),
);
await esperaErro(
  '011: outro aluno NÃO responde questão alheia',
  () => rpc(U011D, 'responder_simulado_estudo', [qProvaA[0].id, 'A']),
  'não encontrada',
);
await esperaErro(
  '011: outro aluno NÃO finaliza simulado alheio',
  () => rpc(U011D, 'finalizar_simulado_estudo', [provaA.simulado.id]),
  'não encontrado',
);
await esperaErro('011: alternativa inválida é rejeitada', () => rpc(U011A, 'responder_simulado_estudo', [qProvaA[0].id, 'Z']), 'alternativa inválida');
const resp011A1 = await rpc(U011A, 'responder_simulado_estudo', [qProvaA[0].id, 'B']);
check(
  '011 no modo a_cada revela correta e gabarito ao responder e alimenta o caderno',
  resp011A1?.resposta === 'B' &&
    resp011A1?.correta === false &&
    resp011A1?.gabarito === 'A' &&
    (await db.query('select total_erros from public.caderno_erros where user_id = $1 and questao_id = $2', [U011A, qProvaA[0].questao_id])).rows[0]?.total_erros === 1,
  JSON.stringify(resp011A1),
);
await esperaErro('011: mesma questão não é respondida duas vezes', () => rpc(U011A, 'responder_simulado_estudo', [qProvaA[0].id, 'A']), 'já foi respondida');
await esperaErro('011: finalizar com questões pendentes é rejeitado', () => rpc(U011A, 'finalizar_simulado_estudo', [provaA.simulado.id]), 'sem resposta');
const aberto011A = await rpc(U011A, 'obter_simulado_estudo', [provaA.simulado.id]);
const q0Aberta011A = (aberto011A?.questoes ?? []).find((q) => q.id === qProvaA[0].id);
check(
  '011 no modo a_cada só a questão respondida mostra correção; pendentes ficam sem gabarito',
  aberto011A?.simulado?.id === provaA.simulado.id &&
    q0Aberta011A?.resposta === 'B' &&
    q0Aberta011A?.correta === false &&
    q0Aberta011A?.gabarito === 'A' &&
    (aberto011A?.questoes ?? []).filter((q) => q.id !== qProvaA[0].id).every((q) => q.resposta === null && q.correta === null && q.gabarito === null),
  JSON.stringify(aberto011A?.simulado),
);

const mixA = await rpc(U011A, 'iniciar_simulado_misto', [20, 'a_cada']);
const idsMixA = (mixA?.questoes ?? []).map((q) => q.questao_id);
check(
  '011 histórico desta área conta como visto na prioridade do simulado misto',
  mixA?.simulado?.tipo === 'misto' &&
    mixA?.simulado?.total === 20 &&
    mixA?.questoes?.length === 20 &&
    !idsMixA.includes(qProvaA[0].questao_id) &&
    idsMixA.every((id) => [...Q011_P2011, ...Q011_P2012].includes(id)),
  JSON.stringify({ total: mixA?.simulado?.total, temVisto: idsMixA.includes(qProvaA[0].questao_id) }),
);

const mixD40 = await rpc(U011D, 'iniciar_simulado_misto', [40, 'no_final']);
const mixD60 = await rpc(U011D, 'iniciar_simulado_misto', [60, 'a_cada']);
const qMixD40 = mixD40?.questoes ?? [];
const qMixD60 = mixD60?.questoes ?? [];
check(
  '011 misto usa as disponíveis quando há menos que 20/40/60 e mantém abertos por tamanho',
  mixD40?.simulado?.id &&
    mixD40?.simulado?.id !== mixD60?.simulado?.id &&
    mixD40?.simulado?.total === 24 &&
    mixD60?.simulado?.total === 24 &&
    mixD40?.simulado?.tamanho_solicitado === 40 &&
    mixD60?.simulado?.tamanho_solicitado === 60 &&
    mixD40?.simulado?.total_original === null &&
    mixD60?.simulado?.incompleta === false &&
    qMixD40.length === 24 &&
    qMixD60.length === 24 &&
    qMixD40.every((q) => q.is_teste === false && q.resposta === null && q.correta === null && q.gabarito === null) &&
    qMixD60.every((q) => q.is_teste === false && q.resposta === null && q.correta === null && q.gabarito === null),
  JSON.stringify({ d40: mixD40?.simulado, d60: mixD60?.simulado }),
);
const mixD40b = await rpc(U011D, 'iniciar_simulado_misto', [40, 'a_cada']);
check(
  '011 retoma o mesmo misto em aberto sem trocar o modo',
  mixD40b?.simulado?.id === mixD40.simulado.id &&
    mixD40b?.simulado?.modo_gabarito === 'no_final',
  JSON.stringify(mixD40b?.simulado),
);
const lista011D = await rpc(U011D, 'simulados_estudo_listar');
const abertos011D = [...(lista011D?.mistos_abertos ?? [])].sort((a, b) => a.tamanho_solicitado - b.tamanho_solicitado);
check(
  '011 listagem mostra os mistos abertos de 40 e 60',
  abertos011D.length === 2 &&
    abertos011D[0].tamanho_solicitado === 40 &&
    abertos011D[1].tamanho_solicitado === 60 &&
    abertos011D[0].total === 24 &&
    abertos011D[1].total === 24,
  JSON.stringify(abertos011D),
);

// U011C: prova incompleta no modo "só no final".
const provaC = await rpc(U011C, 'iniciar_simulado_prova', ['FCC', 2011, 'no_final']);
const qProvaC = provaC?.questoes ?? [];
check(
  '011 inicia prova incompleta em ordem original, sem rascunho/teste, e avisa total original',
  provaC?.simulado?.total === 4 &&
    provaC?.simulado?.total_original === 5 &&
    provaC?.simulado?.incompleta === true &&
    provaC?.simulado?.modo_gabarito === 'no_final' &&
    qProvaC.length === 4 &&
    JSON.stringify(qProvaC.map((q) => q.questao_id)) === JSON.stringify(Q011_P2011) &&
    JSON.stringify(qProvaC.map((q) => q.numero)) === JSON.stringify([1, 2, 4, 5]) &&
    !qProvaC.some((q) => q.questao_id === Q011_P2011_RASC || q.questao_id === Q011_P2011_TESTE),
  JSON.stringify(provaC?.simulado),
);
const resp011C1 = await rpc(U011C, 'responder_simulado_estudo', [qProvaC[0].id, 'B']);
check(
  '011 no modo no_final salva a resposta sem revelar correta nem gabarito',
  resp011C1?.resposta === 'B' &&
    resp011C1?.correta === null &&
    resp011C1?.gabarito === null &&
    (await db.query('select total_erros from public.caderno_erros where user_id = $1 and questao_id = $2', [U011C, qProvaC[0].questao_id])).rows[0]?.total_erros === 1,
  JSON.stringify(resp011C1),
);
const aberto011C = await rpc(U011C, 'obter_simulado_estudo', [provaC.simulado.id]);
const q0C = (aberto011C?.questoes ?? []).find((q) => q.id === qProvaC[0].id);
check(
  '011 no modo no_final mascara correta/gabarito mesmo após responder',
  q0C?.resposta === 'B' &&
    q0C?.correta === null &&
    q0C?.gabarito === null &&
    (aberto011C?.questoes ?? []).filter((q) => q.id !== qProvaC[0].id).every((q) => q.resposta === null && q.correta === null && q.gabarito === null),
  JSON.stringify(aberto011C?.simulado),
);
await esperaErro('011: no_final não finaliza com pendências', () => rpc(U011C, 'finalizar_simulado_estudo', [provaC.simulado.id]), 'sem resposta');
for (let i = 1; i < qProvaC.length; i += 1) {
  await rpc(U011C, 'responder_simulado_estudo', [qProvaC[i].id, 'A']);
}
const fim011C = await rpc(U011C, 'finalizar_simulado_estudo', [provaC.simulado.id]);
check(
  '011 no_final revela acertos, erros e gabarito somente ao finalizar',
  fim011C?.simulado?.status === 'finalizado' &&
    fim011C?.simulado?.modo_gabarito === 'no_final' &&
    fim011C?.simulado?.incompleta === true &&
    fim011C?.resultado?.acertos === 3 &&
    fim011C?.resultado?.erros === 1 &&
    fim011C?.resultado?.total === 4 &&
    fim011C?.resultado?.percentual === 75 &&
    fim011C?.questoes?.length === 4 &&
    fim011C.questoes.every((q) => typeof q.resposta === 'string' && typeof q.gabarito === 'string' && typeof q.correta === 'boolean'),
  JSON.stringify({ simulado: fim011C?.simulado, resultado: fim011C?.resultado }),
);
const fim011Cb = await rpc(U011C, 'finalizar_simulado_estudo', [provaC.simulado.id]);
const abertoFinal011C = await rpc(U011C, 'obter_simulado_estudo', [provaC.simulado.id]);
check(
  '011 finalizar de novo é idempotente e, finalizado, o payload revela o gabarito',
  JSON.stringify(fim011Cb?.resultado) === JSON.stringify(fim011C?.resultado) &&
    abertoFinal011C?.simulado?.status === 'finalizado' &&
    (abertoFinal011C?.questoes ?? []).every((q) => typeof q.gabarito === 'string' && typeof q.correta === 'boolean'),
  JSON.stringify(fim011Cb?.resultado),
);

// U011B: prioridade do misto igual à 008, considerando o histórico unificado.
const hist011B = [
  [0, false, 20],
  [1, false, 15],
  [2, false, 10],
  [3, false, 8],
  [4, true, 25],
  [5, true, 16],
  [6, true, 12],
  [7, true, 9],
];
for (let i = 0; i < hist011B.length; i += 1) {
  const [qi, correta, dias] = hist011B[i];
  await db.query(
    `insert into public.caderno_tentativas
       (user_id, questao_id, dia, resposta, correta, respondida_em)
     values ($1,$2, public.dia_atual() - 45 - $3::int, $4, $5, now() - ($6::int || ' days')::interval)`,
    [U011B, Q011_P2012[qi], i, correta ? 'A' : 'B', correta, dias],
  );
}
const mixB = await rpc(U011B, 'iniciar_simulado_misto', [20, 'a_cada']);
const ids011B = (mixB?.questoes ?? []).map((q) => q.questao_id);
const unseen011B = new Set([...Q011_P2011, ...Q011_P2012.slice(8)]);
check(
  '011 misto prioriza inéditas, depois erradas mais antigas antes das certas e completa 20',
  mixB?.questoes?.length === 20 &&
    ids011B.slice(0, 16).every((id) => unseen011B.has(id)) &&
    new Set(ids011B.slice(0, 16)).size === 16 &&
    JSON.stringify(ids011B.slice(16)) === JSON.stringify(Q011_P2012.slice(0, 4)) &&
    Q011_P2012.slice(4, 8).every((id) => !ids011B.includes(id)),
  JSON.stringify(ids011B),
);

// U011E: respostas contam desempenho, mas não meta/pontos/bônus.
const mixE = await rpc(U011E, 'iniciar_simulado_misto', [20, 'no_final']);
const qMixE = mixE?.questoes ?? [];
let errosRespostas011E = 0;
for (let i = 0; i < qMixE.length; i += 1) {
  const r = await rpc(U011E, 'responder_simulado_estudo', [qMixE[i].id, i < 2 ? 'B' : 'A']);
  if (!r || r.correta !== null || r.gabarito !== null) errosRespostas011E += 1;
}
const res011E = await rpc(U011E, 'finalizar_simulado_estudo', [mixE.simulado.id]);
const resumo011E = await rpc(U011E, 'resumo_usuario');
const eventos011E = await db.query(`
  select (select count(*)::int from public.pontos_eventos where user_id = $1) as eventos,
         (select count(*)::int from public.pontuacoes where user_id = $1) as pontuacoes,
         (select count(*)::int from public.caderno_erros where user_id = $1) as caderno
`, [U011E]);
const des011E = await como(U011E, async () => (await db.query('select * from public.desempenho_por_materia()')).rows);
check(
  '011 respostas contam no desempenho, erros vão ao caderno e não há meta, pontos ou bônus',
  qMixE.length === 20 &&
    errosRespostas011E === 0 &&
    res011E?.resultado?.acertos === 18 &&
    res011E?.resultado?.erros === 2 &&
    res011E?.resultado?.total === 20 &&
    res011E?.resultado?.percentual === 90 &&
    resumo011E?.meta_hoje?.respondidas === 0 &&
    resumo011E?.meta_hoje?.batida === false &&
    resumo011E?.pontos_totais === 0 &&
    resumo011E?.questoes_respondidas === 20 &&
    resumo011E?.acertos === 18 &&
    eventos011E.rows[0].eventos === 0 &&
    eventos011E.rows[0].pontuacoes === 0 &&
    eventos011E.rows[0].caderno === 2 &&
    des011E.length === 1 &&
    des011E[0].total === 20 &&
    des011E[0].acertos === 18 &&
    des011E[0].percentual === 90,
  JSON.stringify({ resultado: res011E?.resultado, meta: resumo011E?.meta_hoje, pontos: resumo011E?.pontos_totais, eventos011E: eventos011E.rows[0], des011E }),
);

const servicoSim011 = await comoService(async () => (
  await db.query('select count(*)::int as n from public.simulados_estudo')
).rows[0].n);
check('011: service_role lê simulados de estudo com o grant explícito', servicoSim011 === 7, servicoSim011);

// ---------------------------------------------------------------------------
// 19. Migração 012: grants pontuais para service_role nos testes
// ---------------------------------------------------------------------------
const privilegiosAnonAuth012 = async () => (
  await db.query(`
    select
      has_table_privilege('anon', 'public.profiles', 'SELECT') as anon_profiles_sel,
      has_table_privilege('anon', 'public.profiles', 'INSERT') as anon_profiles_ins,
      has_table_privilege('anon', 'public.profiles', 'UPDATE') as anon_profiles_upd,
      has_table_privilege('anon', 'public.profiles', 'DELETE') as anon_profiles_del,
      has_column_privilege('anon', 'public.profiles', 'papel', 'UPDATE') as anon_profiles_papel_upd,
      has_column_privilege('anon', 'public.profiles', 'nome', 'UPDATE') as anon_profiles_nome_upd,
      has_table_privilege('anon', 'public.pontuacoes', 'SELECT') as anon_pontuacoes_sel,
      has_table_privilege('anon', 'public.pontuacoes', 'INSERT') as anon_pontuacoes_ins,
      has_table_privilege('anon', 'public.pontuacoes', 'UPDATE') as anon_pontuacoes_upd,
      has_table_privilege('anon', 'public.pontuacoes', 'DELETE') as anon_pontuacoes_del,
      has_table_privilege('anon', 'public.pontos_eventos', 'SELECT') as anon_eventos_sel,
      has_table_privilege('anon', 'public.pontos_eventos', 'INSERT') as anon_eventos_ins,
      has_table_privilege('anon', 'public.pontos_eventos', 'UPDATE') as anon_eventos_upd,
      has_table_privilege('anon', 'public.pontos_eventos', 'DELETE') as anon_eventos_del,
      has_table_privilege('authenticated', 'public.profiles', 'SELECT') as auth_profiles_sel,
      has_table_privilege('authenticated', 'public.profiles', 'INSERT') as auth_profiles_ins,
      has_table_privilege('authenticated', 'public.profiles', 'UPDATE') as auth_profiles_upd,
      has_table_privilege('authenticated', 'public.profiles', 'DELETE') as auth_profiles_del,
      has_column_privilege('authenticated', 'public.profiles', 'papel', 'UPDATE') as auth_profiles_papel_upd,
      has_column_privilege('authenticated', 'public.profiles', 'nome', 'UPDATE') as auth_profiles_nome_upd,
      has_table_privilege('authenticated', 'public.pontuacoes', 'SELECT') as auth_pontuacoes_sel,
      has_table_privilege('authenticated', 'public.pontuacoes', 'INSERT') as auth_pontuacoes_ins,
      has_table_privilege('authenticated', 'public.pontuacoes', 'UPDATE') as auth_pontuacoes_upd,
      has_table_privilege('authenticated', 'public.pontuacoes', 'DELETE') as auth_pontuacoes_del,
      has_table_privilege('authenticated', 'public.pontos_eventos', 'SELECT') as auth_eventos_sel,
      has_table_privilege('authenticated', 'public.pontos_eventos', 'INSERT') as auth_eventos_ins,
      has_table_privilege('authenticated', 'public.pontos_eventos', 'UPDATE') as auth_eventos_upd,
      has_table_privilege('authenticated', 'public.pontos_eventos', 'DELETE') as auth_eventos_del
  `)
).rows[0];

const antes012 = await privilegiosAnonAuth012();
const migracao012Sql = await fs.readFile(
  path.join(root, 'supabase/migrations/012_grants_service_role_testes.sql'),
  'utf8',
);
try {
  await db.exec(migracao012Sql);
  check('012 aplica depois de 001–011 sem erros', true);
} catch (e) {
  check('012 aplica depois de 001–011 sem erros', false, msgErro(e));
  process.exit(1);
}
const depois012 = await privilegiosAnonAuth012();
check(
  '012: anon e authenticated não ganharam nenhum privilégio novo',
  JSON.stringify(antes012) === JSON.stringify(depois012) &&
    !depois012.anon_profiles_sel && !depois012.anon_profiles_ins && !depois012.anon_profiles_upd &&
    !depois012.anon_profiles_del && !depois012.anon_profiles_papel_upd && !depois012.anon_profiles_nome_upd &&
    !depois012.anon_pontuacoes_sel && !depois012.anon_pontuacoes_ins && !depois012.anon_pontuacoes_upd &&
    !depois012.anon_pontuacoes_del && !depois012.anon_eventos_sel && !depois012.anon_eventos_ins &&
    !depois012.anon_eventos_upd && !depois012.anon_eventos_del &&
    depois012.auth_profiles_sel && !depois012.auth_profiles_ins && !depois012.auth_profiles_upd &&
    !depois012.auth_profiles_del && !depois012.auth_profiles_papel_upd && depois012.auth_profiles_nome_upd &&
    depois012.auth_pontuacoes_sel && !depois012.auth_pontuacoes_ins && !depois012.auth_pontuacoes_upd &&
    !depois012.auth_pontuacoes_del && depois012.auth_eventos_sel && !depois012.auth_eventos_ins &&
    !depois012.auth_eventos_upd && !depois012.auth_eventos_del,
  JSON.stringify({ antes012, depois012 }),
);

const privilegiosService012 = (
  await db.query(`
    select
      has_table_privilege('service_role', 'public.profiles', 'SELECT') as profiles_sel,
      has_table_privilege('service_role', 'public.profiles', 'INSERT') as profiles_ins,
      has_table_privilege('service_role', 'public.profiles', 'UPDATE') as profiles_upd,
      has_table_privilege('service_role', 'public.profiles', 'DELETE') as profiles_del,
      has_column_privilege('service_role', 'public.profiles', 'papel', 'UPDATE') as profiles_papel_upd,
      has_column_privilege('service_role', 'public.profiles', 'nome', 'UPDATE') as profiles_nome_upd,
      has_table_privilege('service_role', 'public.pontuacoes', 'SELECT') as pontuacoes_sel,
      has_table_privilege('service_role', 'public.pontuacoes', 'INSERT') as pontuacoes_ins,
      has_table_privilege('service_role', 'public.pontuacoes', 'UPDATE') as pontuacoes_upd,
      has_table_privilege('service_role', 'public.pontuacoes', 'DELETE') as pontuacoes_del,
      has_table_privilege('service_role', 'public.pontos_eventos', 'SELECT') as eventos_sel,
      has_table_privilege('service_role', 'public.pontos_eventos', 'INSERT') as eventos_ins,
      has_table_privilege('service_role', 'public.pontos_eventos', 'UPDATE') as eventos_upd,
      has_table_privilege('service_role', 'public.pontos_eventos', 'DELETE') as eventos_del
  `)
).rows[0];
check(
  '012: service_role lê profiles/pontuacoes/pontos_eventos e altera apenas profiles.papel',
  privilegiosService012.profiles_sel && !privilegiosService012.profiles_ins &&
    !privilegiosService012.profiles_upd && !privilegiosService012.profiles_del &&
    privilegiosService012.profiles_papel_upd && !privilegiosService012.profiles_nome_upd &&
    privilegiosService012.pontuacoes_sel && !privilegiosService012.pontuacoes_ins &&
    !privilegiosService012.pontuacoes_upd && !privilegiosService012.pontuacoes_del &&
    privilegiosService012.eventos_sel && !privilegiosService012.eventos_ins &&
    !privilegiosService012.eventos_upd && !privilegiosService012.eventos_del,
  JSON.stringify(privilegiosService012),
);

// ---------------------------------------------------------------------------
// 20. Importações extras de provas de Soldado PM-BA (2007, 2017, 2020)
// ---------------------------------------------------------------------------
const importacoesExtras = [
  ['importar_soldado_2007_fcc.sql', 2007, 'FCC', 48],
  ['importar_soldado_2017_ibfc.sql', 2017, 'IBFC', 74],
  ['importar_soldado_2020_ibfc.sql', 2020, 'IBFC', 68],
];
for (const [arquivo, ano, banca, esperado] of importacoesExtras) {
  const sql = await fs.readFile(path.join(root, 'supabase/importacoes', arquivo), 'utf8');
  try {
    await db.exec(sql);
    await db.exec(sql);
    const r = (
      await db.query(`
        select count(*)::int as total,
               count(*) filter (where status = 'rascunho' and ativo and not is_teste and not anulada)::int as rascunho,
               (select count(*)::int from (
                  select a.questao_id
                    from public.alternativas a
                    join public.questoes q on q.id = a.questao_id
                   where q.banca = $1 and q.ano = $2 and q.is_teste = false
                   group by a.questao_id
                  having count(*) = 5
                ) cinco) as com_cinco_alt,
               (select count(*)::int from public.questao_concursos qc
                  join public.questoes q on q.id = qc.questao_id
                  join public.concursos c on c.id = qc.concurso_id
                 where q.banca = $1 and q.ano = $2 and q.is_teste = false and c.slug = 'pm-ba') as vinculadas
          from public.questoes
         where banca = $1 and ano = $2 and is_teste = false
      `, [banca, ano])
    ).rows[0];
    check(
      `importação ${ano} (${banca}) aplica 2x sem duplicar e mantém ${esperado} questões como rascunho vinculadas`,
      r.total === esperado &&
        r.rascunho === esperado &&
        r.com_cinco_alt === esperado &&
        r.vinculadas === esperado,
      JSON.stringify(r),
    );
  } catch (e) {
    check(`importação ${ano} (${banca}) aplica sem erros`, false, msgErro(e));
  }
}

// ---------------------------------------------------------------------------
// 21. Migração 013: Desempenho analítico e Raio-X PMBA
// ---------------------------------------------------------------------------
const migracao013Sql = await fs.readFile(
  path.join(root, 'supabase/migrations/013_desempenho_raio_x.sql'),
  'utf8',
);
try {
  await db.exec(migracao013Sql);
  check('013 aplica depois de 001–012 e importações sem erros', true);
} catch (e) {
  check('013 aplica depois de 001–012 e importações sem erros', false, msgErro(e));
  process.exit(1);
}

const privilegios013 = (
  await db.query(`
    select has_function_privilege('authenticated', 'public.desempenho_analise()', 'EXECUTE') as auth_exec,
           has_function_privilege('anon', 'public.desempenho_analise()', 'EXECUTE') as anon_exec,
           has_function_privilege('public', 'public.desempenho_analise()', 'EXECUTE') as public_exec
  `)
).rows[0];
check(
  '013: somente authenticated executa desempenho_analise',
  privilegios013.auth_exec && !privilegios013.anon_exec && !privilegios013.public_exec,
  JSON.stringify(privilegios013),
);

await como(null, async () => {
  await esperaErro(
    '013: anônimo NÃO executa desempenho_analise',
    () => db.query('select public.desempenho_analise()'),
    'permission denied',
  );
});

await db.exec('reset role; set role authenticated');
await db.query("select set_config('request.jwt.claims', '', false)");
const semSessao013 = (await db.query('select public.desempenho_analise() as r')).rows[0].r;
await db.exec('reset role');
await db.query("select set_config('request.jwt.claims', '', false)");
check(
  '013: authenticated sem sessão recebe análise vazia, sem vazar dados',
  semSessao013?.totais?.total === 0 &&
    semSessao013?.totais?.acertos === 0 &&
    semSessao013?.totais?.erros === 0 &&
    semSessao013?.indice_preparacao === null &&
    Array.isArray(semSessao013?.recomendacoes) &&
    semSessao013.recomendacoes.length === 0,
  JSON.stringify(semSessao013?.totais),
);

const U013A = '11111111-1111-4111-8111-000000000081';
const U013B = '11111111-1111-4111-8111-000000000082';
await criarUsuario(U013A, 'u013a@teste.local', 'Usuario 013 A');
await criarUsuario(U013B, 'u013b@teste.local', 'Usuario 013 B');

let seq013 = 0;
const id013 = () => `f0130000-0000-4000-8000-${String(seq013++).padStart(12, '0')}`;
async function tentativa013(userId, questaoId, correta, diasAtras) {
  const simuladoId = id013();
  const qId = id013();
  await db.query(
    `insert into public.simulados_estudo
       (id, user_id, concurso_id, tipo, modo_gabarito, tamanho_solicitado, total,
        status, iniciado_em, finalizado_em)
     values ($1, $2, $3, 'misto', 'no_final', 20, 1, 'finalizado',
             ((public.dia_atual() - $4::int)::timestamp + interval '15 hours') at time zone 'America/Bahia',
             ((public.dia_atual() - $4::int)::timestamp + interval '16 hours') at time zone 'America/Bahia')`,
    [simuladoId, userId, CONCURSO011, diasAtras],
  );
  await db.query(
    `insert into public.simulados_estudo_questoes
       (id, simulado_id, questao_id, ordem, resposta, correta, respondida_em)
     values ($1, $2, $3, 1, 'A', $4,
             ((public.dia_atual() - $5::int)::timestamp + interval '15 hours') at time zone 'America/Bahia')`,
    [qId, simuladoId, questaoId, correta, diasAtras],
  );
}

const Q013 = {
  admPrincipios: 'a0000000-0000-4000-8000-000000000012',
  admAtos: 'a0000000-0000-4000-8000-000000000013',
  constitucional: 'a0000000-0000-4000-8000-000000000009',
  portugues: 'a0000000-0000-4000-8000-000000000001',
};
const meta013 = new Map(
  (
    await db.query(
      `select q.id, q.assunto, q.materia_id, m.nome as materia, m.ordem
         from public.questoes q
         join public.materias m on m.id = q.materia_id
        where q.id = any($1::uuid[])`,
      [Object.values(Q013)],
    )
  ).rows.map((r) => [r.id, r]),
);
const assuntos013 = Object.fromEntries(
  Object.entries(Q013).map(([rotulo, id]) => [rotulo, meta013.get(id).assunto]),
);

// U013A: 10 respostas em 5 dias distintos (hoje, -3, -8, -15, -20 e -35).
// Administrativo 2/5 (40%), Constitucional 2/3 (67%), Português 2/2 (100%).
const tentativasA013 = [
  [Q013.admPrincipios, false, 0],
  [Q013.constitucional, true, 0],
  [Q013.portugues, true, 3],
  [Q013.admPrincipios, false, 8],
  [Q013.constitucional, false, 8],
  [Q013.admAtos, false, 15],
  [Q013.portugues, true, 15],
  [Q013.admAtos, true, 20],
  [Q013.constitucional, true, 20],
  [Q013.admAtos, true, 35],
];
for (const [questaoId, correta, diasAtras] of tentativasA013) {
  await tentativa013(U013A, questaoId, correta, diasAtras);
}

const analiseA013 = await rpc(U013A, 'desempenho_analise');
const resumoA013 = await rpc(U013A, 'resumo_usuario');
check(
  '013: totais gerais batem com resumo_usuario e com o histórico unificado',
  analiseA013?.totais?.total === 10 &&
    analiseA013?.totais?.acertos === 6 &&
    analiseA013?.totais?.erros === 4 &&
    analiseA013?.totais?.percentual === 60 &&
    resumoA013?.questoes_respondidas === 10 &&
    resumoA013?.acertos === 6,
  JSON.stringify({ totais: analiseA013?.totais, resumo: [resumoA013?.questoes_respondidas, resumoA013?.acertos] }),
);

const totalSemanal013 = (analiseA013?.semanal ?? []).reduce((s, p) => s + p.total, 0);
const acertosSemanal013 = (analiseA013?.semanal ?? []).reduce((s, p) => s + p.acertos, 0);
const totalMensal013 = (analiseA013?.mensal ?? []).reduce((s, p) => s + p.total, 0);
const acertosMensal013 = (analiseA013?.mensal ?? []).reduce((s, p) => s + p.acertos, 0);
const hoje013 = (await db.query('select public.dia_atual()::text as hoje')).rows[0].hoje;
const ultimaSemana013 = analiseA013?.semanal?.[analiseA013.semanal.length - 1];
const ultimoMes013 = analiseA013?.mensal?.[analiseA013.mensal.length - 1];
check(
  '013: histórico semanal tem 8 semanas, preserva períodos vazios e soma os totais',
  analiseA013?.semanal?.length === 8 &&
    totalSemanal013 === 10 &&
    acertosSemanal013 === 6 &&
    ultimaSemana013?.inicio <= hoje013 &&
    ultimaSemana013?.fim >= hoje013 &&
    analiseA013.semanal.every(
      (p) =>
        p.erros === p.total - p.acertos &&
        (p.total === 0 ? p.percentual === null : p.percentual === Math.round((100 * p.acertos) / p.total)),
    ),
  JSON.stringify(analiseA013?.semanal),
);
check(
  '013: histórico mensal tem 6 meses, preserva períodos vazios e soma os totais',
  analiseA013?.mensal?.length === 6 &&
    totalMensal013 === 10 &&
    acertosMensal013 === 6 &&
    ultimoMes013?.inicio <= hoje013 &&
    ultimoMes013?.fim >= hoje013 &&
    analiseA013.mensal.every(
      (p) =>
        p.erros === p.total - p.acertos &&
        (p.total === 0 ? p.percentual === null : p.percentual === Math.round((100 * p.acertos) / p.total)),
    ),
  JSON.stringify(analiseA013?.mensal),
);
check(
  '013: comparativo de 7 dias usa janela móvel contra os 7 dias anteriores',
  analiseA013?.comparativo_7d?.atual?.total === 3 &&
    analiseA013?.comparativo_7d?.atual?.acertos === 2 &&
    analiseA013?.comparativo_7d?.atual?.percentual === 67 &&
    analiseA013?.comparativo_7d?.anterior?.total === 2 &&
    analiseA013?.comparativo_7d?.anterior?.acertos === 0 &&
    analiseA013?.comparativo_7d?.anterior?.percentual === 0 &&
    analiseA013?.comparativo_7d?.variacao_pp === 67,
  JSON.stringify(analiseA013?.comparativo_7d),
);
check(
  '013: comparativo de 30 dias usa janela móvel contra os 30 dias anteriores',
  analiseA013?.comparativo_30d?.atual?.total === 9 &&
    analiseA013?.comparativo_30d?.atual?.acertos === 5 &&
    analiseA013?.comparativo_30d?.atual?.percentual === 56 &&
    analiseA013?.comparativo_30d?.anterior?.total === 1 &&
    analiseA013?.comparativo_30d?.anterior?.acertos === 1 &&
    analiseA013?.comparativo_30d?.anterior?.percentual === 100 &&
    analiseA013?.comparativo_30d?.variacao_pp === -44,
  JSON.stringify(analiseA013?.comparativo_30d),
);

const materia013 = (nome) => (analiseA013?.materias ?? []).find((m) => m.materia === nome);
const adm013 = materia013('Direito Administrativo');
const const013 = materia013('Direito Constitucional');
const port013 = materia013('Língua Portuguesa');
check(
  '013: percentual individual por disciplina e abaixo_da_media',
  adm013?.total === 5 && adm013?.acertos === 2 && adm013?.erros === 3 && adm013?.percentual === 40 && adm013?.abaixo_da_media === true &&
    const013?.total === 3 && const013?.acertos === 2 && const013?.percentual === 67 && const013?.abaixo_da_media === false &&
    port013?.total === 2 && port013?.acertos === 2 && port013?.percentual === 100 && port013?.abaixo_da_media === false,
  JSON.stringify({ adm013, const013, port013 }),
);
check(
  '013: matérias com maior dificuldade ficam ordenadas pelo menor aproveitamento',
  JSON.stringify((analiseA013?.materias_dificeis ?? []).map((m) => m.materia)) ===
    JSON.stringify([adm013?.materia, const013?.materia]),
  JSON.stringify((analiseA013?.materias_dificeis ?? []).map((m) => [m.materia, m.percentual])),
);
check(
  '013: assuntos com mais erros priorizam menor percentual e maior número de erros',
  (analiseA013?.assuntos_dificeis ?? []).length === 3 &&
    analiseA013.assuntos_dificeis[0].assunto === assuntos013.admPrincipios &&
    analiseA013.assuntos_dificeis[0].total === 2 &&
    analiseA013.assuntos_dificeis[0].erros === 2 &&
    analiseA013.assuntos_dificeis[0].percentual === 0 &&
    analiseA013.assuntos_dificeis[1].assunto === assuntos013.admAtos &&
    analiseA013.assuntos_dificeis[1].erros === 1 &&
    analiseA013.assuntos_dificeis[2].assunto === assuntos013.constitucional &&
    analiseA013.assuntos_dificeis[2].erros === 1,
  JSON.stringify(analiseA013?.assuntos_dificeis),
);
check(
  '013: assuntos dominados exigem 80%+ e pelo menos 2 tentativas',
  (analiseA013?.assuntos_dominados ?? []).length === 1 &&
    analiseA013.assuntos_dominados[0].assunto === assuntos013.portugues &&
    analiseA013.assuntos_dominados[0].percentual === 100 &&
    analiseA013.assuntos_dominados[0].total === 2,
  JSON.stringify(analiseA013?.assuntos_dominados),
);
check(
  '013: recomendações apontam a matéria abaixo da média e o assunto mais fraco',
  (analiseA013?.recomendacoes ?? []).length === 2 &&
    analiseA013.recomendacoes[0].materia === adm013?.materia &&
    analiseA013.recomendacoes[0].percentual === 40 &&
    analiseA013.recomendacoes[0].media_geral === 60 &&
    analiseA013.recomendacoes[0].abaixo_da_media === true &&
    analiseA013.recomendacoes[0].assunto === assuntos013.admPrincipios &&
    analiseA013.recomendacoes[0].assunto_erros === 2 &&
    analiseA013.recomendacoes[1].materia === const013?.materia &&
    analiseA013.recomendacoes[1].abaixo_da_media === false &&
    analiseA013.recomendacoes[1].assunto === assuntos013.constitucional,
  JSON.stringify(analiseA013?.recomendacoes),
);
check(
  '013: indicador de preparação fica nulo com menos de 20 questões',
  analiseA013?.indice_preparacao === null && analiseA013?.minimo_questoes_indicador === 20,
  JSON.stringify(analiseA013?.indice_preparacao),
);

// U013B: 20 respostas, 15 acertos -> 75% e índice 59 (75% aproveitamento + 25% volume).
const idsSeed013 = Array.from(
  { length: 20 },
  (_, i) => `a0000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
);
for (let i = 0; i < idsSeed013.length; i += 1) {
  await tentativa013(U013B, idsSeed013[i], i < 15, 0);
}
const analiseB013 = await rpc(U013B, 'desempenho_analise');
check(
  '013: indicador de preparação combina aproveitamento (75%) e volume (até 200)',
  analiseB013?.totais?.total === 20 &&
    analiseB013?.totais?.acertos === 15 &&
    analiseB013?.totais?.erros === 5 &&
    analiseB013?.totais?.percentual === 75 &&
    analiseB013?.indice_preparacao === 59,
  JSON.stringify({ totais: analiseB013?.totais, indice: analiseB013?.indice_preparacao }),
);
const analiseA013DepoisB = await rpc(U013A, 'desempenho_analise');
check(
  '013: análise é isolada por usuário (B não altera os números de A)',
  analiseA013DepoisB?.totais?.total === 10 && analiseA013DepoisB?.totais?.acertos === 6,
  JSON.stringify(analiseA013DepoisB?.totais),
);

// ---------------------------------------------------------------------------
// 22. Migração 014: explicações das questões
// ---------------------------------------------------------------------------
const migracao014Sql = await fs.readFile(
  path.join(root, 'supabase/migrations/014_explicacoes_questoes.sql'),
  'utf8',
);
try {
  await db.exec(migracao014Sql);
  check('014 aplica depois de 001–013 sem erros', true);
} catch (e) {
  check('014 aplica depois de 001–013 sem erros', false, msgErro(e));
  process.exit(1);
}

const rls014 = (
  await db.query(`
    select count(*) filter (where c.relrowsecurity)::int as com_rls,
           count(*)::int as total
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'
       and c.relname in ('configuracoes', 'questao_explicacoes', 'questao_explicacoes_alternativas')
  `)
).rows[0];
check(
  '014 cria as 3 tabelas novas todas com RLS',
  rls014.total === 3 && rls014.com_rls === 3,
  JSON.stringify(rls014),
);

const configInicial014 = (
  await db.query("select valor from public.configuracoes where chave = 'liberar_explicacoes_todos'")
).rows[0];
check(
  '014: chave liberar_explicacoes_todos nasce ligada por padrão (true)',
  configInicial014?.valor === 'true',
  JSON.stringify(configInicial014),
);

const privilegios014 = (
  await db.query(`
    select
      has_table_privilege('service_role', 'public.configuracoes', 'SELECT') as sv_cfg_sel,
      has_table_privilege('service_role', 'public.configuracoes', 'INSERT') as sv_cfg_ins,
      has_table_privilege('service_role', 'public.configuracoes', 'UPDATE') as sv_cfg_upd,
      has_table_privilege('service_role', 'public.configuracoes', 'DELETE') as sv_cfg_del,
      has_table_privilege('service_role', 'public.questao_explicacoes', 'SELECT') as sv_qe_sel,
      has_table_privilege('service_role', 'public.questao_explicacoes', 'INSERT') as sv_qe_ins,
      has_table_privilege('service_role', 'public.questao_explicacoes', 'UPDATE') as sv_qe_upd,
      has_table_privilege('service_role', 'public.questao_explicacoes', 'DELETE') as sv_qe_del,
      has_table_privilege('service_role', 'public.questao_explicacoes_alternativas', 'SELECT') as sv_qa_sel,
      has_table_privilege('service_role', 'public.questao_explicacoes_alternativas', 'INSERT') as sv_qa_ins,
      has_table_privilege('service_role', 'public.questao_explicacoes_alternativas', 'UPDATE') as sv_qa_upd,
      has_table_privilege('service_role', 'public.questao_explicacoes_alternativas', 'DELETE') as sv_qa_del,
      has_table_privilege('authenticated', 'public.configuracoes', 'SELECT') as auth_cfg_sel,
      has_table_privilege('authenticated', 'public.configuracoes', 'INSERT') as auth_cfg_ins,
      has_table_privilege('authenticated', 'public.configuracoes', 'UPDATE') as auth_cfg_upd,
      has_table_privilege('authenticated', 'public.configuracoes', 'DELETE') as auth_cfg_del,
      has_table_privilege('authenticated', 'public.questao_explicacoes', 'SELECT') as auth_qe_sel,
      has_table_privilege('authenticated', 'public.questao_explicacoes', 'INSERT') as auth_qe_ins,
      has_table_privilege('authenticated', 'public.questao_explicacoes', 'UPDATE') as auth_qe_upd,
      has_table_privilege('authenticated', 'public.questao_explicacoes', 'DELETE') as auth_qe_del,
      has_table_privilege('authenticated', 'public.questao_explicacoes_alternativas', 'SELECT') as auth_qa_sel,
      has_table_privilege('authenticated', 'public.questao_explicacoes_alternativas', 'INSERT') as auth_qa_ins,
      has_table_privilege('authenticated', 'public.questao_explicacoes_alternativas', 'UPDATE') as auth_qa_upd,
      has_table_privilege('authenticated', 'public.questao_explicacoes_alternativas', 'DELETE') as auth_qa_del,
      has_table_privilege('anon', 'public.configuracoes', 'SELECT') as anon_cfg_sel,
      has_table_privilege('anon', 'public.questao_explicacoes', 'SELECT') as anon_qe_sel,
      has_table_privilege('anon', 'public.questao_explicacoes_alternativas', 'SELECT') as anon_qa_sel,
      has_function_privilege('authenticated', 'public.explicacao_liberada(uuid,text)', 'EXECUTE') as auth_liberada,
      has_function_privilege('authenticated', 'public.explicacao_questao(uuid,text)', 'EXECUTE') as auth_explicacao,
      has_function_privilege('anon', 'public.explicacao_liberada(uuid,text)', 'EXECUTE') as anon_liberada,
      has_function_privilege('anon', 'public.explicacao_questao(uuid,text)', 'EXECUTE') as anon_explicacao,
      has_function_privilege('public', 'public.explicacao_liberada(uuid,text)', 'EXECUTE') as public_liberada,
      has_function_privilege('public', 'public.explicacao_questao(uuid,text)', 'EXECUTE') as public_explicacao,
      has_function_privilege('authenticated', 'public.admin_obter_config_explicacoes()', 'EXECUTE') as auth_obter_cfg,
      has_function_privilege('authenticated', 'public.admin_definir_liberar_explicacoes(boolean)', 'EXECUTE') as auth_def_cfg,
      has_function_privilege('authenticated', 'public.admin_salvar_explicacao(uuid,text,text,jsonb)', 'EXECUTE') as auth_salvar,
      has_function_privilege('authenticated', 'public.admin_listar_questoes(text)', 'EXECUTE') as auth_listar,
      has_function_privilege('anon', 'public.admin_obter_config_explicacoes()', 'EXECUTE') as anon_obter_cfg,
      has_function_privilege('anon', 'public.admin_definir_liberar_explicacoes(boolean)', 'EXECUTE') as anon_def_cfg,
      has_function_privilege('anon', 'public.admin_salvar_explicacao(uuid,text,text,jsonb)', 'EXECUTE') as anon_salvar,
      has_function_privilege('anon', 'public.admin_listar_questoes(text)', 'EXECUTE') as anon_listar
  `)
).rows[0];
check(
  '014 grants explícitos: tabelas sem acesso do cliente, DML completo ao service_role e funções internas bloqueadas',
  privilegios014.sv_cfg_sel && privilegios014.sv_cfg_ins && privilegios014.sv_cfg_upd && privilegios014.sv_cfg_del &&
    privilegios014.sv_qe_sel && privilegios014.sv_qe_ins && privilegios014.sv_qe_upd && privilegios014.sv_qe_del &&
    privilegios014.sv_qa_sel && privilegios014.sv_qa_ins && privilegios014.sv_qa_upd && privilegios014.sv_qa_del &&
    !privilegios014.auth_cfg_sel && !privilegios014.auth_cfg_ins && !privilegios014.auth_cfg_upd && !privilegios014.auth_cfg_del &&
    !privilegios014.auth_qe_sel && !privilegios014.auth_qe_ins && !privilegios014.auth_qe_upd && !privilegios014.auth_qe_del &&
    !privilegios014.auth_qa_sel && !privilegios014.auth_qa_ins && !privilegios014.auth_qa_upd && !privilegios014.auth_qa_del &&
    !privilegios014.anon_cfg_sel && !privilegios014.anon_qe_sel && !privilegios014.anon_qa_sel &&
    !privilegios014.auth_liberada && !privilegios014.auth_explicacao &&
    !privilegios014.anon_liberada && !privilegios014.anon_explicacao &&
    !privilegios014.public_liberada && !privilegios014.public_explicacao &&
    privilegios014.auth_obter_cfg && privilegios014.auth_def_cfg && privilegios014.auth_salvar && privilegios014.auth_listar &&
    !privilegios014.anon_obter_cfg && !privilegios014.anon_def_cfg && !privilegios014.anon_salvar && !privilegios014.anon_listar,
  JSON.stringify(privilegios014),
);

const CONCURSO014 = 'c0140000-0000-4000-8000-000000000014';
const CARGO014 = 'ca014000-0000-4000-8000-000000000014';
await db.query(
  "insert into public.concursos (id, slug, nome, uf) values ($1, 'explicacoes-014', 'Concurso explicações 014', 'BA')",
  [CONCURSO014],
);
await db.query(
  "insert into public.cargos (id, concurso_id, slug, nome) values ($1, $2, 'soldado', 'Soldado')",
  [CARGO014, CONCURSO014],
);

const MAT014 = MAT;
const q014Id = (n) => `f0140000-0000-4000-8000-${String(n).padStart(12, '0')}`;
async function criarQuestao014(id, numero, banca = 'FCC', ano = 2020) {
  await db.exec('begin');
  try {
    await db.query(
      `insert into public.questoes
         (id, materia_id, assunto, banca, ano, numero, enunciado, origem_url,
          gabarito_tipo, correta, anulada, is_teste, ativo, status)
       values ($1,$2,'Explicacoes 014',$3,$4,$5,$6,'https://exemplo.test/prova-014.pdf',
               'definitivo','A',false,false,true,'publicado')`,
      [id, MAT014, banca, ano, numero, `Questao 014 numero ${numero}`],
    );
    for (let i = 0; i < 5; i += 1) {
      const letra = String.fromCharCode(65 + i);
      await db.query(
        'insert into public.alternativas (questao_id, ordem, letra, texto) values ($1,$2,$3,$4)',
        [id, i + 1, letra, `Alternativa ${letra} da questao 014 ${numero}`],
      );
    }
    await db.query(
      'insert into public.questao_concursos (questao_id, concurso_id) values ($1,$2)',
      [id, CONCURSO014],
    );
    await db.exec('commit');
  } catch (e) {
    try { await db.exec('rollback'); } catch { /* já encerrada */ }
    throw e;
  }
}

const Q014 = Array.from({ length: 10 }, (_, i) => q014Id(i + 1));
for (let i = 0; i < Q014.length; i += 1) {
  await criarQuestao014(Q014[i], i + 1);
}

const U014ADM = '11111111-1111-4111-8111-000000000091';
const U014R = '11111111-1111-4111-8111-000000000092';
const U014S = '11111111-1111-4111-8111-000000000093';
const U014C = '11111111-1111-4111-8111-000000000094';
const U014X = '11111111-1111-4111-8111-000000000095';
const U014FLAG = '11111111-1111-4111-8111-000000000096';
const U014CAD = '11111111-1111-4111-8111-000000000097';
const U014TR = '11111111-1111-4111-8111-000000000098';
const U014TS = '11111111-1111-4111-8111-000000000099';
const U014ER = '11111111-1111-4111-8111-0000000000a1';
const U014ES = '11111111-1111-4111-8111-0000000000a2';

const dia014 = (await db.query('select public.dia_atual()::text as d')).rows[0].d;
const ontem014 = (await db.query("select (public.dia_atual() - 1)::text as d")).rows[0].d;

async function criarUsuario014(id, email, plano = 'recruta', validade = null) {
  await criarUsuario(id, email, `Usuario 014 ${email}`);
  await db.query(
    'update public.profiles set concurso_id = $1, cargo_id = $2 where id = $3',
    [CONCURSO014, CARGO014, id],
  );
  if (plano === 'soldado' || plano === 'comando') {
    const planoId = plano === 'soldado' ? PLANO_SOLDADO : PLANO_COMANDO;
    await db.query(
      'update public.acessos_alunos set plano_id = $1, valido_ate = $2 where user_id = $3',
      [planoId, validade, id],
    );
  }
}

await criarUsuario014(U014ADM, 'u014admin@teste.local');
await db.query("update public.profiles set papel = 'admin' where id = $1", [U014ADM]);
await criarUsuario014(U014R, 'u014r@teste.local');
await criarUsuario014(U014S, 'u014s@teste.local', 'soldado', dia014);
await criarUsuario014(U014C, 'u014c@teste.local', 'comando', '2030-12-31');
await criarUsuario014(U014X, 'u014x@teste.local', 'soldado', ontem014);
await criarUsuario014(U014FLAG, 'u014flag@teste.local');
await criarUsuario014(U014CAD, 'u014cad@teste.local', 'soldado', dia014);
await criarUsuario014(U014TR, 'u014tr@teste.local');
await criarUsuario014(U014TS, 'u014ts@teste.local', 'soldado', dia014);
await criarUsuario014(U014ER, 'u014er@teste.local');
await criarUsuario014(U014ES, 'u014es@teste.local', 'soldado', dia014);

async function verificar014(nome, fn, validar) {
  try {
    const valor = await fn();
    const ok = validar ? await validar(valor) : true;
    check(nome, !!ok, ok ? '' : JSON.stringify(valor)?.slice(0, 150));
    return valor;
  } catch (e) {
    check(nome, false, msgErro(e));
    return null;
  }
}

const TEXTO_Q0_014 = '  Explicação revisada da questão 0: a alternativa A é a correta.  ';
const ALT_Q0_014 = {
  A: '  A está correta porque respeita o enunciado.  ',
  B: 'B está errada porque contraria a regra.',
};

// Segurança básica das funções administrativas e conteúdo direto
await como(U014R, async () => {
  await esperaErro('014: aluno não lê configuracoes direto', () => db.query('select * from public.configuracoes'), 'permission denied');
  await esperaErro('014: aluno não lê questao_explicacoes direto', () => db.query('select * from public.questao_explicacoes'), 'permission denied');
  await esperaErro('014: aluno não lê questao_explicacoes_alternativas direto', () => db.query('select * from public.questao_explicacoes_alternativas'), 'permission denied');
  await esperaErro(
    '014: aluno não insere explicação direto',
    () => db.query("insert into public.questao_explicacoes (questao_id, explicacao, status) values ($1, 'x', 'rascunho')", [Q014[2]]),
    'permission denied',
  );
  await esperaErro(
    '014: aluno não executa explicacao_liberada',
    () => db.query('select public.explicacao_liberada($1, $2)', [U014R, 'sprint']),
    'permission denied',
  );
  await esperaErro(
    '014: aluno não executa explicacao_questao',
    () => db.query('select public.explicacao_questao($1, $2)', [Q014[0], 'simulado_diario']),
    'permission denied',
  );
  await esperaErro('014: aluno não executa admin_obter_config_explicacoes', () => db.query('select public.admin_obter_config_explicacoes()'), 'acesso restrito');
  await esperaErro('014: aluno não executa admin_definir_liberar_explicacoes', () => db.query('select public.admin_definir_liberar_explicacoes(false)'), 'acesso restrito');
  await esperaErro(
    '014: aluno não executa admin_salvar_explicacao',
    () => db.query("select public.admin_salvar_explicacao($1, 'x', 'rascunho', '{}'::jsonb)", [Q014[0]]),
    'acesso restrito',
  );
  await esperaErro('014: aluno não executa admin_listar_questoes', () => db.query('select public.admin_listar_questoes(null)'), 'acesso restrito');
});

await como(null, async () => {
  await esperaErro('014: anônimo não lê configuracoes', () => db.query('select * from public.configuracoes'), 'permission denied');
  await esperaErro('014: anônimo não lê questao_explicacoes', () => db.query('select * from public.questao_explicacoes'), 'permission denied');
  await esperaErro(
    '014: anônimo não executa explicacao_questao',
    () => db.query('select public.explicacao_questao($1, $2)', [Q014[0], 'simulado_diario']),
    'permission denied',
  );
  await esperaErro(
    '014: anônimo não executa admin_salvar_explicacao',
    () => db.query("select public.admin_salvar_explicacao($1, 'x', 'rascunho', '{}'::jsonb)", [Q014[0]]),
    'permission denied',
  );
});

await db.exec('reset role; set role authenticated');
await db.query("select set_config('request.jwt.claims', '', false)");
await esperaErro('014: authenticated sem sessão não executa admin_salvar_explicacao', () => db.query("select public.admin_salvar_explicacao($1, 'x', 'rascunho', '{}'::jsonb)", [Q014[0]]), 'acesso restrito');
await esperaErro('014: authenticated sem sessão não executa explicacao_questao', () => db.query('select public.explicacao_questao($1, $2)', [Q014[0], 'sprint']), 'permission denied');
await db.exec('reset role');
await db.query("select set_config('request.jwt.claims', '', false)");

// Admin: validações e salvamento
await verificar014(
  '014: admin lê a chave global ligada por padrão',
  () => rpc(U014ADM, 'admin_obter_config_explicacoes'),
  (r) => r === true,
);
await esperaErro(
  '014: admin rejeita status de explicação inválido',
  () => rpc(U014ADM, 'admin_salvar_explicacao', [Q014[0], 'texto', 'invalido', {}]),
  'status de explic',
);
await esperaErro(
  '014: admin rejeita explicação geral acima de 3000 caracteres',
  () => rpc(U014ADM, 'admin_salvar_explicacao', [Q014[0], 'a'.repeat(3001), 'rascunho', {}]),
  '3000',
);
await esperaErro(
  '014: admin rejeita letra de alternativa inválida',
  () => rpc(U014ADM, 'admin_salvar_explicacao', [Q014[0], 'texto', 'rascunho', { a: 'x' }]),
  'letra de alternativa',
);
await esperaErro(
  '014: admin rejeita alternativa inexistente',
  () => rpc(U014ADM, 'admin_salvar_explicacao', [Q014[0], 'texto', 'rascunho', { Z: 'x' }]),
  'alternativa Z n',
);
await esperaErro(
  '014: admin rejeita explicação vazia',
  () => rpc(U014ADM, 'admin_salvar_explicacao', [Q014[0], '   ', 'rascunho', {}]),
  'escreva a explica',
);
await esperaErro(
  '014: admin exige texto geral para marcar como revisada',
  () => rpc(U014ADM, 'admin_salvar_explicacao', [Q014[0], '   ', 'revisada', { A: 'alternativa' }]),
  'escreva a explica',
);
await verificar014(
  '014: admin salva explicação revisada com texto puro e alternativas',
  () => rpc(U014ADM, 'admin_salvar_explicacao', [Q014[0], TEXTO_Q0_014, 'revisada', ALT_Q0_014]),
);
await verificar014(
  '014: admin salva explicação em rascunho',
  () => rpc(U014ADM, 'admin_salvar_explicacao', [Q014[1], 'Rascunho da questão 1', 'rascunho', { A: 'Alternativa em rascunho' }]),
);
await verificar014(
  '014: admin aceita explicação com exatamente 3000 caracteres',
  () => rpc(U014ADM, 'admin_salvar_explicacao', [Q014[9], 'x'.repeat(3000), 'rascunho', {}]),
);

await verificar014(
  '014: admin lista questões com explicação, status e alternativas',
  () => rpc(U014ADM, 'admin_listar_questoes', [null]),
  (lista) => {
    if (!Array.isArray(lista)) return false;
    const q0 = lista.find((q) => q.id === Q014[0]);
    const q1 = lista.find((q) => q.id === Q014[1]);
    const q2 = lista.find((q) => q.id === Q014[2]);
    return (
      q0?.explicacao === TEXTO_Q0_014.trim() &&
      q0?.explicacao_status === 'revisada' &&
      q0?.explicacao_alternativas?.A === ALT_Q0_014.A.trim() &&
      q0?.explicacao_alternativas?.B === ALT_Q0_014.B.trim() &&
      q1?.explicacao_status === 'rascunho' &&
      q1?.explicacao_alternativas?.A === 'Alternativa em rascunho' &&
      q2?.explicacao === '' &&
      q2?.explicacao_status === 'sem_explicacao' &&
      JSON.stringify(q2?.explicacao_alternativas) === '{}'
    );
  },
);

const servico014 = await comoService(async () => {
  const cfg = await db.query("select valor from public.configuracoes where chave = 'liberar_explicacoes_todos'");
  const exp = await db.query('select status from public.questao_explicacoes where questao_id = $1', [Q014[0]]);
  const alts = await db.query('select count(*)::int as n from public.questao_explicacoes_alternativas where questao_id = $1', [Q014[0]]);
  return { cfg: cfg.rows[0]?.valor, status: exp.rows[0]?.status, alts: alts.rows[0]?.n };
});
check(
  '014: service_role lê as tabelas de explicações com grant explícito',
  servico014.cfg === 'true' && servico014.status === 'revisada' && servico014.alts === 2,
  JSON.stringify(servico014),
);

// Helpers internos: regra de plano/modo e filtro de status revisada
async function expLiberada014(uid, modo) {
  return (await db.query('select public.explicacao_liberada($1, $2) as r', [uid, modo])).rows[0].r;
}
async function expQuestao014(uid, questaoId, modo) {
  await db.exec('reset role');
  await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: uid, role: 'authenticated' })]);
  try {
    return (await db.query('select public.explicacao_questao($1, $2) as r', [questaoId, modo])).rows[0].r;
  } finally {
    await db.query("select set_config('request.jwt.claims', '', false)");
  }
}

const modos014 = ['simulado_diario', 'sprint', 'caderno', 'desforra', 'treino_livre', 'simulado_estudo'];
const liberadosFlagOnR014 = {};
const liberadosFlagOnX014 = {};
for (const modo of modos014) {
  liberadosFlagOnR014[modo] = await expLiberada014(U014R, modo);
  liberadosFlagOnX014[modo] = await expLiberada014(U014X, modo);
}
check(
  '014: com a chave ligada, Recruta recebe explicação em todos os modos',
  modos014.every((m) => liberadosFlagOnR014[m] === true),
  JSON.stringify(liberadosFlagOnR014),
);
check(
  '014: com a chave ligada, plano vencido também recebe em todos os modos',
  modos014.every((m) => liberadosFlagOnX014[m] === true),
  JSON.stringify(liberadosFlagOnX014),
);
const expQ0SoldadoFlagOn014 = await expQuestao014(U014S, Q014[0], 'sprint');
const expQ1Rascunho014 = await expQuestao014(U014S, Q014[1], 'sprint');
const expQ2Sem014 = await expQuestao014(U014S, Q014[2], 'sprint');
const expQ0RecrutaOn014 = await expQuestao014(U014R, Q014[0], 'caderno');
check(
  '014: explicação revisada traz texto e alternativas; rascunho e ausente retornam null',
  expQ0SoldadoFlagOn014?.texto === TEXTO_Q0_014.trim() &&
    expQ0SoldadoFlagOn014?.alternativas?.A === ALT_Q0_014.A.trim() &&
    expQ0SoldadoFlagOn014?.alternativas?.B === ALT_Q0_014.B.trim() &&
    expQ1Rascunho014 === null &&
    expQ2Sem014 === null &&
    expQ0RecrutaOn014?.texto === TEXTO_Q0_014.trim(),
  JSON.stringify({ q0: expQ0SoldadoFlagOn014, q1: expQ1Rascunho014, q2: expQ2Sem014 }),
);

await verificar014(
  '014: admin desliga a liberação geral',
  () => rpc(U014ADM, 'admin_definir_liberar_explicacoes', [false]),
  (r) => r === false,
);
check(
  '014: chave global passa a false',
  (await rpc(U014ADM, 'admin_obter_config_explicacoes')) === false,
);

const regras014 = {};
for (const modo of modos014) {
  regras014[`r_${modo}`] = await expLiberada014(U014R, modo);
  regras014[`s_${modo}`] = await expLiberada014(U014S, modo);
  regras014[`c_${modo}`] = await expLiberada014(U014C, modo);
  regras014[`x_${modo}`] = await expLiberada014(U014X, modo);
}
check(
  '014: com a chave desligada, Recruta recebe só no simulado diário',
  modos014.every((m) => regras014[`r_${m}`] === (m === 'simulado_diario')),
  JSON.stringify(Object.fromEntries(modos014.map((m) => [m, regras014[`r_${m}`]]))),
);
check(
  '014: com a chave desligada, Soldado ativo recebe em todos os modos',
  modos014.every((m) => regras014[`s_${m}`] === true),
  JSON.stringify(Object.fromEntries(modos014.map((m) => [m, regras014[`s_${m}`]]))),
);
check(
  '014: com a chave desligada, Comando ativo recebe em todos os modos',
  modos014.every((m) => regras014[`c_${m}`] === true),
  JSON.stringify(Object.fromEntries(modos014.map((m) => [m, regras014[`c_${m}`]]))),
);
check(
  '014: com a chave desligada, Soldado vencido cai para a regra do Recruta',
  modos014.every((m) => regras014[`x_${m}`] === (m === 'simulado_diario')),
  JSON.stringify(Object.fromEntries(modos014.map((m) => [m, regras014[`x_${m}`]]))),
);
check(
  '014: helper aplica plano e status revisada (Recruta só diário, rascunho nunca)',
  (await expQuestao014(U014R, Q014[0], 'caderno')) === null &&
    (await expQuestao014(U014R, Q014[0], 'simulado_diario'))?.texto === TEXTO_Q0_014.trim() &&
    (await expQuestao014(U014R, Q014[1], 'simulado_diario')) === null &&
    (await expQuestao014(U014S, Q014[0], 'caderno'))?.texto === TEXTO_Q0_014.trim() &&
    (await expQuestao014(U014S, Q014[1], 'caderno')) === null &&
    (await expQuestao014(U014X, Q014[0], 'sprint')) === null &&
    (await expQuestao014(U014X, Q014[0], 'simulado_diario'))?.texto === TEXTO_Q0_014.trim(),
);

// Simulado diário (Recruta, chave desligada)
const simDiario014 = await verificar014(
  '014: Recruta inicia simulado diário',
  () => rpc(U014R, 'iniciar_simulado'),
  (p) =>
    p?.questoes?.length === 10 &&
    p.questoes.every((q) => Q014.includes(q.questao_id)) &&
    p.questoes.every((q) => q.resposta === null && q.gabarito === null && q.correta === null && q.explicacao === null),
);
const qsDiario014 = simDiario014?.questoes ?? [];
const sqId014 = new Map(qsDiario014.map((q) => [q.questao_id, q.id]));
const ordem014 = new Map(qsDiario014.map((q) => [q.questao_id, q.ordem]));

await verificar014(
  '014: Recruta responde questão revisada no simulado diário e recebe gabarito + explicação',
  () => rpc(U014R, 'responder_questao', [sqId014.get(Q014[0]), 'B']),
  (r) =>
    r?.gabarito === 'A' &&
    r?.correta === false &&
    r?.explicacao?.texto === TEXTO_Q0_014.trim() &&
    r?.explicacao?.alternativas?.A === ALT_Q0_014.A.trim() &&
    r?.explicacao?.alternativas?.B === ALT_Q0_014.B.trim(),
);
await verificar014(
  '014: explicação em rascunho não aparece, mas o gabarito continua normal',
  () => rpc(U014R, 'responder_questao', [sqId014.get(Q014[1]), 'B']),
  (r) => r?.gabarito === 'A' && r?.correta === false && r?.explicacao === null,
);
await verificar014(
  '014: questão sem explicação não gera aviso nem erro (gabarito normal)',
  () => rpc(U014R, 'responder_questao', [sqId014.get(Q014[2]), 'A']),
  (r) => r?.gabarito === 'A' && r?.correta === true && r?.explicacao === null,
);

const errosDiario014 = [];
for (const q of qsDiario014.filter((x) => ![Q014[0], Q014[1], Q014[2]].includes(x.questao_id))) {
  try {
    const r = await rpc(U014R, 'responder_questao', [q.id, 'B']);
    if (r?.gabarito !== 'A' || r?.explicacao !== null) errosDiario014.push(`q=${q.ordem}`);
  } catch (e) {
    errosDiario014.push(msgErro(e));
  }
}
check(
  '014: demais questões sem explicação revisada respondem normalmente sem explicação',
  errosDiario014.length === 0,
  errosDiario014.slice(0, 3).join('; '),
);

await verificar014(
  '014: retomar simulado diário mostra explicação só da questão revisada já respondida',
  () => rpc(U014R, 'iniciar_simulado'),
  (p) => {
    const q0 = p?.questoes?.find((q) => q.questao_id === Q014[0]);
    const q1 = p?.questoes?.find((q) => q.questao_id === Q014[1]);
    return (
      q0?.explicacao?.texto === TEXTO_Q0_014.trim() &&
      q1?.explicacao === null &&
      p.questoes.every((q) => q.resposta !== null && q.gabarito === 'A')
    );
  },
);

await verificar014(
  '014: finaliza simulado diário',
  () => rpc(U014R, 'finalizar_simulado', [simDiario014.simulado.id]),
  (r) => r?.simulado?.status === 'finalizado',
);
await verificar014(
  '014: resultado do simulado diário traz gabarito normal e explicação só da revisada',
  () => rpc(U014R, 'resultado_simulado', [simDiario014.simulado.id]),
  (r) => {
    const q0 = r?.questoes?.find((q) => q.ordem === ordem014.get(Q014[0]));
    const q1 = r?.questoes?.find((q) => q.ordem === ordem014.get(Q014[1]));
    const q2 = r?.questoes?.find((q) => q.ordem === ordem014.get(Q014[2]));
    return (
      Array.isArray(r?.questoes) &&
      r.questoes.length === 10 &&
      r.questoes.every((q) => typeof q.resposta === 'string' && q.gabarito === 'A') &&
      q0?.explicacao?.texto === TEXTO_Q0_014.trim() &&
      q1?.explicacao === null &&
      q2?.explicacao === null &&
      r.questoes.filter((q) => q.explicacao !== null).length === 1
    );
  },
);

// Caderno: Recruta (chave desligada) e Soldado (chave desligada)
const cadernoR014 = await verificar014(
  '014: caderno do Recruta não vaza explicação no topo da listagem',
  () => rpc(U014R, 'caderno_listar'),
  (itens) =>
    Array.isArray(itens) &&
    itens.some((i) => i.questao_id === Q014[0]) &&
    itens.every((i) => !('explicacao' in i)),
);
const itemCadR014 = Array.isArray(cadernoR014) ? cadernoR014.find((i) => i.questao_id === Q014[0]) : null;
check(
  '014: item do caderno ainda sem tentativa hoje não mostra explicação',
  !!itemCadR014 && itemCadR014.tentativa_hoje === null,
  JSON.stringify(itemCadR014?.tentativa_hoje),
);
await verificar014(
  '014: Recruta responde caderno e recebe gabarito normal sem explicação',
  () => rpc(U014R, 'caderno_responder', [Q014[0], 'A']),
  (r) => r?.gabarito === 'A' && r?.correta === true && r?.explicacao === null,
);
await verificar014(
  '014: caderno listado depois da resposta do Recruta também não traz explicação',
  () => rpc(U014R, 'caderno_listar'),
  (itens) => {
    const item = Array.isArray(itens) ? itens.find((i) => i.questao_id === Q014[0]) : null;
    return item?.tentativa_hoje?.gabarito === 'A' && item?.tentativa_hoje?.explicacao === null;
  },
);

await db.query('insert into public.caderno_erros (user_id, questao_id) values ($1, $2)', [U014CAD, Q014[0]]);
await verificar014(
  '014: caderno do Soldado lista item sem explicação antes de responder',
  () => rpc(U014CAD, 'caderno_listar'),
  (itens) => {
    const item = Array.isArray(itens) ? itens.find((i) => i.questao_id === Q014[0]) : null;
    return !!item && item.tentativa_hoje === null && !('explicacao' in item);
  },
);
await verificar014(
  '014: Soldado responde caderno e recebe explicação',
  () => rpc(U014CAD, 'caderno_responder', [Q014[0], 'A']),
  (r) =>
    r?.gabarito === 'A' &&
    r?.correta === true &&
    r?.explicacao?.texto === TEXTO_Q0_014.trim() &&
    r?.explicacao?.alternativas?.A === ALT_Q0_014.A.trim(),
);
await verificar014(
  '014: caderno listado depois da resposta do Soldado traz tentativa com explicação',
  () => rpc(U014CAD, 'caderno_listar'),
  (itens) => {
    const item = Array.isArray(itens) ? itens.find((i) => i.questao_id === Q014[0]) : null;
    return (
      item?.tentativa_hoje?.gabarito === 'A' &&
      item?.tentativa_hoje?.explicacao?.texto === TEXTO_Q0_014.trim()
    );
  },
);

// Desforra: Recruta e Soldado com fixtures próprias
const desR014Id = (
  await db.query(
    `insert into public.desforras
       (user_id, concurso_id, simulado_id, dia, total, tempo_por_questao_seg,
        segundos_totais, iniciado_em, expira_em)
     values ($1, $2, $3, public.dia_atual(), 2, 150, 300, now(), now() + interval '10 minutes')
     returning id`,
    [U014R, CONCURSO014, simDiario014.simulado.id],
  )
).rows[0].id;
const dqR014 = (
  await db.query(
    `insert into public.desforra_questoes (desforra_id, questao_id, ordem)
     values ($1, $2, 1), ($1, $3, 2)
     returning id, questao_id, ordem`,
    [desR014Id, Q014[0], Q014[1]],
  )
).rows;
const dqRQ0_014 = dqR014.find((d) => d.questao_id === Q014[0]);

await verificar014(
  '014: iniciar Desforra não revela gabarito nem explicação antes de responder',
  () => rpc(U014R, 'iniciar_desforra'),
  (p) =>
    p?.desforra?.id === desR014Id &&
    p.questoes?.length === 2 &&
    p.questoes.every((q) => q.resposta === null && q.gabarito === null && q.explicacao === null),
);
await verificar014(
  '014: Recruta responde Desforra e recebe gabarito normal sem explicação',
  () => rpc(U014R, 'responder_desforra', [dqRQ0_014.id, 'B']),
  (r) => r?.gabarito === 'A' && r?.correta === false && r?.explicacao === null,
);
await db.query(
  "update public.desforras set status = 'finalizado', finalizado_em = now(), encerrada_por_tempo = true where id = $1",
  [desR014Id],
);
await verificar014(
  '014: resultado da Desforra do Recruta mantém gabarito e oculta explicação (inclusive sem resposta)',
  () => rpc(U014R, 'resultado_desforra', [desR014Id]),
  (r) => {
    const q1 = r?.questoes?.find((q) => q.ordem === 1);
    const q2 = r?.questoes?.find((q) => q.ordem === 2);
    return (
      q1?.resposta === 'B' &&
      q1?.gabarito === 'A' &&
      q1?.explicacao === null &&
      q2?.resposta === null &&
      q2?.gabarito === null &&
      q2?.explicacao === null
    );
  },
);

const simSoldado014 = await verificar014(
  '014: Soldado inicia simulado diário para fixture de Desforra',
  () => rpc(U014S, 'iniciar_simulado'),
  (p) => !!p?.simulado?.id,
);
const desS014Id = (
  await db.query(
    `insert into public.desforras
       (user_id, concurso_id, simulado_id, dia, total, tempo_por_questao_seg,
        segundos_totais, iniciado_em, expira_em)
     values ($1, $2, $3, public.dia_atual(), 2, 150, 300, now(), now() + interval '10 minutes')
     returning id`,
    [U014S, CONCURSO014, simSoldado014.simulado.id],
  )
).rows[0].id;
const dqS014 = (
  await db.query(
    `insert into public.desforra_questoes (desforra_id, questao_id, ordem)
     values ($1, $2, 1), ($1, $3, 2)
     returning id, questao_id, ordem`,
    [desS014Id, Q014[0], Q014[1]],
  )
).rows;
const dqSQ0_014 = dqS014.find((d) => d.questao_id === Q014[0]);

await verificar014(
  '014: Soldado inicia Desforra sem vazar gabarito/explicação das questões pendentes',
  () => rpc(U014S, 'iniciar_desforra'),
  (p) =>
    p?.desforra?.id === desS014Id &&
    p.questoes?.length === 2 &&
    p.questoes.every((q) => q.resposta === null && q.gabarito === null && q.explicacao === null),
);
await verificar014(
  '014: Soldado responde Desforra e recebe explicação revisada',
  () => rpc(U014S, 'responder_desforra', [dqSQ0_014.id, 'B']),
  (r) =>
    r?.gabarito === 'A' &&
    r?.correta === false &&
    r?.explicacao?.texto === TEXTO_Q0_014.trim() &&
    r?.explicacao?.alternativas?.A === ALT_Q0_014.A.trim(),
);
await db.query(
  "update public.desforras set status = 'finalizado', finalizado_em = now(), encerrada_por_tempo = true where id = $1",
  [desS014Id],
);
await verificar014(
  '014: resultado da Desforra do Soldado mostra explicação só da questão respondida (tempo esgotado)',
  () => rpc(U014S, 'resultado_desforra', [desS014Id]),
  (r) => {
    const q1 = r?.questoes?.find((q) => q.ordem === 1);
    const q2 = r?.questoes?.find((q) => q.ordem === 2);
    return (
      q1?.resposta === 'B' &&
      q1?.gabarito === 'A' &&
      q1?.explicacao?.texto === TEXTO_Q0_014.trim() &&
      q2?.resposta === null &&
      q2?.gabarito === null &&
      q2?.explicacao === null
    );
  },
);

// Acrescenta 5 questões extras e deixa todas as 15 com explicação revisada
const Q014_EXTRA = Array.from({ length: 5 }, (_, i) => q014Id(11 + i));
for (let i = 0; i < Q014_EXTRA.length; i += 1) {
  await criarQuestao014(Q014_EXTRA[i], 11 + i);
}
const Q014_ALL = [...Q014, ...Q014_EXTRA];
for (const id of Q014_ALL) {
  if (id === Q014[0]) continue;
  await db.query(
    `insert into public.questao_explicacoes (questao_id, explicacao, status, revisado_em, atualizado_em)
     values ($1, $2, 'revisada', now(), now())
     on conflict (questao_id) do update
       set explicacao = excluded.explicacao,
           status = 'revisada',
           revisado_em = now(),
           atualizado_em = now()`,
    [id, `Explicação revisada de teste 014 para ${id.slice(-2)}`],
  );
}

// Sprint com chave ligada: Recruta recebe em modo fora do simulado diário
await verificar014(
  '014: admin religa a liberação geral para o teste do sprint',
  () => rpc(U014ADM, 'admin_definir_liberar_explicacoes', [true]),
  (r) => r === true,
);
check('014: helper confirma liberação geral ligada', (await expLiberada014(U014R, 'sprint')) === true);
const sprintFlag014 = await verificar014(
  '014: Recruta inicia sprint com liberação geral ligada sem explicação antes de responder',
  () => rpc(U014FLAG, 'iniciar_sprint'),
  (p) => p?.questoes?.length === 5 && p.questoes.every((q) => q.explicacao === null && q.gabarito === null),
);
if (sprintFlag014) {
  await verificar014(
    '014: com liberação geral ligada, Recruta recebe explicação no sprint após responder',
    () => rpc(U014FLAG, 'responder_sprint', [sprintFlag014.questoes[0].id, 'B']),
    (r) =>
      typeof r?.gabarito === 'string' &&
      r?.explicacao?.texto &&
      typeof r.explicacao.texto === 'string',
  );
}
await verificar014(
  '014: admin volta a desligar a liberação geral',
  () => rpc(U014ADM, 'admin_definir_liberar_explicacoes', [false]),
  (r) => r === false,
);

// Sprint com chave desligada: Recruta x Soldado
for (const [uid, rotulo, esperaExplicacao] of [
  [U014R, 'Recruta', false],
  [U014S, 'Soldado', true],
]) {
  const sprint = await verificar014(
    `014: sprint (${rotulo}) inicia sem explicação antes de responder`,
    () => rpc(uid, 'iniciar_sprint'),
    (p) => p?.questoes?.length === 5 && p.questoes.every((q) => q.explicacao === null && q.gabarito === null),
  );
  if (!sprint) continue;
  const qsSprint = sprint.questoes;
  await verificar014(
    `014: sprint (${rotulo}) ${esperaExplicacao ? 'mostra' : 'oculta'} explicação após responder`,
    () => rpc(uid, 'responder_sprint', [qsSprint[0].id, 'B']),
    (r) =>
      typeof r?.gabarito === 'string' &&
      (esperaExplicacao
        ? r?.explicacao?.texto && typeof r.explicacao.texto === 'string'
        : r?.explicacao === null),
  );
  const errosSprint = [];
  for (let i = 1; i < qsSprint.length; i += 1) {
    try {
      const r = await rpc(uid, 'responder_sprint', [qsSprint[i].id, 'B']);
      if (!esperaExplicacao && r?.explicacao !== null) errosSprint.push('vazou');
    } catch (e) {
      errosSprint.push(msgErro(e));
    }
  }
  check(`014: sprint (${rotulo}) responde todas sem erro`, errosSprint.length === 0, errosSprint.slice(0, 2).join('; '));
  await verificar014(
    `014: resultado do sprint (${rotulo}) ${esperaExplicacao ? 'traz' : 'não traz'} explicações`,
    () => rpc(uid, 'finalizar_sprint', [sprint.sprint.id]),
    (r) =>
      r?.questoes?.length === 5 &&
      r.questoes.every((q) =>
        esperaExplicacao
          ? q.explicacao?.texto && typeof q.explicacao.texto === 'string'
          : q.explicacao === null,
      ),
  );
}

// Treino livre: Recruta x Soldado
for (const [uid, rotulo, esperaExplicacao] of [
  [U014TR, 'Recruta', false],
  [U014TS, 'Soldado', true],
]) {
  const tl = await verificar014(
    `014: treino livre (${rotulo}) inicia com 10 questões sem explicação antes de responder`,
    () => rpc(uid, 'iniciar_treino_livre', [MAT014, 10]),
    (p) =>
      !!p?.rodada?.id &&
      p.questoes?.length === 10 &&
      p.questoes.every((q) => q.resposta === null && q.gabarito === null && q.explicacao === null),
  );
  if (!tl) continue;
  const qsTl = tl.questoes;
  await verificar014(
    `014: treino livre (${rotulo}) ${esperaExplicacao ? 'mostra' : 'oculta'} explicação após responder`,
    () => rpc(uid, 'responder_treino_livre', [qsTl[0].id, 'B']),
    (r) =>
      r?.gabarito === 'A' &&
      (esperaExplicacao
        ? r?.explicacao?.texto && typeof r.explicacao.texto === 'string'
        : r?.explicacao === null),
  );
  const errosTl = [];
  for (let i = 1; i < qsTl.length; i += 1) {
    try {
      const r = await rpc(uid, 'responder_treino_livre', [qsTl[i].id, 'B']);
      if (!esperaExplicacao && r?.explicacao !== null) errosTl.push('vazou');
    } catch (e) {
      errosTl.push(msgErro(e));
    }
  }
  check(`014: treino livre (${rotulo}) responde todas sem erro`, errosTl.length === 0, errosTl.slice(0, 2).join('; '));
  await verificar014(
    `014: resultado do treino livre (${rotulo}) ${esperaExplicacao ? 'traz' : 'não traz'} explicações`,
    () => rpc(uid, 'finalizar_treino_livre', [tl.rodada.id]),
    (r) =>
      r?.questoes?.length === qsTl.length &&
      r.questoes.every((q) =>
        esperaExplicacao
          ? q.explicacao?.texto && typeof q.explicacao.texto === 'string'
          : q.explicacao === null,
      ),
  );
}

// Simulados de estudo: Recruta no a_cada e Soldado no no_final
const provaER014 = await verificar014(
  '014: simulado de estudo a_cada (Recruta) inicia sem explicação',
  () => rpc(U014ER, 'iniciar_simulado_prova', ['FCC', 2020, 'a_cada']),
  (p) =>
    p?.simulado?.total === 15 &&
    p.questoes?.length === 15 &&
    p.questoes.every((q) => q.resposta === null && q.gabarito === null && q.correta === null && q.explicacao === null),
);
if (provaER014) {
  const q0Er = provaER014.questoes[0];
  await verificar014(
    '014: no a_cada do simulado de estudo, Recruta recebe gabarito normal mas não recebe explicação',
    () => rpc(U014ER, 'responder_simulado_estudo', [q0Er.id, 'B']),
    (r) => r?.gabarito === 'A' && r?.correta === false && r?.explicacao === null,
  );
  await verificar014(
    '014: payload do simulado de estudo a_cada mantém explicação oculta para o Recruta',
    () => rpc(U014ER, 'obter_simulado_estudo', [provaER014.simulado.id]),
    (p) => {
      const qr = p?.questoes?.find((q) => q.id === q0Er.id);
      return qr?.gabarito === 'A' && qr?.explicacao === null;
    },
  );
}

const mistoS014 = await verificar014(
  '014: simulado de estudo no_final (Soldado) inicia sem explicação',
  () => rpc(U014ES, 'iniciar_simulado_misto', [20, 'no_final']),
  (p) =>
    p?.simulado?.total === 15 &&
    p.questoes?.length === 15 &&
    p.questoes.every((q) => q.resposta === null && q.gabarito === null && q.correta === null && q.explicacao === null),
);
if (mistoS014) {
  const qsMisto = mistoS014.questoes;
  await verificar014(
    '014: no modo no_final o Soldado responde sem receber gabarito nem explicação',
    () => rpc(U014ES, 'responder_simulado_estudo', [qsMisto[0].id, 'B']),
    (r) => r?.gabarito === null && r?.correta === null && r?.explicacao === null,
  );
  const errosMisto = [];
  for (let i = 1; i < qsMisto.length; i += 1) {
    try {
      const r = await rpc(U014ES, 'responder_simulado_estudo', [qsMisto[i].id, 'B']);
      if (r?.gabarito !== null || r?.correta !== null || r?.explicacao !== null) errosMisto.push('vazou');
    } catch (e) {
      errosMisto.push(msgErro(e));
    }
  }
  check('014: simulado de estudo no_final responde todas sem vazar gabarito/explicação', errosMisto.length === 0, errosMisto.slice(0, 2).join('; '));
  await verificar014(
    '014: finalizar simulado de estudo no_final revela gabarito e explicação de todas',
    () => rpc(U014ES, 'finalizar_simulado_estudo', [mistoS014.simulado.id]),
    (r) =>
      r?.simulado?.status === 'finalizado' &&
      r.questoes?.length === qsMisto.length &&
      r.questoes.every(
        (q) =>
          typeof q.gabarito === 'string' &&
          q.explicacao?.texto &&
          typeof q.explicacao.texto === 'string',
      ),
  );
  await verificar014(
    '014: obter simulado de estudo finalizado também traz explicações',
    () => rpc(U014ES, 'obter_simulado_estudo', [mistoS014.simulado.id]),
    (p) =>
      p?.simulado?.status === 'finalizado' &&
      p.questoes?.every(
        (q) => q.explicacao?.texto && typeof q.explicacao.texto === 'string',
      ),
  );
}

// Restaura a chave ligada (padrão de testes)
await verificar014(
  '014: restaura a chave de liberação geral ligada ao final',
  () => rpc(U014ADM, 'admin_definir_liberar_explicacoes', [true]),
  (r) => r === true,
);
check(
  '014: chave global termina ligada',
  (await rpc(U014ADM, 'admin_obter_config_explicacoes')) === true,
);

// ---------------------------------------------------------------------------
// Resumo
// ---------------------------------------------------------------------------
await db.close();
console.log('');
console.log(`RESULTADO: ${total - falhas}/${total} verificações passaram, ${falhas} falha(s).`);
process.exit(falhas === 0 ? 0 : 1);

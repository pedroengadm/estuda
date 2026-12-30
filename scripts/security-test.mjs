// Teste de segurança contra o projeto Supabase REAL (usa a chave anon + contas descartáveis).
//
// Uso (com .env.local já preenchido na pasta plataforma/):
//   npm run test:seguranca
//
// O que ele faz:
//   * cria 2 usuários descartáveis (e-mail estuda-teste-<timestamp>-a|b@example.com);
//   * tenta, com o cliente autenticado (role authenticated), INSERT/UPDATE/DELETE
//     diretos em simulados, simulado_questoes, pontuacoes, profiles, questoes e
//     catálogo — todos devem ser recusados pelo banco;
//   * executa o fluxo real pelas RPCs (iniciar, responder, finalizar, resultado,
//     resumo, desempenho) e confere que o gabarito nunca chega antes da resposta;
//   * verifica isolamento entre os usuários A e B e bloqueio do anônimo;
//   * confere que finalizar é idempotente e que pontos = acertos × 10;
//   * cobre a migração 004: escritas diretas negadas nas tabelas novas, funções
//     internas bloqueadas, definir_meta_diaria só no próprio perfil e valor a
//     partir do dia seguinte, ausência de gabarito em iniciar_sprint e
//     caderno_listar, isolamento entre A e B nas tabelas/RPCs novas e chamadas
//     anônimas bloqueadas.
//
// Observação: o script NÃO lê nem imprime segredos. O .env.local é carregado
// silenciosamente por process.loadEnvFile. As duas contas de teste ficam no
// projeto (remova-as em Authentication → Users se quiser).

import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = path.join(root, ".env.local");
if (fs.existsSync(envPath)) {
  try {
    process.loadEnvFile(envPath);
  } catch {
    /* formato inválido: cai na checagem abaixo */
  }
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  console.error("FAIL  NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY ausentes (defina no .env.local).");
  process.exit(1);
}

let total = 0;
let falhas = 0;

function resumir(v) {
  if (v === null || v === undefined) return String(v);
  const s = typeof v === "string" ? v : JSON.stringify(v);
  return s.length > 140 ? `${s.slice(0, 140)}...` : s;
}

function check(nome, cond, detalhe = "") {
  total += 1;
  if (!cond) falhas += 1;
  console.log(`${cond ? "PASS" : "FAIL"}  ${nome}${detalhe ? `  [${String(detalhe).replace(/\s+/g, " ").slice(0, 160)}]` : ""}`);
}

function msgErro(e) {
  return String(e?.message ?? e).replace(/\s+/g, " ").trim();
}

async function deveFalhar(nome, executar, padrao) {
  try {
    const { data, error } = await executar();
    if (error) {
      const msg = error.message ?? String(error);
      check(nome, !padrao || padrao.test(msg), msg);
      return msg;
    }
    check(nome, false, `ação foi ACEITA: ${resumir(data)}`);
    return null;
  } catch (e) {
    const msg = msgErro(e);
    check(nome, !padrao || padrao.test(msg), msg);
    return msg;
  }
}

async function devePassar(nome, executar) {
  try {
    const { data, error } = await executar();
    if (error) {
      check(nome, false, error.message);
      return null;
    }
    check(nome, true);
    return data;
  } catch (e) {
    check(nome, false, msgErro(e));
    return null;
  }
}

function novoCliente() {
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

const PERM = /permission denied|not allowed|violates row-level security/i;
// Funções de trigger não são expostas pelo PostgREST via RPC: a chamada falha
// com "Could not find the function ... in the schema cache" (PGRST202), o que
// também prova que o cliente não consegue executá-la.
const PERM_OU_NAO_EXPOSTA =
  /permission denied|not allowed|violates row-level security|could not find the function|schema cache/i;
const NAO_ENCONTRADO = /não encontrad[oa]/i;

const sufixo = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const emailA = `estuda-teste-${sufixo}-a@example.com`;
const emailB = `estuda-teste-${sufixo}-b@example.com`;
const senha = `Estuda-${randomUUID()}`;

async function cadastrar(email, nome) {
  const cliente = novoCliente();
  const { data, error } = await cliente.auth.signUp({
    email,
    password: senha,
    options: { data: { nome } },
  });
  if (error) return { erro: error.message };
  if (!data.session) {
    return {
      erro:
        "cadastro não devolveu sessão — desative “Confirm email” em Authentication → Sign In / Providers → Email e rode de novo",
    };
  }
  await cliente.auth.setSession({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });
  return { cliente, user: data.user };
}

console.log("Segurança — Estuda (Supabase real)");
console.log(`Projeto: ${url}`);
console.log("");

const cadA = await cadastrar(emailA, "Ana Teste");
if (cadA.erro) {
  check("cadastro do usuário A (confirmação de e-mail desligada)", false, cadA.erro);
  console.log("");
  console.log(`RESULTADO: ${total - falhas}/${total} verificações passaram, ${falhas} falha(s).`);
  process.exit(1);
}
const cadB = await cadastrar(emailB, "Bruno Teste");
if (cadB.erro) {
  check("cadastro do usuário B", false, cadB.erro);
  console.log("");
  console.log(`RESULTADO: ${total - falhas}/${total} verificações passaram, ${falhas} falha(s).`);
  process.exit(1);
}

const a = cadA.cliente;
const b = cadB.cliente;
const anon = novoCliente();
const idA = cadA.user.id;
const idB = cadB.user.id;
check("dois usuários descartáveis criados e autenticados", !!idA && !!idB && idA !== idB);

// ---------------------------------------------------------------------------
// 1. Perfil criado pelo trigger e leitura/escrita permitidas
// ---------------------------------------------------------------------------
const perfilA = await devePassar("A lê o próprio perfil (criado pelo trigger)", () =>
  a.from("profiles").select("id, nome, concurso_id, cargo_id").eq("id", idA).maybeSingle(),
);
check(
  "perfil de A nasceu com nome, concurso e cargo padrão",
  perfilA?.nome === "Ana Teste" && !!perfilA?.concurso_id && !!perfilA?.cargo_id,
  resumir(perfilA),
);
const CONCURSO = perfilA?.concurso_id;
const CARGO = perfilA?.cargo_id;

const perfisVistosPorA = await devePassar("A lista perfis", () => a.from("profiles").select("id"));
check("A vê somente o próprio perfil", Array.isArray(perfisVistosPorA) && perfisVistosPorA.length === 1 && perfisVistosPorA[0].id === idA);

const nomeAntes = perfilA?.nome;
const upd = await devePassar("A altera o próprio nome", () =>
  a.from("profiles").update({ nome: "Ana Teste Souza" }).eq("id", idA).select("nome"),
);
check("nome foi atualizado", Array.isArray(upd) && upd.length === 1 && upd[0].nome === "Ana Teste Souza", resumir(upd));
await a.from("profiles").update({ nome: nomeAntes }).eq("id", idA);

await deveFalhar("A NÃO altera concurso_id do perfil", () =>
  a.from("profiles").update({ concurso_id: CONCURSO }).eq("id", idA).select("id"),
);
await deveFalhar("A NÃO apaga o próprio perfil", () => a.from("profiles").delete().eq("id", idA).select("id"));
await deveFalhar("A NÃO insere perfil direto", () =>
  a.from("profiles").insert({ id: randomUUID(), nome: "X", concurso_id: CONCURSO, cargo_id: CARGO }),
);

const bUpd = await b.from("profiles").update({ nome: "Invadido" }).eq("id", idA).select("id");
check("B NÃO altera o perfil de A (RLS)", !bUpd.error && Array.isArray(bUpd.data) && bUpd.data.length === 0, bUpd.error?.message ?? resumir(bUpd.data));
const perfilB = await b.from("profiles").select("id, nome").eq("id", idB).maybeSingle();
check("perfil de B permanece intacto", perfilB.data?.nome === "Bruno Teste", resumir(perfilB.data));

// ---------------------------------------------------------------------------
// 2. Leituras proibidas de questões e escrita proibida no catálogo
// ---------------------------------------------------------------------------
await deveFalhar("A NÃO lê questoes direto", () => a.from("questoes").select("id").limit(1), PERM);
await deveFalhar("A NÃO lê alternativas direto", () => a.from("alternativas").select("id").limit(1), PERM);
await deveFalhar("A NÃO lê questao_concursos direto", () => a.from("questao_concursos").select("questao_id").limit(1), PERM);
await deveFalhar("A NÃO insere questão direto", () =>
  a.from("questoes").insert({ materia_id: randomUUID(), assunto: "X", banca: "X", ano: 2025, enunciado: "X", correta: "A" }),
);
await deveFalhar("A NÃO altera concurso direto", () => a.from("concursos").update({ nome: "Hack" }).eq("id", CONCURSO), PERM);
await deveFalhar("A NÃO insere concurso direto", () => a.from("concursos").insert({ slug: "hack", nome: "Hack" }), PERM);

const catalogo = await devePassar("A lê o catálogo (concursos)", () => a.from("concursos").select("slug, nome"));
check("catálogo tem o concurso pm-ba", Array.isArray(catalogo) && catalogo.some((c) => c.slug === "pm-ba"), resumir(catalogo));

// ---------------------------------------------------------------------------
// 3. Fluxo do simulado pela RPC (A)
// ---------------------------------------------------------------------------
const respIni = await a.rpc("iniciar_simulado");
const simA = respIni.data;
check("A inicia o simulado diário via RPC", !respIni.error && !!simA?.simulado?.id && simA.simulado.status === "em_andamento", respIni.error?.message ?? resumir(simA?.simulado));
if (respIni.error || !simA?.simulado?.id) {
  console.log("");
  console.log("Não foi possível seguir sem iniciar o simulado. O banco já recebeu os SQLs de supabase/migrations?");
  console.log(`RESULTADO: ${total - falhas}/${total} verificações passaram, ${falhas} falha(s).`);
  process.exit(1);
}
check("simulado tem 10 questões", simA.questoes.length === 10, simA.questoes.length);
check("questões não repetem", new Set(simA.questoes.map((q) => q.questao_id)).size === 10);
check("payload inicial não vaza gabarito", simA.questoes.every((q) => q.gabarito === null && q.correta === null && q.resposta === null));
check("alternativas vêm completas", simA.questoes.every((q) => Array.isArray(q.alternativas) && q.alternativas.length >= 2 && q.alternativas.length <= 26));
// O simulado sorteia primeiro as questões reais publicadas e só completa as
// vagas restantes com questões de teste (is_teste = true, banca "Teste").
// Com 10 ou mais reais elegíveis o simulado fica 100% real, sem questão de teste.
const reaisSimA = simA.questoes.filter((q) => q.is_teste === false);
const testesSimA = simA.questoes.filter((q) => q.is_teste === true);
check(
  "questões de teste (quando usadas) têm is_teste e banca Teste; reais não têm banca Teste",
  reaisSimA.length + testesSimA.length === simA.questoes.length &&
    testesSimA.every((q) => q.is_teste === true && q.banca === "Teste") &&
    reaisSimA.every((q) => q.is_teste === false && q.banca !== "Teste"),
  `reais=${reaisSimA.length}, teste=${testesSimA.length}`,
);
check(
  "reais vêm antes das questões de teste (teste só completa as vagas que faltam)",
  simA.questoes.every((q, i, arr) => i === 0 || !arr[i - 1].is_teste || q.is_teste),
  simA.questoes.map((q) => (q.is_teste ? "T" : "R")).join(""),
);
check("nenhuma questão anulada entra no simulado", simA.questoes.every((q) => !q.questao_id.endsWith("000000000020")));

const sqIds = simA.questoes.map((q) => q.id);
const primeira = simA.questoes[0];

// Escritas diretas com IDs reais e válidos: todas devem ser recusadas
await deveFalhar("A NÃO insere simulado direto", () =>
  a.from("simulados").insert({ user_id: idA, concurso_id: CONCURSO, cargo_id: CARGO, dia: simA.simulado.dia, total: 10 }),
  PERM,
);
await deveFalhar("A NÃO altera simulado direto", () =>
  a.from("simulados").update({ total: 99 }).eq("id", simA.simulado.id).select("id"),
  PERM,
);
await deveFalhar("A NÃO apaga simulado direto", () => a.from("simulados").delete().eq("id", simA.simulado.id).select("id"), PERM);
await deveFalhar("A NÃO insere resposta direto", () =>
  a.from("simulado_questoes").insert({ simulado_id: simA.simulado.id, questao_id: primeira.questao_id, ordem: 99 }),
  PERM,
);
await deveFalhar("A NÃO marca resposta direto", () =>
  a.from("simulado_questoes").update({ resposta: "A", correta: true, respondida_em: new Date().toISOString() }).eq("id", sqIds[0]).select("id"),
  PERM,
);
await deveFalhar("A NÃO apaga respostas direto", () => a.from("simulado_questoes").delete().eq("simulado_id", simA.simulado.id).select("id"), PERM);
await deveFalhar("A NÃO insere pontuação direto", () =>
  a.from("pontuacoes").insert({ user_id: idA, simulado_id: simA.simulado.id, pontos: 100, acertos: 10, total: 10 }),
  PERM,
);
await deveFalhar("A NÃO altera pontuação direto", () => a.from("pontuacoes").update({ pontos: 999 }).eq("user_id", idA).select("id"), PERM);
await deveFalhar("A NÃO apaga pontuação direto", () => a.from("pontuacoes").delete().eq("user_id", idA).select("id"), PERM);

const simLido = await devePassar("A lê o próprio simulado", () => a.from("simulados").select("id, status").eq("id", simA.simulado.id));
check("simulado de A continua íntegro após as tentativas", simLido?.length === 1 && simLido[0].status === "em_andamento");

// Funções internas não podem ser chamadas pelo cliente
await deveFalhar("A NÃO executa dia_atual direto", () => a.rpc("dia_atual"), PERM);
await deveFalhar("A NÃO executa calcular_sequencia direto", () => a.rpc("calcular_sequencia", { p_user_id: idB }), PERM);
await deveFalhar("A NÃO executa validar_questao direto", () => a.rpc("validar_questao"), PERM_OU_NAO_EXPOSTA);

// ---------------------------------------------------------------------------
// 4. Isolamento entre A e B
// ---------------------------------------------------------------------------
const rpcB1 = await b.rpc("iniciar_simulado");
const simB = rpcB1.data;
check("B inicia o próprio simulado (id diferente)", !rpcB1.error && !!simB?.simulado?.id && simB.simulado.id !== simA.simulado.id && simB.questoes.length === 10, rpcB1.error?.message);

// O sorteio é o mesmo para A e B (mesmo concurso e mesmas questões publicadas):
// se A trouxe 10 reais, há 10+ reais elegíveis e B também não pode ter questão
// de teste; se A trouxe menos de 10 reais, todas as reais elegíveis foram
// sorteadas, então B precisa trazer exatamente o mesmo conjunto de reais.
const reaisSimB = Array.isArray(simB?.questoes) ? simB.questoes.filter((q) => q.is_teste === false) : [];
const testesSimB = Array.isArray(simB?.questoes) ? simB.questoes.filter((q) => q.is_teste === true) : [];
const idsReaisA = new Set(reaisSimA.map((q) => q.questao_id));
const idsReaisB = new Set(reaisSimB.map((q) => q.questao_id));
check(
  "questões do simulado de B também têm is_teste e banca coerentes (reais antes das de teste)",
  Array.isArray(simB?.questoes) &&
    reaisSimB.length + testesSimB.length === simB.questoes.length &&
    testesSimB.every((q) => q.is_teste === true && q.banca === "Teste") &&
    reaisSimB.every((q) => q.is_teste === false && q.banca !== "Teste") &&
    simB.questoes.every((q, i, arr) => i === 0 || !arr[i - 1].is_teste || q.is_teste),
  `reais=${reaisSimB.length}, teste=${testesSimB.length}`,
);
check(
  "reais primeiro: com 10+ reais elegíveis o simulado não tem questão de teste (A 100% real implica B 100% real); com menos de 10, A e B trazem todas as reais elegíveis",
  reaisSimA.length === 10
    ? reaisSimB.length === 10 && testesSimB.length === 0
    : reaisSimB.length === reaisSimA.length &&
        idsReaisB.size === idsReaisA.size &&
        [...idsReaisA].every((id) => idsReaisB.has(id)),
  `A: reais=${reaisSimA.length} teste=${testesSimA.length}; B: reais=${reaisSimB.length} teste=${testesSimB.length}`,
);

await deveFalhar("B NÃO responde questão do simulado de A", () => b.rpc("responder_questao", { p_simulado_questao_id: sqIds[0], p_resposta: "A" }), NAO_ENCONTRADO);
await deveFalhar("B NÃO finaliza o simulado de A", () => b.rpc("finalizar_simulado", { p_simulado_id: simA.simulado.id }), NAO_ENCONTRADO);
await deveFalhar("B NÃO consulta o resultado do simulado de A", () => b.rpc("resultado_simulado", { p_simulado_id: simA.simulado.id }), NAO_ENCONTRADO);

const simsVistosPorB = await b.from("simulados").select("id");
check(
  "B vê somente o próprio simulado (RLS)",
  !simsVistosPorB.error &&
    Array.isArray(simsVistosPorB.data) &&
    simsVistosPorB.data.length === 1 &&
    simsVistosPorB.data[0].id === simB.simulado.id,
  simsVistosPorB.error?.message ?? resumir(simsVistosPorB.data),
);
const sqVistosPorB = await b.from("simulado_questoes").select("simulado_id, resposta");
check(
  "B vê somente as questões do próprio simulado (RLS)",
  !sqVistosPorB.error &&
    Array.isArray(sqVistosPorB.data) &&
    sqVistosPorB.data.length === 10 &&
    sqVistosPorB.data.every((r) => r.simulado_id === simB.simulado.id && r.resposta === null),
  sqVistosPorB.error?.message ?? resumir(sqVistosPorB.data),
);
const ptsVistosPorB = await b.from("pontuacoes").select("id");
check(
  "B não vê pontuações de A",
  !ptsVistosPorB.error && Array.isArray(ptsVistosPorB.data) && ptsVistosPorB.data.length === 0,
  ptsVistosPorB.error?.message ?? resumir(ptsVistosPorB.data),
);

const respostaDeA = await a.rpc("responder_questao", { p_simulado_questao_id: sqIds[0], p_resposta: "A" });
check("A responde a 1ª questão (mesmo com B tentando antes)", !respostaDeA.error && !!respostaDeA.data, respostaDeA.error?.message);

// ---------------------------------------------------------------------------
// 5. Correção na hora, validações e finalização (A)
// ---------------------------------------------------------------------------
const r1 = respostaDeA.data;
check("resposta devolve resposta, correção e gabarito", r1?.resposta === "A" && typeof r1?.correta === "boolean" && typeof r1?.gabarito === "string");
check("correção coerente com o gabarito", r1?.correta === (r1?.resposta === r1?.gabarito), resumir(r1));

await deveFalhar("não dá para responder a mesma questão duas vezes", () => a.rpc("responder_questao", { p_simulado_questao_id: sqIds[0], p_resposta: "B" }), /já foi respondida/i);
await deveFalhar("alternativa inexistente é recusada", () => a.rpc("responder_questao", { p_simulado_questao_id: sqIds[1], p_resposta: "Z" }), /alternativa inválida/i);
await deveFalhar("finalizar com questões em branco é recusado", () => a.rpc("finalizar_simulado", { p_simulado_id: simA.simulado.id }), /sem resposta/i);

const retomado = await a.rpc("iniciar_simulado");
check(
  "retomar mantém o mesmo simulado e revela gabarito só da questão já respondida",
  !retomado.error &&
    retomado.data.simulado.id === simA.simulado.id &&
    retomado.data.questoes.length === 10 &&
    retomado.data.questoes[0].resposta === "A" &&
    retomado.data.questoes[0].gabarito === r1.gabarito &&
    retomado.data.questoes.slice(1).every((q) => q.gabarito === null && q.correta === null && q.resposta === null),
  retomado.error?.message,
);

for (let i = 1; i < simA.questoes.length; i += 1) {
  const q = simA.questoes[i];
  // Alterna entre a primeira e a última alternativa (não sabemos o gabarito ainda).
  const letra = i % 2 === 1 ? q.alternativas[0].letra : q.alternativas[q.alternativas.length - 1].letra;
  const r = await a.rpc("responder_questao", { p_simulado_questao_id: q.id, p_resposta: letra });
  if (r.error || !r.data || typeof r.data.correta !== "boolean") {
    check(`responder questão ${i + 1}`, false, r.error?.message ?? resumir(r.data));
  }
}
const simCompleto = await a.rpc("iniciar_simulado");
check(
  "todas as 10 questões ficaram respondidas",
  !simCompleto.error && simCompleto.data.questoes.every((q) => q.resposta !== null && typeof q.correta === "boolean" && typeof q.gabarito === "string"),
);

const fin = await a.rpc("finalizar_simulado", { p_simulado_id: simA.simulado.id });
const resA = fin.data;
check("finalizar devolve o resultado", !fin.error && resA?.simulado?.status === "finalizado" && !!resA?.simulado?.finalizado_em, fin.error?.message);

const acertosReais = Array.isArray(resA?.questoes) ? resA.questoes.filter((q) => q.correta === true).length : -1;
check("acertos do resultado conferem com as correções", resA?.pontuacao?.acertos === acertosReais && acertosReais >= 0, `acertos=${resA?.pontuacao?.acertos} reais=${acertosReais}`);
check("pontos = acertos × 10", resA?.pontuacao?.pontos === acertosReais * 10 && resA?.pontuacao?.total === 10, `pontos=${resA?.pontuacao?.pontos}`);
check("resultado traz as 10 questões com resposta e gabarito", Array.isArray(resA?.questoes) && resA.questoes.length === 10 && resA.questoes.every((q) => typeof q.gabarito === "string" && typeof q.resposta === "string"));
check(
  "resultado traz desempenho por matéria coerente",
  Array.isArray(resA?.por_materia) &&
    resA.por_materia.reduce((s, m) => s + m.total, 0) === 10 &&
    resA.por_materia.reduce((s, m) => s + m.acertos, 0) === acertosReais &&
    resA.por_materia.every((m) => m.percentual === Math.round((100 * m.acertos) / m.total)),
  resumir(resA?.por_materia),
);

await deveFalhar("não dá para responder depois de finalizar", () => a.rpc("responder_questao", { p_simulado_questao_id: sqIds[1], p_resposta: "A" }), /já foi finalizado/i);

const fin2 = await a.rpc("finalizar_simulado", { p_simulado_id: simA.simulado.id });
check(
  "finalizar de novo é idempotente",
  !fin2.error && fin2.data?.pontuacao?.pontos === resA?.pontuacao?.pontos && fin2.data?.pontuacao?.acertos === resA?.pontuacao?.acertos,
  fin2.error?.message,
);
const ptsA = await a.from("pontuacoes").select("simulado_id, pontos, acertos, total").eq("user_id", idA);
check("existe exatamente 1 pontuação para A, com os pontos do resultado", ptsA.data?.length === 1 && ptsA.data[0].pontos === resA?.pontuacao?.pontos, resumir(ptsA.data));
const simDepois = await a.rpc("iniciar_simulado");
check("iniciar de novo no mesmo dia devolve o mesmo simulado finalizado", !simDepois.error && simDepois.data?.simulado?.id === simA.simulado.id && simDepois.data?.simulado?.status === "finalizado");
const simsDeA = await a.from("simulados").select("id");
check("A continua com um único simulado", simsDeA.data?.length === 1, resumir(simsDeA.data));

const ptsVistosPorB2 = await b.from("pontuacoes").select("id");
check(
  "B continua sem ver a pontuação de A",
  !ptsVistosPorB2.error && Array.isArray(ptsVistosPorB2.data) && ptsVistosPorB2.data.length === 0,
  ptsVistosPorB2.error?.message ?? resumir(ptsVistosPorB2.data),
);

// ---------------------------------------------------------------------------
// 6. Fase 2 (migração 004): meta diária, ofensiva, sprint e caderno de erros
// ---------------------------------------------------------------------------
const diaHoje = simA.simulado.dia;

// 6.1 Perfil e meta diária
const perfilMetaA = await devePassar("A lê a própria meta diária", () =>
  a.from("profiles").select("meta_diaria").eq("id", idA).maybeSingle(),
);
check("meta diária padrão de A é 15", perfilMetaA?.meta_diaria === 15, resumir(perfilMetaA));
await deveFalhar(
  "A NÃO altera profiles.meta_diaria direto",
  () => a.from("profiles").update({ meta_diaria: 99 }).eq("id", idA).select("id"),
  PERM,
);

// 6.2 Ofensiva criada pelo trigger para usuário novo (B)
const ofB = await devePassar("B lê a própria ofensiva", () =>
  b.from("ofensiva").select("user_id, dias_atual, recorde, congelamentos").eq("user_id", idB),
);
check(
  "trigger criou ofensiva de B com 1 congelamento inicial",
  Array.isArray(ofB) &&
    ofB.length === 1 &&
    ofB[0].user_id === idB &&
    ofB[0].congelamentos === 1 &&
    ofB[0].dias_atual === 0 &&
    ofB[0].recorde === 0,
  resumir(ofB),
);
const evInicialB = await devePassar("B lê os próprios eventos de ofensiva", () =>
  b.from("ofensiva_eventos").select("user_id, tipo, quantidade, dia"),
);
check(
  "B nasceu com exatamente 1 evento inicial de ofensiva",
  Array.isArray(evInicialB) &&
    evInicialB.length === 1 &&
    evInicialB[0].tipo === "inicial" &&
    evInicialB[0].quantidade === 1 &&
    evInicialB[0].dia === diaHoje &&
    evInicialB[0].user_id === idB,
  resumir(evInicialB),
);

// B passa pelo resumo antes das checagens de meta/isolamento (cria o retrato da meta dele)
const resumoB0 = await b.rpc("resumo_usuario");
check(
  "resumo inicial de B: meta 15, sem pontos, sem ofensiva ativa, sem sprint/caderno",
  !resumoB0.error &&
    resumoB0.data?.meta_diaria === 15 &&
    resumoB0.data?.meta_hoje?.meta === 15 &&
    resumoB0.data?.meta_hoje?.respondidas === 0 &&
    resumoB0.data?.meta_hoje?.batida === false &&
    resumoB0.data?.meta_hoje?.pontos_bonus === 20 &&
    resumoB0.data?.ofensiva?.atual === 0 &&
    resumoB0.data?.ofensiva?.congelamentos === 1 &&
    resumoB0.data?.sequencia === 0 &&
    resumoB0.data?.sprint_hoje === null &&
    resumoB0.data?.caderno?.total === 0 &&
    resumoB0.data?.pontos_totais === 0,
  resumoB0.error?.message ?? resumir(resumoB0.data),
);

// 6.3 Funções internas da 004 não podem ser executadas pelo cliente
await deveFalhar(
  "A NÃO executa verificar_meta",
  () => a.rpc("verificar_meta", { p_uid: idA, p_dia: diaHoje }),
  PERM_OU_NAO_EXPOSTA,
);
await deveFalhar(
  "A NÃO executa atualizar_ofensiva",
  () => a.rpc("atualizar_ofensiva", { p_uid: idA }),
  PERM_OU_NAO_EXPOSTA,
);
await deveFalhar(
  "A NÃO executa adicionar_erro_caderno",
  () => a.rpc("adicionar_erro_caderno", { p_uid: idA, p_questao_id: primeira.questao_id }),
  PERM_OU_NAO_EXPOSTA,
);
await deveFalhar(
  "A NÃO executa escolher_materia_fraca",
  () => a.rpc("escolher_materia_fraca", { p_uid: idA, p_concurso_id: CONCURSO, p_dia: diaHoje }),
  PERM_OU_NAO_EXPOSTA,
);
await deveFalhar(
  "A NÃO executa garantir_meta_do_dia",
  () => a.rpc("garantir_meta_do_dia", { p_uid: idA, p_dia: diaHoje }),
  PERM_OU_NAO_EXPOSTA,
);
await deveFalhar(
  "A NÃO executa contar_respondidas_dia",
  () => a.rpc("contar_respondidas_dia", { p_uid: idA, p_dia: diaHoje }),
  PERM_OU_NAO_EXPOSTA,
);
await deveFalhar(
  "A NÃO executa questao_elegivel",
  () => a.rpc("questao_elegivel", { p_questao_id: primeira.questao_id, p_concurso_id: CONCURSO }),
  PERM_OU_NAO_EXPOSTA,
);
await deveFalhar(
  "A NÃO executa questao_respondida_no_dia",
  () => a.rpc("questao_respondida_no_dia", { p_uid: idA, p_questao_id: primeira.questao_id, p_dia: diaHoje }),
  PERM_OU_NAO_EXPOSTA,
);
await deveFalhar("A NÃO executa criar_ofensiva", () => a.rpc("criar_ofensiva"), PERM_OU_NAO_EXPOSTA);

// 6.4 definir_meta_diaria: só afeta o próprio perfil, rejeita valor inválido e vale a partir do dia seguinte
const metaA20 = await a.rpc("definir_meta_diaria", { p_meta: 20 });
check(
  "definir_meta_diaria(20) de A muda a configuração e mantém a meta de hoje (15)",
  !metaA20.error &&
    metaA20.data?.meta_diaria === 20 &&
    metaA20.data?.meta_hoje === 15 &&
    typeof metaA20.data?.aplica_em === "string",
  metaA20.error?.message ?? resumir(metaA20.data),
);
const perfilAMeta20 = await a.from("profiles").select("meta_diaria").eq("id", idA).maybeSingle();
const perfilBMeta15 = await b.from("profiles").select("meta_diaria").eq("id", idB).maybeSingle();
check(
  "meta 20 de A fica só no perfil de A (B continua com 15)",
  perfilAMeta20.data?.meta_diaria === 20 && perfilBMeta15.data?.meta_diaria === 15,
  `A=${resumir(perfilAMeta20.data)} B=${resumir(perfilBMeta15.data)}`,
);
const resumoAMeta20 = await a.rpc("resumo_usuario");
check(
  "resumo de A informa meta configurada 20, meta de hoje 15 e troca para amanhã",
  !resumoAMeta20.error &&
    resumoAMeta20.data?.meta_diaria === 20 &&
    resumoAMeta20.data?.meta_hoje?.meta === 15 &&
    resumoAMeta20.data?.meta_hoje?.mudou_para_amanha === true,
  resumoAMeta20.error?.message ?? resumir(resumoAMeta20.data?.meta_hoje),
);
await deveFalhar(
  "definir_meta_diaria rejeita valor abaixo de 5",
  () => a.rpc("definir_meta_diaria", { p_meta: 4 }),
  /entre 5 e 100/i,
);
await deveFalhar(
  "definir_meta_diaria rejeita valor acima de 100",
  () => a.rpc("definir_meta_diaria", { p_meta: 101 }),
  /entre 5 e 100/i,
);
const perfilAMetaAposInvalido = await a.from("profiles").select("meta_diaria").eq("id", idA).maybeSingle();
check(
  "valores inválidos não alteram a meta de A (continua 20)",
  perfilAMetaAposInvalido.data?.meta_diaria === 20,
  resumir(perfilAMetaAposInvalido.data),
);
const metaB30 = await b.rpc("definir_meta_diaria", { p_meta: 30 });
const perfilAMetaAposB = await a.from("profiles").select("meta_diaria").eq("id", idA).maybeSingle();
const perfilBMeta30 = await b.from("profiles").select("meta_diaria").eq("id", idB).maybeSingle();
check(
  "definir_meta_diaria(30) de B afeta só o perfil de B e mantém a meta de hoje de B (15)",
  !metaB30.error &&
    metaB30.data?.meta_diaria === 30 &&
    metaB30.data?.meta_hoje === 15 &&
    perfilBMeta30.data?.meta_diaria === 30 &&
    perfilAMetaAposB.data?.meta_diaria === 20,
  metaB30.error?.message ?? `A=${resumir(perfilAMetaAposB.data)} B=${resumir(perfilBMeta30.data)}`,
);
const metaA15 = await a.rpc("definir_meta_diaria", { p_meta: 15 });
const metaB15 = await b.rpc("definir_meta_diaria", { p_meta: 15 });
check(
  "voltar as metas para 15 mantém a meta de hoje (15) dos dois",
  !metaA15.error &&
    metaA15.data?.meta_diaria === 15 &&
    metaA15.data?.meta_hoje === 15 &&
    !metaB15.error &&
    metaB15.data?.meta_diaria === 15 &&
    metaB15.data?.meta_hoje === 15,
  `${metaA15.error?.message ?? resumir(metaA15.data)} | ${metaB15.error?.message ?? resumir(metaB15.data)}`,
);

// 6.5 Sprint de A: 5 questões de hoje, sem repetir questão já respondida no dia.
// Com questões reais publicadas, pode haver matéria com 5+ respostas no simulado
// (modo matéria fraca); sem esse histórico, o modo tem de ser variado.
const maiorMateriaSimulado = Math.max(0, ...(resA?.por_materia ?? []).map((m) => m.total));
const spA = await a.rpc("iniciar_sprint");
const sp = spA.data;
const modoSprintValido =
  (sp?.sprint?.modo === "variado" && sp.sprint.materia_id === null && sp.sprint.materia === null) ||
  (sp?.sprint?.modo === "materia_fraca" &&
    typeof sp.sprint.materia_id === "string" &&
    typeof sp.sprint.materia === "string" &&
    sp.sprint.materia.length > 0);
const modoSprintEsperado =
  maiorMateriaSimulado < 5 ? sp?.sprint?.modo === "variado" && sp?.sprint?.materia_id === null : modoSprintValido;
check(
  "A inicia o sprint de hoje via RPC (5 questões; modo e matéria coerentes com o histórico do dia)",
  !spA.error &&
    !!sp?.sprint?.id &&
    sp.sprint.status === "em_andamento" &&
    modoSprintEsperado &&
    sp.sprint.total === 5 &&
    sp.sprint.dia === diaHoje &&
    Array.isArray(sp.questoes) &&
    sp.questoes.length === 5,
  spA.error?.message ?? resumir({ sprint: sp?.sprint, maiorMateriaSimulado }),
);
if (spA.error || !sp?.sprint?.id || !Array.isArray(sp.questoes) || sp.questoes.length === 0) {
  console.log("");
  console.log("Não foi possível seguir com os testes da 004: a migração 004_meta_ofensiva_sprint_caderno.sql foi aplicada no Supabase?");
  console.log(`RESULTADO: ${total - falhas}/${total} verificações passaram, ${falhas} falha(s).`);
  process.exit(1);
}
const sqSprint = sp.questoes;
check(
  "sprint de hoje tem 5 questões distintas, em ordem",
  new Set(sqSprint.map((q) => q.questao_id)).size === 5 && sqSprint.every((q, i) => q.ordem === i + 1),
  resumir(sqSprint.map((q) => q.ordem)),
);
check(
  "sprint de matéria fraca traz só questões da matéria escolhida",
  sp.sprint.modo !== "materia_fraca" || sqSprint.every((q) => q.materia === sp.sprint.materia),
  resumir({ materia: sp.sprint.materia, materias: [...new Set(sqSprint.map((q) => q.materia))] }),
);
check(
  "sprint não repete questão já respondida hoje no simulado",
  sqSprint.every((q) => !simA.questoes.some((s) => s.questao_id === q.questao_id)),
  resumir(sqSprint.map((q) => q.questao_id)),
);
check(
  "iniciar_sprint não vaza gabarito antes da resposta",
  sqSprint.every(
    (q) =>
      q.gabarito === null &&
      q.correta === null &&
      q.resposta === null &&
      Array.isArray(q.alternativas) &&
      q.alternativas.length >= 2,
  ),
  resumir(sqSprint.map((q) => ({ g: q.gabarito, c: q.correta, r: q.resposta }))),
);
const spA2 = await a.rpc("iniciar_sprint");
check(
  "retomar o sprint no mesmo dia devolve o mesmo sprint e as mesmas questões",
  !spA2.error &&
    spA2.data?.sprint?.id === sp.sprint.id &&
    JSON.stringify(spA2.data?.questoes?.map((q) => [q.id, q.questao_id])) ===
      JSON.stringify(sqSprint.map((q) => [q.id, q.questao_id])),
  spA2.error?.message,
);
await deveFalhar(
  "sprint: alternativa inexistente é recusada",
  () => a.rpc("responder_sprint", { p_sprint_questao_id: sqSprint[0].id, p_resposta: "Z" }),
  /alternativa inválida/i,
);
await deveFalhar(
  "sprint: finalizar com questões em branco é recusado",
  () => a.rpc("finalizar_sprint", { p_sprint_id: sp.sprint.id }),
  /sem resposta/i,
);

const respostasSprint = [];
for (let i = 0; i < sqSprint.length; i += 1) {
  const q = sqSprint[i];
  // As duas primeiras usam a última alternativa (sempre errada no seed de teste);
  // as demais usam a primeira. A coerência é conferida pelo resultado da RPC.
  const letra = i < 2 ? q.alternativas[q.alternativas.length - 1].letra : q.alternativas[0].letra;
  const r = await a.rpc("responder_sprint", { p_sprint_questao_id: q.id, p_resposta: letra });
  if (
    r.error ||
    !r.data ||
    typeof r.data.correta !== "boolean" ||
    typeof r.data.gabarito !== "string" ||
    r.data.resposta !== letra
  ) {
    check(
      `sprint: responder questão ${i + 1} devolve correção e gabarito`,
      false,
      r.error?.message ?? resumir(r.data),
    );
  }
  respostasSprint.push({ ...q, ...(r.data ?? {}) });
}
const erradasSprint = respostasSprint.filter((q) => q.correta === false);
const acertosSprint = respostasSprint.filter((q) => q.correta === true).length;
check(
  "sprint: respostas erradas detectadas e correção coerente com o gabarito",
  erradasSprint.length >= 1 &&
    respostasSprint.every((q) => typeof q.correta === "boolean" && q.correta === (q.resposta === q.gabarito)),
  resumir(respostasSprint.map((q) => ({ r: q.resposta, g: q.gabarito, c: q.correta }))),
);
await deveFalhar(
  "sprint: não dá para responder a mesma questão duas vezes",
  () => a.rpc("responder_sprint", { p_sprint_questao_id: sqSprint[0].id, p_resposta: "A" }),
  /já foi respondida/i,
);

// Erros do simulado e do sprint entram no caderno (sem duplicar)
const cadernoErrosA = await devePassar("A lê as próprias linhas de caderno_erros", () =>
  a.from("caderno_erros").select("questao_id, total_erros").eq("user_id", idA),
);
const errosSimulado = simA.questoes
  .filter((q) => resA?.questoes?.find((r) => r.ordem === q.ordem)?.correta === false)
  .map((q) => q.questao_id);
const errosSprint = erradasSprint.map((q) => q.questao_id);
check(
  "erros do simulado e do sprint entram no caderno de A (sem duplicar)",
  Array.isArray(cadernoErrosA) &&
    cadernoErrosA.length === new Set([...errosSimulado, ...errosSprint]).size &&
    errosSimulado.every((qid) => cadernoErrosA.some((c) => c.questao_id === qid)) &&
    errosSprint.every((qid) => cadernoErrosA.some((c) => c.questao_id === qid)),
  resumir({ errosSimulado: errosSimulado.length, errosSprint: errosSprint.length, caderno: cadernoErrosA?.length }),
);

const finSprint = await a.rpc("finalizar_sprint", { p_sprint_id: sp.sprint.id });
const resSprint = finSprint.data;
check(
  "finalizar sprint devolve acertos × 10 pontos e as 5 questões com resposta e gabarito",
  !finSprint.error &&
    resSprint?.sprint?.status === "finalizado" &&
    resSprint?.pontuacao?.total === 5 &&
    resSprint?.pontuacao?.acertos === acertosSprint &&
    resSprint?.pontuacao?.pontos === acertosSprint * 10 &&
    Array.isArray(resSprint?.questoes) &&
    resSprint.questoes.length === 5 &&
    resSprint.questoes.every(
      (q) => typeof q.resposta === "string" && typeof q.gabarito === "string" && typeof q.correta === "boolean",
    ),
  finSprint.error?.message ?? resumir(resSprint?.pontuacao),
);
const finSprint2 = await a.rpc("finalizar_sprint", { p_sprint_id: sp.sprint.id });
check(
  "finalizar sprint de novo é idempotente",
  !finSprint2.error &&
    finSprint2.data?.pontuacao?.pontos === resSprint?.pontuacao?.pontos &&
    finSprint2.data?.pontuacao?.acertos === resSprint?.pontuacao?.acertos,
  finSprint2.error?.message,
);
await deveFalhar(
  "sprint: não dá para responder depois de finalizar",
  () => a.rpc("responder_sprint", { p_sprint_questao_id: sqSprint[0].id, p_resposta: "A" }),
  /já foi finalizado/i,
);

const eventosA = await devePassar("A lê os próprios pontos_eventos", () =>
  a.from("pontos_eventos").select("tipo, pontos, referencia, dia").eq("user_id", idA),
);
const eventoMetaA = (eventosA ?? []).filter((e) => e.tipo === "meta");
const eventoSprintA = (eventosA ?? []).filter((e) => e.tipo === "sprint");
check(
  "pontos_eventos de A: 1 bônus de meta (+20) e 1 sprint (acertos × 10), sem duplicar",
  eventoMetaA.length === 1 &&
    eventoMetaA[0].pontos === 20 &&
    eventoMetaA[0].referencia === diaHoje &&
    eventoMetaA[0].dia === diaHoje &&
    eventoSprintA.length === 1 &&
    eventoSprintA[0].pontos === acertosSprint * 10 &&
    eventoSprintA[0].referencia === sp.sprint.id &&
    eventoSprintA[0].dia === diaHoje,
  resumir(eventosA),
);

const resumoMeta = await a.rpc("resumo_usuario");
check(
  "meta de A batida (10 do simulado + 5 do sprint): bônus +20, ofensiva 1 e pontos = simulado + 20 + sprint",
  !resumoMeta.error &&
    resumoMeta.data?.meta_diaria === 15 &&
    resumoMeta.data?.meta_hoje?.respondidas === 15 &&
    resumoMeta.data?.meta_hoje?.meta === 15 &&
    resumoMeta.data?.meta_hoje?.batida === true &&
    resumoMeta.data?.meta_hoje?.pontos_bonus === 20 &&
    resumoMeta.data?.meta_hoje?.mudou_para_amanha === false &&
    resumoMeta.data?.ofensiva?.atual === 1 &&
    resumoMeta.data?.ofensiva?.recorde === 1 &&
    resumoMeta.data?.ofensiva?.congelamentos === 1 &&
    resumoMeta.data?.ofensiva?.congelou_ultimo_dia === false &&
    resumoMeta.data?.sequencia === 1 &&
    resumoMeta.data?.sprint_hoje?.status === "finalizado" &&
    resumoMeta.data?.sprint_hoje?.pontos === acertosSprint * 10 &&
    resumoMeta.data?.sprint_hoje?.acertos === acertosSprint &&
    resumoMeta.data?.pontos_totais === resA?.pontuacao?.pontos + 20 + acertosSprint * 10,
  resumoMeta.error?.message ??
    resumir({ meta: resumoMeta.data?.meta_hoje, of: resumoMeta.data?.ofensiva, pts: resumoMeta.data?.pontos_totais }),
);

// 6.6 Caderno: lista sem gabarito, 1 tentativa por dia, 0 ponto e sem duplicar meta/pontos
const cadernoA = await devePassar("A lista o próprio caderno de erros", () => a.rpc("caderno_listar"));
const itensCadernoA = Array.isArray(cadernoA) ? cadernoA : [];
check(
  "caderno_listar de A traz os erros registrados, sem gabarito nem correção antes da tentativa",
  itensCadernoA.length === cadernoErrosA?.length &&
    itensCadernoA.length > 0 &&
    itensCadernoA.every(
      (i) =>
        i.refeita_hoje === false &&
        i.tentativa_hoje === null &&
        !("gabarito" in i) &&
        !("correta" in i) &&
        Array.isArray(i.alternativas) &&
        i.alternativas.length >= 2,
    ) &&
    !JSON.stringify(itensCadernoA).includes('"gabarito"') &&
    !JSON.stringify(itensCadernoA).includes('"correta"'),
  resumir({ n: itensCadernoA.length, esperado: cadernoErrosA?.length }),
);
const cadernoB = await devePassar("B lista o próprio caderno de erros", () => b.rpc("caderno_listar"));
check(
  "caderno_listar de B vem vazio (não vê erros de A)",
  Array.isArray(cadernoB) && cadernoB.length === 0,
  resumir(cadernoB),
);

const itemCaderno = itensCadernoA[0];
if (!itemCaderno) {
  console.log("");
  console.log("Não foi possível testar a prática do caderno: A não tem nenhum erro registrado.");
  console.log(`RESULTADO: ${total - falhas}/${total} verificações passaram, ${falhas} falha(s).`);
  process.exit(1);
}
const letraCaderno = itemCaderno.alternativas[0].letra;
const respCaderno = await a.rpc("caderno_responder", {
  p_questao_id: itemCaderno.questao_id,
  p_resposta: letraCaderno,
});
const rCad = respCaderno.data;
check(
  "caderno_responder devolve correção e gabarito só depois da resposta, com 0 ponto na Fase 2",
  !respCaderno.error &&
    rCad?.resposta === letraCaderno &&
    typeof rCad?.correta === "boolean" &&
    typeof rCad?.gabarito === "string" &&
    rCad?.correta === (rCad?.resposta === rCad?.gabarito) &&
    rCad?.pontos === 0,
  respCaderno.error?.message ?? resumir(rCad),
);
await deveFalhar(
  "caderno: segunda tentativa da mesma questão no mesmo dia é recusada",
  () =>
    a.rpc("caderno_responder", {
      p_questao_id: itemCaderno.questao_id,
      p_resposta: itemCaderno.alternativas[0].letra,
    }),
  /já foi refeita hoje/i,
);
const cadernoA2 = await a.rpc("caderno_listar");
const itensCadernoA2 = Array.isArray(cadernoA2.data) ? cadernoA2.data : [];
const itemDepois = itensCadernoA2.find((i) => i.questao_id === itemCaderno.questao_id);
check(
  "caderno_listar após a tentativa mostra refeita_hoje e a correção só da questão respondida",
  !cadernoA2.error &&
    itemDepois?.refeita_hoje === true &&
    itemDepois?.tentativa_hoje?.resposta === rCad?.resposta &&
    itemDepois?.tentativa_hoje?.correta === rCad?.correta &&
    itemDepois?.tentativa_hoje?.gabarito === rCad?.gabarito &&
    itensCadernoA2
      .filter((i) => i.questao_id !== itemCaderno.questao_id)
      .every(
        (i) =>
          i.refeita_hoje === false &&
          i.tentativa_hoje === null &&
          !("gabarito" in i) &&
          !("correta" in i),
      ),
  cadernoA2.error?.message ?? resumir(itemDepois),
);
const resumoPosCaderno = await a.rpc("resumo_usuario");
const eventosPosCaderno = await a.from("pontos_eventos").select("tipo, pontos").eq("user_id", idA);
check(
  "refazer questão do caderno não gera pontos, não duplica bônus/sprint/meta e não infla a meta",
  !resumoPosCaderno.error &&
    resumoPosCaderno.data?.pontos_totais === resumoMeta.data?.pontos_totais &&
    resumoPosCaderno.data?.meta_hoje?.respondidas === 15 &&
    resumoPosCaderno.data?.caderno?.total === itensCadernoA.length &&
    resumoPosCaderno.data?.caderno?.refeitas_hoje === 1 &&
    Array.isArray(eventosPosCaderno.data) &&
    eventosPosCaderno.data.length === 2 &&
    eventosPosCaderno.data.reduce((s, e) => s + e.pontos, 0) === 20 + acertosSprint * 10,
  resumoPosCaderno.error?.message ?? resumir({ caderno: resumoPosCaderno.data?.caderno, eventos: eventosPosCaderno.data }),
);

// 6.7 Escritas diretas nas tabelas novas: todas negadas para authenticated
const escritasNovas = [
  {
    tabela: "metas_dias",
    inserir: { user_id: idA, dia: diaHoje, meta: 15 },
    alterar: { meta: 20 },
    filtro: ["user_id", idA],
  },
  {
    tabela: "sprints",
    inserir: { user_id: idA, concurso_id: CONCURSO, dia: diaHoje, modo: "variado", total: 5 },
    alterar: { total: 99 },
    filtro: ["id", sp.sprint.id],
  },
  {
    tabela: "sprint_questoes",
    inserir: { sprint_id: sp.sprint.id, questao_id: sqSprint[0].questao_id, ordem: 99 },
    alterar: { resposta: "A", correta: true, respondida_em: new Date().toISOString() },
    filtro: ["sprint_id", sp.sprint.id],
  },
  {
    tabela: "caderno_erros",
    inserir: { user_id: idA, questao_id: itemCaderno.questao_id, total_erros: 1 },
    alterar: { total_erros: 99 },
    filtro: ["user_id", idA],
  },
  {
    tabela: "caderno_tentativas",
    inserir: { user_id: idA, questao_id: itemCaderno.questao_id, dia: diaHoje, resposta: "A", correta: false },
    alterar: { correta: true },
    filtro: ["user_id", idA],
  },
  {
    tabela: "pontos_eventos",
    inserir: { user_id: idA, dia: diaHoje, tipo: "meta", pontos: 20, referencia: diaHoje },
    alterar: { pontos: 999 },
    filtro: ["user_id", idA],
  },
  {
    tabela: "ofensiva",
    inserir: { user_id: randomUUID(), processado_ate: diaHoje },
    alterar: { congelamentos: 2, dias_atual: 99 },
    filtro: ["user_id", idA],
  },
  {
    tabela: "ofensiva_eventos",
    inserir: { user_id: idA, dia: diaHoje, tipo: "ganho", quantidade: 1 },
    alterar: { quantidade: 99 },
    filtro: ["user_id", idA],
  },
];
for (const t of escritasNovas) {
  await deveFalhar(`A NÃO insere ${t.tabela} direto`, () => a.from(t.tabela).insert(t.inserir), PERM);
  await deveFalhar(
    `A NÃO altera ${t.tabela} direto`,
    () => a.from(t.tabela).update(t.alterar).eq(t.filtro[0], t.filtro[1]).select(t.filtro[0]),
    PERM,
  );
  await deveFalhar(
    `A NÃO apaga ${t.tabela} direto`,
    () => a.from(t.tabela).delete().eq(t.filtro[0], t.filtro[1]).select(t.filtro[0]),
    PERM,
  );
}

// 6.8 Leitura cruzada: B não vê nenhum registro novo de A (RLS) e não age no sprint/caderno de A
const metasB = await b.from("metas_dias").select("user_id, dia, meta");
check(
  "B vê só os próprios retratos de meta (RLS)",
  !metasB.error && Array.isArray(metasB.data) && metasB.data.length >= 1 && metasB.data.every((r) => r.user_id === idB),
  metasB.error?.message ?? resumir(metasB.data),
);
const sprintsVistosPorB = await b.from("sprints").select("id, user_id");
check(
  "B não vê o sprint de A (RLS)",
  !sprintsVistosPorB.error && Array.isArray(sprintsVistosPorB.data) && sprintsVistosPorB.data.length === 0,
  sprintsVistosPorB.error?.message ?? resumir(sprintsVistosPorB.data),
);
const sqSprintVistosPorB = await b.from("sprint_questoes").select("sprint_id");
check(
  "B não vê as questões do sprint de A (RLS)",
  !sqSprintVistosPorB.error && Array.isArray(sqSprintVistosPorB.data) && sqSprintVistosPorB.data.length === 0,
  sqSprintVistosPorB.error?.message ?? resumir(sqSprintVistosPorB.data),
);
const cadernoVistoPorB = await b.from("caderno_erros").select("questao_id, user_id");
check(
  "B não vê os erros do caderno de A (RLS)",
  !cadernoVistoPorB.error && Array.isArray(cadernoVistoPorB.data) && cadernoVistoPorB.data.length === 0,
  cadernoVistoPorB.error?.message ?? resumir(cadernoVistoPorB.data),
);
const tentativasVistasPorB = await b.from("caderno_tentativas").select("questao_id, user_id");
check(
  "B não vê as tentativas de caderno de A (RLS)",
  !tentativasVistasPorB.error && Array.isArray(tentativasVistasPorB.data) && tentativasVistasPorB.data.length === 0,
  tentativasVistasPorB.error?.message ?? resumir(tentativasVistasPorB.data),
);
const pontosVistosPorB = await b.from("pontos_eventos").select("tipo, pontos, user_id");
check(
  "B não vê os pontos_eventos de A (RLS)",
  !pontosVistosPorB.error && Array.isArray(pontosVistosPorB.data) && pontosVistosPorB.data.length === 0,
  pontosVistosPorB.error?.message ?? resumir(pontosVistosPorB.data),
);
const ofVistaPorB = await b.from("ofensiva").select("user_id, dias_atual, recorde, congelamentos");
check(
  "B vê só a própria ofensiva (RLS)",
  !ofVistaPorB.error && Array.isArray(ofVistaPorB.data) && ofVistaPorB.data.length === 1 && ofVistaPorB.data[0].user_id === idB,
  ofVistaPorB.error?.message ?? resumir(ofVistaPorB.data),
);
const evVistosPorB = await b.from("ofensiva_eventos").select("user_id, tipo, dia");
check(
  "B vê só os próprios eventos de ofensiva (RLS)",
  !evVistosPorB.error && Array.isArray(evVistosPorB.data) && evVistosPorB.data.length >= 1 && evVistosPorB.data.every((r) => r.user_id === idB),
  evVistosPorB.error?.message ?? resumir(evVistosPorB.data),
);

const sprintsDeA = await a.from("sprints").select("id, status").eq("user_id", idA);
const sqSprintDeA = await a.from("sprint_questoes").select("id").eq("sprint_id", sp.sprint.id);
const ofDeA = await a.from("ofensiva").select("user_id, recorde, congelamentos").eq("user_id", idA);
check(
  "A continua vendo os próprios registros novos (sprint, questões, ofensiva)",
  Array.isArray(sprintsDeA.data) && sprintsDeA.data.length === 1 && sprintsDeA.data[0].id === sp.sprint.id &&
    Array.isArray(sqSprintDeA.data) && sqSprintDeA.data.length === 5 &&
    Array.isArray(ofDeA.data) && ofDeA.data.length === 1 && ofDeA.data[0].user_id === idA && ofDeA.data[0].recorde === 1,
  resumir({ sprints: sprintsDeA.data, sq: sqSprintDeA.data?.length, of: ofDeA.data }),
);

await deveFalhar(
  "B NÃO responde questão do sprint de A",
  () => b.rpc("responder_sprint", { p_sprint_questao_id: sqSprint[0].id, p_resposta: "A" }),
  NAO_ENCONTRADO,
);
await deveFalhar(
  "B NÃO finaliza o sprint de A",
  () => b.rpc("finalizar_sprint", { p_sprint_id: sp.sprint.id }),
  NAO_ENCONTRADO,
);
await deveFalhar(
  "B NÃO refaz questão do caderno de A",
  () => b.rpc("caderno_responder", { p_questao_id: itemCaderno.questao_id, p_resposta: itemCaderno.alternativas[0].letra }),
  NAO_ENCONTRADO,
);

// ---------------------------------------------------------------------------
// 7. Resumo e desempenho
// ---------------------------------------------------------------------------
const resumo = await a.rpc("resumo_usuario");
check(
  "resumo: pontos, sequência e simulado de hoje",
  !resumo.error &&
    resumo.data?.pontos_totais === resA?.pontuacao?.pontos + 20 + resSprint?.pontuacao?.pontos &&
    resumo.data?.sequencia >= 1 &&
    resumo.data?.hoje?.status === "finalizado" &&
    resumo.data?.hoje?.pontos === resA?.pontuacao?.pontos &&
    resumo.data?.simulados_finalizados === 1 &&
    resumo.data?.questoes_respondidas === 10 &&
    resumo.data?.acertos === acertosReais,
  resumo.error?.message ?? resumir(resumo.data),
);

const des = await a.rpc("desempenho_por_materia");
check(
  "desempenho por matéria: 10 questões e acertos coerentes",
  !des.error &&
    Array.isArray(des.data) &&
    des.data.length > 0 &&
    des.data.reduce((s, m) => s + m.total, 0) === 10 &&
    des.data.reduce((s, m) => s + m.acertos, 0) === acertosReais,
  des.error?.message ?? resumir(des.data),
);

const resumoB = await b.rpc("resumo_usuario");
check(
  "resumo de B é independente de A",
  !resumoB.error &&
    resumoB.data?.pontos_totais === 0 &&
    resumoB.data?.simulados_finalizados === 0 &&
    resumoB.data?.sprint_hoje === null &&
    resumoB.data?.caderno?.total === 0 &&
    resumoB.data?.ofensiva?.atual === 0,
  resumoB.error?.message ?? resumir(resumoB.data),
);

// ---------------------------------------------------------------------------
// 8. Anônimo
// ---------------------------------------------------------------------------
const catAnon = await devePassar("anônimo lê o catálogo (necessário no cadastro)", () => anon.from("concursos").select("slug"));
check("catálogo público tem pm-ba", Array.isArray(catAnon) && catAnon.some((c) => c.slug === "pm-ba"));
await deveFalhar("anônimo NÃO lê perfis", () => anon.from("profiles").select("id").limit(1), PERM);
await deveFalhar("anônimo NÃO lê simulados", () => anon.from("simulados").select("id").limit(1), PERM);
await deveFalhar("anônimo NÃO lê questões", () => anon.from("questoes").select("id").limit(1), PERM);
await deveFalhar("anônimo NÃO executa iniciar_simulado", () => anon.rpc("iniciar_simulado"), PERM);
await deveFalhar("anônimo NÃO executa resumo_usuario", () => anon.rpc("resumo_usuario"), PERM);
await deveFalhar("anônimo NÃO executa desempenho_por_materia", () => anon.rpc("desempenho_por_materia"), PERM);
await deveFalhar("anônimo NÃO executa finalizar_simulado", () => anon.rpc("finalizar_simulado", { p_simulado_id: simA.simulado.id }), PERM);

// Tabelas e RPCs novas da 004 também bloqueadas para o anônimo
for (const tabela of [
  "metas_dias",
  "sprints",
  "sprint_questoes",
  "caderno_erros",
  "caderno_tentativas",
  "pontos_eventos",
  "ofensiva",
  "ofensiva_eventos",
]) {
  await deveFalhar(`anônimo NÃO lê ${tabela}`, () => anon.from(tabela).select("*").limit(1), PERM);
}
await deveFalhar("anônimo NÃO executa definir_meta_diaria", () => anon.rpc("definir_meta_diaria", { p_meta: 15 }), PERM);
await deveFalhar("anônimo NÃO executa iniciar_sprint", () => anon.rpc("iniciar_sprint"), PERM);
await deveFalhar(
  "anônimo NÃO executa responder_sprint",
  () => anon.rpc("responder_sprint", { p_sprint_questao_id: sqSprint[0].id, p_resposta: "A" }),
  PERM,
);
await deveFalhar("anônimo NÃO executa finalizar_sprint", () => anon.rpc("finalizar_sprint", { p_sprint_id: sp.sprint.id }), PERM);
await deveFalhar("anônimo NÃO executa caderno_listar", () => anon.rpc("caderno_listar"), PERM);
await deveFalhar(
  "anônimo NÃO executa caderno_responder",
  () => anon.rpc("caderno_responder", { p_questao_id: itemCaderno.questao_id, p_resposta: "A" }),
  PERM,
);
await deveFalhar(
  "anônimo NÃO executa responder_questao",
  () => anon.rpc("responder_questao", { p_simulado_questao_id: sqIds[0], p_resposta: "A" }),
  PERM,
);

// ---------------------------------------------------------------------------
// Resumo
// ---------------------------------------------------------------------------
console.log("");
console.log(`Contas de teste criadas: ${emailA} e ${emailB}`);
console.log("(opcional: remova-as em Supabase → Authentication → Users)");
console.log("");
console.log(`RESULTADO: ${total - falhas}/${total} verificações passaram, ${falhas} falha(s).`);
process.exit(falhas === 0 ? 0 : 1);

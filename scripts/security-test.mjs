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
//   * confere que finalizar é idempotente e que pontos = acertos × 10.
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
check("questões de teste marcadas com is_teste e banca Teste", simA.questoes.every((q) => q.is_teste === true && q.banca === "Teste"));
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
// 6. Resumo e desempenho
// ---------------------------------------------------------------------------
const resumo = await a.rpc("resumo_usuario");
check(
  "resumo: pontos, sequência e simulado de hoje",
  !resumo.error &&
    resumo.data?.pontos_totais === resA?.pontuacao?.pontos &&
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
check("resumo de B é independente de A", !resumoB.error && resumoB.data?.pontos_totais === 0 && resumoB.data?.simulados_finalizados === 0, resumoB.error?.message ?? resumir(resumoB.data));

// ---------------------------------------------------------------------------
// 7. Anônimo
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

// ---------------------------------------------------------------------------
// Resumo
// ---------------------------------------------------------------------------
console.log("");
console.log(`Contas de teste criadas: ${emailA} e ${emailB}`);
console.log("(opcional: remova-as em Supabase → Authentication → Users)");
console.log("");
console.log(`RESULTADO: ${total - falhas}/${total} verificações passaram, ${falhas} falha(s).`);
process.exit(falhas === 0 ? 0 : 1);

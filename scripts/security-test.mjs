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
//     anônimas bloqueadas;
//   * cobre a migração 005 (Desforra): tempo por concurso, RLS e escritas
//     diretas negadas em concurso_tempos_prova/desforras/desforra_questoes,
//     bloqueio recíproco entre Caderno e Desforra, acerto na Desforra como
//     recuperação no Caderno sem duplicar meta, 6 pontos por acerto sem
//     duplicação, uma tentativa por dia, isolamento entre A e B, funções
//     internas/admin bloqueadas e anônimo sem acesso a tabelas/RPCs novas.
//   * cobre a migração 006 (Planos e materiais): aluno não altera o próprio
//     plano nem grava em planos/acessos_alunos/materiais/material_planos, não
//     chama RPCs administrativas nem registrar_material_arquivo/
//     material_obter_download, não lê nem assina objeto direto do bucket
//     privado materiais, material bloqueado não expõe nome/tamanho/caminho e
//     a rota /api/materiais/[id]/arquivo nega sem login, plano errado, plano
//     vencido e material despublicado;
//   * cobre a migração 009 (Sugestões): aluno envia por RPC, limite de 5/dia,
//     texto é guardado como texto puro, aluno não lê/insere/altera direto nem
//     chama RPCs administrativas, anônimo bloqueado, admin lista e muda status
//     (nova/planejada/feita), B não interfere e service_role lê com grant
//     explícito;
//   * cobre a migração 010 (Treino livre): aluno não escreve direto nas tabelas
//     novas nem chama funções internas, anônimo bloqueado, disponibilidade só
//     com questões reais, início/retomada/resposta/finalização/resultado/
//     encerramento por RPCs com gabarito só após responder, isolamento entre A
//     e B, rodada única em aberto e novas rodadas no mesmo dia, sem pontuação
//     própria, e service_role com grants explícitos;
//   * cobre a migração 011 (Simulados de estudo): sem acesso direto às tabelas,
//     funções internas e anônimo bloqueados, listagem por ano, prova/misto por
//     RPC com questões reais, gabarito mascarado no modo só no final e revelado
//     ao finalizar, isolamento entre A e B, respostas contam desempenho mas não
//     meta/pontos/bônus, e service_role com grants explícitos;
//   * cobre a migração 014 (Explicações das questões): aluno não lê/insere/
//     altera/apaga configuracoes, questao_explicacoes e alternativas direto nem
//     executa as funções internas, anônimo bloqueado, RPCs administrativas só
//     para admin (texto puro até 3000, alternativas, status rascunho/revisada e
//     chave global), aluno recebe explicação revisada só após o gabarito e
//     conforme plano/modo (Recruta só no simulado diário; Soldado/Comando
//     válidos em todos), rascunho nunca aparece e service_role lê com grants
//     explícitos.
//
// Para a seção 006 são necessários:
//   * SUPABASE_SERVICE_ROLE_KEY no .env.local (usada só para criar/limpar os
//     fixtures desta seção; nunca vai para o navegador);
//   * app Next rodando para testar a rota de download. Por padrão usa
//     http://localhost:3000; para outro endereço defina SECURITY_TEST_APP_URL
//     (ex.: SECURITY_TEST_APP_URL=http://localhost:3001 npm run test:seguranca).
// Os fixtures da 006 são apagados no fim quando o teste chega até a limpeza.
// Se o script for interrompido, veja o bloco "Limpeza dos fixtures da 006"
// abaixo para remover materiais, vínculos, objeto do bucket e restaurar A.
//
// Observação: o script NÃO lê nem imprime segredos. O .env.local é carregado
// silenciosamente por process.loadEnvFile. As duas contas de teste ficam no
// projeto (remova-as em Authentication → Users se quiser).

import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";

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

// Diagnóstico seguro: imprime apenas etapa, código, status, mensagem, detalhes
// e dica, sempre redigindo qualquer coisa com formato de chave/JWT/Bearer.
function redigirSegredo(valor) {
  return String(valor ?? "")
    .replace(/eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g, "[REDIGIDO]")
    .replace(/sb_(?:secret|publishable)_[A-Za-z0-9._-]+/gi, "[REDIGIDO]")
    .replace(/Bearer\s+[A-Za-z0-9._~+/-]+=*/gi, "Bearer [REDIGIDO]")
    .replace(/apikey["']?\s*[:=]\s*["']?[^"'\s,}]+/gi, "apikey=[REDIGIDO]");
}

function imprimirErroSeguro(etapa, erro) {
  const campos = {
    etapa,
    codigo: erro?.code ?? null,
    status: erro?.statusCode ?? erro?.status ?? null,
    mensagem: redigirSegredo(erro?.message ?? erro ?? "sem mensagem"),
    detalhes: erro?.details == null ? null : redigirSegredo(erro.details),
    dica: erro?.hint == null ? null : redigirSegredo(erro.hint),
  };
  console.log(
    `ERRO DETALHADO [${campos.etapa}] codigo=${campos.codigo ?? "null"} status=${campos.status ?? "null"} mensagem=${JSON.stringify(campos.mensagem)} detalhes=${JSON.stringify(campos.detalhes)} dica=${JSON.stringify(campos.dica)}`,
  );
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
  return { cliente, user: data.user, session: data.session };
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
  {
    tabela: "concurso_tempos_prova",
    inserir: {
      concurso_id: CONCURSO,
      duracao_total_min: 270,
      questoes_objetivas: 80,
      reserva_redacao_min: 70,
      tempo_por_questao_seg: 150,
    },
    alterar: { tempo_por_questao_seg: 1 },
    filtro: ["concurso_id", CONCURSO],
  },
  {
    tabela: "desforras",
    inserir: {
      user_id: idA,
      concurso_id: CONCURSO,
      simulado_id: simA.simulado.id,
      dia: diaHoje,
      total: 1,
      tempo_por_questao_seg: 150,
      segundos_totais: 150,
      expira_em: new Date(Date.now() + 60_000).toISOString(),
    },
    alterar: { total: 5 },
    filtro: ["user_id", idA],
  },
  {
    tabela: "desforra_questoes",
    inserir: { desforra_id: randomUUID(), questao_id: primeira.questao_id, ordem: 1 },
    alterar: { resposta: "A", correta: true, respondida_em: new Date().toISOString() },
    filtro: ["questao_id", primeira.questao_id],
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
// 7.1 Fase 3 (migração 005): Desforra, tempo por concurso e bloqueios
// ---------------------------------------------------------------------------
const errosSimuladoUnicos = [...new Set(errosSimulado)];
check(
  "Desforra: A tem ao menos 2 erros do simulado de hoje para testar os bloqueios",
  errosSimuladoUnicos.length >= 2,
  `erros=${errosSimuladoUnicos.length}`,
);
if (errosSimuladoUnicos.length < 2) {
  console.log("");
  console.log("Não foi possível seguir com os testes da 005: são necessários ao menos 2 erros do simulado de hoje.");
  console.log(`RESULTADO: ${total - falhas}/${total} verificações passaram, ${falhas} falha(s).`);
  process.exit(1);
}

const cfgTempo = await devePassar("A lê o tempo da prova configurado por concurso", () =>
  a
    .from("concurso_tempos_prova")
    .select("concurso_id, duracao_total_min, questoes_objetivas, reserva_redacao_min, tempo_por_questao_seg")
    .eq("concurso_id", CONCURSO)
    .maybeSingle(),
);
check(
  "concurso_tempos_prova: PM-BA configurado com 270 min, 80 objetivas, reserva 70 min e 150 s/questão",
  cfgTempo?.duracao_total_min === 270 &&
    cfgTempo?.questoes_objetivas === 80 &&
    cfgTempo?.reserva_redacao_min === 70 &&
    cfgTempo?.tempo_por_questao_seg === 150,
  resumir(cfgTempo),
);

await deveFalhar(
  "A NÃO executa fechar_desforra",
  () => a.rpc("fechar_desforra", { p_uid: idA, p_desforra_id: randomUUID(), p_manual: true }),
  PERM_OU_NAO_EXPOSTA,
);
await deveFalhar(
  "A NÃO executa fechar_desforras_expiradas",
  () => a.rpc("fechar_desforras_expiradas", { p_uid: idA }),
  PERM_OU_NAO_EXPOSTA,
);
await deveFalhar(
  "A NÃO executa questao_em_desforra_andamento",
  () =>
    a.rpc("questao_em_desforra_andamento", {
      p_uid: idA,
      p_questao_id: errosSimuladoUnicos[0],
      p_dia: diaHoje,
    }),
  PERM_OU_NAO_EXPOSTA,
);
await deveFalhar(
  "A (não admin) NÃO executa admin_definir_tempo_prova",
  () =>
    a.rpc("admin_definir_tempo_prova", {
      p_concurso_id: CONCURSO,
      p_duracao_total_min: 270,
      p_questoes_objetivas: 80,
      p_reserva_redacao_min: 70,
      p_fonte_edital: "teste de segurança",
    }),
  /acesso restrito/i,
);

// BLOQUEIO 1 (preparação): garante uma errada do simulado já refeita hoje no Caderno.
let alvoCadernoDesforra = itemCaderno.questao_id;
if (!errosSimuladoUnicos.includes(alvoCadernoDesforra)) {
  alvoCadernoDesforra = errosSimuladoUnicos[0];
  const itemPreparo = itensCadernoA.find((i) => i.questao_id === alvoCadernoDesforra);
  const respPreparo = await a.rpc("caderno_responder", {
    p_questao_id: alvoCadernoDesforra,
    p_resposta: itemPreparo.alternativas[0].letra,
  });
  check(
    "Desforra: preparação refaz uma errada do simulado no Caderno antes (0 ponto)",
    !respPreparo.error && respPreparo.data?.pontos === 0,
    respPreparo.error?.message ?? resumir(respPreparo.data),
  );
}

const elegiveisDesforraEsperados = errosSimuladoUnicos.filter((qid) => qid !== alvoCadernoDesforra);
const cadAntesDesforraResp = await a.rpc("caderno_listar");
const cadAntesDesforra = Array.isArray(cadAntesDesforraResp.data) ? cadAntesDesforraResp.data : [];
const refeitasAntesDesforra = cadAntesDesforra.filter((i) => i.refeita_hoje).length;
const itemAlvoCaderno = cadAntesDesforra.find((i) => i.questao_id === alvoCadernoDesforra);
check(
  "Caderno antes da Desforra: questão já refeita hoje e nenhuma bloqueada ainda",
  !cadAntesDesforraResp.error &&
    itemAlvoCaderno?.refeita_hoje === true &&
    cadAntesDesforra.every((i) => i.bloqueada_desforra === false),
  cadAntesDesforraResp.error?.message ?? resumir({ alvo: itemAlvoCaderno?.refeita_hoje, refeitas: refeitasAntesDesforra }),
);

const desIni = await a.rpc("iniciar_desforra");
const desforraA = desIni.data;
check(
  "A inicia a Desforra do dia via RPC (até 5 erradas do simulado, tempo do concurso e prazo único)",
  !desIni.error &&
    !!desforraA?.desforra?.id &&
    desforraA.desforra.status === "em_andamento" &&
    desforraA.desforra.dia === diaHoje &&
    desforraA.desforra.total === Math.min(5, elegiveisDesforraEsperados.length) &&
    Array.isArray(desforraA.questoes) &&
    desforraA.questoes.length === desforraA.desforra.total &&
    desforraA.desforra.tempo_por_questao_seg === cfgTempo?.tempo_por_questao_seg &&
    desforraA.desforra.segundos_totais === desforraA.desforra.total * desforraA.desforra.tempo_por_questao_seg,
  desIni.error?.message ?? resumir(desforraA?.desforra),
);
if (desIni.error || !desforraA?.desforra?.id || !Array.isArray(desforraA.questoes) || desforraA.questoes.length === 0) {
  console.log("");
  console.log("Não foi possível seguir com os testes da 005: a migração 005_desforra_tempo_concurso.sql foi aplicada no Supabase?");
  console.log(`RESULTADO: ${total - falhas}/${total} verificações passaram, ${falhas} falha(s).`);
  process.exit(1);
}
const qDes = desforraA.questoes;
const idsDes = qDes.map((q) => q.questao_id);
check(
  "BLOQUEIO 1: questão já refeita hoje no Caderno não entra na Desforra",
  !idsDes.includes(alvoCadernoDesforra) &&
    JSON.stringify(idsDes) === JSON.stringify(elegiveisDesforraEsperados.slice(0, qDes.length)),
  resumir({ alvoCadernoDesforra, idsDes }),
);
check(
  "Desforra: até 5 questões, sem gabarito antes de responder e alternativas completas",
  qDes.length >= 1 &&
    qDes.length <= 5 &&
    qDes.every(
      (q) =>
        q.resposta === null &&
        q.correta === null &&
        q.gabarito === null &&
        Array.isArray(q.alternativas) &&
        q.alternativas.length >= 2,
    ),
  resumir(qDes.map((q) => ({ g: q.gabarito, c: q.correta, r: q.resposta }))),
);

const gabaritoPorQuestaoSimA = new Map();
for (const q of simA.questoes) {
  const r = resA?.questoes?.find((x) => x.ordem === q.ordem);
  if (typeof r?.gabarito === "string") gabaritoPorQuestaoSimA.set(q.questao_id, r.gabarito);
}
check(
  "Desforra: gabaritos das questões vêm do resultado do próprio simulado de A",
  qDes.every((q) => typeof gabaritoPorQuestaoSimA.get(q.questao_id) === "string"),
  resumir(idsDes.map((id) => gabaritoPorQuestaoSimA.get(id))),
);

const desRetomada = await a.rpc("iniciar_desforra");
check(
  "Desforra: retomar no mesmo dia devolve a mesma tentativa e as mesmas questões",
  !desRetomada.error &&
    desRetomada.data?.desforra?.id === desforraA.desforra.id &&
    JSON.stringify(desRetomada.data?.questoes?.map((q) => q.id)) === JSON.stringify(qDes.map((q) => q.id)),
  desRetomada.error?.message,
);
const desRowsA = await a.from("desforras").select("id, status, total, tempo_por_questao_seg, segundos_totais").eq("user_id", idA);
check(
  "A vê exatamente 1 Desforra em desforras, com o retrato do tempo",
  Array.isArray(desRowsA.data) &&
    desRowsA.data.length === 1 &&
    desRowsA.data[0].id === desforraA.desforra.id &&
    desRowsA.data[0].status === "em_andamento" &&
    desRowsA.data[0].tempo_por_questao_seg === cfgTempo?.tempo_por_questao_seg,
  desRowsA.error?.message ?? resumir(desRowsA.data),
);

const desforraQuestoesA = await a.from("desforra_questoes").select("id, questao_id, ordem, resposta, correta").eq("desforra_id", desforraA.desforra.id);
check(
  "A vê as próprias questões da Desforra (ordem e sem resposta inicial)",
  !desforraQuestoesA.error &&
    Array.isArray(desforraQuestoesA.data) &&
    desforraQuestoesA.data.length === qDes.length &&
    desforraQuestoesA.data.every((r) => r.resposta === null && r.correta === null),
  desforraQuestoesA.error?.message ?? resumir(desforraQuestoesA.data),
);

const cadAtivoResp = await a.rpc("caderno_listar");
const cadAtivo = Array.isArray(cadAtivoResp.data) ? cadAtivoResp.data : [];
const cadItensDesforra = cadAtivo.filter((i) => idsDes.includes(i.questao_id));
const cadAlvoForaDesforra = cadAtivo.find((i) => i.questao_id === alvoCadernoDesforra);
check(
  "BLOQUEIO 2: questões da Desforra em andamento aparecem bloqueadas no Caderno",
  !cadAtivoResp.error &&
    cadItensDesforra.length === qDes.length &&
    cadItensDesforra.every((i) => i.bloqueada_desforra === true && i.refeita_hoje === false) &&
    cadAlvoForaDesforra?.bloqueada_desforra === false &&
    cadAlvoForaDesforra?.refeita_hoje === true,
  cadAtivoResp.error?.message ?? resumir({ bloqueadas: cadItensDesforra.length, fora: cadAlvoForaDesforra?.bloqueada_desforra }),
);
const itemCadBloqueado = cadItensDesforra[0];
await deveFalhar(
  "BLOQUEIO 2: caderno_responder recusa questão de Desforra em andamento",
  () =>
    a.rpc("caderno_responder", {
      p_questao_id: qDes[0].questao_id,
      p_resposta: itemCadBloqueado.alternativas[0].letra,
    }),
  /desforra em andamento/i,
);

const desB = await b.from("desforras").select("id, user_id");
const dqB = await b.from("desforra_questoes").select("desforra_id, questao_id");
check(
  "B não vê a Desforra nem as questões da Desforra de A (RLS)",
  !desB.error &&
    Array.isArray(desB.data) &&
    desB.data.length === 0 &&
    !dqB.error &&
    Array.isArray(dqB.data) &&
    dqB.data.length === 0,
  desB.error?.message ?? resumir({ desforras: desB.data, questoes: dqB.data }),
);
await deveFalhar(
  "B NÃO responde questão da Desforra de A",
  () =>
    b.rpc("responder_desforra", {
      p_desforra_questao_id: qDes[0].id,
      p_resposta: qDes[0].alternativas[0].letra,
    }),
  NAO_ENCONTRADO,
);
await deveFalhar(
  "B NÃO finaliza a Desforra de A",
  () => b.rpc("finalizar_desforra", { p_desforra_id: desforraA.desforra.id }),
  NAO_ENCONTRADO,
);
await deveFalhar(
  "B NÃO consulta o resultado da Desforra de A",
  () => b.rpc("resultado_desforra", { p_desforra_id: desforraA.desforra.id }),
  NAO_ENCONTRADO,
);
const resumoBDes = await b.rpc("resumo_usuario");
check(
  "resumo de B não mostra Desforra de A (desforra_hoje vazia/indisponível)",
  !resumoBDes.error &&
    resumoBDes.data?.desforra_hoje?.id === null &&
    resumoBDes.data?.desforra_hoje?.status === null &&
    resumoBDes.data?.desforra_hoje?.disponivel === false,
  resumoBDes.error?.message ?? resumir(resumoBDes.data?.desforra_hoje),
);

const metaAntesDesforra = await a.rpc("resumo_usuario");
const corrDes0 = gabaritoPorQuestaoSimA.get(qDes[0].questao_id);
const respDes0 = await a.rpc("responder_desforra", {
  p_desforra_questao_id: qDes[0].id,
  p_resposta: corrDes0,
});
check(
  "Desforra: acerto corrige na hora e devolve gabarito só depois da resposta",
  !respDes0.error &&
    respDes0.data?.resposta === corrDes0 &&
    respDes0.data?.correta === true &&
    respDes0.data?.gabarito === corrDes0,
  respDes0.error?.message ?? resumir(respDes0.data),
);
await deveFalhar(
  "Desforra: não dá para responder a mesma questão duas vezes",
  () =>
    a.rpc("responder_desforra", {
      p_desforra_questao_id: qDes[0].id,
      p_resposta: corrDes0,
    }),
  /já foi respondida/i,
);
const cadRecuperadoResp = await a.rpc("caderno_listar");
const cadRecuperado = Array.isArray(cadRecuperadoResp.data) ? cadRecuperadoResp.data : [];
const itemRecuperado = cadRecuperado.find((i) => i.questao_id === qDes[0].questao_id);
check(
  "Desforra: acerto conta como recuperação no Caderno (tentativa correta do dia)",
  !cadRecuperadoResp.error &&
    itemRecuperado?.refeita_hoje === true &&
    itemRecuperado?.tentativa_hoje?.resposta === corrDes0 &&
    itemRecuperado?.tentativa_hoje?.correta === true &&
    itemRecuperado?.tentativa_hoje?.gabarito === corrDes0 &&
    itemRecuperado?.bloqueada_desforra === true,
  cadRecuperadoResp.error?.message ?? resumir(itemRecuperado?.tentativa_hoje),
);
const resumoAposAcertoDes = await a.rpc("resumo_usuario");
check(
  "Desforra: acerto ainda não credita pontos antes de finalizar e não infla a meta",
  !resumoAposAcertoDes.error &&
    resumoAposAcertoDes.data?.meta_hoje?.respondidas === metaAntesDesforra.data?.meta_hoje?.respondidas &&
    resumoAposAcertoDes.data?.meta_hoje?.batida === true &&
    resumoAposAcertoDes.data?.pontos_totais === metaAntesDesforra.data?.pontos_totais &&
    resumoAposAcertoDes.data?.caderno?.refeitas_hoje === refeitasAntesDesforra + 1,
  resumoAposAcertoDes.error?.message ?? resumir({ meta: resumoAposAcertoDes.data?.meta_hoje, pts: resumoAposAcertoDes.data?.pontos_totais }),
);

let acertosDesforraEsperados = 1;
let questaoErradaDesforra = null;
for (let i = 1; i < qDes.length; i += 1) {
  const q = qDes[i];
  const corr = gabaritoPorQuestaoSimA.get(q.questao_id);
  // A 2ª questão (quando existe) é respondida de propósito com alternativa errada.
  const letra =
    i === 1
      ? (q.alternativas.find((alt) => alt.letra !== corr)?.letra ?? corr)
      : corr;
  const r = await a.rpc("responder_desforra", {
    p_desforra_questao_id: q.id,
    p_resposta: letra,
  });
  const esperadoCorreta = letra === corr;
  check(
    `Desforra: questão ${i + 1} corrige na hora, revela gabarito e coerência confere`,
    !r.error &&
      r.data?.resposta === letra &&
      r.data?.correta === esperadoCorreta &&
      r.data?.gabarito === corr,
    r.error?.message ?? resumir(r.data),
  );
  if (r.data?.correta === true) acertosDesforraEsperados += 1;
  else questaoErradaDesforra = q;
}
const pontosDesforraEsperados = acertosDesforraEsperados * 6;
check(
  "Desforra: pontos esperados = acertos × 6 (máximo 30) e erro não desconta",
  pontosDesforraEsperados === acertosDesforraEsperados * 6 &&
    pontosDesforraEsperados <= 30 &&
    (qDes.length < 2 || questaoErradaDesforra !== null),
  resumir({ acertosDesforraEsperados, qtd: qDes.length, pontosDesforraEsperados }),
);

if (questaoErradaDesforra) {
  const cadErroResp = await a.rpc("caderno_listar");
  const cadErro = Array.isArray(cadErroResp.data) ? cadErroResp.data : [];
  const itemErro = cadErro.find((i) => i.questao_id === questaoErradaDesforra.questao_id);
  check(
    "Desforra: erro não cria tentativa de recuperação no Caderno e mantém bloqueio enquanto ativa",
    !cadErroResp.error && itemErro?.refeita_hoje === false && itemErro?.bloqueada_desforra === true,
    cadErroResp.error?.message ?? resumir({ refeita: itemErro?.refeita_hoje, bloqueada: itemErro?.bloqueada_desforra }),
  );
}

const finDes = await a.rpc("finalizar_desforra", { p_desforra_id: desforraA.desforra.id });
check(
  "Desforra: finalizar devolve acertos × 6 pontos, total e gabarito das respondidas",
  !finDes.error &&
    finDes.data?.desforra?.status === "finalizado" &&
    finDes.data?.pontuacao?.total === qDes.length &&
    finDes.data?.pontuacao?.acertos === acertosDesforraEsperados &&
    finDes.data?.pontuacao?.pontos === pontosDesforraEsperados &&
    Array.isArray(finDes.data?.questoes) &&
    finDes.data.questoes.length === qDes.length &&
    finDes.data.questoes.every(
      (q) => typeof q.resposta === "string" && typeof q.gabarito === "string" && typeof q.correta === "boolean",
    ),
  finDes.error?.message ?? resumir(finDes.data?.pontuacao),
);
const finDes2 = await a.rpc("finalizar_desforra", { p_desforra_id: desforraA.desforra.id });
check(
  "Desforra: finalizar de novo é idempotente (mesmos pontos e acertos)",
  !finDes2.error &&
    finDes2.data?.pontuacao?.pontos === finDes.data?.pontuacao?.pontos &&
    finDes2.data?.pontuacao?.acertos === finDes.data?.pontuacao?.acertos,
  finDes2.error?.message,
);
const desFinal = await a.rpc("iniciar_desforra");
check(
  "Desforra: iniciar de novo no mesmo dia devolve a mesma tentativa finalizada",
  !desFinal.error &&
    desFinal.data?.desforra?.id === desforraA.desforra.id &&
    desFinal.data?.desforra?.status === "finalizado",
  desFinal.error?.message ?? resumir(desFinal.data?.desforra),
);
const desRowsFinal = await a.from("desforras").select("id, status").eq("user_id", idA);
check(
  "A continua com exatamente 1 Desforra no mesmo dia",
  !desRowsFinal.error && Array.isArray(desRowsFinal.data) && desRowsFinal.data.length === 1 && desRowsFinal.data[0].id === desforraA.desforra.id,
  desRowsFinal.error?.message ?? resumir(desRowsFinal.data),
);
await deveFalhar(
  "Desforra finalizada não aceita nova resposta",
  () =>
    a.rpc("responder_desforra", {
      p_desforra_questao_id: qDes[0].id,
      p_resposta: corrDes0,
    }),
  /já foi finalizada/i,
);

const eventosFinaisA = await a.from("pontos_eventos").select("tipo, pontos, referencia, dia").eq("user_id", idA);
const eventosDesforraA = Array.isArray(eventosFinaisA.data)
  ? eventosFinaisA.data.filter((e) => e.tipo === "desforra")
  : [];
check(
  "pontos_eventos de A: 1 Desforra (acertos × 6), 1 meta (20) e 1 sprint, sem duplicar",
  !eventosFinaisA.error &&
    eventosDesforraA.length === 1 &&
    eventosDesforraA[0].pontos === pontosDesforraEsperados &&
    eventosDesforraA[0].referencia === desforraA.desforra.id &&
    eventosDesforraA[0].dia === diaHoje &&
    eventosFinaisA.data.filter((e) => e.tipo === "meta").length === 1 &&
    eventosFinaisA.data.filter((e) => e.tipo === "sprint").length === 1,
  eventosFinaisA.error?.message ?? resumir(eventosFinaisA.data),
);

const resumoFinalDesforra = await a.rpc("resumo_usuario");
check(
  "Desforra: resumo final soma pontos, mantém meta/ofensiva e mostra a recuperação no Caderno",
  !resumoFinalDesforra.error &&
    resumoFinalDesforra.data?.pontos_totais === resumoMeta.data?.pontos_totais + pontosDesforraEsperados &&
    resumoFinalDesforra.data?.meta_hoje?.respondidas === resumoMeta.data?.meta_hoje?.respondidas &&
    resumoFinalDesforra.data?.meta_hoje?.batida === true &&
    resumoFinalDesforra.data?.ofensiva?.atual === resumoMeta.data?.ofensiva?.atual &&
    resumoFinalDesforra.data?.ofensiva?.recorde === resumoMeta.data?.ofensiva?.recorde &&
    resumoFinalDesforra.data?.caderno?.refeitas_hoje === refeitasAntesDesforra + acertosDesforraEsperados &&
    resumoFinalDesforra.data?.desforra_hoje?.id === desforraA.desforra.id &&
    resumoFinalDesforra.data?.desforra_hoje?.status === "finalizado" &&
    resumoFinalDesforra.data?.desforra_hoje?.acertos === acertosDesforraEsperados &&
    resumoFinalDesforra.data?.desforra_hoje?.pontos === pontosDesforraEsperados,
  resumoFinalDesforra.error?.message ??
    resumir({
      pontos: resumoFinalDesforra.data?.pontos_totais,
      meta: resumoFinalDesforra.data?.meta_hoje,
      desforra: resumoFinalDesforra.data?.desforra_hoje,
    }),
);

const cadFinalResp = await a.rpc("caderno_listar");
const cadFinal = Array.isArray(cadFinalResp.data) ? cadFinalResp.data : [];
const itensDesforraFinal = cadFinal.filter((i) => idsDes.includes(i.questao_id));
const itensDesforraCertos = itensDesforraFinal.filter((i) => i.tentativa_hoje?.correta === true);
const itemDesforraErradoFinal = questaoErradaDesforra
  ? cadFinal.find((i) => i.questao_id === questaoErradaDesforra.questao_id)
  : null;
check(
  "Caderno após a Desforra: bloqueio sai, acertos ficam recuperados e o erro segue pendente",
  !cadFinalResp.error &&
    itensDesforraFinal.length === qDes.length &&
    itensDesforraFinal.every((i) => i.bloqueada_desforra === false) &&
    itensDesforraCertos.length === acertosDesforraEsperados &&
    itensDesforraCertos.every((i) => i.refeita_hoje === true && i.tentativa_hoje?.correta === true) &&
    (!questaoErradaDesforra || itemDesforraErradoFinal?.refeita_hoje === false),
  cadFinalResp.error?.message ??
    resumir({
      certos: itensDesforraCertos.length,
      bloqueadas: itensDesforraFinal.filter((i) => i.bloqueada_desforra).length,
      erroPendente: itemDesforraErradoFinal?.refeita_hoje,
    }),
);

if (questaoErradaDesforra) {
  const corrErradaDesforra = gabaritoPorQuestaoSimA.get(questaoErradaDesforra.questao_id);
  const respCadDepois = await a.rpc("caderno_responder", {
    p_questao_id: questaoErradaDesforra.questao_id,
    p_resposta: corrErradaDesforra,
  });
  check(
    "Caderno liberado após a Desforra aceita a errada com 0 ponto (caderno comum continua 0)",
    !respCadDepois.error && respCadDepois.data?.correta === true && respCadDepois.data?.pontos === 0,
    respCadDepois.error?.message ?? resumir(respCadDepois.data),
  );
}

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
  "concurso_tempos_prova",
  "desforras",
  "desforra_questoes",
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

// Tabelas e RPCs novas da 005 também bloqueadas para o anônimo
await deveFalhar("anônimo NÃO executa iniciar_desforra", () => anon.rpc("iniciar_desforra"), PERM);
await deveFalhar(
  "anônimo NÃO executa responder_desforra",
  () => anon.rpc("responder_desforra", { p_desforra_questao_id: qDes[0].id, p_resposta: "A" }),
  PERM,
);
await deveFalhar(
  "anônimo NÃO executa finalizar_desforra",
  () => anon.rpc("finalizar_desforra", { p_desforra_id: desforraA.desforra.id }),
  PERM,
);
await deveFalhar(
  "anônimo NÃO executa resultado_desforra",
  () => anon.rpc("resultado_desforra", { p_desforra_id: desforraA.desforra.id }),
  PERM,
);
await deveFalhar(
  "anônimo NÃO executa admin_definir_tempo_prova",
  () =>
    anon.rpc("admin_definir_tempo_prova", {
      p_concurso_id: CONCURSO,
      p_duracao_total_min: 270,
      p_questoes_objetivas: 80,
      p_reserva_redacao_min: 70,
      p_fonte_edital: "teste anônimo",
    }),
  PERM,
);

// ---------------------------------------------------------------------------
// 9. Fase 3 (migração 006): planos, materiais e rota de download
// ---------------------------------------------------------------------------
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
check(
  "006: SUPABASE_SERVICE_ROLE_KEY disponível para criar/limpar fixtures",
  Boolean(serviceRoleKey),
  serviceRoleKey ? "" : "defina SUPABASE_SERVICE_ROLE_KEY no .env.local (somente servidor)",
);
if (!serviceRoleKey) {
  console.log("");
  console.log("Não foi possível testar a 006 sem SUPABASE_SERVICE_ROLE_KEY.");
  console.log(`RESULTADO: ${total - falhas}/${total} verificações passaram, ${falhas} falha(s).`);
  process.exit(1);
}
const service = createClient(url, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

const planos006Resp = await service.from("planos").select("id, codigo").order("ordem");
const planos006 = Array.isArray(planos006Resp.data) ? planos006Resp.data : [];
const planoRecruta = planos006.find((p) => p.codigo === "recruta");
const planoSoldado = planos006.find((p) => p.codigo === "soldado");
const planoComando = planos006.find((p) => p.codigo === "comando");
const etapaPlanos006 = "service_role: select id, codigo em public.planos order by ordem";
if (planos006Resp.error) {
  imprimirErroSeguro(etapaPlanos006, planos006Resp.error);
} else if (!planoRecruta?.id || !planoSoldado?.id || !planoComando?.id) {
  imprimirErroSeguro(etapaPlanos006, {
    code: null,
    message: "Retorno sem os três planos esperados (sem erro PostgREST).",
    details: `linhas=${planos006.length}; codigos=${planos006.map((p) => p.codigo).join(",") || "(vazio)"}; status=${planos006Resp.status ?? "n/a"}`,
  });
}
check(
  "006: service_role lê os planos Recruta/Soldado/Comando",
  !planos006Resp.error && !!planoRecruta?.id && !!planoSoldado?.id && !!planoComando?.id,
  planos006Resp.error?.message ?? resumir(planos006),
);
if (!planoRecruta?.id || !planoSoldado?.id || !planoComando?.id) {
  console.log("");
  console.log("Não foi possível testar a 006: a migração 006_planos_materiais.sql foi aplicada no Supabase?");
  console.log(`RESULTADO: ${total - falhas}/${total} verificações passaram, ${falhas} falha(s).`);
  process.exit(1);
}

const validadeHoje006 = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Bahia",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());
function somarDiasIso(dataIso, dias) {
  const d = new Date(`${dataIso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}
const validadeOntem006 = somarDiasIso(validadeHoje006, -1);

async function definirAcessoA006(planoId, validoAte) {
  return service.from("acessos_alunos").upsert(
    {
      user_id: idA,
      plano_id: planoId,
      valido_ate: validoAte,
      origem: "manual",
      referencia_externa: null,
      atualizado_em: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
}

const storagePath006 = `teste-seguranca-${sufixo}.pdf`;
const nomeBloqueado006 = `bloqueado-${sufixo}.pdf`;
const nomeDespub006 = `despublicado-${sufixo}.pdf`;
const materialIds006 = [];

async function inserirMaterial006({ titulo, status, planoId, arquivoPath, arquivoNome, tamanho }) {
  const agora = new Date().toISOString();
  const payload = {
    concurso_id: CONCURSO,
    categoria: "provas",
    modulo: null,
    titulo,
    descricao: "Fixture temporário do security-test 006",
    ordem: 0,
    status,
    arquivo_path: arquivoPath,
    arquivo_nome_original: arquivoNome,
    arquivo_mime: "application/pdf",
    arquivo_tamanho_bytes: tamanho,
    arquivo_validado_em: agora,
    publicado_em: status === "publicado" ? agora : null,
  };
  const { data, error } = await service.from("materiais").insert(payload).select("id").single();
  if (error || !data?.id) {
    return { id: null, error: error?.message ?? "sem id", erroBruto: error };
  }
  const vinculo = await service
    .from("material_planos")
    .insert({ material_id: data.id, plano_id: planoId });
  if (vinculo.error) {
    await service.from("materiais").delete().eq("id", data.id);
    return { id: null, error: vinculo.error.message, erroBruto: vinculo.error };
  }
  materialIds006.push(data.id);
  return { id: data.id, error: null, erroBruto: null };
}

// Fixtures: material publicado bloqueado para A (Recruta) e material despublicado.
const matBloqueado006Resp = await inserirMaterial006({
  titulo: `security-test-006-${sufixo}-bloqueado`,
  status: "publicado",
  planoId: planoSoldado.id,
  arquivoPath: storagePath006,
  arquivoNome: nomeBloqueado006,
  tamanho: 123456,
});
const matDespublicado006Resp = await inserirMaterial006({
  titulo: `security-test-006-${sufixo}-despublicado`,
  status: "despublicado",
  planoId: planoSoldado.id,
  arquivoPath: `teste-seguranca-${sufixo}-despublicado.pdf`,
  arquivoNome: nomeDespub006,
  tamanho: 654321,
});
const matBloqueado006 = matBloqueado006Resp.id;
const matDespublicado006 = matDespublicado006Resp.id;
if (matBloqueado006Resp.erroBruto) {
  imprimirErroSeguro("service_role: insert em public.materiais (material bloqueado)", matBloqueado006Resp.erroBruto);
}
if (matDespublicado006Resp.erroBruto) {
  imprimirErroSeguro("service_role: insert em public.materiais (material despublicado)", matDespublicado006Resp.erroBruto);
}
check(
  "006: fixtures de material criados (publicado bloqueado + despublicado)",
  !!matBloqueado006 && !!matDespublicado006,
  resumir({ bloqueado: matBloqueado006Resp, despublicado: matDespublicado006Resp }),
);
if (!matBloqueado006 || !matDespublicado006) {
  await service.from("materiais").delete().in("id", materialIds006);
  console.log("");
  console.log("Não foi possível criar os fixtures da 006; nada ficou pendente no banco.");
  console.log(`RESULTADO: ${total - falhas}/${total} verificações passaram, ${falhas} falha(s).`);
  process.exit(1);
}

// Objeto real no bucket privado para provar que o aluno não lê direto.
const pdfFixture006 = new TextEncoder().encode("%PDF-1.4\n% security-test 006\n%%EOF\n");
const upload006 = await service.storage
  .from("materiais")
  .upload(storagePath006, new Blob([pdfFixture006], { type: "application/pdf" }), {
    contentType: "application/pdf",
    upsert: false,
  });
if (upload006.error) {
  imprimirErroSeguro("service_role: upload de objeto de teste em storage.materiais", upload006.error);
}
check("006: service_role envia objeto de teste ao bucket materiais", !upload006.error, upload006.error?.message);

// 9.1 Aluno não altera o próprio plano nem grava direto nas tabelas novas.
const escritas006 = [
  {
    tabela: "planos",
    inserir: { codigo: "soldado", nome: "Hack", ordem: 9, ativo: true },
    alterar: { nome: "Hack" },
    filtro: ["id", planoRecruta.id],
  },
  {
    tabela: "acessos_alunos",
    inserir: { user_id: idB, plano_id: planoComando.id, valido_ate: validadeHoje006, origem: "manual" },
    alterar: { plano_id: planoComando.id, valido_ate: validadeHoje006 },
    filtro: ["user_id", idA],
  },
  {
    tabela: "materiais",
    inserir: {
      concurso_id: CONCURSO,
      categoria: "provas",
      titulo: "Hack",
      arquivo_path: `hack-${sufixo}.pdf`,
      arquivo_nome_original: "hack.pdf",
      arquivo_tamanho_bytes: 10,
    },
    alterar: { titulo: "Hack" },
    filtro: ["id", matBloqueado006],
  },
  {
    tabela: "material_planos",
    inserir: { material_id: matBloqueado006, plano_id: planoRecruta.id },
    alterar: { plano_id: planoComando.id },
    filtro: ["material_id", matBloqueado006],
  },
];
for (const t of escritas006) {
  await deveFalhar(
    `006: aluno NÃO insere ${t.tabela} direto`,
    () => a.from(t.tabela).insert(t.inserir),
    PERM,
  );
  await deveFalhar(
    `006: aluno NÃO altera ${t.tabela} direto`,
    () => a.from(t.tabela).update(t.alterar).eq(t.filtro[0], t.filtro[1]).select(t.filtro[0]),
    PERM,
  );
  await deveFalhar(
    `006: aluno NÃO apaga ${t.tabela} direto`,
    () => a.from(t.tabela).delete().eq(t.filtro[0], t.filtro[1]).select(t.filtro[0]),
    PERM,
  );
}
const acessoDepoisTentativasA = await a
  .from("acessos_alunos")
  .select("plano_id, valido_ate")
  .eq("user_id", idA)
  .maybeSingle();
check(
  "006: tentativa do aluno não alterou o próprio plano",
  !acessoDepoisTentativasA.error &&
    acessoDepoisTentativasA.data?.plano_id === planoRecruta.id &&
    acessoDepoisTentativasA.data?.valido_ate === null,
  acessoDepoisTentativasA.error?.message ?? resumir(acessoDepoisTentativasA.data),
);

// 9.2 Aluno não chama RPCs administrativas nem as funções service_role.
const rpcsAdmin006 = [
  ["admin_listar_planos", {}],
  [
    "admin_editar_plano",
    { p_plano_id: planoRecruta.id, p_nome: "Hack", p_descricao: "x", p_ordem: 9, p_ativo: true },
  ],
  ["admin_listar_alunos", { p_busca: null }],
  [
    "admin_definir_plano_aluno",
    { p_user_id: idA, p_plano_id: planoComando.id, p_valido_ate: validadeHoje006 },
  ],
  ["admin_listar_materiais", { p_status: null, p_concurso_id: null, p_categoria: null }],
  [
    "admin_editar_material",
    {
      p_material_id: matBloqueado006,
      p_dados: {
        concurso_id: CONCURSO,
        categoria: "provas",
        modulo: null,
        titulo: "Hack",
        descricao: null,
        ordem: 0,
        planos: [planoRecruta.id],
      },
    },
  ],
  ["admin_definir_status_material", { p_material_id: matBloqueado006, p_status: "publicado" }],
  ["admin_excluir_material", { p_material_id: matBloqueado006 }],
];
for (const [nomeRpc, params] of rpcsAdmin006) {
  await deveFalhar(
    `006: aluno NÃO executa ${nomeRpc}`,
    () => a.rpc(nomeRpc, params),
    /acesso restrito/i,
  );
}
await deveFalhar(
  "006: aluno NÃO executa registrar_material_arquivo",
  () =>
    a.rpc("registrar_material_arquivo", {
      p_admin_id: idA,
      p_material_id: null,
      p_dados: {},
      p_arquivo_path: `hack-${sufixo}.pdf`,
      p_arquivo_nome: "hack.pdf",
      p_tamanho: 10,
    }),
  PERM_OU_NAO_EXPOSTA,
);
await deveFalhar(
  "006: aluno NÃO executa material_obter_download",
  () => a.rpc("material_obter_download", { p_user_id: idA, p_material_id: matBloqueado006 }),
  PERM_OU_NAO_EXPOSTA,
);

// 9.3 Aluno não lê nem assina arquivos direto do bucket privado materiais.
const downloadDiretoA = await a.storage.from("materiais").download(storagePath006);
check(
  "006: aluno NÃO baixa arquivo direto do bucket materiais",
  Boolean(downloadDiretoA.error) && !downloadDiretoA.data,
  downloadDiretoA.error?.message ?? "download direto foi permitido",
);
const assinaturaDiretaA = await a.storage.from("materiais").createSignedUrl(storagePath006, 60);
check(
  "006: aluno NÃO gera link assinado direto do bucket materiais",
  Boolean(assinaturaDiretaA.error) && !assinaturaDiretaA.data?.signedUrl,
  assinaturaDiretaA.error?.message ?? "createSignedUrl direto foi permitido",
);
const listaDiretaA = await a.storage.from("materiais").list("");
const viuObjetoA =
  Array.isArray(listaDiretaA.data) && listaDiretaA.data.some((obj) => obj.name === storagePath006);
check(
  "006: aluno NÃO lista objeto direto no bucket materiais",
  Boolean(listaDiretaA.error) || !viuObjetoA,
  listaDiretaA.error?.message ?? resumir(listaDiretaA.data),
);
const downloadDiretoAnon = await anon.storage.from("materiais").download(storagePath006);
check(
  "006: anônimo NÃO baixa arquivo direto do bucket materiais",
  Boolean(downloadDiretoAnon.error) && !downloadDiretoAnon.data,
  downloadDiretoAnon.error?.message ?? "download anônimo foi permitido",
);

// 9.4 Material bloqueado não expõe nome, tamanho nem caminho; despublicado não aparece.
const listaAluno006Resp = await a.rpc("materiais_listar");
const listaAluno006 = Array.isArray(listaAluno006Resp.data) ? listaAluno006Resp.data : [];
const itemBloqueado006 = listaAluno006.find((m) => m.id === matBloqueado006);
const itemDespublicado006 = listaAluno006.find((m) => m.id === matDespublicado006);
const jsonBloqueado006 = JSON.stringify(itemBloqueado006 ?? {});
check(
  "006: material bloqueado não expõe nome, tamanho nem caminho do arquivo",
  !listaAluno006Resp.error &&
    itemBloqueado006?.liberado === false &&
    itemBloqueado006?.arquivo_nome_original === null &&
    itemBloqueado006?.arquivo_tamanho_bytes === null &&
    !Object.prototype.hasOwnProperty.call(itemBloqueado006 ?? {}, "arquivo_path") &&
    !jsonBloqueado006.includes(nomeBloqueado006) &&
    !jsonBloqueado006.includes(storagePath006) &&
    !jsonBloqueado006.includes("arquivo_path"),
  listaAluno006Resp.error?.message ?? resumir(itemBloqueado006),
);
check(
  "006: material despublicado não aparece na lista do aluno",
  !listaAluno006Resp.error && itemDespublicado006 === undefined,
  resumir({ presente: Boolean(itemDespublicado006) }),
);

// 9.5 Rota de download: sem login, plano errado, plano vencido, material despublicado.
const appUrl006 = (process.env.SECURITY_TEST_APP_URL || "http://localhost:3000").replace(/\/+$/, "");
async function cookieDaSessao006(session) {
  const jar = new Map();
  const cliente = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return [...jar.entries()].map(([name, value]) => ({ name, value }));
      },
      setAll(cookies) {
        for (const c of cookies) {
          if (c.value) jar.set(c.name, c.value);
          else jar.delete(c.name);
        }
      },
    },
  });
  const { error } = await cliente.auth.setSession({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
  });
  if (error) throw new Error(`Não foi possível montar cookies de sessão: ${error.message}`);
  return [...jar.entries()].map(([name, value]) => `${name}=${value}`).join("; ");
}
async function statusRotaDownload006(materialId, cookie) {
  try {
    const resposta = await fetch(`${appUrl006}/api/materiais/${materialId}/arquivo`, {
      method: "GET",
      redirect: "manual",
      headers: cookie ? { Cookie: cookie } : undefined,
    });
    return { status: resposta.status, erro: null };
  } catch (e) {
    return { status: 0, erro: msgErro(e) };
  }
}

let cookieA006 = "";
try {
  cookieA006 = await cookieDaSessao006(cadA.session);
  check(
    "006: cookies de sessão de A montados para chamar a rota de download",
    cookieA006.length > 0 && cookieA006.includes("sb-"),
    cookieA006 ? "" : "cookie vazio",
  );
} catch (e) {
  check("006: cookies de sessão de A montados para chamar a rota de download", false, msgErro(e));
}

const rotaSemLogin006 = await statusRotaDownload006(matBloqueado006, null);
check(
  "006: rota de download nega sem login (401)",
  rotaSemLogin006.status === 401,
  rotaSemLogin006.erro ?? `status=${rotaSemLogin006.status} em ${appUrl006}`,
);

// A continua no Recruta; material é do plano Soldado -> plano errado.
const rotaPlanoErrado006 = await statusRotaDownload006(matBloqueado006, cookieA006);
check(
  "006: rota de download nega com plano errado (403)",
  rotaPlanoErrado006.status === 403,
  rotaPlanoErrado006.erro ?? `status=${rotaPlanoErrado006.status} em ${appUrl006}`,
);

const acessoVencido006 = await definirAcessoA006(planoSoldado.id, validadeOntem006);
if (acessoVencido006.error) {
  imprimirErroSeguro("service_role: upsert em public.acessos_alunos (plano vencido)", acessoVencido006.error);
}
check(
  "006: fixture de plano Soldado vencido aplicado em A",
  !acessoVencido006.error,
  acessoVencido006.error?.message,
);
const rotaPlanoVencido006 = await statusRotaDownload006(matBloqueado006, cookieA006);
check(
  "006: rota de download nega com plano vencido (403)",
  rotaPlanoVencido006.status === 403,
  rotaPlanoVencido006.erro ?? `status=${rotaPlanoVencido006.status} em ${appUrl006}`,
);

const acessoAtivo006 = await definirAcessoA006(planoSoldado.id, validadeHoje006);
if (acessoAtivo006.error) {
  imprimirErroSeguro("service_role: upsert em public.acessos_alunos (plano ativo)", acessoAtivo006.error);
}
const planoAtivo006 = await a.rpc("meu_plano");
check(
  "006: fixture de plano Soldado ativo (vence no fim do dia) aplicado em A",
  !acessoAtivo006.error && planoAtivo006.data?.codigo === "soldado" && planoAtivo006.data?.expirado === false,
  acessoAtivo006.error?.message ?? resumir(planoAtivo006.data),
);
const rotaDespublicado006 = await statusRotaDownload006(matDespublicado006, cookieA006);
check(
  "006: rota de download nega material despublicado mesmo com plano certo (403)",
  rotaDespublicado006.status === 403,
  rotaDespublicado006.erro ?? `status=${rotaDespublicado006.status} em ${appUrl006}`,
);

// Limpeza dos fixtures da 006 (se o teste for interrompido antes, apague manualmente):
//   delete from public.materiais
//    where titulo like 'security-test-006-%';
//   delete from storage.objects
//    where bucket_id = 'materiais' and name like 'teste-seguranca-%';
//   -- e restaure o acesso do usuário A criado pelo teste para o plano Recruta.
const limpezaMateriais006 = await service.from("materiais").delete().in("id", materialIds006);
if (limpezaMateriais006.error) {
  imprimirErroSeguro("service_role: delete de fixtures em public.materiais", limpezaMateriais006.error);
}
const limpezaObjeto006 = upload006.error
  ? { error: null }
  : await service.storage.from("materiais").remove([storagePath006]);
if (limpezaObjeto006.error) {
  imprimirErroSeguro("service_role: remove de objeto de teste em storage.materiais", limpezaObjeto006.error);
}
const limpezaAcesso006 = await service.from("acessos_alunos").upsert(
  {
    user_id: idA,
    plano_id: planoRecruta.id,
    valido_ate: null,
    origem: "padrao",
    referencia_externa: null,
    atualizado_em: new Date().toISOString(),
  },
  { onConflict: "user_id" },
);
if (limpezaAcesso006.error) {
  imprimirErroSeguro("service_role: upsert de restauração em public.acessos_alunos", limpezaAcesso006.error);
}
check(
  "006: fixtures removidos do banco/bucket e acesso de A restaurado ao Recruta",
  !limpezaMateriais006.error && !limpezaObjeto006.error && !limpezaAcesso006.error,
  resumir({
    materiais: limpezaMateriais006.error?.message ?? "ok",
    objeto: limpezaObjeto006.error?.message ?? "ok",
    acesso: limpezaAcesso006.error?.message ?? "ok",
  }),
);

// ---------------------------------------------------------------------------
// 10. Migração 009: sugestões dos alunos ("Como podemos melhorar?")
// ---------------------------------------------------------------------------
const emailC009 = `estuda-teste-${sufixo}-admin@example.com`;
const cadC009 = await cadastrar(emailC009, "Admin Teste 009");
if (cadC009.erro) {
  check("009: criar admin descartável para testar sugestões", false, cadC009.erro);
  console.log(`RESULTADO: ${total - falhas}/${total} verificações passaram, ${falhas} falha(s).`);
  process.exit(1);
}
const admin009 = cadC009.cliente;
const idC009 = cadC009.user.id;
check("009: admin descartável criado e autenticado", !!idC009);
const promoC009 = await service.from("profiles").update({ papel: "admin" }).eq("id", idC009);
check("009: admin descartável promovido via service_role", !promoC009.error, promoC009.error?.message);

await deveFalhar("009: aluno NÃO lê sugestoes direto", () => a.from("sugestoes").select("id").limit(1), PERM);
await deveFalhar(
  "009: aluno NÃO insere sugestao direto",
  () =>
    a.from("sugestoes").insert({
      user_id: idA,
      dia: diaHoje,
      tipo: "sugestao",
      texto: "tentativa direta",
    }),
  PERM,
);
await deveFalhar(
  "009: aluno NÃO altera sugestao direto",
  () => a.from("sugestoes").update({ status: "feita" }).eq("id", randomUUID()).select("id"),
  PERM,
);
await deveFalhar(
  "009: aluno NÃO apaga sugestao direto",
  () => a.from("sugestoes").delete().eq("id", randomUUID()).select("id"),
  PERM,
);
await deveFalhar(
  "009: aluno NÃO executa admin_listar_sugestoes",
  () => a.rpc("admin_listar_sugestoes", { p_status: null }),
  /acesso restrito/i,
);
await deveFalhar(
  "009: aluno NÃO executa admin_definir_status_sugestao",
  () => a.rpc("admin_definir_status_sugestao", { p_sugestao_id: randomUUID(), p_status: "feita" }),
  /acesso restrito/i,
);
await deveFalhar(
  "009: aluno B NÃO lê sugestões direto",
  () => b.from("sugestoes").select("id").limit(1),
  PERM,
);
await deveFalhar(
  "009: aluno B NÃO executa admin_listar_sugestoes",
  () => b.rpc("admin_listar_sugestoes", { p_status: null }),
  /acesso restrito/i,
);

await deveFalhar(
  "009: tipo inválido é rejeitado",
  () => a.rpc("enviar_sugestao", { p_tipo: "invalido", p_texto: "texto" }),
  /tipo de sugestão inválido/i,
);
await deveFalhar(
  "009: texto vazio é rejeitado",
  () => a.rpc("enviar_sugestao", { p_tipo: "sugestao", p_texto: "   " }),
  /entre 1 e 1000/i,
);
await deveFalhar(
  "009: texto acima de 1000 caracteres é rejeitado",
  () => a.rpc("enviar_sugestao", { p_tipo: "outro", p_texto: "a".repeat(1001) }),
  /entre 1 e 1000/i,
);
const textoA009 = `  <b>Teste 009 ${sufixo}</b> & <script>alert(1)</script>  `;
const sugA009 = [];
const primSugA009 = await a.rpc("enviar_sugestao", {
  p_tipo: "erro_questao",
  p_texto: textoA009,
});
if (!primSugA009.error && primSugA009.data?.id) sugA009.push(primSugA009.data.id);
check(
  "009: aluno envia sugestão e recebe confirmação com status nova",
  !primSugA009.error &&
    primSugA009.data?.status === "nova" &&
    primSugA009.data?.tipo === "erro_questao" &&
    primSugA009.data?.texto === textoA009.trim() &&
    typeof primSugA009.data?.id === "string",
  primSugA009.error?.message ?? resumir(primSugA009.data),
);
for (let i = 0; i < 4; i += 1) {
  const r = await a.rpc("enviar_sugestao", {
    p_tipo: ["sugestao", "problema_app", "outro", "sugestao"][i],
    p_texto: i === 3 ? "b".repeat(1000) : `Sugestão teste 009 ${sufixo} ${i + 2}`,
  });
  if (r.error || !r.data?.id) {
    check(`009: envio válido ${i + 2}`, false, r.error?.message ?? resumir(r.data));
  } else {
    sugA009.push(r.data.id);
  }
}
check("009: aluno consegue 5 envios válidos no mesmo dia", sugA009.length === 5, sugA009.length);
await deveFalhar(
  "009: sexto envio no mesmo dia é rejeitado",
  () => a.rpc("enviar_sugestao", { p_tipo: "sugestao", p_texto: "sexto envio" }),
  /limite de 5 sugestões/i,
);
const lidasServico009 = await service
  .from("sugestoes")
  .select("id, texto, status, dia")
  .eq("user_id", idA);
const itemHtmlServico009 = (lidasServico009.data ?? []).find((s) => s.id === sugA009[0]);
check(
  "009: service_role lê as 5 sugestões com grant explícito e texto guardado como texto puro",
  !lidasServico009.error &&
    lidasServico009.data?.length === 5 &&
    lidasServico009.data.every((s) => s.status === "nova" && s.dia === diaHoje) &&
    itemHtmlServico009?.texto === textoA009.trim(),
  lidasServico009.error?.message ?? resumir({ n: lidasServico009.data?.length, texto: itemHtmlServico009?.texto }),
);

const listaAdmin009 = await admin009.rpc("admin_listar_sugestoes", { p_status: null });
const itensAdmin009 = Array.isArray(listaAdmin009.data) ? listaAdmin009.data : [];
const itensA009 = itensAdmin009.filter((s) => sugA009.includes(s.id));
const itemAdmin009 = itensAdmin009.find((s) => s.id === sugA009[0]);
check(
  "009: admin lista nome, data, tipo, texto e status das sugestões",
  !listaAdmin009.error &&
    itensA009.length === 5 &&
    typeof itemAdmin009?.nome === "string" &&
    itemAdmin009.nome.length > 0 &&
    typeof itemAdmin009?.data === "string" &&
    itemAdmin009?.tipo === "erro_questao" &&
    itemAdmin009?.texto === textoA009.trim() &&
    itemAdmin009?.status === "nova" &&
    typeof itemAdmin009?.criado_em === "string",
  listaAdmin009.error?.message ?? resumir(itemAdmin009),
);
const updPlanejada009 = await admin009.rpc("admin_definir_status_sugestao", {
  p_sugestao_id: sugA009[0],
  p_status: "planejada",
});
check("009: admin altera status para planejada", !updPlanejada009.error && updPlanejada009.data?.status === "planejada", updPlanejada009.error?.message ?? resumir(updPlanejada009.data));
const updFeita009 = await admin009.rpc("admin_definir_status_sugestao", {
  p_sugestao_id: sugA009[0],
  p_status: "feita",
});
check("009: admin altera status para feita", !updFeita009.error && updFeita009.data?.status === "feita", updFeita009.error?.message ?? resumir(updFeita009.data));
await deveFalhar(
  "009: admin rejeita status inválido",
  () => admin009.rpc("admin_definir_status_sugestao", { p_sugestao_id: sugA009[0], p_status: "arquivada" }),
  /status inválido/i,
);
await deveFalhar(
  "009: aluno B NÃO altera status de sugestão",
  () => b.rpc("admin_definir_status_sugestao", { p_sugestao_id: sugA009[0], p_status: "nova" }),
  /acesso restrito/i,
);

await deveFalhar("009: anônimo NÃO lê sugestoes", () => anon.from("sugestoes").select("id").limit(1), PERM);
await deveFalhar(
  "009: anônimo NÃO executa enviar_sugestao",
  () => anon.rpc("enviar_sugestao", { p_tipo: "sugestao", p_texto: "teste" }),
  PERM,
);
await deveFalhar(
  "009: anônimo NÃO executa admin_listar_sugestoes",
  () => anon.rpc("admin_listar_sugestoes", { p_status: null }),
  PERM,
);
await deveFalhar(
  "009: anônimo NÃO executa admin_definir_status_sugestao",
  () => anon.rpc("admin_definir_status_sugestao", { p_sugestao_id: sugA009[0], p_status: "feita" }),
  PERM,
);

// Limpeza dos fixtures da 009 (se interromper antes: delete from public.sugestoes where texto like '%Teste 009%' etc.)
const limpezaSug009 = await service.from("sugestoes").delete().eq("user_id", idA);
const limpezaAdmin009 = await service.auth.admin.deleteUser(idC009);
check(
  "009: sugestões de teste e admin descartável removidos",
  !limpezaSug009.error && !limpezaAdmin009.error,
  resumir({
    sugestoes: limpezaSug009.error?.message ?? "ok",
    admin: limpezaAdmin009.error?.message ?? "ok",
  }),
);

// ---------------------------------------------------------------------------
// 11. Migração 010: Treino livre
// ---------------------------------------------------------------------------
const escritas010 = [
  {
    tabela: "treino_livre_rodadas",
    inserir: {
      user_id: idA,
      concurso_id: CONCURSO,
      tamanho_solicitado: 10,
      total: 1,
    },
    alterar: { status: "encerrada" },
    filtro: ["user_id", idA],
  },
  {
    tabela: "treino_livre_questoes",
    inserir: { rodada_id: randomUUID(), questao_id: randomUUID(), ordem: 1 },
    alterar: { resposta: "A", correta: true, respondida_em: new Date().toISOString() },
    filtro: ["ordem", 1],
  },
];
for (const t of escritas010) {
  await deveFalhar(
    `010: aluno NÃO insere ${t.tabela} direto`,
    () => a.from(t.tabela).insert(t.inserir),
    PERM,
  );
  await deveFalhar(
    `010: aluno NÃO altera ${t.tabela} direto`,
    () => a.from(t.tabela).update(t.alterar).eq(t.filtro[0], t.filtro[1]).select(t.filtro[0]),
    PERM,
  );
  await deveFalhar(
    `010: aluno NÃO apaga ${t.tabela} direto`,
    () => a.from(t.tabela).delete().eq(t.filtro[0], t.filtro[1]).select(t.filtro[0]),
    PERM,
  );
  await devePassar(`010: aluno lê ${t.tabela} via RLS (sem escrita)`, () =>
    a.from(t.tabela).select("*").limit(1),
  );
  await deveFalhar(`010: anônimo NÃO lê ${t.tabela}`, () => anon.from(t.tabela).select("*").limit(1), PERM);
}

await deveFalhar(
  "010: aluno NÃO executa treino_livre_payload",
  () => a.rpc("treino_livre_payload", { p_rodada_id: randomUUID() }),
  PERM,
);
await deveFalhar(
  "010: aluno NÃO executa ultimas_tentativas_usuario",
  () => a.rpc("ultimas_tentativas_usuario", { p_uid: idA }),
  PERM,
);
await deveFalhar(
  "010: aluno NÃO executa contar_respondidas_dia",
  () => a.rpc("contar_respondidas_dia", { p_uid: idA, p_dia: diaHoje }),
  PERM,
);

const rpcs010Anon = [
  ["treino_livre_disponiveis", { p_materia_id: null }],
  ["iniciar_treino_livre", { p_materia_id: null, p_tamanho: 10 }],
  ["treino_livre_aberto", null],
  ["responder_treino_livre", { p_treino_questao_id: randomUUID(), p_resposta: "A" }],
  ["finalizar_treino_livre", { p_rodada_id: randomUUID() }],
  ["resultado_treino_livre", { p_rodada_id: randomUUID() }],
  ["encerrar_treino_livre", null],
];
for (const [nome, params] of rpcs010Anon) {
  await deveFalhar(
    `010: anônimo NÃO executa ${nome}`,
    () => (params ? anon.rpc(nome, params) : anon.rpc(nome)),
    PERM,
  );
}

await deveFalhar(
  "010: tamanho inválido é rejeitado",
  () => a.rpc("iniciar_treino_livre", { p_materia_id: null, p_tamanho: 15 }),
  /tamanho do treino livre inválido/i,
);
await deveFalhar(
  "010: matéria inválida é rejeitada",
  () => a.rpc("treino_livre_disponiveis", { p_materia_id: randomUUID() }),
  /matéria inválida/i,
);

const dispResp010 = await a.rpc("treino_livre_disponiveis", { p_materia_id: null });
const disp010 = typeof dispResp010.data === "number" ? dispResp010.data : -1;
check(
  "010: aluno consulta disponibilidade de questões reais",
  !dispResp010.error && disp010 >= 0,
  dispResp010.error?.message ?? resumir(dispResp010.data),
);
const abertoInicial010 = await a.rpc("treino_livre_aberto");
check(
  "010: aluno sem rodada aberta recebe null",
  !abertoInicial010.error && abertoInicial010.data === null,
  abertoInicial010.error?.message ?? resumir(abertoInicial010.data),
);

let idRodada010 = null;
let inicio010 = null;

if (disp010 > 0) {
  const pontosAntes010 = await service
    .from("pontuacoes")
    .select("id", { count: "exact", head: true })
    .eq("user_id", idA);

  inicio010 = await a.rpc("iniciar_treino_livre", { p_materia_id: null, p_tamanho: 10 });
  const rodada010 = inicio010.data;
  const questoes010 = Array.isArray(rodada010?.questoes) ? rodada010.questoes : [];
  idRodada010 = rodada010?.rodada?.id ?? null;
  const totalEsperado010 = Math.min(10, disp010);
  check(
    "010: aluno inicia treino livre só com questões reais e sem gabarito",
    !inicio010.error &&
      !!idRodada010 &&
      rodada010?.rodada?.status === "em_andamento" &&
      rodada010?.rodada?.tamanho_solicitado === 10 &&
      rodada010?.rodada?.total === totalEsperado010 &&
      questoes010.length === totalEsperado010 &&
      questoes010.every(
        (q) =>
          q.is_teste === false &&
          q.resposta === null &&
          q.correta === null &&
          q.gabarito === null &&
          Array.isArray(q.alternativas) &&
          q.alternativas.length >= 2,
      ),
    inicio010.error?.message ??
      resumir({ rodada: rodada010?.rodada, n: questoes010.length, esperado: totalEsperado010 }),
  );

  if (idRodada010) {
    await deveFalhar(
      "010: segunda rodada em aberto é recusada",
      () => a.rpc("iniciar_treino_livre", { p_materia_id: null, p_tamanho: 10 }),
      /já tem um treino livre em andamento/i,
    );

    const leituraA010 = await a
      .from("treino_livre_rodadas")
      .select("id")
      .eq("id", idRodada010)
      .maybeSingle();
    const leituraB010 = await b
      .from("treino_livre_rodadas")
      .select("id")
      .eq("user_id", idA);
    check(
      "010: RLS deixa A ler a própria rodada e não mostra a de A para B",
      !leituraA010.error &&
        leituraA010.data?.id === idRodada010 &&
        !leituraB010.error &&
        Array.isArray(leituraB010.data) &&
        leituraB010.data.length === 0,
      leituraA010.error?.message ?? leituraB010.error?.message ?? resumir(leituraB010.data),
    );

    const primeira010 = questoes010[0];
    await deveFalhar(
      "010: aluno B NÃO responde questão do treino de A",
      () =>
        b.rpc("responder_treino_livre", {
          p_treino_questao_id: primeira010.id,
          p_resposta: primeira010.alternativas[0].letra,
        }),
      /não encontrada/i,
    );
    await deveFalhar(
      "010: alternativa inválida é rejeitada",
      () =>
        a.rpc("responder_treino_livre", {
          p_treino_questao_id: primeira010.id,
          p_resposta: "Z",
        }),
      /alternativa inválida/i,
    );
    const letra010 = primeira010.alternativas[0].letra;
    const resp010 = await a.rpc("responder_treino_livre", {
      p_treino_questao_id: primeira010.id,
      p_resposta: letra010,
    });
    check(
      "010: resposta é salva na hora e revela o gabarito depois de responder",
      !resp010.error &&
        resp010.data?.resposta === letra010 &&
        typeof resp010.data?.correta === "boolean" &&
        typeof resp010.data?.gabarito === "string",
      resp010.error?.message ?? resumir(resp010.data),
    );

    const aberto010 = await a.rpc("treino_livre_aberto");
    const qAbertas010 = Array.isArray(aberto010.data?.questoes) ? aberto010.data.questoes : [];
    const qRespondida010 = qAbertas010.find((q) => q.id === primeira010.id);
    check(
      "010: retomar devolve a mesma rodada com a resposta e mantém pendentes sem gabarito",
      !aberto010.error &&
        aberto010.data?.rodada?.id === idRodada010 &&
        qRespondida010?.resposta === letra010 &&
        typeof qRespondida010?.gabarito === "string" &&
        qAbertas010
          .filter((q) => q.id !== primeira010.id)
          .every((q) => q.resposta === null && q.correta === null && q.gabarito === null),
      aberto010.error?.message ?? resumir(aberto010.data?.rodada),
    );

    if (questoes010.length > 1) {
      await deveFalhar(
        "010: finalizar com questões pendentes é recusado",
        () => a.rpc("finalizar_treino_livre", { p_rodada_id: idRodada010 }),
        /sem resposta/i,
      );
    }

    const errosRespostas010 = [];
    for (let i = 1; i < questoes010.length; i += 1) {
      const r = await a.rpc("responder_treino_livre", {
        p_treino_questao_id: questoes010[i].id,
        p_resposta: questoes010[i].alternativas[0].letra,
      });
      if (r.error) errosRespostas010.push(r.error.message);
    }
    check(
      "010: aluno responde todas as questões da rodada",
      errosRespostas010.length === 0,
      resumir(errosRespostas010),
    );

    await deveFalhar(
      "010: aluno B NÃO finaliza treino de A",
      () => b.rpc("finalizar_treino_livre", { p_rodada_id: idRodada010 }),
      /não encontrado/i,
    );
    const fim010 = await a.rpc("finalizar_treino_livre", { p_rodada_id: idRodada010 });
    const resultado010 = fim010.data;
    check(
      "010: finalizar mostra acertos, erros e gabarito de todas as questões",
      !fim010.error &&
        resultado010?.rodada?.status === "finalizada" &&
        resultado010?.resultado?.total === questoes010.length &&
        resultado010?.resultado?.acertos + resultado010?.resultado?.erros === questoes010.length &&
        Array.isArray(resultado010?.questoes) &&
        resultado010.questoes.length === questoes010.length &&
        resultado010.questoes.every(
          (q) =>
            typeof q.resposta === "string" &&
            typeof q.gabarito === "string" &&
            typeof q.correta === "boolean",
        ),
      fim010.error?.message ?? resumir(resultado010?.resultado),
    );
    await deveFalhar(
      "010: aluno B NÃO lê resultado do treino de A",
      () => b.rpc("resultado_treino_livre", { p_rodada_id: idRodada010 }),
      /não encontrado/i,
    );

    const leituraServico010 = await service
      .from("treino_livre_rodadas")
      .select("id")
      .eq("id", idRodada010)
      .maybeSingle();
    check(
      "010: service_role lê rodada de treino com grant explícito",
      !leituraServico010.error && leituraServico010.data?.id === idRodada010,
      leituraServico010.error?.message ?? resumir(leituraServico010.data),
    );

    const inicioOutra010 = await a.rpc("iniciar_treino_livre", {
      p_materia_id: null,
      p_tamanho: 10,
    });
    check(
      "010: permite outra rodada no mesmo dia após finalizar",
      !inicioOutra010.error &&
        !!inicioOutra010.data?.rodada?.id &&
        inicioOutra010.data.rodada.id !== idRodada010 &&
        inicioOutra010.data.rodada.status === "em_andamento",
      inicioOutra010.error?.message ?? resumir(inicioOutra010.data?.rodada),
    );
    if (inicioOutra010.data?.rodada?.id) {
      const encerrar010 = await a.rpc("encerrar_treino_livre");
      check(
        "010: aluno encerra a rodada em andamento",
        !encerrar010.error &&
          encerrar010.data?.id === inicioOutra010.data.rodada.id &&
          encerrar010.data?.status === "encerrada",
        encerrar010.error?.message ?? resumir(encerrar010.data),
      );
    }

    const pontosDepois010 = await service
      .from("pontuacoes")
      .select("id", { count: "exact", head: true })
      .eq("user_id", idA);
    check(
      "010: treino livre não cria pontuação própria",
      !pontosAntes010.error &&
        !pontosDepois010.error &&
        pontosAntes010.count === pontosDepois010.count,
      resumir({ antes: pontosAntes010.count, depois: pontosDepois010.count }),
    );
  }
} else {
  check("010: não há questões reais publicadas para iniciar o fluxo", true, "disponiveis=0");
  await deveFalhar(
    "010: sem questões reais, iniciar treino livre é recusado",
    () => a.rpc("iniciar_treino_livre", { p_materia_id: null, p_tamanho: 10 }),
    /não há questões reais publicadas suficientes/i,
  );
}

const limpeza010A = await service.from("treino_livre_rodadas").delete().eq("user_id", idA);
const limpeza010B = await service.from("treino_livre_rodadas").delete().eq("user_id", idB);
check(
  "010: rodadas de treino dos testes removidas via service_role",
  !limpeza010A.error && !limpeza010B.error,
  resumir({
    a: limpeza010A.error?.message ?? "ok",
    b: limpeza010B.error?.message ?? "ok",
  }),
);

// ---------------------------------------------------------------------------
// 12. Migração 011: área Simulados (estudo com calma)
// ---------------------------------------------------------------------------
const escritas011 = [
  {
    tabela: "simulados_estudo",
    inserir: {
      user_id: idA,
      concurso_id: CONCURSO,
      tipo: "prova",
      banca: "FCC",
      ano: 2023,
      modo_gabarito: "a_cada",
      total: 1,
      total_original: 1,
    },
    alterar: { modo_gabarito: "no_final" },
    filtro: ["user_id", idA],
  },
  {
    tabela: "simulados_estudo_questoes",
    inserir: { simulado_id: randomUUID(), questao_id: randomUUID(), ordem: 1 },
    alterar: { resposta: "A", correta: true, respondida_em: new Date().toISOString() },
    filtro: ["ordem", 1],
  },
];
for (const t of escritas011) {
  const tabela = t.tabela;
  await deveFalhar(
    `011: aluno A NÃO lê ${tabela} direto`,
    () => a.from(tabela).select("id").limit(1),
    PERM,
  );
  await deveFalhar(
    `011: aluno A NÃO insere ${tabela} direto`,
    () => a.from(tabela).insert(t.inserir),
    PERM,
  );
  await deveFalhar(
    `011: aluno A NÃO altera ${tabela} direto`,
    () => a.from(tabela).update(t.alterar).eq(t.filtro[0], t.filtro[1]).select(t.filtro[0]),
    PERM,
  );
  await deveFalhar(
    `011: aluno A NÃO apaga ${tabela} direto`,
    () => a.from(tabela).delete().eq(t.filtro[0], t.filtro[1]).select(t.filtro[0]),
    PERM,
  );
  await deveFalhar(
    `011: aluno B NÃO lê ${tabela} direto`,
    () => b.from(tabela).select("id").limit(1),
    PERM,
  );
  await deveFalhar(
    `011: anônimo NÃO lê ${tabela}`,
    () => anon.from(tabela).select("id").limit(1),
    PERM,
  );
}

await deveFalhar(
  "011: aluno NÃO executa simulado_estudo_payload",
  () => a.rpc("simulado_estudo_payload", { p_simulado_id: randomUUID() }),
  PERM,
);
await deveFalhar(
  "011: aluno NÃO executa ultimas_tentativas_usuario",
  () => a.rpc("ultimas_tentativas_usuario", { p_uid: idA }),
  PERM,
);

const rpcs011Anon = [
  ["simulados_estudo_listar", null],
  ["iniciar_simulado_prova", { p_banca: "FCC", p_ano: 2023, p_modo_gabarito: "a_cada" }],
  ["iniciar_simulado_misto", { p_tamanho: 20, p_modo_gabarito: "a_cada" }],
  ["obter_simulado_estudo", { p_simulado_id: randomUUID() }],
  ["responder_simulado_estudo", { p_simulado_questao_id: randomUUID(), p_resposta: "A" }],
  ["finalizar_simulado_estudo", { p_simulado_id: randomUUID() }],
];
for (const [nome, params] of rpcs011Anon) {
  await deveFalhar(
    `011: anônimo NÃO executa ${nome}`,
    () => (params ? anon.rpc(nome, params) : anon.rpc(nome)),
    PERM,
  );
}

await deveFalhar(
  "011: modo de gabarito inválido é rejeitado",
  () => a.rpc("iniciar_simulado_prova", { p_banca: "FCC", p_ano: 2023, p_modo_gabarito: "x" }),
  /modo de gabarito inválido/i,
);
await deveFalhar(
  "011: prova inexistente é rejeitada",
  () => a.rpc("iniciar_simulado_prova", { p_banca: "Inexistente", p_ano: 1999, p_modo_gabarito: "a_cada" }),
  /não há questões publicadas desta prova/i,
);
await deveFalhar(
  "011: tamanho misto inválido é rejeitado",
  () => a.rpc("iniciar_simulado_misto", { p_tamanho: 15, p_modo_gabarito: "a_cada" }),
  /tamanho do simulado misto inválido/i,
);

const listaResp011 = await a.rpc("simulados_estudo_listar");
const lista011 = listaResp011.data;
check(
  "011: aluno lista provas por ano e total disponível",
  !listaResp011.error &&
    Array.isArray(lista011?.provas) &&
    typeof lista011?.total_disponiveis === "number" &&
    lista011.total_disponiveis >= 0 &&
    Array.isArray(lista011?.mistos_abertos),
  listaResp011.error?.message ?? resumir(lista011),
);

const totalDisponivel011 = typeof lista011?.total_disponiveis === "number"
  ? lista011.total_disponiveis
  : 0;
const provas011 = Array.isArray(lista011?.provas) ? lista011.provas : [];

if (provas011.length > 0 && totalDisponivel011 > 0) {
  const resumoAntes011 = await a.rpc("resumo_usuario");
  const eventosAntes011 = await service
    .from("pontos_eventos")
    .select("id", { count: "exact", head: true })
    .eq("user_id", idA);
  const pontuacoesAntes011 = await service
    .from("pontuacoes")
    .select("id", { count: "exact", head: true })
    .eq("user_id", idA);

  const prova011 = provas011[0];
  const inicioProva011 = await a.rpc("iniciar_simulado_prova", {
    p_banca: prova011.banca,
    p_ano: prova011.ano,
    p_modo_gabarito: "no_final",
  });
  const simProva011 = inicioProva011.data;
  const qProva011 = Array.isArray(simProva011?.questoes) ? simProva011.questoes : [];
  const idProva011 = simProva011?.simulado?.id ?? null;
  check(
    "011: prova inicia só com questões reais, mostrando total no app/original",
    !inicioProva011.error &&
      !!idProva011 &&
      simProva011?.simulado?.tipo === "prova" &&
      simProva011?.simulado?.banca === prova011.banca &&
      simProva011?.simulado?.ano === prova011.ano &&
      simProva011?.simulado?.modo_gabarito === "no_final" &&
      simProva011?.simulado?.total === prova011.total_app &&
      simProva011?.simulado?.total_original === prova011.total_original &&
      simProva011?.simulado?.incompleta === prova011.incompleta &&
      simProva011?.simulado?.status === "em_andamento" &&
      qProva011.length === prova011.total_app &&
      qProva011.every(
        (q) =>
          q.is_teste === false &&
          q.resposta === null &&
          q.correta === null &&
          q.gabarito === null &&
          Array.isArray(q.alternativas) &&
          q.alternativas.length >= 2,
      ),
    inicioProva011.error?.message ??
      resumir({ simulado: simProva011?.simulado, n: qProva011.length }),
  );

  if (idProva011 && qProva011.length > 0) {
    const inicioProva011b = await a.rpc("iniciar_simulado_prova", {
      p_banca: prova011.banca,
      p_ano: prova011.ano,
      p_modo_gabarito: "a_cada",
    });
    check(
      "011: retomar a mesma prova em aberto mantém id e modo",
      !inicioProva011b.error &&
        inicioProva011b.data?.simulado?.id === idProva011 &&
        inicioProva011b.data?.simulado?.modo_gabarito === "no_final",
      inicioProva011b.error?.message ?? resumir(inicioProva011b.data?.simulado),
    );

    const listaB011 = await b.rpc("simulados_estudo_listar");
    const provaB011 = (Array.isArray(listaB011.data?.provas) ? listaB011.data.provas : []).find(
      (p) => p.banca === prova011.banca && p.ano === prova011.ano,
    );
    check(
      "011: simulado aberto de A não aparece como aberto para B",
      !listaB011.error && provaB011 && provaB011.aberto === null,
      listaB011.error?.message ?? resumir(provaB011?.aberto),
    );

    await deveFalhar(
      "011: aluno B NÃO obtém simulado de A",
      () => b.rpc("obter_simulado_estudo", { p_simulado_id: idProva011 }),
      /não encontrado/i,
    );
    await deveFalhar(
      "011: aluno B NÃO responde questão do simulado de A",
      () =>
        b.rpc("responder_simulado_estudo", {
          p_simulado_questao_id: qProva011[0].id,
          p_resposta: qProva011[0].alternativas[0].letra,
        }),
      /não encontrada/i,
    );
    await deveFalhar(
      "011: aluno B NÃO finaliza simulado de A",
      () => b.rpc("finalizar_simulado_estudo", { p_simulado_id: idProva011 }),
      /não encontrado/i,
    );

    await deveFalhar(
      "011: alternativa inválida é rejeitada",
      () =>
        a.rpc("responder_simulado_estudo", {
          p_simulado_questao_id: qProva011[0].id,
          p_resposta: "Z",
        }),
      /alternativa inválida/i,
    );
    const letra011 = qProva011[0].alternativas[0].letra;
    const respNoFinal011 = await a.rpc("responder_simulado_estudo", {
      p_simulado_questao_id: qProva011[0].id,
      p_resposta: letra011,
    });
    check(
      "011: no modo só no final a resposta é salva sem revelar correta/gabarito",
      !respNoFinal011.error &&
        respNoFinal011.data?.resposta === letra011 &&
        respNoFinal011.data?.correta === null &&
        respNoFinal011.data?.gabarito === null,
      respNoFinal011.error?.message ?? resumir(respNoFinal011.data),
    );
    await deveFalhar(
      "011: questão já respondida é recusada",
      () =>
        a.rpc("responder_simulado_estudo", {
          p_simulado_questao_id: qProva011[0].id,
          p_resposta: letra011,
        }),
      /já foi respondida/i,
    );

    const abertoNoFinal011 = await a.rpc("obter_simulado_estudo", { p_simulado_id: idProva011 });
    const qAberta011 = (Array.isArray(abertoNoFinal011.data?.questoes) ? abertoNoFinal011.data.questoes : []).find(
      (q) => q.id === qProva011[0].id,
    );
    check(
      "011: payload no modo só no final mascara correta/gabarito mesmo após responder",
      !abertoNoFinal011.error &&
        abertoNoFinal011.data?.simulado?.id === idProva011 &&
        qAberta011?.resposta === letra011 &&
        qAberta011?.correta === null &&
        qAberta011?.gabarito === null,
      abertoNoFinal011.error?.message ?? resumir(qAberta011),
    );

    if (qProva011.length > 1) {
      await deveFalhar(
        "011: finalizar com questões pendentes é recusado",
        () => a.rpc("finalizar_simulado_estudo", { p_simulado_id: idProva011 }),
        /sem resposta/i,
      );
    }

    const errosRespostas011 = [];
    for (let i = 1; i < qProva011.length; i += 1) {
      const r = await a.rpc("responder_simulado_estudo", {
        p_simulado_questao_id: qProva011[i].id,
        p_resposta: qProva011[i].alternativas[0].letra,
      });
      if (r.error) errosRespostas011.push(r.error.message);
    }
    check("011: aluno responde todas as questões da prova", errosRespostas011.length === 0, resumir(errosRespostas011));

    const fimProva011 = await a.rpc("finalizar_simulado_estudo", { p_simulado_id: idProva011 });
    const resProva011 = fimProva011.data;
    check(
      "011: finalizar revela acertos, erros e gabarito de todas as questões",
      !fimProva011.error &&
        resProva011?.simulado?.status === "finalizado" &&
        resProva011?.resultado?.total === qProva011.length &&
        resProva011?.resultado?.acertos + resProva011?.resultado?.erros === qProva011.length &&
        Array.isArray(resProva011?.questoes) &&
        resProva011.questoes.length === qProva011.length &&
        resProva011.questoes.every(
          (q) =>
            typeof q.resposta === "string" &&
            typeof q.gabarito === "string" &&
            typeof q.correta === "boolean",
        ),
      fimProva011.error?.message ?? resumir(resProva011?.resultado),
    );
    const fimProva011b = await a.rpc("finalizar_simulado_estudo", { p_simulado_id: idProva011 });
    check(
      "011: finalizar de novo é idempotente",
      !fimProva011b.error &&
        JSON.stringify(fimProva011b.data?.resultado) === JSON.stringify(resProva011?.resultado),
      fimProva011b.error?.message ?? resumir(fimProva011b.data?.resultado),
    );
    const abertoFinal011 = await a.rpc("obter_simulado_estudo", { p_simulado_id: idProva011 });
    check(
      "011: depois de finalizado o payload revela o gabarito",
      !abertoFinal011.error &&
        abertoFinal011.data?.simulado?.status === "finalizado" &&
        (Array.isArray(abertoFinal011.data?.questoes) ? abertoFinal011.data.questoes : []).every(
          (q) => typeof q.gabarito === "string" && typeof q.correta === "boolean",
        ),
      abertoFinal011.error?.message,
    );

    const lidaServico011 = await service
      .from("simulados_estudo")
      .select("id")
      .eq("id", idProva011)
      .maybeSingle();
    check(
      "011: service_role lê simulado de estudo com grant explícito",
      !lidaServico011.error && lidaServico011.data?.id === idProva011,
      lidaServico011.error?.message ?? resumir(lidaServico011.data),
    );

    const novaProva011 = await a.rpc("iniciar_simulado_prova", {
      p_banca: prova011.banca,
      p_ano: prova011.ano,
      p_modo_gabarito: "a_cada",
    });
    const qNova011 = Array.isArray(novaProva011.data?.questoes) ? novaProva011.data.questoes : [];
    check(
      "011: após finalizar permite nova tentativa e no modo a_cada revela ao responder",
      !novaProva011.error &&
        !!novaProva011.data?.simulado?.id &&
        novaProva011.data.simulado.id !== idProva011 &&
        novaProva011.data.simulado.modo_gabarito === "a_cada" &&
        qNova011.length > 0,
      novaProva011.error?.message ?? resumir(novaProva011.data?.simulado),
    );
    if (qNova011.length > 0) {
      const respACada011 = await a.rpc("responder_simulado_estudo", {
        p_simulado_questao_id: qNova011[0].id,
        p_resposta: qNova011[0].alternativas[0].letra,
      });
      check(
        "011: no modo a_cada correta/gabarito são revelados após responder",
        !respACada011.error &&
          typeof respACada011.data?.correta === "boolean" &&
          typeof respACada011.data?.gabarito === "string",
        respACada011.error?.message ?? resumir(respACada011.data),
      );
    }

    const resumoDepois011 = await a.rpc("resumo_usuario");
    const eventosDepois011 = await service
      .from("pontos_eventos")
      .select("id", { count: "exact", head: true })
      .eq("user_id", idA);
    const pontuacoesDepois011 = await service
      .from("pontuacoes")
      .select("id", { count: "exact", head: true })
      .eq("user_id", idA);
    check(
      "011: respostas desta área não aumentam meta nem criam pontos/bônus",
      !resumoAntes011.error &&
        !resumoDepois011.error &&
        resumoDepois011.data?.meta_hoje?.respondidas ===
          resumoAntes011.data?.meta_hoje?.respondidas &&
        !eventosAntes011.error &&
        !eventosDepois011.error &&
        eventosAntes011.count === eventosDepois011.count &&
        !pontuacoesAntes011.error &&
        !pontuacoesDepois011.error &&
        pontuacoesAntes011.count === pontuacoesDepois011.count,
      resumir({
        metaAntes: resumoAntes011.data?.meta_hoje?.respondidas,
        metaDepois: resumoDepois011.data?.meta_hoje?.respondidas,
        eventos: [eventosAntes011.count, eventosDepois011.count],
        pontuacoes: [pontuacoesAntes011.count, pontuacoesDepois011.count],
      }),
    );
  }

  const inicioMisto011 = await a.rpc("iniciar_simulado_misto", {
    p_tamanho: 20,
    p_modo_gabarito: "no_final",
  });
  const qMisto011 = Array.isArray(inicioMisto011.data?.questoes)
    ? inicioMisto011.data.questoes
    : [];
  const totalEsperadoMisto011 = Math.min(20, totalDisponivel011);
  check(
    "011: simulado misto usa questões reais e limita ao disponível",
    !inicioMisto011.error &&
      inicioMisto011.data?.simulado?.tipo === "misto" &&
      inicioMisto011.data?.simulado?.modo_gabarito === "no_final" &&
      inicioMisto011.data?.simulado?.total === totalEsperadoMisto011 &&
      qMisto011.length === totalEsperadoMisto011 &&
      qMisto011.every(
        (q) =>
          q.is_teste === false &&
          q.resposta === null &&
          q.correta === null &&
          q.gabarito === null,
      ),
    inicioMisto011.error?.message ??
      resumir({ simulado: inicioMisto011.data?.simulado, n: qMisto011.length, esperado: totalEsperadoMisto011 }),
  );
  if (qMisto011.length > 0 && inicioMisto011.data?.simulado?.id) {
    const errosMisto011 = [];
    for (let i = 0; i < qMisto011.length; i += 1) {
      const r = await a.rpc("responder_simulado_estudo", {
        p_simulado_questao_id: qMisto011[i].id,
        p_resposta: qMisto011[i].alternativas[0].letra,
      });
      if (r.error) errosMisto011.push(r.error.message);
    }
    const fimMisto011 = await a.rpc("finalizar_simulado_estudo", {
      p_simulado_id: inicioMisto011.data.simulado.id,
    });
    check(
      "011: simulado misto salva respostas e finaliza com resultado",
      errosMisto011.length === 0 &&
        !fimMisto011.error &&
        fimMisto011.data?.resultado?.total === qMisto011.length &&
        fimMisto011.data?.questoes?.length === qMisto011.length,
      resumir({
        respostas: errosMisto011,
        erro: fimMisto011.error?.message,
        resultado: fimMisto011.data?.resultado,
      }),
    );
  }
} else {
  check("011: não há questões reais publicadas para o fluxo", true, "disponiveis=0");
  await deveFalhar(
    "011: sem questões reais, simulado misto é recusado",
    () => a.rpc("iniciar_simulado_misto", { p_tamanho: 20, p_modo_gabarito: "a_cada" }),
    /não há questões reais publicadas suficientes/i,
  );
}

const limpeza011 = await service
  .from("simulados_estudo")
  .delete()
  .in("user_id", [idA, idB]);
check(
  "011: simulados de estudo dos testes removidos via service_role",
  !limpeza011.error,
  limpeza011.error?.message ?? "ok",
);

// ---------------------------------------------------------------------------
// 12. Migração 014: explicações das questões
// ---------------------------------------------------------------------------
const tabelas014 = ["configuracoes", "questao_explicacoes", "questao_explicacoes_alternativas"];
for (const tabela of tabelas014) {
  await deveFalhar(
    `014: aluno A NÃO lê ${tabela} direto`,
    () => a.from(tabela).select("*").limit(1),
    PERM,
  );
  await deveFalhar(
    `014: aluno B NÃO lê ${tabela} direto`,
    () => b.from(tabela).select("*").limit(1),
    PERM,
  );
  await deveFalhar(
    `014: anônimo NÃO lê ${tabela} direto`,
    () => anon.from(tabela).select("*").limit(1),
    PERM,
  );
}

const escritaTabelas014 = [
  ["configuracoes", { chave: `security-014-${sufixo}`, valor: "x" }],
  ["questao_explicacoes", { questao_id: randomUUID(), explicacao: "x", status: "rascunho" }],
  ["questao_explicacoes_alternativas", { questao_id: randomUUID(), letra: "A", explicacao: "x" }],
];
for (const [tabela, payload] of escritaTabelas014) {
  const campoFiltro = tabela === "configuracoes" ? "chave" : "questao_id";
  const valorFiltro = tabela === "configuracoes" ? `security-014-${sufixo}` : randomUUID();
  const alteracao = tabela === "configuracoes" ? { valor: "y" } : { explicacao: "y" };
  await deveFalhar(
    `014: aluno NÃO insere ${tabela} direto`,
    () => a.from(tabela).insert(payload),
    PERM,
  );
  await deveFalhar(
    `014: aluno NÃO altera ${tabela} direto`,
    () => a.from(tabela).update(alteracao).eq(campoFiltro, valorFiltro).select(campoFiltro),
    PERM,
  );
  await deveFalhar(
    `014: aluno NÃO apaga ${tabela} direto`,
    () => a.from(tabela).delete().eq(campoFiltro, valorFiltro).select(campoFiltro),
    PERM,
  );
}

const rpcsInternas014 = [
  ["explicacao_liberada", { p_uid: idA, p_modo: "simulado_diario" }],
  ["explicacao_questao", { p_questao_id: randomUUID(), p_modo: "simulado_diario" }],
];
for (const [nome, params] of rpcsInternas014) {
  await deveFalhar(
    `014: aluno NÃO executa ${nome}`,
    () => a.rpc(nome, params),
    PERM,
  );
  await deveFalhar(
    `014: anônimo NÃO executa ${nome}`,
    () => anon.rpc(nome, params),
    PERM,
  );
}

const rpcsAdmin014 = [
  ["admin_obter_config_explicacoes", null],
  ["admin_definir_liberar_explicacoes", { p_liberar: false }],
  [
    "admin_salvar_explicacao",
    {
      p_questao_id: randomUUID(),
      p_explicacao: "x",
      p_status: "rascunho",
      p_alternativas: {},
    },
  ],
  ["admin_listar_questoes", { p_status: null }],
];
for (const [nome, params] of rpcsAdmin014) {
  await deveFalhar(
    `014: aluno NÃO executa ${nome}`,
    () => (params ? a.rpc(nome, params) : a.rpc(nome)),
    /acesso restrito/i,
  );
  await deveFalhar(
    `014: anônimo NÃO executa ${nome}`,
    () => (params ? anon.rpc(nome, params) : anon.rpc(nome)),
    PERM,
  );
}

const hoje014 = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Bahia",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());
const ontem014 = somarDiasIso(hoje014, -1);

async function definirAcesso014(userId, planoId, validoAte) {
  return service.from("acessos_alunos").upsert(
    {
      user_id: userId,
      plano_id: planoId,
      valido_ate: validoAte,
      origem: "manual",
      referencia_externa: null,
      atualizado_em: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
}

const emailC014 = `estuda-teste-${sufixo}-014c@example.com`;
const emailE014 = `estuda-teste-${sufixo}-014e@example.com`;
const emailAdmin014 = `estuda-teste-${sufixo}-014admin@example.com`;
const cadC014 = await cadastrar(emailC014, "Aluno Teste 014 C");
const cadE014 = await cadastrar(emailE014, "Aluno Teste 014 E");
const cadAdmin014 = await cadastrar(emailAdmin014, "Admin Teste 014");
check(
  "014: contas descartáveis (alunos C/E e admin) criadas e autenticadas",
  !cadC014.erro && !cadE014.erro && !cadAdmin014.erro,
  cadC014.erro ?? cadE014.erro ?? cadAdmin014.erro ?? "ok",
);

if (!cadC014.erro && !cadE014.erro && !cadAdmin014.erro) {
  const c014 = cadC014.cliente;
  const e014 = cadE014.cliente;
  const admin014 = cadAdmin014.cliente;
  const idC014 = cadC014.user.id;
  const idE014 = cadE014.user.id;
  const idAdmin014 = cadAdmin014.user.id;

  const promoC014 = await service.from("profiles").update({ papel: "admin" }).eq("id", idAdmin014);
  check(
    "014: admin descartável promovido via service_role",
    !promoC014.error,
    promoC014.error?.message,
  );

  const cfgOriginalResp014 = await admin014.rpc("admin_obter_config_explicacoes");
  check(
    "014: admin lê a chave global de explicações",
    !cfgOriginalResp014.error && typeof cfgOriginalResp014.data === "boolean",
    cfgOriginalResp014.error?.message ?? resumir(cfgOriginalResp014.data),
  );
  const cfgOriginal014 = cfgOriginalResp014.data === true;
  const cfgOffResp014 = await admin014.rpc("admin_definir_liberar_explicacoes", {
    p_liberar: false,
  });
  check(
    "014: admin desliga a chave global para testar a regra por plano",
    !cfgOffResp014.error && cfgOffResp014.data === false,
    cfgOffResp014.error?.message ?? resumir(cfgOffResp014.data),
  );

  const idsTocados014 = new Set();
  const anterioresExp014 = [];
  const anterioresAlt014 = [];

  async function capturarAnteriores014(ids) {
    const novos = [...new Set(ids)].filter((id) => !idsTocados014.has(id));
    if (novos.length === 0) return;
    const exp = await service.from("questao_explicacoes").select("*").in("questao_id", novos);
    const alt = await service
      .from("questao_explicacoes_alternativas")
      .select("*")
      .in("questao_id", novos);
    if (exp.error) {
      imprimirErroSeguro("014: service_role select anterior em questao_explicacoes", exp.error);
    }
    if (alt.error) {
      imprimirErroSeguro(
        "014: service_role select anterior em questao_explicacoes_alternativas",
        alt.error,
      );
    }
    if (Array.isArray(exp.data)) anterioresExp014.push(...exp.data);
    if (Array.isArray(alt.data)) anterioresAlt014.push(...alt.data);
    for (const id of novos) idsTocados014.add(id);
  }

  async function salvarExplicacao014(questaoId, texto, status, alternativas = {}, nome) {
    const r = await admin014.rpc("admin_salvar_explicacao", {
      p_questao_id: questaoId,
      p_explicacao: texto,
      p_status: status,
      p_alternativas: alternativas,
    });
    check(nome, !r.error, r.error?.message);
    return !r.error;
  }

  // 12.1 Aluno Recruta: simulado diário recebe explicação revisada somente após responder
  const iniC014 = await c014.rpc("iniciar_simulado");
  const simC014 = iniC014.data;
  const qsC014 = Array.isArray(simC014?.questoes) ? simC014.questoes : [];
  check(
    "014: aluno C inicia simulado diário sem explicação, gabarito ou resposta",
    !iniC014.error &&
      qsC014.length === 10 &&
      qsC014.every(
        (q) => q.explicacao === null && q.gabarito === null && q.correta === null && q.resposta === null,
      ),
    iniC014.error?.message ?? resumir({ n: qsC014.length, exp: qsC014.map((q) => q.explicacao) }),
  );

  if (qsC014.length >= 2) {
    await capturarAnteriores014([qsC014[0].questao_id, qsC014[1].questao_id]);
    const textoQ0C014 = `Explicação revisada security 014 ${sufixo} da questão.`;
    const altLetraC014 = qsC014[0].alternativas?.[0]?.letra ?? "A";
    const altTextoC014 = `Alternativa ${altLetraC014} correta security 014 ${sufixo}.`;
    const textoRascunhoC014 = `Rascunho security 014 ${sufixo} que não pode aparecer.`;
    await salvarExplicacao014(
      qsC014[0].questao_id,
      textoQ0C014,
      "revisada",
      { [altLetraC014]: altTextoC014 },
      "014: admin salva explicação revisada com alternativa na questão do simulado",
    );
    await salvarExplicacao014(
      qsC014[1].questao_id,
      textoRascunhoC014,
      "rascunho",
      {},
      "014: admin salva explicação em rascunho na outra questão do simulado",
    );

    const listaAdmin014 = await admin014.rpc("admin_listar_questoes", { p_status: null });
    const itensAdmin014 = Array.isArray(listaAdmin014.data) ? listaAdmin014.data : [];
    const itemQ0Admin014 = itensAdmin014.find((q) => q.id === qsC014[0].questao_id);
    const itemQ1Admin014 = itensAdmin014.find((q) => q.id === qsC014[1].questao_id);
    check(
      "014: admin lista explicação, status e alternativas das questões",
      !listaAdmin014.error &&
        itemQ0Admin014?.explicacao === textoQ0C014 &&
        itemQ0Admin014?.explicacao_status === "revisada" &&
        itemQ0Admin014?.explicacao_alternativas?.[altLetraC014] === altTextoC014 &&
        itemQ1Admin014?.explicacao_status === "rascunho",
      listaAdmin014.error?.message ??
        resumir({
          q0: itemQ0Admin014?.explicacao_status,
          q1: itemQ1Admin014?.explicacao_status,
        }),
    );

    const svExp014 = await service
      .from("questao_explicacoes")
      .select("questao_id, status")
      .in("questao_id", [qsC014[0].questao_id, qsC014[1].questao_id]);
    const svAlt014 = await service
      .from("questao_explicacoes_alternativas")
      .select("questao_id, letra")
      .eq("questao_id", qsC014[0].questao_id);
    const svCfg014 = await service
      .from("configuracoes")
      .select("chave, valor")
      .eq("chave", "liberar_explicacoes_todos")
      .maybeSingle();
    check(
      "014: service_role lê tabelas de explicações e configuração com grants explícitos",
      !svExp014.error &&
        Array.isArray(svExp014.data) &&
        svExp014.data.length >= 2 &&
        !svAlt014.error &&
        Array.isArray(svAlt014.data) &&
        svAlt014.data.length === 1 &&
        !svCfg014.error &&
        svCfg014.data?.chave === "liberar_explicacoes_todos",
      svExp014.error?.message ??
        svAlt014.error?.message ??
        svCfg014.error?.message ??
        resumir({ exp: svExp014.data, alt: svAlt014.data, cfg: svCfg014.data }),
    );

    await deveFalhar(
      "014: admin rejeita status de explicação inválido",
      () =>
        admin014.rpc("admin_salvar_explicacao", {
          p_questao_id: qsC014[0].questao_id,
          p_explicacao: "texto",
          p_status: "invalido",
          p_alternativas: {},
        }),
      /status de explic/i,
    );

    const retomoAntesC014 = await c014.rpc("iniciar_simulado");
    check(
      "014: retomar simulado diário não revela explicação antes de responder",
      !retomoAntesC014.error &&
        Array.isArray(retomoAntesC014.data?.questoes) &&
        retomoAntesC014.data.questoes.every((q) => q.explicacao === null),
      retomoAntesC014.error?.message ??
        resumir((retomoAntesC014.data?.questoes ?? []).map((q) => q.explicacao)),
    );

    const resp0C014 = await c014.rpc("responder_questao", {
      p_simulado_questao_id: qsC014[0].id,
      p_resposta: altLetraC014,
    });
    check(
      "014: aluno recebe gabarito normal e explicação revisada após responder no simulado diário",
      !resp0C014.error &&
        typeof resp0C014.data?.gabarito === "string" &&
        resp0C014.data?.explicacao?.texto === textoQ0C014 &&
        resp0C014.data?.explicacao?.alternativas?.[altLetraC014] === altTextoC014,
      resp0C014.error?.message ?? resumir(resp0C014.data?.explicacao),
    );

    const resp1C014 = await c014.rpc("responder_questao", {
      p_simulado_questao_id: qsC014[1].id,
      p_resposta: qsC014[1].alternativas?.[0]?.letra ?? "A",
    });
    check(
      "014: explicação em rascunho não aparece ao aluno, mas o gabarito continua normal",
      !resp1C014.error &&
        typeof resp1C014.data?.gabarito === "string" &&
        resp1C014.data?.explicacao === null,
      resp1C014.error?.message ?? resumir(resp1C014.data),
    );

    const retomoDepoisC014 = await c014.rpc("iniciar_simulado");
    const q0DepoisC014 = (retomoDepoisC014.data?.questoes ?? []).find(
      (q) => q.id === qsC014[0].id,
    );
    const q1DepoisC014 = (retomoDepoisC014.data?.questoes ?? []).find(
      (q) => q.id === qsC014[1].id,
    );
    check(
      "014: retomar o simulado mostra explicação só da questão respondida e revisada",
      !retomoDepoisC014.error &&
        q0DepoisC014?.explicacao?.texto === textoQ0C014 &&
        q1DepoisC014?.explicacao === null,
      retomoDepoisC014.error?.message ??
        resumir({ q0: q0DepoisC014?.explicacao, q1: q1DepoisC014?.explicacao }),
    );
  }

  // 12.2 Aluno Recruta x Soldado ativo x Soldado vencido no sprint (chave desligada)
  const iniE014 = await e014.rpc("iniciar_sprint");
  const sprintE014 = iniE014.data;
  const qsE014 = Array.isArray(sprintE014?.questoes) ? sprintE014.questoes : [];
  check(
    "014: aluno E (Recruta) inicia sprint sem explicação antes de responder",
    !iniE014.error &&
      qsE014.length === 5 &&
      qsE014.every((q) => q.explicacao === null && q.gabarito === null && q.resposta === null),
    iniE014.error?.message ?? resumir({ n: qsE014.length }),
  );

  if (qsE014.length >= 3) {
    await capturarAnteriores014(qsE014.map((q) => q.questao_id));
    const textosE014 = new Map();
    for (const q of qsE014) {
      const texto = `Explicação revisada security 014 ${sufixo} da questão ${q.questao_id}.`;
      textosE014.set(q.questao_id, texto);
      await salvarExplicacao014(
        q.questao_id,
        texto,
        "revisada",
        {},
        `014: admin salva explicação revisada para questão do sprint (${q.ordem})`,
      );
    }

    const respE0 = await e014.rpc("responder_sprint", {
      p_sprint_questao_id: qsE014[0].id,
      p_resposta: qsE014[0].alternativas?.[0]?.letra ?? "A",
    });
    check(
      "014: Recruta com chave desligada não recebe explicação no sprint (mas recebe gabarito)",
      !respE0.error &&
        typeof respE0.data?.gabarito === "string" &&
        respE0.data?.explicacao === null,
      respE0.error?.message ?? resumir(respE0.data),
    );

    const upSoldado014 = await definirAcesso014(idE014, planoSoldado.id, hoje014);
    check(
      "014: fixture de plano Soldado ativo aplicado ao aluno E",
      !upSoldado014.error,
      upSoldado014.error?.message,
    );

    const respE1 = await e014.rpc("responder_sprint", {
      p_sprint_questao_id: qsE014[1].id,
      p_resposta: qsE014[1].alternativas?.[0]?.letra ?? "A",
    });
    check(
      "014: Soldado ativo com chave desligada recebe explicação no sprint",
      !respE1.error &&
        typeof respE1.data?.gabarito === "string" &&
        respE1.data?.explicacao?.texto === textosE014.get(qsE014[1].questao_id),
      respE1.error?.message ?? resumir(respE1.data?.explicacao),
    );

    const upVencido014 = await definirAcesso014(idE014, planoSoldado.id, ontem014);
    check(
      "014: fixture de plano Soldado vencido aplicado ao aluno E",
      !upVencido014.error,
      upVencido014.error?.message,
    );

    const respE2 = await e014.rpc("responder_sprint", {
      p_sprint_questao_id: qsE014[2].id,
      p_resposta: qsE014[2].alternativas?.[0]?.letra ?? "A",
    });
    check(
      "014: plano vencido cai para Recruta e não recebe explicação no sprint",
      !respE2.error &&
        typeof respE2.data?.gabarito === "string" &&
        respE2.data?.explicacao === null,
      respE2.error?.message ?? resumir(respE2.data),
    );
  }

  // 12.3 Restauração de estado e remoção dos fixtures
  let restauracaoCfg014Ok = false;
  const restCfg014 = await admin014.rpc("admin_definir_liberar_explicacoes", {
    p_liberar: cfgOriginal014,
  });
  if (!restCfg014.error && restCfg014.data === cfgOriginal014) {
    const confCfg014 = await admin014.rpc("admin_obter_config_explicacoes");
    restauracaoCfg014Ok = !confCfg014.error && confCfg014.data === cfgOriginal014;
  } else if (restCfg014.error) {
    imprimirErroSeguro("014: restaurar configuração via admin", restCfg014.error);
  }
  if (!restauracaoCfg014Ok) {
    const fallbackCfg014 = await service.from("configuracoes").upsert(
      {
        chave: "liberar_explicacoes_todos",
        valor: cfgOriginal014 ? "true" : "false",
        atualizado_em: new Date().toISOString(),
      },
      { onConflict: "chave" },
    );
    if (fallbackCfg014.error) {
      imprimirErroSeguro("014: restaurar configuração via service_role", fallbackCfg014.error);
    } else {
      restauracaoCfg014Ok = true;
    }
  }
  check(
    "014: chave global restaurada ao valor original",
    restauracaoCfg014Ok,
    restauracaoCfg014Ok ? "" : "falha ao restaurar configuracoes.liberar_explicacoes_todos",
  );

  const idsTocadosArr014 = [...idsTocados014];
  let restauracaoExp014Ok = true;
  if (idsTocadosArr014.length > 0) {
    const delAlt014 = await service
      .from("questao_explicacoes_alternativas")
      .delete()
      .in("questao_id", idsTocadosArr014);
    const delExp014 = await service
      .from("questao_explicacoes")
      .delete()
      .in("questao_id", idsTocadosArr014);
    if (delAlt014.error) {
      imprimirErroSeguro("014: remover alternativas de explicação do teste", delAlt014.error);
      restauracaoExp014Ok = false;
    }
    if (delExp014.error) {
      imprimirErroSeguro("014: remover explicações do teste", delExp014.error);
      restauracaoExp014Ok = false;
    }
    if (anterioresExp014.length > 0) {
      const insExp014 = await service.from("questao_explicacoes").insert(anterioresExp014);
      if (insExp014.error) {
        imprimirErroSeguro("014: restaurar explicações anteriores", insExp014.error);
        restauracaoExp014Ok = false;
      }
    }
    if (anterioresAlt014.length > 0) {
      const insAlt014 = await service
        .from("questao_explicacoes_alternativas")
        .insert(anterioresAlt014);
      if (insAlt014.error) {
        imprimirErroSeguro("014: restaurar alternativas anteriores", insAlt014.error);
        restauracaoExp014Ok = false;
      }
    }
  }
  check(
    "014: explicações de teste removidas e registros anteriores restaurados",
    restauracaoExp014Ok,
    resumir({
      questoes: idsTocadosArr014.length,
      anteriores: anterioresExp014.length,
      alternativasAnteriores: anterioresAlt014.length,
    }),
  );

  const remocoes014 = [];
  for (const [rotulo, uid] of [
    ["admin", idAdmin014],
    ["aluno C", idC014],
    ["aluno E", idE014],
  ]) {
    const rem = await service.auth.admin.deleteUser(uid);
    if (rem.error) {
      imprimirErroSeguro(`014: remover conta descartável (${rotulo})`, rem.error);
    }
    remocoes014.push(!rem.error);
  }
  check(
    "014: contas descartáveis removidas",
    remocoes014.every(Boolean),
    resumir({ admin: remocoes014[0], alunoC: remocoes014[1], alunoE: remocoes014[2] }),
  );
}

// ---------------------------------------------------------------------------
// Resumo
// ---------------------------------------------------------------------------
console.log("");
console.log(`Contas de teste criadas: ${emailA} e ${emailB}`);
console.log("(opcional: remova-as em Supabase → Authentication → Users)");
console.log("Fixtures da 006 (materiais, vínculos, objeto no bucket) tentam ser removidos no fim; se o teste parar antes, use o SQL comentado na seção 9.");
console.log("");
console.log(`RESULTADO: ${total - falhas}/${total} verificações passaram, ${falhas} falha(s).`);
process.exit(falhas === 0 ? 0 : 1);

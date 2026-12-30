"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  IconeCheck,
  IconeRelogio,
  IconeSetaDireita,
  IconeSetaEsquerda,
  IconeSpinner,
  IconeX,
} from "@/components/icons";
import { mensagemDeErro } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";
import type { CorrecaoResposta, QuestaoSprint, SprintPayload } from "@/lib/types";

type EstadoTela = "carregando" | "erro" | "pronto";

type ResultadoCarga = { ok: true; payload: SprintPayload } | { ok: false; erro: string };

/** Chama a RPC que sorteia (ou retoma) o sprint de hoje. Não toca em estado do React. */
async function buscarSprint(): Promise<ResultadoCarga> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("iniciar_sprint");

  if (error) return { ok: false, erro: mensagemDeErro(error, "Não foi possível carregar o sprint.") };

  const p = data as unknown as SprintPayload | null;
  if (!p?.sprint?.id || !Array.isArray(p.questoes) || p.questoes.length === 0) {
    return { ok: false, erro: "Não foi possível carregar o sprint." };
  }
  return { ok: true, payload: p };
}

function classesAlternativa(
  q: QuestaoSprint,
  letra: string,
  enviando: boolean,
  escolhida: string | null,
): string {
  const base =
    "flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left text-[15px] leading-snug transition active:scale-[0.995] disabled:cursor-default";
  const respondida = q.resposta !== null;

  if (respondida) {
    if (letra === q.gabarito) return `${base} border-emerald-400 bg-emerald-50 text-emerald-900`;
    if (letra === q.resposta && !q.correta) return `${base} border-rose-400 bg-rose-50 text-rose-900`;
    return `${base} border-slate-200 bg-white text-slate-400`;
  }
  if (enviando && escolhida === letra) {
    return `${base} border-blue-500 bg-blue-50 text-slate-900 ring-2 ring-blue-500/20`;
  }
  return `${base} border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/40`;
}

function classesLetra(q: QuestaoSprint, letra: string): string {
  const base = "grid h-7 w-7 shrink-0 place-items-center rounded-full border text-sm font-bold";
  const respondida = q.resposta !== null;
  if (respondida) {
    if (letra === q.gabarito) return `${base} border-emerald-500 bg-emerald-500 text-white`;
    if (letra === q.resposta && !q.correta) return `${base} border-rose-500 bg-rose-500 text-white`;
    return `${base} border-slate-300 bg-white text-slate-400`;
  }
  return `${base} border-slate-300 bg-white text-slate-600`;
}

/** Sprint diário de 5 questões: sorteia/retoma, corrige na hora e finaliza ao responder a última. */
export function SprintClient() {
  const router = useRouter();
  const [estado, setEstado] = useState<EstadoTela>("carregando");
  const [erroCarga, setErroCarga] = useState("");
  const [payload, setPayload] = useState<SprintPayload | null>(null);
  const [indice, setIndice] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const [erroResposta, setErroResposta] = useState("");
  const [finalizando, setFinalizando] = useState(false);
  const [erroFinalizar, setErroFinalizar] = useState("");

  const aplicarCarregamento = useCallback(
    (r: ResultadoCarga) => {
      if (!r.ok) {
        setErroCarga(r.erro);
        setEstado("erro");
        return;
      }

      const p = r.payload;

      // O sprint de hoje já foi concluído: leva direto para o resultado.
      if (p.sprint.status === "finalizado") {
        router.replace(`/sprint/resultado?sprint=${p.sprint.id}`);
        return;
      }

      const primeiroEmAberto = p.questoes.findIndex((q) => q.resposta === null);
      setPayload(p);
      setIndice(primeiroEmAberto === -1 ? p.questoes.length - 1 : primeiroEmAberto);
      setEscolhida(null);
      setErroResposta("");
      setErroFinalizar("");
      setEstado("pronto");
    },
    [router],
  );

  useEffect(() => {
    let ativo = true;
    void buscarSprint().then((r) => {
      if (ativo) aplicarCarregamento(r);
    });
    return () => {
      ativo = false;
    };
  }, [aplicarCarregamento]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [indice]);

  const tentarNovamente = () => {
    setErroCarga("");
    setEstado("carregando");
    void buscarSprint().then(aplicarCarregamento);
  };

  const total = payload?.questoes.length ?? 0;
  const respondidas = payload?.questoes.filter((q) => q.resposta !== null).length ?? 0;
  const questao = payload?.questoes[indice] ?? null;
  const todasRespondidas = total > 0 && respondidas === total;

  async function responder(letra: string) {
    if (!questao || enviando || questao.resposta !== null) return;

    setEscolhida(letra);
    setErroResposta("");
    setEnviando(true);

    const supabase = createClient();
    const { data, error } = await supabase.rpc("responder_sprint", {
      p_sprint_questao_id: questao.id,
      p_resposta: letra,
    });
    setEnviando(false);

    if (error) {
      setErroResposta(mensagemDeErro(error, "Não foi possível registrar sua resposta."));
      return;
    }

    const r = data as unknown as CorrecaoResposta;
    setPayload((atual) => {
      if (!atual) return atual;
      return {
        ...atual,
        questoes: atual.questoes.map((q) =>
          q.id === questao.id
            ? { ...q, resposta: r.resposta, correta: r.correta, gabarito: r.gabarito }
            : q,
        ),
      };
    });
    setEscolhida(null);
  }

  function avancar() {
    setErroFinalizar("");
    if (indice < total - 1) {
      setIndice(indice + 1);
      return;
    }
    // Segurança: se faltar questão, volta para a primeira em aberto.
    const pendente = payload?.questoes.findIndex((q) => q.resposta === null) ?? -1;
    if (pendente >= 0) setIndice(pendente);
  }

  async function finalizar() {
    if (!payload || finalizando) return;

    setErroFinalizar("");
    setFinalizando(true);

    const supabase = createClient();
    const { error } = await supabase.rpc("finalizar_sprint", { p_sprint_id: payload.sprint.id });

    if (error) {
      setFinalizando(false);
      setErroFinalizar(mensagemDeErro(error, "Não foi possível finalizar o sprint."));
      return;
    }

    router.push(`/sprint/resultado?sprint=${payload.sprint.id}`);
    router.refresh();
  }

  // ------------------------------------------------------------------ carregando
  if (estado === "carregando") {
    return (
      <div className="mx-auto flex min-h-[70dvh] w-full max-w-[480px] flex-col items-center justify-center gap-4 px-6 text-center">
        <IconeSpinner className="h-9 w-9 text-blue-700" />
        <div>
          <p className="text-base font-semibold text-slate-900">Montando seu sprint de hoje</p>
          <p className="mt-1 text-sm text-slate-600">Sorteando 5 questões do seu concurso...</p>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------ erro
  if (estado === "erro" || !payload || !questao) {
    return (
      <div className="mx-auto flex min-h-[70dvh] w-full max-w-[480px] flex-col justify-center">
        <div className="rounded-3xl border border-rose-200 bg-white p-6 text-center shadow-sm">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-rose-100 text-rose-600">
            <IconeX className="h-6 w-6" />
          </span>
          <h1 className="mt-3 text-lg font-bold text-slate-900">Não foi possível carregar o sprint</h1>
          <p className="mt-2 text-sm text-slate-600">{erroCarga || "Algo deu errado. Tente novamente."}</p>
          <div className="mt-5 grid gap-2">
            <button
              type="button"
              onClick={tentarNovamente}
              className="inline-flex h-12 items-center justify-center rounded-xl bg-blue-700 px-5 text-base font-semibold text-white hover:bg-blue-800"
            >
              Tentar novamente
            </button>
            <Link
              href="/hoje"
              className="inline-flex h-12 items-center justify-center rounded-xl border border-slate-200 px-5 text-base font-semibold text-slate-700 hover:bg-slate-50"
            >
              Voltar para Hoje
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------ sprint
  const respondida = questao.resposta !== null;
  const progresso = total > 0 ? (respondidas / total) * 100 : 0;
  const ehUltima = indice === total - 1;
  const rotuloModo =
    payload.sprint.modo === "materia_fraca" && payload.sprint.materia
      ? `Matéria fraca · ${payload.sprint.materia}`
      : "Sorteio variado entre matérias";

  return (
    <div className="animate-fade-up">
      <div className="rounded-3xl border border-slate-200 bg-white shadow-sm">
        <header className="sticky top-[57px] z-10 rounded-t-3xl border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="flex items-center justify-between px-4 pb-2 pt-3">
            <Link
              href="/hoje"
              className="-ml-1 inline-flex items-center gap-1.5 rounded-lg px-1 py-1 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              <IconeSetaEsquerda className="h-4 w-4" />
              Sair
            </Link>
            <p className="text-sm font-semibold tabular-nums text-slate-900">
              Questão {indice + 1} <span className="font-normal text-slate-500">de {total}</span>
            </p>
            <p className="inline-flex items-center gap-1.5 text-xs font-medium tabular-nums text-slate-500">
              <IconeRelogio className="h-4 w-4" />
              {respondidas}/{total}
            </p>
          </div>
          <div
            className="h-1.5 w-full bg-slate-100"
            role="progressbar"
            aria-label="Progresso do sprint"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={respondidas}
          >
            <div className="h-full bg-blue-600 transition-all duration-300" style={{ width: `${progresso}%` }} />
          </div>
        </header>

        <div className="px-4 pb-6 pt-4">
          <p className="mb-3 inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
            Sprint · {rotuloModo}
          </p>
          <div key={questao.id} className="animate-fade-up">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-blue-700">
                {questao.materia}
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-600">
                {questao.banca} · {questao.ano}
              </span>
              {questao.is_teste && (
                <span
                  className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 font-semibold text-amber-700"
                  title="Questão fictícia, usada só para testar o app"
                >
                  Teste
                </span>
              )}
            </div>
            <p className="mt-2 text-xs font-medium text-slate-500">{questao.assunto}</p>

            {questao.texto_apoio && (
              <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
                {questao.texto_apoio}
              </div>
            )}

            {questao.imagem_url && (
              // eslint-disable-next-line @next/next/no-img-element -- imagem da questão vem do banco como data URI/URL externa
              <img
                src={questao.imagem_url}
                alt="Figura da questão"
                className="mt-4 w-full rounded-2xl border border-slate-200 bg-white"
              />
            )}

            <h1 className="mt-4 text-[17px] font-semibold leading-relaxed text-slate-900">
              {questao.enunciado}
            </h1>

            <div className="mt-4 space-y-2.5" role="group" aria-label="Alternativas">
              {questao.alternativas.map((alt) => {
                const mostrarCheck = respondida && alt.letra === questao.gabarito;
                const mostrarX = respondida && alt.letra === questao.resposta && !questao.correta;
                return (
                  <button
                    key={alt.letra}
                    type="button"
                    disabled={enviando || respondida}
                    aria-pressed={respondida ? alt.letra === questao.resposta : undefined}
                    onClick={() => responder(alt.letra)}
                    className={classesAlternativa(questao, alt.letra, enviando, escolhida)}
                  >
                    <span className={classesLetra(questao, alt.letra)}>
                      {mostrarCheck ? (
                        <IconeCheck className="h-4 w-4" />
                      ) : mostrarX ? (
                        <IconeX className="h-4 w-4" />
                      ) : (
                        alt.letra
                      )}
                    </span>
                    <span className="flex-1 pt-0.5">{alt.texto}</span>
                  </button>
                );
              })}
            </div>

            {enviando && (
              <p className="mt-3 flex items-center gap-2 text-sm text-slate-500" role="status">
                <IconeSpinner className="h-4 w-4" />
                Corrigindo...
              </p>
            )}

            {!respondida && !enviando && (
              <p className="mt-3 text-center text-xs text-slate-500">
                Toque em uma alternativa para responder. A correção é na hora.
              </p>
            )}

            {erroResposta && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
              >
                {erroResposta}
              </p>
            )}

            {respondida && (
              <div
                role="status"
                className={`mt-4 rounded-2xl border p-4 ${
                  questao.correta
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-rose-200 bg-rose-50 text-rose-800"
                }`}
              >
                <p className="flex items-center gap-2 font-semibold">
                  {questao.correta ? <IconeCheck className="h-5 w-5" /> : <IconeX className="h-5 w-5" />}
                  {questao.correta ? "Resposta correta!" : "Resposta incorreta"}
                </p>
                <p className="mt-1 text-sm leading-relaxed">
                  {questao.correta
                    ? `Você marcou ${questao.resposta}. +10 pontos ao finalizar o sprint.`
                    : `Você marcou ${questao.resposta}. A alternativa correta é a ${questao.gabarito}. Esta questão foi para o seu caderno de erros.`}
                </p>
              </div>
            )}

            {erroFinalizar && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
              >
                {erroFinalizar}
              </p>
            )}

            {respondida && (
              <div className="mt-5">
                {!ehUltima ? (
                  <button
                    type="button"
                    onClick={avancar}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3.5 text-base font-semibold text-white shadow-sm shadow-blue-700/20 transition hover:bg-blue-800 active:scale-[0.99]"
                  >
                    Próxima questão
                    <IconeSetaDireita className="h-5 w-5" />
                  </button>
                ) : todasRespondidas ? (
                  <button
                    type="button"
                    onClick={finalizar}
                    disabled={finalizando}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-base font-semibold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-70"
                  >
                    {finalizando ? (
                      <>
                        <IconeSpinner className="h-5 w-5" />
                        Calculando resultado...
                      </>
                    ) : (
                      "Ver resultado"
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={avancar}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3.5 text-base font-semibold text-white shadow-sm shadow-blue-700/20 transition hover:bg-blue-800 active:scale-[0.99]"
                  >
                    Responder questões pendentes
                    <IconeSetaDireita className="h-5 w-5" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

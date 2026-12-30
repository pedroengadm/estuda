"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { IconeSetaDireita, IconeSpinner, IconeX } from "@/components/icons";
import { ProgressoQuestao, QuestaoLeitura } from "@/components/questao-leitura";
import { BOTAO_CONCLUIR, BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from "@/components/ui";
import { mensagemDeErro } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";
import type { CorrecaoResposta, SprintPayload } from "@/lib/types";

type EstadoTela = "carregando" | "erro" | "pronto";

type ResultadoCarga = { ok: true; payload: SprintPayload } | { ok: false; erro: string };

/** Chama a RPC que sorteia (ou retoma) o sprint de hoje. Não toca em estado do React. */
async function buscarSprint(): Promise<ResultadoCarga> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("iniciar_sprint");

  if (error) return { ok: false, erro: mensagemDeErro(error, "Não foi possível carregar o desafio rápido.") };

  const p = data as unknown as SprintPayload | null;
  if (!p?.sprint?.id || !Array.isArray(p.questoes) || p.questoes.length === 0) {
    return { ok: false, erro: "Não foi possível carregar o desafio rápido." };
  }
  return { ok: true, payload: p };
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
      setEscolhida(null);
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
      setErroFinalizar(mensagemDeErro(error, "Não foi possível finalizar o desafio rápido."));
      return;
    }

    router.push(`/sprint/resultado?sprint=${payload.sprint.id}`);
    router.refresh();
  }

  // ------------------------------------------------------------------ carregando
  if (estado === "carregando") {
    return (
      <div className="flex min-h-[50dvh] flex-col items-center justify-center gap-3 text-center">
        <IconeSpinner className="h-8 w-8 text-blue-700" />
        <p className="text-base font-semibold text-slate-900">Montando seu desafio rápido...</p>
        <p className="text-sm text-slate-600">5 questões para o intervalo.</p>
      </div>
    );
  }

  // ------------------------------------------------------------------ erro
  if (estado === "erro" || !payload || !questao) {
    return (
      <div className="animate-fade-up rounded-3xl bg-white p-6 text-center shadow-sm shadow-slate-200/70">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-rose-50 text-rose-700">
          <IconeX className="h-6 w-6" />
        </span>
        <h1 className="mt-3 text-lg font-bold text-slate-900">Não foi possível carregar o desafio rápido</h1>
        <p className="mt-2 text-sm text-slate-600">{erroCarga || "Algo deu errado. Tente novamente."}</p>
        <div className="mt-5 grid gap-2.5">
          <button type="button" onClick={tentarNovamente} className={BOTAO_PRIMARIO}>
            Tentar novamente
          </button>
          <Link href="/hoje" className={BOTAO_SECUNDARIO}>
            Voltar para Hoje
          </Link>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------ sprint
  const respondida = questao.resposta !== null;
  const ehUltima = indice === total - 1;
  const rotuloModo =
    payload.sprint.modo === "materia_fraca" && payload.sprint.materia
      ? `Matéria fraca · ${payload.sprint.materia}`
      : "Sorteio variado entre matérias";
  const feedbackDetalhe = respondida
    ? questao.correta === true
      ? `Você marcou ${questao.resposta}. +10 pontos ao finalizar.`
      : `Você marcou ${questao.resposta}. A correta é ${questao.gabarito}.`
    : null;

  return (
    <div className="animate-fade-up space-y-5">
      <ProgressoQuestao
        etiqueta="Desafio rápido"
        atual={indice + 1}
        total={total}
        respondidas={respondidas}
        descricao={rotuloModo}
      />

      <QuestaoLeitura
        key={questao.id}
        questao={questao}
        enviando={enviando}
        letraEnviando={escolhida}
        onResponder={(letra) => void responder(letra)}
        erroResposta={erroResposta}
        erroFinalizar={erroFinalizar}
        feedbackDetalhe={feedbackDetalhe}
        feedbackNota={
          respondida && questao.correta === false
            ? "Esta questão foi para o caderno de erros."
            : null
        }
      >
        {respondida &&
          (!ehUltima ? (
            <button type="button" onClick={avancar} className={BOTAO_PRIMARIO}>
              Próxima questão
              <IconeSetaDireita className="h-5 w-5" />
            </button>
          ) : todasRespondidas ? (
            <button
              type="button"
              onClick={finalizar}
              disabled={finalizando}
              className={BOTAO_CONCLUIR}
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
            <button type="button" onClick={avancar} className={BOTAO_PRIMARIO}>
              Responder questões pendentes
              <IconeSetaDireita className="h-5 w-5" />
            </button>
          ))}
      </QuestaoLeitura>
    </div>
  );
}

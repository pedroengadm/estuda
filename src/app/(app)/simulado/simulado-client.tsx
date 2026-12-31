"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { IconeSetaDireita, IconeSpinner, IconeX } from "@/components/icons";
import { ProgressoQuestao, QuestaoLeitura } from "@/components/questao-leitura";
import { BOTAO_CONCLUIR, BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from "@/components/ui";
import { mensagemDeErro } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";
import type { CorrecaoResposta, SimuladoPayload } from "@/lib/types";

type EstadoTela = "carregando" | "erro" | "pronto";

type ResultadoCarga = { ok: true; payload: SimuladoPayload } | { ok: false; erro: string };

/** Chama a RPC que sorteia (ou retoma) o simulado de hoje. Não toca em estado do React. */
async function buscarSimulado(): Promise<ResultadoCarga> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("iniciar_simulado");

  if (error) return { ok: false, erro: mensagemDeErro(error, "Não foi possível carregar o simulado.") };

  const p = data as unknown as SimuladoPayload | null;
  if (!p?.simulado?.id || !Array.isArray(p.questoes) || p.questoes.length === 0) {
    return { ok: false, erro: "Não foi possível carregar o simulado." };
  }
  return { ok: true, payload: p };
}

/** Tela do simulado diário: sorteia/retoma, corrige na hora e finaliza ao responder a última questão. */
export function SimuladoClient() {
  const router = useRouter();
  const [estado, setEstado] = useState<EstadoTela>("carregando");
  const [erroCarga, setErroCarga] = useState("");
  const [payload, setPayload] = useState<SimuladoPayload | null>(null);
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

      // O simulado de hoje já foi concluído: leva direto para o resultado.
      if (p.simulado.status === "finalizado") {
        router.replace(`/simulado/resultado?simulado=${p.simulado.id}`);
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
    void buscarSimulado().then((r) => {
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
    void buscarSimulado().then(aplicarCarregamento);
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
    const { data, error } = await supabase.rpc("responder_questao", {
      p_simulado_questao_id: questao.id,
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
            ? {
                ...q,
                resposta: r.resposta,
                correta: r.correta,
                gabarito: r.gabarito,
                explicacao: r.explicacao ?? null,
              }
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
    // Segurança: se por algum motivo faltar questão, volta para a primeira em aberto.
    const pendente = payload?.questoes.findIndex((q) => q.resposta === null) ?? -1;
    if (pendente >= 0) setIndice(pendente);
  }

  async function finalizar() {
    if (!payload || finalizando) return;

    setErroFinalizar("");
    setFinalizando(true);

    const supabase = createClient();
    const { error } = await supabase.rpc("finalizar_simulado", { p_simulado_id: payload.simulado.id });

    if (error) {
      setFinalizando(false);
      setErroFinalizar(mensagemDeErro(error, "Não foi possível finalizar o simulado."));
      return;
    }

    router.push(`/simulado/resultado?simulado=${payload.simulado.id}`);
    router.refresh();
  }

  // ------------------------------------------------------------------ carregando
  if (estado === "carregando") {
    return (
      <div className="flex min-h-[50dvh] flex-col items-center justify-center gap-3 text-center">
        <IconeSpinner className="h-8 w-8 text-blue-700" />
        <p className="text-base font-semibold text-slate-900">Montando seu simulado...</p>
        <p className="text-sm text-slate-600">10 questões do seu concurso.</p>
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
        <h1 className="mt-3 text-lg font-bold text-slate-900">Não foi possível carregar o simulado</h1>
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

  // ------------------------------------------------------------------ simulado
  const respondida = questao.resposta !== null;
  const ehUltima = indice === total - 1;
  const feedbackDetalhe = respondida
    ? questao.correta === true
      ? `Você marcou ${questao.resposta}. +10 pontos ao finalizar.`
      : `Você marcou ${questao.resposta}. A correta é ${questao.gabarito}.`
    : null;

  return (
    <div className="animate-fade-up space-y-5">
      <ProgressoQuestao
        etiqueta="Simulado"
        atual={indice + 1}
        total={total}
        respondidas={respondidas}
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

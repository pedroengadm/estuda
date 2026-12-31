"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  IconeSetaDireita,
  IconeSetaEsquerda,
  IconeSpinner,
} from "@/components/icons";
import { ProgressoQuestao, QuestaoLeitura } from "@/components/questao-leitura";
import { BOTAO_CONCLUIR, BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from "@/components/ui";
import { mensagemDeErro } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";
import type {
  RespostaSimuladoEstudo,
  SimuladoEstudoPayload,
} from "@/lib/types";

export function SimuladoEstudoClient({ payload: inicial }: { payload: SimuladoEstudoPayload }) {
  const router = useRouter();
  const [payload, setPayload] = useState<SimuladoEstudoPayload>(inicial);
  const [indice, setIndice] = useState(() => {
    const primeiroEmAberto = inicial.questoes.findIndex((q) => q.resposta === null);
    return primeiroEmAberto === -1 ? inicial.questoes.length - 1 : primeiroEmAberto;
  });
  const [enviando, setEnviando] = useState(false);
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const [erroResposta, setErroResposta] = useState("");
  const [finalizando, setFinalizando] = useState(false);
  const [erroFinalizar, setErroFinalizar] = useState("");

  const total = payload.questoes.length;
  const respondidas = payload.questoes.filter((q) => q.resposta !== null).length;
  const questao = payload.questoes[indice] ?? null;
  const todasRespondidas = total > 0 && respondidas === total;
  const modoACada = payload.simulado.modo_gabarito === "a_cada";
  const rotuloProva =
    payload.simulado.tipo === "prova"
      ? `${payload.simulado.banca ?? "Prova"} ${payload.simulado.ano ?? ""}`.trim()
      : `Simulado misto de ${payload.simulado.tamanho_solicitado ?? payload.simulado.total}`;
  const rotuloModo = modoACada ? "Gabarito a cada questão" : "Gabarito só no final";

  async function responder(letra: string) {
    if (!questao || enviando || questao.resposta !== null) return;
    setEscolhida(letra);
    setErroResposta("");
    setEnviando(true);

    const supabase = createClient();
    const { data, error } = await supabase.rpc("responder_simulado_estudo", {
      p_simulado_questao_id: questao.id,
      p_resposta: letra,
    });
    setEnviando(false);

    if (error) {
      setEscolhida(null);
      setErroResposta(
        mensagemDeErro(error, "Não foi possível registrar sua resposta."),
      );
      return;
    }

    const r = data as unknown as RespostaSimuladoEstudo;
    setPayload((atual) => ({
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
    }));
    setEscolhida(null);
  }

  function avancar() {
    setErroFinalizar("");
    if (indice < total - 1) {
      setIndice(indice + 1);
      return;
    }
    const pendente = payload.questoes.findIndex((q) => q.resposta === null);
    if (pendente >= 0) setIndice(pendente);
  }

  async function finalizar() {
    if (finalizando) return;
    setErroFinalizar("");
    setFinalizando(true);

    const supabase = createClient();
    const { error } = await supabase.rpc("finalizar_simulado_estudo", {
      p_simulado_id: payload.simulado.id,
    });

    if (error) {
      setFinalizando(false);
      setErroFinalizar(
        mensagemDeErro(error, "Não foi possível finalizar o simulado."),
      );
      return;
    }

    router.push(`/mais/simulados/${payload.simulado.id}/resultado`);
    router.refresh();
  }

  if (!questao) {
    return (
      <div className="animate-fade-up rounded-[28px] bg-[#fffdf8] p-6 text-center shadow-sm shadow-slate-200/60">
        <p className="text-sm font-semibold text-[#0b1220]">
          Não foi possível abrir este simulado.
        </p>
        <Link href="/mais/simulados" className={`mt-4 ${BOTAO_PRIMARIO}`}>
          Voltar para Simulados
        </Link>
      </div>
    );
  }

  const respondida = questao.resposta !== null;
  const ehUltima = indice === total - 1;
  const feedbackDetalhe = respondida
    ? modoACada
      ? questao.correta === true
        ? `Você marcou ${questao.resposta}. Resposta salva.`
        : `Você marcou ${questao.resposta}. A correta é ${questao.gabarito}.`
      : "O gabarito será mostrado quando você finalizar o simulado."
    : null;
  const feedbackNota = respondida
    ? modoACada && questao.correta === false
      ? "Esta questão foi para o caderno de erros."
      : "Você pode sair e continuar depois."
    : null;

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/mais/simulados"
          className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-[#7d5c12] transition hover:text-[#a77b18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a77b18]"
        >
          <IconeSetaEsquerda className="h-4 w-4" />
          Simulados
        </Link>
        <span className="rounded-full bg-[#08101f] px-3 py-1.5 text-xs font-bold text-[#e4b94f]">
          {rotuloModo}
        </span>
      </div>

      <ProgressoQuestao
        etiqueta={payload.simulado.tipo === "prova" ? "Prova" : "Simulado misto"}
        atual={indice + 1}
        total={total}
        respondidas={respondidas}
        descricao={`${rotuloProva} · ${total} questões no app`}
      />

      {payload.simulado.incompleta && (
        <p
          role="note"
          className="rounded-2xl bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-950"
        >
          <strong>Prova incompleta:</strong> o app tem {payload.simulado.total} de{" "}
          {payload.simulado.total_original} questões da prova original.
        </p>
      )}

      <QuestaoLeitura
        key={questao.id}
        questao={questao}
        enviando={enviando}
        letraEnviando={escolhida}
        onResponder={(letra) => void responder(letra)}
        erroResposta={erroResposta}
        erroFinalizar={erroFinalizar}
        revelarResultado={modoACada}
        feedbackDetalhe={feedbackDetalhe}
        feedbackNota={feedbackNota}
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
              onClick={() => void finalizar()}
              disabled={finalizando}
              className={BOTAO_CONCLUIR}
            >
              {finalizando ? (
                <>
                  <IconeSpinner className="h-5 w-5" />
                  Finalizando simulado...
                </>
              ) : modoACada ? (
                "Ver resultado"
              ) : (
                "Finalizar e ver gabarito"
              )}
            </button>
          ) : (
            <button type="button" onClick={avancar} className={BOTAO_PRIMARIO}>
              Responder questões pendentes
              <IconeSetaDireita className="h-5 w-5" />
            </button>
          ))}
      </QuestaoLeitura>

      <Link href="/mais/simulados" className={BOTAO_SECUNDARIO}>
        Sair e continuar depois
      </Link>
    </div>
  );
}

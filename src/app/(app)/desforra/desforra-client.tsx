"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  IconeRelogio,
  IconeSetaDireita,
  IconeSpinner,
  IconeX,
} from "@/components/icons";
import { ProgressoQuestao, QuestaoLeitura } from "@/components/questao-leitura";
import { BOTAO_CONCLUIR, BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from "@/components/ui";
import { mensagemDeErro } from "@/lib/errors";
import { formatarTempo, PONTOS_DESFORRA_POR_ACERTO } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { CorrecaoResposta, DesforraPayload, ResumoUsuario } from "@/lib/types";

type EstadoTela = "inicio" | "carregando" | "pronto" | "erro";

function segundosAte(agora: string, expira: string): number {
  const diff = Date.parse(expira) - Date.parse(agora);
  if (!Number.isFinite(diff)) return 0;
  return Math.max(0, Math.floor(diff / 1000));
}

/** Desforra: até 5 erradas do simulado de hoje, prazo único e gabarito só após responder. */
export function DesforraClient({ inicial }: { inicial: ResumoUsuario }) {
  const router = useRouter();
  const [estado, setEstado] = useState<EstadoTela>(
    inicial.desforra_hoje.id && inicial.desforra_hoje.status === "em_andamento"
      ? "carregando"
      : "inicio",
  );
  const [erroCarga, setErroCarga] = useState("");
  const [erroInicio, setErroInicio] = useState("");
  const [iniciando, setIniciando] = useState(false);
  const [payload, setPayload] = useState<DesforraPayload | null>(null);
  const [indice, setIndice] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const [erroResposta, setErroResposta] = useState("");
  const [erroFinalizar, setErroFinalizar] = useState("");
  const [finalizando, setFinalizando] = useState(false);
  const [tempoRestante, setTempoRestante] = useState<number | null>(null);

  const retomouRef = useRef(false);
  const fechandoRef = useRef(false);
  const autoFinalizouRef = useRef(false);

  const abrir = useCallback(
    async (modo: "inicio" | "retomar") => {
      if (modo === "retomar") {
        setEstado("carregando");
        setErroCarga("");
      } else {
        setIniciando(true);
        setErroInicio("");
      }

      const supabase = createClient();
      const { data, error } = await supabase.rpc("iniciar_desforra");

      if (error) {
        const msg = mensagemDeErro(error, "Não foi possível carregar a Desforra.");
        if (modo === "retomar") {
          setErroCarga(msg);
          setEstado("erro");
        } else {
          setErroInicio(msg);
          setIniciando(false);
        }
        return;
      }

      const p = data as unknown as DesforraPayload | null;
      if (!p?.desforra?.id || !Array.isArray(p.questoes) || p.questoes.length === 0) {
        const msg = "Não foi possível carregar a Desforra.";
        if (modo === "retomar") {
          setErroCarga(msg);
          setEstado("erro");
        } else {
          setErroInicio(msg);
          setIniciando(false);
        }
        return;
      }

      if (p.desforra.status === "finalizado") {
        router.replace(`/desforra/resultado?desforra=${p.desforra.id}`);
        return;
      }

      const primeiroEmAberto = p.questoes.findIndex((q) => q.resposta === null);
      setPayload(p);
      setIndice(primeiroEmAberto === -1 ? p.questoes.length - 1 : primeiroEmAberto);
      setTempoRestante(segundosAte(p.agora, p.desforra.expira_em));
      setEscolhida(null);
      setErroResposta("");
      setErroFinalizar("");
      setFinalizando(false);
      setIniciando(false);
      autoFinalizouRef.current = false;
      fechandoRef.current = false;
      setEstado("pronto");
    },
    [router],
  );

  useEffect(() => {
    if (
      inicial.desforra_hoje.id &&
      inicial.desforra_hoje.status === "em_andamento" &&
      !retomouRef.current
    ) {
      retomouRef.current = true;
      void abrir("retomar");
    }
  }, [abrir, inicial.desforra_hoje.id, inicial.desforra_hoje.status]);

  const desforraId = payload?.desforra.id ?? null;

  useEffect(() => {
    if (estado !== "pronto" || !desforraId) return;
    const timer = setInterval(() => {
      setTempoRestante((atual) => (atual === null ? null : Math.max(0, atual - 1)));
    }, 1000);
    return () => clearInterval(timer);
  }, [desforraId, estado]);

  const finalizar = useCallback(async () => {
    if (!payload || fechandoRef.current) return;
    fechandoRef.current = true;
    setFinalizando(true);
    setErroFinalizar("");

    const supabase = createClient();
    const { error } = await supabase.rpc("finalizar_desforra", {
      p_desforra_id: payload.desforra.id,
    });

    if (error) {
      fechandoRef.current = false;
      setFinalizando(false);
      setErroFinalizar(mensagemDeErro(error, "Não foi possível finalizar a Desforra."));
      return;
    }

    router.replace(`/desforra/resultado?desforra=${payload.desforra.id}`);
    router.refresh();
  }, [payload, router]);

  useEffect(() => {
    if (
      estado === "pronto" &&
      tempoRestante === 0 &&
      payload &&
      payload.desforra.status === "em_andamento" &&
      !autoFinalizouRef.current
    ) {
      autoFinalizouRef.current = true;
      void finalizar();
    }
  }, [estado, finalizar, payload, tempoRestante]);

  if (estado === "carregando") {
    return (
      <div className="flex min-h-[50dvh] flex-col items-center justify-center gap-3 text-center">
        <IconeSpinner className="h-8 w-8 text-blue-700" />
        <p className="text-base font-semibold text-slate-900">Abrindo sua Desforra...</p>
        <p className="text-sm text-slate-600">Retomando o prazo onde você parou.</p>
      </div>
    );
  }

  if (estado === "erro") {
    return (
      <div className="animate-fade-up rounded-3xl bg-white p-6 text-center shadow-sm shadow-slate-200/70">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-rose-50 text-rose-700">
          <IconeX className="h-6 w-6" />
        </span>
        <h1 className="mt-3 text-lg font-bold text-slate-900">Não foi possível carregar a Desforra</h1>
        <p className="mt-2 text-sm text-slate-600">{erroCarga || "Algo deu errado. Tente novamente."}</p>
        <div className="mt-5 grid gap-2.5">
          <button type="button" onClick={() => void abrir("retomar")} className={BOTAO_PRIMARIO}>
            Tentar novamente
          </button>
          <Link href="/hoje" className={BOTAO_SECUNDARIO}>
            Voltar para Hoje
          </Link>
        </div>
      </div>
    );
  }

  if (estado === "inicio") {
    const desforra = inicial.desforra_hoje;
    const tempoSeg = desforra.tempo_por_questao_seg;
    const qtdPrevista = Math.min(5, Math.max(0, desforra.elegiveis));
    const segundosPrevistos = tempoSeg && qtdPrevista > 0 ? tempoSeg * qtdPrevista : null;
    const simuladoFinalizado = inicial.hoje?.status === "finalizado";

    return (
      <div className="animate-fade-up space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Desforra</h1>
            <p className="mt-1 text-sm text-slate-600">
              Opcional, depois do simulado de hoje.
            </p>
          </div>
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue-700">
            <IconeRelogio className="h-5 w-5" />
          </span>
        </div>

        <section className="rounded-3xl bg-white p-5 shadow-sm shadow-slate-200/70">
          <h2 className="text-sm font-bold text-slate-900">Como funciona</h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-700">
            <li>
              Até <strong>5 questões erradas</strong> do simulado de hoje que ainda não foram
              refeitas no Caderno.
            </li>
            <li>
              Prazo único para o bloco:{" "}
              <strong>
                {tempoSeg ? `${tempoSeg} s por questão` : "tempo não informado"}
                {segundosPrevistos ? ` · ${formatarTempo(segundosPrevistos)} para ${qtdPrevista} ${qtdPrevista === 1 ? "questão" : "questões"}` : ""}
              </strong>
              .
            </li>
            <li>
              <strong>{PONTOS_DESFORRA_POR_ACERTO} pontos por acerto</strong>, máximo de 30 por dia.
              Erro ou tempo esgotado não tiram pontos nem ofensiva.
            </li>
            <li>Gabarito só aparece depois que você responde. Acerto conta como recuperação no Caderno.</li>
          </ul>
        </section>

        <section
          role="note"
          className="rounded-2xl bg-amber-50 p-4 text-sm leading-relaxed text-amber-900"
        >
          <p className="font-bold">Atenção antes de começar</p>
          <p className="mt-1">
            Se você refizer uma questão primeiro no Caderno, ela <strong>não entra na Desforra</strong>{" "}
            e <strong>não vale os {PONTOS_DESFORRA_POR_ACERTO} pontos</strong>. Durante a Desforra,
            as questões dela ficam bloqueadas no Caderno até a tentativa terminar.
          </p>
        </section>

        {erroInicio && (
          <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {erroInicio}
          </p>
        )}

        {desforra.disponivel ? (
          <button
            type="button"
            onClick={() => void abrir("inicio")}
            disabled={iniciando}
            className={BOTAO_PRIMARIO}
          >
            {iniciando ? (
              <>
                <IconeSpinner className="h-5 w-5" />
                Preparando Desforra...
              </>
            ) : (
              <>
                Começar Desforra ({qtdPrevista} {qtdPrevista === 1 ? "questão" : "questões"})
                <IconeSetaDireita className="h-5 w-5" />
              </>
            )}
          </button>
        ) : (
          <section className="rounded-3xl bg-white p-5 text-center shadow-sm shadow-slate-200/70">
            <p className="text-sm font-semibold text-slate-900">Desforra indisponível agora</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              {!simuladoFinalizado
                ? "Finalize o simulado de hoje para liberar a Desforra."
                : desforra.elegiveis === 0
                  ? "Não há questões erradas do simulado de hoje disponíveis. As que já foram refeitas hoje no Caderno não entram."
                  : !tempoSeg
                    ? "O tempo da prova ainda não foi configurado para este concurso."
                    : "Volte ao resultado do simulado para acompanhar."}
            </p>
          </section>
        )}

        <div className="grid gap-2.5">
          <Link href="/simulado/resultado" className={BOTAO_SECUNDARIO}>
            Voltar ao resultado do simulado
          </Link>
          <Link href="/hoje" className={BOTAO_SECUNDARIO}>
            Ir para Hoje
          </Link>
        </div>
      </div>
    );
  }

  if (!payload || payload.questoes.length === 0) {
    return (
      <div className="animate-fade-up rounded-3xl bg-white p-6 text-center shadow-sm shadow-slate-200/70">
        <p className="text-sm font-semibold text-slate-900">Não foi possível abrir a Desforra</p>
        <Link href="/hoje" className={`mt-4 ${BOTAO_PRIMARIO}`}>
          Voltar para Hoje
        </Link>
      </div>
    );
  }

  const total = payload.questoes.length;
  const respondidas = payload.questoes.filter((q) => q.resposta !== null).length;
  const questao = payload.questoes[indice] ?? payload.questoes[0];
  const respondida = questao.resposta !== null;
  const todasRespondidas = total > 0 && respondidas === total;
  const semTempo = tempoRestante !== null && tempoRestante <= 0;
  const feedbackDetalhe = respondida
    ? questao.correta === true
      ? `Você marcou ${questao.resposta}. +${PONTOS_DESFORRA_POR_ACERTO} pontos ao finalizar.`
      : `Você marcou ${questao.resposta}. A correta é ${questao.gabarito}.`
    : null;
  const feedbackNota = respondida
    ? questao.correta === true
      ? "Conta como recuperação no Caderno, sem contar de novo na meta."
      : "Erro não tira pontos nem ofensiva. A questão continua no Caderno."
    : null;

  async function responder(letra: string) {
    if (!questao || enviando || respondida || semTempo || finalizando) return;

    setEscolhida(letra);
    setErroResposta("");
    setEnviando(true);

    const supabase = createClient();
    const { data, error } = await supabase.rpc("responder_desforra", {
      p_desforra_questao_id: questao.id,
      p_resposta: letra,
    });
    setEnviando(false);

    if (error) {
      setEscolhida(null);
      const bruto = error.message ?? "";
      if (/tempo da desforra esgotou|desforra já foi finalizada/i.test(bruto)) {
        await finalizar();
        return;
      }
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
    const pendente = payload?.questoes.findIndex((q) => q.resposta === null) ?? -1;
    if (pendente >= 0) setIndice(pendente);
  }

  return (
    <div className="animate-fade-up space-y-5">
      <ProgressoQuestao
        etiqueta="Desforra"
        atual={indice + 1}
        total={total}
        respondidas={respondidas}
        descricao={`Prazo único · ${payload.desforra.tempo_por_questao_seg} s por questão`}
      />

      <div
        className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm font-semibold ${
          semTempo
            ? "bg-rose-50 text-rose-800"
            : tempoRestante !== null && tempoRestante <= 30
              ? "bg-amber-50 text-amber-900"
              : "bg-blue-50 text-blue-800"
        }`}
      >
        <span className="inline-flex items-center gap-2">
          <IconeRelogio className="h-4 w-4" />
          Tempo restante
        </span>
        <span className="tabular-nums" aria-label="Tempo restante da Desforra">
          {tempoRestante === null ? "--:--" : formatarTempo(tempoRestante)}
        </span>
      </div>

      {semTempo && (
        <p role="status" className="rounded-2xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
          Tempo esgotado. Encerrando e preservando os acertos feitos antes do prazo.
        </p>
      )}

      <QuestaoLeitura
        key={questao.id}
        questao={questao}
        enviando={enviando || finalizando || semTempo}
        letraEnviando={escolhida}
        onResponder={(letra) => void responder(letra)}
        erroResposta={erroResposta}
        erroFinalizar={erroFinalizar}
        feedbackDetalhe={feedbackDetalhe}
        feedbackNota={feedbackNota}
      >
        {respondida &&
          (todasRespondidas ? (
            <button
              type="button"
              onClick={() => void finalizar()}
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
          ) : indice < total - 1 ? (
            <button type="button" onClick={avancar} className={BOTAO_PRIMARIO}>
              Próxima questão
              <IconeSetaDireita className="h-5 w-5" />
            </button>
          ) : (
            <button type="button" onClick={avancar} className={BOTAO_PRIMARIO}>
              Responder questões pendentes
              <IconeSetaDireita className="h-5 w-5" />
            </button>
          ))}
      </QuestaoLeitura>

      {semTempo && erroFinalizar && (
        <button
          type="button"
          onClick={() => void finalizar()}
          disabled={finalizando}
          className={BOTAO_PRIMARIO}
        >
          {finalizando ? (
            <>
              <IconeSpinner className="h-5 w-5" />
              Encerrando...
            </>
          ) : (
            "Tentar encerrar novamente"
          )}
        </button>
      )}
    </div>
  );
}

"use client";

import type { ReactNode } from "react";
import { ExplicacaoQuestaoBloco } from "@/components/explicacao-questao";
import type { Alternativa, ExplicacaoQuestao } from "@/lib/types";
import { IconeCheck, IconeRelogio, IconeSpinner, IconeX } from "./icons";

export type QuestaoLeituraDados = {
  id: string;
  materia: string;
  assunto: string;
  banca: string;
  ano: number;
  is_teste: boolean;
  enunciado: string;
  texto_apoio: string | null;
  imagem_url: string | null;
  alternativas: Alternativa[];
  resposta: string | null;
  correta: boolean | null;
  gabarito: string | null;
  explicacao?: ExplicacaoQuestao | null;
};

type Props = {
  questao: QuestaoLeituraDados;
  enviando: boolean;
  letraEnviando?: string | null;
  onResponder: (letra: string) => void;
  erroResposta?: string;
  erroFinalizar?: string;
  chipsExtras?: ReactNode;
  revelarResultado?: boolean;
  /** Deixa as bolinhas das alternativas em amarelo (usado no Desafio rápido). */
  letraAmarela?: boolean;
  feedbackTitulo?: string;
  feedbackDetalhe?: string | null;
  feedbackNota?: string | null;
  children?: ReactNode;
};

export function paragrafosDoTexto(texto: string | null): string[] {
  if (!texto) return [];
  const normalizado = texto.replace(/\r\n/g, "\n").trim();
  if (!normalizado) return [];
  const blocos = normalizado
    .split(/\n\s*\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (blocos.length > 1) return blocos;
  return normalizado
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function classesAlternativa(
  questao: QuestaoLeituraDados,
  letra: string,
  enviando: boolean,
  escolhida: string | null,
  revelarResultado: boolean,
): string {
  const base =
    "flex min-h-14 w-full items-start gap-3 rounded-2xl border p-4 text-left text-base leading-snug transition active:scale-[0.995] disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a77b18]";
  const respondida = questao.resposta !== null;

  if (respondida) {
    if (!revelarResultado) {
      if (letra === questao.resposta) {
        return `${base} border-[#c79a2e] bg-[#f6ecd4] text-[#0b1220]`;
      }
      return `${base} border-transparent bg-[#f4eee2] text-[#7e8798]`;
    }
    if (letra === questao.gabarito) return `${base} border-emerald-300 bg-emerald-50 text-emerald-950`;
    if (letra === questao.resposta && questao.correta === false) {
      return `${base} border-rose-300 bg-rose-50 text-rose-950`;
    }
    return `${base} border-transparent bg-[#f4eee2] text-[#7e8798]`;
  }
  if (enviando && escolhida === letra) {
    return `${base} border-[#c79a2e] bg-[#f6ecd4] text-[#0b1220]`;
  }
  return `${base} border-[#e7dfd0] bg-[#fffdf8] text-[#0b1220] hover:border-[#d8b251] hover:bg-[#fbf5e6]`;
}

function classesLetra(
  questao: QuestaoLeituraDados,
  letra: string,
  enviando: boolean,
  escolhida: string | null,
  revelarResultado: boolean,
  letraAmarela: boolean,
): string {
  const base = "grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold";
  const respondida = questao.resposta !== null;

  if (respondida) {
    if (!revelarResultado) {
      if (letra === questao.resposta) return `${base} bg-[#08101f] text-[#e4b94f]`;
      return `${base} bg-[#e6ddcb] text-[#667085]`;
    }
    if (letra === questao.gabarito) return `${base} bg-emerald-700 text-white`;
    if (letra === questao.resposta && questao.correta === false) return `${base} bg-rose-600 text-white`;
    return `${base} bg-[#e6ddcb] text-[#667085]`;
  }
  if (enviando && escolhida === letra) {
    return letraAmarela
      ? `${base} bg-[#e4b94f] text-[#08101f]`
      : `${base} bg-[#e4b94f] text-[#0b1220]`;
  }
  if (letraAmarela) return `${base} bg-[#ffd21f] text-[#08101f]`;
  return `${base} bg-[#f0e7d6] text-[#0b1220]`;
}

/** Cartão de leitura da questão, compartilhado por simulado, sprint, desforra e caderno. */
export function QuestaoLeitura({
  questao,
  enviando,
  letraEnviando = null,
  onResponder,
  erroResposta,
  erroFinalizar,
  chipsExtras,
  revelarResultado = true,
  letraAmarela = false,
  feedbackTitulo,
  feedbackDetalhe,
  feedbackNota,
  children,
}: Props) {
  const respondida = questao.resposta !== null;
  const acertou = questao.correta === true;
  const paragrafos = paragrafosDoTexto(questao.texto_apoio);

  return (
    <article className="animate-fade-up rounded-[28px] bg-[#fffdf8] p-5 shadow-sm shadow-slate-200/60">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-full bg-[#08101f] px-2.5 py-1 font-semibold text-[#e4b94f]">
          {questao.materia}
        </span>
        <span className="rounded-full bg-[#efe7d7] px-2.5 py-1 font-medium text-[#384357]">
          {questao.banca} · {questao.ano}
        </span>
        {questao.is_teste && questao.banca.toLocaleLowerCase("pt-BR") !== "teste" && (
          <span
            className="rounded-full bg-[#efe7d7] px-2.5 py-1 font-semibold text-[#384357]"
            title="Questão fictícia, usada só para testar o app"
          >
            Teste
          </span>
        )}
        {chipsExtras}
      </div>
      <p className="mt-2 text-xs font-medium text-[#667085]">{questao.assunto}</p>

      {paragrafos.length > 0 && (
        <section aria-label="Texto de apoio" className="mt-4 rounded-2xl bg-[#f4eee2] p-4">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7e8798]">
            Texto de apoio
          </p>
          <div className="mt-2 space-y-3">
            {paragrafos.map((paragrafo, indice) => (
              <p key={indice} className="text-[15px] leading-7 text-[#263247]">
                {paragrafo}
              </p>
            ))}
          </div>
        </section>
      )}

      {questao.imagem_url && (
        // eslint-disable-next-line @next/next/no-img-element -- imagem da questão vem do banco como data URI/URL externa
        <img
          src={questao.imagem_url}
          alt="Figura da questão"
          className="mt-4 w-full rounded-2xl bg-[#f4eee2]"
        />
      )}

      <h1 className="mt-4 text-lg font-bold leading-relaxed text-[#0b1220]">{questao.enunciado}</h1>

      <div className="mt-4 space-y-3" role="group" aria-label="Alternativas">
        {questao.alternativas.map((alt) => {
          const mostrarCheck =
            revelarResultado && respondida && alt.letra === questao.gabarito;
          const mostrarX =
            revelarResultado &&
            respondida &&
            alt.letra === questao.resposta &&
            questao.correta === false;
          return (
            <button
              key={alt.letra}
              type="button"
              disabled={enviando || respondida}
              aria-pressed={respondida ? alt.letra === questao.resposta : undefined}
              onClick={() => onResponder(alt.letra)}
              className={classesAlternativa(
                questao,
                alt.letra,
                enviando,
                letraEnviando,
                revelarResultado,
              )}
            >
              <span
                className={classesLetra(
                  questao,
                  alt.letra,
                  enviando,
                  letraEnviando,
                  revelarResultado,
                  letraAmarela,
                )}
              >
                {mostrarCheck ? (
                  <IconeCheck className="h-5 w-5" />
                ) : mostrarX ? (
                  <IconeX className="h-5 w-5" />
                ) : (
                  alt.letra
                )}
              </span>
              <span className="flex-1 pt-1">{alt.texto}</span>
            </button>
          );
        })}
      </div>

      {enviando && (
        <p className="mt-3 flex items-center gap-2 text-sm text-[#667085]" role="status">
          <IconeSpinner className="h-4 w-4" />
          Corrigindo...
        </p>
      )}

      {erroResposta && (
        <p
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <IconeX className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{erroResposta}</span>
        </p>
      )}

      {respondida &&
        (revelarResultado ? (
          <div
            role="status"
            className={`mt-4 rounded-2xl p-4 ${acertou ? "bg-emerald-50" : "bg-rose-50"}`}
          >
            <p
              className={`flex items-center gap-2 text-sm font-bold ${
                acertou ? "text-emerald-800" : "text-rose-800"
              }`}
            >
              <span
                className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-white ${
                  acertou ? "bg-emerald-700" : "bg-rose-600"
                }`}
              >
                {acertou ? <IconeCheck className="h-4 w-4" /> : <IconeX className="h-4 w-4" />}
              </span>
              {feedbackTitulo ?? (acertou ? "Resposta correta!" : "Resposta incorreta")}
            </p>
            {feedbackDetalhe && (
              <p className="mt-2 text-sm leading-relaxed text-[#263247]">{feedbackDetalhe}</p>
            )}
            {feedbackNota && (
              <p className="mt-1.5 text-xs leading-relaxed text-[#5a6578]">{feedbackNota}</p>
            )}
          </div>
        ) : (
          <div role="status" className="mt-4 rounded-2xl bg-[#f4eee2] p-4">
            <p className="flex items-center gap-2 text-sm font-bold text-[#0b1220]">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#08101f] text-[#e4b94f]">
                <IconeCheck className="h-4 w-4" />
              </span>
              {feedbackTitulo ?? "Resposta salva"}
            </p>
            {feedbackDetalhe && (
              <p className="mt-2 text-sm leading-relaxed text-[#263247]">{feedbackDetalhe}</p>
            )}
            {feedbackNota && (
              <p className="mt-1.5 text-xs leading-relaxed text-[#5a6578]">{feedbackNota}</p>
            )}
          </div>
        ))}

      {respondida && revelarResultado && questao.explicacao && (
        <ExplicacaoQuestaoBloco explicacao={questao.explicacao} className="mt-4" />
      )}

      {erroFinalizar && (
        <p
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <IconeX className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{erroFinalizar}</span>
        </p>
      )}

      {children ? <div className="mt-5">{children}</div> : null}
    </article>
  );
}

type ProgressoQuestaoProps = {
  etiqueta: string;
  atual: number;
  total: number;
  respondidas: number;
  descricao?: string | null;
  simples?: boolean;
};

/** Cabeçalho de progresso dos treinos de questão. */
export function ProgressoQuestao({
  etiqueta,
  atual,
  total,
  respondidas,
  descricao,
  simples = false,
}: ProgressoQuestaoProps) {
  const percentual = total > 0 ? Math.min(100, (respondidas / total) * 100) : 0;
  if (simples) {
    return (
      <section className="rounded-[28px] bg-[#fffdf8] p-4 shadow-sm shadow-slate-200/60">
        <p className="text-sm font-bold tabular-nums text-[#0b1220]">
          Questão {atual} de {total}
        </p>
        <div
          className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#efe7d7]"
          role="progressbar"
          aria-label="Progresso do desafio rápido"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={respondidas}
        >
          <div
            className="h-full rounded-full bg-[#e4b94f] transition-all duration-300"
            style={{ width: `${percentual}%` }}
          />
        </div>
      </section>
    );
  }
  return (
    <section className="rounded-[28px] bg-[#fffdf8] p-4 shadow-sm shadow-slate-200/60">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#a77b18]">
            {etiqueta}
          </p>
          <p className="mt-1 text-sm font-bold tabular-nums text-[#0b1220]">
            Questão {atual} <span className="font-medium text-[#667085]">de {total}</span>
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#08101f] px-3 py-1.5 text-xs font-bold tabular-nums text-[#e4b94f]">
          <IconeRelogio className="h-4 w-4" />
          {respondidas}/{total}
        </span>
      </div>
      <div
        className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#efe7d7]"
        role="progressbar"
        aria-label={`Progresso do ${etiqueta.toLocaleLowerCase("pt-BR")}`}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={respondidas}
      >
        <div
          className="h-full rounded-full bg-[#e4b94f] transition-all duration-300"
          style={{ width: `${percentual}%` }}
        />
      </div>
      {descricao && <p className="mt-2 text-xs font-medium text-[#667085]">{descricao}</p>}
    </section>
  );
}

"use client";

import type { ReactNode } from "react";
import type { Alternativa } from "@/lib/types";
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
};

type Props = {
  questao: QuestaoLeituraDados;
  enviando: boolean;
  letraEnviando?: string | null;
  onResponder: (letra: string) => void;
  erroResposta?: string;
  erroFinalizar?: string;
  chipsExtras?: ReactNode;
  feedbackTitulo?: string;
  feedbackDetalhe?: string | null;
  feedbackNota?: string | null;
  children?: ReactNode;
};

/** Divide o texto de apoio em parágrafos legíveis, aceitando linhas em branco ou quebras simples. */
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
): string {
  const base =
    "flex min-h-14 w-full items-start gap-3 rounded-2xl border p-4 text-left text-base leading-snug transition active:scale-[0.995] disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
  const respondida = questao.resposta !== null;

  if (respondida) {
    if (letra === questao.gabarito) return `${base} border-emerald-300 bg-emerald-50 text-emerald-950`;
    if (letra === questao.resposta && questao.correta === false) {
      return `${base} border-rose-300 bg-rose-50 text-rose-950`;
    }
    return `${base} border-transparent bg-slate-50 text-slate-500`;
  }
  if (enviando && escolhida === letra) {
    return `${base} border-blue-600 bg-blue-50 text-slate-900`;
  }
  return `${base} border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/40`;
}

function classesLetra(
  questao: QuestaoLeituraDados,
  letra: string,
  enviando: boolean,
  escolhida: string | null,
): string {
  const base = "grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold";
  const respondida = questao.resposta !== null;

  if (respondida) {
    if (letra === questao.gabarito) return `${base} bg-emerald-700 text-white`;
    if (letra === questao.resposta && questao.correta === false) return `${base} bg-rose-600 text-white`;
    return `${base} bg-slate-200 text-slate-600`;
  }
  if (enviando && escolhida === letra) return `${base} bg-blue-700 text-white`;
  return `${base} bg-slate-100 text-slate-700`;
}

/**
 * Cartão de leitura da questão, compartilhado por simulado, sprint e caderno.
 * O texto de apoio vira parágrafos, as alternativas têm alvo grande e a correção
 * combina cor (verde/vermelho) com ícone de check/X.
 */
export function QuestaoLeitura({
  questao,
  enviando,
  letraEnviando = null,
  onResponder,
  erroResposta,
  erroFinalizar,
  chipsExtras,
  feedbackTitulo,
  feedbackDetalhe,
  feedbackNota,
  children,
}: Props) {
  const respondida = questao.resposta !== null;
  const acertou = questao.correta === true;
  const paragrafos = paragrafosDoTexto(questao.texto_apoio);

  return (
    <article className="animate-fade-up rounded-3xl bg-white p-5 shadow-sm shadow-slate-200/70">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-blue-700">
          {questao.materia}
        </span>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
          {questao.banca} · {questao.ano}
        </span>
        {questao.is_teste && (
          <span
            className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-700"
            title="Questão fictícia, usada só para testar o app"
          >
            Teste
          </span>
        )}
        {chipsExtras}
      </div>
      <p className="mt-2 text-xs font-medium text-slate-600">{questao.assunto}</p>

      {paragrafos.length > 0 && (
        <section aria-label="Texto de apoio" className="mt-4 rounded-2xl bg-slate-50 p-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-600">
            Texto de apoio
          </p>
          <div className="mt-2 space-y-3">
            {paragrafos.map((paragrafo, indice) => (
              <p key={indice} className="text-[15px] leading-7 text-slate-800">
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
          className="mt-4 w-full rounded-2xl bg-slate-50"
        />
      )}

      <h1 className="mt-4 text-lg font-bold leading-relaxed text-slate-900">{questao.enunciado}</h1>

      <div className="mt-4 space-y-3" role="group" aria-label="Alternativas">
        {questao.alternativas.map((alt) => {
          const mostrarCheck = respondida && alt.letra === questao.gabarito;
          const mostrarX =
            respondida && alt.letra === questao.resposta && questao.correta === false;
          return (
            <button
              key={alt.letra}
              type="button"
              disabled={enviando || respondida}
              aria-pressed={respondida ? alt.letra === questao.resposta : undefined}
              onClick={() => onResponder(alt.letra)}
              className={classesAlternativa(questao, alt.letra, enviando, letraEnviando)}
            >
              <span className={classesLetra(questao, alt.letra, enviando, letraEnviando)}>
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
        <p className="mt-3 flex items-center gap-2 text-sm text-slate-600" role="status">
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

      {respondida && (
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
            <p className="mt-2 text-sm leading-relaxed text-slate-800">{feedbackDetalhe}</p>
          )}
          {feedbackNota && (
            <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{feedbackNota}</p>
          )}
        </div>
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
};

/** Cabeçalho de progresso dos treinos de questão (simulado e sprint). */
export function ProgressoQuestao({
  etiqueta,
  atual,
  total,
  respondidas,
  descricao,
}: ProgressoQuestaoProps) {
  const percentual = total > 0 ? Math.min(100, (respondidas / total) * 100) : 0;
  return (
    <section className="rounded-3xl bg-white p-4 shadow-sm shadow-slate-200/70">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">{etiqueta}</p>
          <p className="mt-1 text-sm font-semibold tabular-nums text-slate-900">
            Questão {atual} <span className="font-medium text-slate-600">de {total}</span>
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold tabular-nums text-blue-700">
          <IconeRelogio className="h-4 w-4" />
          {respondidas}/{total}
        </span>
      </div>
      <div
        className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-label={`Progresso do ${etiqueta.toLocaleLowerCase("pt-BR")}`}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={respondidas}
      >
        <div
          className="h-full rounded-full bg-blue-600 transition-all duration-300"
          style={{ width: `${percentual}%` }}
        />
      </div>
      {descricao && <p className="mt-2 text-xs font-medium text-slate-600">{descricao}</p>}
    </section>
  );
}

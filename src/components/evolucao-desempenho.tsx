"use client";

import { useMemo, useState } from "react";
import {
  descreverPeriodo,
  rotuloPeriodoCurto,
  type TipoPeriodo,
} from "@/lib/desempenho";
import type { DesempenhoPeriodo } from "@/lib/types";

const LARGURA = 340;
const ALTURA = 188;
const TOPO = 18;
const DIREITA = 12;
const FUNDO = 34;
const ESQUERDA = 34;

function PontoGrafico({
  x,
  y,
  percentual,
  destaque,
}: {
  x: number;
  y: number;
  percentual: number;
  destaque: boolean;
}) {
  return (
    <g>
      {destaque && (
        <circle cx={x} cy={y} r={7} fill="#e4b94f" opacity={0.28} />
      )}
      <circle
        cx={x}
        cy={y}
        r={destaque ? 4.2 : 3.4}
        fill={destaque ? "#08101f" : "#fffdf8"}
        stroke={destaque ? "#08101f" : "#a77b18"}
        strokeWidth={2}
      />
      <title>{`${percentual}% de acertos`}</title>
    </g>
  );
}

/** Gráfico de linha responsivo com alternância entre 8 semanas e 6 meses. */
export function EvolucaoDesempenho({
  semanal,
  mensal,
}: {
  semanal: DesempenhoPeriodo[];
  mensal: DesempenhoPeriodo[];
}) {
  const [tipo, setTipo] = useState<TipoPeriodo>("semanal");
  const dados = tipo === "semanal" ? semanal : mensal;

  const larguraInterna = LARGURA - ESQUERDA - DIREITA;
  const alturaInterna = ALTURA - TOPO - FUNDO;

  const anos = useMemo(() => {
    const passo = dados.length > 1 ? larguraInterna / (dados.length - 1) : 0;
    return dados.map((_, indice) => (dados.length === 1 ? ESQUERDA + larguraInterna / 2 : ESQUERDA + indice * passo));
  }, [dados, larguraInterna]);

  const yDe = (percentual: number) => TOPO + alturaInterna - (percentual / 100) * alturaInterna;

  const pontos = dados
    .map((periodo, indice) =>
      periodo.total > 0 && periodo.percentual !== null
        ? {
            indice,
            x: anos[indice],
            y: yDe(periodo.percentual),
            percentual: periodo.percentual,
            periodo,
          }
        : null,
    )
    .filter((p): p is NonNullable<typeof p> => p !== null);

  const linha = pontos.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const comDados = dados.filter((p) => p.total > 0 && p.percentual !== null);
  const ultimo = comDados[comDados.length - 1] ?? null;
  const melhor = [...comDados].sort((a, b) => (b.percentual ?? 0) - (a.percentual ?? 0))[0] ?? null;
  const descricaoGrafico = comDados
    .map((p) => `${descreverPeriodo(p, tipo)}: ${p.percentual}% (${p.acertos} de ${p.total})`)
    .join("; ");

  return (
    <div>
      <div
        role="group"
        aria-label="Período do gráfico"
        className="inline-flex rounded-full bg-slate-100 p-1"
      >
        {(
          [
            ["semanal", "8 semanas"],
            ["mensal", "6 meses"],
          ] as const
        ).map(([valor, rotulo]) => {
          const ativo = tipo === valor;
          return (
            <button
              key={valor}
              type="button"
              aria-pressed={ativo}
              onClick={() => setTipo(valor)}
              className={`min-h-9 rounded-full px-3.5 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                ativo ? "bg-blue-700 text-white shadow-sm shadow-blue-700/20" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {rotulo}
            </button>
          );
        })}
      </div>

      {comDados.length === 0 ? (
        <p className="mt-3 rounded-2xl bg-slate-50 px-4 py-5 text-center text-sm leading-relaxed text-slate-600">
          Ainda não há respostas {tipo === "semanal" ? "nas últimas 8 semanas" : "nos últimos 6 meses"}.
          Seus resultados aparecerão aqui conforme você fizer simulados e treinos.
        </p>
      ) : (
        <>
          <div className="mt-3 rounded-2xl bg-slate-50 px-2 pb-1 pt-2">
            <svg
              viewBox={`0 0 ${LARGURA} ${ALTURA}`}
              className="h-auto w-full overflow-visible"
              role="img"
              aria-label={`Evolução do percentual de acertos por ${tipo === "semanal" ? "semana" : "mês"}. ${descricaoGrafico}`}
            >
              <title>Evolução do aproveitamento</title>
              <desc>{descricaoGrafico}</desc>

              {[0, 50, 100].map((valor) => (
                <g key={valor}>
                  <line
                    x1={ESQUERDA}
                    x2={LARGURA - DIREITA}
                    y1={yDe(valor)}
                    y2={yDe(valor)}
                    stroke="#e6ddcb"
                    strokeWidth={1}
                    strokeDasharray={valor === 0 ? undefined : "3 4"}
                  />
                  <text
                    x={ESQUERDA - 7}
                    y={yDe(valor) + 3.5}
                    textAnchor="end"
                    fontSize="10"
                    fontWeight="600"
                    fill="#667085"
                  >
                    {valor}%
                  </text>
                </g>
              ))}

              {pontos.length > 1 && (
                <polyline
                  points={linha}
                  fill="none"
                  stroke="#a77b18"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {pontos.map((ponto) => (
                <PontoGrafico
                  key={`${tipo}-${ponto.indice}`}
                  x={ponto.x}
                  y={ponto.y}
                  percentual={ponto.percentual}
                  destaque={ponto.indice === pontos[pontos.length - 1]?.indice}
                />
              ))}

              {dados.map((periodo, indice) => (
                <text
                  key={`rotulo-${periodo.inicio}`}
                  x={anos[indice]}
                  y={ALTURA - 11}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="600"
                  fill="#667085"
                >
                  {rotuloPeriodoCurto(periodo.inicio, tipo)}
                </text>
              ))}
            </svg>
          </div>

          <dl className="mt-3 grid grid-cols-2 gap-2">
            {ultimo && (
              <div className="rounded-2xl border border-[#e6ddcb] bg-white px-3 py-2.5">
                <dt className="text-[11px] font-semibold leading-snug text-slate-600">
                  Último período com respostas
                </dt>
                <dd className="mt-1 text-lg font-extrabold tabular-nums text-slate-900">
                  {ultimo.percentual}%
                </dd>
                <dd className="text-[11px] leading-snug text-slate-600">
                  {descreverPeriodo(ultimo, tipo)} · {ultimo.acertos} de {ultimo.total} acertos
                </dd>
              </div>
            )}
            {melhor && (
              <div className="rounded-2xl border border-[#e6ddcb] bg-white px-3 py-2.5">
                <dt className="text-[11px] font-semibold leading-snug text-slate-600">
                  Melhor período
                </dt>
                <dd className="mt-1 text-lg font-extrabold tabular-nums text-slate-900">
                  {melhor.percentual}%
                </dd>
                <dd className="text-[11px] leading-snug text-slate-600">
                  {descreverPeriodo(melhor, tipo)} · {melhor.acertos} de {melhor.total} acertos
                </dd>
              </div>
            )}
          </dl>
        </>
      )}
    </div>
  );
}

import Link from "next/link";
import { EvolucaoDesempenho } from "@/components/evolucao-desempenho";
import { IconeCheck, IconeSetaDireita } from "@/components/icons";
import { mensagemRecomendacao } from "@/lib/desempenho";
import { corDaBarra } from "@/lib/format";
import type {
  DesempenhoAssunto,
  DesempenhoComparativo,
  DesempenhoMateriaDetalhe,
  DesempenhoPeriodo,
  DesempenhoRecomendacao,
} from "@/lib/types";

export function BlocoEvolucao({
  semanal,
  mensal,
}: {
  semanal: DesempenhoPeriodo[];
  mensal: DesempenhoPeriodo[];
}) {
  return (
    <section
      aria-labelledby="titulo-evolucao-desempenho"
      className="rounded-3xl bg-white p-5 shadow-sm shadow-slate-200/70"
    >
      <h2
        id="titulo-evolucao-desempenho"
        className="text-base font-extrabold tracking-tight text-slate-900"
      >
        Evolução do aproveitamento
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">
        Percentual de acertos por semana ou por mês, considerando suas respostas em simulados e
        treinos.
      </p>
      <div className="mt-4">
        <EvolucaoDesempenho semanal={semanal} mensal={mensal} />
      </div>
    </section>
  );
}

function CartaoComparativo({
  titulo,
  subtitulo,
  comparativo,
}: {
  titulo: string;
  subtitulo: string;
  comparativo: DesempenhoComparativo;
}) {
  const { atual, anterior, variacao_pp: variacao } = comparativo;
  const semAtual = atual.total === 0 || atual.percentual === null;
  const corVariacao =
    variacao === null || variacao === 0
      ? "bg-slate-100 text-slate-700"
      : variacao > 0
        ? "bg-emerald-50 text-emerald-700"
        : "bg-rose-50 text-rose-700";

  return (
    <article className="rounded-2xl border border-[#e6ddcb] bg-[#fffdf8] p-4">
      <p className="text-sm font-extrabold text-slate-900">{titulo}</p>
      <p className="mt-0.5 text-[11px] leading-snug text-slate-600">{subtitulo}</p>

      {semAtual ? (
        <p className="mt-3 text-sm font-semibold text-slate-800">Sem respostas no período</p>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
            <p className="text-3xl font-extrabold leading-none tabular-nums tracking-[-0.03em] text-slate-900">
              {atual.percentual}%
            </p>
            {variacao !== null && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${corVariacao}`}
              >
                <span aria-hidden="true">
                  {variacao > 0 ? "↑" : variacao < 0 ? "↓" : "→"}
                </span>
                {variacao > 0 ? "+" : ""}
                {variacao} p.p.
                <span className="sr-only"> em relação ao período anterior</span>
              </span>
            )}
          </div>
          <p className="mt-1.5 text-xs text-slate-600">
            {atual.acertos} de {atual.total} acertos no período atual
          </p>
        </>
      )}

      <div className="mt-3 border-t border-slate-100 pt-2.5 text-xs leading-relaxed text-slate-600">
        {anterior.total > 0 && anterior.percentual !== null ? (
          <>
            Período anterior:{" "}
            <strong className="font-bold text-slate-800">{anterior.percentual}%</strong> (
            {anterior.acertos} de {anterior.total})
          </>
        ) : (
          "Sem respostas no período anterior para comparar."
        )}
      </div>
    </article>
  );
}

export function BlocoComparativos({
  comparativo7d,
  comparativo30d,
}: {
  comparativo7d: DesempenhoComparativo;
  comparativo30d: DesempenhoComparativo;
}) {
  return (
    <section aria-labelledby="titulo-comparativos">
      <h2
        id="titulo-comparativos"
        className="text-base font-extrabold tracking-tight text-slate-900"
      >
        Comparativo de desempenho
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">
        Janelas móveis: cada período é comparado aos mesmos dias imediatamente anteriores.
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <CartaoComparativo
          titulo="Últimos 7 dias"
          subtitulo="Comparado aos 7 dias anteriores"
          comparativo={comparativo7d}
        />
        <CartaoComparativo
          titulo="Últimos 30 dias"
          subtitulo="Comparado aos 30 dias anteriores"
          comparativo={comparativo30d}
        />
      </div>
    </section>
  );
}

export function ListaMaterias({
  materias,
  titulo = "Acertos por matéria",
  descricao,
}: {
  materias: DesempenhoMateriaDetalhe[];
  titulo?: string;
  descricao?: string;
}) {
  const id = titulo.toLocaleLowerCase("pt-BR").replace(/[^a-z0-9]+/g, "-");
  return (
    <section aria-labelledby={`titulo-${id}`}>
      <h2 id={`titulo-${id}`} className="text-base font-extrabold tracking-tight text-slate-900">
        {titulo}
      </h2>
      {descricao && <p className="mt-1 text-xs leading-relaxed text-slate-600">{descricao}</p>}

      {materias.length === 0 ? (
        <div className="mt-3 rounded-3xl bg-white p-6 text-center shadow-sm shadow-slate-200/70">
          <p className="text-sm font-semibold text-slate-900">Ainda não há dados por matéria</p>
          <p className="mt-1 text-sm text-slate-600">
            Faça o simulado de hoje ou um Treino livre para começar a acompanhar seu desempenho.
          </p>
        </div>
      ) : (
        <div className="mt-3 space-y-5 rounded-3xl bg-white p-5 shadow-sm shadow-slate-200/70">
          {materias.map((m) => (
            <div key={m.materia_id ?? m.materia}>
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm font-semibold text-slate-800">{m.materia}</p>
                <p className="shrink-0 text-xs tabular-nums text-slate-600">
                  <span className="font-bold text-slate-900">
                    {m.acertos}/{m.total}
                  </span>{" "}
                  · {m.percentual}%
                </p>
              </div>
              <div
                className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-label={`${m.materia}: ${m.percentual}% de acertos`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={m.percentual}
              >
                <div
                  className={`h-full rounded-full ${corDaBarra(m.percentual)}`}
                  style={{ width: `${m.percentual}%` }}
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-600">
                {m.erros} {m.erros === 1 ? "erro" : "erros"} em {m.total}{" "}
                {m.total === 1 ? "questão" : "questões"}
                {m.abaixo_da_media ? " · abaixo da sua média geral" : ""}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function BlocoMateriasDificeis({
  materias,
}: {
  materias: DesempenhoMateriaDetalhe[];
}) {
  const destaques = materias.slice(0, 3);
  return (
    <section
      aria-labelledby="titulo-materias-dificeis"
      className="rounded-3xl bg-white p-5 shadow-sm shadow-slate-200/70"
    >
      <h2
        id="titulo-materias-dificeis"
        className="text-base font-extrabold tracking-tight text-slate-900"
      >
        Matérias com maior dificuldade
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">
        Identificadas automaticamente pelo menor aproveitamento. Priorize as que também estão
        abaixo da sua média geral.
      </p>

      {destaques.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-4 text-sm leading-relaxed text-slate-600">
          Ainda não há respostas suficientes para apontar dificuldades por matéria.
        </p>
      ) : (
        <ol className="mt-4 space-y-4">
          {destaques.map((m, indice) => (
            <li key={m.materia_id ?? m.materia}>
              <div className="flex items-start gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-extrabold text-slate-700">
                  {indice + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <p className="text-sm font-bold text-slate-900">{m.materia}</p>
                    <p className="shrink-0 text-sm font-extrabold tabular-nums text-slate-900">
                      {m.percentual}%
                    </p>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    {m.abaixo_da_media && (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                        Abaixo da sua média
                      </span>
                    )}
                    <span className="text-xs text-slate-600">
                      {m.erros} {m.erros === 1 ? "erro" : "erros"} em {m.total}{" "}
                      {m.total === 1 ? "questão" : "questões"}
                    </span>
                  </div>
                  <div
                    className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100"
                    role="progressbar"
                    aria-label={`${m.materia}: ${m.percentual}% de acertos`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={m.percentual}
                  >
                    <div
                      className={`h-full rounded-full ${corDaBarra(m.percentual)}`}
                      style={{ width: `${m.percentual}%` }}
                    />
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function BlocoAssuntosDificeis({
  assuntos,
  titulo = "Assuntos em que você mais erra",
  descricao = "Assuntos ordenados por menor percentual de acerto e maior quantidade de erros.",
}: {
  assuntos: DesempenhoAssunto[];
  titulo?: string;
  descricao?: string;
}) {
  const id = titulo.toLocaleLowerCase("pt-BR").replace(/[^a-z0-9]+/g, "-");
  return (
    <section
      aria-labelledby={`titulo-${id}`}
      className="rounded-3xl bg-white p-5 shadow-sm shadow-slate-200/70"
    >
      <h2
        id={`titulo-${id}`}
        className="text-base font-extrabold tracking-tight text-slate-900"
      >
        {titulo}
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">{descricao}</p>

      {assuntos.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-4 text-sm leading-relaxed text-slate-600">
          Nenhum assunto com erros registrados no seu histórico até agora.
        </p>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {assuntos.map((a) => (
            <li
              key={`${a.materia_id}-${a.assunto}`}
              className="rounded-2xl border border-[#f0dfdc] bg-[#fff9f8] p-3.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold leading-snug text-slate-900">{a.assunto}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{a.materia}</p>
                </div>
                <span className="shrink-0 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700">
                  {a.erros} {a.erros === 1 ? "erro" : "erros"}
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-700">
                {a.acertos} de {a.total} acertos · {a.percentual}% de aproveitamento
              </p>
              <div
                className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-label={`${a.assunto}: ${a.percentual}% de acertos`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={a.percentual}
              >
                <div
                  className={`h-full rounded-full ${corDaBarra(a.percentual)}`}
                  style={{ width: `${a.percentual}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function BlocoAssuntosDominados({ assuntos }: { assuntos: DesempenhoAssunto[] }) {
  return (
    <section
      aria-labelledby="titulo-assuntos-dominados"
      className="rounded-3xl bg-white p-5 shadow-sm shadow-slate-200/70"
    >
      <h2
        id="titulo-assuntos-dominados"
        className="text-base font-extrabold tracking-tight text-slate-900"
      >
        Assuntos dominados
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">
        Assuntos com 80% ou mais de acerto e pelo menos 2 questões respondidas.
      </p>

      {assuntos.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-4 text-sm leading-relaxed text-slate-600">
          Nenhum assunto atingiu 80% de acerto com pelo menos 2 questões ainda. Continue treinando
          para construir essa lista.
        </p>
      ) : (
        <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {assuntos.map((a) => (
            <li
              key={`${a.materia_id}-${a.assunto}`}
              className="flex items-start gap-3 rounded-2xl border border-emerald-200/70 bg-emerald-50/70 p-3.5"
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-600 text-white">
                <IconeCheck className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold leading-snug text-slate-900">{a.assunto}</p>
                <p className="mt-0.5 text-xs text-slate-600">{a.materia}</p>
                <p className="mt-1 text-xs font-semibold text-emerald-800">
                  {a.percentual}% · {a.acertos} de {a.total} acertos
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function BlocoRecomendacoes({
  recomendacoes,
}: {
  recomendacoes: DesempenhoRecomendacao[];
}) {
  return (
    <section aria-labelledby="titulo-recomendacoes">
      <h2
        id="titulo-recomendacoes"
        className="text-base font-extrabold tracking-tight text-slate-900"
      >
        O que estudar agora
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">
        Recomendações automáticas geradas a partir dos seus erros e do aproveitamento por
        disciplina.
      </p>

      {recomendacoes.length === 0 ? (
        <div className="mt-3 rounded-3xl bg-white p-5 shadow-sm shadow-slate-200/70">
          <p className="text-sm font-semibold text-slate-900">
            Ainda não há recomendações personalizadas
          </p>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Responda mais questões nos simulados e no Treino livre. Assim que houver dados
            suficientes, os pontos de atenção aparecerão aqui.
          </p>
        </div>
      ) : (
        <ol className="mt-3 space-y-3">
          {recomendacoes.map((rec, indice) => (
            <li
              key={`${rec.materia_id}-${indice}`}
              className="rounded-3xl border border-[#e6ddcb] bg-white p-4 shadow-sm shadow-slate-200/60"
            >
              <div className="flex items-start gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-blue-50 text-sm font-extrabold text-blue-700">
                  {indice + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-relaxed text-slate-800">
                    {mensagemRecomendacao(rec)}
                  </p>
                  {rec.assunto &&
                    rec.assunto_total !== null &&
                    rec.assunto_erros !== null &&
                    rec.assunto_percentual !== null && (
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">
                        Nesse assunto: {rec.assunto_erros}{" "}
                        {rec.assunto_erros === 1 ? "erro" : "erros"} em {rec.assunto_total}{" "}
                        {rec.assunto_total === 1 ? "questão" : "questões"} (
                        {rec.assunto_percentual}% de acerto).
                      </p>
                    )}
                  <Link
                    href="/treino-livre"
                    className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#f3ead6] px-4 text-sm font-bold text-[#7d5c12] transition hover:bg-[#eadfc6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a77b18]"
                  >
                    Reforçar no Treino livre
                    <IconeSetaDireita className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

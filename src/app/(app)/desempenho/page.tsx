import type { Metadata } from "next";
import Link from "next/link";
import { IconeAlvo, IconeCheck, IconeEstrela, IconeFogo, IconeLivro, IconeRelogio } from "@/components/icons";
import { corDaBarra } from "@/lib/format";
import { getDesempenho, getResumo } from "@/lib/queries";

export const metadata: Metadata = { title: "Desempenho" };

export default async function DesempenhoPage() {
  const [resumo, materias] = await Promise.all([getResumo(), getDesempenho()]);

  const aproveitamento =
    resumo.questoes_respondidas > 0
      ? Math.round((100 * resumo.acertos) / resumo.questoes_respondidas)
      : null;

  return (
    <div className="animate-fade-up space-y-5">
      <section>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Desempenho</h1>
        <p className="mt-1 text-sm text-slate-600">Seu progresso somando todos os simulados.</p>
      </section>

      <section aria-label="Resumo geral" className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <IconeEstrela className="h-4 w-4 text-amber-500" />
            Pontos totais
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums leading-none text-slate-900">
            {resumo.pontos_totais}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">Simulados, sprint e bônus de meta</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <IconeAlvo className="h-4 w-4 text-blue-600" />
            Aproveitamento
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums leading-none text-slate-900">
            {aproveitamento === null ? "—" : `${aproveitamento}%`}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {resumo.acertos} de {resumo.questoes_respondidas} questões
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <IconeRelogio className="h-4 w-4 text-sky-600" />
            Simulados
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums leading-none text-slate-900">
            {resumo.simulados_finalizados}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {resumo.simulados_finalizados === 1 ? "finalizado" : "finalizados"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <IconeFogo className="h-4 w-4 text-orange-500" />
            Ofensiva
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums leading-none text-slate-900">
            {resumo.ofensiva.atual}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {resumo.ofensiva.atual === 1 ? "dia seguido" : "dias seguidos"} · recorde {resumo.ofensiva.recorde} ·{" "}
            {resumo.ofensiva.congelamentos}{" "}
            {resumo.ofensiva.congelamentos === 1 ? "congelamento" : "congelamentos"}
          </p>
        </div>

        <Link
          href="/caderno"
          className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-emerald-200 hover:bg-emerald-50/30"
        >
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <IconeLivro className="h-4 w-4 text-emerald-600" />
            Caderno de erros
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums leading-none text-slate-900">
            {resumo.caderno.total}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {resumo.caderno.refeitas_hoje === 1 ? "1 refeita hoje" : `${resumo.caderno.refeitas_hoje} refeitas hoje`}
          </p>
        </Link>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <IconeCheck className="h-4 w-4 text-blue-600" />
            Meta de hoje
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums leading-none text-slate-900">
            {resumo.meta_hoje.respondidas}
            <span className="text-lg font-semibold text-slate-400">/{resumo.meta_hoje.meta}</span>
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {resumo.meta_hoje.batida ? "Meta batida hoje" : "Ainda não batida"}
          </p>
        </div>
      </section>

      <section aria-labelledby="titulo-materias">
        <h2 id="titulo-materias" className="text-base font-bold text-slate-900">
          Acertos por matéria
        </h2>

        {materias.length === 0 ? (
          <div className="mt-2.5 rounded-3xl border border-dashed border-slate-300 bg-white p-6 text-center">
            <p className="text-sm font-semibold text-slate-900">Ainda não há dados por matéria</p>
            <p className="mt-1 text-sm text-slate-600">
              Faça o simulado de hoje para começar a acompanhar seu desempenho.
            </p>
            <Link
              href="/hoje"
              className="mt-4 inline-flex h-11 items-center justify-center rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Ir para Hoje
            </Link>
          </div>
        ) : (
          <div className="mt-2.5 space-y-4 rounded-3xl border border-slate-200 bg-white p-5">
            {materias.map((m) => (
              <div key={m.materia}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-sm font-medium text-slate-800">{m.materia}</p>
                  <p className="shrink-0 text-xs tabular-nums text-slate-500">
                    <span className="font-semibold text-slate-900">
                      {m.acertos}/{m.total}
                    </span>{" "}
                    · {m.percentual}%
                  </p>
                </div>
                <div
                  className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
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
            ))}

            <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                70% ou mais
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                50% a 69%
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                abaixo de 50%
              </span>
            </div>
          </div>
        )}

        <p className="mt-2.5 text-xs leading-relaxed text-slate-500">
          Considera todas as questões respondidas nos simulados diários.
        </p>
      </section>
    </div>
  );
}

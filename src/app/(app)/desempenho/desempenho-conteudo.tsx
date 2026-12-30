import Link from "next/link";
import {
  IconeAlvo,
  IconeCheck,
  IconeEstrela,
  IconeFogo,
  IconeLivro,
  IconeSetaDireita,
} from "@/components/icons";
import { BOTAO_PRIMARIO } from "@/components/ui";
import type { DesempenhoMateria, ResumoUsuario } from "@/lib/types";

export function DesempenhoConteudo({
  resumo,
  materias,
}: {
  resumo: ResumoUsuario;
  materias: DesempenhoMateria[];
}) {
  const aproveitamento =
    resumo.questoes_respondidas > 0
      ? Math.round((100 * resumo.acertos) / resumo.questoes_respondidas)
      : null;
  const meta = resumo.meta_hoje;
  const faltamMeta = Math.max(0, meta.meta - meta.respondidas);
  const percentualMeta = Math.min(100, Math.max(0, meta.percentual));
  const simuladoPendente = resumo.hoje?.status !== "finalizado";

  return (
    <div className="animate-fade-up space-y-6">
      <section>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Desempenho</h1>
        <p className="mt-1 text-sm text-slate-600">Seu progresso nos simulados.</p>
      </section>

      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-blue-800 to-blue-700 p-5 text-white shadow-lg shadow-blue-800/20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10"
        />
        <div className="relative">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-50">
            Aproveitamento geral
          </p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
            <p className="text-4xl font-extrabold leading-none tabular-nums">
              {aproveitamento === null ? "—" : `${aproveitamento}%`}
            </p>
            <p className="pb-1 text-sm text-blue-50">
              {resumo.acertos} de {resumo.questoes_respondidas} questões
            </p>
          </div>
          <div
            className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/20"
            role="progressbar"
            aria-label="Aproveitamento geral"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={aproveitamento ?? 0}
          >
            <div
              className="h-full rounded-full bg-white"
              style={{ width: `${aproveitamento ?? 0}%` }}
            />
          </div>
        </div>
      </section>

      <section aria-label="Resumo geral" className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white p-4 shadow-sm shadow-slate-200/70">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <IconeEstrela className="h-4 w-4 text-blue-700" />
            Pontos
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums leading-none text-slate-900">
            {resumo.pontos_totais}
          </p>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-sm shadow-slate-200/70">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <IconeAlvo className="h-4 w-4 text-blue-700" />
            Simulados
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums leading-none text-slate-900">
            {resumo.simulados_finalizados}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {resumo.simulados_finalizados === 1 ? "finalizado" : "finalizados"}
          </p>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-sm shadow-slate-200/70">
          <div className="flex items-center gap-2 text-xs font-semibold text-orange-700">
            <IconeFogo className="h-4 w-4" />
            Ofensiva
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums leading-none text-slate-900">
            {resumo.ofensiva.atual}{" "}
            <span className="text-sm font-bold text-orange-700">
              {resumo.ofensiva.atual === 1 ? "dia" : "dias"}
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-600">Recorde: {resumo.ofensiva.recorde}</p>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-sm shadow-slate-200/70">
          <div
            className={`flex items-center gap-2 text-xs font-semibold ${
              meta.batida ? "text-emerald-700" : "text-slate-600"
            }`}
          >
            <IconeCheck className="h-4 w-4" />
            Meta de hoje
          </div>
          <p className="mt-2 text-2xl font-extrabold tabular-nums leading-none text-slate-900">
            {meta.respondidas}
            <span className="text-base font-bold text-slate-600">/{meta.meta}</span>
          </p>
          <p
            className={`mt-1 text-xs font-semibold ${
              meta.batida ? "text-emerald-700" : "text-slate-600"
            }`}
          >
            {meta.batida ? "Meta batida" : `Faltam ${faltamMeta}`}
          </p>
          <div
            className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-label="Progresso da meta de hoje"
            aria-valuemin={0}
            aria-valuemax={meta.meta}
            aria-valuenow={Math.min(meta.respondidas, meta.meta)}
          >
            <div
              className={`h-full rounded-full ${meta.batida ? "bg-emerald-500" : "bg-blue-600"}`}
              style={{ width: `${percentualMeta}%` }}
            />
          </div>
        </div>
      </section>

      <Link
        href="/caderno"
        className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm shadow-slate-200/70 transition hover:bg-blue-50/50 active:scale-[0.995] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-700">
          <IconeLivro className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-slate-900">Caderno de erros</p>
          <p className="mt-0.5 text-xs text-slate-600">
            {resumo.caderno.total} {resumo.caderno.total === 1 ? "questão" : "questões"} ·{" "}
            {resumo.caderno.refeitas_hoje} refeitas hoje
          </p>
        </div>
        <IconeSetaDireita className="h-5 w-5 shrink-0 text-slate-500" />
      </Link>

      <section aria-labelledby="titulo-materias">
        <h2 id="titulo-materias" className="text-base font-bold text-slate-900">
          Acertos por matéria
        </h2>

        {materias.length === 0 ? (
          <div className="mt-3 rounded-3xl bg-white p-6 text-center shadow-sm shadow-slate-200/70">
            <p className="text-sm font-semibold text-slate-900">Ainda não há dados por matéria</p>
            <p className="mt-1 text-sm text-slate-600">
              Faça o simulado de hoje para começar a acompanhar seu desempenho.
            </p>
          </div>
        ) : (
          <div className="mt-3 space-y-5 rounded-3xl bg-white p-5 shadow-sm shadow-slate-200/70">
            {materias.map((m) => (
              <div key={m.materia}>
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
                    className="h-full rounded-full bg-blue-600"
                    style={{ width: `${m.percentual}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <Link href={simuladoPendente ? "/simulado" : "/hoje"} className={BOTAO_PRIMARIO}>
        {simuladoPendente ? "Fazer simulado de hoje" : "Ver atividades de hoje"}
        <IconeSetaDireita className="h-5 w-5" />
      </Link>
    </div>
  );
}

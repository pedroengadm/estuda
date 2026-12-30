import Link from "next/link";
import {
  BlocoAssuntosDificeis,
  BlocoComparativos,
  BlocoEvolucao,
  BlocoMateriasDificeis,
  BlocoRecomendacoes,
  ListaMaterias,
} from "@/components/analise-desempenho";
import {
  IconeAlvo,
  IconeCheck,
  IconeEstrela,
  IconeFogo,
  IconeLivro,
  IconeSetaDireita,
} from "@/components/icons";
import { BOTAO_PRIMARIO } from "@/components/ui";
import type { AnaliseDesempenho, ResumoUsuario } from "@/lib/types";

export function DesempenhoConteudo({
  resumo,
  analise,
}: {
  resumo: ResumoUsuario;
  analise: AnaliseDesempenho;
}) {
  const { totais } = analise;
  const respondidas = totais.total;
  const acertos = totais.acertos;
  const erros = totais.erros;
  const aproveitamento = totais.percentual;
  const meta = resumo.meta_hoje;
  const faltamMeta = Math.max(0, meta.meta - meta.respondidas);
  const percentualMeta = Math.min(100, Math.max(0, meta.percentual));
  const simuladoPendente = resumo.hoje?.status !== "finalizado";

  return (
    <div className="animate-fade-up space-y-6">
      <section>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Desempenho</h1>
        <p className="mt-1 text-sm text-slate-600">Seu progresso nos simulados e treinos.</p>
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
              {acertos} de {respondidas} questões respondidas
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

          <dl className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-white/10 p-3 text-center">
            <div>
              <dd className="text-xl font-extrabold leading-none tabular-nums">{respondidas}</dd>
              <dt className="mt-1 text-[11px] font-semibold text-blue-50">respondidas</dt>
            </div>
            <div>
              <dd className="text-xl font-extrabold leading-none tabular-nums">{acertos}</dd>
              <dt className="mt-1 text-[11px] font-semibold text-blue-50">acertos</dt>
            </div>
            <div>
              <dd className="text-xl font-extrabold leading-none tabular-nums">{erros}</dd>
              <dt className="mt-1 text-[11px] font-semibold text-blue-50">erros</dt>
            </div>
          </dl>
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

      {respondidas === 0 ? (
        <section className="rounded-3xl bg-white p-5 shadow-sm shadow-slate-200/70">
          <h2 className="text-base font-extrabold tracking-tight text-slate-900">
            Seu histórico começa agora
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Responda questões no simulado de hoje, no Treino livre ou nos Simulados de estudo para
            liberar gráficos de evolução, comparativos, matérias com dificuldade e recomendações
            personalizadas.
          </p>
        </section>
      ) : (
        <>
          <BlocoEvolucao semanal={analise.semanal} mensal={analise.mensal} />

          <BlocoComparativos
            comparativo7d={analise.comparativo_7d}
            comparativo30d={analise.comparativo_30d}
          />

          <Link
            href="/mais/raio-x"
            className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm shadow-slate-200/70 transition hover:bg-blue-50/50 active:scale-[0.995] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-700">
              <IconeAlvo className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-900">Raio-X PMBA</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                Veja seu nível estimado de preparação, assuntos dominados e o que priorizar.
              </p>
            </div>
            <IconeSetaDireita className="h-5 w-5 shrink-0 text-slate-500" />
          </Link>

          <BlocoMateriasDificeis materias={analise.materias_dificeis} />

          <BlocoAssuntosDificeis assuntos={analise.assuntos_dificeis} />

          <BlocoRecomendacoes recomendacoes={analise.recomendacoes} />

          <ListaMaterias materias={analise.materias} />
        </>
      )}

      <Link href={simuladoPendente ? "/simulado" : "/hoje"} className={BOTAO_PRIMARIO}>
        {simuladoPendente ? "Fazer simulado de hoje" : "Ver atividades de hoje"}
        <IconeSetaDireita className="h-5 w-5" />
      </Link>
    </div>
  );
}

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
import { LinkVoltar } from "@/components/link-voltar";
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
    <div className="mx-auto w-full max-w-[980px] animate-fade-up space-y-6">
      <div>
        <LinkVoltar href="/mais" />
      </div>

      <section>
        <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#ffd21f]">
          Seu progresso
        </p>
        <h1 className="mt-2 text-[30px] font-black leading-none tracking-[-0.04em] text-white">
          Desempenho
        </h1>
        <p className="mt-2 text-sm text-[#9fb0c8]">Seu progresso nos simulados e treinos.</p>
      </section>

      <section className="relative overflow-hidden rounded-[28px] border border-white/10 bg-[#0b1628] p-5 shadow-[0_14px_35px_rgba(0,0,0,0.22)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-14 h-44 w-44 rounded-full bg-[#ffd21f]/10"
        />
        <div className="relative">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#ffd21f]">
            Aproveitamento geral
          </p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
            <p className="text-4xl font-black leading-none tabular-nums text-white">
              {aproveitamento === null ? "—" : `${aproveitamento}%`}
            </p>
            <p className="pb-1 text-sm text-[#cbd5e1]">
              {acertos} de {respondidas} questões respondidas
            </p>
          </div>
          <div
            className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#1b2b43]"
            role="progressbar"
            aria-label="Aproveitamento geral"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={aproveitamento ?? 0}
          >
            <div
              className="h-full rounded-full bg-[#ffd21f]"
              style={{ width: `${aproveitamento ?? 0}%` }}
            />
          </div>

          <dl className="mt-5 grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-[#081322] p-3 text-center">
            <div>
              <dd className="text-xl font-black leading-none tabular-nums text-white">
                {respondidas}
              </dd>
              <dt className="mt-1 text-[11px] font-semibold text-[#9fb0c8]">respondidas</dt>
            </div>
            <div>
              <dd className="text-xl font-black leading-none tabular-nums text-emerald-400">
                {acertos}
              </dd>
              <dt className="mt-1 text-[11px] font-semibold text-[#9fb0c8]">acertos</dt>
            </div>
            <div>
              <dd className="text-xl font-black leading-none tabular-nums text-rose-300">
                {erros}
              </dd>
              <dt className="mt-1 text-[11px] font-semibold text-[#9fb0c8]">erros</dt>
            </div>
          </dl>
        </div>
      </section>

      <section aria-label="Resumo geral" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-[#0b1628] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#9fb0c8]">
            <IconeEstrela className="h-4 w-4 text-[#ffd21f]" />
            Pontos
          </div>
          <p className="mt-2 text-2xl font-black tabular-nums leading-none text-white">
            {resumo.pontos_totais}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0b1628] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#9fb0c8]">
            <IconeAlvo className="h-4 w-4 text-[#ffd21f]" />
            Simulados
          </div>
          <p className="mt-2 text-2xl font-black tabular-nums leading-none text-white">
            {resumo.simulados_finalizados}
          </p>
          <p className="mt-1 text-xs text-[#9fb0c8]">
            {resumo.simulados_finalizados === 1 ? "finalizado" : "finalizados"}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0b1628] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#9fb0c8]">
            <IconeFogo className="h-4 w-4 text-[#ffd21f]" />
            Ofensiva
          </div>
          <p className="mt-2 text-2xl font-black tabular-nums leading-none text-white">
            {resumo.ofensiva.atual}{" "}
            <span className="text-sm font-bold text-[#ffd21f]">
              {resumo.ofensiva.atual === 1 ? "dia" : "dias"}
            </span>
          </p>
          <p className="mt-1 text-xs text-[#9fb0c8]">Recorde: {resumo.ofensiva.recorde}</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0b1628] p-4">
          <div
            className={`flex items-center gap-2 text-xs font-semibold ${
              meta.batida ? "text-emerald-300" : "text-[#9fb0c8]"
            }`}
          >
            <IconeCheck className="h-4 w-4" />
            Meta de hoje
          </div>
          <p className="mt-2 text-2xl font-black tabular-nums leading-none text-white">
            {meta.respondidas}
            <span className="text-base font-bold text-[#9fb0c8]">/{meta.meta}</span>
          </p>
          <p
            className={`mt-1 text-xs font-semibold ${
              meta.batida ? "text-emerald-300" : "text-[#9fb0c8]"
            }`}
          >
            {meta.batida ? "Meta batida" : `Faltam ${faltamMeta}`}
          </p>
          <div
            className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#1b2b43]"
            role="progressbar"
            aria-label="Progresso da meta de hoje"
            aria-valuemin={0}
            aria-valuemax={meta.meta}
            aria-valuenow={Math.min(meta.respondidas, meta.meta)}
          >
            <div
              className={`h-full rounded-full ${meta.batida ? "bg-emerald-400" : "bg-[#ffd21f]"}`}
              style={{ width: `${percentualMeta}%` }}
            />
          </div>
        </div>
      </section>

      <Link
        href="/caderno"
        className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#0b1628] p-4 transition hover:border-[#ffd21f]/50 hover:bg-[#0e1d33] active:scale-[0.995] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f]"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#17263f] text-[#ffd21f]">
          <IconeLivro className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-white">Caderno de erros</p>
          <p className="mt-0.5 text-xs text-[#9fb0c8]">
            {resumo.caderno.total} {resumo.caderno.total === 1 ? "questão" : "questões"} ·{" "}
            {resumo.caderno.refeitas_hoje} refeitas hoje
          </p>
        </div>
        <IconeSetaDireita className="h-5 w-5 shrink-0 text-[#9fb0c8]" />
      </Link>

      {respondidas === 0 ? (
        <section className="rounded-3xl border border-white/10 bg-[#0b1628] p-5">
          <h2 className="text-base font-extrabold tracking-tight text-white">
            Seu histórico começa agora
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[#9fb0c8]">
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
            className="flex items-center gap-4 rounded-2xl border border-[#ffd21f]/25 bg-[#0b1628] p-4 transition hover:border-[#ffd21f]/60 hover:bg-[#0e1d33] active:scale-[0.995] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f]"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#17263f] text-[#ffd21f]">
              <IconeAlvo className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-white">Raio-X PMBA</p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#9fb0c8]">
                Veja seu nível estimado de preparação, assuntos dominados e o que priorizar.
              </p>
            </div>
            <IconeSetaDireita className="h-5 w-5 shrink-0 text-[#ffd21f]" />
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

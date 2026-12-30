import Link from "next/link";
import {
  BlocoAssuntosDificeis,
  BlocoAssuntosDominados,
  BlocoEvolucao,
  BlocoRecomendacoes,
  ListaMaterias,
} from "@/components/analise-desempenho";
import { IconeAlvo, IconeSetaDireita, IconeSetaEsquerda } from "@/components/icons";
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from "@/components/ui";
import { nivelPreparacao } from "@/lib/desempenho";
import type { AnaliseDesempenho, ResumoUsuario } from "@/lib/types";

const CLASSE_VOLTAR =
  "-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-[#7d5c12] transition hover:text-[#a77b18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a77b18]";

function formatarPercentual(valor: number | null): string {
  return valor === null ? "—" : `${valor}%`;
}

export function RaioXConteudo({
  resumo,
  analise,
}: {
  resumo: ResumoUsuario;
  analise: AnaliseDesempenho;
}) {
  const { totais } = analise;
  const total = totais.total;
  const indice = analise.indice_preparacao;
  const minimo = analise.minimo_questoes_indicador;
  const faltam = Math.max(0, minimo - total);
  const nivel = indice !== null ? nivelPreparacao(indice) : null;

  return (
    <div className="animate-fade-up space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link href="/mais" className={CLASSE_VOLTAR}>
          <IconeSetaEsquerda className="h-4 w-4" />
          Mais
        </Link>
      </div>

      <header>
        <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#a77b18]">
          Diagnóstico PM-BA
        </p>
        <h1 className="mt-2 text-[30px] font-extrabold leading-tight tracking-[-0.04em] text-[#0b1220]">
          Raio-X PMBA
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#4f5b6e]">
          Um retrato do seu preparo com base nas questões que você já respondeu nos simulados e
          treinos.
        </p>
      </header>

      <section
        aria-labelledby="titulo-indicador-preparacao"
        className="relative overflow-hidden rounded-[28px] bg-[#08101f] p-5 text-[#fbf8f2] shadow-[0_14px_30px_rgba(8,16,31,0.18)]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-[#e4b94f]/10"
        />
        <div className="relative">
          <div className="flex items-center gap-2 text-[#e4b94f]">
            <IconeAlvo className="h-4 w-4" />
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em]">
              Indicador de preparação
            </p>
          </div>

          {indice === null || nivel === null ? (
            <>
              <h2
                id="titulo-indicador-preparacao"
                className="mt-3 text-2xl font-extrabold leading-tight tracking-tight text-[#fbf8f2]"
              >
                Ainda sem dados suficientes
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#c7d0dd]">
                Responda ao menos {minimo} questões para calcular o indicador. Faltam {faltam}{" "}
                {faltam === 1 ? "questão" : "questões"}.
              </p>
              <div
                className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/15"
                role="progressbar"
                aria-label="Progresso para liberar o indicador de preparação"
                aria-valuemin={0}
                aria-valuemax={minimo}
                aria-valuenow={Math.min(total, minimo)}
              >
                <div
                  className="h-full rounded-full bg-[#e4b94f]"
                  style={{ width: `${Math.min(100, (100 * total) / minimo)}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-[#b6bfce]">
                {Math.min(total, minimo)} de {minimo} questões respondidas
              </p>
            </>
          ) : (
            <>
              <h2 id="titulo-indicador-preparacao" className="sr-only">
                Indicador de preparação
              </h2>
              <div className="mt-3 flex flex-wrap items-end gap-x-3 gap-y-2">
                <p className="text-[56px] font-extrabold leading-[0.85] tracking-[-0.05em] tabular-nums text-[#fbf8f2]">
                  {indice}
                </p>
                <p className="pb-1 text-sm font-semibold text-[#b6bfce]">de 100</p>
                <span
                  className={`mb-1 ml-auto rounded-full px-3 py-1 text-xs font-extrabold ${nivel.classeFundo} ${nivel.classeTexto}`}
                >
                  {nivel.rotulo}
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#d7deea]">{nivel.descricao}</p>
              <div
                className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/15"
                role="progressbar"
                aria-label={`Indicador de preparação: ${indice} de 100`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={indice}
              >
                <div
                  className={`h-full rounded-full ${nivel.classeBarra}`}
                  style={{ width: `${indice}%` }}
                />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#b6bfce]">
                Baseado em {total} {total === 1 ? "questão respondida" : "questões respondidas"}.
              </p>
            </>
          )}
        </div>
      </section>

      <p
        role="note"
        className="rounded-2xl border border-[#e6ddcb] bg-[#fffdf8] px-4 py-3 text-xs leading-relaxed text-[#4f5b6e]"
      >
        <strong className="font-extrabold text-[#0b1220]">Como funciona:</strong> o indicador é uma
        estimativa interna que combina 75% de aproveitamento geral e 25% de volume de questões
        respondidas (até 200), exigindo pelo menos {minimo} respostas. Ele não é uma previsão de
        aprovação e não considera edital, concorrência, nota de corte ou desempenho na prova.
      </p>

      <section aria-label="Resumo do Raio-X" className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white p-4 shadow-sm shadow-slate-200/70">
          <p className="text-xs font-semibold text-slate-600">Aproveitamento geral</p>
          <p className="mt-2 text-2xl font-extrabold tabular-nums leading-none text-slate-900">
            {formatarPercentual(totais.percentual)}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {totais.acertos} de {totais.total} questões
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm shadow-slate-200/70">
          <p className="text-xs font-semibold text-slate-600">Questões respondidas</p>
          <p className="mt-2 text-2xl font-extrabold tabular-nums leading-none text-slate-900">
            {totais.total}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {resumo.simulados_finalizados}{" "}
            {resumo.simulados_finalizados === 1 ? "simulado finalizado" : "simulados finalizados"}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm shadow-slate-200/70">
          <p className="text-xs font-semibold text-slate-600">Acertos</p>
          <p className="mt-2 text-2xl font-extrabold tabular-nums leading-none text-emerald-700">
            {totais.acertos}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {totais.total > 0 ? `${Math.round((100 * totais.acertos) / totais.total)}% do total` : "sem respostas"}
          </p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm shadow-slate-200/70">
          <p className="text-xs font-semibold text-slate-600">Erros</p>
          <p className="mt-2 text-2xl font-extrabold tabular-nums leading-none text-rose-700">
            {totais.erros}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {totais.total > 0 ? `${Math.round((100 * totais.erros) / totais.total)}% do total` : "sem respostas"}
          </p>
        </div>
      </section>

      {total === 0 ? (
        <section className="rounded-3xl bg-white p-5 shadow-sm shadow-slate-200/70">
          <h2 className="text-base font-extrabold tracking-tight text-slate-900">
            Responda questões para montar seu Raio-X
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Seu diagnóstico aparece aqui conforme você responde ao simulado de hoje, faz um Treino
            livre ou conclui um Simulado de estudo.
          </p>
        </section>
      ) : (
        <>
          <ListaMaterias
            materias={analise.materias}
            titulo="Desempenho por disciplina"
            descricao="Aproveitamento individual em cada matéria do seu histórico."
          />

          <BlocoAssuntosDominados assuntos={analise.assuntos_dominados} />

          <BlocoAssuntosDificeis
            assuntos={analise.assuntos_dificeis}
            titulo="Assuntos que precisam de reforço"
            descricao="Priorize estes temas nas próximas revisões e no Treino livre."
          />

          <BlocoEvolucao semanal={analise.semanal} mensal={analise.mensal} />

          <BlocoRecomendacoes recomendacoes={analise.recomendacoes} />
        </>
      )}

      <div className="grid gap-2.5">
        <Link href="/desempenho" className={BOTAO_PRIMARIO}>
          Ver Desempenho completo
          <IconeSetaDireita className="h-5 w-5" />
        </Link>
        <Link href="/mais" className={BOTAO_SECUNDARIO}>
          Voltar para Mais
        </Link>
      </div>
    </div>
  );
}

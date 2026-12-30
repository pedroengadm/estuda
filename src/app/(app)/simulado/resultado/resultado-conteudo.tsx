import Link from "next/link";
import { IconeRelogio, IconeSetaDireita } from "@/components/icons";
import { RelatorioSimulado } from "@/components/relatorio-simulado";
import { ListaGabarito, ResumoProva } from "@/components/resultado-prova";
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from "@/components/ui";
import { formatarTempo, PONTOS_DESFORRA_POR_ACERTO } from "@/lib/format";
import type { DesforraHoje, MetaHoje, ResultadoSimulado } from "@/lib/types";

export function ResultadoSimuladoConteudo({
  resultado,
  meta,
  desforra,
}: {
  resultado: ResultadoSimulado;
  meta: MetaHoje;
  desforra: DesforraHoje;
}) {
  const { simulado, pontuacao, por_materia, questoes } = resultado;
  const pontos = pontuacao?.pontos ?? 0;
  const acertos = pontuacao?.acertos ?? 0;
  const total = pontuacao?.total ?? simulado.total;
  const percentual = total > 0 ? Math.round((100 * acertos) / total) : 0;
  const erradas = questoes.filter((q) => q.correta === false).length;
  const faltamMeta = Math.max(0, meta.meta - meta.respondidas);
  const percentualMeta = Math.min(100, Math.max(0, meta.percentual));

  return (
    <div className="animate-fade-up space-y-6">
      <ResumoProva
        tipo="Simulado"
        dia={simulado.dia}
        pontos={pontos}
        acertos={acertos}
        total={total}
        percentual={percentual}
      />

      <section
        aria-labelledby="titulo-meta-resultado"
        className="rounded-3xl bg-white p-5 shadow-sm shadow-slate-200/70"
      >
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="titulo-meta-resultado" className="text-sm font-bold text-slate-900">
            Meta de hoje
          </h2>
          <p className="text-xs font-semibold tabular-nums text-slate-600">
            {meta.respondidas}/{meta.meta}
          </p>
        </div>
        <div
          className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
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
        <p
          className={`mt-2.5 text-sm font-semibold ${
            meta.batida ? "text-emerald-700" : "text-slate-700"
          }`}
        >
          {meta.batida
            ? `Meta batida! +${meta.pontos_bonus} pontos creditados hoje.`
            : `Faltam ${faltamMeta} ${faltamMeta === 1 ? "questão" : "questões"} para a meta de hoje.`}
        </p>
      </section>

      {(desforra.id || erradas > 0) && (
        <section
          aria-labelledby="titulo-desforra"
          className="rounded-3xl bg-white p-5 shadow-sm shadow-slate-200/70"
        >
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-700">
              <IconeRelogio className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              {desforra.id && desforra.status === "finalizado" ? (
                <>
                  <h2 id="titulo-desforra" className="text-sm font-bold text-slate-900">
                    Desforra concluída
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {desforra.acertos} de {desforra.total} acertos · +{desforra.pontos ?? 0} pontos
                    {desforra.encerrada_por_tempo ? " · tempo esgotado sem penalidade" : ""}
                  </p>
                  <Link
                    href={`/desforra/resultado?desforra=${desforra.id}`}
                    className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-blue-700 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    Ver resultado da Desforra
                    <IconeSetaDireita className="h-4 w-4" />
                  </Link>
                </>
              ) : desforra.id && desforra.status === "em_andamento" ? (
                <>
                  <h2 id="titulo-desforra" className="text-sm font-bold text-slate-900">
                    Desforra em andamento
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {desforra.respondidas} de {desforra.total} questões respondidas. O prazo continua
                    correndo.
                  </p>
                  <Link
                    href="/desforra"
                    className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-blue-700 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    Continuar Desforra
                    <IconeSetaDireita className="h-4 w-4" />
                  </Link>
                </>
              ) : desforra.disponivel ? (
                <>
                  <h2 id="titulo-desforra" className="text-sm font-bold text-slate-900">
                    Desforra opcional
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Até {Math.min(5, desforra.elegiveis)} questões erradas do simulado de hoje ·{" "}
                    {desforra.tempo_por_questao_seg
                      ? `${desforra.tempo_por_questao_seg} s por questão`
                      : "tempo não informado"}
                    {(() => {
                      const segundos =
                        desforra.segundos_totais ??
                        (desforra.tempo_por_questao_seg
                          ? Math.min(5, desforra.elegiveis) * desforra.tempo_por_questao_seg
                          : null);
                      return segundos ? ` · ${formatarTempo(segundos)} no total` : "";
                    })()}{" "}
                    · {PONTOS_DESFORRA_POR_ACERTO} pontos por acerto (máximo 30).
                  </p>
                  <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
                    Se você refizer uma questão primeiro no Caderno, ela não entra na Desforra e não
                    vale os {PONTOS_DESFORRA_POR_ACERTO} pontos. Durante a Desforra, as questões dela
                    ficam bloqueadas no Caderno.
                  </p>
                  <Link href="/desforra" className={`mt-3 ${BOTAO_PRIMARIO}`}>
                    Começar Desforra
                    <IconeSetaDireita className="h-5 w-5" />
                  </Link>
                </>
              ) : (
                <>
                  <h2 id="titulo-desforra" className="text-sm font-bold text-slate-900">
                    Desforra indisponível hoje
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Não há questões erradas do simulado de hoje ainda elegíveis. As que já foram
                    refeitas hoje no Caderno não entram na Desforra.
                  </p>
                </>
              )}
            </div>
          </div>
        </section>
      )}

      {por_materia.length > 0 && (
        <section aria-labelledby="titulo-materias">
          <h2 id="titulo-materias" className="text-base font-bold text-slate-900">
            Por matéria
          </h2>
          <div className="mt-3 space-y-4 rounded-3xl bg-white p-5 shadow-sm shadow-slate-200/70">
            {por_materia.map((m) => (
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
        </section>
      )}

      <RelatorioSimulado questoes={questoes} />

      <ListaGabarito itens={questoes} />

      <div className="grid gap-2.5">
        <Link href="/hoje" className={BOTAO_PRIMARIO}>
          Voltar para Hoje
        </Link>
        {erradas > 0 && (
          <Link href="/caderno" className={BOTAO_SECUNDARIO}>
            Revisar {erradas === 1 ? "1 erro" : `${erradas} erros`} no caderno
          </Link>
        )}
      </div>
    </div>
  );
}

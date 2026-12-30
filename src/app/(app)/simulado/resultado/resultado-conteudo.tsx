import Link from "next/link";
import { ListaGabarito, ResumoProva } from "@/components/resultado-prova";
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from "@/components/ui";
import type { MetaHoje, ResultadoSimulado } from "@/lib/types";

export function ResultadoSimuladoConteudo({
  resultado,
  meta,
}: {
  resultado: ResultadoSimulado;
  meta: MetaHoje;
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

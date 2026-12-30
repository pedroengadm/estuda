import Link from "next/link";
import { IconeSetaDireita } from "@/components/icons";

type QuestaoRelatorio = {
  materia: string;
  assunto: string;
  correta: boolean | null;
};

type AssuntoAtencao = {
  materia: string;
  assunto: string;
  total: number;
  erros: number;
};

const CLASSE_ACAO =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[#f3ead6] px-4 text-sm font-bold text-[#7d5c12] transition hover:bg-[#eadfc6] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a77b18]";

/** Relatório curto exibido ao final de cada simulado, com foco nos erros daquela prova. */
export function RelatorioSimulado({ questoes }: { questoes: QuestaoRelatorio[] }) {
  const respondidas = questoes.filter((q) => q.correta !== null);
  const total = respondidas.length;
  if (total === 0) return null;

  const erros = respondidas.filter((q) => q.correta === false);
  const acertos = total - erros.length;
  const percentual = Math.round((100 * acertos) / total);

  const porAssunto = new Map<string, AssuntoAtencao>();
  for (const questao of respondidas) {
    const chave = `${questao.materia}::${questao.assunto}`;
    const atual = porAssunto.get(chave);
    if (atual) {
      atual.total += 1;
      if (questao.correta === false) atual.erros += 1;
    } else {
      porAssunto.set(chave, {
        materia: questao.materia,
        assunto: questao.assunto,
        total: 1,
        erros: questao.correta === false ? 1 : 0,
      });
    }
  }

  const pontosAtencao = [...porAssunto.values()]
    .filter((a) => a.erros > 0)
    .sort(
      (a, b) =>
        b.erros - a.erros ||
        a.total - b.total ||
        a.materia.localeCompare(b.materia, "pt-BR") ||
        a.assunto.localeCompare(b.assunto, "pt-BR"),
    )
    .slice(0, 3);

  return (
    <section
      aria-labelledby="titulo-relatorio-simulado"
      className="rounded-3xl bg-white p-5 shadow-sm shadow-slate-200/70"
    >
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#a77b18]">
        Relatório do simulado
      </p>
      <h2
        id="titulo-relatorio-simulado"
        className="mt-1 text-base font-extrabold tracking-tight text-slate-900"
      >
        Seu desempenho neste simulado
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-slate-700">
        Você acertou <strong className="font-bold text-slate-900">{acertos}</strong> de{" "}
        <strong className="font-bold text-slate-900">{total}</strong> questões ({percentual}%).
        {erros.length > 0
          ? ` ${erros.length} ${erros.length === 1 ? "erro foi salvo" : "erros foram salvos"} no Caderno para revisão.`
          : " Sem erros nesta prova."}
      </p>

      {pontosAtencao.length > 0 ? (
        <>
          <h3 className="mt-4 text-sm font-bold text-slate-900">
            Priorize a revisão destes assuntos
          </h3>
          <ul className="mt-2 space-y-2">
            {pontosAtencao.map((p) => (
              <li
                key={`${p.materia}-${p.assunto}`}
                className="rounded-2xl border border-[#f0dfdc] bg-[#fff9f8] px-3.5 py-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold leading-snug text-slate-900">{p.assunto}</p>
                    <p className="mt-0.5 text-xs text-slate-600">{p.materia}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700">
                    {p.erros} de {p.total} {p.erros === 1 ? "erro" : "erros"}
                  </span>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/caderno" className={CLASSE_ACAO}>
              Revisar no Caderno
              <IconeSetaDireita className="h-4 w-4" />
            </Link>
            <Link href="/treino-livre" className={CLASSE_ACAO}>
              Fazer Treino livre
              <IconeSetaDireita className="h-4 w-4" />
            </Link>
          </div>
        </>
      ) : (
        <>
          <p className="mt-3 rounded-2xl bg-emerald-50 px-3.5 py-3 text-sm leading-relaxed text-emerald-800">
            Mandou bem: nenhum assunto desta prova precisa de revisão emergencial. Aproveite para
            avançar em um Treino livre ou seguir para o próximo simulado.
          </p>
          <div className="mt-4">
            <Link href="/treino-livre" className={CLASSE_ACAO}>
              Fazer Treino livre
              <IconeSetaDireita className="h-4 w-4" />
            </Link>
          </div>
        </>
      )}
    </section>
  );
}

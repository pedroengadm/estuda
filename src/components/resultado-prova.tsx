import { IconeCheck, IconeX } from "@/components/icons";
import { formatarDia } from "@/lib/format";

type ResumoProvaProps = {
  tipo: "Simulado" | "Sprint" | "Desforra";
  dia: string;
  pontos: number;
  acertos: number;
  total: number;
  percentual: number;
  subtitulo?: string | null;
};

/** Cartão principal dos resultados: mesma linguagem azul do Hoje, com números claros. */
export function ResumoProva({
  tipo,
  dia,
  pontos,
  acertos,
  total,
  percentual,
  subtitulo,
}: ResumoProvaProps) {
  return (
    <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-blue-800 to-blue-700 p-5 text-white shadow-lg shadow-blue-800/20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -left-10 h-36 w-36 rounded-full bg-white/5"
      />
      <div className="relative">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-50">
          {tipo} · {formatarDia(dia)}
        </p>
        {subtitulo && <p className="mt-1 text-sm font-medium text-blue-50">{subtitulo}</p>}
        <p className="mt-3 text-4xl font-extrabold leading-none tabular-nums">
          {pontos} <span className="text-lg font-semibold text-blue-50">pontos</span>
        </p>
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-blue-900/30 p-3 text-center">
          <div>
            <p className="text-xl font-bold tabular-nums">{acertos}</p>
            <p className="mt-0.5 text-[11px] font-medium text-blue-50">acertos</p>
          </div>
          <div>
            <p className="text-xl font-bold tabular-nums">{total - acertos}</p>
            <p className="mt-0.5 text-[11px] font-medium text-blue-50">erros</p>
          </div>
          <div>
            <p className="text-xl font-bold tabular-nums">{percentual}%</p>
            <p className="mt-0.5 text-[11px] font-medium text-blue-50">aproveitamento</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export type ItemGabarito = {
  ordem: number;
  materia: string;
  assunto: string;
  is_teste: boolean;
  gabarito_tipo: "preliminar" | "definitivo";
  resposta: string | null;
  gabarito: string | null;
  correta: boolean | null;
};

/** Lista do gabarito questão a questão, com acerto/erro por cor e ícone. */
export function ListaGabarito({ itens, marcarNoCaderno = true }: { itens: ItemGabarito[]; marcarNoCaderno?: boolean }) {
  return (
    <section aria-labelledby="titulo-gabarito">
      <h2 id="titulo-gabarito" className="text-base font-bold text-slate-900">
        Gabarito
      </h2>
      <ul className="mt-3 divide-y divide-slate-100 rounded-3xl bg-white px-4 shadow-sm shadow-slate-200/70">
        {itens.map((q) => (
          <li key={q.ordem} className="flex items-start gap-3 py-4">
            <span
              className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full ${
                q.correta ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
              }`}
            >
              {q.correta ? <IconeCheck className="h-4 w-4" /> : <IconeX className="h-4 w-4" />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="text-sm font-bold text-slate-900">
                  {q.ordem}. {q.materia}
                </p>
                {marcarNoCaderno && q.correta === false && (
                  <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                    No caderno
                  </span>
                )}
                {q.is_teste && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                    Teste
                  </span>
                )}
                {q.gabarito_tipo === "preliminar" && (
                  <span
                    className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700"
                    title="Gabarito ainda sujeito a alteração (preliminar)"
                  >
                    Preliminar
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-slate-600">{q.assunto}</p>
              <p className="mt-1 text-xs tabular-nums text-slate-700">
                Sua resposta: <span className="font-bold text-slate-900">{q.resposta ?? "—"}</span>
                <span className="mx-1.5 text-slate-500">·</span>
                Gabarito: <span className="font-bold text-slate-900">{q.gabarito ?? "—"}</span>
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

import { ExplicacaoQuestaoBloco } from "@/components/explicacao-questao";
import { IconeCheck, IconeX } from "@/components/icons";
import { formatarDia } from "@/lib/format";
import type { ExplicacaoQuestao } from "@/lib/types";

type ResumoProvaProps = {
  tipo: "Simulado" | "Desafio rápido" | "Desforra" | "Treino livre";
  dia: string;
  pontos?: number | null;
  acertos: number;
  total: number;
  percentual: number;
  subtitulo?: string | null;
};

/** Cartão principal dos resultados: azul-marinho, dourado e tipografia editorial. */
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
    <section className="relative overflow-hidden rounded-[28px] bg-[#08101f] p-5 text-[#fbf8f2] shadow-[0_14px_30px_rgba(8,16,31,0.18)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-[#e4b94f]/10"
      />
      <div className="relative">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#e4b94f]">
          {tipo} · {formatarDia(dia)}
        </p>
        {subtitulo && <p className="mt-1 text-xs font-medium text-[#b6bfce]">{subtitulo}</p>}
        <p className="mt-4 text-[42px] font-extrabold leading-none tabular-nums tracking-[-0.04em]">
          {typeof pontos === "number" ? (
            <>
              {pontos} <span className="text-base font-semibold text-[#b6bfce]">pontos</span>
            </>
          ) : (
            <>
              {acertos}
              <span className="text-2xl font-bold text-[#b6bfce]">/{total}</span>{" "}
              <span className="text-base font-semibold text-[#b6bfce]">acertos</span>
            </>
          )}
        </p>
        <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-[#162744] p-3 text-center">
          <div>
            <p className="text-xl font-bold tabular-nums">{acertos}</p>
            <p className="mt-0.5 text-[10px] font-medium text-[#b6bfce]">acertos</p>
          </div>
          <div>
            <p className="text-xl font-bold tabular-nums">{total - acertos}</p>
            <p className="mt-0.5 text-[10px] font-medium text-[#b6bfce]">erros</p>
          </div>
          <div>
            <p className="text-xl font-bold tabular-nums text-[#e4b94f]">{percentual}%</p>
            <p className="mt-0.5 text-[10px] font-medium text-[#b6bfce]">aproveitamento</p>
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
  explicacao?: ExplicacaoQuestao | null;
};

/** Lista do gabarito questão a questão, com acerto/erro por cor e ícone. */
export function ListaGabarito({
  itens,
  marcarNoCaderno = true,
}: {
  itens: ItemGabarito[];
  marcarNoCaderno?: boolean;
}) {
  return (
    <section aria-labelledby="titulo-gabarito">
      <h2 id="titulo-gabarito" className="text-base font-extrabold tracking-tight text-[#0b1220]">
        Gabarito
      </h2>
      <ul className="mt-3 divide-y divide-[#ece4d5] rounded-[28px] bg-[#fffdf8] px-4 shadow-sm shadow-slate-200/60">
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
                <p className="text-sm font-bold text-[#0b1220]">
                  {q.ordem}. {q.materia}
                </p>
                {marcarNoCaderno && q.correta === false && (
                  <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                    No caderno
                  </span>
                )}
                {q.is_teste && (
                  <span className="rounded-full bg-[#efe7d7] px-2 py-0.5 text-[10px] font-semibold text-[#384357]">
                    Teste
                  </span>
                )}
                {q.gabarito_tipo === "preliminar" && (
                  <span
                    className="rounded-full bg-[#f3ead6] px-2 py-0.5 text-[10px] font-semibold text-[#7d5c12]"
                    title="Gabarito ainda sujeito a alteração (preliminar)"
                  >
                    Preliminar
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-[#667085]">{q.assunto}</p>
              <p className="mt-1 text-xs tabular-nums text-[#384357]">
                Sua resposta: <span className="font-bold text-[#0b1220]">{q.resposta ?? "—"}</span>
                <span className="mx-1.5 text-[#9aa2b2]">·</span>
                Gabarito: <span className="font-bold text-[#0b1220]">{q.gabarito ?? "—"}</span>
              </p>
              {q.explicacao && (
                <ExplicacaoQuestaoBloco explicacao={q.explicacao} recolhivel className="mt-3" />
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

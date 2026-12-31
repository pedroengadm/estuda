import Link from "next/link";
import {
  IconeAlvo,
  IconeEstrela,
  IconeProva,
  IconeRaio,
  IconeRepetir,
  IconeSetaDireita,
} from "@/components/icons";
import { LinkVoltar } from "@/components/link-voltar";
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO_ESCURO } from "@/components/ui";
import { formatarDia } from "@/lib/format";
import type { LancamentoPontos, ResumoUsuario, TipoLancamentoPontos } from "@/lib/types";

const ESTILOS: Record<
  TipoLancamentoPontos,
  { titulo: string; Icone: typeof IconeEstrela; classeIcone: string }
> = {
  simulado: {
    titulo: "Simulado diário",
    Icone: IconeProva,
    classeIcone: "bg-[#17263f] text-[#ffd21f]",
  },
  meta: {
    titulo: "Bônus de meta diária",
    Icone: IconeAlvo,
    classeIcone: "bg-emerald-400/10 text-emerald-300",
  },
  sprint: {
    titulo: "Desafio rápido",
    Icone: IconeRaio,
    classeIcone: "bg-[#17263f] text-[#ffd21f]",
  },
  desforra: {
    titulo: "Desforra",
    Icone: IconeRepetir,
    classeIcone: "bg-sky-400/10 text-sky-300",
  },
};

export function PontosConteudo({
  resumo,
  lancamentos,
  voltarPara = "/mais",
  rotuloVoltar = "Mais",
}: {
  resumo: ResumoUsuario;
  lancamentos: LancamentoPontos[];
  voltarPara?: string;
  rotuloVoltar?: string;
}) {
  return (
    <div className="mx-auto w-full max-w-[880px] animate-fade-up space-y-6">
      <div>
        <LinkVoltar href={voltarPara} rotulo={rotuloVoltar} />
      </div>

      <header>
        <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#ffd21f]">
          Sua pontuação
        </p>
        <h1 className="mt-2 text-[30px] font-black leading-tight tracking-[-0.04em] text-white">
          Meus pontos
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#9fb0c8]">
          Veja como você ganhou pontos em simulados, desafios, metas e Desforra.
        </p>
      </header>

      <section
        aria-labelledby="titulo-saldo-pontos"
        className="relative overflow-hidden rounded-[28px] border border-white/10 bg-[#0b1628] p-5 shadow-[0_14px_35px_rgba(0,0,0,0.22)]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-14 h-44 w-44 rounded-full bg-[#ffd21f]/10"
        />
        <div className="relative flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p
              id="titulo-saldo-pontos"
              className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#ffd21f]"
            >
              Saldo total
            </p>
            <p className="mt-2 text-[44px] font-black leading-none tabular-nums tracking-[-0.04em] text-white">
              {resumo.pontos_totais}
              <span className="ml-2 text-base font-bold tracking-normal text-[#9fb0c8]">
                pontos
              </span>
            </p>
            <p className="mt-2 max-w-[420px] text-xs leading-relaxed text-[#9fb0c8]">
              Soma dos acertos em simulados e desafios, bônus de meta e pontos de Desforra.
            </p>
          </div>
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-[#17263f] text-[#ffd21f]">
            <IconeEstrela className="h-8 w-8" />
          </span>
        </div>
      </section>

      <p
        role="note"
        className="rounded-2xl border border-[#ffd21f]/20 bg-[#ffd21f]/[0.06] px-4 py-3 text-xs leading-relaxed text-[#cbd5e1]"
      >
        Os pontos servem para acompanhar sua constância e motivação. Eles não alteram o
        aproveitamento nem representam nota de prova.
      </p>

      <section aria-labelledby="titulo-historico-pontos">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2
            id="titulo-historico-pontos"
            className="text-base font-extrabold tracking-tight text-white"
          >
            Histórico de pontos
          </h2>
          {lancamentos.length > 0 && (
            <span className="text-xs font-semibold text-[#9fb0c8]">
              {lancamentos.length} {lancamentos.length === 1 ? "lançamento" : "lançamentos"}
            </span>
          )}
        </div>

        {lancamentos.length === 0 ? (
          <div className="mt-3 rounded-3xl border border-white/10 bg-[#0b1628] p-6 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#17263f] text-[#ffd21f]">
              <IconeEstrela className="h-6 w-6" />
            </span>
            <p className="mt-3 text-sm font-bold text-white">Você ainda não tem pontos</p>
            <p className="mx-auto mt-1 max-w-[440px] text-sm leading-relaxed text-[#9fb0c8]">
              Faça o simulado de hoje ou o desafio rápido para começar. Acertos valem 10 pontos, e
              bater a meta diária rende um bônus.
            </p>
            <Link href="/simulado" className={`mt-4 ${BOTAO_PRIMARIO}`}>
              Fazer simulado de hoje
              <IconeSetaDireita className="h-5 w-5" />
            </Link>
          </div>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {lancamentos.map((item) => {
              const estilo = ESTILOS[item.tipo];
              const Icone = estilo.Icone;
              return (
                <li
                  key={item.id}
                  className="flex items-start gap-3 rounded-2xl border border-white/10 bg-[#0d1b30] p-4"
                >
                  <span
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${estilo.classeIcone}`}
                  >
                    <Icone className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-extrabold text-white">{estilo.titulo}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#9fb0c8]">
                      {item.detalhe}
                    </p>
                    <p className="mt-1 text-[11px] text-[#8fa1ba]">{formatarDia(item.dia)}</p>
                  </div>
                  <span
                    className={`shrink-0 text-sm font-black tabular-nums ${
                      item.pontos > 0 ? "text-[#ffd21f]" : "text-[#8fa1ba]"
                    }`}
                  >
                    {item.pontos > 0 ? "+" : ""}
                    {item.pontos} pts
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <Link href="/hoje" className={BOTAO_PRIMARIO}>
          Voltar para Hoje
        </Link>
        <Link href="/desempenho" className={BOTAO_SECUNDARIO_ESCURO}>
          Ver Desempenho
        </Link>
      </div>
    </div>
  );
}

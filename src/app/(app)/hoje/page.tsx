import type { Metadata } from "next";
import Link from "next/link";
import {
  IconeAlvo,
  IconeCheck,
  IconeEstrela,
  IconeFogo,
  IconeRelogio,
  IconeSetaDireita,
} from "@/components/icons";
import { corDaBarra, primeiroNome } from "@/lib/format";
import { getResumo } from "@/lib/queries";

export const metadata: Metadata = { title: "Hoje" };

function dataDeHoje(): string {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "America/Bahia",
  }).format(new Date());
}

function pluralDias(n: number): string {
  return n === 1 ? "dia seguido" : "dias seguidos";
}

const BOTAO_PRIMARIO =
  "flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 text-base font-semibold text-white shadow-sm shadow-blue-700/20 transition hover:bg-blue-800 active:scale-[0.99]";
const BOTAO_CONTORNO =
  "flex h-12 w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-5 text-base font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.99]";

export default async function HojePage() {
  const resumo = await getResumo();
  const hoje = resumo.hoje;
  const aproveitamento =
    resumo.questoes_respondidas > 0
      ? Math.round((100 * resumo.acertos) / resumo.questoes_respondidas)
      : null;

  return (
    <div className="animate-fade-up space-y-4">
      <section>
        <p className="text-sm font-medium capitalize text-slate-500">{dataDeHoje()}</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          Olá, {primeiroNome(resumo.nome)}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {resumo.concurso.nome} · {resumo.cargo.nome}
        </p>
      </section>

      <section aria-label="Seus números" className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
          <IconeEstrela className="h-5 w-5 text-amber-500" />
          <p className="mt-2 text-2xl font-bold tabular-nums leading-none text-slate-900">
            {resumo.pontos_totais}
          </p>
          <p className="mt-1 text-xs text-slate-500">pontos</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
          <IconeFogo className="h-5 w-5 text-orange-500" />
          <p className="mt-2 text-2xl font-bold tabular-nums leading-none text-slate-900">
            {resumo.sequencia}
          </p>
          <p className="mt-1 text-xs text-slate-500">{pluralDias(resumo.sequencia)}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
          <IconeAlvo className="h-5 w-5 text-blue-600" />
          <p className="mt-2 text-2xl font-bold tabular-nums leading-none text-slate-900">
            {resumo.simulados_finalizados}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {resumo.simulados_finalizados === 1 ? "simulado" : "simulados"}
          </p>
        </div>
      </section>

      {!hoje && (
        <section className="rounded-3xl bg-gradient-to-br from-blue-700 to-blue-600 p-5 text-white shadow-lg shadow-blue-700/20">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">
            Simulado de hoje
          </p>
          <h2 className="mt-1 text-xl font-bold">10 questões para o seu dia</h2>
          <p className="mt-1 text-sm leading-relaxed text-blue-100">
            Questões sorteadas do seu concurso, com correção na hora e 10 pontos por acerto.
          </p>
          <ul className="mt-4 space-y-1.5 text-sm text-blue-50">
            <li className="flex items-center gap-2">
              <IconeCheck className="h-4 w-4 shrink-0 text-blue-200" />
              Um simulado por dia, sem repetir questões
            </li>
            <li className="flex items-center gap-2">
              <IconeCheck className="h-4 w-4 shrink-0 text-blue-200" />
              Pode pausar e continuar de onde parou
            </li>
          </ul>
          <Link
            href="/simulado"
            className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white px-5 text-base font-semibold text-blue-700 shadow-sm transition hover:bg-blue-50 active:scale-[0.99]"
          >
            Começar simulado
            <IconeSetaDireita className="h-5 w-5" />
          </Link>
        </section>
      )}

      {hoje?.status === "em_andamento" && (
        <section className="rounded-3xl border border-blue-200 bg-white p-5 shadow-sm">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-700">
            <IconeRelogio className="h-4 w-4" />
            Simulado em andamento
          </p>
          <h2 className="mt-2 text-xl font-bold text-slate-900">
            {hoje.respondidas} de {hoje.total} respondidas
          </h2>
          <div
            className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-label="Progresso do simulado de hoje"
            aria-valuemin={0}
            aria-valuemax={hoje.total}
            aria-valuenow={hoje.respondidas}
          >
            <div
              className="h-full rounded-full bg-blue-600 transition-all"
              style={{ width: `${(hoje.respondidas / hoje.total) * 100}%` }}
            />
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Continue de onde parou. O simulado de hoje não reinicia.
          </p>
          <Link href="/simulado" className={`mt-4 ${BOTAO_PRIMARIO}`}>
            Continuar simulado
            <IconeSetaDireita className="h-5 w-5" />
          </Link>
        </section>
      )}

      {hoje?.status === "finalizado" && (
        <section className="rounded-3xl border border-emerald-200 bg-white p-5 shadow-sm">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-700">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-100">
              <IconeCheck className="h-3.5 w-3.5" />
            </span>
            Simulado de hoje concluído
          </p>
          <div className="mt-3 flex items-end gap-2">
            <p className="text-4xl font-extrabold leading-none tabular-nums text-slate-900">
              {hoje.acertos}
              <span className="text-xl font-semibold text-slate-400">/{hoje.total}</span>
            </p>
            <p className="pb-0.5 text-sm text-slate-500">acertos</p>
          </div>
          <p className="mt-2 text-sm font-semibold text-emerald-700">+{hoje.pontos} pontos</p>
          <div className="mt-4 grid gap-2">
            <Link href={`/simulado/resultado?simulado=${hoje.simulado_id}`} className={BOTAO_PRIMARIO}>
              Ver resultado
            </Link>
            <Link href="/desempenho" className={BOTAO_CONTORNO}>
              Ver desempenho
            </Link>
          </div>
          <p className="mt-3 text-center text-xs text-slate-500">
            Volte amanhã para um novo simulado.
          </p>
        </section>
      )}

      {aproveitamento !== null && (
        <Link
          href="/desempenho"
          className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-blue-200 hover:bg-blue-50/30"
        >
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900">Aproveitamento geral</p>
            <p className="mt-0.5 text-xs text-slate-500">
              {resumo.acertos} de {resumo.questoes_respondidas} questões respondidas
            </p>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full ${corDaBarra(aproveitamento)}`}
                style={{ width: `${aproveitamento}%` }}
              />
            </div>
          </div>
          <span className="text-2xl font-bold tabular-nums text-slate-900">{aproveitamento}%</span>
        </Link>
      )}

      <p className="pt-1 text-center text-[11px] leading-relaxed text-slate-400">
        Versão de demonstração: as questões atuais são fictícias (banca Teste).
      </p>
    </div>
  );
}

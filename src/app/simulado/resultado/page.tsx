import type { Metadata } from "next";
import Link from "next/link";
import { IconeCheck, IconeSetaEsquerda, IconeX } from "@/components/icons";
import { corDaBarra, formatarDia } from "@/lib/format";
import { finalizarEObterResultado, getResumo } from "@/lib/queries";
import type { ResultadoSimulado } from "@/lib/types";

export const metadata: Metadata = { title: "Resultado" };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const BOTAO_PRIMARIO =
  "flex h-12 w-full items-center justify-center rounded-xl bg-blue-700 px-5 text-base font-semibold text-white shadow-sm shadow-blue-700/20 transition hover:bg-blue-800 active:scale-[0.99]";
const BOTAO_CONTORNO =
  "flex h-12 w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-5 text-base font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.99]";

function Moldura({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-slate-50 shadow-sm shadow-slate-200">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="flex items-center px-5 py-3">
          <Link
            href="/hoje"
            className="-ml-1 inline-flex items-center gap-1.5 rounded-lg px-1 py-1 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <IconeSetaEsquerda className="h-4 w-4" />
            Hoje
          </Link>
        </div>
      </header>
      <main className="flex-1 px-5 pb-10 pt-5">{children}</main>
    </div>
  );
}

function Aviso({
  titulo,
  texto,
  primario,
  secundario,
}: {
  titulo: string;
  texto: string;
  primario: { href: string; rotulo: string };
  secundario?: { href: string; rotulo: string };
}) {
  return (
    <Moldura>
      <div className="animate-fade-up rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-lg font-bold text-slate-900">{titulo}</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{texto}</p>
        <div className="mt-5 grid gap-2">
          <Link href={primario.href} className={BOTAO_PRIMARIO}>
            {primario.rotulo}
          </Link>
          {secundario && (
            <Link href={secundario.href} className={BOTAO_CONTORNO}>
              {secundario.rotulo}
            </Link>
          )}
        </div>
      </div>
    </Moldura>
  );
}

export default async function ResultadoPage({
  searchParams,
}: {
  searchParams: Promise<{ simulado?: string | string[] }>;
}) {
  const params = await searchParams;
  const idParam = Array.isArray(params.simulado) ? params.simulado[0] : params.simulado;
  let simuladoId = typeof idParam === "string" && UUID_RE.test(idParam) ? idParam : null;

  if (!simuladoId) {
    const resumo = await getResumo();
    simuladoId = resumo.hoje?.simulado_id ?? null;
  }

  if (!simuladoId) {
    return (
      <Aviso
        titulo="Nenhum simulado hoje"
        texto="Você ainda não fez o simulado de hoje. São 10 questões sorteadas do seu concurso, com correção na hora."
        primario={{ href: "/simulado", rotulo: "Começar simulado" }}
        secundario={{ href: "/hoje", rotulo: "Voltar para Hoje" }}
      />
    );
  }

  let resultado: ResultadoSimulado | null = null;
  let erro: string | null = null;
  try {
    resultado = await finalizarEObterResultado(simuladoId);
  } catch (e) {
    erro = e instanceof Error ? e.message : "Não foi possível carregar o resultado.";
  }

  if (!resultado) {
    const emAndamento = !!erro && /sem resposta/i.test(erro);
    if (emAndamento) {
      return (
        <Aviso
          titulo="Esse simulado ainda está em andamento"
          texto="Responda todas as questões para finalizar e ver o resultado."
          primario={{ href: "/simulado", rotulo: "Continuar simulado" }}
          secundario={{ href: "/hoje", rotulo: "Voltar para Hoje" }}
        />
      );
    }
    return (
      <Aviso
        titulo="Não foi possível carregar o resultado"
        texto={erro ?? "Registro não encontrado."}
        primario={{ href: "/hoje", rotulo: "Voltar para Hoje" }}
      />
    );
  }

  const { simulado, pontuacao, por_materia, questoes } = resultado;
  const pontos = pontuacao?.pontos ?? 0;
  const acertos = pontuacao?.acertos ?? 0;
  const total = pontuacao?.total ?? simulado.total;
  const percentual = total > 0 ? Math.round((100 * acertos) / total) : 0;
  const erradas = questoes.filter((q) => q.correta === false).length;
  const resumo = await getResumo();
  const meta = resumo.meta_hoje;

  return (
    <Moldura>
      <div className="animate-fade-up space-y-5">
        <section className="rounded-3xl bg-gradient-to-br from-blue-700 to-blue-600 p-6 text-white shadow-lg shadow-blue-700/20">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-100">
            Simulado de {formatarDia(simulado.dia)}
          </p>
          <p className="mt-2 text-4xl font-extrabold leading-none tabular-nums">
            {pontos} <span className="text-lg font-semibold text-blue-100">pontos</span>
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-white/10 p-3 text-center">
            <div>
              <p className="text-xl font-bold tabular-nums">{acertos}</p>
              <p className="text-[11px] text-blue-100">acertos</p>
            </div>
            <div>
              <p className="text-xl font-bold tabular-nums">{total - acertos}</p>
              <p className="text-[11px] text-blue-100">erros</p>
            </div>
            <div>
              <p className="text-xl font-bold tabular-nums">{percentual}%</p>
              <p className="text-[11px] text-blue-100">aproveitamento</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-blue-100">10 pontos por acerto · total de {total} questões</p>
        </section>

        <section
          aria-labelledby="titulo-meta-resultado"
          className="rounded-2xl border border-slate-200 bg-white p-4"
        >
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="titulo-meta-resultado" className="text-sm font-bold text-slate-900">
              Meta de hoje
            </h2>
            <p className="text-xs font-semibold tabular-nums text-slate-600">
              {meta.respondidas}/{meta.meta} questões distintas
            </p>
          </div>
          <div
            className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-label="Progresso da meta de hoje"
            aria-valuemin={0}
            aria-valuemax={meta.meta}
            aria-valuenow={Math.min(meta.respondidas, meta.meta)}
          >
            <div
              className={`h-full rounded-full ${meta.batida ? "bg-emerald-500" : "bg-blue-600"}`}
              style={{ width: `${meta.percentual}%` }}
            />
          </div>
          <p className={`mt-2 text-xs ${meta.batida ? "font-semibold text-emerald-700" : "text-slate-600"}`}>
            {meta.batida
              ? `Meta batida! +${meta.pontos_bonus} pontos creditados hoje.`
              : `Faltam ${Math.max(0, meta.meta - meta.respondidas)} questões para bater a meta e ganhar +${meta.pontos_bonus} pontos. Sprint e caderno também contam.`}
          </p>
        </section>

        <section aria-labelledby="titulo-materias">
          <h2 id="titulo-materias" className="text-base font-bold text-slate-900">
            Por matéria
          </h2>
          <div className="mt-2.5 space-y-4 rounded-3xl border border-slate-200 bg-white p-5">
            {por_materia.map((m) => (
              <div key={m.materia}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-sm font-medium text-slate-800">{m.materia}</p>
                  <p className="shrink-0 text-xs tabular-nums text-slate-500">
                    <span className="font-semibold text-slate-900">
                      {m.acertos}/{m.total}
                    </span>{" "}
                    · {m.percentual}%
                  </p>
                </div>
                <div
                  className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
                  role="progressbar"
                  aria-label={`${m.materia}: ${m.percentual}% de acertos`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={m.percentual}
                >
                  <div
                    className={`h-full rounded-full ${corDaBarra(m.percentual)}`}
                    style={{ width: `${m.percentual}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="titulo-gabarito">
          <h2 id="titulo-gabarito" className="text-base font-bold text-slate-900">
            Gabarito
          </h2>
          <ul className="mt-2.5 divide-y divide-slate-100 rounded-3xl border border-slate-200 bg-white px-4">
            {questoes.map((q) => (
              <li key={q.ordem} className="flex items-start gap-3 py-3">
                <span
                  className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-bold ${
                    q.correta ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                  }`}
                >
                  {q.correta ? <IconeCheck className="h-4 w-4" /> : <IconeX className="h-4 w-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p className="text-sm font-semibold text-slate-900">
                      {q.ordem}. {q.materia}
                    </p>
                    {q.correta === false && (
                      <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                        No caderno
                      </span>
                    )}
                    {q.is_teste && (
                      <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                        Teste
                      </span>
                    )}
                    {q.gabarito_tipo === "preliminar" && (
                      <span
                        className="rounded-full border border-sky-300 bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700"
                        title="Gabarito ainda sujeito a alteração (preliminar)"
                      >
                        Gabarito preliminar
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">{q.assunto}</p>
                  <p className="mt-1 text-xs tabular-nums text-slate-600">
                    Sua resposta: <span className="font-semibold text-slate-900">{q.resposta ?? "—"}</span>
                    <span className="mx-1.5 text-slate-300">·</span>
                    Gabarito: <span className="font-semibold text-slate-900">{q.gabarito ?? "—"}</span>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid gap-2">
          <Link href="/hoje" className={BOTAO_PRIMARIO}>
            Voltar para Hoje
          </Link>
          {erradas > 0 && (
            <Link href="/caderno" className={BOTAO_CONTORNO}>
              Ver {erradas === 1 ? "a questão errada no caderno" : `as ${erradas} questões erradas no caderno`}
            </Link>
          )}
          <Link href="/desempenho" className={BOTAO_CONTORNO}>
            Ver desempenho
          </Link>
        </div>
      </div>
    </Moldura>
  );
}

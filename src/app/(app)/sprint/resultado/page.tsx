import type { Metadata } from "next";
import Link from "next/link";
import { IconeCheck, IconeSetaEsquerda, IconeX } from "@/components/icons";
import { formatarDia } from "@/lib/format";
import { finalizarEObterResultadoSprint } from "@/lib/queries";
import type { ResultadoSprint } from "@/lib/types";

export const metadata: Metadata = { title: "Resultado do sprint" };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const BOTAO_PRIMARIO =
  "flex h-12 w-full items-center justify-center rounded-xl bg-blue-700 px-5 text-base font-semibold text-white shadow-sm shadow-blue-700/20 transition hover:bg-blue-800 active:scale-[0.99]";
const BOTAO_CONTORNO =
  "flex h-12 w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-5 text-base font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.99]";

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
  );
}

export default async function ResultadoSprintPage({
  searchParams,
}: {
  searchParams: Promise<{ sprint?: string | string[] }>;
}) {
  const params = await searchParams;
  const idParam = Array.isArray(params.sprint) ? params.sprint[0] : params.sprint;
  const sprintId = typeof idParam === "string" && UUID_RE.test(idParam) ? idParam : null;

  if (!sprintId) {
    return (
      <div className="animate-fade-up">
        <div className="mb-4">
          <Link
            href="/hoje"
            className="inline-flex items-center gap-1.5 rounded-lg py-1 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <IconeSetaEsquerda className="h-4 w-4" />
            Hoje
          </Link>
        </div>
        <Aviso
          titulo="Nenhum sprint informado"
          texto="Abra o resultado a partir do sprint de hoje ou comece um novo sprint de 5 questões."
          primario={{ href: "/sprint", rotulo: "Ir para o sprint" }}
          secundario={{ href: "/hoje", rotulo: "Voltar para Hoje" }}
        />
      </div>
    );
  }

  let resultado: ResultadoSprint | null = null;
  let erro: string | null = null;
  try {
    resultado = await finalizarEObterResultadoSprint(sprintId);
  } catch (e) {
    erro = e instanceof Error ? e.message : "Não foi possível carregar o resultado.";
  }

  if (!resultado) {
    const emAndamento = !!erro && /sem resposta/i.test(erro);
    return (
      <div className="animate-fade-up">
        <div className="mb-4">
          <Link
            href="/hoje"
            className="inline-flex items-center gap-1.5 rounded-lg py-1 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <IconeSetaEsquerda className="h-4 w-4" />
            Hoje
          </Link>
        </div>
        {emAndamento ? (
          <Aviso
            titulo="Esse sprint ainda está em andamento"
            texto="Responda todas as questões para finalizar e ver o resultado."
            primario={{ href: "/sprint", rotulo: "Continuar sprint" }}
            secundario={{ href: "/hoje", rotulo: "Voltar para Hoje" }}
          />
        ) : (
          <Aviso
            titulo="Não foi possível carregar o resultado"
            texto={erro ?? "Registro não encontrado."}
            primario={{ href: "/hoje", rotulo: "Voltar para Hoje" }}
          />
        )}
      </div>
    );
  }

  const { sprint, pontuacao, questoes } = resultado;
  const pontos = pontuacao?.pontos ?? 0;
  const acertos = pontuacao?.acertos ?? 0;
  const total = pontuacao?.total ?? sprint.total;
  const percentual = total > 0 ? Math.round((100 * acertos) / total) : 0;
  const erros = questoes.filter((q) => q.correta === false).length;
  const rotuloModo =
    sprint.modo === "materia_fraca" && sprint.materia
      ? `Matéria fraca · ${sprint.materia}`
      : "Sorteio variado entre matérias";

  return (
    <div className="animate-fade-up space-y-5">
      <div>
        <Link
          href="/hoje"
          className="inline-flex items-center gap-1.5 rounded-lg py-1 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <IconeSetaEsquerda className="h-4 w-4" />
          Hoje
        </Link>
      </div>

      <section className="rounded-3xl bg-gradient-to-br from-amber-500 to-orange-500 p-6 text-white shadow-lg shadow-orange-500/20">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-100">
          Sprint de {formatarDia(sprint.dia)}
        </p>
        <p className="mt-1 text-xs font-medium text-amber-50">{rotuloModo}</p>
        <p className="mt-2 text-4xl font-extrabold leading-none tabular-nums">
          {pontos} <span className="text-lg font-semibold text-amber-100">pontos</span>
        </p>
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-white/10 p-3 text-center">
          <div>
            <p className="text-xl font-bold tabular-nums">{acertos}</p>
            <p className="text-[11px] text-amber-100">acertos</p>
          </div>
          <div>
            <p className="text-xl font-bold tabular-nums">{total - acertos}</p>
            <p className="text-[11px] text-amber-100">erros</p>
          </div>
          <div>
            <p className="text-xl font-bold tabular-nums">{percentual}%</p>
            <p className="text-[11px] text-amber-100">aproveitamento</p>
          </div>
        </div>
        <p className="mt-3 text-xs text-amber-50">10 pontos por acerto · total de {total} questões</p>
      </section>

      {erros > 0 && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-relaxed text-emerald-800">
          {erros === 1
            ? "A questão errada entrou no seu caderno de erros para você refazer depois (1 tentativa por dia)."
            : `As ${erros} questões erradas entraram no seu caderno de erros para você refazer depois (1 tentativa por dia).`}
        </section>
      )}

      <section aria-labelledby="titulo-gabarito-sprint">
        <h2 id="titulo-gabarito-sprint" className="text-base font-bold text-slate-900">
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
        <Link href="/caderno" className={BOTAO_CONTORNO}>
          Abrir caderno de erros
        </Link>
      </div>
    </div>
  );
}

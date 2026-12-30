import type { Metadata } from "next";
import Link from "next/link";
import { EditarMeta } from "@/components/editar-meta";
import {
  IconeAlvo,
  IconeCheck,
  IconeEstrela,
  IconeFogo,
  IconeLivro,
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
  return n === 1 ? "dia de ofensiva" : "dias de ofensiva";
}

const BOTAO_PRIMARIO =
  "flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 text-base font-semibold text-white shadow-sm shadow-blue-700/20 transition hover:bg-blue-800 active:scale-[0.99]";
const BOTAO_CONTORNO =
  "flex h-12 w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-5 text-base font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.99]";

export default async function HojePage() {
  const resumo = await getResumo();
  const hoje = resumo.hoje;
  const meta = resumo.meta_hoje;
  const ofensiva = resumo.ofensiva;
  const sprint = resumo.sprint_hoje;
  const caderno = resumo.caderno;
  const faltamMeta = Math.max(0, meta.meta - meta.respondidas);
  const aproveitamento =
    resumo.questoes_respondidas > 0
      ? Math.round((100 * resumo.acertos) / resumo.questoes_respondidas)
      : null;

  const textoCongelamento =
    ofensiva.congelamentos === 0
      ? "Sem congelamentos guardados."
      : ofensiva.congelamentos === 1
        ? "1 congelamento guardado: cobre automaticamente 1 dia sem meta, sem somar dia."
        : `${ofensiva.congelamentos} congelamentos guardados: cobrem automaticamente até 2 dias sem meta, sem somar dia.`;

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
            {ofensiva.atual}
          </p>
          <p className="mt-1 text-xs text-slate-500">{pluralDias(ofensiva.atual)}</p>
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

      <section
        aria-labelledby="titulo-meta"
        className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-700">
              <IconeAlvo className="h-4 w-4" />
              Meta de hoje
            </p>
            <p className="mt-1.5 text-3xl font-extrabold leading-none tabular-nums text-slate-900">
              {meta.respondidas}
              <span className="text-lg font-semibold text-slate-400"> / {meta.meta}</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">questões distintas respondidas hoje</p>
          </div>
          <EditarMeta metaDiaria={resumo.meta_diaria} metaHoje={meta.meta} />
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
            className={`h-full rounded-full transition-all ${meta.batida ? "bg-emerald-500" : "bg-blue-600"}`}
            style={{ width: `${meta.percentual}%` }}
          />
        </div>

        <p
          className={`mt-2.5 text-sm font-semibold ${meta.batida ? "text-emerald-700" : "text-slate-600"}`}
        >
          {meta.batida
            ? `Meta batida! +${meta.pontos_bonus} pontos creditados hoje.`
            : `Faltam ${faltamMeta} ${faltamMeta === 1 ? "questão" : "questões"} para bater a meta (bônus de +${meta.pontos_bonus} pontos).`}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Contam questões distintas de simulado, sprint e caderno. Cada questão conta uma vez por dia.
        </p>
        {meta.mudou_para_amanha && (
          <p className="mt-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-800">
            Nova meta de <strong>{resumo.meta_diaria}</strong> salva. Ela passa a valer a partir de amanhã; hoje
            continua valendo <strong>{meta.meta}</strong>.
          </p>
        )}
      </section>

      <section
        aria-labelledby="titulo-ofensiva"
        className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <div className="flex items-center justify-between gap-3">
          <h2
            id="titulo-ofensiva"
            className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-orange-600"
          >
            <IconeFogo className="h-4 w-4" />
            Ofensiva
          </h2>
          <p className="text-xs tabular-nums text-slate-500">
            recorde: {ofensiva.recorde} {ofensiva.recorde === 1 ? "dia" : "dias"}
          </p>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-orange-50 px-3 py-2.5">
            <p className="text-xl font-bold tabular-nums leading-none text-slate-900">{ofensiva.atual}</p>
            <p className="mt-1 text-[11px] text-slate-600">
              {ofensiva.atual === 1 ? "dia seguido" : "dias seguidos"}
            </p>
          </div>
          <div className="rounded-2xl bg-sky-50 px-3 py-2.5">
            <p className="text-xl font-bold tabular-nums leading-none text-slate-900">
              {ofensiva.congelamentos}
            </p>
            <p className="mt-1 text-[11px] text-slate-600">
              {ofensiva.congelamentos === 1 ? "congelamento" : "congelamentos"}
            </p>
          </div>
        </div>
        {ofensiva.congelou_ultimo_dia && (
          <p className="mt-2.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs leading-relaxed text-sky-800">
            Um congelamento foi usado ontem: a ofensiva foi mantida, mas o dia congelado não soma como dia seguido.
          </p>
        )}
        <p className="mt-2.5 text-xs leading-relaxed text-slate-500">
          {ofensiva.atual === 0
            ? "Bata a meta de hoje para iniciar sua ofensiva. "
            : "Bata a meta hoje para somar +1 dia. "}
          {textoCongelamento} Você ganha +1 congelamento a cada 7 dias seguidos de meta (teto de 2).
        </p>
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

      <section
        aria-labelledby="titulo-sprint"
        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p
              id="titulo-sprint"
              className="text-xs font-semibold uppercase tracking-wider text-blue-700"
            >
              Sprint
            </p>
            <h2 className="mt-1 text-lg font-bold text-slate-900">
              {!sprint
                ? "Sprint de 5 questões"
                : sprint.status === "em_andamento"
                  ? "Sprint em andamento"
                  : "Sprint concluído"}
            </h2>
          </div>
          <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
            1 por dia
          </span>
        </div>

        {!sprint && (
          <>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              Cinco questões na sua matéria mais fraca, com correção na hora e 10 pontos por acerto. Sem
              histórico suficiente, o sorteio mistura matérias.
            </p>
            <Link href="/sprint" className={`mt-4 ${BOTAO_PRIMARIO}`}>
              Começar sprint
              <IconeSetaDireita className="h-5 w-5" />
            </Link>
          </>
        )}

        {sprint?.status === "em_andamento" && (
          <>
            <p className="mt-1 text-sm text-slate-600">
              {sprint.modo === "materia_fraca" && sprint.materia
                ? `Foco na matéria fraca: ${sprint.materia}.`
                : "Sorteio variado entre matérias."}
            </p>
            <div
              className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-label="Progresso do sprint de hoje"
              aria-valuemin={0}
              aria-valuemax={sprint.total}
              aria-valuenow={sprint.respondidas}
            >
              <div
                className="h-full rounded-full bg-blue-600 transition-all"
                style={{ width: `${(sprint.respondidas / sprint.total) * 100}%` }}
              />
            </div>
            <p className="mt-2 text-sm font-medium text-slate-700">
              {sprint.respondidas} de {sprint.total} respondidas
            </p>
            <Link href="/sprint" className={`mt-4 ${BOTAO_PRIMARIO}`}>
              Continuar sprint
              <IconeSetaDireita className="h-5 w-5" />
            </Link>
          </>
        )}

        {sprint?.status === "finalizado" && (
          <>
            <p className="mt-1 text-sm text-slate-600">
              {sprint.acertos} de {sprint.total} acertos
              {sprint.modo === "materia_fraca" && sprint.materia ? ` · ${sprint.materia}` : " · sorteio variado"}
            </p>
            <p className="mt-2 text-sm font-semibold text-emerald-700">
              +{sprint.pontos ?? 0} pontos
            </p>
            <Link href={`/sprint/resultado?sprint=${sprint.id}`} className={`mt-4 ${BOTAO_PRIMARIO}`}>
              Ver resultado do sprint
            </Link>
          </>
        )}
      </section>

      <section
        aria-labelledby="titulo-caderno"
        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700">
              <IconeLivro className="h-4 w-4" />
              Caderno de erros
            </p>
            <h2 id="titulo-caderno" className="mt-1 text-lg font-bold text-slate-900">
              {caderno.total === 0
                ? "Nenhum erro registrado"
                : `${caderno.total} ${caderno.total === 1 ? "questão para revisar" : "questões para revisar"}`}
            </h2>
          </div>
          {caderno.total > 0 && (
            <Link
              href="/caderno"
              className="shrink-0 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Abrir
            </Link>
          )}
        </div>
        <p className="mt-1 text-sm leading-relaxed text-slate-600">
          {caderno.total === 0
            ? "As questões que você errar nos simulados e sprints aparecem aqui para refazer."
            : `Você já refez ${caderno.refeitas_hoje} ${caderno.refeitas_hoje === 1 ? "questão" : "questões"} hoje. Cada questão pode ser refeita 1 vez por dia e conta para a meta.`}
        </p>
        {caderno.total > 0 && caderno.refeitas_hoje < caderno.total && (
          <Link href="/caderno" className={`mt-4 ${BOTAO_CONTORNO}`}>
            Refazer questões do caderno
          </Link>
        )}
      </section>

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

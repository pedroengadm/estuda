import Link from "next/link";
import type { ReactNode } from "react";
import { ComoFunciona } from "@/components/como-funciona";
import { EditarMeta } from "@/components/editar-meta";
import {
  IconeAlvo,
  IconeCheck,
  IconeEstrela,
  IconeFogo,
  IconeLivro,
  IconeRaio,
  IconeRelogio,
  IconeSetaDireita,
} from "@/components/icons";
import { PONTOS_DESFORRA_POR_ACERTO, primeiroNome } from "@/lib/format";
import type { ResumoUsuario } from "@/lib/types";

const ANEL_RAIO = 50;
const ANEL_CIRCUNFERENCIA = 2 * Math.PI * ANEL_RAIO;

function dataDeHoje(): string {
  const data = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "America/Bahia",
  }).format(new Date());
  // Só a primeira letra fica maiúscula: "Quarta-feira, 30 de dezembro".
  return data.charAt(0).toUpperCase() + data.slice(1);
}

function textoDias(n: number): string {
  return `${n} ${n === 1 ? "dia" : "dias"}`;
}

function textoCongelamentos(n: number): string {
  if (n === 0) return "Sem congelamentos disponíveis";
  if (n === 1) return "1 congelamento disponível";
  return `${n} congelamentos disponíveis`;
}

function mensagemOfensiva(metaBatida: boolean, dias: number): string {
  if (metaBatida) return "Chama garantida por hoje.";
  if (dias === 0) return "Bata a meta de hoje para acender a chama.";
  return "Bata a meta de hoje para manter a chama acesa.";
}

type CartaoConcluidoProps = {
  titulo: string;
  detalhe: string;
  href: string;
  rotuloLink: string;
  icone?: ReactNode;
};

function CartaoConcluido({ titulo, detalhe, href, rotuloLink, icone }: CartaoConcluidoProps) {
  return (
    <article className="rounded-2xl bg-emerald-50 p-4">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700">
          {icone ?? <IconeCheck className="h-5 w-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold text-slate-900">{titulo}</h3>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{detalhe}</p>
          <Link
            href={href}
            className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
          >
            {rotuloLink}
            <IconeSetaDireita className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}

type CartaoAtividadeProps = {
  icone: ReactNode;
  titulo: string;
  detalhe: string;
  href: string;
  rotulo: string;
  tom?: "azul" | "neutro";
};

function CartaoAtividade({
  icone,
  titulo,
  detalhe,
  href,
  rotulo,
  tom = "azul",
}: CartaoAtividadeProps) {
  const azul = tom === "azul";
  return (
    <article className="rounded-2xl bg-white p-4 shadow-sm shadow-slate-200/70">
      <div className="flex items-start gap-3">
        <span
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${
            azul ? "bg-blue-50 text-blue-700" : "bg-slate-100 text-slate-600"
          }`}
        >
          {icone}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold text-slate-900">{titulo}</h3>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{detalhe}</p>
          <Link
            href={href}
            className="mt-3 inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-blue-50 px-4 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            {rotulo}
            <IconeSetaDireita className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function HojeConteudo({ resumo }: { resumo: ResumoUsuario }) {
  const hoje = resumo.hoje;
  const meta = resumo.meta_hoje;
  const ofensiva = resumo.ofensiva;
  const sprint = resumo.sprint_hoje;
  const caderno = resumo.caderno;
  const desforra = resumo.desforra_hoje;

  const faltamMeta = Math.max(0, meta.meta - meta.respondidas);
  const percentualMeta = Math.min(100, Math.max(0, meta.percentual));
  const anelOffset = ANEL_CIRCUNFERENCIA * (1 - percentualMeta / 100);
  const aproveitamento =
    resumo.questoes_respondidas > 0
      ? Math.round((100 * resumo.acertos) / resumo.questoes_respondidas)
      : null;

  const simuladoEmAndamento = hoje?.status === "em_andamento" ? hoje : null;
  const simuladoFinalizado = hoje?.status === "finalizado" ? hoje : null;
  const sprintEmAndamento = sprint?.status === "em_andamento" ? sprint : null;
  const sprintFinalizado = sprint?.status === "finalizado" ? sprint : null;
  const cadernoPendente = caderno.total > 0 && caderno.refeitas_hoje < caderno.total;
  const restantesCaderno = Math.max(
    0,
    caderno.total - Math.min(caderno.total, caderno.refeitas_hoje),
  );

  const tipoAcao: "simulado" | "sprint" | "caderno" | "concluido" = !simuladoFinalizado
    ? "simulado"
    : !sprintFinalizado
      ? "sprint"
      : cadernoPendente
        ? "caderno"
        : "concluido";
  const heroConcluido = tipoAcao === "concluido";

  const hero = (() => {
    if (tipoAcao === "simulado") {
      if (simuladoEmAndamento) {
        return {
          eyebrow: "Simulado de hoje",
          titulo: "Seu simulado está em pausa",
          descricao: `${simuladoEmAndamento.respondidas} de ${simuladoEmAndamento.total} questões respondidas. Continue de onde parou.`,
          cta: "Continuar simulado",
          href: "/simulado",
          icone: <IconeAlvo className="h-6 w-6" />,
          progresso: {
            atual: simuladoEmAndamento.respondidas,
            total: simuladoEmAndamento.total,
          },
        };
      }
      return {
        eyebrow: "Simulado de hoje",
        titulo: "Comece pelo simulado",
        descricao: "10 questões do seu concurso para esquentar o dia.",
        cta: "Fazer simulado",
        href: "/simulado",
        icone: <IconeAlvo className="h-6 w-6" />,
        progresso: null,
      };
    }

    if (tipoAcao === "sprint") {
      if (sprintEmAndamento) {
        return {
          eyebrow: "Sprint de hoje",
          titulo: "Seu sprint está em pausa",
          descricao: `${sprintEmAndamento.respondidas} de ${sprintEmAndamento.total} questões respondidas. Continue de onde parou.`,
          cta: "Continuar sprint",
          href: "/sprint",
          icone: <IconeRaio className="h-6 w-6" />,
          progresso: {
            atual: sprintEmAndamento.respondidas,
            total: sprintEmAndamento.total,
          },
        };
      }
      return {
        eyebrow: "Sprint de hoje",
        titulo: "Acelere com um sprint",
        descricao: "5 questões rápidas para ganhar ritmo hoje.",
        cta: "Fazer sprint",
        href: "/sprint",
        icone: <IconeRaio className="h-6 w-6" />,
        progresso: null,
      };
    }

    if (tipoAcao === "caderno") {
      return {
        eyebrow: "Caderno de erros",
        titulo: "Hora de revisar",
        descricao: `${restantesCaderno} ${
          restantesCaderno === 1 ? "questão esperando" : "questões esperando"
        } revisão hoje.`,
        cta: "Revisar o caderno",
        href: "/caderno",
        icone: <IconeLivro className="h-6 w-6" />,
        progresso: null,
      };
    }

    return {
      eyebrow: "Dia concluído",
      titulo: "Tudo feito por hoje",
      descricao: "Você concluiu tudo o que tinha para hoje. Aproveite o descanso.",
      cta: "Ver meu desempenho",
      href: "/desempenho",
      icone: <IconeCheck className="h-6 w-6" />,
      progresso: null,
    };
  })();

  const rotuloSecao = heroConcluido
    ? "Resumo de hoje"
    : tipoAcao === "caderno"
      ? "Concluídos hoje"
      : "Também hoje";

  return (
    <div className="animate-fade-up space-y-6">
      <header>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="min-w-0 flex-1 basis-48">
            <p className="text-sm font-medium text-slate-600">{dataDeHoje()}</p>
            <h1 className="mt-0.5 break-words text-2xl font-extrabold tracking-tight text-slate-900">
              Olá, {primeiroNome(resumo.nome)}
            </h1>
          </div>
          <span
            aria-label={`${resumo.pontos_totais} pontos`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold tabular-nums text-blue-700"
          >
            <IconeEstrela className="h-3.5 w-3.5" />
            {resumo.pontos_totais} pts
          </span>
        </div>
        <p className="mt-1 text-sm leading-snug text-slate-600">
          {resumo.concurso.nome} · {resumo.cargo.nome}
        </p>
      </header>

      <section
        aria-labelledby="titulo-acao-principal"
        className={`relative overflow-hidden rounded-[28px] p-5 text-white shadow-lg ${
          heroConcluido
            ? "bg-gradient-to-br from-emerald-800 to-emerald-700 shadow-emerald-800/20"
            : "bg-gradient-to-br from-blue-800 to-blue-700 shadow-blue-800/25"
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -left-10 h-36 w-36 rounded-full bg-white/5"
        />
        <div className="relative">
          <div className="flex items-start justify-between gap-3">
            <p
              className={`text-xs font-bold uppercase tracking-[0.14em] ${
                heroConcluido ? "text-emerald-50" : "text-blue-50"
              }`}
            >
              {hero.eyebrow}
            </p>
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/15 text-white">
              {hero.icone}
            </span>
          </div>
          <h2
            id="titulo-acao-principal"
            className="mt-2 text-2xl font-extrabold leading-tight tracking-tight"
          >
            {hero.titulo}
          </h2>
          <p
            className={`mt-1.5 text-sm leading-relaxed ${
              heroConcluido ? "text-emerald-50" : "text-blue-50"
            }`}
          >
            {hero.descricao}
          </p>
          {hero.progresso && (
            <div
              className="mt-4"
              role="progressbar"
              aria-label={hero.cta === "Continuar simulado" ? "Progresso do simulado de hoje" : "Progresso do sprint de hoje"}
              aria-valuemin={0}
              aria-valuemax={hero.progresso.total}
              aria-valuenow={hero.progresso.atual}
            >
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-white transition-all"
                  style={{
                    width: `${Math.min(100, (hero.progresso.atual / hero.progresso.total) * 100)}%`,
                  }}
                />
              </div>
            </div>
          )}
          <Link
            href={hero.href}
            className={`mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 text-base font-bold shadow-sm transition active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              heroConcluido ? "text-emerald-700 hover:bg-emerald-50" : "text-blue-700 hover:bg-blue-50"
            }`}
          >
            {hero.cta}
            <IconeSetaDireita className="h-5 w-5" />
          </Link>
        </div>
      </section>

      <section
        aria-labelledby="titulo-meta"
        className="rounded-3xl bg-white p-5 shadow-sm shadow-slate-200/70"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-3">
          <h2
            id="titulo-meta"
            className="text-xs font-bold uppercase tracking-[0.14em] text-slate-600"
          >
            Meta e ofensiva
          </h2>
          <EditarMeta metaDiaria={resumo.meta_diaria} metaHoje={meta.meta} />
        </div>

        <div className="mt-4 flex items-center gap-4">
          <div
            className="relative h-[104px] w-[104px] shrink-0"
            role="progressbar"
            aria-label="Progresso da meta de hoje"
            aria-valuemin={0}
            aria-valuemax={meta.meta}
            aria-valuenow={Math.min(meta.respondidas, meta.meta)}
            aria-valuetext={`${meta.respondidas} de ${meta.meta} questões (${meta.percentual}%)`}
          >
            <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
              <circle
                cx="60"
                cy="60"
                r={ANEL_RAIO}
                className="fill-none stroke-slate-100"
                strokeWidth="10"
              />
              <circle
                cx="60"
                cy="60"
                r={ANEL_RAIO}
                className={`fill-none motion-reduce:transition-none transition-[stroke-dashoffset] duration-700 ${
                  meta.batida ? "stroke-emerald-500" : "stroke-blue-600"
                }`}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={ANEL_CIRCUNFERENCIA}
                strokeDashoffset={anelOffset}
                transform="rotate(-90 60 60)"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <p className="text-2xl font-extrabold leading-none tabular-nums tracking-tight text-slate-900">
                {meta.respondidas}
                <span className="text-sm font-bold text-slate-600">/{meta.meta}</span>
              </p>
              <p className="mt-1 text-[11px] font-bold uppercase tracking-wide text-slate-600">
                {meta.percentual}%
              </p>
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-orange-100 text-orange-700">
                <IconeFogo className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-2xl font-extrabold leading-none tabular-nums text-slate-900">
                  {ofensiva.atual}{" "}
                  <span className="text-sm font-bold text-orange-700">
                    {ofensiva.atual === 1 ? "dia" : "dias"}
                  </span>
                </p>
                <p className="mt-0.5 text-xs font-semibold text-orange-700">de ofensiva</p>
              </div>
            </div>
            <p className="mt-2 text-sm font-medium leading-snug text-slate-700">
              {mensagemOfensiva(meta.batida, ofensiva.atual)}
            </p>
            <p className="mt-1.5 text-xs text-slate-600">
              Recorde: {textoDias(ofensiva.recorde)}
            </p>
            <p className="text-xs text-slate-600">{textoCongelamentos(ofensiva.congelamentos)}</p>
          </div>
        </div>

        <p
          className={`mt-4 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
            meta.batida ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-blue-700"
          }`}
        >
          {meta.batida
            ? `Meta batida! +${meta.pontos_bonus} pontos creditados hoje.`
            : `Faltam ${faltamMeta} ${faltamMeta === 1 ? "questão" : "questões"} para bater a meta.`}
        </p>

        {ofensiva.congelou_ultimo_dia && (
          <p className="mt-3 rounded-xl bg-blue-50 px-3.5 py-2.5 text-xs leading-relaxed text-blue-800">
            Um congelamento foi usado ontem e manteve sua ofensiva.
          </p>
        )}

        {meta.mudou_para_amanha && (
          <p className="mt-3 rounded-xl bg-blue-50 px-3.5 py-2.5 text-xs leading-relaxed text-blue-800">
            Nova meta de <strong>{resumo.meta_diaria}</strong> salva. Ela passa a valer a partir de
            amanhã; hoje continua valendo <strong>{meta.meta}</strong>.
          </p>
        )}
      </section>

      <section aria-labelledby="titulo-outras" className="space-y-3">
        <h2 id="titulo-outras" className="text-sm font-bold text-slate-900">
          {rotuloSecao}
        </h2>

        {tipoAcao !== "simulado" && simuladoFinalizado && (
          <CartaoConcluido
            titulo="Simulado concluído"
            detalhe={`${simuladoFinalizado.acertos ?? 0} de ${simuladoFinalizado.total} acertos · +${simuladoFinalizado.pontos ?? 0} pontos`}
            href={`/simulado/resultado?simulado=${simuladoFinalizado.simulado_id}`}
            rotuloLink="Ver resultado"
            icone={<IconeAlvo className="h-5 w-5" />}
          />
        )}

        {tipoAcao !== "sprint" && sprintEmAndamento && (
          <CartaoAtividade
            icone={<IconeRaio className="h-5 w-5" />}
            titulo="Sprint em andamento"
            detalhe={`${sprintEmAndamento.respondidas} de ${sprintEmAndamento.total} questões respondidas.`}
            href="/sprint"
            rotulo="Continuar sprint"
          />
        )}

        {tipoAcao !== "sprint" && sprint === null && (
          <CartaoAtividade
            icone={<IconeRaio className="h-5 w-5" />}
            titulo="Sprint de 5 questões"
            detalhe="Disponível hoje · leva poucos minutos."
            href="/sprint"
            rotulo="Fazer sprint"
          />
        )}

        {tipoAcao !== "sprint" && sprintFinalizado && (
          <CartaoConcluido
            titulo="Sprint concluído"
            detalhe={`${sprintFinalizado.acertos} de ${sprintFinalizado.total} acertos · +${sprintFinalizado.pontos ?? 0} pontos`}
            href={`/sprint/resultado?sprint=${sprintFinalizado.id}`}
            rotuloLink="Ver resultado"
            icone={<IconeRaio className="h-5 w-5" />}
          />
        )}

        {desforra.id && desforra.status === "em_andamento" && (
          <CartaoAtividade
            icone={<IconeRelogio className="h-5 w-5" />}
            titulo="Desforra em andamento"
            detalhe={`${desforra.respondidas} de ${desforra.total} questões respondidas · o prazo continua correndo.`}
            href="/desforra"
            rotulo="Continuar Desforra"
          />
        )}

        {desforra.id && desforra.status === "finalizado" && (
          <CartaoConcluido
            titulo="Desforra concluída"
            detalhe={`${desforra.acertos} de ${desforra.total} acertos · +${desforra.pontos ?? 0} pontos`}
            href={`/desforra/resultado?desforra=${desforra.id}`}
            rotuloLink="Ver resultado"
            icone={<IconeRelogio className="h-5 w-5" />}
          />
        )}

        {!desforra.id && desforra.disponivel && (
          <CartaoAtividade
            icone={<IconeRelogio className="h-5 w-5" />}
            titulo="Desforra opcional"
            detalhe={`Até ${Math.min(5, desforra.elegiveis)} erradas do simulado de hoje · ${
              desforra.tempo_por_questao_seg ?? "tempo não informado"
            }${desforra.tempo_por_questao_seg ? " s por questão" : ""} · ${PONTOS_DESFORRA_POR_ACERTO} pontos por acerto.`}
            href="/desforra"
            rotulo="Fazer Desforra"
          />
        )}

        {tipoAcao !== "caderno" && caderno.total === 0 && (
          <CartaoAtividade
            icone={<IconeLivro className="h-5 w-5" />}
            titulo="Caderno de erros"
            detalhe="Nenhum erro para revisar por enquanto."
            href="/caderno"
            rotulo="Abrir caderno"
            tom="neutro"
          />
        )}

        {tipoAcao !== "caderno" && caderno.total > 0 && cadernoPendente && (
          <CartaoAtividade
            icone={<IconeLivro className="h-5 w-5" />}
            titulo="Caderno de erros"
            detalhe={`${restantesCaderno} ${
              restantesCaderno === 1 ? "questão para revisar" : "questões para revisar"
            }`}
            href="/caderno"
            rotulo="Revisar"
          />
        )}

        {tipoAcao !== "caderno" && caderno.total > 0 && !cadernoPendente && (
          <CartaoConcluido
            titulo="Caderno revisado hoje"
            detalhe={`${Math.min(caderno.refeitas_hoje, caderno.total)} de ${caderno.total} ${
              caderno.total === 1 ? "questão refeita" : "questões refeitas"
            }`}
            href="/caderno"
            rotuloLink="Abrir caderno"
            icone={<IconeLivro className="h-5 w-5" />}
          />
        )}
      </section>

      {aproveitamento !== null && (
        <Link
          href="/desempenho"
          className="flex items-center gap-4 rounded-3xl bg-white p-5 shadow-sm shadow-slate-200/70 transition hover:bg-blue-50/40 active:scale-[0.995] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-600">
              Aproveitamento geral
            </p>
            <p className="mt-1.5 text-2xl font-extrabold leading-none tabular-nums text-slate-900">
              {aproveitamento}%
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {resumo.acertos} de {resumo.questoes_respondidas} questões respondidas
            </p>
            <div
              className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-label="Aproveitamento geral"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={aproveitamento}
            >
              <div
                className="h-full rounded-full bg-blue-600"
                style={{ width: `${aproveitamento}%` }}
              />
            </div>
          </div>
          <IconeSetaDireita className="h-5 w-5 shrink-0 text-slate-500" />
        </Link>
      )}

      <div className="flex justify-center pt-1">
        <ComoFunciona pontosBonus={meta.pontos_bonus} />
      </div>

      <p className="text-center text-xs leading-relaxed text-slate-600">
        Versão de demonstração: as questões atuais são fictícias (banca Teste).
      </p>
    </div>
  );
}

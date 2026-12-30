import Link from "next/link";
import { ComoFunciona } from "@/components/como-funciona";
import { EditarMeta } from "@/components/editar-meta";
import { IconeCheck, IconeEstrela, IconeFogo } from "@/components/icons";
import { primeiroNome } from "@/lib/format";
import type { ResumoUsuario } from "@/lib/types";

function textoTempo(n: number): string {
  return `${n} ${n === 1 ? "dia" : "dias"}`;
}

function LinhaAcao({
  titulo,
  texto,
  href,
}: {
  titulo: string;
  texto: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="flex min-h-[66px] items-center justify-between gap-4 border-b border-[#0b1220]/10 py-3 transition hover:text-[#a77b18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a77b18]"
    >
      <span className="min-w-0">
        <span className="block text-[13px] font-extrabold tracking-[-0.01em] text-[#0b1220]">
          {titulo}
        </span>
        <span className="mt-1 block text-[11px] leading-snug text-[#667085]">{texto}</span>
      </span>
      <span aria-hidden="true" className="shrink-0 text-xl font-light leading-none text-[#434e61]">
        ›
      </span>
    </Link>
  );
}

export function HojeConteudo({ resumo }: { resumo: ResumoUsuario }) {
  const { hoje, meta_hoje: meta, ofensiva, sprint_hoje: sprint, caderno, desforra_hoje: desforra } =
    resumo;

  const simIniciado = hoje?.status === "em_andamento" ? hoje : null;
  const simFinalizado = hoje?.status === "finalizado" ? hoje : null;
  const sprintAndamento = sprint?.status === "em_andamento" ? sprint : null;
  const sprintFinalizado = sprint?.status === "finalizado" ? sprint : null;
  const desforraAndamento =
    desforra.id && desforra.status === "em_andamento" ? desforra : null;
  const desforraFinalizada =
    desforra.id && desforra.status === "finalizado" ? desforra : null;

  const refeitas = Math.min(caderno.total, caderno.refeitas_hoje);
  const restantesCaderno = Math.max(0, caderno.total - refeitas);
  const cadernoPendente = caderno.total > 0 && restantesCaderno > 0;
  const faltamMeta = Math.max(0, meta.meta - meta.respondidas);
  const percentualMeta = Math.min(100, Math.max(0, meta.percentual));
  const aproveitamento =
    resumo.questoes_respondidas > 0
      ? Math.round((100 * resumo.acertos) / resumo.questoes_respondidas)
      : null;

  const hero: {
    eyebrow: string;
    numero: string;
    sufixo: string;
    detalhe: string;
    cta: string;
    href: string;
    progresso: { atual: number; total: number } | null;
  } = (() => {
    if (simIniciado) {
      return {
        eyebrow: "Simulado de hoje",
        numero: String(simIniciado.respondidas),
        sufixo: `de ${simIniciado.total} questões`,
        detalhe: "Continue de onde parou.",
        cta: "Continuar simulado",
        href: "/simulado",
        progresso: { atual: simIniciado.respondidas, total: simIniciado.total },
      };
    }
    if (!simFinalizado) {
      return {
        eyebrow: "Simulado de hoje",
        numero: "10",
        sufixo: "questões",
        detalhe: "Seu treino diário começa aqui.",
        cta: "Começar simulado",
        href: "/simulado",
        progresso: { atual: 0, total: 10 },
      };
    }
    if (sprintAndamento) {
      return {
        eyebrow: "Sprint de hoje",
        numero: String(sprintAndamento.respondidas),
        sufixo: `de ${sprintAndamento.total} questões`,
        detalhe: "Continue o sprint rápido.",
        cta: "Continuar sprint",
        href: "/sprint",
        progresso: { atual: sprintAndamento.respondidas, total: sprintAndamento.total },
      };
    }
    if (!sprintFinalizado) {
      return {
        eyebrow: "Sprint de hoje",
        numero: "5",
        sufixo: "questões",
        detalhe: "Rápido, para o intervalo.",
        cta: "Fazer sprint",
        href: "/sprint",
        progresso: { atual: 0, total: 5 },
      };
    }
    if (desforraAndamento) {
      return {
        eyebrow: "Desforra em andamento",
        numero: String(desforraAndamento.respondidas),
        sufixo: `de ${desforraAndamento.total} questões`,
        detalhe: "O prazo continua correndo.",
        cta: "Continuar Desforra",
        href: "/desforra",
        progresso: { atual: desforraAndamento.respondidas, total: desforraAndamento.total },
      };
    }
    if (cadernoPendente) {
      return {
        eyebrow: "Caderno de erros",
        numero: String(restantesCaderno),
        sufixo: restantesCaderno === 1 ? "questão para revisar" : "questões para revisar",
        detalhe: "Revise o que errou hoje.",
        cta: "Revisar o caderno",
        href: "/caderno",
        progresso: { atual: refeitas, total: caderno.total },
      };
    }
    return {
      eyebrow: "Dia concluído",
      numero: String(ofensiva.atual),
      sufixo: ofensiva.atual === 1 ? "dia de ofensiva" : "dias de ofensiva",
      detalhe: "Você concluiu o treino de hoje.",
      cta: "Ver meu desempenho",
      href: "/desempenho",
      progresso: { atual: 100, total: 100 },
    };
  })();

  const streakLabel =
    ofensiva.atual > 0
      ? `${textoTempo(ofensiva.atual)} ${ofensiva.atual === 1 ? "seguido" : "seguidos"}`
      : "comece hoje";

  return (
    <div className="animate-fade-up space-y-6">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[31px] font-extrabold leading-none tracking-[-0.05em] text-[#0b1220]">
            Seu treino de hoje
          </h1>
          <p className="mt-2 text-xs text-[#667085]">
            Olá, {primeiroNome(resumo.nome)} · foco no que importa.
          </p>
        </div>
        <span
          aria-label={`${resumo.pontos_totais} pontos`}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#0b1220]/10 bg-[#fffdf8] px-3 py-1.5 text-xs font-bold tabular-nums text-[#0b1220]"
        >
          <IconeEstrela className="h-3.5 w-3.5 text-[#e4b94f]" />
          {resumo.pontos_totais} pts
        </span>
      </header>

      <section
        aria-labelledby="titulo-acao-principal"
        className="rounded-[28px] bg-[#08101f] p-5 text-white shadow-[0_14px_30px_rgba(8,16,31,0.18)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#e4b94f]">
              {hero.eyebrow}
            </p>
            <h2 id="titulo-acao-principal" className="sr-only">
              {hero.cta}
            </h2>
            <div className="mt-4 flex items-baseline gap-2.5">
              <span className="text-[54px] font-extrabold leading-[0.85] tracking-[-0.05em] tabular-nums text-[#fbf8f2]">
                {hero.numero}
              </span>
              <span className="text-xs text-[#b6bfce]">{hero.sufixo}</span>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-[#e4b94f]/10 px-3 py-1.5 text-[10.5px] font-bold text-[#e4b94f]">
            {streakLabel}
          </span>
        </div>

        {hero.progresso && (
          <div
            className="mt-5 h-1 w-full overflow-hidden rounded-full bg-[#223552]"
            role="progressbar"
            aria-label="Progresso da atividade principal"
            aria-valuemin={0}
            aria-valuemax={hero.progresso.total}
            aria-valuenow={hero.progresso.atual}
          >
            <div
              className="h-full rounded-full bg-[#e4b94f] transition-all"
              style={{
                width: `${Math.min(100, (hero.progresso.atual / Math.max(1, hero.progresso.total)) * 100)}%`,
              }}
            />
          </div>
        )}

        <p className="mt-4 text-xs leading-relaxed text-[#b6bfce]">{hero.detalhe}</p>

        <Link
          href={hero.href}
          className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#e4b94f] px-5 text-sm font-extrabold text-[#0b1220] transition hover:bg-[#edc45f] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0cf7a]"
        >
          {hero.cta}
        </Link>
      </section>

      <section aria-label="Atividades de hoje">
        {simFinalizado && (
          <LinhaAcao
            titulo="Simulado concluído"
            texto={`${simFinalizado.acertos ?? 0} de ${simFinalizado.total} acertos · +${simFinalizado.pontos ?? 0} pontos`}
            href={`/simulado/resultado?simulado=${simFinalizado.simulado_id}`}
          />
        )}

        <LinhaAcao
          titulo="Sprint de 5"
          texto={
            sprintFinalizado
              ? `Concluído · +${sprintFinalizado.pontos ?? 0} pontos`
              : sprintAndamento
                ? `${sprintAndamento.respondidas} de ${sprintAndamento.total} respondidas`
                : "Rápido, para o intervalo"
          }
          href={sprintFinalizado ? `/sprint/resultado?sprint=${sprintFinalizado.id}` : "/sprint"}
        />

        <LinhaAcao
          titulo="Desforra"
          texto={
            desforraFinalizada
              ? `Concluída · +${desforraFinalizada.pontos ?? 0} pontos`
              : desforraAndamento
                ? `${desforraAndamento.respondidas} de ${desforraAndamento.total} respondidas`
                : "Refaça o que errou, vale 1,5x"
          }
          href={desforraFinalizada ? `/desforra/resultado?desforra=${desforraFinalizada.id}` : "/desforra"}
        />

        <LinhaAcao
          titulo="Caderno de erros"
          texto={
            caderno.total === 0
              ? "Nenhum erro para revisar por enquanto"
              : `${refeitas} de ${caderno.total} refeitas hoje`
          }
          href="/caderno"
        />

        <LinhaAcao
          titulo="Seu ponto de atenção"
          texto={
            aproveitamento !== null
              ? `Aproveitamento geral de ${aproveitamento}%`
              : "Acompanhe seu aproveitamento e pontos de atenção"
          }
          href="/desempenho"
        />

        <LinhaAcao
          titulo="Materiais"
          texto="PDFs das provas e módulos de estudo do seu plano"
          href="/materiais"
        />
      </section>

      <section
        aria-labelledby="titulo-meta"
        className="rounded-[28px] bg-[#fffdf8] p-5 shadow-sm shadow-slate-200/60"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="titulo-meta"
            className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#667085]"
          >
            Meta e ofensiva
          </h2>
          <EditarMeta metaDiaria={resumo.meta_diaria} metaHoje={meta.meta} />
        </div>

        <div className="mt-4">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-3xl font-extrabold leading-none tabular-nums tracking-tight text-[#0b1220]">
              {meta.respondidas}
              <span className="text-sm font-bold text-[#667085]">/{meta.meta}</span>
            </p>
            <p className="text-xs font-bold tabular-nums text-[#a77b18]">{percentualMeta}%</p>
          </div>
          <div
            className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#efe7d7]"
            role="progressbar"
            aria-label="Progresso da meta de hoje"
            aria-valuemin={0}
            aria-valuemax={meta.meta}
            aria-valuenow={Math.min(meta.respondidas, meta.meta)}
          >
            <div
              className={`h-full rounded-full transition-all ${meta.batida ? "bg-emerald-600" : "bg-[#e4b94f]"}`}
              style={{ width: `${percentualMeta}%` }}
            />
          </div>
          <p
            className={`mt-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
              meta.batida ? "bg-emerald-50 text-emerald-800" : "bg-[#f3ead6] text-[#7d5c12]"
            }`}
          >
            {meta.batida
              ? `Meta batida! +${meta.pontos_bonus} pontos creditados hoje.`
              : `Faltam ${faltamMeta} ${faltamMeta === 1 ? "questão" : "questões"} para bater a meta.`}
          </p>
        </div>

        <div className="mt-4 flex items-center gap-3 rounded-2xl bg-[#08101f] p-4 text-[#fbf8f2]">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#e4b94f]/15 text-[#e4b94f]">
            <IconeFogo className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xl font-extrabold leading-none tabular-nums">
              {ofensiva.atual}{" "}
              <span className="text-xs font-semibold text-[#e4b94f]">
                {ofensiva.atual === 1 ? "dia" : "dias"} de ofensiva
              </span>
            </p>
            <p className="mt-1 text-[11px] text-[#b6bfce]">
              Recorde: {textoTempo(ofensiva.recorde)} ·{" "}
              {ofensiva.congelamentos === 0
                ? "sem congelamentos"
                : `${ofensiva.congelamentos} ${ofensiva.congelamentos === 1 ? "congelamento" : "congelamentos"}`}
            </p>
          </div>
          {meta.batida && <IconeCheck className="h-5 w-5 shrink-0 text-[#e4b94f]" />}
        </div>

        {ofensiva.congelou_ultimo_dia && (
          <p className="mt-3 rounded-xl bg-[#f3ead6] px-3.5 py-2.5 text-xs leading-relaxed text-[#7d5c12]">
            Um congelamento foi usado ontem e manteve sua ofensiva.
          </p>
        )}
        {meta.mudou_para_amanha && (
          <p className="mt-3 rounded-xl bg-[#f3ead6] px-3.5 py-2.5 text-xs leading-relaxed text-[#7d5c12]">
            Nova meta de <strong>{resumo.meta_diaria}</strong> salva. Ela passa a valer a partir de
            amanhã; hoje continua valendo <strong>{meta.meta}</strong>.
          </p>
        )}
      </section>

      <div className="flex justify-center pt-1">
        <ComoFunciona pontosBonus={meta.pontos_bonus} />
      </div>

      <p className="pb-2 text-center text-[11px] leading-relaxed text-[#7e8798]">
        Versão de demonstração: as questões atuais são fictícias (banca Teste).
      </p>
    </div>
  );
}

import type { ReactNode } from "react";
import Link from "next/link";
import { ComoFunciona } from "@/components/como-funciona";
import { EditarMeta } from "@/components/editar-meta";
import {
  IconeAlvo,
  IconeCheck,
  IconeEstrela,
  IconeFogo,
  IconeLivro,
  IconeRaio,
  IconeRepetir,
  IconeTreino,
} from "@/components/icons";
import { primeiroNome } from "@/lib/format";
import type { DesempenhoMateria, ResumoUsuario } from "@/lib/types";

function textoTempo(n: number): string {
  return `${n} ${n === 1 ? "dia" : "dias"}`;
}

function LinhaAcao({
  titulo,
  texto,
  href,
  icone,
  iconeClasse,
}: {
  titulo: string;
  texto: string;
  href: string;
  icone: ReactNode;
  iconeClasse: string;
}) {
  return (
    <Link
      href={href}
      className="flex min-h-[78px] items-center gap-3 border-b border-[#0b1220]/10 py-3.5 transition hover:text-[#a77b18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a77b18]"
    >
      <span
        aria-hidden="true"
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${iconeClasse}`}
      >
        {icone}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-extrabold tracking-[-0.01em] text-[#0b1220]">
          {titulo}
        </span>
        <span className="mt-1 block text-sm leading-snug text-[#4f5b6e]">{texto}</span>
      </span>
      <span aria-hidden="true" className="shrink-0 text-2xl font-light leading-none text-[#434e61]">
        ›
      </span>
    </Link>
  );
}

export function HojeConteudo({
  resumo,
  desempenho,
  mostrarAvisoDemo,
}: {
  resumo: ResumoUsuario;
  desempenho: DesempenhoMateria[];
  mostrarAvisoDemo: boolean;
}) {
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

  const materiasComDados = desempenho.filter((m) => m.total >= 5);
  const pontoAtencao =
    materiasComDados.length > 0
      ? [...materiasComDados].sort(
          (a, b) =>
            a.percentual - b.percentual ||
            b.total - a.total ||
            a.materia.localeCompare(b.materia, "pt-BR"),
        )[0]
      : null;

  const hero: {
    eyebrow: string;
    numero: string;
    sufixo: string;
    detalhe: string;
    cta: string;
    href: string;
  } = (() => {
    if (simIniciado) {
      return {
        eyebrow: "Simulado de hoje",
        numero: String(simIniciado.respondidas),
        sufixo: `de ${simIniciado.total} questões`,
        detalhe: "Continue de onde parou.",
        cta: "Continuar simulado",
        href: "/simulado",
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
      };
    }
    if (sprintAndamento) {
      return {
        eyebrow: "Desafio rápido de hoje",
        numero: String(sprintAndamento.respondidas),
        sufixo: `de ${sprintAndamento.total} questões`,
        detalhe: "Continue o desafio rápido.",
        cta: "Continuar desafio rápido",
        href: "/sprint",
      };
    }
    if (!sprintFinalizado) {
      return {
        eyebrow: "Desafio rápido de hoje",
        numero: "5",
        sufixo: "questões",
        detalhe: "Para o intervalo.",
        cta: "Fazer desafio rápido",
        href: "/sprint",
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
      };
    }
    return {
      eyebrow: "Dia concluído",
      numero: String(ofensiva.atual),
      sufixo: ofensiva.atual === 1 ? "dia de ofensiva" : "dias de ofensiva",
      detalhe: "Você concluiu o treino de hoje.",
      cta: "Ver meu desempenho",
      href: "/desempenho",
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
          <p className="mt-2 text-sm text-[#4f5b6e]">
            Olá, {primeiroNome(resumo.nome)} · foco no que importa.
          </p>
        </div>
        <span
          aria-label={`${resumo.pontos_totais} pontos`}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#0b1220]/10 bg-[#fffdf8] px-3 py-1.5 text-sm font-bold tabular-nums text-[#0b1220]"
        >
          <IconeEstrela className="h-4 w-4 text-[#e4b94f]" />
          {resumo.pontos_totais} pts
        </span>
      </header>

      <section
        aria-labelledby="titulo-acao-principal"
        className="rounded-[28px] bg-[#08101f] p-5 text-white shadow-[0_14px_30px_rgba(8,16,31,0.18)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-extrabold uppercase tracking-[0.14em] text-[#e4b94f]">
              {hero.eyebrow}
            </p>
            <h2 id="titulo-acao-principal" className="sr-only">
              {hero.cta}
            </h2>
            <div className="mt-4 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <span className="text-[54px] font-extrabold leading-[0.85] tracking-[-0.05em] tabular-nums text-[#fbf8f2]">
                {hero.numero}
              </span>
              <span className="text-sm text-[#d7deea]">{hero.sufixo}</span>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-[#e4b94f]/10 px-3 py-1.5 text-sm font-bold text-[#e4b94f]">
            {streakLabel}
          </span>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#d7deea]">{hero.detalhe}</p>

        <Link
          href={hero.href}
          className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#e4b94f] px-5 text-base font-extrabold text-[#0b1220] transition hover:bg-[#edc45f] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0cf7a]"
        >
          {hero.cta}
        </Link>

        <div className="mt-5 border-t border-white/10 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#fbf8f2]">
                Meta de hoje: {meta.respondidas} de {meta.meta}
              </p>
              <p className="mt-0.5 text-sm text-[#d7deea]">
                {percentualMeta}% da meta · bônus +{meta.pontos_bonus}
              </p>
            </div>
            <EditarMeta metaDiaria={resumo.meta_diaria} metaHoje={meta.meta} />
          </div>

          <div
            className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#223552]"
            role="progressbar"
            aria-label="Progresso da meta de hoje"
            aria-valuemin={0}
            aria-valuemax={meta.meta}
            aria-valuenow={Math.min(meta.respondidas, meta.meta)}
          >
            <div
              className={`h-full rounded-full transition-all ${meta.batida ? "bg-emerald-400" : "bg-[#e4b94f]"}`}
              style={{ width: `${percentualMeta}%` }}
            />
          </div>

          <p
            className={`mt-3 text-sm font-semibold leading-relaxed ${
              meta.batida ? "text-emerald-300" : "text-[#f0cf7a]"
            }`}
          >
            {meta.batida
              ? `Meta batida! +${meta.pontos_bonus} pontos creditados hoje.`
              : `Faltam ${faltamMeta} ${faltamMeta === 1 ? "questão" : "questões"} para bater a meta.`}
          </p>

          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-[#0d1b31] p-3.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#e4b94f]/15 text-[#e4b94f]">
              <IconeFogo className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold leading-snug text-[#fbf8f2]">
                {ofensiva.atual} {ofensiva.atual === 1 ? "dia" : "dias"} de ofensiva
              </p>
              <p className="mt-1 text-sm leading-snug text-[#d7deea]">
                Recorde: {textoTempo(ofensiva.recorde)} ·{" "}
                {ofensiva.congelamentos === 0
                  ? "sem congelamentos"
                  : `${ofensiva.congelamentos} ${ofensiva.congelamentos === 1 ? "congelamento" : "congelamentos"}`}
              </p>
            </div>
            {meta.batida && <IconeCheck className="h-5 w-5 shrink-0 text-[#e4b94f]" />}
          </div>

          {ofensiva.congelou_ultimo_dia && (
            <p className="mt-3 rounded-xl bg-white/5 px-3.5 py-2.5 text-sm leading-relaxed text-[#f0cf7a]">
              Um congelamento foi usado ontem e manteve sua ofensiva.
            </p>
          )}
          {meta.mudou_para_amanha && (
            <p className="mt-3 rounded-xl bg-white/5 px-3.5 py-2.5 text-sm leading-relaxed text-[#f0cf7a]">
              Nova meta de <strong>{resumo.meta_diaria}</strong> salva. Ela passa a valer a partir de
              amanhã; hoje continua valendo <strong>{meta.meta}</strong>.
            </p>
          )}
        </div>
      </section>

      <section aria-label="Atividades de hoje">
        {simFinalizado && (
          <LinhaAcao
            titulo="Simulado concluído"
            texto={`${simFinalizado.acertos ?? 0} de ${simFinalizado.total} acertos · +${simFinalizado.pontos ?? 0} pontos`}
            href={`/simulado/resultado?simulado=${simFinalizado.simulado_id}`}
            icone={<IconeCheck className="h-5 w-5" strokeWidth={1.7} />}
            iconeClasse="bg-[#e7f1ed] text-[#1f6b4f]"
          />
        )}

        <LinhaAcao
          titulo="Desafio rápido"
          texto={
            sprintFinalizado
              ? `Concluído · +${sprintFinalizado.pontos ?? 0} pontos`
              : sprintAndamento
                ? `${sprintAndamento.respondidas} de ${sprintAndamento.total} respondidas`
                : "5 questões para o intervalo"
          }
          href={sprintFinalizado ? `/sprint/resultado?sprint=${sprintFinalizado.id}` : "/sprint"}
          icone={<IconeRaio className="h-5 w-5" strokeWidth={1.7} />}
          iconeClasse="bg-[#f6eedc] text-[#8a6110]"
        />

        <LinhaAcao
          titulo="Treino livre"
          texto="Monte uma rodada de 10, 20 ou 30 questões reais"
          href="/treino-livre"
          icone={<IconeTreino className="h-5 w-5" strokeWidth={1.7} />}
          iconeClasse="bg-[#e7f1ed] text-[#1f6b4f]"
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
          icone={<IconeRepetir className="h-5 w-5" strokeWidth={1.7} />}
          iconeClasse="bg-[#f5e8e9] text-[#7b2d35]"
        />

        <LinhaAcao
          titulo="Caderno de erros"
          texto={
            caderno.total === 0
              ? "Nenhum erro para revisar por enquanto"
              : `${refeitas} de ${caderno.total} refeitas hoje`
          }
          href="/caderno"
          icone={<IconeLivro className="h-5 w-5" strokeWidth={1.7} />}
          iconeClasse="bg-[#e8edf5] text-[#0b1f3a]"
        />

        <LinhaAcao
          titulo="Seu ponto de atenção"
          texto={
            pontoAtencao
              ? `${pontoAtencao.materia} · ${pontoAtencao.percentual}% de aproveitamento`
              : "Responda mais questões para descobrir"
          }
          href="/desempenho"
          icone={<IconeAlvo className="h-5 w-5" strokeWidth={1.7} />}
          iconeClasse="bg-[#fbeee2] text-[#b5541c]"
        />
      </section>

      <div className="flex justify-center pt-1">
        <ComoFunciona pontosBonus={meta.pontos_bonus} />
      </div>

      {mostrarAvisoDemo && (
        <p className="pb-2 text-center text-sm leading-relaxed text-[#5f6b7f]">
          Versão de demonstração: as questões atuais são fictícias (banca Teste).
        </p>
      )}
    </div>
  );
}

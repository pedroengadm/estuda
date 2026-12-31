import Link from "next/link";
import { ComoFunciona } from "@/components/como-funciona";
import { EditarMeta } from "@/components/editar-meta";
import {
  IconeAlvo,
  IconeArquivo,
  IconeCalendario,
  IconeEstrela,
  IconeFogo,
  IconeGrafico,
  IconeLivro,
  IconePlay,
  IconeProva,
  IconeRaio,
  IconeSetaDireita,
  IconeTreino,
  IconeUsuario,
} from "@/components/icons";
import { SinoNotificacoes } from "@/components/sino-notificacoes";
import { montarAvisos } from "@/lib/avisos";
import { primeiroNome } from "@/lib/format";
import type { AnaliseDesempenho, DesempenhoMateriaDetalhe, ResumoUsuario } from "@/lib/types";

const ACOES_RAPIDAS = [
  { href: "/mais/simulados", rotulo: "Simulados", Icone: IconeProva },
  { href: "/treino-livre", rotulo: "Treino Livre", Icone: IconeTreino },
  { href: "/caderno", rotulo: "Caderno de Erros", Icone: IconeLivro },
  { href: "/sprint", rotulo: "Desafios", Icone: IconeRaio },
  { href: "/materiais", rotulo: "Materiais", Icone: IconeArquivo },
] as const;

const MODOS_TREINO = [
  {
    href: "/simulado",
    titulo: "Simulado Diário",
    descricao: "10 questões por dia para manter o ritmo",
    Icone: IconeCalendario,
  },
  {
    href: "/mais/simulados",
    titulo: "Simulados",
    descricao: "Provas por ano e simulado misto",
    Icone: IconeProva,
  },
  {
    href: "/treino-livre",
    titulo: "Treino Livre",
    descricao: "Rodadas de 10, 20 ou 30 questões",
    Icone: IconeTreino,
  },
  {
    href: "/sprint",
    titulo: "Desafio Rápido",
    descricao: "5 questões em rodadas especiais",
    Icone: IconeRaio,
  },
] as const;

function corPorPercentual(percentual: number) {
  if (percentual >= 70) {
    return { texto: "text-emerald-400", barra: "bg-emerald-400" };
  }
  if (percentual >= 50) {
    return { texto: "text-[#ffd21f]", barra: "bg-[#ffd21f]" };
  }
  if (percentual >= 40) {
    return { texto: "text-orange-300", barra: "bg-orange-400" };
  }
  return { texto: "text-slate-200", barra: "bg-slate-500" };
}

function ProgressRing({ percentual }: { percentual: number | null }) {
  const valor = Math.min(100, Math.max(0, percentual ?? 0));
  const raio = 40;
  const circunferencia = 2 * Math.PI * raio;
  return (
    <div className="relative grid h-[88px] w-[88px] shrink-0 place-items-center lg:h-[104px] lg:w-[104px]">
      <svg
        viewBox="0 0 96 96"
        className="h-full w-full -rotate-90"
        role="img"
        aria-label={`Aproveitamento geral: ${valor}%`}
      >
        <circle cx="48" cy="48" r={raio} fill="none" stroke="#1b2b43" strokeWidth="8" />
        <circle
          cx="48"
          cy="48"
          r={raio}
          fill="none"
          stroke="#ffd21f"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circunferencia}
          strokeDashoffset={circunferencia * (1 - valor / 100)}
        />
      </svg>
      <span className="absolute text-[22px] font-black tabular-nums tracking-[-0.03em] text-white lg:text-2xl">
        {valor}%
      </span>
    </div>
  );
}

function CardMateria({ materia }: { materia: DesempenhoMateriaDetalhe }) {
  const cor = corPorPercentual(materia.percentual);
  return (
    <Link
      href="/desempenho"
      className="group rounded-[20px] border border-white/10 bg-[#0b1628] p-4 transition hover:border-[#ffd21f]/50 hover:bg-[#0e1d33] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f]"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="min-h-[40px] text-sm font-bold leading-snug text-white">
          {materia.materia}
        </p>
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white/15 text-white/70 transition group-hover:border-[#ffd21f] group-hover:text-[#ffd21f]">
          <IconeSetaDireita className="h-3.5 w-3.5" />
        </span>
      </div>
      <p className={`mt-1 text-2xl font-black leading-none tabular-nums ${cor.texto}`}>
        {materia.percentual}%
      </p>
      <div
        className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#1b2b43]"
        role="progressbar"
        aria-label={`${materia.materia}: ${materia.percentual}% de acertos`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={materia.percentual}
      >
        <div
          className={`h-full rounded-full ${cor.barra}`}
          style={{ width: `${materia.percentual}%` }}
        />
      </div>
    </Link>
  );
}

export function HojeConteudo({
  resumo,
  analise,
  mostrarAvisoDemo,
}: {
  resumo: ResumoUsuario;
  analise: AnaliseDesempenho;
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

  const restantesCaderno = Math.max(
    0,
    caderno.total - Math.min(caderno.total, caderno.refeitas_hoje),
  );
  const cadernoPendente = caderno.total > 0 && restantesCaderno > 0;
  const percentualMeta = Math.min(100, Math.max(0, meta.percentual));

  const { totais } = analise;
  const aproveitamento = totais.percentual;
  const recomendacao = analise.recomendacoes[0] ?? null;
  const materiasDestaque = analise.materias.slice(0, 4);
  const avisos = montarAvisos(resumo);

  const acaoPrincipal: {
    eyebrow: string;
    numero: string;
    sufixo: string;
    cta: string;
    href: string;
  } = (() => {
    if (simIniciado) {
      return {
        eyebrow: "Simulado de hoje",
        numero: String(simIniciado.respondidas),
        sufixo: `de ${simIniciado.total} questões`,
        cta: "Continuar simulado",
        href: "/simulado",
      };
    }
    if (!simFinalizado) {
      return {
        eyebrow: "Simulado de hoje",
        numero: "0",
        sufixo: "de 10 questões",
        cta: "Começar simulado",
        href: "/simulado",
      };
    }
    if (sprintAndamento) {
      return {
        eyebrow: "Desafio rápido de hoje",
        numero: String(sprintAndamento.respondidas),
        sufixo: `de ${sprintAndamento.total} questões`,
        cta: "Continuar desafio rápido",
        href: "/sprint",
      };
    }
    if (!sprintFinalizado) {
      return {
        eyebrow: "Desafio rápido de hoje",
        numero: "0",
        sufixo: "de 5 questões",
        cta: "Fazer desafio rápido",
        href: "/sprint",
      };
    }
    if (desforraAndamento) {
      return {
        eyebrow: "Desforra em andamento",
        numero: String(desforraAndamento.respondidas),
        sufixo: `de ${desforraAndamento.total} questões`,
        cta: "Continuar Desforra",
        href: "/desforra",
      };
    }
    if (cadernoPendente) {
      return {
        eyebrow: "Caderno de erros",
        numero: String(restantesCaderno),
        sufixo: restantesCaderno === 1 ? "questão para revisar" : "questões para revisar",
        cta: "Revisar o caderno",
        href: "/caderno",
      };
    }
    return {
      eyebrow: "Dia concluído",
      numero: String(ofensiva.atual),
      sufixo: ofensiva.atual === 1 ? "dia de ofensiva" : "dias de ofensiva",
      cta: "Ver meu desempenho",
      href: "/desempenho",
    };
  })();

  const proximaAtividade: { titulo: string; texto: string; href: string; cta: string } = (() => {
    if (simIniciado) {
      return {
        titulo: "Simulado de hoje",
        texto: `${simIniciado.respondidas} de ${simIniciado.total} questões respondidas. Continue de onde parou.`,
        href: "/simulado",
        cta: "Continuar simulado",
      };
    }
    if (recomendacao) {
      return {
        titulo: recomendacao.materia,
        texto: recomendacao.assunto
          ? `Aproveitamento de ${recomendacao.percentual}%. Revise ${recomendacao.assunto} e resolva mais questões.`
          : `Aproveitamento de ${recomendacao.percentual}%. Resolva mais questões no Treino livre.`,
        href: "/treino-livre",
        cta: "Treinar agora",
      };
    }
    return {
      titulo: acaoPrincipal.eyebrow,
      texto: `${acaoPrincipal.numero} ${acaoPrincipal.sufixo}.`,
      href: acaoPrincipal.href,
      cta: acaoPrincipal.cta,
    };
  })();

  const rotuloHero = totais.total > 0 ? "Continuar estudando" : acaoPrincipal.cta;

  return (
    <div className="animate-fade-up space-y-5 lg:space-y-6">
      <header className="flex items-center justify-between gap-3 lg:hidden">
        <Link
          href="/perfil?voltar=%2Fhoje"
          aria-label={`Abrir perfil de ${primeiroNome(resumo.nome)}`}
          className="group flex min-h-11 min-w-0 items-center gap-3 rounded-2xl pr-1.5 transition active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ffd21f]"
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/10 bg-[#101f35] text-[#ffd21f] transition group-hover:border-[#ffd21f]/50 group-hover:bg-[#17263f]">
            <IconeUsuario className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-base font-extrabold leading-tight text-white transition group-hover:text-[#ffd21f]">
              Olá, {primeiroNome(resumo.nome)}
            </span>
            <span className="mt-0.5 block text-sm text-[#9fb0c8]">Vamos treinar hoje?</span>
          </span>
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/mais/pontos?voltar=%2Fhoje"
            aria-label={`${resumo.pontos_totais} pontos — ver histórico de pontos`}
            className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#0b1628] px-2.5 py-1.5 text-[11px] font-extrabold tabular-nums text-white transition hover:border-[#ffd21f]/50 hover:text-[#ffd21f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f]"
          >
            <IconeEstrela className="h-3.5 w-3.5 text-[#ffd21f]" />
            {resumo.pontos_totais} pts
          </Link>
          <SinoNotificacoes avisos={avisos} tamanho="lg" />
        </div>
      </header>

      {/* Hero mobile */}
      <section
        aria-labelledby="titulo-hero-mobile"
        className="relative -mx-5 overflow-hidden px-5 pb-5 pt-1 lg:hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 86% 18%, rgba(255,210,31,0.12), transparent 32%), radial-gradient(circle at 15% 85%, rgba(22,43,74,0.8), transparent 55%)",
          }}
        />
        {/* eslint-disable-next-line @next/next/no-img-element -- ilustração fixa da marca */}
        <img
          src="/militar-continencia.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 top-0 w-[64%] max-w-[270px] opacity-95 mix-blend-screen brightness-[1.35] contrast-[1.05] [mask-image:linear-gradient(to_right,transparent_0%,#000_22%,#000_86%,transparent_100%)]"
        />
        <div className="relative z-10 max-w-[245px]">
          <p className="text-[11px] font-black uppercase tracking-[0.24em] text-[#ffd21f]">
            PM BAHIA · SOLDADO
          </p>
          <h1
            id="titulo-hero-mobile"
            className="mt-3 text-[36px] font-black leading-[0.96] tracking-[-0.045em] text-white"
          >
            Foco na <span className="text-[#ffd21f]">sua aprovação.</span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#c3cedf]">
            Questões, simulados e estratégia para você chegar preparado no dia da prova.
          </p>
        </div>
      </section>

      {/* Hero desktop */}
      <section
        aria-labelledby="titulo-hero-desktop"
        className="relative hidden min-h-[350px] overflow-hidden rounded-[28px] border border-white/10 bg-[#071120] lg:block"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 78% 18%, rgba(255,210,31,0.12), transparent 34%), linear-gradient(115deg, #071120 0%, #081426 52%, #0c1a2e 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="absolute -right-20 top-8 h-[460px] w-16 rotate-[29deg] bg-[#ffd21f]"
        />
        <div
          aria-hidden="true"
          className="absolute right-1 top-16 h-[500px] w-8 rotate-[29deg] bg-[#ffd21f]/80"
        />
        <div className="relative grid min-h-[350px] grid-cols-[1.05fr_0.95fr] items-center">
          <div className="relative z-10 p-8 xl:p-10">
            <p className="text-xs font-black uppercase tracking-[0.3em] text-[#ffd21f]">
              PM BAHIA · SOLDADO
            </p>
            <h1
              id="titulo-hero-desktop"
              className="mt-3 max-w-[640px] text-[46px] font-black leading-[0.96] tracking-[-0.045em] text-white xl:text-[54px]"
            >
              A farda começa no <span className="text-[#ffd21f]">treino de hoje.</span>
            </h1>
            <p className="mt-4 max-w-[500px] text-base leading-relaxed text-[#b9c5d8] xl:text-lg">
              Questões de provas anteriores, simulado diário e um caderno que mostra onde você ainda
              erra.
            </p>
            <Link
              href={acaoPrincipal.href}
              className="mt-6 inline-flex min-h-[52px] items-center gap-2.5 rounded-full bg-[#ffd21f] px-7 text-base font-black text-[#08101f] shadow-[0_10px_35px_rgba(255,210,31,0.24)] transition hover:bg-[#ffe062] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f]"
            >
              <IconePlay className="h-5 w-5" />
              {rotuloHero}
            </Link>
          </div>
          <div className="relative h-full min-h-[350px] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element -- ilustração fixa da marca */}
            <img
              src="/militar-continencia.png"
              alt=""
              aria-hidden="true"
              className="absolute bottom-0 right-[-24px] h-[114%] w-auto max-w-none object-contain mix-blend-screen brightness-[1.28] contrast-[1.08] [mask-image:linear-gradient(to_right,transparent_0%,#000_18%,#000_100%)]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#071120] to-transparent"
            />
          </div>
        </div>
      </section>

      {/* Progresso e meta */}
      <section
        aria-label="Resumo do dia"
        className="rounded-[22px] border border-white/10 bg-[#0b1628] p-4 shadow-[0_14px_35px_rgba(0,0,0,0.22)] lg:p-5"
      >
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3.5 lg:flex lg:gap-6">
          <ProgressRing percentual={aproveitamento} />

          <div className="min-w-0 lg:flex-1">
            <p className="hidden text-sm font-extrabold text-white lg:block">Seu progresso geral</p>
            <p className="text-[10px] font-black uppercase tracking-[0.16em] text-[#ffd21f] lg:hidden">
              Meta diária
            </p>
            <p className="mt-0.5 text-base font-extrabold leading-snug text-white lg:mt-1 lg:text-sm">
              <span className="lg:hidden">Resolva {meta.meta} questões</span>
              <span className="hidden lg:inline">
                {meta.respondidas} de {meta.meta} questões
                {meta.batida ? " · meta batida" : ""}
              </span>
            </p>
            <div
              className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#1b2b43]"
              role="progressbar"
              aria-label="Progresso da meta de hoje"
              aria-valuemin={0}
              aria-valuemax={meta.meta}
              aria-valuenow={Math.min(meta.respondidas, meta.meta)}
            >
              <div
                className={`h-full rounded-full transition-all ${
                  meta.batida ? "bg-emerald-400" : "bg-[#ffd21f]"
                }`}
                style={{ width: `${percentualMeta}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] leading-snug text-[#9fb0c8] lg:hidden">
              {meta.respondidas} de {meta.meta} questões
              {meta.batida ? " · meta batida" : ""}
            </p>
          </div>

          <div className="flex flex-col items-center border-l border-white/10 pl-3.5 lg:hidden">
            <IconeFogo className="h-5 w-5 text-[#ffd21f]" />
            <p className="mt-1 text-base font-black leading-none text-white">
              {ofensiva.atual} {ofensiva.atual === 1 ? "dia" : "dias"}
            </p>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-[#9fb0c8]">
              Ofensiva
            </p>
          </div>

          <div className="hidden h-14 w-px bg-white/10 lg:block" />
          <div className="hidden items-center gap-3 lg:flex">
            <IconeFogo className="h-6 w-6 text-[#ffd21f]" />
            <div>
              <p className="text-xl font-black leading-none text-white">
                {ofensiva.atual} {ofensiva.atual === 1 ? "dia" : "dias"}
              </p>
              <p className="mt-1 text-xs text-[#9fb0c8]">Ofensiva</p>
            </div>
          </div>

          <div className="hidden h-14 w-px bg-white/10 lg:block" />
          <div className="hidden items-center gap-3 lg:flex">
            <IconeAlvo className="h-6 w-6 text-emerald-400" />
            <div>
              <p className="text-xl font-black leading-none text-white">
                {meta.respondidas} / {meta.meta}
              </p>
              <p className="mt-1 text-xs text-[#9fb0c8]">Meta do dia</p>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-end gap-3 border-t border-white/10 pt-3 lg:justify-between">
          <p className="hidden text-xs leading-relaxed text-[#9fb0c8] lg:block">
            Aproveitamento geral de{" "}
            <strong className="font-extrabold text-white">{aproveitamento ?? 0}%</strong> em{" "}
            {totais.total} {totais.total === 1 ? "questão respondida" : "questões respondidas"}.
          </p>
          <EditarMeta metaDiaria={resumo.meta_diaria} metaHoje={meta.meta} />
        </div>

        {(ofensiva.congelou_ultimo_dia || meta.mudou_para_amanha) && (
          <div className="mt-3 space-y-2">
            {ofensiva.congelou_ultimo_dia && (
              <p className="rounded-xl border border-[#ffd21f]/20 bg-[#ffd21f]/10 px-3.5 py-2.5 text-xs leading-relaxed text-[#ffe58a]">
                Um congelamento foi usado ontem e manteve sua ofensiva.
              </p>
            )}
            {meta.mudou_para_amanha && (
              <p className="rounded-xl border border-[#ffd21f]/20 bg-[#ffd21f]/10 px-3.5 py-2.5 text-xs leading-relaxed text-[#ffe58a]">
                Nova meta de <strong>{resumo.meta_diaria}</strong> salva. Ela passa a valer a partir
                de amanhã; hoje continua valendo <strong>{meta.meta}</strong>.
              </p>
            )}
          </div>
        )}
      </section>

      {/* Acesso rápido (desktop) */}
      <section aria-labelledby="titulo-acesso-rapido" className="hidden lg:block">
        <div className="flex items-center justify-between gap-3">
          <h2
            id="titulo-acesso-rapido"
            className="flex items-center gap-2 text-lg font-extrabold text-white"
          >
            <IconeRaio className="h-5 w-5 text-[#ffd21f]" />
            Acesso rápido
          </h2>
          <Link
            href="/mais"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-2 text-xs font-bold text-[#ffd21f] transition hover:text-[#ffe062] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f]"
          >
            Ver todas
            <IconeSetaDireita className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="mt-3 grid grid-cols-5 gap-3">
          {ACOES_RAPIDAS.map(({ href, rotulo, Icone }) => (
            <Link
              key={href}
              href={href}
              className="flex flex-col items-center gap-3 rounded-[18px] border border-white/10 bg-[#0b1628] px-3 py-4 text-center transition hover:border-[#ffd21f]/50 hover:bg-[#0e1d33] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f]"
            >
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#17263f] text-[#ffd21f]">
                <Icone className="h-5 w-5" />
              </span>
              <span className="text-sm font-extrabold text-white">{rotulo}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Próxima atividade (mobile) */}
      <div className="lg:hidden">
        <Link
          href={proximaAtividade.href}
          className="flex items-center gap-3 rounded-[22px] bg-[#ffd21f] p-4 text-[#08101f] shadow-[0_10px_30px_rgba(255,210,31,0.18)] transition hover:bg-[#ffe062] active:scale-[0.995] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff3c4]"
        >
          <IconeAlvo className="h-10 w-10 shrink-0" />
          <span aria-hidden="true" className="h-10 w-px shrink-0 bg-[#08101f]/20" />
          <span className="min-w-0 flex-1">
            <span className="block text-[10px] font-black uppercase tracking-[0.14em] text-[#08101f]/70">
              Próxima atividade
            </span>
            <span className="mt-0.5 block text-base font-black leading-tight">
              {proximaAtividade.titulo}
            </span>
            <span className="mt-0.5 block text-xs font-medium leading-snug text-[#08101f]/80">
              {proximaAtividade.texto}
            </span>
          </span>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#08101f] text-[#ffd21f]">
            <IconeSetaDireita className="h-5 w-5" />
          </span>
        </Link>
      </div>

      {/* Foco do dia (desktop) */}
      <section className="hidden items-center gap-4 rounded-[20px] border border-white/10 bg-[#0b1628] p-4 lg:flex">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#17263f] text-[#ffd21f]">
          <IconeCalendario className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold text-white">Seu foco de hoje</p>
          <p className="mt-0.5 text-xs leading-relaxed text-[#9fb0c8]">{proximaAtividade.texto}</p>
        </div>
        <Link
          href={proximaAtividade.href}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-[#ffd21f] px-5 text-sm font-black text-[#08101f] transition hover:bg-[#ffe062] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f]"
        >
          {proximaAtividade.cta}
          <IconeSetaDireita className="h-4 w-4" />
        </Link>
      </section>

      {/* Modos de treino (mobile) */}
      <section aria-labelledby="titulo-treine-do-seu-jeito" className="lg:hidden">
        <h2
          id="titulo-treine-do-seu-jeito"
          className="text-xl font-black tracking-[-0.02em] text-white"
        >
          Treine do seu jeito
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {MODOS_TREINO.map(({ href, titulo, descricao, Icone }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-2.5 rounded-[20px] border border-white/10 bg-[#0b1628] p-3 transition hover:border-[#ffd21f]/50 hover:bg-[#0e1d33] active:scale-[0.995] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f]"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] bg-[#13233a] text-[#ffd21f]">
                <Icone className="h-[18px] w-[18px]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-extrabold leading-tight text-white">
                  {titulo}
                </span>
                <span className="mt-0.5 block text-[11px] leading-[1.3] text-[#9fb0c8]">
                  {descricao}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Desempenho por matéria (desktop) */}
      <section aria-labelledby="titulo-desempenho-materias" className="hidden lg:block">
        <div className="flex items-center justify-between gap-3">
          <h2
            id="titulo-desempenho-materias"
            className="flex items-center gap-2 text-lg font-extrabold text-white"
          >
            <IconeGrafico className="h-5 w-5 text-[#ffd21f]" />
            Desempenho por matéria
          </h2>
          <Link
            href="/desempenho"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-2 text-xs font-bold text-[#ffd21f] transition hover:text-[#ffe062] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f]"
          >
            Ver detalhes
            <IconeSetaDireita className="h-3.5 w-3.5" />
          </Link>
        </div>
        {materiasDestaque.length === 0 ? (
          <div className="mt-3 rounded-[20px] border border-white/10 bg-[#0b1628] p-5 text-sm leading-relaxed text-[#9fb0c8]">
            Responda questões no simulado ou no Treino livre para começar a acompanhar seu
            desempenho por matéria.
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-4 gap-3">
            {materiasDestaque.map((materia) => (
              <CardMateria key={materia.materia_id ?? materia.materia} materia={materia} />
            ))}
          </div>
        )}
      </section>

      {/* Resumo de desempenho (mobile) */}
      <section className="flex items-center gap-3 rounded-[22px] border border-white/10 bg-[#0b1628] p-4 lg:hidden">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#17263f] text-[#ffd21f]">
          <IconeGrafico className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[#9fb0c8]">
            Seu desempenho
          </p>
          <p className="mt-0.5 text-sm font-extrabold leading-snug text-white">
            Aproveitamento geral:{" "}
            <span className="text-[#ffd21f]">{aproveitamento ?? 0}%</span>
          </p>
          <p className="mt-0.5 text-xs text-[#9fb0c8]">
            {totais.acertos} de {totais.total} questões respondidas
          </p>
        </div>
        <Link
          href="/desempenho"
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border border-[#ffd21f]/70 px-3.5 text-xs font-extrabold text-[#ffd21f] transition hover:bg-[#ffd21f] hover:text-[#08101f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f]"
        >
          Ver detalhes
          <IconeSetaDireita className="h-3.5 w-3.5" />
        </Link>
      </section>

      <div className="flex flex-col items-center gap-3 pt-1">
        <ComoFunciona pontosBonus={meta.pontos_bonus} />
        {mostrarAvisoDemo && (
          <p className="text-center text-xs leading-relaxed text-[#9fb0c8]">
            Versão de demonstração: as questões atuais são fictícias (banca Teste).
          </p>
        )}
      </div>
    </div>
  );
}

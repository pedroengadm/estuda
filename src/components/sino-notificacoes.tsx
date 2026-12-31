"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { IconeCheck, IconeSetaDireita, IconeSino } from "@/components/icons";
import type { Aviso, TomAviso } from "@/lib/avisos";

const CORES_PONTO: Record<TomAviso, string> = {
  amarelo: "bg-[#ffd21f]",
  vermelho: "bg-rose-400",
  verde: "bg-emerald-400",
  neutro: "bg-sky-400",
};

const CHAVE_ARMAZENAMENTO = "estuda:notificacoes-dispensadas";
const EVENTO_NOTIFICACOES = "estuda:notificacoes-alteradas";
let memoriaNotificacoes = "";

type DispensadosSalvos = {
  dia: string;
  ids: string[];
};

function diaAtualBahia(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bahia" }).format(new Date());
}

function lerDispensados(bruto: string | null): string[] {
  if (!bruto) return [];
  try {
    const dados = JSON.parse(bruto) as Partial<DispensadosSalvos> | null;
    if (!dados || dados.dia !== diaAtualBahia() || !Array.isArray(dados.ids)) return [];
    return dados.ids.filter((id): id is string => typeof id === "string");
  } catch {
    return [];
  }
}

function assinarNotificacoes(aoMudar: () => void) {
  window.addEventListener("storage", aoMudar);
  window.addEventListener(EVENTO_NOTIFICACOES, aoMudar);
  return () => {
    window.removeEventListener("storage", aoMudar);
    window.removeEventListener(EVENTO_NOTIFICACOES, aoMudar);
  };
}

function obterBrutoNotificacoes(): string {
  try {
    return window.localStorage.getItem(CHAVE_ARMAZENAMENTO) ?? memoriaNotificacoes;
  } catch {
    return memoriaNotificacoes;
  }
}

function salvarDispensados(ids: string[]) {
  const bruto =
    ids.length === 0
      ? ""
      : JSON.stringify({ dia: diaAtualBahia(), ids } satisfies DispensadosSalvos);
  memoriaNotificacoes = bruto;
  try {
    if (ids.length === 0) {
      window.localStorage.removeItem(CHAVE_ARMAZENAMENTO);
    } else {
      window.localStorage.setItem(CHAVE_ARMAZENAMENTO, bruto);
    }
  } catch {
    // Sem localStorage (modo privado restrito): a limpeza continua valendo nesta sessão.
  }
  window.dispatchEvent(new Event(EVENTO_NOTIFICACOES));
}

/** Sino funcional: mostra os avisos de hoje e permite limpá-los ou restaurá-los. */
export function SinoNotificacoes({
  avisos,
  tamanho = "md",
}: {
  avisos: Aviso[];
  tamanho?: "md" | "lg";
}) {
  const [aberto, setAberto] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const painelId = useId();
  const brutoSalvo = useSyncExternalStore(
    assinarNotificacoes,
    obterBrutoNotificacoes,
    () => "",
  );
  const dispensados = useMemo(() => lerDispensados(brutoSalvo || null), [brutoSalvo]);

  const avisosVisiveis = avisos.filter((aviso) => !dispensados.includes(aviso.id));
  const pendentes = avisosVisiveis.filter((aviso) => aviso.pendente).length;
  const rotulo = aberto ? "Fechar notificações" : "Abrir notificações";

  useEffect(() => {
    if (!aberto) return;

    function aoClicarFora(evento: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(evento.target as Node)) {
        setAberto(false);
      }
    }
    function aoPressionarTecla(evento: KeyboardEvent) {
      if (evento.key === "Escape") setAberto(false);
    }

    document.addEventListener("mousedown", aoClicarFora);
    document.addEventListener("keydown", aoPressionarTecla);
    return () => {
      document.removeEventListener("mousedown", aoClicarFora);
      document.removeEventListener("keydown", aoPressionarTecla);
    };
  }, [aberto]);

  function limpar() {
    const ids = Array.from(new Set([...dispensados, ...avisos.map((aviso) => aviso.id)]));
    salvarDispensados(ids);
  }

  function restaurar() {
    salvarDispensados([]);
  }

  const subtituloPainel =
    avisosVisiveis.length === 0
      ? "Notificações limpas"
      : pendentes === 0
        ? "Nada pendente por aqui"
        : `${pendentes} ${pendentes === 1 ? "aviso pendente" : "avisos pendentes"}`;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={
          pendentes > 0
            ? `${rotulo}: ${pendentes} ${pendentes === 1 ? "aviso pendente" : "avisos pendentes"}`
            : rotulo
        }
        aria-expanded={aberto}
        aria-controls={painelId}
        aria-haspopup="true"
        onClick={() => setAberto((valor) => !valor)}
        className={`relative grid place-items-center rounded-full border border-white/10 bg-[#0b1628] text-white/90 transition hover:border-[#ffd21f]/50 hover:text-[#ffd21f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f] ${
          tamanho === "lg" ? "h-11 w-11" : "h-10 w-10 lg:h-11 lg:w-11"
        }`}
      >
        <IconeSino className="h-5 w-5" />
        {pendentes > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[#ffd21f] px-1 text-[10px] font-black leading-none text-[#08101f] ring-2 ring-[#050b15]"
          >
            {pendentes > 9 ? "9+" : pendentes}
          </span>
        )}
      </button>

      {aberto && (
        <div
          id={painelId}
          role="region"
          aria-label="Avisos de hoje"
          className="absolute right-0 top-full z-50 mt-2 w-[min(88vw,340px)] overflow-hidden rounded-2xl border border-white/10 bg-[#0b1628] shadow-[0_22px_50px_rgba(0,0,0,0.5)]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-white">Avisos de hoje</p>
              <p className="mt-0.5 text-[11px] text-[#9fb0c8]">{subtituloPainel}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {avisosVisiveis.length > 0 && (
                <button
                  type="button"
                  onClick={limpar}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-[#9fb0c8] transition hover:bg-white/5 hover:text-[#ffd21f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f]"
                >
                  Limpar
                </button>
              )}
              <button
                type="button"
                onClick={() => setAberto(false)}
                className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-[#ffd21f] transition hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f]"
              >
                Fechar
              </button>
            </div>
          </div>

          {avisosVisiveis.length === 0 ? (
            <div className="px-4 py-6 text-center">
              <span className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-[#17263f] text-[#ffd21f]">
                <IconeCheck className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-bold text-white">Notificações limpas</p>
              <p className="mt-1 text-xs leading-relaxed text-[#9fb0c8]">
                Novos avisos aparecerão aqui quando surgirem atividades pendentes.
              </p>
              {dispensados.length > 0 && (
                <button
                  type="button"
                  onClick={restaurar}
                  className="mt-3 inline-flex min-h-10 items-center justify-center rounded-full border border-white/15 px-4 text-xs font-bold text-[#ffd21f] transition hover:border-[#ffd21f]/50 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f]"
                >
                  Restaurar avisos
                </button>
              )}
            </div>
          ) : (
            <ul className="max-h-[min(60dvh,360px)] overflow-y-auto p-1.5">
              {avisosVisiveis.map((aviso) => (
                <li key={aviso.id}>
                  <Link
                    href={aviso.href}
                    onClick={() => setAberto(false)}
                    className="flex items-start gap-3 rounded-xl px-3 py-2.5 transition hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f]"
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${CORES_PONTO[aviso.tom]}`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold leading-snug text-white">
                        {aviso.titulo}
                      </span>
                      <span className="mt-0.5 block text-xs leading-relaxed text-[#9fb0c8]">
                        {aviso.descricao}
                      </span>
                    </span>
                    <IconeSetaDireita className="mt-1 h-3.5 w-3.5 shrink-0 text-[#9fb0c8]" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

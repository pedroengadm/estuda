"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { IconeSetaDireita, IconeSino } from "@/components/icons";
import type { Aviso, TomAviso } from "@/lib/avisos";

const CORES_PONTO: Record<TomAviso, string> = {
  amarelo: "bg-[#ffd21f]",
  vermelho: "bg-rose-400",
  verde: "bg-emerald-400",
  neutro: "bg-sky-400",
};

/** Sino funcional: mostra os avisos de hoje derivados do estado real do aluno. */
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
  const pendentes = avisos.filter((aviso) => aviso.pendente).length;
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
          <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-white">Avisos de hoje</p>
              <p className="mt-0.5 text-[11px] text-[#9fb0c8]">
                {pendentes === 0
                  ? "Nada pendente por aqui"
                  : `${pendentes} ${pendentes === 1 ? "aviso pendente" : "avisos pendentes"}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAberto(false)}
              className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-bold text-[#ffd21f] transition hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f]"
            >
              Fechar
            </button>
          </div>

          <ul className="max-h-[min(60dvh,360px)] overflow-y-auto p-1.5">
            {avisos.map((aviso) => (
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
        </div>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { IconeEstrela } from "@/components/icons";
import { NavInferior } from "@/components/nav-inferior";
import { SinoNotificacoes } from "@/components/sino-notificacoes";
import type { Aviso } from "@/lib/avisos";
import { montarUrlComRetorno } from "@/lib/navegacao";

/** Casca responsiva de todas as telas autenticadas, no tema escuro com amarelo. */
export function AppShell({
  children,
  pontos,
  avisos,
}: {
  children: ReactNode;
  pontos: number;
  avisos: Aviso[];
}) {
  const pathname = usePathname();
  const ocultarHeaderMobile = pathname === "/hoje";
  const larguraLarga =
    pathname === "/hoje" ||
    pathname === "/desempenho" ||
    pathname === "/mais/raio-x" ||
    pathname.startsWith("/mais/raio-x/");

  return (
    <div data-app-shell className="flex min-h-dvh flex-col bg-[#050b15]">
      <header
        className={`sticky top-0 z-30 border-b border-white/10 bg-[#050b15]/95 backdrop-blur ${
          ocultarHeaderMobile ? "hidden lg:block" : "block"
        }`}
      >
        <div className="mx-auto flex h-[64px] w-full max-w-[480px] items-center justify-between gap-3 px-5 lg:h-[84px] lg:max-w-[1240px] lg:px-8">
          <Link
            href="/hoje"
            aria-label="PM Bahia Soldado — ir para o início"
            className="inline-flex min-h-11 min-w-0 items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ffd21f]"
          >
            <span aria-hidden="true" className="h-8 w-1 shrink-0 rounded-full bg-[#ffd21f] lg:h-11" />
            <span className="min-w-0">
              <span className="block text-[19px] font-black leading-none tracking-[-0.02em] text-white lg:text-[23px]">
                PM BAHIA
              </span>
              <span className="mt-1 block text-[9px] font-extrabold uppercase leading-none tracking-[0.36em] text-[#ffd21f] lg:text-[10px]">
                Soldado
              </span>
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-2.5">
            <Link
              href={montarUrlComRetorno("/mais/pontos", pathname)}
              aria-label={`${pontos} pontos — ver histórico de pontos`}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#0b1628] px-2.5 py-1.5 text-[11px] font-extrabold tabular-nums text-white transition hover:border-[#ffd21f]/50 hover:text-[#ffd21f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f] sm:px-3 sm:py-2 sm:text-xs"
            >
              <IconeEstrela className="h-3.5 w-3.5 text-[#ffd21f] sm:h-4 sm:w-4" />
              {pontos} pts
            </Link>
            <SinoNotificacoes avisos={avisos} />
          </div>
        </div>
      </header>

      <main className="flex-1 bg-[#050b15] text-[#f7f9fc]">
        <div
          className={`mx-auto w-full max-w-[480px] px-5 pb-main pt-4 text-[#f7f9fc] lg:px-8 lg:pt-7 ${
            larguraLarga ? "lg:max-w-[1240px]" : "lg:max-w-[980px]"
          }`}
        >
          {children}
        </div>
      </main>

      <NavInferior />
    </div>
  );
}

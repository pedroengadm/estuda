"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { IconeEstrela, IconeSino } from "@/components/icons";
import { NavInferior } from "@/components/nav-inferior";

/** Casca responsiva: tema escuro nas telas novas, tema claro nas telas legadas ainda não migradas. */
export function AppShell({ children, pontos }: { children: ReactNode; pontos: number }) {
  const pathname = usePathname();
  const temaEscuro =
    pathname === "/hoje" ||
    pathname === "/desempenho" ||
    pathname === "/mais/raio-x" ||
    pathname.startsWith("/mais/raio-x/");
  const ocultarHeaderMobile = pathname === "/hoje";

  return (
    <div className="flex min-h-dvh flex-col bg-[#050b15]">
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
            <span
              aria-label={`${pontos} pontos`}
              className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-[#0b1628] px-3 py-2 text-xs font-extrabold tabular-nums text-white sm:inline-flex"
            >
              <IconeEstrela className="h-4 w-4 text-[#ffd21f]" />
              {pontos} pts
            </span>
            <span
              aria-hidden="true"
              className="relative grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-[#0b1628] text-white/90 lg:h-11 lg:w-11"
            >
              <IconeSino className="h-5 w-5" />
              <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#ffd21f]" />
            </span>
          </div>
        </div>
      </header>

      <main
        className={
          temaEscuro
            ? "flex-1 bg-[#050b15] text-[#f7f9fc]"
            : "flex-1 bg-[#f7f2e8] text-[#0b1220]"
        }
      >
        <div
          className={
            temaEscuro
              ? "mx-auto w-full max-w-[480px] px-5 pb-main pt-4 text-[#f7f9fc] lg:max-w-[1240px] lg:px-8 lg:pt-7"
              : "mx-auto w-full max-w-[480px] px-5 pb-main pt-4 lg:max-w-[860px] lg:px-8 lg:pt-7"
          }
        >
          {children}
        </div>
      </main>

      <NavInferior />
    </div>
  );
}

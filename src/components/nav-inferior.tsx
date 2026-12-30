"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconeArquivo,
  IconeCasa,
  IconeLivro,
  IconeMenu,
  IconeRaio,
} from "./icons";

const ITENS = [
  { href: "/hoje", rotulo: "Hoje", rotuloDesktop: "Início", Icone: IconeCasa },
  { href: "/caderno", rotulo: "Caderno", rotuloDesktop: "Caderno", Icone: IconeLivro },
  { href: "/sprint", rotulo: "Desafio", rotuloDesktop: "Desafio", Icone: IconeRaio },
  { href: "/materiais", rotulo: "Materiais", rotuloDesktop: "Materiais", Icone: IconeArquivo },
  { href: "/mais", rotulo: "Mais", rotuloDesktop: "Mais", Icone: IconeMenu },
] as const;

const ROTAS_MAIS = ["/mais", "/desempenho", "/perfil", "/admin"];

/** Navegação inferior fixa (5 itens): no desktop vira uma barra larga e centralizada. */
export function NavInferior({
  caminhoAtual,
}: {
  /** Permite destacar outra rota em testes visuais; em produção usa a rota atual. */
  caminhoAtual?: string;
}) {
  const pathname = usePathname();
  const rotaAtual = caminhoAtual ?? pathname;

  return (
    <nav
      aria-label="Navegação principal"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#08111f]/95 backdrop-blur"
    >
      <ul className="mx-auto flex w-full max-w-[480px] items-stretch px-2 pb-1 pt-1.5 lg:max-w-[1240px] lg:px-8 lg:pb-0 lg:pt-0">
        {ITENS.map(({ href, rotulo, rotuloDesktop, Icone }) => {
          const ativo =
            href === "/mais"
              ? ROTAS_MAIS.some((rota) => rotaAtual === rota || rotaAtual.startsWith(`${rota}/`))
              : rotaAtual === href || rotaAtual.startsWith(`${href}/`);
          return (
            <li key={href} className="relative min-w-0 flex-1">
              <Link
                href={href}
                aria-current={ativo ? "page" : undefined}
                className={`flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-2xl px-1 pb-1 text-[11px] leading-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f] lg:min-h-[70px] lg:gap-1.5 lg:text-xs ${
                  ativo
                    ? "font-extrabold text-[#ffd21f]"
                    : "font-semibold text-[#9fb0c8] hover:text-white"
                }`}
              >
                <Icone
                  aria-hidden="true"
                  className="h-[22px] w-[22px] lg:h-6 lg:w-6"
                  strokeWidth={ativo ? 2.25 : 1.65}
                />
                <span className="lg:hidden">{rotulo}</span>
                <span className="hidden lg:inline">{rotuloDesktop}</span>
              </Link>
              {ativo && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-1/2 h-0.5 w-8 -translate-x-1/2 rounded-full bg-[#ffd21f]"
                />
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

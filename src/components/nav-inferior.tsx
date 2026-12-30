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
  { href: "/hoje", rotulo: "Hoje", Icone: IconeCasa },
  { href: "/caderno", rotulo: "Caderno", Icone: IconeLivro },
  { href: "/sprint", rotulo: "Desafio", Icone: IconeRaio },
  { href: "/materiais", rotulo: "Materiais", Icone: IconeArquivo },
  { href: "/mais", rotulo: "Mais", Icone: IconeMenu },
] as const;

const ROTAS_MAIS = ["/mais", "/desempenho", "/perfil", "/admin"];

/** Navegação inferior fixa (5 itens com ícones de linha fina): Hoje · Caderno · Sprint · Materiais · Mais. */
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
      className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-[#0b1220]/10 bg-[#f7f2e8]/95 backdrop-blur"
    >
      <ul className="mx-auto flex w-full max-w-[480px] items-stretch px-3 pb-1.5 pt-2">
        {ITENS.map(({ href, rotulo, Icone }) => {
          const ativo =
            href === "/mais"
              ? ROTAS_MAIS.some((rota) => rotaAtual === rota || rotaAtual.startsWith(`${rota}/`))
              : rotaAtual === href || rotaAtual.startsWith(`${href}/`);
          return (
            <li key={href} className="relative min-w-0 flex-1">
              <Link
                href={href}
                aria-current={ativo ? "page" : undefined}
                className={`flex min-h-[52px] flex-col items-center justify-center gap-1 pb-1 text-sm leading-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a77b18] ${
                  ativo
                    ? "font-extrabold text-[#0b1220]"
                    : "font-semibold text-[#667085] hover:text-[#0b1220]"
                }`}
              >
                <Icone
                  aria-hidden="true"
                  className="h-5 w-5"
                  strokeWidth={1.55}
                />
                <span>{rotulo}</span>
              </Link>
              {ativo && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0.5 left-1/2 h-0.5 w-5 -translate-x-1/2 rounded-full bg-[#e4b94f]"
                />
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

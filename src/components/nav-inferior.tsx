"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconeAdmin, IconeAlvo, IconeGrafico, IconeLivro, IconeSol, IconeUsuario } from "./icons";

const ITENS = [
  { href: "/hoje", rotulo: "Hoje", Icone: IconeSol },
  { href: "/caderno", rotulo: "Caderno", Icone: IconeLivro },
  { href: "/sprint", rotulo: "Sprint", Icone: IconeAlvo },
  { href: "/desempenho", rotulo: "Desempenho", Icone: IconeGrafico },
  { href: "/perfil", rotulo: "Perfil", Icone: IconeUsuario },
] as const;

/** Navegação inferior fixa: Hoje · Caderno · Sprint · Desempenho · Perfil (+ Admin). */
export function NavInferior({
  isAdmin = false,
  caminhoAtual,
}: {
  isAdmin?: boolean;
  /** Permite destacar outra rota em testes visuais; em produção usa a rota atual. */
  caminhoAtual?: string;
}) {
  const pathname = usePathname();
  const rotaAtual = caminhoAtual ?? pathname;
  const itens = isAdmin
    ? [...ITENS, { href: "/admin", rotulo: "Admin", Icone: IconeAdmin } as const]
    : ITENS;

  return (
    <nav
      aria-label="Navegação principal"
      className="pb-safe fixed inset-x-0 bottom-0 z-30 bg-blue-800 shadow-[0_-8px_24px_rgba(15,23,42,0.18)]"
    >
      <ul className="mx-auto flex w-full max-w-[480px] items-stretch gap-0.5 px-2 py-2">
        {itens.map(({ href, rotulo, Icone }) => {
          const ativo = rotaAtual === href || rotaAtual.startsWith(`${href}/`);
          return (
            <li key={href} className="min-w-0 flex-1">
              <Link
                href={href}
                aria-current={ativo ? "page" : undefined}
                className={`flex h-full flex-col items-center justify-center gap-1 rounded-2xl py-2 font-semibold leading-none tracking-tight transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                  itens.length > 5 ? "text-[9.5px]" : "text-[10px]"
                } ${
                  ativo
                    ? "bg-blue-50 text-blue-700 shadow-sm shadow-blue-950/20"
                    : "text-blue-100 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icone className="h-5 w-5" />
                {rotulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

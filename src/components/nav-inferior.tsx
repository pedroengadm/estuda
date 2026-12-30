"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconeAlvo, IconeArquivo, IconeLivro, IconeMenu, IconeSol } from "./icons";

const ITENS = [
  { href: "/hoje", rotulo: "Hoje", Icone: IconeSol },
  { href: "/caderno", rotulo: "Caderno", Icone: IconeLivro },
  { href: "/sprint", rotulo: "Sprint", Icone: IconeAlvo },
  { href: "/materiais", rotulo: "Materiais", Icone: IconeArquivo },
  { href: "/mais", rotulo: "Mais", Icone: IconeMenu },
] as const;

const ROTAS_MAIS = ["/mais", "/desempenho", "/perfil", "/admin"];

/** Navegação inferior fixa (máximo 5 itens): Hoje · Caderno · Sprint · Materiais · Mais. */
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
      className="pb-safe fixed inset-x-0 bottom-0 z-30 bg-blue-800 shadow-[0_-8px_24px_rgba(15,23,42,0.18)]"
    >
      <ul className="mx-auto flex w-full max-w-[480px] items-stretch gap-0.5 px-2 py-2">
        {ITENS.map(({ href, rotulo, Icone }) => {
          const ativo =
            href === "/mais"
              ? ROTAS_MAIS.some((rota) => rotaAtual === rota || rotaAtual.startsWith(`${rota}/`))
              : rotaAtual === href || rotaAtual.startsWith(`${href}/`);
          return (
            <li key={href} className="min-w-0 flex-1">
              <Link
                href={href}
                aria-current={ativo ? "page" : undefined}
                className={`flex h-full flex-col items-center justify-center gap-1 rounded-2xl py-2 text-[10px] font-semibold leading-none tracking-tight transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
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

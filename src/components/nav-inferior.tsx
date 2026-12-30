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
export function NavInferior({ isAdmin = false }: { isAdmin?: boolean }) {
  const pathname = usePathname();
  const itens = isAdmin
    ? [...ITENS, { href: "/admin", rotulo: "Admin", Icone: IconeAdmin } as const]
    : ITENS;

  return (
    <nav
      aria-label="Navegação principal"
      className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur"
    >
      <ul className="mx-auto flex w-full max-w-[480px] items-stretch justify-around px-2">
        {itens.map(({ href, rotulo, Icone }) => {
          const ativo = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href} className="min-w-0 flex-1">
              <Link
                href={href}
                aria-current={ativo ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 py-2 text-[10px] font-semibold transition-colors ${
                  ativo ? "text-blue-700" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <span
                  className={`grid h-8 w-12 place-items-center rounded-full transition-colors ${
                    ativo ? "bg-blue-50" : ""
                  }`}
                >
                  <Icone className="h-[22px] w-[22px]" />
                </span>
                {rotulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

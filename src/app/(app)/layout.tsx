import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { NavInferior } from "@/components/nav-inferior";
import { getResumo, getUsuario } from "@/lib/queries";

/** Casca das telas autenticadas: fundo creme, marca no topo, conteúdo e barra inferior fixa. */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await getUsuario();
  if (!user) redirect("/login");

  const resumo = await getResumo();
  const concursoCurto = resumo.concurso.nome.match(/\(([^)]+)\)/)?.[1] ?? resumo.concurso.uf ?? "Brasil";

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-[#f7f2e8] shadow-sm shadow-slate-200">
      <header className="pt-bar sticky top-0 z-20 border-b border-[#0b1220]/5 bg-[#f7f2e8]/95 backdrop-blur">
        <div className="flex items-center justify-between gap-3 px-5 py-4">
          <Logo tamanho="sm" />
          <span className="min-w-0 truncate rounded-full bg-[#08101f] px-3 py-1.5 text-xs font-bold tracking-wide text-[#e4b94f]">
            {concursoCurto} · {resumo.cargo.nome}
          </span>
        </div>
      </header>
      <main className="pb-main flex-1 px-5 pt-4">{children}</main>
      <NavInferior />
    </div>
  );
}

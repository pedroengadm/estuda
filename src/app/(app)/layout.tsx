import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { NavInferior } from "@/components/nav-inferior";
import { getPapel, getResumo, getUsuario } from "@/lib/queries";

/** Casca das telas autenticadas: barra superior azul, conteúdo e barra inferior fixa. */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await getUsuario();
  if (!user) redirect("/login");

  const [resumo, papel] = await Promise.all([getResumo(), getPapel()]);
  const concursoCurto = resumo.concurso.nome.match(/\(([^)]+)\)/)?.[1] ?? resumo.concurso.uf ?? "Brasil";

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-slate-50 shadow-sm shadow-slate-200">
      <header className="pt-bar sticky top-0 z-20 bg-blue-800 shadow-sm shadow-blue-900/20">
        <div className="flex items-center justify-between gap-3 px-5 py-3">
          <Logo tamanho="sm" tom="escuro" />
          <span className="min-w-0 truncate rounded-full bg-white/15 px-3 py-1.5 text-[11px] font-semibold text-white">
            {concursoCurto} · {resumo.cargo.nome}
          </span>
        </div>
      </header>
      <main className="pb-main flex-1 px-5 pt-5">{children}</main>
      <NavInferior isAdmin={papel === "admin"} />
    </div>
  );
}

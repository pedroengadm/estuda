import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { NavInferior } from "@/components/nav-inferior";
import { getPapel, getResumo, getUsuario } from "@/lib/queries";

/** Casca das telas autenticadas: cabeçalho, conteúdo e navegação inferior. */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await getUsuario();
  if (!user) redirect("/login");

  const [resumo, papel] = await Promise.all([getResumo(), getPapel()]);
  const concursoCurto = resumo.concurso.nome.match(/\(([^)]+)\)/)?.[1] ?? resumo.concurso.uf ?? "Brasil";

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-slate-50 shadow-sm shadow-slate-200">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="flex items-center justify-between gap-3 px-5 py-3">
          <Logo tamanho="sm" />
          <span className="truncate rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
            {concursoCurto} · {resumo.cargo.nome}
          </span>
        </div>
      </header>
      <main className="flex-1 px-5 pb-28 pt-5">{children}</main>
      <NavInferior isAdmin={papel === "admin"} />
    </div>
  );
}

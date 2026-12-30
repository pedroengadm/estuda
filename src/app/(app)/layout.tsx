import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { montarAvisos } from "@/lib/avisos";
import { getResumo, getUsuario } from "@/lib/queries";

/** Casca das telas autenticadas: shell responsivo, tema e navegação vêm do AppShell. */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await getUsuario();
  if (!user) redirect("/login");

  const resumo = await getResumo();

  return (
    <AppShell pontos={resumo.pontos_totais} avisos={montarAvisos(resumo)}>
      {children}
    </AppShell>
  );
}

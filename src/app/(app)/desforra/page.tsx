import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getResumo } from "@/lib/queries";
import { DesforraClient } from "./desforra-client";

export const metadata: Metadata = { title: "Desforra" };

export default async function DesforraPage() {
  const resumo = await getResumo();
  if (resumo.desforra_hoje.id && resumo.desforra_hoje.status === "finalizado") {
    redirect(`/desforra/resultado?desforra=${resumo.desforra_hoje.id}`);
  }
  return <DesforraClient inicial={resumo} />;
}

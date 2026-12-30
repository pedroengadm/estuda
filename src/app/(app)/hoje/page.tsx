import type { Metadata } from "next";
import { getResumo } from "@/lib/queries";
import { HojeConteudo } from "./hoje-conteudo";

export const metadata: Metadata = { title: "Hoje" };

export default async function HojePage() {
  const resumo = await getResumo();
  return <HojeConteudo resumo={resumo} />;
}

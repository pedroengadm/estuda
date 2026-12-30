import type { Metadata } from "next";
import { getDesempenho, getResumo } from "@/lib/queries";
import { HojeConteudo } from "./hoje-conteudo";

export const metadata: Metadata = { title: "Hoje" };

export default async function HojePage() {
  const [resumo, desempenho] = await Promise.all([getResumo(), getDesempenho()]);
  return <HojeConteudo resumo={resumo} desempenho={desempenho} />;
}

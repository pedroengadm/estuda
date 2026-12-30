import type { Metadata } from "next";
import { getAnaliseDesempenho, getResumo } from "@/lib/queries";
import { DesempenhoConteudo } from "./desempenho-conteudo";

export const metadata: Metadata = { title: "Desempenho" };

export default async function DesempenhoPage() {
  const [resumo, analise] = await Promise.all([getResumo(), getAnaliseDesempenho()]);
  return <DesempenhoConteudo resumo={resumo} analise={analise} />;
}

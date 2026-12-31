import type { Metadata } from "next";
import { getExtratoPontos, getResumo } from "@/lib/queries";
import { PontosConteudo } from "./pontos-conteudo";

export const metadata: Metadata = { title: "Meus pontos" };

export default async function PontosPage() {
  const [resumo, lancamentos] = await Promise.all([getResumo(), getExtratoPontos()]);
  return <PontosConteudo resumo={resumo} lancamentos={lancamentos} />;
}

import type { Metadata } from "next";
import { getAnaliseDesempenho, getResumo } from "@/lib/queries";
import { RaioXConteudo } from "./raio-x-conteudo";

export const metadata: Metadata = { title: "Raio-X PMBA" };

export default async function RaioXPage() {
  const [resumo, analise] = await Promise.all([getResumo(), getAnaliseDesempenho()]);
  return <RaioXConteudo resumo={resumo} analise={analise} />;
}

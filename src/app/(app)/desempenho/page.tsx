import type { Metadata } from "next";
import { getDesempenho, getResumo } from "@/lib/queries";
import { DesempenhoConteudo } from "./desempenho-conteudo";

export const metadata: Metadata = { title: "Desempenho" };

export default async function DesempenhoPage() {
  const [resumo, materias] = await Promise.all([getResumo(), getDesempenho()]);
  return <DesempenhoConteudo resumo={resumo} materias={materias} />;
}

import type { Metadata } from "next";
import { getAnaliseDesempenho, getResultadoSimulado, getResumo } from "@/lib/queries";
import { HojeConteudo } from "./hoje-conteudo";

export const metadata: Metadata = { title: "Hoje" };

export default async function HojePage() {
  const [resumo, analise] = await Promise.all([getResumo(), getAnaliseDesempenho()]);
  const simuladoId = resumo.hoje?.simulado_id ?? null;
  const resultadoHoje = simuladoId ? await getResultadoSimulado(simuladoId) : null;
  const usaQuestoesTeste = resultadoHoje?.questoes.some((q) => q.is_teste) ?? false;

  return (
    <HojeConteudo
      resumo={resumo}
      analise={analise}
      mostrarAvisoDemo={usaQuestoesTeste}
    />
  );
}

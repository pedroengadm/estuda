import type { Metadata } from "next";
import { getDesempenho, getResultadoSimulado, getResumo } from "@/lib/queries";
import { HojeConteudo } from "./hoje-conteudo";

export const metadata: Metadata = { title: "Hoje" };

export default async function HojePage() {
  const [resumo, desempenho] = await Promise.all([getResumo(), getDesempenho()]);
  const simuladoId = resumo.hoje?.simulado_id ?? null;
  const resultadoHoje = simuladoId ? await getResultadoSimulado(simuladoId) : null;
  const usaQuestoesTeste = resultadoHoje?.questoes.some((q) => q.is_teste) ?? false;

  return (
    <HojeConteudo
      resumo={resumo}
      desempenho={desempenho}
      mostrarAvisoDemo={usaQuestoesTeste}
    />
  );
}

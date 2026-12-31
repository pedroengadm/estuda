import type { Metadata } from "next";
import { normalizarRotaRetorno, rotuloRotaRetorno } from "@/lib/navegacao";
import { getExtratoPontos, getResumo } from "@/lib/queries";
import { PontosConteudo } from "./pontos-conteudo";

export const metadata: Metadata = { title: "Meus pontos" };

export default async function PontosPage({
  searchParams,
}: {
  searchParams: Promise<{ voltar?: string | string[] }>;
}) {
  const params = await searchParams;
  const voltarPara = normalizarRotaRetorno(params.voltar);
  const rotuloVoltar = rotuloRotaRetorno(voltarPara);

  const [resumo, lancamentos] = await Promise.all([getResumo(), getExtratoPontos()]);
  return (
    <PontosConteudo
      resumo={resumo}
      lancamentos={lancamentos}
      voltarPara={voltarPara}
      rotuloVoltar={rotuloVoltar}
    />
  );
}

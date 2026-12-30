import type { Metadata } from "next";
import { RefazerClient } from "./refazer-client";

export const metadata: Metadata = { title: "Refazer questão do caderno" };

export default async function RefazerPage({
  searchParams,
}: {
  searchParams: Promise<{ questao?: string | string[] }>;
}) {
  const params = await searchParams;
  const questaoParam = Array.isArray(params.questao) ? params.questao[0] : params.questao;
  return <RefazerClient questaoInicial={typeof questaoParam === "string" ? questaoParam : null} />;
}

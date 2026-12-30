import type { Metadata } from "next";
import { getMateriasCatalogo } from "@/lib/queries";
import { TreinoLivreClient } from "./treino-livre-client";

export const metadata: Metadata = { title: "Treino livre" };

export default async function TreinoLivrePage() {
  const materias = await getMateriasCatalogo();
  return <TreinoLivreClient materias={materias} />;
}

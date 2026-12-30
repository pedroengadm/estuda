import type { Metadata } from "next";
import { getSimuladosEstudoLista } from "@/lib/queries";
import { SimuladosLista } from "./simulados-lista";

export const metadata: Metadata = { title: "Simulados" };

export default async function SimuladosPage() {
  const dados = await getSimuladosEstudoLista();
  return <SimuladosLista dados={dados} />;
}

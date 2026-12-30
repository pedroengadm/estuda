import type { Metadata } from "next";
import { getResumo } from "@/lib/queries";
import { getCaderno } from "@/lib/queries";
import { CadernoLista } from "./caderno-lista";

export const metadata: Metadata = { title: "Caderno de erros" };

export default async function CadernoPage() {
  const [itens, resumo] = await Promise.all([getCaderno(), getResumo()]);

  return (
    <div className="animate-fade-up space-y-6">
      <section>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Caderno de erros</h1>
        <p className="mt-1 text-sm text-slate-600">
          Revise o que errou. Cada questão conta uma vez por dia.
        </p>
      </section>

      <CadernoLista itens={itens} refeitasHoje={resumo.caderno.refeitas_hoje} />
    </div>
  );
}

import type { Metadata } from "next";
import { getResumo } from "@/lib/queries";
import { getCaderno } from "@/lib/queries";
import { CadernoLista } from "./caderno-lista";

export const metadata: Metadata = { title: "Caderno de erros" };

export default async function CadernoPage() {
  const [itens, resumo] = await Promise.all([getCaderno(), getResumo()]);

  return (
    <div className="animate-fade-up space-y-5">
      <section>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Caderno de erros</h1>
        <p className="mt-1 text-sm text-slate-600">
          Questões erradas em simulados e sprints para refazer no seu ritmo. Cada questão pode ser refeita 1 vez
          por dia e conta para a meta do dia; nesta fase o caderno não dá pontos.
        </p>
      </section>

      <CadernoLista itens={itens} refeitasHoje={resumo.caderno.refeitas_hoje} />
    </div>
  );
}

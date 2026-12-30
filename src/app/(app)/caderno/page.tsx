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

      <details className="group rounded-2xl bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold marker:content-none [&::-webkit-details-marker]:hidden">
          <span>Refazer no Caderno pode afetar a Desforra.</span>
          <span className="shrink-0 underline underline-offset-2">saiba mais</span>
        </summary>
        <p className="mt-2 border-t border-amber-900/10 pt-2">
          <strong>Atenção:</strong> se você refizer uma questão primeiro aqui no Caderno, ela{" "}
          <strong>não entra na Desforra de hoje</strong> e{" "}
          <strong>não vale pontos na Desforra</strong>. Questões que estão em uma Desforra em
          andamento ficam bloqueadas aqui até a Desforra terminar.
        </p>
      </details>

      <CadernoLista itens={itens} refeitasHoje={resumo.caderno.refeitas_hoje} />
    </div>
  );
}

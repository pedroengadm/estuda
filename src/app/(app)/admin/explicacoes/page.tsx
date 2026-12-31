import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminRevisaoExplicacoes, type MateriaRevisao } from "@/components/admin-revisao-explicacoes";
import { LinkVoltar } from "@/components/link-voltar";
import { mensagemDeErro } from "@/lib/errors";
import { getPapel } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import type { QuestaoAdmin } from "@/lib/types";

export const metadata: Metadata = { title: "Revisar explicações — Admin" };

export default async function AdminExplicacoesPage() {
  const papel = await getPapel();
  if (!papel) redirect("/login");
  if (papel !== "admin") redirect("/hoje");

  const supabase = await createClient();
  const [questoesResp, materiasResp] = await Promise.all([
    supabase.rpc("admin_listar_questoes", { p_status: null }),
    supabase.from("materias").select("slug, nome, ordem").order("ordem"),
  ]);
  const questoes = (questoesResp.data ?? []) as QuestaoAdmin[];
  const erro = questoesResp.error ? mensagemDeErro(questoesResp.error) : null;
  const materias = (materiasResp.data ?? []) as MateriaRevisao[];

  if (erro) {
    return (
      <div className="animate-fade-up space-y-4">
        <div>
          <LinkVoltar href="/admin" rotulo="Admin" />
        </div>
        <section>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Revisar explicações
          </h1>
        </section>
        <p
          role="alert"
          className="rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm leading-relaxed text-rose-100"
        >
          {erro}
        </p>
      </div>
    );
  }

  return <AdminRevisaoExplicacoes questoes={questoes} materias={materias} />;
}

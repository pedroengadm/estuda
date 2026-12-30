import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminQuestoes } from "@/components/admin-questoes";
import { mensagemDeErro } from "@/lib/errors";
import { getPapel } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import type { QuestaoAdmin } from "@/lib/types";

export const metadata: Metadata = { title: "Administração" };

export default async function AdminPage() {
  const papel = await getPapel();
  if (!papel) redirect("/login");
  if (papel !== "admin") redirect("/hoje");

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_listar_questoes", { p_status: null });
  const questoes = (data ?? []) as QuestaoAdmin[];
  const erro = error ? mensagemDeErro(error) : null;

  return (
    <div className="animate-fade-up space-y-4">
      <section>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Administração</h1>
        <p className="mt-1 text-sm text-slate-600">
          Revise as questões importadas e publique uma questão por vez.
        </p>
      </section>

      {erro ? (
        <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {erro}
        </p>
      ) : (
        <AdminQuestoes questoes={questoes} />
      )}
    </div>
  );
}

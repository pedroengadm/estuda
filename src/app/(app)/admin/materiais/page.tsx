import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminMateriais } from "@/components/admin-materiais";
import { obterUsoStorage } from "@/lib/materiais-server";
import { getAdminMateriais, getAdminPlanos, getPapel } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Materiais e planos — Admin" };

export default async function AdminMateriaisPage() {
  const papel = await getPapel();
  if (!papel) redirect("/login");
  if (papel !== "admin") redirect("/hoje");

  const supabase = await createClient();
  const [planos, materiais, concursosResp, usoStorage] = await Promise.all([
    getAdminPlanos(),
    getAdminMateriais(),
    supabase.from("concursos").select("id, nome").order("nome"),
    obterUsoStorage(),
  ]);
  const concursos = (concursosResp.data ?? []) as { id: string; nome: string }[];

  return (
    <AdminMateriais
      planos={planos}
      materiais={materiais}
      concursos={concursos}
      usoStorage={usoStorage}
    />
  );
}

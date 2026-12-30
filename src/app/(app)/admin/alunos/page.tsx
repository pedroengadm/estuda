import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminAlunos } from "@/components/admin-alunos";
import { getAdminAlunos, getAdminPlanos, getPapel } from "@/lib/queries";

export const metadata: Metadata = { title: "Alunos — Admin" };

export default async function AdminAlunosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const papel = await getPapel();
  if (!papel) redirect("/login");
  if (papel !== "admin") redirect("/hoje");

  const params = await searchParams;
  const qParam = Array.isArray(params.q) ? params.q[0] : params.q;
  const busca = typeof qParam === "string" ? qParam.trim() : "";

  const [alunos, planos] = await Promise.all([
    getAdminAlunos(busca || null),
    getAdminPlanos(),
  ]);

  return <AdminAlunos alunos={alunos} planos={planos} buscaInicial={busca} />;
}

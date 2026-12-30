import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminSugestoes } from "@/components/admin-sugestoes";
import { getAdminSugestoes, getPapel } from "@/lib/queries";

export const metadata: Metadata = { title: "Sugestões — Admin" };

export default async function AdminSugestoesPage() {
  const papel = await getPapel();
  if (!papel) redirect("/login");
  if (papel !== "admin") redirect("/hoje");

  const sugestoes = await getAdminSugestoes();
  return <AdminSugestoes sugestoes={sugestoes} />;
}

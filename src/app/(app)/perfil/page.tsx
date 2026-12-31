import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getResumo, getUsuario } from "@/lib/queries";
import { PerfilConteudo } from "./perfil-conteudo";

export const metadata: Metadata = { title: "Perfil" };

export default async function PerfilPage({
  searchParams,
}: {
  searchParams: Promise<{ voltar?: string | string[] }>;
}) {
  const params = await searchParams;
  const voltar = Array.isArray(params.voltar) ? params.voltar[0] : params.voltar;
  const voltarPara = voltar === "/hoje" ? "/hoje" : "/mais";

  const [user, resumo] = await Promise.all([getUsuario(), getResumo()]);
  if (!user) redirect("/login");

  return (
    <PerfilConteudo
      resumo={resumo}
      email={user.email ?? null}
      criadoEm={user.created_at}
      voltarPara={voltarPara}
    />
  );
}

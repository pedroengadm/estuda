import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from "@/components/ui";
import { getSimuladoEstudo } from "@/lib/queries";
import type { SimuladoEstudoPayload } from "@/lib/types";
import { SimuladoEstudoClient } from "./simulado-estudo-client";

export const metadata: Metadata = { title: "Simulado em andamento" };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function Aviso({
  titulo,
  texto,
  primario,
  secundario,
}: {
  titulo: string;
  texto: string;
  primario: { href: string; rotulo: string };
  secundario?: { href: string; rotulo: string };
}) {
  return (
    <div className="animate-fade-up rounded-[28px] bg-[#fffdf8] p-6 text-center shadow-sm shadow-slate-200/60">
      <h1 className="text-lg font-bold text-[#0b1220]">{titulo}</h1>
      <p className="mt-2 text-sm leading-relaxed text-[#4f5b6e]">{texto}</p>
      <div className="mt-5 grid gap-2.5">
        <Link href={primario.href} className={BOTAO_PRIMARIO}>
          {primario.rotulo}
        </Link>
        {secundario && (
          <Link href={secundario.href} className={BOTAO_SECUNDARIO}>
            {secundario.rotulo}
          </Link>
        )}
      </div>
    </div>
  );
}

export default async function SimuladoEstudoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!UUID_RE.test(id)) {
    return (
      <Aviso
        titulo="Simulado não encontrado"
        texto="Abra um simulado a partir da área Simulados."
        primario={{ href: "/mais/simulados", rotulo: "Ir para Simulados" }}
        secundario={{ href: "/mais", rotulo: "Voltar para Mais" }}
      />
    );
  }

  let payload: SimuladoEstudoPayload | null = null;
  let erro: string | null = null;
  try {
    payload = await getSimuladoEstudo(id);
  } catch (e) {
    erro = e instanceof Error ? e.message : "Não foi possível carregar o simulado.";
  }

  if (!payload) {
    return (
      <Aviso
        titulo="Não foi possível carregar o simulado"
        texto={erro ?? "Registro não encontrado."}
        primario={{ href: "/mais/simulados", rotulo: "Ir para Simulados" }}
        secundario={{ href: "/mais", rotulo: "Voltar para Mais" }}
      />
    );
  }

  if (payload.simulado.status === "finalizado") {
    redirect(`/mais/simulados/${id}/resultado`);
  }

  return <SimuladoEstudoClient payload={payload} />;
}

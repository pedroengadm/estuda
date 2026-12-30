import type { Metadata } from "next";
import Link from "next/link";
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from "@/components/ui";
import { finalizarEObterResultadoSprint } from "@/lib/queries";
import type { ResultadoSprint } from "@/lib/types";
import { ResultadoSprintConteudo } from "./resultado-conteudo";

export const metadata: Metadata = { title: "Resultado do desafio rápido" };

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
    <div className="animate-fade-up rounded-3xl bg-white p-6 text-center shadow-sm shadow-slate-200/70">
      <h1 className="text-lg font-bold text-slate-900">{titulo}</h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{texto}</p>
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

export default async function ResultadoSprintPage({
  searchParams,
}: {
  searchParams: Promise<{ sprint?: string | string[] }>;
}) {
  const params = await searchParams;
  const idParam = Array.isArray(params.sprint) ? params.sprint[0] : params.sprint;
  const sprintId = typeof idParam === "string" && UUID_RE.test(idParam) ? idParam : null;

  if (!sprintId) {
    return (
      <Aviso
        titulo="Nenhum desafio rápido informado"
        texto="Abra o resultado a partir do desafio rápido de hoje ou faça um novo desafio rápido."
        primario={{ href: "/sprint", rotulo: "Ir para o desafio rápido" }}
        secundario={{ href: "/hoje", rotulo: "Voltar para Hoje" }}
      />
    );
  }

  let resultado: ResultadoSprint | null = null;
  let erro: string | null = null;
  try {
    resultado = await finalizarEObterResultadoSprint(sprintId);
  } catch (e) {
    erro = e instanceof Error ? e.message : "Não foi possível carregar o resultado.";
  }

  if (!resultado) {
    const emAndamento = !!erro && /sem resposta/i.test(erro);
    return emAndamento ? (
      <Aviso
        titulo="Desafio rápido em andamento"
        texto="Responda todas as questões para ver o resultado."
        primario={{ href: "/sprint", rotulo: "Continuar desafio rápido" }}
        secundario={{ href: "/hoje", rotulo: "Voltar para Hoje" }}
      />
    ) : (
      <Aviso
        titulo="Não foi possível carregar o resultado"
        texto={erro ?? "Registro não encontrado."}
        primario={{ href: "/hoje", rotulo: "Voltar para Hoje" }}
      />
    );
  }

  return <ResultadoSprintConteudo resultado={resultado} />;
}

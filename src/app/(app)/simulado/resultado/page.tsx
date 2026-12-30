import type { Metadata } from "next";
import Link from "next/link";
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from "@/components/ui";
import { finalizarEObterResultado, getResumo } from "@/lib/queries";
import type { ResultadoSimulado } from "@/lib/types";
import { ResultadoSimuladoConteudo } from "./resultado-conteudo";

export const metadata: Metadata = { title: "Resultado" };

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

export default async function ResultadoPage({
  searchParams,
}: {
  searchParams: Promise<{ simulado?: string | string[] }>;
}) {
  const params = await searchParams;
  const idParam = Array.isArray(params.simulado) ? params.simulado[0] : params.simulado;
  let simuladoId = typeof idParam === "string" && UUID_RE.test(idParam) ? idParam : null;

  if (!simuladoId) {
    const resumo = await getResumo();
    simuladoId = resumo.hoje?.simulado_id ?? null;
  }

  if (!simuladoId) {
    return (
      <Aviso
        titulo="Nenhum simulado hoje"
        texto="Você ainda não fez o simulado de hoje."
        primario={{ href: "/simulado", rotulo: "Fazer simulado" }}
        secundario={{ href: "/hoje", rotulo: "Voltar para Hoje" }}
      />
    );
  }

  let resultado: ResultadoSimulado | null = null;
  let erro: string | null = null;
  try {
    resultado = await finalizarEObterResultado(simuladoId);
  } catch (e) {
    erro = e instanceof Error ? e.message : "Não foi possível carregar o resultado.";
  }

  if (!resultado) {
    const emAndamento = !!erro && /sem resposta/i.test(erro);
    if (emAndamento) {
      return (
        <Aviso
          titulo="Simulado em andamento"
          texto="Responda todas as questões para ver o resultado."
          primario={{ href: "/simulado", rotulo: "Continuar simulado" }}
          secundario={{ href: "/hoje", rotulo: "Voltar para Hoje" }}
        />
      );
    }
    return (
      <Aviso
        titulo="Não foi possível carregar o resultado"
        texto={erro ?? "Registro não encontrado."}
        primario={{ href: "/hoje", rotulo: "Voltar para Hoje" }}
      />
    );
  }

  const resumo = await getResumo();
  return (
    <ResultadoSimuladoConteudo
      resultado={resultado}
      meta={resumo.meta_hoje}
      desforra={resumo.desforra_hoje}
    />
  );
}

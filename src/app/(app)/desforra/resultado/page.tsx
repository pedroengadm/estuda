import type { Metadata } from "next";
import Link from "next/link";
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from "@/components/ui";
import { getResumo, obterResultadoDesforra } from "@/lib/queries";
import type { ResultadoDesforra } from "@/lib/types";
import { ResultadoDesforraConteudo } from "./resultado-conteudo";

export const metadata: Metadata = { title: "Resultado da Desforra" };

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

export default async function ResultadoDesforraPage({
  searchParams,
}: {
  searchParams: Promise<{ desforra?: string | string[] }>;
}) {
  const params = await searchParams;
  const idParam = Array.isArray(params.desforra) ? params.desforra[0] : params.desforra;
  let desforraId = typeof idParam === "string" && UUID_RE.test(idParam) ? idParam : null;

  if (!desforraId) {
    const resumo = await getResumo();
    desforraId = resumo.desforra_hoje.id ?? null;
  }

  if (!desforraId) {
    return (
      <Aviso
        titulo="Nenhuma Desforra hoje"
        texto="A Desforra é opcional e aparece depois do simulado do dia."
        primario={{ href: "/simulado/resultado", rotulo: "Ver resultado do simulado" }}
        secundario={{ href: "/hoje", rotulo: "Voltar para Hoje" }}
      />
    );
  }

  let resultado: ResultadoDesforra | null = null;
  let erro: string | null = null;
  try {
    resultado = await obterResultadoDesforra(desforraId);
  } catch (e) {
    erro = e instanceof Error ? e.message : "Não foi possível carregar o resultado.";
  }

  if (!resultado) {
    const emAndamento = !!erro && /ainda está em andamento/i.test(erro);
    return emAndamento ? (
      <Aviso
        titulo="Desforra em andamento"
        texto="Termine ou aguarde o prazo para ver o resultado."
        primario={{ href: "/desforra", rotulo: "Continuar Desforra" }}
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

  return <ResultadoDesforraConteudo resultado={resultado} />;
}

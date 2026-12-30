import type { Metadata } from "next";
import Link from "next/link";
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from "@/components/ui";
import { finalizarEObterResultadoTreinoLivre } from "@/lib/queries";
import type { ResultadoTreinoLivre } from "@/lib/types";
import { ResultadoTreinoLivreConteudo } from "./resultado-conteudo";

export const metadata: Metadata = { title: "Resultado do treino livre" };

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

export default async function ResultadoTreinoLivrePage({
  searchParams,
}: {
  searchParams: Promise<{ rodada?: string | string[] }>;
}) {
  const params = await searchParams;
  const idParam = Array.isArray(params.rodada) ? params.rodada[0] : params.rodada;
  const rodadaId = typeof idParam === "string" && UUID_RE.test(idParam) ? idParam : null;

  if (!rodadaId) {
    return (
      <Aviso
        titulo="Nenhum treino livre informado"
        texto="Abra o resultado a partir de uma rodada concluída ou faça um novo treino livre."
        primario={{ href: "/treino-livre", rotulo: "Ir para o treino livre" }}
        secundario={{ href: "/hoje", rotulo: "Voltar para Hoje" }}
      />
    );
  }

  let resultado: ResultadoTreinoLivre | null = null;
  let erro: string | null = null;
  try {
    resultado = await finalizarEObterResultadoTreinoLivre(rodadaId);
  } catch (e) {
    erro = e instanceof Error ? e.message : "Não foi possível carregar o resultado.";
  }

  if (!resultado) {
    const emAndamento = !!erro && /sem resposta/i.test(erro);
    const encerrada = !!erro && /encerrado sem conclus/i.test(erro);
    return emAndamento ? (
      <Aviso
        titulo="Treino livre em andamento"
        texto="Responda todas as questões para ver o resultado e o gabarito."
        primario={{ href: "/treino-livre", rotulo: "Continuar treino livre" }}
        secundario={{ href: "/hoje", rotulo: "Voltar para Hoje" }}
      />
    ) : encerrada ? (
      <Aviso
        titulo="Treino livre encerrado"
        texto="Esta rodada foi encerrada antes de terminar e não tem resultado."
        primario={{ href: "/treino-livre", rotulo: "Começar outro treino livre" }}
        secundario={{ href: "/hoje", rotulo: "Voltar para Hoje" }}
      />
    ) : (
      <Aviso
        titulo="Não foi possível carregar o resultado"
        texto={erro ?? "Registro não encontrado."}
        primario={{ href: "/treino-livre", rotulo: "Ir para o treino livre" }}
        secundario={{ href: "/hoje", rotulo: "Voltar para Hoje" }}
      />
    );
  }

  return <ResultadoTreinoLivreConteudo resultado={resultado} />;
}

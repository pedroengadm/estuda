import Link from "next/link";
import { LinkVoltar } from "@/components/link-voltar";
import { RelatorioSimulado } from "@/components/relatorio-simulado";
import { ListaGabarito, ResumoProva } from "@/components/resultado-prova";
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from "@/components/ui";
import type { ResultadoSimuladoEstudo } from "@/lib/types";

export function ResultadoSimuladoEstudoConteudo({
  resultado,
}: {
  resultado: ResultadoSimuladoEstudo;
}) {
  const { simulado, questoes } = resultado;
  const { acertos, erros, total, percentual } = resultado.resultado;
  const rotuloProva =
    simulado.tipo === "prova"
      ? `Prova ${simulado.banca ?? ""} ${simulado.ano ?? ""}`.trim()
      : `Simulado misto de ${simulado.tamanho_solicitado ?? total}`;
  const rotuloModo =
    simulado.modo_gabarito === "a_cada"
      ? "Gabarito revelado a cada questão"
      : "Gabarito revelado só no final";
  const subtitulo = `${rotuloProva} · ${rotuloModo}`;

  return (
    <div className="animate-fade-up space-y-6">
      <div>
        <LinkVoltar href="/mais/simulados" rotulo="Simulados" />
      </div>

      <ResumoProva
        tipo="Simulado"
        dia={simulado.dia}
        pontos={null}
        acertos={acertos}
        total={total}
        percentual={percentual}
        subtitulo={subtitulo}
      />

      {simulado.incompleta && (
        <p
          role="note"
          className="rounded-2xl bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-950"
        >
          <strong>Prova incompleta:</strong> o app tem {simulado.total} de{" "}
          {simulado.total_original} questões da prova original.
        </p>
      )}

      <RelatorioSimulado questoes={questoes} />

      <ListaGabarito itens={questoes} />

      <div className="grid gap-2.5">
        <Link href="/mais/simulados" className={BOTAO_PRIMARIO}>
          Voltar para Simulados
        </Link>
        {erros > 0 && (
          <Link href="/caderno" className={BOTAO_SECUNDARIO}>
            Revisar {erros === 1 ? "1 erro" : `${erros} erros`} no caderno
          </Link>
        )}
        <Link href="/hoje" className={BOTAO_SECUNDARIO}>
          Voltar para Hoje
        </Link>
      </div>
    </div>
  );
}

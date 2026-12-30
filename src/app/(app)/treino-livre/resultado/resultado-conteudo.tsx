import Link from "next/link";
import { ListaGabarito, ResumoProva } from "@/components/resultado-prova";
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from "@/components/ui";
import type { ResultadoTreinoLivre } from "@/lib/types";

export function ResultadoTreinoLivreConteudo({
  resultado,
}: {
  resultado: ResultadoTreinoLivre;
}) {
  const { rodada, questoes } = resultado;
  const { acertos, erros, total, percentual } = resultado.resultado;
  const subtitulo = rodada.materia
    ? `Matéria: ${rodada.materia}`
    : "Rodada variada entre matérias";

  return (
    <div className="animate-fade-up space-y-6">
      <ResumoProva
        tipo="Treino livre"
        dia={rodada.dia}
        pontos={null}
        acertos={acertos}
        total={total}
        percentual={percentual}
        subtitulo={subtitulo}
      />

      <ListaGabarito itens={questoes} />

      <div className="grid gap-2.5">
        <Link href="/hoje" className={BOTAO_PRIMARIO}>
          Voltar para Hoje
        </Link>
        <Link href="/treino-livre" className={BOTAO_SECUNDARIO}>
          Fazer outro treino livre
        </Link>
        {erros > 0 && (
          <Link href="/caderno" className={BOTAO_SECUNDARIO}>
            Revisar {erros === 1 ? "1 erro" : `${erros} erros`} no caderno
          </Link>
        )}
      </div>
    </div>
  );
}

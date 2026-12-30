import Link from "next/link";
import { ListaGabarito, ResumoProva } from "@/components/resultado-prova";
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from "@/components/ui";
import type { ResultadoSprint } from "@/lib/types";

export function ResultadoSprintConteudo({ resultado }: { resultado: ResultadoSprint }) {
  const { sprint, pontuacao, questoes } = resultado;
  const pontos = pontuacao?.pontos ?? 0;
  const acertos = pontuacao?.acertos ?? 0;
  const total = pontuacao?.total ?? sprint.total;
  const percentual = total > 0 ? Math.round((100 * acertos) / total) : 0;
  const erros = questoes.filter((q) => q.correta === false).length;
  const rotuloModo =
    sprint.modo === "materia_fraca" && sprint.materia
      ? `Matéria fraca · ${sprint.materia}`
      : "Sorteio variado entre matérias";

  return (
    <div className="animate-fade-up space-y-6">
      <ResumoProva
        tipo="Desafio rápido"
        dia={sprint.dia}
        pontos={pontos}
        acertos={acertos}
        total={total}
        percentual={percentual}
        subtitulo={rotuloModo}
      />

      <ListaGabarito itens={questoes} />

      <div className="grid gap-2.5">
        <Link href="/hoje" className={BOTAO_PRIMARIO}>
          Voltar para Hoje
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

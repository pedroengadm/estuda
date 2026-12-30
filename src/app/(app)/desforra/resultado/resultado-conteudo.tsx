import Link from "next/link";
import { ListaGabarito, ResumoProva } from "@/components/resultado-prova";
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from "@/components/ui";
import type { ResultadoDesforra } from "@/lib/types";

export function ResultadoDesforraConteudo({ resultado }: { resultado: ResultadoDesforra }) {
  const { desforra, pontuacao, questoes } = resultado;
  const pontos = pontuacao?.pontos ?? 0;
  const acertos = pontuacao?.acertos ?? 0;
  const total = pontuacao?.total ?? desforra.total;
  const percentual = total > 0 ? Math.round((100 * acertos) / total) : 0;
  const erros = questoes.filter((q) => q.correta === false).length;
  const semResposta = questoes.filter((q) => q.resposta === null).length;

  return (
    <div className="animate-fade-up space-y-6">
      <ResumoProva
        tipo="Desforra"
        dia={desforra.dia}
        pontos={pontos}
        acertos={acertos}
        total={total}
        percentual={percentual}
        subtitulo="Recuperação das questões erradas do simulado"
      />

      {desforra.encerrada_por_tempo && (
        <section className="rounded-2xl bg-amber-50 p-4 text-sm leading-relaxed text-amber-900">
          <p className="font-bold">O tempo esgotou antes de responder tudo.</p>
          <p className="mt-1">
            Os acertos feitos antes do prazo foram mantidos. Erro ou tempo esgotado não tiram pontos
            nem ofensiva.
          </p>
          {semResposta > 0 && (
            <p className="mt-1">
              {semResposta === 1
                ? "1 questão ficou sem resposta e não mostra gabarito."
                : `${semResposta} questões ficaram sem resposta e não mostram gabarito.`}
            </p>
          )}
        </section>
      )}

      <ListaGabarito itens={questoes} />

      <div className="grid gap-2.5">
        <Link href="/hoje" className={BOTAO_PRIMARIO}>
          Voltar para Hoje
        </Link>
        {erros > 0 && (
          <Link href="/caderno" className={BOTAO_SECUNDARIO}>
            Abrir Caderno de erros
          </Link>
        )}
        <Link href="/simulado/resultado" className={BOTAO_SECUNDARIO}>
          Ver resultado do simulado
        </Link>
      </div>
    </div>
  );
}

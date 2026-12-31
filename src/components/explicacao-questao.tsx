import type { ExplicacaoQuestao } from "@/lib/types";

/** Explicação revisada da questão: texto geral + comentários opcionais por alternativa. */
export function ExplicacaoQuestaoBloco({
  explicacao,
  recolhivel = false,
  className = "",
}: {
  explicacao: ExplicacaoQuestao | null | undefined;
  recolhivel?: boolean;
  className?: string;
}) {
  if (!explicacao) return null;

  const texto = explicacao.texto?.trim() ?? "";
  const alternativas = Object.entries(explicacao.alternativas ?? {})
    .filter(([, comentario]) => typeof comentario === "string" && comentario.trim().length > 0)
    .sort(([a], [b]) => a.localeCompare(b));
  if (!texto && alternativas.length === 0) return null;

  const conteudo = (
    <div className="space-y-3">
      {texto && (
        <p className="whitespace-pre-line text-sm leading-relaxed text-[#e2e8f0]">{texto}</p>
      )}
      {alternativas.length > 0 && (
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#ffd21f]">
            Por alternativa
          </p>
          <ul className="mt-2 space-y-2">
            {alternativas.map(([letra, comentario]) => (
              <li key={letra} className="flex items-start gap-2.5 rounded-xl bg-[#081322] p-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#17263f] text-[11px] font-extrabold text-[#ffd21f]">
                  {letra}
                </span>
                <p className="whitespace-pre-line text-xs leading-relaxed text-[#cbd5e1]">
                  {comentario.trim()}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );

  if (recolhivel) {
    return (
      <details
        className={`group rounded-2xl border border-[#ffd21f]/20 bg-[#ffd21f]/[0.06] ${className}`}
      >
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2.5 text-sm font-extrabold text-[#ffe58a] marker:content-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f] [&::-webkit-details-marker]:hidden">
          Ver explicação
          <span
            aria-hidden="true"
            className="text-xs font-semibold text-[#9fb0c8] transition group-open:rotate-180"
          >
            ▾
          </span>
        </summary>
        <div className="border-t border-[#ffd21f]/15 px-4 py-3.5">{conteudo}</div>
      </details>
    );
  }

  return (
    <section
      aria-label="Explicação da questão"
      className={`rounded-2xl border border-[#ffd21f]/20 bg-[#ffd21f]/[0.06] p-4 ${className}`}
    >
      <p className="mb-2 text-sm font-extrabold text-[#ffe58a]">Explicação</p>
      {conteudo}
    </section>
  );
}

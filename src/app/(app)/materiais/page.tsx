import type { Metadata } from "next";
import Link from "next/link";
import { IconeArquivo, IconeCadeado, IconeSetaEsquerda } from "@/components/icons";
import { BOTAO_PRIMARIO } from "@/components/ui";
import { formatarDia } from "@/lib/format";
import { formatarBytes, rotuloCategoria } from "@/lib/materiais";
import { getMateriaisAluno, getMeuPlano } from "@/lib/queries";
import type { MaterialAluno } from "@/lib/types";

export const metadata: Metadata = { title: "Materiais" };

function agruparPorCategoria(materiais: MaterialAluno[]) {
  const mapa = new Map<string, MaterialAluno[]>();
  for (const material of materiais) {
    const lista = mapa.get(material.categoria) ?? [];
    lista.push(material);
    mapa.set(material.categoria, lista);
  }
  return [...mapa.entries()];
}

export default async function MateriaisPage() {
  const [plano, materiais] = await Promise.all([getMeuPlano(), getMateriaisAluno()]);
  const liberados = materiais.filter((m) => m.liberado);
  const bloqueados = materiais.filter((m) => !m.liberado);
  const gruposLiberados = agruparPorCategoria(liberados);

  return (
    <div className="animate-fade-up space-y-6">
      <header>
        <h1 className="text-[31px] font-extrabold leading-none tracking-[-0.05em] text-[#0b1220]">
          Materiais
        </h1>
        <p className="mt-2 text-xs text-[#667085]">
          Seu plano: <strong className="font-bold text-[#0b1220]">{plano.nome}</strong>
          {plano.codigo !== "recruta" && plano.valido_ate
            ? ` · válido até ${formatarDia(plano.valido_ate)}`
            : ""}
        </p>
      </header>

      {plano.expirado && (
        <p className="rounded-2xl bg-[#f3ead6] px-4 py-3 text-xs font-semibold leading-relaxed text-[#7d5c12]">
          Seu plano {plano.plano_contratado_nome ?? "anterior"} venceu. O acesso voltou ao plano
          Recruta; fale com o suporte para renovar.
        </p>
      )}

      {materiais.length === 0 ? (
        <section className="rounded-[28px] bg-[#fffdf8] p-6 text-center shadow-sm shadow-slate-200/60">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#f3ead6] text-[#a77b18]">
            <IconeArquivo className="h-6 w-6" />
          </span>
          <h2 className="mt-3 text-base font-bold text-[#0b1220]">Nenhum material publicado</h2>
          <p className="mt-1 text-sm leading-relaxed text-[#667085]">
            Quando a administração publicar PDFs para o seu concurso, eles aparecerão aqui.
          </p>
          <Link href="/hoje" className={`mt-5 ${BOTAO_PRIMARIO}`}>
            Voltar para Hoje
          </Link>
        </section>
      ) : (
        <>
          {gruposLiberados.length === 0 && bloqueados.length > 0 && (
            <p className="rounded-2xl bg-[#fffdf8] px-4 py-3 text-xs leading-relaxed text-[#667085] shadow-sm shadow-slate-200/60">
              Seu plano atual ainda não libera materiais. Veja abaixo o que está disponível em
              outros planos.
            </p>
          )}

          {gruposLiberados.map(([categoria, itens]) => (
            <section key={categoria} aria-labelledby={`categoria-${categoria}`} className="space-y-3">
              <h2
                id={`categoria-${categoria}`}
                className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#667085]"
              >
                {rotuloCategoria(categoria)}
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {itens.map((material) => (
                  <a
                    key={material.id}
                    href={`/api/materiais/${material.id}/arquivo`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[168px] flex-col rounded-[20px] bg-[#08101f] p-4 text-[#fbf8f2] shadow-sm shadow-slate-900/15 transition hover:-translate-y-0.5 hover:bg-[#0d1b31] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a77b18]"
                  >
                    <span className="text-[9px] font-extrabold uppercase tracking-[0.18em] text-[#e4b94f]">
                      {rotuloCategoria(material.categoria)}
                    </span>
                    {material.modulo && (
                      <span className="mt-1 line-clamp-2 text-[10px] text-[#aeb8c9]">
                        {material.modulo}
                      </span>
                    )}
                    <span className="mt-auto pt-5 text-[17px] font-extrabold leading-tight tracking-[-0.02em]">
                      {material.titulo}
                    </span>
                    {material.descricao && (
                      <span className="mt-1 line-clamp-2 text-[10px] leading-snug text-[#aeb8c9]">
                        {material.descricao}
                      </span>
                    )}
                    <span className="mt-3 flex items-center justify-between gap-2 text-[10px] font-semibold text-[#e4b94f]">
                      <span>Abrir PDF ↗</span>
                      {material.arquivo_tamanho_bytes ? (
                        <span className="text-[#8f9eb5]">
                          {formatarBytes(material.arquivo_tamanho_bytes)}
                        </span>
                      ) : null}
                    </span>
                  </a>
                ))}
              </div>
            </section>
          ))}

          {bloqueados.length > 0 && (
            <section aria-labelledby="titulo-bloqueados" className="space-y-3">
              <h2
                id="titulo-bloqueados"
                className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#667085]"
              >
                Disponível em outros planos
              </h2>
              <ul className="space-y-3">
                {bloqueados.map((material) => (
                  <li
                    key={material.id}
                    className="flex items-start gap-3 rounded-[20px] border border-[#0b1220]/10 bg-[#fffdf8] p-4 shadow-sm shadow-slate-200/50"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#f3ead6] text-[#a77b18]">
                      <IconeCadeado className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[13px] font-extrabold text-[#0b1220]">
                          {material.titulo}
                        </p>
                        <span className="rounded-full bg-[#efe7d7] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#687184]">
                          Bloqueado
                        </span>
                      </div>
                      {material.modulo && (
                        <p className="mt-0.5 text-[11px] text-[#7e8798]">{material.modulo}</p>
                      )}
                      <p className="mt-1.5 text-[11px] leading-relaxed text-[#667085]">
                        Disponível no plano{" "}
                        <strong className="font-bold text-[#0b1220]">
                          {material.planos.length > 0
                            ? material.planos.join(" ou ")
                            : "superior"}
                        </strong>
                        .
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      <div className="grid gap-2.5">
        <Link href="/hoje" className={BOTAO_PRIMARIO}>
          <IconeSetaEsquerda className="h-5 w-5" />
          Voltar para Hoje
        </Link>
      </div>
    </div>
  );
}

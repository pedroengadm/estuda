import type { Metadata } from "next";
import Link from "next/link";
import {
  IconeArquivo,
  IconeCadeado,
  IconeSetaEsquerda,
} from "@/components/icons";
import { BOTAO_PRIMARIO, BOTAO_SUAVE } from "@/components/ui";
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
  const grupos = agruparPorCategoria(materiais);
  const bloqueados = materiais.filter((m) => !m.liberado).length;

  return (
    <div className="animate-fade-up space-y-6">
      <section>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Materiais</h1>
        <p className="mt-1 text-sm text-slate-600">
          PDFs das provas e módulos de estudo liberados pelo seu plano.
        </p>
      </section>

      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-blue-800 to-blue-700 p-5 text-white shadow-lg shadow-blue-800/20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10"
        />
        <div className="relative">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-50">
            Seu plano
          </p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight">{plano.nome}</h2>
          {plano.codigo === "recruta" ? (
            <p className="mt-1.5 text-sm text-blue-50">Plano gratuito, sem data de validade.</p>
          ) : plano.valido_ate ? (
            <p className="mt-1.5 text-sm text-blue-50">
              Válido até o fim do dia {formatarDia(plano.valido_ate)}.
            </p>
          ) : null}
          {plano.expirado && (
            <p className="mt-3 rounded-2xl bg-amber-50/95 px-4 py-3 text-xs font-semibold leading-relaxed text-amber-900">
              Seu plano {plano.plano_contratado_nome ?? "anterior"} venceu. O acesso voltou ao
              plano Recruta; fale com o suporte para renovar.
            </p>
          )}
          <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-blue-900/30 p-3 text-center">
            <div>
              <p className="text-xl font-bold tabular-nums">{materiais.length - bloqueados}</p>
              <p className="mt-0.5 text-[11px] font-medium text-blue-50">liberados</p>
            </div>
            <div>
              <p className="text-xl font-bold tabular-nums">{bloqueados}</p>
              <p className="mt-0.5 text-[11px] font-medium text-blue-50">bloqueados</p>
            </div>
          </div>
        </div>
      </section>

      {materiais.length === 0 ? (
        <section className="rounded-3xl bg-white p-6 text-center shadow-sm shadow-slate-200/70">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-blue-50 text-blue-700">
            <IconeArquivo className="h-6 w-6" />
          </span>
          <h2 className="mt-3 text-base font-bold text-slate-900">Nenhum material publicado</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Quando a administração publicar PDFs para o seu concurso, eles aparecerão aqui.
          </p>
          <Link href="/hoje" className={`mt-5 ${BOTAO_PRIMARIO}`}>
            Voltar para Hoje
          </Link>
        </section>
      ) : (
        grupos.map(([categoria, itens]) => (
          <section key={categoria} aria-labelledby={`categoria-${categoria}`} className="space-y-3">
            <h2 id={`categoria-${categoria}`} className="text-base font-bold text-slate-900">
              {rotuloCategoria(categoria)}
            </h2>
            <ul className="space-y-3">
              {itens.map((material) => (
                <li
                  key={material.id}
                  className={`rounded-3xl p-4 shadow-sm ${
                    material.liberado
                      ? "bg-white shadow-slate-200/70"
                      : "bg-slate-100 shadow-slate-200/40"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${
                        material.liberado
                          ? "bg-blue-50 text-blue-700"
                          : "bg-slate-200 text-slate-500"
                      }`}
                    >
                      {material.liberado ? (
                        <IconeArquivo className="h-5 w-5" />
                      ) : (
                        <IconeCadeado className="h-5 w-5" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3
                          className={`text-sm font-bold ${
                            material.liberado ? "text-slate-900" : "text-slate-700"
                          }`}
                        >
                          {material.titulo}
                        </h3>
                        {!material.liberado && (
                          <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                            Bloqueado
                          </span>
                        )}
                      </div>
                      {material.modulo && (
                        <p className="mt-0.5 text-xs font-medium text-slate-600">
                          {material.modulo}
                        </p>
                      )}
                      {material.descricao && (
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                          {material.descricao}
                        </p>
                      )}
                      {material.liberado ? (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <a
                            href={`/api/materiais/${material.id}/arquivo`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={BOTAO_SUAVE}
                          >
                            <IconeArquivo className="h-4 w-4" />
                            Abrir PDF
                          </a>
                          {material.arquivo_tamanho_bytes ? (
                            <span className="text-xs text-slate-600">
                              {formatarBytes(material.arquivo_tamanho_bytes)}
                            </span>
                          ) : null}
                        </div>
                      ) : (
                        <p className="mt-2 rounded-2xl bg-white/80 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700">
                          Disponível no plano{" "}
                          <strong>
                            {material.planos.length > 0
                              ? material.planos.join(" ou ")
                              : "superior"}
                          </strong>
                          .
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))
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

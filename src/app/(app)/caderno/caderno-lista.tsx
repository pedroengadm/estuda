"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { IconeCheck, IconeLivro, IconeRelogio, IconeSetaDireita, IconeX } from "@/components/icons";
import { BOTAO_PRIMARIO, BOTAO_SUAVE } from "@/components/ui";
import type { CadernoItem } from "@/lib/types";

function formatarDataHora(iso: string): string {
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Bahia",
  }).format(data);
}

const CHIP_FILTRO =
  "min-h-10 shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

/** Lista do caderno com filtro por matéria e busca simples (tudo no navegador, sem escrita). */
export function CadernoLista({ itens, refeitasHoje }: { itens: CadernoItem[]; refeitasHoje: number }) {
  const [materia, setMateria] = useState<string>("todas");
  const [busca, setBusca] = useState("");

  const materias = useMemo(() => {
    const mapa = new Map<string, { id: string; nome: string; total: number }>();
    for (const item of itens) {
      const atual = mapa.get(item.materia_id);
      if (atual) atual.total += 1;
      else mapa.set(item.materia_id, { id: item.materia_id, nome: item.materia, total: 1 });
    }
    return [...mapa.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  }, [itens]);

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase("pt-BR");
    return itens.filter((item) => {
      if (materia !== "todas" && item.materia_id !== materia) return false;
      if (!termo) return true;
      return (
        item.enunciado.toLocaleLowerCase("pt-BR").includes(termo) ||
        item.assunto.toLocaleLowerCase("pt-BR").includes(termo) ||
        item.materia.toLocaleLowerCase("pt-BR").includes(termo)
      );
    });
  }, [itens, materia, busca]);

  const pendentes = itens.filter((i) => !i.refeita_hoje && !i.bloqueada_desforra);
  const bloqueadas = itens.filter((i) => !i.refeita_hoje && i.bloqueada_desforra);

  if (itens.length === 0) {
    return (
      <section className="rounded-3xl bg-white p-6 text-center shadow-sm shadow-slate-200/70">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-blue-50 text-blue-700">
          <IconeLivro className="h-6 w-6" />
        </span>
        <h2 className="mt-3 text-base font-bold text-slate-900">Nenhum erro no caderno</h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-600">
          As questões que você errar no simulado ou no desafio rápido aparecem aqui.
        </p>
        <Link href="/hoje" className={`mt-5 ${BOTAO_PRIMARIO}`}>
          Ir para Hoje
        </Link>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      {pendentes.length > 0 ? (
        <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-blue-800 to-blue-700 p-5 text-white shadow-lg shadow-blue-800/20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10"
          />
          <div className="relative">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-50">
              Caderno de erros
            </p>
            <h2 className="mt-2 text-2xl font-extrabold leading-tight tracking-tight">
              {pendentes.length}{" "}
              {pendentes.length === 1 ? "questão para revisar" : "questões para revisar"}
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-blue-900/30 p-3 text-center">
              <div>
                <p className="text-xl font-bold tabular-nums">{itens.length}</p>
                <p className="mt-0.5 text-[11px] font-medium text-blue-50">no caderno</p>
              </div>
              <div>
                <p className="text-xl font-bold tabular-nums">{refeitasHoje}</p>
                <p className="mt-0.5 text-[11px] font-medium text-blue-50">refeitas hoje</p>
              </div>
            </div>
            <Link
              href={`/caderno/refazer?questao=${pendentes[0].questao_id}`}
              className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 text-base font-bold text-blue-700 shadow-sm transition hover:bg-blue-50 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Refazer pendentes ({pendentes.length})
              <IconeSetaDireita className="h-5 w-5" />
            </Link>
          </div>
        </section>
      ) : bloqueadas.length > 0 ? (
        <section className="rounded-[28px] bg-amber-50 p-5">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-800">
              <IconeRelogio className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-slate-900">
                {bloqueadas.length === 1
                  ? "1 questão bloqueada pela Desforra"
                  : `${bloqueadas.length} questões bloqueadas pela Desforra`}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">
                Elas estão em uma Desforra em andamento. Termine ou aguarde o prazo para refazer no
                Caderno.
              </p>
            </div>
          </div>
        </section>
      ) : (
        <section className="rounded-[28px] bg-emerald-50 p-5">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700">
              <IconeCheck className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-slate-900">Tudo revisado hoje</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">
                Você já refez {refeitasHoje} de {itens.length} questões. Volte amanhã para novas
                tentativas.
              </p>
            </div>
          </div>
        </section>
      )}

      <div className="space-y-3">
        <label htmlFor="busca-caderno" className="sr-only">
          Buscar no caderno
        </label>
        <input
          id="busca-caderno"
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar questão"
          className="h-12 w-full rounded-2xl border border-transparent bg-white px-4 text-base text-slate-900 shadow-sm shadow-slate-200/70 outline-none transition placeholder:text-slate-500 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
        />

        <div
          className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="group"
          aria-label="Filtrar por matéria"
        >
          <button
            type="button"
            onClick={() => setMateria("todas")}
            aria-pressed={materia === "todas"}
            className={`${CHIP_FILTRO} ${
              materia === "todas"
                ? "bg-blue-700 text-white shadow-sm shadow-blue-700/20"
                : "bg-white text-slate-700 shadow-sm shadow-slate-200/70 hover:bg-blue-50 hover:text-blue-700"
            }`}
          >
            Todas ({itens.length})
          </button>
          {materias.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMateria(m.id)}
              aria-pressed={materia === m.id}
              className={`${CHIP_FILTRO} ${
                materia === m.id
                  ? "bg-blue-700 text-white shadow-sm shadow-blue-700/20"
                  : "bg-white text-slate-700 shadow-sm shadow-slate-200/70 hover:bg-blue-50 hover:text-blue-700"
              }`}
            >
              {m.nome} ({m.total})
            </button>
          ))}
        </div>
      </div>

      {filtrados.length === 0 ? (
        <p className="rounded-2xl bg-white p-5 text-center text-sm text-slate-600 shadow-sm shadow-slate-200/70">
          Nenhuma questão encontrada com esse filtro.
        </p>
      ) : (
        <ul className="space-y-3">
          {filtrados.map((item) => {
            const tentativa = item.tentativa_hoje;
            return (
              <li key={item.questao_id} className="rounded-2xl bg-white p-4 shadow-sm shadow-slate-200/70">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-blue-700">
                    {item.materia}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                    {item.banca} · {item.ano}
                  </span>
                  {item.is_teste && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                      Teste
                    </span>
                  )}
                  {item.bloqueada_desforra && (
                    <span className="rounded-full bg-amber-50 px-2.5 py-1 font-semibold text-amber-800">
                      Na Desforra em andamento
                    </span>
                  )}
                  <span className="ml-auto rounded-full bg-rose-50 px-2.5 py-1 font-semibold text-rose-700">
                    {item.total_erros} {item.total_erros === 1 ? "erro" : "erros"}
                  </span>
                </div>

                <p className="mt-2 text-xs font-medium text-slate-600">{item.assunto}</p>
                <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-slate-800">
                  {item.enunciado}
                </p>
                <p className="mt-2 text-xs text-slate-600">
                  Último erro em {formatarDataHora(item.ultimo_erro_em)}
                </p>

                {tentativa ? (
                  <div
                    className={`mt-3 rounded-2xl p-3.5 ${
                      tentativa.correta ? "bg-emerald-50" : "bg-rose-50"
                    }`}
                  >
                    <p
                      className={`flex items-center gap-2 text-xs font-bold ${
                        tentativa.correta ? "text-emerald-800" : "text-rose-800"
                      }`}
                    >
                      <span
                        className={`grid h-5 w-5 place-items-center rounded-full text-white ${
                          tentativa.correta ? "bg-emerald-700" : "bg-rose-600"
                        }`}
                      >
                        {tentativa.correta ? (
                          <IconeCheck className="h-3.5 w-3.5" />
                        ) : (
                          <IconeX className="h-3.5 w-3.5" />
                        )}
                      </span>
                      {tentativa.correta ? "Você acertou ao refazer hoje" : "Você errou ao refazer hoje"}
                    </p>
                    <p className="mt-1.5 text-xs text-slate-800">
                      Sua resposta: <strong>{tentativa.resposta}</strong> · Gabarito:{" "}
                      <strong>{tentativa.gabarito}</strong>
                    </p>
                  </div>
                ) : item.bloqueada_desforra ? (
                  <div className="mt-3 rounded-2xl bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
                    <p className="font-bold">Bloqueada pela Desforra em andamento</p>
                    <p className="mt-0.5">
                      Termine ou aguarde o prazo da Desforra para refazer esta questão aqui.
                    </p>
                  </div>
                ) : (
                  <Link
                    href={`/caderno/refazer?questao=${item.questao_id}`}
                    className={`mt-3 ${BOTAO_SUAVE}`}
                  >
                    Refazer questão
                    <IconeSetaDireita className="h-4 w-4" />
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

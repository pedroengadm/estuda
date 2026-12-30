"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { IconeCheck, IconeLivro, IconeX } from "@/components/icons";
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

  const pendentes = itens.filter((i) => !i.refeita_hoje);

  if (itens.length === 0) {
    return (
      <section className="rounded-3xl border border-dashed border-slate-300 bg-white p-6 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-500">
          <IconeLivro className="h-6 w-6" />
        </span>
        <p className="mt-3 text-sm font-semibold text-slate-900">Nenhum erro no caderno ainda</p>
        <p className="mt-1 text-sm leading-relaxed text-slate-600">
          Quando você errar uma questão no simulado ou no sprint, ela aparece aqui para ser refeita depois.
        </p>
        <Link
          href="/hoje"
          className="mt-4 inline-flex h-11 items-center justify-center rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800"
        >
          Ir para Hoje
        </Link>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-2xl font-extrabold tabular-nums leading-none text-slate-900">{itens.length}</p>
            <p className="mt-1 text-xs text-slate-500">
              {itens.length === 1 ? "questão no caderno" : "questões no caderno"}
            </p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-extrabold tabular-nums leading-none text-slate-900">{refeitasHoje}</p>
            <p className="mt-1 text-xs text-slate-500">
              {refeitasHoje === 1 ? "refeita hoje" : "refeitas hoje"}
            </p>
          </div>
        </div>
        {pendentes.length > 0 ? (
          <Link
            href={`/caderno/refazer?questao=${pendentes[0].questao_id}`}
            className="mt-4 flex h-12 w-full items-center justify-center rounded-xl bg-blue-700 px-5 text-base font-semibold text-white shadow-sm shadow-blue-700/20 transition hover:bg-blue-800 active:scale-[0.99]"
          >
            Refazer pendentes de hoje ({pendentes.length})
          </Link>
        ) : (
          <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            Você já refez todas as questões do caderno hoje. Volte amanhã para novas tentativas.
          </p>
        )}
      </section>

      <div className="space-y-2.5">
        <label htmlFor="busca-caderno" className="sr-only">
          Buscar no caderno
        </label>
        <input
          id="busca-caderno"
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por enunciado, assunto ou matéria"
          className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-blue-500"
        />

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por matéria">
          <button
            type="button"
            onClick={() => setMateria("todas")}
            aria-pressed={materia === "todas"}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              materia === "todas"
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:border-blue-300"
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
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                materia === m.id
                  ? "border-blue-600 bg-blue-600 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:border-blue-300"
              }`}
            >
              {m.nome} ({m.total})
            </button>
          ))}
        </div>
      </div>

      {filtrados.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-center text-sm text-slate-600">
          Nenhuma questão encontrada com esse filtro.
        </p>
      ) : (
        <ul className="space-y-3">
          {filtrados.map((item) => {
            const tentativa = item.tentativa_hoje;
            return (
              <li key={item.questao_id} className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-blue-700">
                    {item.materia}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-600">
                    {item.banca} · {item.ano}
                  </span>
                  {item.is_teste && (
                    <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 font-semibold text-amber-700">
                      Teste
                    </span>
                  )}
                  <span className="ml-auto rounded-full bg-rose-50 px-2.5 py-1 font-semibold text-rose-700">
                    {item.total_erros} {item.total_erros === 1 ? "erro" : "erros"}
                  </span>
                </div>

                <p className="mt-2 text-xs font-medium text-slate-500">{item.assunto}</p>
                <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-slate-800">{item.enunciado}</p>
                <p className="mt-2 text-[11px] text-slate-500">
                  Último erro em {formatarDataHora(item.ultimo_erro_em)}
                </p>

                {tentativa ? (
                  <div
                    className={`mt-3 rounded-xl border px-3 py-2.5 text-xs ${
                      tentativa.correta
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-rose-200 bg-rose-50 text-rose-800"
                    }`}
                  >
                    <p className="flex items-center gap-1.5 font-semibold">
                      {tentativa.correta ? (
                        <IconeCheck className="h-4 w-4" />
                      ) : (
                        <IconeX className="h-4 w-4" />
                      )}
                      {tentativa.correta ? "Você acertou ao refazer hoje" : "Você errou ao refazer hoje"}
                    </p>
                    <p className="mt-1">
                      Sua resposta: <strong>{tentativa.resposta}</strong> · Gabarito:{" "}
                      <strong>{tentativa.gabarito}</strong>. Volte amanhã para refazer de novo.
                    </p>
                  </div>
                ) : (
                  <Link
                    href={`/caderno/refazer?questao=${item.questao_id}`}
                    className="mt-3 inline-flex h-10 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 px-4 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
                  >
                    Refazer questão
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

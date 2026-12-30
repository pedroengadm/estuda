"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { mensagemDeErro } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";
import { IconeSpinner } from "./icons";

const PRESETS = [10, 15, 20, 30, 50] as const;

/**
 * Formulário da meta diária. A RPC só aceita inteiro de 5 a 100 e a mudança
 * passa a valer no dia seguinte (calculado no banco, não aqui).
 */
export function EditarMeta({ metaDiaria, metaHoje }: { metaDiaria: number; metaHoje: number }) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [valor, setValor] = useState(String(metaDiaria));
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [salvo, setSalvo] = useState("");

  function abrir() {
    setValor(String(metaDiaria));
    setErro("");
    setSalvo("");
    setAberto(true);
  }

  async function salvar(evento: React.FormEvent) {
    evento.preventDefault();
    setErro("");
    setSalvo("");

    const numero = Number(valor);
    if (!Number.isInteger(numero) || numero < 5 || numero > 100) {
      setErro("Escolha um número inteiro entre 5 e 100.");
      return;
    }

    setEnviando(true);
    const supabase = createClient();
    const { data, error } = await supabase.rpc("definir_meta_diaria", { p_meta: numero });
    setEnviando(false);

    if (error) {
      setErro(mensagemDeErro(error, "Não foi possível salvar a meta."));
      return;
    }

    const r = data as { meta_diaria?: number; meta_hoje?: number } | null;
    const nova = r?.meta_diaria ?? numero;
    const hoje = r?.meta_hoje ?? metaHoje;
    setSalvo(
      `Nova meta salva: ${nova} questões por dia. Ela vale a partir de amanhã; hoje continua valendo ${hoje}.`,
    );
    setAberto(false);
    router.refresh();
  }

  return (
    <div>
      {!aberto && (
        <button
          type="button"
          onClick={abrir}
          className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Editar meta
        </button>
      )}

      {aberto && (
        <form onSubmit={salvar} className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs font-semibold text-slate-700">Escolha sua meta diária de questões</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {PRESETS.map((p) => {
              const ativo = Number(valor) === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setValor(String(p))}
                  aria-pressed={ativo}
                  disabled={enviando}
                  className={`h-9 min-w-11 rounded-lg border px-2.5 text-sm font-semibold tabular-nums transition ${
                    ativo
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:border-blue-300"
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex items-end gap-2">
            <label htmlFor="meta-personalizada" className="min-w-0 flex-1 text-xs font-medium text-slate-600">
              Outro valor (5 a 100)
              <input
                id="meta-personalizada"
                type="number"
                inputMode="numeric"
                min={5}
                max={100}
                step={1}
                value={valor}
                onChange={(e) => setValor(e.target.value)}
                disabled={enviando}
                className="mt-1 h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-base tabular-nums text-slate-900 outline-none focus:border-blue-500"
              />
            </label>
            <button
              type="submit"
              disabled={enviando}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-70"
            >
              {enviando ? <IconeSpinner className="h-4 w-4" /> : null}
              {enviando ? "Salvando..." : "Salvar"}
            </button>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
            A nova meta passa a valer a partir de amanhã. O dia de hoje continua com a meta atual.
          </p>
          {erro && (
            <p role="alert" className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {erro}
            </p>
          )}
          <button
            type="button"
            onClick={() => setAberto(false)}
            disabled={enviando}
            className="mt-2 text-xs font-medium text-slate-500 underline-offset-2 hover:underline"
          >
            Cancelar
          </button>
        </form>
      )}

      {salvo && (
        <p role="status" className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          {salvo}
        </p>
      )}
    </div>
  );
}

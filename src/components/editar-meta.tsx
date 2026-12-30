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
    <>
      {!aberto && (
        <button
          type="button"
          onClick={abrir}
          className="inline-flex h-9 shrink-0 items-center justify-center rounded-full border border-white/15 px-3 text-sm font-semibold text-[#d7deea] transition hover:border-[#e4b94f]/60 hover:text-[#e4b94f] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0cf7a]"
        >
          Editar meta
        </button>
      )}

      {aberto && (
        <form onSubmit={salvar} className="w-full rounded-2xl border border-white/10 bg-white/5 p-3.5">
          <p className="text-sm font-semibold text-[#fbf8f2]">Escolha sua meta diária de questões</p>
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
                  className={`h-11 min-w-12 rounded-xl border px-3 text-sm font-semibold tabular-nums transition ${
                    ativo
                      ? "border-[#e4b94f] bg-[#e4b94f] text-[#0b1220]"
                      : "border-white/10 bg-white/5 text-[#d7deea] hover:text-[#e4b94f]"
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex items-end gap-2">
            <label htmlFor="meta-personalizada" className="min-w-0 flex-1 text-sm font-semibold text-[#d7deea]">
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
                className="mt-1 h-10 w-full rounded-xl border border-white/15 bg-white/10 px-3 text-base tabular-nums text-[#fbf8f2] outline-none focus:border-[#e4b94f]"
              />
            </label>
            <button
              type="submit"
              disabled={enviando}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#e4b94f] px-4 text-sm font-bold text-[#0b1220] transition hover:bg-[#edc45f] disabled:opacity-70"
            >
              {enviando ? <IconeSpinner className="h-4 w-4" /> : null}
              {enviando ? "Salvando..." : "Salvar"}
            </button>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#d7deea]">
            A nova meta passa a valer a partir de amanhã. O dia de hoje continua com a meta atual.
          </p>
          {erro && (
            <p role="alert" className="mt-2 rounded-lg border border-rose-400/25 bg-rose-400/10 px-3 py-2 text-sm text-rose-200">
              {erro}
            </p>
          )}
          <button
            type="button"
            onClick={() => setAberto(false)}
            disabled={enviando}
            className="mt-2 py-1 text-sm font-semibold text-[#b6bfce] underline-offset-2 hover:text-white hover:underline"
          >
            Cancelar
          </button>
        </form>
      )}

      {salvo && (
        <p role="status" className="w-full rounded-xl bg-emerald-400/10 px-3.5 py-2.5 text-sm leading-relaxed text-emerald-200">
          {salvo}
        </p>
      )}
    </>
  );
}

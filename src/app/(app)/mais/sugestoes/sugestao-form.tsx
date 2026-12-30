"use client";

import { FormEvent, useState } from "react";
import { IconeCheck, IconeSpinner, IconeX } from "@/components/icons";
import { BOTAO_PRIMARIO } from "@/components/ui";
import { mensagemDeErro } from "@/lib/errors";
import { TIPOS_SUGESTAO, type TipoSugestao } from "@/lib/sugestoes";
import { createClient } from "@/lib/supabase/client";

const LIMITE_TEXTO = 1000;

export function SugestaoForm() {
  const [tipo, setTipo] = useState<TipoSugestao>("sugestao");
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [confirmacao, setConfirmacao] = useState("");

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setErro("");
    setConfirmacao("");

    const conteudo = texto.trim();
    if (!conteudo) {
      setErro("Escreva sua sugestão antes de enviar.");
      return;
    }
    if (conteudo.length > LIMITE_TEXTO) {
      setErro("O texto deve ter no máximo 1000 caracteres.");
      return;
    }

    setEnviando(true);
    const supabase = createClient();
    const { error } = await supabase.rpc("enviar_sugestao", {
      p_tipo: tipo,
      p_texto: conteudo,
    });
    setEnviando(false);

    if (error) {
      setErro(mensagemDeErro(error, "Não foi possível enviar sua sugestão."));
      return;
    }

    setTexto("");
    setConfirmacao("Recebemos seu envio. Obrigado por ajudar a melhorar o Estuda.");
  }

  return (
    <form
      onSubmit={(e) => void enviar(e)}
      className="rounded-[28px] bg-[#fffdf8] p-5 shadow-sm shadow-slate-200/60"
    >
      <div>
        <label htmlFor="sugestao-tipo" className="block text-sm font-bold text-[#0b1220]">
          Tipo
        </label>
        <select
          id="sugestao-tipo"
          value={tipo}
          onChange={(e) => setTipo(e.target.value as TipoSugestao)}
          disabled={enviando}
          className="mt-2 h-12 w-full rounded-2xl border border-[#e6ddcb] bg-[#f7f2e8] px-3 text-sm font-semibold text-[#0b1220] outline-none focus:border-[#a77b18] focus:ring-2 focus:ring-[#e4b94f]/25"
        >
          {TIPOS_SUGESTAO.map((t) => (
            <option key={t.valor} value={t.valor}>
              {t.rotulo}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-4">
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor="sugestao-texto" className="block text-sm font-bold text-[#0b1220]">
            Sua mensagem
          </label>
          <span className="text-sm tabular-nums text-[#667085]">
            {texto.length}/{LIMITE_TEXTO}
          </span>
        </div>
        <textarea
          id="sugestao-texto"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          maxLength={LIMITE_TEXTO}
          rows={7}
          disabled={enviando}
          placeholder="Descreva com detalhes o que podemos melhorar..."
          className="mt-2 w-full resize-y rounded-2xl border border-[#e6ddcb] bg-[#f7f2e8] p-4 text-base leading-relaxed text-[#0b1220] placeholder:text-[#7e8798] outline-none focus:border-[#a77b18] focus:ring-2 focus:ring-[#e4b94f]/25 disabled:opacity-60"
        />
      </div>

      {erro && (
        <p
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <IconeX className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{erro}</span>
        </p>
      )}

      {confirmacao && (
        <p
          role="status"
          className="mt-3 flex items-start gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"
        >
          <IconeCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{confirmacao}</span>
        </p>
      )}

      <button type="submit" disabled={enviando} className={`mt-5 ${BOTAO_PRIMARIO}`}>
        {enviando ? (
          <>
            <IconeSpinner className="h-5 w-5" />
            Enviando...
          </>
        ) : (
          "Enviar mensagem"
        )}
      </button>
    </form>
  );
}

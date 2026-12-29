"use client";

import { useActionState } from "react";
import { atualizarNome } from "@/app/actions/perfil";
import { IconeSpinner } from "./icons";

/** Formulário simples para alterar o nome de exibição (única coluna editável do perfil). */
export function EditarNome({ nomeAtual }: { nomeAtual: string }) {
  const [estado, formAction, pendente] = useActionState(atualizarNome, null);

  return (
    <form action={formAction} className="rounded-2xl border border-slate-200 bg-white p-4">
      <label htmlFor="nome" className="block text-sm font-semibold text-slate-900">
        Nome de exibição
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id="nome"
          name="nome"
          type="text"
          defaultValue={nomeAtual}
          required
          minLength={2}
          maxLength={80}
          autoComplete="name"
          disabled={pendente}
          className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 disabled:bg-slate-50"
        />
        <button
          type="submit"
          disabled={pendente}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-70"
        >
          {pendente ? <IconeSpinner className="h-4 w-4" /> : "Salvar"}
        </button>
      </div>
      {estado?.error && (
        <p role="alert" className="mt-2 text-sm text-rose-700">
          {estado.error}
        </p>
      )}
      {estado?.message && (
        <p role="status" className="mt-2 text-sm text-emerald-700">
          {estado.message}
        </p>
      )}
    </form>
  );
}

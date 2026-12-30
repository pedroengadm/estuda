"use client";

import { useActionState } from "react";
import { atualizarNome } from "@/app/actions/perfil";
import { IconeSpinner } from "./icons";

/** Formulário simples para alterar o nome de exibição (única coluna editável do perfil). */
export function EditarNome({ nomeAtual }: { nomeAtual: string }) {
  const [estado, formAction, pendente] = useActionState(atualizarNome, null);

  return (
    <form action={formAction} className="rounded-3xl bg-white p-5 shadow-sm shadow-slate-200/70">
      <label htmlFor="nome" className="block text-sm font-semibold text-slate-900">
        Nome de exibição
      </label>
      <div className="mt-3 flex gap-2">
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
          className="min-w-0 flex-1 rounded-xl border border-transparent bg-slate-50 px-3.5 py-3 text-base text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 disabled:opacity-70"
        />
        <button
          type="submit"
          disabled={pendente}
          className="inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-4 text-sm font-bold text-white transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-70"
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

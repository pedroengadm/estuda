"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="rounded-3xl border border-rose-200 bg-white p-5 text-center shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wider text-rose-600">Ops</p>
      <h1 className="mt-1 text-lg font-bold text-slate-900">Não foi possível carregar esta tela</h1>
      <p className="mt-2 text-sm text-slate-600">{error.message || "Algo deu errado. Tente novamente."}</p>
      <div className="mt-4 grid gap-2">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-11 items-center justify-center rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800"
        >
          Tentar novamente
        </button>
        <Link
          href="/hoje"
          className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Voltar para Hoje
        </Link>
      </div>
    </div>
  );
}

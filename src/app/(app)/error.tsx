"use client";

import Link from "next/link";
import { useEffect } from "react";
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from "@/components/ui";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="animate-fade-up rounded-3xl bg-white p-6 text-center shadow-sm shadow-slate-200/70">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-rose-700">Ops</p>
      <h1 className="mt-1 text-lg font-bold text-slate-900">Não foi possível carregar esta tela</h1>
      <p className="mt-2 text-sm text-slate-600">{error.message || "Algo deu errado. Tente novamente."}</p>
      <div className="mt-5 grid gap-2.5">
        <button type="button" onClick={reset} className={BOTAO_PRIMARIO}>
          Tentar novamente
        </button>
        <Link href="/hoje" className={BOTAO_SECUNDARIO}>
          Voltar para Hoje
        </Link>
      </div>
    </div>
  );
}

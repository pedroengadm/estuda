"use client";

import { useEffect } from "react";

export default function RootError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col items-center justify-center px-6 text-center">
      <h1 className="text-xl font-bold text-slate-900">Algo deu errado</h1>
      <p className="mt-2 text-sm text-slate-600">
        {error.message || "Não foi possível carregar a página. Tente novamente."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex h-12 items-center justify-center rounded-xl bg-blue-700 px-6 text-base font-semibold text-white hover:bg-blue-800"
      >
        Tentar novamente
      </button>
    </div>
  );
}

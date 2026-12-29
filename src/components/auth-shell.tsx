import type { ReactNode } from "react";

/** Moldura das telas de login e cadastro: coluna única, centralizada, com fundo suave. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center overflow-hidden px-5 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-blue-200/50 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-sky-100/70 blur-3xl"
      />
      <div className="relative">{children}</div>
    </div>
  );
}

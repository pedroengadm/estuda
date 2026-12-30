import type { ReactNode } from "react";

/** Moldura das telas de login e cadastro: azul-marinho profundo, coluna única. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative mx-auto flex min-h-dvh w-full max-w-[480px] flex-col overflow-hidden bg-[#08101f] px-5 pb-8 pt-7 text-[#f8f4ec]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-20 h-72 w-72 rounded-full bg-[#e4b94f]/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-24 h-72 w-72 rounded-full bg-[#162744]/70 blur-3xl"
      />
      <div className="relative flex flex-1 flex-col">{children}</div>
    </div>
  );
}

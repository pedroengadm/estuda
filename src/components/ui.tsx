// Classes visuais compartilhadas pelas telas do app: uma ação principal por tela,
// cartões sem borda e foco visível para navegação por teclado.

export const CARTAO = "rounded-3xl bg-white p-5 shadow-sm shadow-slate-200/70";

export const BOTAO_PRIMARIO =
  "flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-blue-700 px-5 text-base font-bold text-white shadow-sm shadow-blue-700/20 transition hover:bg-blue-800 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-70";

export const BOTAO_CONCLUIR =
  "flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-5 text-base font-bold text-white shadow-sm shadow-emerald-700/20 transition hover:bg-emerald-800 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:opacity-70";

export const BOTAO_SECUNDARIO =
  "flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 text-base font-semibold text-slate-700 shadow-sm shadow-slate-200/70 transition hover:bg-blue-50 hover:text-blue-700 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-70";

export const BOTAO_SUAVE =
  "inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-blue-50 px-4 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-70";

export const BOTAO_PERIGO_SUAVE =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 text-base font-semibold text-rose-700 shadow-sm shadow-slate-200/70 transition hover:bg-rose-50 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:cursor-not-allowed disabled:opacity-70";

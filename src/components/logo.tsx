import { IconeLivro } from "./icons";

const TAMANHOS = {
  sm: { caixa: "h-8 w-8 rounded-xl", icone: "h-4 w-4", texto: "text-lg" },
  md: { caixa: "h-10 w-10 rounded-2xl", icone: "h-5 w-5", texto: "text-xl" },
  lg: { caixa: "h-12 w-12 rounded-2xl", icone: "h-6 w-6", texto: "text-2xl" },
} as const;

export function Logo({ tamanho = "md" }: { tamanho?: keyof typeof TAMANHOS }) {
  const t = TAMANHOS[tamanho];
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`grid shrink-0 place-items-center bg-blue-700 text-white shadow-sm shadow-blue-700/30 ${t.caixa}`}
      >
        <IconeLivro className={t.icone} />
      </span>
      <span className={`font-extrabold tracking-tight text-slate-900 ${t.texto}`}>Estuda</span>
    </span>
  );
}

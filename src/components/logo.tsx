import { IconeLivro } from "./icons";

const TAMANHOS = {
  sm: { caixa: "h-8 w-8 rounded-xl", icone: "h-4 w-4", texto: "text-lg" },
  md: { caixa: "h-10 w-10 rounded-2xl", icone: "h-5 w-5", texto: "text-xl" },
  lg: { caixa: "h-12 w-12 rounded-2xl", icone: "h-6 w-6", texto: "text-2xl" },
} as const;

export function Logo({
  tamanho = "md",
  tom = "claro",
}: {
  tamanho?: keyof typeof TAMANHOS;
  /** "escuro" é para a barra superior azul: ícone e texto brancos. */
  tom?: "claro" | "escuro";
}) {
  const t = TAMANHOS[tamanho];
  const escuro = tom === "escuro";
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`grid shrink-0 place-items-center ${
          escuro ? "bg-white/15 text-white" : "bg-blue-700 text-white shadow-sm shadow-blue-700/30"
        } ${t.caixa}`}
      >
        <IconeLivro className={t.icone} />
      </span>
      <span
        className={`font-extrabold tracking-tight ${escuro ? "text-white" : "text-slate-900"} ${t.texto}`}
      >
        Estuda
      </span>
    </span>
  );
}

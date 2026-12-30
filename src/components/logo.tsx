const TAMANHOS = {
  sm: "text-[13px] tracking-[0.32em]",
  md: "text-sm tracking-[0.34em]",
  lg: "text-[17px] tracking-[0.36em]",
} as const;

export function Logo({
  tamanho = "md",
  tom = "claro",
}: {
  tamanho?: keyof typeof TAMANHOS;
  /** "escuro" é para fundos azul-marinho: texto marfim. */
  tom?: "claro" | "escuro";
}) {
  return (
    <span
      className={`inline-flex items-center font-extrabold uppercase leading-none ${
        tom === "escuro" ? "text-[#f8f4ec]" : "text-[#0b1220]"
      } ${TAMANHOS[tamanho]}`}
    >
      Estuda
    </span>
  );
}

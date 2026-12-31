import Link from "next/link";
import { IconeSetaEsquerda } from "@/components/icons";

/** Seta de voltar padrão das telas internas. */
export function LinkVoltar({
  href,
  rotulo = "Mais",
}: {
  href: string;
  rotulo?: string;
}) {
  return (
    <Link
      href={href}
      className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-[#ffd21f] transition hover:text-[#ffe062] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f]"
    >
      <IconeSetaEsquerda aria-hidden="true" className="h-4 w-4" />
      {rotulo}
    </Link>
  );
}

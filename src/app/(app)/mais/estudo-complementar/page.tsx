import type { Metadata } from "next";
import Link from "next/link";
import { IconeSetaEsquerda } from "@/components/icons";
import { PlaylistsRecomendadas } from "@/components/playlists-recomendadas";
import { BOTAO_SECUNDARIO } from "@/components/ui";

export const metadata: Metadata = { title: "Estudo complementar" };

export default function EstudoComplementarPage() {
  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/mais"
          className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-[#7d5c12] transition hover:text-[#a77b18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a77b18]"
        >
          <IconeSetaEsquerda className="h-4 w-4" />
          Mais
        </Link>
      </div>

      <header>
        <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#a77b18]">
          Além das questões
        </p>
        <h1 className="mt-2 text-[30px] font-extrabold leading-tight tracking-[-0.04em] text-[#0b1220]">
          Estudo complementar
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#4f5b6e]">
          Playlists públicas do YouTube organizadas pelas áreas do edital para complementar seus
          estudos.
        </p>
        <p className="mt-2 text-xs leading-relaxed text-[#667085]">
          Os links abrem o YouTube em uma nova aba e o conteúdo pertence aos respectivos criadores.
        </p>
      </header>

      <PlaylistsRecomendadas />

      <Link href="/mais" className={BOTAO_SECUNDARIO}>
        Voltar para Mais
      </Link>
    </div>
  );
}

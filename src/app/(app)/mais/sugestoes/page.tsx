import type { Metadata } from "next";
import Link from "next/link";
import { IconeSetaEsquerda } from "@/components/icons";
import { SugestaoForm } from "./sugestao-form";

export const metadata: Metadata = { title: "Como podemos melhorar?" };

export default function SugestoesPage() {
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
          Sua opinião
        </p>
        <h1 className="mt-2 text-[30px] font-extrabold leading-tight tracking-[-0.04em] text-[#0b1220]">
          Como podemos melhorar?
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#4f5b6e]">
          Conte uma sugestão, um erro em questão ou um problema no app. Você pode enviar até 5
          mensagens por dia.
        </p>
      </header>

      <SugestaoForm />
    </div>
  );
}

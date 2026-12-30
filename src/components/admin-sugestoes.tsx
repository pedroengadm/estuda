"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconeSetaEsquerda, IconeSpinner } from "@/components/icons";
import { mensagemDeErro } from "@/lib/errors";
import {
  rotuloStatusSugestao,
  rotuloTipoSugestao,
  STATUS_SUGESTAO,
} from "@/lib/sugestoes";
import { createClient } from "@/lib/supabase/client";
import type { SugestaoAdmin } from "@/lib/types";

function formatarDataHora(iso: string): string {
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Bahia",
  }).format(data);
}

function SugestaoCard({ sugestao }: { sugestao: SugestaoAdmin }) {
  const router = useRouter();
  const [status, setStatus] = useState(sugestao.status);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  async function mudarStatus(novoStatus: string) {
    const anterior = status;
    setStatus(novoStatus);
    setErro("");
    setSalvando(true);

    const supabase = createClient();
    const { error } = await supabase.rpc("admin_definir_status_sugestao", {
      p_sugestao_id: sugestao.id,
      p_status: novoStatus,
    });

    setSalvando(false);
    if (error) {
      setStatus(anterior);
      setErro(mensagemDeErro(error, "Não foi possível atualizar o status."));
      return;
    }
    router.refresh();
  }

  const corStatus =
    status === "feita"
      ? "bg-emerald-50 text-emerald-800"
      : status === "planejada"
        ? "bg-[#f3ead6] text-[#7d5c12]"
        : "bg-[#e8edf5] text-[#0b1f3a]";

  return (
    <li className="rounded-[24px] bg-[#fffdf8] p-4 shadow-sm shadow-slate-200/60">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-extrabold text-[#0b1220]">{sugestao.nome || "Sem nome"}</p>
          <p className="mt-0.5 text-sm text-[#4f5b6e]">
            {formatarDataHora(sugestao.criado_em)}
          </p>
        </div>
        <span className="rounded-full bg-[#08101f] px-2.5 py-1 text-xs font-bold text-[#e4b94f]">
          {rotuloTipoSugestao(sugestao.tipo)}
        </span>
      </div>

      <p className="mt-3 whitespace-pre-wrap break-words rounded-2xl bg-[#f7f2e8] p-3.5 text-sm leading-relaxed text-[#0b1220]">
        {sugestao.texto}
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${corStatus}`}>
          {rotuloStatusSugestao(status)}
        </span>
        <label className="flex items-center gap-2 text-sm font-semibold text-[#4f5b6e]">
          Status
          <select
            value={status}
            disabled={salvando}
            onChange={(e) => void mudarStatus(e.target.value)}
            className="h-10 rounded-xl border border-[#e6ddcb] bg-white px-3 text-sm font-semibold text-[#0b1220] outline-none focus:border-[#a77b18]"
          >
            {STATUS_SUGESTAO.map((s) => (
              <option key={s.valor} value={s.valor}>
                {s.rotulo}
              </option>
            ))}
          </select>
          {salvando && <IconeSpinner className="h-4 w-4 text-[#a77b18]" />}
        </label>
      </div>

      {erro && (
        <p role="alert" className="mt-2 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {erro}
        </p>
      )}
    </li>
  );
}

export function AdminSugestoes({ sugestoes }: { sugestoes: SugestaoAdmin[] }) {
  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/admin"
          className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-[#7d5c12] transition hover:text-[#a77b18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a77b18]"
        >
          <IconeSetaEsquerda className="h-4 w-4" />
          Admin
        </Link>
      </div>

      <section>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#0b1220]">Sugestões</h1>
        <p className="mt-1 text-sm text-[#4f5b6e]">
          Mensagens enviadas pelos alunos em “Como podemos melhorar?”.
        </p>
      </section>

      {sugestoes.length === 0 ? (
        <p className="rounded-[24px] bg-[#fffdf8] p-5 text-center text-sm text-[#4f5b6e] shadow-sm shadow-slate-200/60">
          Nenhuma sugestão recebida ainda.
        </p>
      ) : (
        <ul className="space-y-3">
          {sugestoes.map((sugestao) => (
            <SugestaoCard key={sugestao.id} sugestao={sugestao} />
          ))}
        </ul>
      )}
    </div>
  );
}

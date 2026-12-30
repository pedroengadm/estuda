"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { IconeSetaEsquerda, IconeSpinner } from "@/components/icons";
import { BOTAO_PRIMARIO, BOTAO_SUAVE } from "@/components/ui";
import { definirPlanoAluno } from "@/app/actions/materiais-admin";
import { formatarDia } from "@/lib/format";
import type { AlunoAdmin, Plano } from "@/lib/types";

function AlunoCard({ aluno, planos }: { aluno: AlunoAdmin; planos: Plano[] }) {
  const router = useRouter();
  const [planoId, setPlanoId] = useState(aluno.plano_id);
  const [validoAte, setValidoAte] = useState(aluno.valido_ate ?? "");
  const [salvando, setSalvando] = useState(false);
  const [feedback, setFeedback] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const planoSelecionado = planos.find((p) => p.id === planoId);

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setFeedback(null);
    const r = await definirPlanoAluno({
      user_id: aluno.id,
      plano_id: planoId,
      valido_ate: planoSelecionado?.codigo === "recruta" ? null : validoAte || null,
    });
    setSalvando(false);
    setFeedback(r.ok ? { tipo: "ok", texto: r.message } : { tipo: "erro", texto: r.error });
    if (r.ok) router.refresh();
  }

  const corSituacao =
    aluno.situacao === "vencido"
      ? "bg-rose-50 text-rose-700"
      : aluno.situacao === "gratuito"
        ? "bg-slate-100 text-slate-700"
        : "bg-emerald-50 text-emerald-700";

  return (
    <li className="rounded-3xl bg-white p-4 shadow-sm shadow-slate-200/70">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-900">{aluno.nome}</p>
          <p className="mt-0.5 break-all text-xs text-slate-600">{aluno.email ?? "sem e-mail"}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">{aluno.concurso_nome}</p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${corSituacao}`}>
          {aluno.situacao === "gratuito"
            ? "Gratuito"
            : aluno.situacao === "vencido"
              ? "Vencido"
              : "Ativo"}
        </span>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_160px_auto] sm:items-end">
        <label className="text-xs font-semibold text-slate-700">
          Plano
          <select
            value={planoId}
            onChange={(e) => {
              const id = e.target.value;
              setPlanoId(id);
              const p = planos.find((x) => x.id === id);
              if (p?.codigo === "recruta") setValidoAte("");
            }}
            className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900"
          >
            {planos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome} ({p.codigo}){!p.ativo ? " — inativo" : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-700">
          Válido até
          <input
            type="date"
            value={planoSelecionado?.codigo === "recruta" ? "" : validoAte}
            disabled={planoSelecionado?.codigo === "recruta"}
            onChange={(e) => setValidoAte(e.target.value)}
            className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-400"
          />
        </label>
        <button
          type="button"
          onClick={(e) => void salvar(e)}
          disabled={salvando}
          className={BOTAO_SUAVE}
        >
          {salvando ? <IconeSpinner className="h-4 w-4" /> : "Salvar"}
        </button>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
        Plano efetivo hoje: <strong>{aluno.plano_efetivo_nome}</strong>
        {planoSelecionado?.codigo === "recruta"
          ? " · Recruta não tem validade."
          : validoAte
            ? ` · vale até o fim do dia ${formatarDia(validoAte)} (America/Bahia).`
            : " · informe uma data de validade para plano pago."}
      </p>
      {feedback && (
        <p
          role={feedback.tipo === "erro" ? "alert" : "status"}
          className={`mt-2 rounded-2xl px-3.5 py-2.5 text-xs ${
            feedback.tipo === "ok"
              ? "bg-emerald-50 text-emerald-800"
              : "bg-rose-50 text-rose-800"
          }`}
        >
          {feedback.texto}
        </p>
      )}
    </li>
  );
}

export function AdminAlunos({
  alunos,
  planos,
  buscaInicial,
}: {
  alunos: AlunoAdmin[];
  planos: Plano[];
  buscaInicial: string;
}) {
  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/admin"
          className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-blue-700 transition hover:text-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <IconeSetaEsquerda className="h-4 w-4" />
          Admin
        </Link>
      </div>

      <section>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Alunos</h1>
        <p className="mt-1 text-sm text-slate-600">
          Defina o plano e a validade de cada aluno. O plano vence no fim do dia da data escolhida
          no fuso America/Bahia.
        </p>
      </section>

      <form method="get" className="flex gap-2">
        <input
          type="search"
          name="q"
          defaultValue={buscaInicial}
          placeholder="Buscar por nome ou e-mail"
          className="h-11 min-w-0 flex-1 rounded-2xl border border-transparent bg-white px-4 text-sm text-slate-900 shadow-sm shadow-slate-200/70 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
        />
        <button type="submit" className="inline-flex h-11 shrink-0 items-center justify-center rounded-2xl bg-blue-700 px-4 text-sm font-bold text-white">
          Buscar
        </button>
      </form>

      {alunos.length === 0 ? (
        <p className="rounded-2xl bg-white p-5 text-center text-sm text-slate-600 shadow-sm shadow-slate-200/70">
          Nenhum aluno encontrado.
        </p>
      ) : (
        <ul className="space-y-3">
          {alunos.map((aluno) => (
            <AlunoCard key={aluno.id} aluno={aluno} planos={planos} />
          ))}
        </ul>
      )}

      <Link href="/admin" className={BOTAO_PRIMARIO}>
        Voltar ao Admin
      </Link>
    </div>
  );
}

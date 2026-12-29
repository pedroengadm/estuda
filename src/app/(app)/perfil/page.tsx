import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { sair } from "@/app/actions/auth";
import { BotaoPendente } from "@/components/botao-pendente";
import { EditarNome } from "@/components/editar-nome";
import { IconeSair } from "@/components/icons";
import { iniciais } from "@/lib/format";
import { getResumo, getUsuario } from "@/lib/queries";

export const metadata: Metadata = { title: "Perfil" };

function desdeQuando(iso: string | undefined): string {
  if (!iso) return "—";
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "America/Bahia" }).format(
    data,
  );
}

export default async function PerfilPage() {
  const [user, resumo] = await Promise.all([getUsuario(), getResumo()]);
  if (!user) redirect("/login");

  const linhas = [
    { rotulo: "Concurso", valor: resumo.concurso.nome },
    { rotulo: "Cargo", valor: resumo.cargo.nome },
    { rotulo: "E-mail", valor: user.email ?? "—" },
    { rotulo: "No Estuda desde", valor: desdeQuando(user.created_at) },
  ];

  return (
    <div className="animate-fade-up space-y-4">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Perfil</h1>

      <section className="flex items-center gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <span
          aria-hidden="true"
          className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-blue-100 text-lg font-bold text-blue-700"
        >
          {iniciais(resumo.nome)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-lg font-bold text-slate-900">{resumo.nome}</p>
          <p className="truncate text-sm text-slate-500">{user.email}</p>
        </div>
      </section>

      <section aria-label="Dados da conta" className="rounded-2xl border border-slate-200 bg-white px-4">
        <dl className="divide-y divide-slate-100">
          {linhas.map((linha) => (
            <div key={linha.rotulo} className="flex items-start justify-between gap-4 py-3">
              <dt className="shrink-0 text-sm text-slate-500">{linha.rotulo}</dt>
              <dd className="text-right text-sm font-medium text-slate-900">{linha.valor}</dd>
            </div>
          ))}
        </dl>
      </section>

      <EditarNome nomeAtual={resumo.nome} />

      <form action={sair}>
        <BotaoPendente
          pendente="Saindo..."
          className="h-12 w-full rounded-xl border border-rose-200 bg-white px-5 text-base font-semibold text-rose-700 transition hover:bg-rose-50 active:scale-[0.99]"
        >
          <IconeSair className="h-5 w-5" />
          Sair da conta
        </BotaoPendente>
      </form>

      <p className="pt-1 text-center text-[11px] leading-relaxed text-slate-400">
        Estuda · versão 1.0
        <br />
        Questões de demonstração (banca Teste). Em breve, provas reais.
      </p>
    </div>
  );
}

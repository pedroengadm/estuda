import { sair } from "@/app/actions/auth";
import { BotaoPendente } from "@/components/botao-pendente";
import { EditarNome } from "@/components/editar-nome";
import { IconeSair } from "@/components/icons";
import { LinkVoltar } from "@/components/link-voltar";
import { BOTAO_PERIGO_SUAVE } from "@/components/ui";
import { iniciais } from "@/lib/format";
import type { ResumoUsuario } from "@/lib/types";

function desdeQuando(iso: string | undefined): string {
  if (!iso) return "—";
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return "—";
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "America/Bahia" }).format(
    data,
  );
}

export function PerfilConteudo({
  resumo,
  email,
  criadoEm,
  voltarPara = "/mais",
}: {
  resumo: ResumoUsuario;
  email: string | null;
  criadoEm: string | undefined;
  voltarPara?: "/hoje" | "/mais";
}) {
  const linhas = [
    { rotulo: "Concurso", valor: resumo.concurso.nome },
    { rotulo: "Cargo", valor: resumo.cargo.nome },
    { rotulo: "E-mail", valor: email ?? "—" },
    { rotulo: "No Estuda desde", valor: desdeQuando(criadoEm) },
  ];

  return (
    <div className="animate-fade-up space-y-6">
      <div>
        <LinkVoltar href={voltarPara} rotulo={voltarPara === "/hoje" ? "Hoje" : "Mais"} />
      </div>

      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Perfil</h1>

      <section className="flex items-center gap-4 rounded-3xl bg-white p-5 shadow-sm shadow-slate-200/70">
        <span
          aria-hidden="true"
          className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-blue-50 text-lg font-bold text-blue-700"
        >
          {iniciais(resumo.nome)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-lg font-bold text-slate-900">{resumo.nome}</p>
          <p className="truncate text-sm text-slate-600">{email ?? "—"}</p>
        </div>
      </section>

      <section
        aria-label="Dados da conta"
        className="rounded-3xl bg-white px-5 py-1 shadow-sm shadow-slate-200/70"
      >
        <dl className="divide-y divide-slate-100">
          {linhas.map((linha) => (
            <div key={linha.rotulo} className="flex items-start justify-between gap-4 py-3.5">
              <dt className="shrink-0 text-sm text-slate-600">{linha.rotulo}</dt>
              <dd className="min-w-0 break-words text-right text-sm font-semibold text-slate-900">
                {linha.valor}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <EditarNome nomeAtual={resumo.nome} />

      <form action={sair}>
        <BotaoPendente pendente="Saindo..." className={BOTAO_PERIGO_SUAVE}>
          <IconeSair className="h-5 w-5" />
          Sair da conta
        </BotaoPendente>
      </form>

      <p className="text-center text-xs leading-relaxed text-slate-600">
        Estuda · versão 1.0
        <br />
        Questões de demonstração (banca Teste).
      </p>
    </div>
  );
}

import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { Logo } from "@/components/logo";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Criar conta" };

const CONCURSO_PADRAO = "Polícia Militar da Bahia (PM-BA)";
const CARGO_PADRAO = "Soldado";

type ConcursoInfo = {
  concursoId?: string;
  cargoId?: string;
  concursoNome: string;
  cargoNome: string;
};

/**
 * Busca o concurso/cargo ativos no catálogo (leitura pública) para mostrar na
 * tela e enviar os IDs nos metadados do cadastro. Se o banco ainda não estiver
 * configurado, usa os nomes padrão e deixa o trigger do banco aplicar o padrão.
 */
async function carregarConcurso(): Promise<ConcursoInfo> {
  try {
    const supabase = await createClient();
    // Limite de tempo para a tela de cadastro nunca ficar presa se o Supabase estiver fora do ar.
    const limite = () => AbortSignal.timeout(3000);

    const { data: concurso, error: erroConcurso } = await supabase
      .from("concursos")
      .select("id, nome")
      .eq("slug", "pm-ba")
      .eq("ativo", true)
      .abortSignal(limite())
      .maybeSingle();

    if (erroConcurso || !concurso) {
      return { concursoNome: CONCURSO_PADRAO, cargoNome: CARGO_PADRAO };
    }

    const { data: cargo, error: erroCargo } = await supabase
      .from("cargos")
      .select("id, nome")
      .eq("concurso_id", concurso.id)
      .eq("slug", "soldado")
      .eq("ativo", true)
      .abortSignal(limite())
      .maybeSingle();

    if (erroCargo) {
      return { concursoId: concurso.id, concursoNome: concurso.nome, cargoNome: CARGO_PADRAO };
    }

    return {
      concursoId: concurso.id,
      cargoId: cargo?.id,
      concursoNome: concurso.nome,
      cargoNome: cargo?.nome ?? CARGO_PADRAO,
    };
  } catch {
    return { concursoNome: CONCURSO_PADRAO, cargoNome: CARGO_PADRAO };
  }
}

export default async function CadastroPage() {
  const concurso = await carregarConcurso();

  return (
    <AuthShell>
      <div className="mb-6 flex flex-col items-start gap-4">
        <Logo tamanho="lg" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Crie sua conta</h1>
          <p className="mt-1 text-sm text-slate-600">
            Um simulado por dia, com correção na hora e acompanhamento do seu progresso.
          </p>
        </div>
      </div>
      <AuthForm modo="cadastro" concurso={concurso} />
      <p className="mt-4 text-center text-xs leading-relaxed text-slate-500">
        Versão de demonstração: as questões são fictícias e servem para testar o app.
      </p>
    </AuthShell>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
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

async function carregarConcurso(): Promise<ConcursoInfo> {
  try {
    const supabase = await createClient();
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
      <div className="mb-3 flex items-center justify-between gap-3">
        <Logo tamanho="sm" tom="escuro" />
        <Link
          href="/login"
          className="text-xs font-bold text-[#e4b94f] transition hover:text-[#f0cf7a]"
        >
          Entrar
        </Link>
      </div>

      <div className="-mx-3 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element -- ilustração fixa da marca */}
        <img
          src="/militar-continencia.png"
          alt="Policial militar prestando continência"
          className="mx-auto block w-[92%] max-w-none mix-blend-screen brightness-[1.3] contrast-[1.08] [mask-image:linear-gradient(to_bottom,#000_78%,transparent_100%)]"
        />
      </div>

      <div>
        <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#e4b94f]">
          PM Bahia · Soldado
        </p>
        <h1 className="mt-2 text-[32px] font-extrabold leading-none tracking-[-0.04em] text-[#fbf8f2]">
          Crie sua conta
        </h1>
        <p className="mt-3 text-[13px] leading-relaxed text-[#9ea7b8]">
          Um simulado por dia, com correção na hora e acompanhamento do seu progresso.
        </p>
      </div>

      <div className="mt-5">
        <AuthForm modo="cadastro" concurso={concurso} />
      </div>
      <p className="mt-4 text-center text-[11px] leading-relaxed text-[#7e8aa0]">
        Versão de demonstração: as questões são fictícias e servem para testar o app.
      </p>

      <p className="mt-auto pt-6 text-center text-[10.5px] leading-relaxed text-[#8f99ac]">
        Plataforma independente, sem vínculo com a Polícia Militar da Bahia.
      </p>
    </AuthShell>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { Logo } from "@/components/logo";

export const metadata: Metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <AuthShell>
      <div className="mb-2 flex items-center justify-between gap-3">
        <Logo tamanho="sm" tom="escuro" />
        <Link
          href="/cadastro"
          className="text-xs font-bold text-[#e4b94f] transition hover:text-[#f0cf7a]"
        >
          Criar conta
        </Link>
      </div>

      <div className="-mx-3 mt-1 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element -- ilustração fixa da marca */}
        <img
          src="/militar-continencia.png"
          alt="Policial militar prestando continência"
          className="mx-auto block w-[112%] max-w-none -translate-x-[6%] mix-blend-screen brightness-[1.3] contrast-[1.08] [mask-image:linear-gradient(to_bottom,#000_84%,transparent_100%)]"
        />
      </div>

      <div className="mt-2">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#e4b94f]">
          PM Bahia · Soldado
        </p>
        <h1 className="mt-2 max-w-[330px] text-[34px] font-extrabold leading-[0.98] tracking-[-0.045em] text-[#fbf8f2]">
          A farda começa no treino de hoje.
        </h1>
        <p className="mt-4 max-w-[310px] text-[13px] leading-relaxed text-[#9ea7b8]">
          Questões de provas anteriores, simulado diário e um caderno que mostra onde você ainda
          erra.
        </p>
      </div>

      <div className="mt-6">
        <AuthForm modo="login" />
      </div>

      <p className="mt-auto pt-6 text-center text-[10.5px] leading-relaxed text-[#8f99ac]">
        Plataforma independente, sem vínculo com a Polícia Militar da Bahia.
      </p>
    </AuthShell>
  );
}

import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { Logo } from "@/components/logo";

export const metadata: Metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <AuthShell>
      <div className="mb-6 flex flex-col items-start gap-4">
        <Logo tamanho="lg" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Bem-vindo de volta</h1>
          <p className="mt-1 text-sm text-slate-600">Entre para fazer o simulado de hoje.</p>
        </div>
      </div>
      <AuthForm modo="login" />
    </AuthShell>
  );
}

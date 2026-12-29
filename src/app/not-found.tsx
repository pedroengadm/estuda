import Link from "next/link";
import { Logo } from "@/components/logo";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col items-center justify-center px-6 text-center">
      <Logo tamanho="lg" />
      <p className="mt-8 text-5xl font-extrabold tracking-tight text-slate-900">404</p>
      <h1 className="mt-2 text-lg font-bold text-slate-900">Página não encontrada</h1>
      <p className="mt-1 text-sm text-slate-600">O endereço que você abriu não existe ou foi movido.</p>
      <Link
        href="/"
        className="mt-6 inline-flex h-12 items-center justify-center rounded-xl bg-blue-700 px-6 text-base font-semibold text-white hover:bg-blue-800"
      >
        Ir para o início
      </Link>
    </div>
  );
}

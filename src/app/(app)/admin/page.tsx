import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { IconeAjuda, IconeArquivo, IconeLivro, IconeSetaDireita, IconeUsuario } from "@/components/icons";
import { AdminQuestoes } from "@/components/admin-questoes";
import { LinkVoltar } from "@/components/link-voltar";
import { mensagemDeErro } from "@/lib/errors";
import { formatarBytes } from "@/lib/materiais";
import { obterUsoStorage } from "@/lib/materiais-server";
import { getAdminConfigExplicacoes, getPapel } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import type { QuestaoAdmin } from "@/lib/types";

export const metadata: Metadata = { title: "Administração" };

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ editar?: string | string[] }>;
}) {
  const papel = await getPapel();
  if (!papel) redirect("/login");
  if (papel !== "admin") redirect("/hoje");

  const params = await searchParams;
  const editarParam = Array.isArray(params.editar) ? params.editar[0] : params.editar;
  const editarInicial = typeof editarParam === "string" ? editarParam.trim() || null : null;

  const supabase = await createClient();
  const [questoesResp, usoStorage, liberarExplicacoesTodos] = await Promise.all([
    supabase.rpc("admin_listar_questoes", { p_status: null }),
    obterUsoStorage(),
    getAdminConfigExplicacoes(),
  ]);
  const questoes = (questoesResp.data ?? []) as QuestaoAdmin[];
  const erro = questoesResp.error ? mensagemDeErro(questoesResp.error) : null;

  return (
    <div className="animate-fade-up space-y-4">
      <div>
        <LinkVoltar href="/mais" />
      </div>

      <section>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Administração</h1>
        <p className="mt-1 text-sm text-slate-600">
          Revise questões, gerencie planos, materiais e alunos.
        </p>
      </section>

      <section
        aria-label="Uso do Storage"
        className="rounded-3xl bg-white p-4 shadow-sm shadow-slate-200/70"
      >
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-600">
          Storage de materiais
        </p>
        {usoStorage.ok ? (
          <>
            <p className="mt-1 text-lg font-extrabold tabular-nums text-slate-900">
              {formatarBytes(usoStorage.bytes)}{" "}
              <span className="text-sm font-semibold text-slate-600">
                usados de {formatarBytes(usoStorage.limiteBytes)} do limite do Storage
              </span>
            </p>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-600"
                style={{
                  width: `${Math.min(100, (usoStorage.bytes / usoStorage.limiteBytes) * 100)}%`,
                }}
              />
            </div>
            <p className="mt-1.5 text-xs text-slate-600">
              {usoStorage.arquivos} {usoStorage.arquivos === 1 ? "arquivo no bucket" : "arquivos no bucket"} privado
              {" "}materiais.
            </p>
          </>
        ) : (
          <p className="mt-1 text-sm text-amber-800">{usoStorage.erro}</p>
        )}
      </section>

      <Link
        href="/admin/explicacoes"
        className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#ffd21f] px-5 text-base font-extrabold text-[#08101f] shadow-sm shadow-amber-900/10 transition hover:bg-[#ffe062] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f] sm:w-auto"
      >
        <IconeLivro className="h-5 w-5" aria-hidden="true" />
        Revisar explicações
      </Link>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <Link
          href="/admin/materiais"
          className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm shadow-slate-200/70 transition hover:bg-blue-50/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-700">
            <IconeArquivo className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-slate-900">Materiais e planos</span>
            <span className="block text-xs text-slate-600">PDFs, módulos, nomes dos planos</span>
          </span>
          <IconeSetaDireita className="h-4 w-4 shrink-0 text-slate-500" />
        </Link>
        <Link
          href="/admin/alunos"
          className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm shadow-slate-200/70 transition hover:bg-blue-50/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-700">
            <IconeUsuario className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-slate-900">Alunos</span>
            <span className="block text-xs text-slate-600">Plano e validade de cada aluno</span>
          </span>
          <IconeSetaDireita className="h-4 w-4 shrink-0 text-slate-500" />
        </Link>
        <Link
          href="/admin/sugestoes"
          className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm shadow-slate-200/70 transition hover:bg-blue-50/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-700">
            <IconeAjuda className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-slate-900">Sugestões</span>
            <span className="block text-xs text-slate-600">Mensagens dos alunos e status</span>
          </span>
          <IconeSetaDireita className="h-4 w-4 shrink-0 text-slate-500" />
        </Link>
      </div>

      {erro ? (
        <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {erro}
        </p>
      ) : (
        <AdminQuestoes
          questoes={questoes}
          liberarExplicacoesTodos={liberarExplicacoesTodos}
          editarInicial={editarInicial}
        />
      )}
    </div>
  );
}

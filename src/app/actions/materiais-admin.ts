"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { mensagemDeErro } from "@/lib/errors";
import {
  BUCKET_MATERIAIS,
  LIMITE_PDF_BYTES,
  nomeParecePdf,
} from "@/lib/materiais";
import { removerObjetoStorage, validarObjetoPdf } from "@/lib/materiais-server";
import { createServiceClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { ResultadoAcaoAdmin } from "@/lib/types";

type ContextoAdmin =
  | { error: string }
  | { supabase: Awaited<ReturnType<typeof createClient>>; userId: string };

async function contextoAdmin(): Promise<ContextoAdmin> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sua sessão expirou. Entre novamente." };

  const { data: perfil, error } = await supabase
    .from("profiles")
    .select("papel")
    .eq("id", user.id)
    .maybeSingle();
  if (error || perfil?.papel !== "admin") {
    return { error: "Acesso restrito à administração." };
  }
  return { supabase, userId: user.id };
}

function revalidarMateriais() {
  revalidatePath("/admin");
  revalidatePath("/admin/materiais");
  revalidatePath("/materiais");
}

function pathSeguro(path: unknown): path is string {
  return typeof path === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/i.test(path);
}

export async function salvarPlano(payload: {
  id: string;
  nome: string;
  descricao: string;
  ordem: number;
  ativo: boolean;
}): Promise<ResultadoAcaoAdmin> {
  const ctx = await contextoAdmin();
  if ("error" in ctx) return { ok: false, error: ctx.error };

  const { error } = await ctx.supabase.rpc("admin_editar_plano", {
    p_plano_id: payload.id,
    p_nome: payload.nome,
    p_descricao: payload.descricao,
    p_ordem: payload.ordem,
    p_ativo: payload.ativo,
  });
  if (error) return { ok: false, error: mensagemDeErro(error) };

  revalidatePath("/admin/materiais");
  revalidatePath("/admin/alunos");
  revalidatePath("/materiais");
  return { ok: true, message: "Plano atualizado." };
}

export async function prepararUploadPdf(
  p_nome: string,
  p_tamanho: number,
): Promise<{ ok: true; path: string; token: string } | { ok: false; error: string }> {
  const ctx = await contextoAdmin();
  if ("error" in ctx) return { ok: false, error: ctx.error };

  const nome = (p_nome ?? "").trim();
  if (!nome || !nomeParecePdf(nome)) {
    return { ok: false, error: "Envie apenas arquivos PDF." };
  }
  if (!Number.isFinite(p_tamanho) || p_tamanho <= 0 || p_tamanho > LIMITE_PDF_BYTES) {
    return { ok: false, error: "O PDF deve ter no máximo 20 MB." };
  }

  const service = createServiceClient();
  if (!service) {
    return {
      ok: false,
      error: "Storage não configurado no servidor (falta SUPABASE_SERVICE_ROLE_KEY).",
    };
  }

  const path = `${randomUUID()}.pdf`;
  const { data, error } = await service.storage
    .from(BUCKET_MATERIAIS)
    .createSignedUploadUrl(path, { upsert: false });
  if (error || !data?.token) {
    return { ok: false, error: error?.message ?? "Não foi possível autorizar o upload." };
  }
  return { ok: true, path, token: data.token };
}

type DadosMaterial = {
  concurso_id: string;
  categoria: string;
  modulo: string;
  titulo: string;
  descricao: string;
  ordem: number;
  planos: string[];
};

export async function confirmarNovoMaterial(payload: {
  dados: DadosMaterial;
  arquivo_path: string;
  arquivo_nome: string;
  arquivo_tamanho: number;
}): Promise<ResultadoAcaoAdmin> {
  const ctx = await contextoAdmin();
  if ("error" in ctx) return { ok: false, error: ctx.error };

  const nome = (payload.arquivo_nome ?? "").trim();
  if (!nome || !nomeParecePdf(nome)) return { ok: false, error: "Nome de arquivo PDF inválido." };
  if (!pathSeguro(payload.arquivo_path)) return { ok: false, error: "Caminho de upload inválido." };
  if (!Number.isFinite(payload.arquivo_tamanho) || payload.arquivo_tamanho > LIMITE_PDF_BYTES) {
    return { ok: false, error: "O PDF deve ter no máximo 20 MB." };
  }

  const service = createServiceClient();
  if (!service) {
    return {
      ok: false,
      error: "Storage não configurado no servidor (falta SUPABASE_SERVICE_ROLE_KEY).",
    };
  }

  const validacao = await validarObjetoPdf(payload.arquivo_path);
  if (!validacao.ok) {
    await removerObjetoStorage(payload.arquivo_path).catch(() => null);
    return { ok: false, error: validacao.erro };
  }

  const { data, error } = await service.rpc("registrar_material_arquivo", {
    p_admin_id: ctx.userId,
    p_material_id: null,
    p_dados: payload.dados,
    p_arquivo_path: payload.arquivo_path,
    p_arquivo_nome: nome,
    p_tamanho: validacao.tamanho,
  });
  if (error || !data) {
    await removerObjetoStorage(payload.arquivo_path).catch(() => null);
    return { ok: false, error: mensagemDeErro(error, "Não foi possível registrar o material.") };
  }

  revalidarMateriais();
  return { ok: true, message: "PDF enviado e validado. O material ficou despublicado." };
}

export async function confirmarSubstituicaoArquivo(payload: {
  material_id: string;
  arquivo_path: string;
  arquivo_nome: string;
  arquivo_tamanho: number;
}): Promise<ResultadoAcaoAdmin> {
  const ctx = await contextoAdmin();
  if ("error" in ctx) return { ok: false, error: ctx.error };

  const nome = (payload.arquivo_nome ?? "").trim();
  if (!payload.material_id) return { ok: false, error: "Material inválido." };
  if (!nome || !nomeParecePdf(nome)) return { ok: false, error: "Nome de arquivo PDF inválido." };
  if (!pathSeguro(payload.arquivo_path)) return { ok: false, error: "Caminho de upload inválido." };
  if (!Number.isFinite(payload.arquivo_tamanho) || payload.arquivo_tamanho > LIMITE_PDF_BYTES) {
    return { ok: false, error: "O PDF deve ter no máximo 20 MB." };
  }

  const service = createServiceClient();
  if (!service) {
    return {
      ok: false,
      error: "Storage não configurado no servidor (falta SUPABASE_SERVICE_ROLE_KEY).",
    };
  }

  const validacao = await validarObjetoPdf(payload.arquivo_path);
  if (!validacao.ok) {
    await removerObjetoStorage(payload.arquivo_path).catch(() => null);
    return { ok: false, error: validacao.erro };
  }

  const { data, error } = await service.rpc("registrar_material_arquivo", {
    p_admin_id: ctx.userId,
    p_material_id: payload.material_id,
    p_dados: {},
    p_arquivo_path: payload.arquivo_path,
    p_arquivo_nome: nome,
    p_tamanho: validacao.tamanho,
  });
  if (error || !data) {
    await removerObjetoStorage(payload.arquivo_path).catch(() => null);
    return { ok: false, error: mensagemDeErro(error, "Não foi possível substituir o arquivo.") };
  }

  const anterior = (data as { arquivo_path_anterior?: string | null }).arquivo_path_anterior;
  if (anterior && anterior !== payload.arquivo_path) {
    await removerObjetoStorage(anterior).catch(() => null);
  }

  revalidarMateriais();
  return { ok: true, message: "PDF substituído e validado." };
}

export async function salvarMetadadosMaterial(payload: {
  id: string;
  dados: DadosMaterial;
}): Promise<ResultadoAcaoAdmin> {
  const ctx = await contextoAdmin();
  if ("error" in ctx) return { ok: false, error: ctx.error };
  if (!payload.id) return { ok: false, error: "Material inválido." };

  const { error } = await ctx.supabase.rpc("admin_editar_material", {
    p_material_id: payload.id,
    p_dados: payload.dados,
  });
  if (error) return { ok: false, error: mensagemDeErro(error) };

  revalidarMateriais();
  return { ok: true, message: "Material atualizado." };
}

export async function alterarStatusMaterial(
  p_material_id: string,
  p_status: "publicado" | "despublicado",
): Promise<ResultadoAcaoAdmin> {
  const ctx = await contextoAdmin();
  if ("error" in ctx) return { ok: false, error: ctx.error };

  const { error } = await ctx.supabase.rpc("admin_definir_status_material", {
    p_material_id,
    p_status,
  });
  if (error) return { ok: false, error: mensagemDeErro(error) };

  revalidarMateriais();
  return {
    ok: true,
    message: p_status === "publicado" ? "Material publicado." : "Material despublicado.",
  };
}

export async function excluirMaterial(p_material_id: string): Promise<ResultadoAcaoAdmin> {
  const ctx = await contextoAdmin();
  if ("error" in ctx) return { ok: false, error: ctx.error };

  const { data, error } = await ctx.supabase.rpc("admin_excluir_material", {
    p_material_id,
  });
  if (error || !data) {
    return { ok: false, error: mensagemDeErro(error, "Não foi possível excluir o material.") };
  }

  const path = (data as { arquivo_path?: string }).arquivo_path;
  let aviso = "";
  if (path) {
    const removido = await removerObjetoStorage(path);
    if (!removido.ok) aviso = " O arquivo ficou órfão no bucket privado e não está mais acessível.";
  }

  revalidarMateriais();
  return { ok: true, message: `Material excluído.${aviso}` };
}

export async function definirPlanoAluno(payload: {
  user_id: string;
  plano_id: string;
  valido_ate: string | null;
}): Promise<ResultadoAcaoAdmin> {
  const ctx = await contextoAdmin();
  if ("error" in ctx) return { ok: false, error: ctx.error };

  const { error } = await ctx.supabase.rpc("admin_definir_plano_aluno", {
    p_user_id: payload.user_id,
    p_plano_id: payload.plano_id,
    p_valido_ate: payload.valido_ate || null,
  });
  if (error) return { ok: false, error: mensagemDeErro(error) };

  revalidatePath("/admin/alunos");
  revalidatePath("/materiais");
  return { ok: true, message: "Plano e validade atualizados." };
}

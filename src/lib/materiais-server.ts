import "server-only";

import {
  assinaturaPdfValida,
  BUCKET_MATERIAIS,
  LIMITE_PDF_BYTES,
  LIMITE_STORAGE_FREE_BYTES,
  TTL_LINK_MATERIAL_SEGUNDOS,
} from "./materiais";
import { createServiceClient } from "./supabase/admin";

export type ResultadoValidacaoPdf =
  | { ok: true; tamanho: number; tipo: string }
  | { ok: false; erro: string };

export type ResultadoUsoStorage =
  | { ok: true; bytes: number; arquivos: number; limiteBytes: number }
  | { ok: false; erro: string };

export async function validarObjetoPdf(path: string): Promise<ResultadoValidacaoPdf> {
  const service = createServiceClient();
  if (!service) {
    return {
      ok: false,
      erro: "Storage não configurado no servidor (falta SUPABASE_SERVICE_ROLE_KEY).",
    };
  }

  const { data, error } = await service.storage.from(BUCKET_MATERIAIS).download(path);
  if (error || !data) {
    return { ok: false, erro: "Arquivo enviado não encontrado no Storage." };
  }
  if (data.size <= 0) {
    return { ok: false, erro: "O arquivo enviado está vazio." };
  }
  if (data.size > LIMITE_PDF_BYTES) {
    return { ok: false, erro: "O PDF passa do limite de 20 MB." };
  }

  const tipo = (data.type || "").split(";")[0].trim().toLowerCase();
  if (tipo !== "application/pdf") {
    return { ok: false, erro: "O arquivo não é um PDF (tipo inválido)." };
  }

  const inicio = new Uint8Array(await data.slice(0, 5).arrayBuffer());
  if (!assinaturaPdfValida(inicio)) {
    return { ok: false, erro: "O arquivo não tem uma assinatura de PDF válida." };
  }

  return { ok: true, tamanho: data.size, tipo: "application/pdf" };
}

export async function removerObjetoStorage(path: string): Promise<{ ok: boolean; erro?: string }> {
  const service = createServiceClient();
  if (!service) return { ok: false, erro: "Storage não configurado no servidor." };
  const { error } = await service.storage.from(BUCKET_MATERIAIS).remove([path]);
  return error ? { ok: false, erro: error.message } : { ok: true };
}

export async function gerarLinkTemporario(
  path: string,
): Promise<{ ok: true; url: string } | { ok: false; erro: string }> {
  const service = createServiceClient();
  if (!service) {
    return { ok: false, erro: "Storage não configurado no servidor (falta SUPABASE_SERVICE_ROLE_KEY)." };
  }
  const { data, error } = await service.storage
    .from(BUCKET_MATERIAIS)
    .createSignedUrl(path, TTL_LINK_MATERIAL_SEGUNDOS);
  if (error || !data?.signedUrl) {
    return { ok: false, erro: error?.message ?? "Não foi possível gerar o link temporário." };
  }
  return { ok: true, url: data.signedUrl };
}

export async function obterUsoStorage(): Promise<ResultadoUsoStorage> {
  const service = createServiceClient();
  if (!service) {
    return {
      ok: false,
      erro: "Configure SUPABASE_SERVICE_ROLE_KEY no servidor para consultar o Storage.",
    };
  }

  let bytes = 0;
  let arquivos = 0;
  const limit = 1000;

  for (let offset = 0; offset < 100_000; offset += limit) {
    const { data, error } = await service.storage
      .from(BUCKET_MATERIAIS)
      .list("", { limit, offset, sortBy: { column: "name", order: "asc" } });
    if (error) {
      return { ok: false, erro: error.message || "Não foi possível consultar o uso do Storage." };
    }
    const itens = data ?? [];
    for (const item of itens) {
      // Pastas vêm sem id; o bucket usa caminhos planos (uuid.pdf).
      if (!item.id) continue;
      const meta = item.metadata as { size?: number; contentLength?: number } | null | undefined;
      const tamanho = Number(meta?.size ?? meta?.contentLength ?? 0);
      if (Number.isFinite(tamanho) && tamanho > 0) {
        bytes += tamanho;
        arquivos += 1;
      }
    }
    if (itens.length < limit) break;
  }

  return { ok: true, bytes, arquivos, limiteBytes: LIMITE_STORAGE_FREE_BYTES };
}

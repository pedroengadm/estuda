"use server";

import { revalidatePath } from "next/cache";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { AuthState } from "@/lib/types";

export async function atualizarNome(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const bruto = formData.get("nome");
  const nome = typeof bruto === "string" ? bruto.trim().replace(/\s+/g, " ") : "";

  if (nome.length < 2) return { error: "O nome precisa ter pelo menos 2 caracteres." };
  if (nome.length > 80) return { error: "O nome pode ter no máximo 80 caracteres." };
  if (!getSupabaseEnv()) return { error: "Supabase não configurado." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sua sessão expirou. Entre novamente." };

  // O banco só permite UPDATE da coluna `nome` no próprio perfil (grant de coluna + RLS).
  const { data, error } = await supabase.from("profiles").update({ nome }).eq("id", user.id).select("nome");
  if (error) return { error: "Não foi possível salvar o nome. Tente novamente." };
  if (!data || data.length === 0) return { error: "Perfil não encontrado. Saia e entre novamente." };

  revalidatePath("/perfil");
  revalidatePath("/hoje");
  return { message: "Nome atualizado." };
}

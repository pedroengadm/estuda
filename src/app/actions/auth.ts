"use server";

import { redirect } from "next/navigation";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { AuthState } from "@/lib/types";

function texto(formData: FormData, campo: string): string {
  const valor = formData.get(campo);
  return typeof valor === "string" ? valor.trim() : "";
}

function traduzirErroAuth(message: string | undefined, contexto: "login" | "cadastro"): string {
  const msg = (message ?? "").toLowerCase();
  if (msg.includes("invalid login credentials")) return "E-mail ou senha incorretos.";
  if (msg.includes("email not confirmed"))
    return "Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.";
  if (msg.includes("already registered") || msg.includes("already been registered"))
    return "Este e-mail já está cadastrado. Faça login.";
  if (msg.includes("password") && (msg.includes("at least") || msg.includes("too short") || msg.includes("weak")))
    return "A senha precisa ter pelo menos 6 caracteres.";
  if (msg.includes("email") && (msg.includes("invalid") || msg.includes("validate")))
    return "Informe um e-mail válido.";
  if (msg.includes("rate limit") || msg.includes("too many"))
    return "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.";
  if (msg.includes("signups not allowed") || msg.includes("signup is disabled"))
    return "Novos cadastros estão desativados no momento.";
  if (msg.includes("concurso inválido") || msg.includes("cargo inválido"))
    return "Não foi possível concluir o cadastro: concurso/cargo não configurados no banco. Rode os SQLs de supabase/migrations.";
  return contexto === "login"
    ? "Não foi possível entrar. Tente novamente."
    : "Não foi possível concluir o cadastro. Tente novamente.";
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function entrar(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = texto(formData, "email").toLowerCase();
  const senha = typeof formData.get("senha") === "string" ? String(formData.get("senha")) : "";

  if (!email || !senha) return { error: "Preencha e-mail e senha." };
  if (!EMAIL_RE.test(email)) return { error: "Informe um e-mail válido." };
  if (!getSupabaseEnv()) return { error: "Supabase não configurado. Veja as instruções na página inicial." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error) return { error: traduzirErroAuth(error.message, "login") };

  redirect("/hoje");
}

export async function cadastrar(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const nome = texto(formData, "nome").replace(/\s+/g, " ");
  const email = texto(formData, "email").toLowerCase();
  const senha = typeof formData.get("senha") === "string" ? String(formData.get("senha")) : "";
  const confirmacao = typeof formData.get("confirmacao") === "string" ? String(formData.get("confirmacao")) : "";
  const concursoId = texto(formData, "concurso_id");
  const cargoId = texto(formData, "cargo_id");

  if (nome.length < 2) return { error: "Informe seu nome (pelo menos 2 caracteres)." };
  if (nome.length > 80) return { error: "O nome pode ter no máximo 80 caracteres." };
  if (!EMAIL_RE.test(email)) return { error: "Informe um e-mail válido." };
  if (senha.length < 6) return { error: "A senha precisa ter pelo menos 6 caracteres." };
  if (senha !== confirmacao) return { error: "As senhas não conferem." };
  if (!getSupabaseEnv()) return { error: "Supabase não configurado. Veja as instruções na página inicial." };

  const supabase = await createClient();

  // O trigger handle_new_user() lê estes metadados para criar o perfil
  // (sem eles, o padrão do banco é PM-BA / Soldado).
  const metadados: Record<string, string> = { nome };
  if (concursoId) metadados.concurso_id = concursoId;
  if (cargoId) metadados.cargo_id = cargoId;

  const { data, error } = await supabase.auth.signUp({
    email,
    password: senha,
    options: { data: metadados },
  });
  if (error) return { error: traduzirErroAuth(error.message, "cadastro") };

  // Com "Confirm email" desligado (padrão da v1) a sessão já vem pronta.
  if (data.session) redirect("/hoje");

  // Cadastro já existente com confirmação de e-mail ligada: o Supabase devolve
  // um usuário "fantasma" (sem identities) em vez de erro.
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    return { error: "Este e-mail já está cadastrado. Faça login." };
  }

  return {
    message:
      "Cadastro criado! Se o projeto estiver com confirmação de e-mail ativada, abra o link enviado para o seu e-mail e depois faça login.",
  };
}

export async function sair(): Promise<void> {
  if (getSupabaseEnv()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}

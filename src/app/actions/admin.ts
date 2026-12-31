"use server";

import { revalidatePath } from "next/cache";
import { STATUS_QUESTAO } from "@/lib/admin";
import { mensagemDeErro } from "@/lib/errors";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { AuthState, QuestaoAdmin, StatusQuestao } from "@/lib/types";

function texto(formData: FormData, campo: string): string {
  const valor = formData.get(campo);
  return typeof valor === "string" ? valor.trim() : "";
}

async function clienteAdmin(): Promise<
  { supabase: Awaited<ReturnType<typeof createClient>> } | { error: string }
> {
  if (!getSupabaseEnv()) return { error: "Supabase não configurado." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sua sessão expirou. Entre novamente." };

  const { data: perfil, error } = await supabase.from("profiles").select("papel").eq("id", user.id).maybeSingle();
  if (error || !perfil || perfil.papel !== "admin") {
    return { error: "Acesso restrito à administração." };
  }

  return { supabase };
}

export async function editarQuestao(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const ctx = await clienteAdmin();
  if ("error" in ctx) return { error: ctx.error };
  const { supabase } = ctx;

  const id = texto(formData, "id");
  if (!id) return { error: "Questão inválida." };

  const enunciado = texto(formData, "enunciado");
  if (!enunciado) return { error: "O enunciado não pode ficar vazio." };

  const assunto = texto(formData, "assunto");
  if (!assunto) return { error: "O assunto não pode ficar vazio." };

  const alternativas: Record<string, string> = {};
  for (const [chave, valor] of formData.entries()) {
    if (!chave.startsWith("alternativa-")) continue;
    const letra = chave.slice("alternativa-".length).toUpperCase();
    if (!/^[A-Z]$/.test(letra)) return { error: `Alternativa inválida: ${letra}.` };
    const conteudo = typeof valor === "string" ? valor.trim() : "";
    if (!conteudo) return { error: `A alternativa ${letra} não pode ficar vazia.` };
    alternativas[letra] = conteudo;
  }
  if (Object.keys(alternativas).length === 0) return { error: "Envie ao menos uma alternativa." };

  const anulada = formData.get("anulada") === "on";
  const correta = texto(formData, "correta").toUpperCase();
  if (!anulada) {
    if (!/^[A-Z]$/.test(correta)) return { error: "Selecione a alternativa correta." };
    if (!(correta in alternativas)) return { error: "A alternativa correta precisa existir na questão." };
  }

  const textoApoio = texto(formData, "texto_apoio");
  const imagemUrl = texto(formData, "imagem_url");
  const observacao = texto(formData, "observacao_importacao");

  const dados = {
    enunciado,
    texto_apoio: textoApoio || null,
    imagem_url: imagemUrl || null,
    assunto,
    correta: anulada ? null : correta,
    anulada,
    observacao_importacao: observacao || null,
    alternativas,
  };

  const { error } = await supabase.rpc("admin_editar_questao", { p_id: id, p_dados: dados });
  if (error) return { error: mensagemDeErro(error) };

  revalidatePath("/admin");
  return { message: "Edição salva. A questão voltou para revisão." };
}

export async function mudarStatusQuestao(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const ctx = await clienteAdmin();
  if ("error" in ctx) return { error: ctx.error };
  const { supabase } = ctx;

  const id = texto(formData, "id");
  const status = texto(formData, "status") as StatusQuestao;
  if (!id) return { error: "Questão inválida." };
  if (!STATUS_QUESTAO.includes(status)) return { error: "Status inválido." };

  const { error } = await supabase.rpc("admin_mudar_status", { p_id: id, p_status: status });
  if (error) return { error: mensagemDeErro(error) };

  revalidatePath("/admin");
  const mensagens: Record<StatusQuestao, string> = {
    publicado: "Questão publicada. Ela já pode entrar nos simulados.",
    rascunho: "Questão voltou para rascunho.",
    revisao: "Questão marcada como em revisão.",
    possivelmente_desatualizada: "Questão marcada como possivelmente desatualizada.",
  };
  return { message: mensagens[status] };
}

export async function salvarExplicacaoQuestao(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const ctx = await clienteAdmin();
  if ("error" in ctx) return { error: ctx.error };
  const { supabase } = ctx;

  const id = texto(formData, "id");
  if (!id) return { error: "Questão inválida." };

  const explicacao = texto(formData, "explicacao");
  const status = texto(formData, "status").toLowerCase();
  if (status !== "rascunho" && status !== "revisada") {
    return { error: "Status da explicação inválido." };
  }
  if (explicacao.length > 3000) {
    return { error: "A explicação deve ter no máximo 3000 caracteres." };
  }

  const alternativas: Record<string, string> = {};
  for (const [chave, valor] of formData.entries()) {
    if (!chave.startsWith("explicacao_alternativa-")) continue;
    const letra = chave.slice("explicacao_alternativa-".length).toUpperCase();
    if (!/^[A-Z]$/.test(letra)) return { error: `Alternativa inválida: ${letra}.` };
    const conteudo = typeof valor === "string" ? valor.trim() : "";
    if (conteudo.length > 3000) {
      return { error: `A explicação da alternativa ${letra} deve ter no máximo 3000 caracteres.` };
    }
    if (conteudo) alternativas[letra] = conteudo;
  }

  if (status === "revisada" && !explicacao) {
    return { error: "Escreva a explicação geral antes de marcar como revisada." };
  }
  if (!explicacao && Object.keys(alternativas).length === 0) {
    return { error: "Escreva a explicação da questão ou de ao menos uma alternativa." };
  }

  const { error } = await supabase.rpc("admin_salvar_explicacao", {
    p_questao_id: id,
    p_explicacao: explicacao,
    p_status: status,
    p_alternativas: alternativas,
  });
  if (error) return { error: mensagemDeErro(error) };

  revalidatePath("/admin");
  return {
    message:
      status === "revisada"
        ? "Explicação salva como revisada. Os alunos já podem recebê-la quando o gabarito for liberado."
        : "Explicação salva como rascunho. O aluno ainda não vê o conteúdo.",
  };
}

export async function definirLiberarExplicacoes(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const ctx = await clienteAdmin();
  if ("error" in ctx) return { error: ctx.error };
  const { supabase } = ctx;

  const liberar = formData.get("liberar") === "on";
  const { error } = await supabase.rpc("admin_definir_liberar_explicacoes", {
    p_liberar: liberar,
  });
  if (error) return { error: mensagemDeErro(error) };

  revalidatePath("/admin");
  return {
    message: liberar
      ? "Explicações liberadas para todos os planos."
      : "Liberação geral desligada. Vale a regra por plano: Recruta só no simulado diário; Soldado e Comando dentro da validade em todos os modos.",
  };
}

export async function despublicarQuestoesTeste(_prev: AuthState): Promise<AuthState> {
  void _prev;
  const ctx = await clienteAdmin();
  if ("error" in ctx) return { error: ctx.error };
  const { supabase } = ctx;

  const { data, error } = await supabase.rpc("admin_listar_questoes", { p_status: "publicado" });
  if (error) return { error: mensagemDeErro(error) };

  const questoes = (data ?? []) as unknown as QuestaoAdmin[];
  const alvos = questoes.filter(
    (questao) => questao.banca.trim().toLocaleLowerCase("pt-BR") === "teste",
  );
  if (alvos.length === 0) {
    return { message: "Nenhuma questão publicada da banca Teste para despublicar." };
  }

  for (const questao of alvos) {
    const { error: erroStatus } = await supabase.rpc("admin_mudar_status", {
      p_id: questao.id,
      p_status: "rascunho",
    });
    if (erroStatus) return { error: mensagemDeErro(erroStatus) };
  }

  revalidatePath("/admin");
  return {
    message:
      alvos.length === 1
        ? "1 questão da banca Teste foi despublicada."
        : `${alvos.length} questões da banca Teste foram despublicadas.`,
  };
}

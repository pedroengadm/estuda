import "server-only";

import { cache } from "react";
import { createClient } from "./supabase/server";
import { mensagemDeErro } from "./errors";
import type { DesempenhoMateria, ResultadoSimulado, ResumoUsuario } from "./types";

// Leituras das telas autenticadas. Tudo passa pelas RPCs do banco (001_schema.sql);
// `cache` evita repetir a mesma chamada quando layout e página precisam do mesmo dado.

export const getUsuario = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

export const getPapel = cache(async (): Promise<"admin" | "usuario" | null> => {
  const user = await getUsuario();
  if (!user) return null;

  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select("papel").eq("id", user.id).maybeSingle();
  if (error || !data) return "usuario";
  return data.papel === "admin" ? "admin" : "usuario";
});

export const getResumo = cache(async (): Promise<ResumoUsuario> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("resumo_usuario");
  if (error) throw new Error(mensagemDeErro(error));
  return data as unknown as ResumoUsuario;
});

export const getDesempenho = cache(async (): Promise<DesempenhoMateria[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("desempenho_por_materia");
  if (error) throw new Error(mensagemDeErro(error));
  return (data ?? []) as unknown as DesempenhoMateria[];
});

/**
 * Finaliza (se necessário) e devolve o resultado de um simulado do próprio usuário.
 * Lança Error com a mensagem já traduzida quando o simulado não pode ser exibido
 * (ex.: ainda tem questões sem resposta).
 */
export async function finalizarEObterResultado(simuladoId: string): Promise<ResultadoSimulado> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("finalizar_simulado", { p_simulado_id: simuladoId });
  if (error) throw new Error(mensagemDeErro(error));
  return data as unknown as ResultadoSimulado;
}

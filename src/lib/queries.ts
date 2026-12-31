import "server-only";

import { cache } from "react";
import { createClient } from "./supabase/server";
import { mensagemDeErro } from "./errors";
import type {
  AlunoAdmin,
  AnaliseDesempenho,
  CadernoItem,
  DesempenhoMateria,
  LancamentoPontos,
  MaterialAdmin,
  MaterialAluno,
  MateriaOpcao,
  MeuPlano,
  Plano,
  ResultadoDesforra,
  ResultadoSimulado,
  ResultadoSimuladoEstudo,
  ResultadoSprint,
  ResultadoTreinoLivre,
  ResumoUsuario,
  SimuladoEstudoLista,
  SimuladoEstudoPayload,
  SugestaoAdmin,
} from "./types";

// Leituras das telas autenticadas. Tudo passa pelas RPCs do banco (001_schema.sql + 004);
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

export const getAnaliseDesempenho = cache(async (): Promise<AnaliseDesempenho> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("desempenho_analise");
  if (error) throw new Error(mensagemDeErro(error));
  return data as unknown as AnaliseDesempenho;
});

type PontuacaoExtratoRow = {
  id: string;
  pontos: number;
  acertos: number;
  total: number;
  criado_em: string;
};

type EventoPontoExtratoRow = {
  id: string;
  tipo: string;
  pontos: number;
  dia: string;
  criado_em: string;
};

function diaNaBahia(iso: string): string {
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return iso;
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bahia" }).format(data);
}

/** Histórico unificado de pontos: simulados diários + eventos (meta, desafio e Desforra). */
export const getExtratoPontos = cache(async (): Promise<LancamentoPontos[]> => {
  const supabase = await createClient();
  const [pontuacoesResp, eventosResp] = await Promise.all([
    supabase
      .from("pontuacoes")
      .select("id, pontos, acertos, total, criado_em")
      .order("criado_em", { ascending: false })
      .limit(1000),
    supabase
      .from("pontos_eventos")
      .select("id, tipo, pontos, dia, criado_em")
      .order("criado_em", { ascending: false })
      .limit(1000),
  ]);

  if (pontuacoesResp.error) {
    throw new Error(mensagemDeErro(pontuacoesResp.error, "Não foi possível carregar seus pontos."));
  }
  if (eventosResp.error) {
    throw new Error(mensagemDeErro(eventosResp.error, "Não foi possível carregar seus pontos."));
  }

  const simulados = (pontuacoesResp.data ?? []) as unknown as PontuacaoExtratoRow[];
  const eventos = (eventosResp.data ?? []) as unknown as EventoPontoExtratoRow[];

  const lancamentos: LancamentoPontos[] = [
    ...simulados.map((linha) => ({
      id: `simulado-${linha.id}`,
      tipo: "simulado" as const,
      pontos: linha.pontos,
      dia: diaNaBahia(linha.criado_em),
      criadoEm: linha.criado_em,
      detalhe: `${linha.acertos} de ${linha.total} acertos`,
    })),
    ...eventos.map((linha) => {
      if (linha.tipo === "meta") {
        return {
          id: `evento-${linha.id}`,
          tipo: "meta" as const,
          pontos: linha.pontos,
          dia: linha.dia,
          criadoEm: linha.criado_em,
          detalhe: "Bônus por bater a meta diária.",
        };
      }
      if (linha.tipo === "sprint") {
        return {
          id: `evento-${linha.id}`,
          tipo: "sprint" as const,
          pontos: linha.pontos,
          dia: linha.dia,
          criadoEm: linha.criado_em,
          detalhe: "Pontos pelos acertos no desafio rápido.",
        };
      }
      if (linha.tipo === "desforra") {
        return {
          id: `evento-${linha.id}`,
          tipo: "desforra" as const,
          pontos: linha.pontos,
          dia: linha.dia,
          criadoEm: linha.criado_em,
          detalhe: "Pontos pelos acertos na Desforra.",
        };
      }
      return {
        id: `evento-${linha.id}`,
        tipo: "desforra" as const,
        pontos: linha.pontos,
        dia: linha.dia,
        criadoEm: linha.criado_em,
        detalhe: "Pontos recebidos em atividade.",
      };
    }),
  ];

  return lancamentos.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
});

export const getMateriasCatalogo = cache(async (): Promise<MateriaOpcao[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("materias")
    .select("id, nome")
    .order("ordem")
    .order("nome");
  if (error) throw new Error(mensagemDeErro(error));
  return (data ?? []) as MateriaOpcao[];
});

export async function finalizarEObterResultadoTreinoLivre(
  rodadaId: string,
): Promise<ResultadoTreinoLivre> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("finalizar_treino_livre", {
    p_rodada_id: rodadaId,
  });
  if (error) throw new Error(mensagemDeErro(error));
  return data as unknown as ResultadoTreinoLivre;
}

export const getSimuladosEstudoLista = cache(async (): Promise<SimuladoEstudoLista> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("simulados_estudo_listar");
  if (error) throw new Error(mensagemDeErro(error));
  return data as unknown as SimuladoEstudoLista;
});

export const getSimuladoEstudo = cache(
  async (simuladoId: string): Promise<SimuladoEstudoPayload> => {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("obter_simulado_estudo", {
      p_simulado_id: simuladoId,
    });
    if (error) throw new Error(mensagemDeErro(error));
    return data as unknown as SimuladoEstudoPayload;
  },
);

export async function finalizarEObterResultadoSimuladoEstudo(
  simuladoId: string,
): Promise<ResultadoSimuladoEstudo> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("finalizar_simulado_estudo", {
    p_simulado_id: simuladoId,
  });
  if (error) throw new Error(mensagemDeErro(error));
  return data as unknown as ResultadoSimuladoEstudo;
}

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

/** Lista os erros do próprio usuário (sem gabarito antes da tentativa do dia). */
export const getCaderno = cache(async (): Promise<CadernoItem[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("caderno_listar");
  if (error) throw new Error(mensagemDeErro(error));
  return (data ?? []) as unknown as CadernoItem[];
});

/**
 * Finaliza (se necessário) e devolve o resultado de um sprint do próprio usuário.
 * Lança Error com a mensagem já traduzida quando ainda há questões sem resposta.
 */
export async function finalizarEObterResultadoSprint(sprintId: string): Promise<ResultadoSprint> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("finalizar_sprint", { p_sprint_id: sprintId });
  if (error) throw new Error(mensagemDeErro(error));
  return data as unknown as ResultadoSprint;
}

/** Resultado de uma Desforra do próprio usuário (fecha por tempo se necessário). */
export async function obterResultadoDesforra(desforraId: string): Promise<ResultadoDesforra> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("resultado_desforra", { p_desforra_id: desforraId });
  if (error) throw new Error(mensagemDeErro(error));
  return data as unknown as ResultadoDesforra;
}

/** Lê o resultado de um simulado sem finalizar nem alterar o simulado. */
export const getResultadoSimulado = cache(
  async (simuladoId: string): Promise<ResultadoSimulado | null> => {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("resultado_simulado", {
      p_simulado_id: simuladoId,
    });
    if (error || !data) return null;
    return data as unknown as ResultadoSimulado;
  },
);

export const getMeuPlano = cache(async (): Promise<MeuPlano> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("meu_plano");
  if (error) throw new Error(mensagemDeErro(error));
  return data as unknown as MeuPlano;
});

export const getMateriaisAluno = cache(async (): Promise<MaterialAluno[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("materiais_listar");
  if (error) throw new Error(mensagemDeErro(error));
  return (data ?? []) as unknown as MaterialAluno[];
});

export const getAdminPlanos = cache(async (): Promise<Plano[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_listar_planos");
  if (error) throw new Error(mensagemDeErro(error));
  return (data ?? []) as unknown as Plano[];
});

export const getAdminMateriais = cache(async (): Promise<MaterialAdmin[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_listar_materiais", {
    p_status: null,
    p_concurso_id: null,
    p_categoria: null,
  });
  if (error) throw new Error(mensagemDeErro(error));
  return (data ?? []) as unknown as MaterialAdmin[];
});

export const getAdminAlunos = cache(async (busca: string | null = null): Promise<AlunoAdmin[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_listar_alunos", { p_busca: busca });
  if (error) throw new Error(mensagemDeErro(error));
  return (data ?? []) as unknown as AlunoAdmin[];
});

export const getAdminConfigExplicacoes = cache(async (): Promise<boolean> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_obter_config_explicacoes");
  if (error) throw new Error(mensagemDeErro(error));
  return Boolean(data);
});

export const getAdminSugestoes = cache(async (): Promise<SugestaoAdmin[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_listar_sugestoes", { p_status: null });
  if (error) throw new Error(mensagemDeErro(error));
  return (data ?? []) as unknown as SugestaoAdmin[];
});

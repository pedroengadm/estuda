// Tipos espelhando os JSONs devolvidos pelas funções do banco (ver 001_schema.sql).

export type Alternativa = {
  letra: string;
  texto: string;
};

export type QuestaoSimulado = {
  id: string; // id da questão dentro do simulado (simulado_questoes.id)
  ordem: number;
  questao_id: string;
  materia: string;
  assunto: string;
  banca: string;
  ano: number;
  numero: number | null;
  enunciado: string;
  texto_apoio: string | null;
  imagem_url: string | null;
  is_teste: boolean;
  alternativas: Alternativa[];
  resposta: string | null;
  correta: boolean | null;
  gabarito: string | null;
};

export type StatusSimulado = "em_andamento" | "finalizado";

export type SimuladoResumo = {
  id: string;
  dia: string;
  status: StatusSimulado;
  total: number;
  iniciado_em: string;
  finalizado_em: string | null;
};

export type SimuladoPayload = {
  simulado: SimuladoResumo;
  questoes: QuestaoSimulado[];
};

export type CorrecaoResposta = {
  questao: string;
  resposta: string;
  correta: boolean;
  gabarito: string;
};

export type PontuacaoSimulado = {
  pontos: number;
  acertos: number;
  total: number;
  criado_em?: string;
};

export type DesempenhoMateria = {
  materia: string;
  total: number;
  acertos: number;
  percentual: number;
};

export type ResultadoSimulado = {
  simulado: SimuladoResumo;
  pontuacao: PontuacaoSimulado | null;
  por_materia: DesempenhoMateria[];
  questoes: {
    ordem: number;
    materia: string;
    assunto: string;
    banca: string;
    ano: number;
    is_teste: boolean;
    gabarito_tipo: "preliminar" | "definitivo";
    resposta: string | null;
    gabarito: string | null;
    correta: boolean | null;
  }[];
};

export type ResumoHoje = {
  simulado_id: string;
  status: StatusSimulado;
  total: number;
  respondidas: number;
  acertos: number | null;
  pontos: number | null;
};

export type ResumoUsuario = {
  nome: string;
  concurso: { id: string; nome: string; uf: string | null };
  cargo: { id: string; nome: string };
  pontos_totais: number;
  simulados_finalizados: number;
  questoes_respondidas: number;
  acertos: number;
  sequencia: number;
  hoje: ResumoHoje | null;
};

export type AuthState = {
  error?: string;
  message?: string;
} | null;

export type StatusQuestao = "rascunho" | "revisao" | "possivelmente_desatualizada" | "publicado";

export type QuestaoAdmin = {
  id: string;
  materia_id: string;
  assunto: string;
  banca: string;
  ano: number;
  numero: number | null;
  enunciado: string;
  texto_apoio: string | null;
  imagem_url: string | null;
  origem_url: string | null;
  gabarito_tipo: "preliminar" | "definitivo";
  correta: string | null;
  anulada: boolean;
  is_teste: boolean;
  ativo: boolean;
  criado_em: string;
  status: StatusQuestao;
  observacao_importacao: string | null;
  materia: string;
  alternativas: Alternativa[];
};

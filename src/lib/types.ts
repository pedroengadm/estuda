// Tipos espelhando os JSONs devolvidos pelas funções do banco (ver 001_schema.sql).

export type Alternativa = {
  letra: string;
  texto: string;
};

export type ExplicacaoQuestao = {
  texto: string;
  alternativas: Record<string, string>;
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
  explicacao?: ExplicacaoQuestao | null;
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
  explicacao?: ExplicacaoQuestao | null;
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

export type TipoLancamentoPontos = "simulado" | "meta" | "sprint" | "desforra";

export type LancamentoPontos = {
  id: string;
  tipo: TipoLancamentoPontos;
  pontos: number;
  dia: string;
  criadoEm: string;
  detalhe: string;
};

export type DesempenhoPeriodo = {
  inicio: string;
  fim: string;
  total: number;
  acertos: number;
  erros: number;
  percentual: number | null;
};

export type DesempenhoJanela = {
  total: number;
  acertos: number;
  erros: number;
  percentual: number | null;
};

export type DesempenhoComparativo = {
  atual: DesempenhoJanela;
  anterior: DesempenhoJanela;
  variacao_pp: number | null;
};

export type DesempenhoMateriaDetalhe = DesempenhoMateria & {
  materia_id: string;
  erros: number;
  abaixo_da_media: boolean;
};

export type DesempenhoAssunto = {
  materia_id: string;
  materia: string;
  assunto: string;
  total: number;
  acertos: number;
  erros: number;
  percentual: number;
};

export type DesempenhoRecomendacao = {
  materia_id: string;
  materia: string;
  percentual: number;
  media_geral: number;
  abaixo_da_media: boolean;
  total: number;
  acertos: number;
  erros: number;
  assunto: string | null;
  assunto_percentual: number | null;
  assunto_total: number | null;
  assunto_erros: number | null;
};

export type AnaliseDesempenho = {
  gerado_em: string;
  totais: DesempenhoJanela;
  indice_preparacao: number | null;
  minimo_questoes_indicador: number;
  semanal: DesempenhoPeriodo[];
  mensal: DesempenhoPeriodo[];
  comparativo_7d: DesempenhoComparativo;
  comparativo_30d: DesempenhoComparativo;
  materias: DesempenhoMateriaDetalhe[];
  materias_dificeis: DesempenhoMateriaDetalhe[];
  assuntos_dificeis: DesempenhoAssunto[];
  assuntos_dominados: DesempenhoAssunto[];
  recomendacoes: DesempenhoRecomendacao[];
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
    explicacao?: ExplicacaoQuestao | null;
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

export type MetaHoje = {
  respondidas: number;
  meta: number;
  percentual: number;
  batida: boolean;
  pontos_bonus: number;
  mudou_para_amanha: boolean;
};

export type OfensivaResumo = {
  atual: number;
  recorde: number;
  congelamentos: number;
  congelou_ultimo_dia: boolean;
};

export type StatusSprint = "em_andamento" | "finalizado";
export type ModoSprint = "materia_fraca" | "variado";

export type SprintResumo = {
  id: string;
  dia: string;
  status: StatusSprint;
  modo: ModoSprint;
  materia_id: string | null;
  materia: string | null;
  total: number;
  iniciado_em: string;
  finalizado_em: string | null;
};

export type SprintHoje = {
  id: string;
  status: StatusSprint;
  modo: ModoSprint;
  materia_id: string | null;
  materia: string | null;
  total: number;
  respondidas: number;
  acertos: number;
  pontos: number | null;
  iniciado_em: string;
  finalizado_em: string | null;
};

export type CadernoResumo = {
  total: number;
  refeitas_hoje: number;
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
  meta_diaria: number;
  meta_hoje: MetaHoje;
  ofensiva: OfensivaResumo;
  sprint_hoje: SprintHoje | null;
  caderno: CadernoResumo;
  desforra_hoje: DesforraHoje;
};

// Sprint: mesma questão do simulado (inclui `ordem`), com o mesmo contrato de gabarito.
export type QuestaoSprint = QuestaoSimulado;

export type SprintPayload = {
  sprint: SprintResumo;
  questoes: QuestaoSprint[];
};

export type ResultadoSprint = {
  sprint: SprintResumo;
  pontuacao: {
    pontos: number;
    acertos: number;
    total: number;
    criado_em: string | null;
  };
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
    explicacao?: ExplicacaoQuestao | null;
  }[];
};

export type TentativaCaderno = {
  resposta: string;
  correta: boolean;
  gabarito: string;
  explicacao?: ExplicacaoQuestao | null;
};

export type CadernoItem = {
  questao_id: string;
  materia_id: string;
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
  total_erros: number;
  adicionada_em: string;
  ultimo_erro_em: string;
  refeita_hoje: boolean;
  bloqueada_desforra: boolean;
  tentativa_hoje: TentativaCaderno | null;
};

export type StatusDesforra = "em_andamento" | "finalizado";

export type DesforraHoje = {
  id: string | null;
  status: StatusDesforra | null;
  total: number;
  respondidas: number;
  acertos: number;
  pontos: number | null;
  tempo_por_questao_seg: number | null;
  segundos_totais: number | null;
  expira_em: string | null;
  finalizado_em: string | null;
  encerrada_por_tempo: boolean;
  disponivel: boolean;
  elegiveis: number;
};

export type DesforraResumo = {
  id: string;
  dia: string;
  status: StatusDesforra;
  total: number;
  tempo_por_questao_seg: number;
  segundos_totais: number;
  iniciado_em: string;
  expira_em: string;
  finalizado_em: string | null;
  encerrada_por_tempo: boolean;
  respondidas?: number;
};

export type QuestaoDesforra = QuestaoSimulado;

export type DesforraPayload = {
  desforra: DesforraResumo;
  agora: string;
  questoes: QuestaoDesforra[];
};

export type ResultadoDesforra = {
  desforra: Omit<DesforraResumo, "respondidas">;
  pontuacao: {
    pontos: number;
    acertos: number;
    total: number;
    criado_em: string | null;
  };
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
    explicacao?: ExplicacaoQuestao | null;
  }[];
};

export type StatusTreinoLivre = "em_andamento" | "finalizada" | "encerrada";

export type TreinoLivreRodada = {
  id: string;
  dia: string;
  materia_id: string | null;
  materia: string | null;
  tamanho_solicitado: number;
  total: number;
  status: StatusTreinoLivre;
  iniciado_em: string;
  terminada_em: string | null;
  respondidas?: number;
};

export type TreinoLivrePayload = {
  rodada: TreinoLivreRodada;
  questoes: QuestaoSimulado[];
};

export type ResultadoTreinoLivre = {
  rodada: Omit<TreinoLivreRodada, "respondidas">;
  resultado: {
    acertos: number;
    erros: number;
    total: number;
    percentual: number;
  };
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
    explicacao?: ExplicacaoQuestao | null;
  }[];
};

export type MateriaOpcao = {
  id: string;
  nome: string;
};

export type ModoGabaritoEstudo = "a_cada" | "no_final";

export type SimuladoEstudoAberto = {
  id: string;
  respondidas: number;
  total: number;
  modo_gabarito: ModoGabaritoEstudo;
};

export type SimuladoMistoAberto = SimuladoEstudoAberto & {
  tamanho_solicitado: number;
};

export type ProvaEstudo = {
  banca: string;
  ano: number;
  total_app: number;
  total_original: number;
  incompleta: boolean;
  aberto: SimuladoEstudoAberto | null;
};

export type SimuladoEstudoLista = {
  provas: ProvaEstudo[];
  total_disponiveis: number;
  mistos_abertos: SimuladoMistoAberto[];
};

export type SimuladoEstudoResumo = {
  id: string;
  tipo: "prova" | "misto";
  banca: string | null;
  ano: number | null;
  modo_gabarito: ModoGabaritoEstudo;
  tamanho_solicitado: number | null;
  total: number;
  total_original: number | null;
  incompleta: boolean;
  status: "em_andamento" | "finalizado";
  dia: string;
  iniciado_em: string;
  finalizado_em: string | null;
  respondidas?: number;
};

export type SimuladoEstudoPayload = {
  simulado: SimuladoEstudoResumo;
  questoes: QuestaoSimulado[];
};

export type RespostaSimuladoEstudo = {
  questao: string;
  resposta: string;
  correta: boolean | null;
  gabarito: string | null;
  explicacao?: ExplicacaoQuestao | null;
};

export type ResultadoSimuladoEstudo = {
  simulado: Omit<SimuladoEstudoResumo, "respondidas">;
  resultado: {
    acertos: number;
    erros: number;
    total: number;
    percentual: number;
  };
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
    explicacao?: ExplicacaoQuestao | null;
  }[];
};

export type RespostaCaderno = CorrecaoResposta & {
  pontos: number;
};

export type RespostaMeta = {
  meta_diaria: number;
  meta_hoje: number;
  aplica_em: string;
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
  explicacao: string;
  explicacao_status: "sem_explicacao" | "rascunho" | "revisada";
  explicacao_alternativas: Record<string, string>;
  explicacao_atualizada_em: string | null;
};

export type CodigoPlano = "recruta" | "soldado" | "comando";

export type Plano = {
  id: string;
  codigo: CodigoPlano;
  nome: string;
  descricao: string | null;
  ordem: number;
  ativo: boolean;
  atualizado_em?: string;
};

export type MeuPlano = {
  plano_id: string;
  codigo: CodigoPlano;
  nome: string;
  valido_ate: string | null;
  expirado: boolean;
  plano_contratado_nome: string | null;
  origem: "padrao" | "manual" | "mercadopago";
};

export type MaterialAluno = {
  id: string;
  concurso_id: string;
  categoria: "provas" | "modulos" | "editais" | "outros";
  modulo: string | null;
  titulo: string;
  descricao: string | null;
  ordem: number;
  liberado: boolean;
  planos: string[];
  arquivo_nome_original: string | null;
  arquivo_tamanho_bytes: number | null;
};

export type MaterialAdmin = {
  id: string;
  concurso_id: string;
  concurso_nome: string;
  categoria: "provas" | "modulos" | "editais" | "outros";
  modulo: string | null;
  titulo: string;
  descricao: string | null;
  ordem: number;
  status: "despublicado" | "publicado";
  arquivo_nome_original: string;
  arquivo_mime: "application/pdf";
  arquivo_tamanho_bytes: number;
  arquivo_validado_em: string | null;
  publicado_em: string | null;
  criado_em: string;
  atualizado_em: string;
  planos: { id: string; codigo: CodigoPlano; nome: string }[];
};

export type AlunoAdmin = {
  id: string;
  nome: string;
  email: string | null;
  concurso_id: string;
  concurso_nome: string;
  plano_id: string;
  plano_codigo: CodigoPlano;
  plano_nome: string;
  valido_ate: string | null;
  origem: "padrao" | "manual" | "mercadopago";
  situacao: "gratuito" | "vencido" | "ativo";
  plano_efetivo_codigo: CodigoPlano;
  plano_efetivo_nome: string;
};

export type ResultadoAcaoAdmin =
  | { ok: true; message: string }
  | { ok: false; error: string };

export type UsoStorage =
  | { ok: true; bytes: number; arquivos: number; limiteBytes: number }
  | { ok: false; erro: string };

export type SugestaoAdmin = {
  id: string;
  user_id: string;
  nome: string;
  data: string;
  criado_em: string;
  tipo: string;
  texto: string;
  status: string;
  atualizado_em: string;
};

import type { DesempenhoPeriodo, DesempenhoRecomendacao } from "./types";

const MESES_CURTOS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

const MESES_LONGOS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

export type TipoPeriodo = "semanal" | "mensal";

/** "2026-12-28" -> "28/12" (semanal) ou "dez/26" (mensal). */
export function rotuloPeriodoCurto(inicio: string, tipo: TipoPeriodo): string {
  const [ano, mes, dia] = inicio.split("-").map(Number);
  if (!ano || !mes || !dia) return inicio;
  if (tipo === "semanal") {
    return `${String(dia).padStart(2, "0")}/${String(mes).padStart(2, "0")}`;
  }
  return `${MESES_CURTOS[mes - 1]}/${String(ano).slice(2)}`;
}

export function descreverPeriodo(periodo: DesempenhoPeriodo, tipo: TipoPeriodo): string {
  const [anoI, mesI, diaI] = periodo.inicio.split("-").map(Number);
  if (!anoI || !mesI || !diaI) return periodo.inicio;
  if (tipo === "semanal") {
    const [, mesF, diaF] = periodo.fim.split("-").map(Number);
    return `${String(diaI).padStart(2, "0")}/${String(mesI).padStart(2, "0")} a ${String(diaF ?? diaI).padStart(2, "0")}/${String(mesF ?? mesI).padStart(2, "0")}`;
  }
  return `${MESES_LONGOS[mesI - 1]} de ${anoI}`;
}

/** Texto curto e objetivo para a recomendação automática. */
export function mensagemRecomendacao(rec: DesempenhoRecomendacao): string {
  const situacao = rec.abaixo_da_media
    ? `Seu desempenho em ${rec.materia} está em ${rec.percentual}%, abaixo da sua média geral (${rec.media_geral}%).`
    : `${rec.materia} também pede atenção: seu aproveitamento é de ${rec.percentual}%.`;
  const acao = rec.assunto
    ? `Recomendamos revisar ${rec.assunto} e resolver mais questões no Treino livre.`
    : "Recomendamos reforçar os erros no Caderno e resolver mais questões no Treino livre.";
  return `${situacao} ${acao}`;
}

export type NivelPreparacao = {
  rotulo: string;
  descricao: string;
  classeTexto: string;
  classeFundo: string;
  classeBarra: string;
};

/** Faixas do indicador de preparação (estimativa interna, não previsão). */
export function nivelPreparacao(indice: number): NivelPreparacao {
  if (indice < 40) {
    return {
      rotulo: "Base em construção",
      descricao: "Priorize as disciplinas com menor aproveitamento e revise os erros.",
      classeTexto: "text-rose-700",
      classeFundo: "bg-rose-50",
      classeBarra: "bg-rose-500",
    };
  }
  if (indice < 60) {
    return {
      rotulo: "Em evolução",
      descricao: "Você já tem base; foque nos assuntos que mais aparecem nos erros.",
      classeTexto: "text-amber-800",
      classeFundo: "bg-amber-50",
      classeBarra: "bg-amber-500",
    };
  }
  if (indice < 75) {
    return {
      rotulo: "Rumo certo",
      descricao: "Mantenha a constância e ataque os pontos de atenção antes da prova.",
      classeTexto: "text-[#7d5c12]",
      classeFundo: "bg-[#f3ead6]",
      classeBarra: "bg-[#a77b18]",
    };
  }
  return {
    rotulo: "Consistente",
    descricao: "Bom aproveitamento geral; preserve a rotina e revise os erros pontuais.",
    classeTexto: "text-emerald-800",
    classeFundo: "bg-emerald-50",
    classeBarra: "bg-emerald-600",
  };
}

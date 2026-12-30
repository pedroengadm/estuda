export const TIPOS_SUGESTAO = [
  { valor: "sugestao", rotulo: "Sugestão" },
  { valor: "erro_questao", rotulo: "Erro em questão" },
  { valor: "problema_app", rotulo: "Problema no app" },
  { valor: "outro", rotulo: "Outro" },
] as const;

export const STATUS_SUGESTAO = [
  { valor: "nova", rotulo: "Nova" },
  { valor: "planejada", rotulo: "Planejada" },
  { valor: "feita", rotulo: "Feita" },
] as const;

export type TipoSugestao = (typeof TIPOS_SUGESTAO)[number]["valor"];
export type StatusSugestao = (typeof STATUS_SUGESTAO)[number]["valor"];

export function rotuloTipoSugestao(tipo: string): string {
  return TIPOS_SUGESTAO.find((t) => t.valor === tipo)?.rotulo ?? tipo;
}

export function rotuloStatusSugestao(status: string): string {
  return STATUS_SUGESTAO.find((s) => s.valor === status)?.rotulo ?? status;
}

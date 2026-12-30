import type { StatusQuestao } from "./types";

export const STATUS_QUESTAO: StatusQuestao[] = [
  "rascunho",
  "revisao",
  "possivelmente_desatualizada",
  "publicado",
];

export const ROTULO_STATUS: Record<StatusQuestao, string> = {
  rascunho: "Rascunho",
  revisao: "Em revisão",
  possivelmente_desatualizada: "Possivelmente desatualizada",
  publicado: "Publicada",
};

export const CLASSE_STATUS: Record<StatusQuestao, string> = {
  rascunho: "bg-slate-100 text-slate-700 ring-slate-200",
  revisao: "bg-amber-50 text-amber-800 ring-amber-200",
  possivelmente_desatualizada: "bg-orange-50 text-orange-800 ring-orange-200",
  publicado: "bg-emerald-50 text-emerald-800 ring-emerald-200",
};

export function rotuloStatus(status: string): string {
  return ROTULO_STATUS[status as StatusQuestao] ?? status;
}

export function classeStatus(status: string): string {
  return CLASSE_STATUS[status as StatusQuestao] ?? "bg-slate-100 text-slate-700 ring-slate-200";
}

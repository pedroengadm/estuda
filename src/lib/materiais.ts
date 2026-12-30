// Constantes e validações puras de materiais/PDF (usáveis em cliente e servidor).

export const BUCKET_MATERIAIS = "materiais";
export const LIMITE_PDF_BYTES = 20 * 1024 * 1024;
export const TTL_LINK_MATERIAL_SEGUNDOS = 60;
export const LIMITE_STORAGE_FREE_BYTES = 1024 * 1024 * 1024;

export const CATEGORIAS_MATERIAIS = [
  { valor: "provas", rotulo: "Provas" },
  { valor: "modulos", rotulo: "Módulos de estudo" },
  { valor: "editais", rotulo: "Editais" },
  { valor: "outros", rotulo: "Outros" },
] as const;

export type CategoriaMaterial = (typeof CATEGORIAS_MATERIAIS)[number]["valor"];

export function rotuloCategoria(categoria: string): string {
  return CATEGORIAS_MATERIAIS.find((c) => c.valor === categoria)?.rotulo ?? categoria;
}

export function formatarBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 MB";
  const mb = bytes / (1024 * 1024);
  if (mb >= 1024) return `${(mb / 1024).toFixed(2).replace(".", ",")} GB`;
  if (mb >= 10) return `${Math.round(mb)} MB`;
  return `${mb.toFixed(1).replace(".", ",")} MB`;
}

/** Confere a assinatura inicial do PDF: os 5 primeiros bytes precisam ser %PDF-. */
export function assinaturaPdfValida(bytes: Uint8Array): boolean {
  const esperado = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-
  if (bytes.length < esperado.length) return false;
  return esperado.every((b, i) => bytes[i] === b);
}

export function nomeParecePdf(nome: string): boolean {
  return /\.pdf$/i.test(nome.trim());
}

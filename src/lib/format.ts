export const PONTOS_POR_ACERTO = 10;
export const PONTOS_DESFORRA_POR_ACERTO = 6;

/** Segundos -> "m:ss" para contagens regressivas. */
export function formatarTempo(segundos: number): string {
  const total = Math.max(0, Math.floor(segundos));
  const minutos = Math.floor(total / 60);
  const resto = total % 60;
  return `${minutos}:${String(resto).padStart(2, "0")}`;
}

export function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] ?? nome;
}

export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

/** "2026-12-29" -> "29 de dezembro de 2026" (meio-dia evita troca de dia por fuso). */
export function formatarDia(dia: string): string {
  const data = new Date(`${dia}T12:00:00`);
  if (Number.isNaN(data.getTime())) return dia;
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "long", year: "numeric" }).format(data);
}

export function plural(n: number, singular: string, pluralForma: string): string {
  return `${n} ${n === 1 ? singular : pluralForma}`;
}

export function corDaBarra(percentual: number): string {
  if (percentual >= 70) return "bg-emerald-500";
  if (percentual >= 50) return "bg-amber-500";
  return "bg-rose-500";
}

export function textoDaBarra(percentual: number): string {
  if (percentual >= 70) return "text-emerald-600";
  if (percentual >= 50) return "text-amber-600";
  return "text-rose-600";
}

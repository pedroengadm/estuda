// Tradução das mensagens de erro do Postgres/PostgREST para textos amigáveis.
// Módulo neutro (sem "server-only"): usado em Server Components e no navegador.

export function mensagemDeErro(
  error: { message?: string } | null | undefined,
  padrao = "Algo deu errado. Tente novamente.",
): string {
  const msg = error?.message ?? "";
  const texto = msg.replace(/^.*?:\s*/, "").trim(); // remove prefixo do PostgREST quando houver
  const mapa: [RegExp, string][] = [
    [/não autenticado/i, "Sua sessão expirou. Entre novamente."],
    [/perfil não encontrado/i, "Perfil não encontrado. Saia e entre novamente."],
    [/já foi finalizado/i, "Este simulado já foi finalizado."],
    [/já foi respondida/i, "Esta questão já foi respondida."],
    [/sem resposta/i, "Ainda há questões sem resposta."],
    [/alternativa inválida/i, "Alternativa inválida."],
    [/questões ativas suficientes/i, "Ainda não há questões suficientes cadastradas para montar o simulado."],
    [/não encontrad[oa]/i, "Registro não encontrado."],
  ];
  for (const [regex, traducao] of mapa) {
    if (regex.test(msg)) return traducao;
  }
  return texto || padrao;
}

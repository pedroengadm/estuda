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
    [/sprint já foi finalizado/i, "Este sprint já foi finalizado."],
    [/já foi finalizado/i, "Este simulado já foi finalizado."],
    [/sprint não está mais disponível/i, "Este sprint não está mais disponível."],
    [/questão não está mais disponível/i, "Esta questão não está mais disponível."],
    [/já foi respondida/i, "Esta questão já foi respondida."],
    [/já foi refeita hoje/i, "Esta questão do caderno já foi refeita hoje. Volte amanhã."],
    [/não encontrada no seu caderno/i, "Questão não encontrada no seu caderno."],
    [/sem resposta/i, "Ainda há questões sem resposta."],
    [/alternativa inválida/i, "Alternativa inválida."],
    [
      /não há questões publicadas suficientes/i,
      "Ainda não há questões publicadas suficientes para montar o sprint de hoje.",
    ],
    [/questões ativas suficientes/i, "Ainda não há questões suficientes cadastradas para montar o simulado."],
    [/entre 5 e 100/i, "A meta diária deve estar entre 5 e 100 questões."],
    [/sprint não encontrado/i, "Sprint não encontrado."],
    [/não encontrad[oa]/i, "Registro não encontrado."],
  ];
  for (const [regex, traducao] of mapa) {
    if (regex.test(msg)) return traducao;
  }
  return texto || padrao;
}

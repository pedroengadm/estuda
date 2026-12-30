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
    [/limite de 5 sugestões/i, "Você já enviou 5 sugestões hoje. Volte amanhã."],
    [/tipo de sugestão inválido/i, "Escolha um tipo de sugestão válido."],
    [/texto deve ter entre 1 e 1000/i, "O texto deve ter entre 1 e 1000 caracteres."],
    [/sugestão não encontrada/i, "Sugestão não encontrada."],
    [/tamanho do treino livre inválido/i, "Escolha uma rodada de 10, 20 ou 30 questões."],
    [/matéria inválida/i, "Matéria inválida."],
    [/já tem um treino livre em andamento/i, "Você já tem um treino livre em andamento. Continue ou encerre para começar outro."],
    [/não há questões reais publicadas suficientes/i, "Não há questões reais publicadas suficientes para essa escolha."],
    [/treino livre já foi finalizado/i, "Este treino livre já foi finalizado."],
    [/treino livre foi encerrado sem conclusão/i, "Este treino livre foi encerrado sem conclusão."],
    [/treino livre foi encerrado/i, "Este treino livre foi encerrado."],
    [/treino livre ainda está em andamento/i, "O treino livre ainda está em andamento."],
    [/nenhum treino livre em andamento/i, "Nenhum treino livre em andamento."],
    [/questão do treino livre não encontrada/i, "Questão do treino livre não encontrada."],
    [/treino livre não encontrado/i, "Treino livre não encontrado."],
    [/modo de gabarito inválido/i, "Escolha quando deseja ver o gabarito."],
    [/prova inválida/i, "Prova inválida."],
    [/não há questões publicadas desta prova/i, "Não há questões publicadas desta prova para o seu concurso."],
    [/tamanho do simulado misto inválido/i, "Escolha um simulado misto de 20, 40 ou 60 questões."],
    [/não há questões reais publicadas suficientes para o simulado misto/i, "Não há questões reais publicadas suficientes para o simulado misto."],
    [/questão do simulado não encontrada/i, "Questão do simulado não encontrada."],
    [/simulado não encontrado/i, "Simulado não encontrado."],
    [/desforra já foi finalizada/i, "Esta Desforra já foi finalizada."],
    [/tempo da desforra esgotou/i, "O tempo da Desforra esgotou."],
    [/desforra em andamento/i, "Esta questão está em uma Desforra em andamento e não pode ser refeita no Caderno agora."],
    [/desforra ainda está em andamento/i, "A Desforra ainda está em andamento."],
    [/finalize o simulado/i, "Finalize o simulado de hoje antes de iniciar a Desforra."],
    [/não há questões erradas do simulado/i, "Não há questões erradas do simulado de hoje disponíveis para a Desforra."],
    [/tempo da prova não configurado/i, "O tempo da prova ainda não foi configurado para este concurso."],
    [/sprint já foi finalizado/i, "Este desafio rápido já foi finalizado."],
    [/já foi finalizado/i, "Este simulado já foi finalizado."],
    [/sprint não está mais disponível/i, "Este desafio rápido não está mais disponível."],
    [/questão não está mais disponível/i, "Esta questão não está mais disponível."],
    [/já foi respondida/i, "Esta questão já foi respondida."],
    [/já foi refeita hoje/i, "Esta questão do caderno já foi refeita hoje. Volte amanhã."],
    [/não encontrada no seu caderno/i, "Questão não encontrada no seu caderno."],
    [/sem resposta/i, "Ainda há questões sem resposta."],
    [/alternativa inválida/i, "Alternativa inválida."],
    [
      /não há questões publicadas suficientes/i,
      "Ainda não há questões publicadas suficientes para montar o desafio rápido de hoje.",
    ],
    [/questões ativas suficientes/i, "Ainda não há questões suficientes cadastradas para montar o simulado."],
    [/entre 5 e 100/i, "A meta diária deve estar entre 5 e 100 questões."],
    [/questão do sprint não encontrada/i, "Questão do desafio rápido não encontrada."],
    [/sprint não encontrado/i, "Desafio rápido não encontrado."],
    [/não encontrad[oa]/i, "Registro não encontrado."],
  ];
  for (const [regex, traducao] of mapa) {
    if (regex.test(msg)) return traducao;
  }
  return texto || padrao;
}

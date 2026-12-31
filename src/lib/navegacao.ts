const ROTAS_INTERNAS = [
  "/hoje",
  "/mais",
  "/desempenho",
  "/perfil",
  "/caderno",
  "/sprint",
  "/materiais",
  "/simulado",
  "/treino-livre",
  "/desforra",
  "/admin",
];

const ROTULOS_RETORNO: [string, string][] = [
  ["/mais/simulados", "Simulados"],
  ["/mais/estudo-complementar", "Estudo complementar"],
  ["/mais/raio-x", "Raio-X"],
  ["/mais/sugestoes", "Sugestões"],
  ["/mais/pontos", "Meus pontos"],
  ["/mais", "Mais"],
  ["/hoje", "Hoje"],
  ["/desempenho", "Desempenho"],
  ["/perfil", "Perfil"],
  ["/caderno", "Caderno"],
  ["/sprint", "Desafio"],
  ["/materiais", "Materiais"],
  ["/simulado", "Simulado"],
  ["/treino-livre", "Treino livre"],
  ["/desforra", "Desforra"],
  ["/admin", "Admin"],
];

/** Aceita apenas rotas internas conhecidas; qualquer outro valor cai no padrão. */
export function normalizarRotaRetorno(
  valor: string | string[] | undefined,
  padrao = "/mais",
): string {
  const candidato = (Array.isArray(valor) ? valor[0] : valor)?.trim();
  if (!candidato || !candidato.startsWith("/") || candidato.startsWith("//")) return padrao;
  if (candidato.includes("\\") || candidato.includes("://") || candidato.includes("..")) {
    return padrao;
  }
  const permitida = ROTAS_INTERNAS.some(
    (rota) => candidato === rota || candidato.startsWith(`${rota}/`),
  );
  return permitida ? candidato : padrao;
}

export function rotuloRotaRetorno(rota: string): string {
  const encontrada = ROTULOS_RETORNO.find(
    ([prefixo]) => rota === prefixo || rota.startsWith(`${prefixo}/`),
  );
  return encontrada?.[1] ?? "Voltar";
}

export function montarUrlComRetorno(destino: string, origem?: string | null): string {
  if (!origem || origem === destino || origem.startsWith(`${destino}/`)) return destino;
  return `${destino}?voltar=${encodeURIComponent(origem)}`;
}

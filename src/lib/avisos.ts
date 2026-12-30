import type { ResumoUsuario } from "./types";

export type TomAviso = "amarelo" | "vermelho" | "verde" | "neutro";

export type Aviso = {
  id: string;
  titulo: string;
  descricao: string;
  href: string;
  tom: TomAviso;
  pendente: boolean;
};

/**
 * Monta os avisos de hoje a partir do resumo real do usuário.
 * Não há persistência de "lido": o sino mostra apenas o que ainda pede ação.
 */
export function montarAvisos(resumo: ResumoUsuario): Aviso[] {
  const avisos: Aviso[] = [];
  const { hoje, meta_hoje: meta, ofensiva, sprint_hoje: sprint, caderno, desforra_hoje: desforra } =
    resumo;

  if (hoje?.status === "em_andamento") {
    avisos.push({
      id: "simulado-andamento",
      titulo: "Simulado de hoje em andamento",
      descricao: `${hoje.respondidas} de ${hoje.total} questões respondidas. Continue de onde parou.`,
      href: "/simulado",
      tom: "amarelo",
      pendente: true,
    });
  } else if (!hoje) {
    avisos.push({
      id: "simulado-disponivel",
      titulo: "Simulado de hoje disponível",
      descricao: "10 questões para manter o ritmo e somar pontos.",
      href: "/simulado",
      tom: "amarelo",
      pendente: true,
    });
  }

  const restantesCaderno = Math.max(
    0,
    caderno.total - Math.min(caderno.total, caderno.refeitas_hoje),
  );
  if (restantesCaderno > 0) {
    avisos.push({
      id: "caderno-pendente",
      titulo: "Revisar erros no Caderno",
      descricao: `${restantesCaderno} ${restantesCaderno === 1 ? "questão para revisar" : "questões para revisar"} hoje.`,
      href: "/caderno",
      tom: "vermelho",
      pendente: true,
    });
  }

  if (desforra.status === "em_andamento") {
    avisos.push({
      id: "desforra-andamento",
      titulo: "Desforra em andamento",
      descricao: `${desforra.respondidas} de ${desforra.total} questões respondidas. O prazo está correndo.`,
      href: "/desforra",
      tom: "amarelo",
      pendente: true,
    });
  } else if (desforra.disponivel) {
    avisos.push({
      id: "desforra-disponivel",
      titulo: "Desforra disponível",
      descricao: "Refaça até 5 erradas do simulado de hoje e recupere pontos.",
      href: "/desforra",
      tom: "amarelo",
      pendente: true,
    });
  }

  if (sprint?.status === "em_andamento") {
    avisos.push({
      id: "desafio-andamento",
      titulo: "Desafio rápido em andamento",
      descricao: `${sprint.respondidas} de ${sprint.total} questões respondidas.`,
      href: "/sprint",
      tom: "amarelo",
      pendente: true,
    });
  } else if (!sprint) {
    avisos.push({
      id: "desafio-disponivel",
      titulo: "Desafio rápido de hoje",
      descricao: "5 questões para o intervalo.",
      href: "/sprint",
      tom: "neutro",
      pendente: true,
    });
  }

  if (!meta.batida) {
    const faltam = Math.max(0, meta.meta - meta.respondidas);
    avisos.push({
      id: "meta-pendente",
      titulo: `Faltam ${faltam} ${faltam === 1 ? "questão" : "questões"} para a meta`,
      descricao: `Você já respondeu ${meta.respondidas} de ${meta.meta} hoje.`,
      href: "/hoje",
      tom: "amarelo",
      pendente: true,
    });
  }

  if (avisos.length === 0) {
    avisos.push({
      id: "tudo-em-dia",
      titulo: "Tudo em dia por aqui",
      descricao: `Você concluiu as atividades principais de hoje e está com ${ofensiva.atual} ${ofensiva.atual === 1 ? "dia" : "dias"} de ofensiva.`,
      href: "/desempenho",
      tom: "verde",
      pendente: false,
    });
  }

  return avisos;
}

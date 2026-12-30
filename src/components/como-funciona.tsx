"use client";

import { useRef } from "react";
import { IconeAjuda, IconeX } from "./icons";

const REGRAS: { titulo: string; texto: (pontosBonus: number) => string }[] = [
  {
    titulo: "Meta diária",
    texto: () =>
      "Contam questões distintas respondidas no simulado, no desafio rápido e no caderno. Cada questão conta uma vez por dia.",
  },
  {
    titulo: "Bônus da meta",
    texto: (pontosBonus) =>
      `Ao bater a meta do dia, você garante a ofensiva e recebe +${pontosBonus} pontos de bônus uma única vez. A nova meta escolhida passa a valer a partir de amanhã; hoje continua valendo a meta atual.`,
  },
  {
    titulo: "Ofensiva",
    texto: () =>
      "Bata a meta de um dia para somar +1 dia. Você ganha +1 congelamento a cada 7 dias seguidos de meta, com teto de 2. Cada congelamento cobre automaticamente um dia sem meta, sem somar dia. Um dia congelado mantém a ofensiva, mas não conta como dia seguido.",
  },
  {
    titulo: "Simulado",
    texto: () =>
      "Um por dia, com 10 questões sorteadas do seu concurso, correção na hora e 10 pontos por acerto. Pode pausar e continuar de onde parou, sem repetir questões.",
  },
  {
    titulo: "Desafio rápido",
    texto: () =>
      "Um por dia, com 5 questões da sua matéria mais fraca, correção na hora e 10 pontos por acerto. Sem histórico suficiente, o sorteio mistura matérias.",
  },
  {
    titulo: "Caderno de erros",
    texto: () =>
      "As questões que você errar nos simulados e desafios rápidos aparecem aqui para refazer. Cada questão pode ser refeita 1 vez por dia e conta para a meta, sem pontos no caderno comum. Se você refizer primeiro no Caderno, a questão não entra na Desforra de hoje e não vale pontos na Desforra.",
  },
  {
    titulo: "Desforra",
    texto: () =>
      "Opcional, depois do simulado de hoje: até 5 questões erradas que ainda não foram refeitas no Caderno. Prazo único calculado pelo tempo médio da prova real do seu concurso por questão, 6 pontos por acerto (máximo 30 por dia). Erro ou tempo esgotado não tiram pontos nem ofensiva. O acerto conta como recuperação no Caderno, sem contar de novo na meta. Questões em uma Desforra em andamento ficam bloqueadas no Caderno.",
  },
];

/** Botão com as regras da tela Hoje em um diálogo acessível. */
export function ComoFunciona({ pontosBonus }: { pontosBonus: number }) {
  const dialogoRef = useRef<HTMLDialogElement>(null);

  function abrir() {
    dialogoRef.current?.showModal();
  }

  function fechar() {
    dialogoRef.current?.close();
  }

  return (
    <>
      <button
        type="button"
        onClick={abrir}
        aria-haspopup="dialog"
        className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/10 bg-white/5 px-5 text-sm font-semibold text-[#d7deea] transition hover:border-[#ffd21f]/50 hover:text-[#ffd21f] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f]"
      >
        <IconeAjuda className="h-4 w-4" />
        Como funciona
      </button>

      <dialog
        ref={dialogoRef}
        aria-labelledby="titulo-como-funciona"
        onClick={(evento) => {
          if (evento.target === evento.currentTarget) fechar();
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-[400px] rounded-3xl border border-white/10 bg-[#0b1628] p-0 text-[#f7f9fc] shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm"
      >
        <div className="max-h-[85dvh] overscroll-contain overflow-y-auto p-5">
          <div className="flex items-start justify-between gap-3">
            <h2
              id="titulo-como-funciona"
              className="text-lg font-extrabold tracking-tight text-white"
            >
              Como funciona
            </h2>
            <button
              type="button"
              onClick={fechar}
              aria-label="Fechar"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 text-[#cbd5e1] transition hover:bg-white/15 hover:text-white active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f]"
            >
              <IconeX className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 space-y-4">
            {REGRAS.map((regra) => (
              <section key={regra.titulo}>
                <h3 className="text-sm font-bold text-white">{regra.titulo}</h3>
                <p className="mt-1 text-sm leading-relaxed text-[#aebcd0]">
                  {regra.texto(pontosBonus)}
                </p>
              </section>
            ))}
          </div>
        </div>
      </dialog>
    </>
  );
}

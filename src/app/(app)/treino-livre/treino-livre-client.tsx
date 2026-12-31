"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  IconeSetaDireita,
  IconeSetaEsquerda,
  IconeSpinner,
  IconeX,
} from "@/components/icons";
import { ProgressoQuestao, QuestaoLeitura } from "@/components/questao-leitura";
import {
  BOTAO_CONCLUIR,
  BOTAO_PRIMARIO,
  BOTAO_SECUNDARIO,
  BOTAO_SUAVE,
} from "@/components/ui";
import { mensagemDeErro } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";
import type {
  CorrecaoResposta,
  MateriaOpcao,
  TreinoLivrePayload,
} from "@/lib/types";

type EstadoTela = "carregando" | "erro" | "config" | "rodada";
type TamanhoRodada = 10 | 20 | 30;

type ResultadoAberto =
  | { ok: true; payload: TreinoLivrePayload | null }
  | { ok: false; erro: string };

async function buscarRodadaAberta(): Promise<ResultadoAberto> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("treino_livre_aberto");

  if (error) {
    return {
      ok: false,
      erro: mensagemDeErro(error, "Não foi possível carregar o treino livre."),
    };
  }

  if (data === null || data === undefined) return { ok: true, payload: null };

  const p = data as unknown as TreinoLivrePayload;
  if (!p?.rodada?.id || !Array.isArray(p.questoes) || p.questoes.length === 0) {
    return { ok: false, erro: "Não foi possível carregar o treino livre." };
  }
  return { ok: true, payload: p };
}

const CLASSE_OPCAO =
  "min-h-11 rounded-2xl border px-3 py-2.5 text-sm font-bold leading-tight transition active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a77b18] disabled:cursor-not-allowed disabled:opacity-60";

function classeOpcao(ativo: boolean): string {
  return `${CLASSE_OPCAO} ${
    ativo
      ? "border-[#08101f] bg-[#08101f] text-[#e4b94f]"
      : "border-[#e6ddcb] bg-[#f7f2e8] text-[#0b1220] hover:border-[#c79a2e]"
  }`;
}

export function TreinoLivreClient({ materias }: { materias: MateriaOpcao[] }) {
  const router = useRouter();
  const [estado, setEstado] = useState<EstadoTela>("carregando");
  const [erroCarga, setErroCarga] = useState("");
  const [payload, setPayload] = useState<TreinoLivrePayload | null>(null);
  const [indice, setIndice] = useState(0);

  const [materiaSelecionada, setMateriaSelecionada] = useState<string>("variado");
  const [tamanho, setTamanho] = useState<TamanhoRodada>(10);
  const [disponiveis, setDisponiveis] = useState<number | null>(null);
  const [erroDisponiveis, setErroDisponiveis] = useState("");
  const [versaoDisponibilidade, setVersaoDisponibilidade] = useState(0);
  const [iniciando, setIniciando] = useState(false);
  const [erroInicio, setErroInicio] = useState("");

  const [enviando, setEnviando] = useState(false);
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const [erroResposta, setErroResposta] = useState("");
  const [finalizando, setFinalizando] = useState(false);
  const [erroFinalizar, setErroFinalizar] = useState("");
  const [confirmarEncerrar, setConfirmarEncerrar] = useState(false);
  const [encerrando, setEncerrando] = useState(false);
  const [erroEncerrar, setErroEncerrar] = useState("");

  const aplicarPayload = useCallback((p: TreinoLivrePayload) => {
    const primeiroEmAberto = p.questoes.findIndex((q) => q.resposta === null);
    setPayload(p);
    setIndice(primeiroEmAberto === -1 ? p.questoes.length - 1 : primeiroEmAberto);
    setEscolhida(null);
    setErroResposta("");
    setErroFinalizar("");
    setErroInicio("");
    setErroEncerrar("");
    setConfirmarEncerrar(false);
    setEstado("rodada");
  }, []);

  useEffect(() => {
    let ativo = true;
    void buscarRodadaAberta().then((r) => {
      if (!ativo) return;
      if (!r.ok) {
        setErroCarga(r.erro);
        setEstado("erro");
        return;
      }
      if (r.payload) {
        aplicarPayload(r.payload);
        return;
      }
      setErroCarga("");
      setEstado("config");
    });
    return () => {
      ativo = false;
    };
  }, [aplicarPayload]);

  useEffect(() => {
    if (estado !== "config") return;
    let ativo = true;
    const supabase = createClient();
    const materiaId = materiaSelecionada === "variado" ? null : materiaSelecionada;

    void supabase
      .rpc("treino_livre_disponiveis", { p_materia_id: materiaId })
      .then((resposta: { data: unknown; error: { message?: string } | null }) => {
        if (!ativo) return;
        const { data, error } = resposta;
        if (error) {
          setDisponiveis(null);
          setErroDisponiveis(
            mensagemDeErro(error, "Não foi possível verificar as questões disponíveis."),
          );
        } else {
          setDisponiveis(Number(data ?? 0));
          setErroDisponiveis("");
        }
      });

    return () => {
      ativo = false;
    };
  }, [estado, materiaSelecionada, versaoDisponibilidade]);

  useEffect(() => {
    if (estado === "rodada") window.scrollTo({ top: 0 });
  }, [estado, indice]);

  const tentarNovamente = () => {
    setErroCarga("");
    setEstado("carregando");
    void buscarRodadaAberta().then((r) => {
      if (!r.ok) {
        setErroCarga(r.erro);
        setEstado("erro");
        return;
      }
      if (r.payload) {
        aplicarPayload(r.payload);
      } else {
        setEstado("config");
      }
    });
  };

  function escolherMateria(id: string) {
    if (iniciando) return;
    setMateriaSelecionada(id);
    setDisponiveis(null);
    setErroDisponiveis("");
    setVersaoDisponibilidade((v) => v + 1);
  }

  async function iniciar() {
    if (iniciando || disponiveis === null || disponiveis < 1) return;
    setErroInicio("");
    setIniciando(true);

    const supabase = createClient();
    const { data, error } = await supabase.rpc("iniciar_treino_livre", {
      p_materia_id: materiaSelecionada === "variado" ? null : materiaSelecionada,
      p_tamanho: tamanho,
    });
    setIniciando(false);

    if (error) {
      if (/j[aá] tem um treino livre em andamento/i.test(error.message ?? "")) {
        const aberta = await buscarRodadaAberta();
        if (aberta.ok && aberta.payload) {
          aplicarPayload(aberta.payload);
          return;
        }
      }
      setErroInicio(
        mensagemDeErro(error, "Não foi possível iniciar o treino livre."),
      );
      return;
    }

    const p = data as unknown as TreinoLivrePayload | null;
    if (!p?.rodada?.id || !Array.isArray(p.questoes) || p.questoes.length === 0) {
      setErroInicio("Não foi possível iniciar o treino livre.");
      return;
    }
    aplicarPayload(p);
  }

  const total = payload?.questoes.length ?? 0;
  const respondidas = payload?.questoes.filter((q) => q.resposta !== null).length ?? 0;
  const questao = payload?.questoes[indice] ?? null;
  const todasRespondidas = total > 0 && respondidas === total;

  async function responder(letra: string) {
    if (!questao || enviando || questao.resposta !== null) return;

    setEscolhida(letra);
    setErroResposta("");
    setEnviando(true);

    const supabase = createClient();
    const { data, error } = await supabase.rpc("responder_treino_livre", {
      p_treino_questao_id: questao.id,
      p_resposta: letra,
    });
    setEnviando(false);

    if (error) {
      setEscolhida(null);
      setErroResposta(
        mensagemDeErro(error, "Não foi possível registrar sua resposta."),
      );
      return;
    }

    const r = data as unknown as CorrecaoResposta;
    setPayload((atual) => {
      if (!atual) return atual;
      return {
        ...atual,
        questoes: atual.questoes.map((q) =>
          q.id === questao.id
            ? {
                ...q,
                resposta: r.resposta,
                correta: r.correta,
                gabarito: r.gabarito,
                explicacao: r.explicacao ?? null,
              }
            : q,
        ),
      };
    });
    setEscolhida(null);
  }

  function avancar() {
    setErroFinalizar("");
    if (indice < total - 1) {
      setIndice(indice + 1);
      return;
    }
    const pendente = payload?.questoes.findIndex((q) => q.resposta === null) ?? -1;
    if (pendente >= 0) setIndice(pendente);
  }

  async function finalizar() {
    if (!payload || finalizando) return;
    setErroFinalizar("");
    setFinalizando(true);

    const supabase = createClient();
    const { error } = await supabase.rpc("finalizar_treino_livre", {
      p_rodada_id: payload.rodada.id,
    });

    if (error) {
      setFinalizando(false);
      setErroFinalizar(
        mensagemDeErro(error, "Não foi possível finalizar o treino livre."),
      );
      return;
    }

    router.push(`/treino-livre/resultado?rodada=${payload.rodada.id}`);
    router.refresh();
  }

  async function encerrar() {
    if (encerrando) return;
    setErroEncerrar("");
    setEncerrando(true);

    const supabase = createClient();
    const { error } = await supabase.rpc("encerrar_treino_livre");
    setEncerrando(false);

    if (error) {
      setErroEncerrar(
        mensagemDeErro(error, "Não foi possível encerrar o treino livre."),
      );
      return;
    }

    setPayload(null);
    setConfirmarEncerrar(false);
    setDisponiveis(null);
    setErroInicio("");
    setVersaoDisponibilidade((v) => v + 1);
    setEstado("config");
    router.refresh();
  }

  // ------------------------------------------------------------------ carregando
  if (estado === "carregando") {
    return (
      <div className="flex min-h-[50dvh] flex-col items-center justify-center gap-3 text-center">
        <IconeSpinner className="h-8 w-8 text-[#a77b18]" />
        <p className="text-base font-semibold text-[#0b1220]">Carregando treino livre...</p>
        <p className="text-sm text-[#667085]">Verificando se há uma rodada em andamento.</p>
      </div>
    );
  }

  // ------------------------------------------------------------------ erro
  if (estado === "erro") {
    return (
      <div className="animate-fade-up rounded-[28px] bg-[#fffdf8] p-6 text-center shadow-sm shadow-slate-200/60">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-rose-50 text-rose-700">
          <IconeX className="h-6 w-6" />
        </span>
        <h1 className="mt-3 text-lg font-bold text-[#0b1220]">
          Não foi possível carregar o treino livre
        </h1>
        <p className="mt-2 text-sm text-[#4f5b6e]">
          {erroCarga || "Algo deu errado. Tente novamente."}
        </p>
        <div className="mt-5 grid gap-2.5">
          <button type="button" onClick={tentarNovamente} className={BOTAO_PRIMARIO}>
            Tentar novamente
          </button>
          <Link href="/hoje" className={BOTAO_SECUNDARIO}>
            Voltar para Hoje
          </Link>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------ configuração
  if (estado === "config") {
    const materiaNome =
      materiaSelecionada === "variado"
        ? "Variado"
        : (materias.find((m) => m.id === materiaSelecionada)?.nome ?? "Matéria");
    const carregandoDisponiveis = disponiveis === null && !erroDisponiveis;
    const totalPrevisto =
      disponiveis === null ? null : Math.min(tamanho, disponiveis);
    const semQuestoes = disponiveis === 0;
    const menosQuePedido =
      disponiveis !== null && disponiveis > 0 && disponiveis < tamanho;

    return (
      <div className="animate-fade-up space-y-5">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/hoje"
            className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-[#7d5c12] transition hover:text-[#a77b18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a77b18]"
          >
            <IconeSetaEsquerda className="h-4 w-4" />
            Hoje
          </Link>
        </div>

        <header>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#a77b18]">
            Prática extra
          </p>
          <h1 className="mt-2 text-[30px] font-extrabold leading-tight tracking-[-0.04em] text-[#0b1220]">
            Treino livre
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#4f5b6e]">
            Escolha uma matéria ou varie e monte uma rodada de 10, 20 ou 30 questões
            reais. Suas respostas são salvas na hora e você pode fazer quantas rodadas
            quiser por dia.
          </p>
        </header>

        <section className="space-y-5 rounded-[28px] bg-[#fffdf8] p-5 shadow-sm shadow-slate-200/60">
          <div>
            <p className="text-sm font-bold text-[#0b1220]">Matéria</p>
            <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="Escolher matéria">
              <button
                type="button"
                aria-pressed={materiaSelecionada === "variado"}
                onClick={() => escolherMateria("variado")}
                disabled={iniciando}
                className={classeOpcao(materiaSelecionada === "variado")}
              >
                Variado
              </button>
              {materias.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={materiaSelecionada === m.id}
                  onClick={() => escolherMateria(m.id)}
                  disabled={iniciando}
                  className={classeOpcao(materiaSelecionada === m.id)}
                >
                  {m.nome}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm font-bold text-[#0b1220]">Tamanho da rodada</p>
            <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="Escolher tamanho da rodada">
              {([10, 20, 30] as TamanhoRodada[]).map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={tamanho === n}
                  onClick={() => setTamanho(n)}
                  disabled={iniciando}
                  className={classeOpcao(tamanho === n)}
                >
                  <span className="block text-base">{n}</span>
                  <span className="block text-[11px] font-semibold opacity-80">
                    {n === 10 ? "padrão" : "questões"}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[#f7f2e8] p-3.5 text-sm leading-relaxed text-[#384357]">
            {carregandoDisponiveis ? (
              <p className="flex items-center gap-2 text-[#667085]" role="status">
                <IconeSpinner className="h-4 w-4" />
                Verificando questões disponíveis...
              </p>
            ) : erroDisponiveis ? (
              <p role="alert" className="text-rose-800">
                {erroDisponiveis}
              </p>
            ) : disponiveis === null ? (
              <p className="text-[#667085]">Escolha uma opção para ver as questões disponíveis.</p>
            ) : semQuestoes ? (
              <p role="alert" className="font-semibold text-rose-800">
                Não há questões reais publicadas para {materiaNome.toLowerCase()}. Escolha outra
                matéria ou “Variado”.
              </p>
            ) : menosQuePedido ? (
              <div role="alert" className="rounded-2xl bg-amber-50 p-3.5 text-amber-950">
                <p className="font-bold">Aviso antes de começar</p>
                <p className="mt-1">
                  Só há {disponiveis} {disponiveis === 1 ? "questão real publicada" : "questões reais publicadas"}{" "}
                  para {materiaNome.toLowerCase()}. A rodada terá {disponiveis}{" "}
                  {disponiveis === 1 ? "questão" : "questões"} em vez de {tamanho}.
                </p>
              </div>
            ) : (
              <p>
                Há <strong>{disponiveis}</strong>{" "}
                {disponiveis === 1 ? "questão real publicada" : "questões reais publicadas"} para
                essa escolha. A rodada terá{" "}
                <strong>
                  {totalPrevisto} {totalPrevisto === 1 ? "questão" : "questões"}
                </strong>
                .
              </p>
            )}
          </div>

          {erroInicio && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              <IconeX className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{erroInicio}</span>
            </p>
          )}

          <button
            type="button"
            onClick={() => void iniciar()}
            disabled={
              iniciando ||
              carregandoDisponiveis ||
              disponiveis === null ||
              (disponiveis ?? 0) < 1
            }
            className={BOTAO_PRIMARIO}
          >
            {iniciando ? (
              <>
                <IconeSpinner className="h-5 w-5" />
                Montando seu treino...
              </>
            ) : (
              <>
                {disponiveis !== null && disponiveis > 0 && disponiveis < tamanho
                  ? `Começar com ${disponiveis} ${disponiveis === 1 ? "questão" : "questões"}`
                  : "Começar treino livre"}
                <IconeSetaDireita className="h-5 w-5" />
              </>
            )}
          </button>
        </section>

        <p className="px-1 text-center text-xs leading-relaxed text-[#667085]">
          As respostas contam para a meta diária e o desempenho. A rodada em si não dá
          pontos. Disponível para todos os planos.
        </p>
      </div>
    );
  }

  // ------------------------------------------------------------------ rodada
  if (!payload || !questao) {
    return (
      <div className="animate-fade-up rounded-[28px] bg-[#fffdf8] p-6 text-center shadow-sm shadow-slate-200/60">
        <p className="text-sm font-semibold text-[#0b1220]">
          Não foi possível abrir o treino livre.
        </p>
        <Link href="/hoje" className={`mt-4 ${BOTAO_PRIMARIO}`}>
          Voltar para Hoje
        </Link>
      </div>
    );
  }

  const respondida = questao.resposta !== null;
  const ehUltima = indice === total - 1;
  const rotuloModo =
    payload.rodada.materia_id && payload.rodada.materia
      ? payload.rodada.materia
      : "Variado entre matérias";
  const feedbackDetalhe = respondida
    ? questao.correta === true
      ? `Você marcou ${questao.resposta}. Resposta salva.`
      : `Você marcou ${questao.resposta}. A correta é ${questao.gabarito}.`
    : null;
  const feedbackNota = respondida
    ? questao.correta === false
      ? "Esta questão foi para o caderno de erros."
      : "Resposta salva na hora."
    : null;

  return (
    <div className="animate-fade-up space-y-5">
      <ProgressoQuestao
        etiqueta="Treino livre"
        atual={indice + 1}
        total={total}
        respondidas={respondidas}
        descricao={`${rotuloModo} · respostas salvas na hora`}
      />

      <QuestaoLeitura
        key={questao.id}
        questao={questao}
        enviando={enviando}
        letraEnviando={escolhida}
        onResponder={(letra) => void responder(letra)}
        erroResposta={erroResposta}
        erroFinalizar={erroFinalizar}
        feedbackDetalhe={feedbackDetalhe}
        feedbackNota={feedbackNota}
      >
        {respondida &&
          (!ehUltima ? (
            <button type="button" onClick={avancar} className={BOTAO_PRIMARIO}>
              Próxima questão
              <IconeSetaDireita className="h-5 w-5" />
            </button>
          ) : todasRespondidas ? (
            <button
              type="button"
              onClick={() => void finalizar()}
              disabled={finalizando}
              className={BOTAO_CONCLUIR}
            >
              {finalizando ? (
                <>
                  <IconeSpinner className="h-5 w-5" />
                  Calculando resultado...
                </>
              ) : (
                "Ver resultado"
              )}
            </button>
          ) : (
            <button type="button" onClick={avancar} className={BOTAO_PRIMARIO}>
              Responder questões pendentes
              <IconeSetaDireita className="h-5 w-5" />
            </button>
          ))}
      </QuestaoLeitura>

      <section className="rounded-[24px] bg-[#fffdf8] p-4 shadow-sm shadow-slate-200/60">
        {!confirmarEncerrar ? (
          <button
            type="button"
            onClick={() => setConfirmarEncerrar(true)}
            className={`${BOTAO_SUAVE} w-full`}
          >
            Encerrar rodada
          </button>
        ) : (
          <div>
            <p className="text-sm font-bold text-[#0b1220]">Encerrar esta rodada?</p>
            <p className="mt-1 text-sm leading-relaxed text-[#4f5b6e]">
              As questões já respondidas ficam salvas e continuam contando para a meta e o
              desempenho, mas esta rodada não mostrará resultado. Você poderá começar outra
              em seguida.
            </p>
            {erroEncerrar && (
              <p role="alert" className="mt-2 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800">
                {erroEncerrar}
              </p>
            )}
            <div className="mt-3 grid gap-2">
              <button
                type="button"
                onClick={() => void encerrar()}
                disabled={encerrando}
                className={BOTAO_SECUNDARIO}
              >
                {encerrando ? (
                  <>
                    <IconeSpinner className="h-5 w-5" />
                    Encerrando...
                  </>
                ) : (
                  "Sim, encerrar e começar outra"
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmarEncerrar(false);
                  setErroEncerrar("");
                }}
                disabled={encerrando}
                className={BOTAO_SUAVE}
              >
                Continuar esta rodada
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

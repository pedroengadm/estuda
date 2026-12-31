"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  IconeLivro,
  IconeRelogio,
  IconeSetaEsquerda,
  IconeSetaDireita,
  IconeSpinner,
  IconeX,
} from "@/components/icons";
import { QuestaoLeitura } from "@/components/questao-leitura";
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from "@/components/ui";
import { mensagemDeErro } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";
import type { CadernoItem, ExplicacaoQuestao, RespostaCaderno } from "@/lib/types";

type Resultado = {
  resposta: string;
  correta: boolean;
  gabarito: string;
  pontos: number;
  explicacao?: ExplicacaoQuestao | null;
};

type CargaCaderno = { ok: true; itens: CadernoItem[] } | { ok: false; erro: string };

/** Chama a RPC que lista o caderno. Não toca em estado do React. */
async function buscarCaderno(): Promise<CargaCaderno> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("caderno_listar");
  if (error) return { ok: false, erro: mensagemDeErro(error, "Não foi possível carregar o caderno.") };
  return { ok: true, itens: (data ?? []) as unknown as CadernoItem[] };
}

/** Prática do caderno: uma questão por vez, 1 tentativa por dia, gabarito só depois de responder. */
export function RefazerClient({ questaoInicial }: { questaoInicial: string | null }) {
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState("");
  const [itens, setItens] = useState<CadernoItem[]>([]);
  const [atualId, setAtualId] = useState<string | null>(null);
  const [letraEnviando, setLetraEnviando] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erroResposta, setErroResposta] = useState("");
  const [resultado, setResultado] = useState<Resultado | null>(null);

  const escolherInicial = useCallback(
    (lista: CadernoItem[]) => {
      if (questaoInicial) {
        const pedida = lista.find((i) => i.questao_id === questaoInicial);
        if (pedida && !pedida.bloqueada_desforra) return pedida.questao_id;
      }
      const pendente = lista.find((i) => !i.refeita_hoje && !i.bloqueada_desforra);
      if (pendente) return pendente.questao_id;
      const livre = lista.find((i) => !i.bloqueada_desforra);
      return livre?.questao_id ?? lista[0]?.questao_id ?? null;
    },
    [questaoInicial],
  );

  const aplicarCarga = useCallback(
    (r: CargaCaderno) => {
      setCarregando(false);
      if (!r.ok) {
        setErroCarga(r.erro);
        return;
      }
      setErroCarga("");
      setItens(r.itens);
      setAtualId(escolherInicial(r.itens));
      setResultado(null);
      setLetraEnviando(null);
      setErroResposta("");
    },
    [escolherInicial],
  );

  useEffect(() => {
    let ativo = true;
    void buscarCaderno().then((r) => {
      if (ativo) aplicarCarga(r);
    });
    return () => {
      ativo = false;
    };
  }, [aplicarCarga]);

  function tentarNovamente() {
    setCarregando(true);
    setErroCarga("");
    void buscarCaderno().then(aplicarCarga);
  }

  const atual = itens.find((i) => i.questao_id === atualId) ?? null;
  const tentativa = resultado ?? atual?.tentativa_hoje ?? null;
  const respondida = tentativa !== null;
  const pendentesRestantes = itens.filter(
    (i) => !i.refeita_hoje && !i.bloqueada_desforra,
  ).length;

  function irPara(id: string) {
    setAtualId(id);
    setResultado(null);
    setLetraEnviando(null);
    setErroResposta("");
    window.scrollTo({ top: 0 });
  }

  function proximaPendente() {
    const proxima = itens.find(
      (i) => !i.refeita_hoje && !i.bloqueada_desforra && i.questao_id !== atualId,
    );
    if (proxima) irPara(proxima.questao_id);
  }

  async function responder(letra: string) {
    if (!atual || enviando || respondida || atual.bloqueada_desforra) return;

    setLetraEnviando(letra);
    setErroResposta("");
    setEnviando(true);

    const supabase = createClient();
    const { data, error } = await supabase.rpc("caderno_responder", {
      p_questao_id: atual.questao_id,
      p_resposta: letra,
    });
    setEnviando(false);
    setLetraEnviando(null);

    if (error) {
      setErroResposta(mensagemDeErro(error, "Não foi possível registrar sua resposta."));
      return;
    }

    const r = data as unknown as RespostaCaderno;
    const novo: Resultado = {
      resposta: r.resposta,
      correta: r.correta,
      gabarito: r.gabarito,
      pontos: r.pontos ?? 0,
      explicacao: r.explicacao ?? null,
    };
    setResultado(novo);
    setItens((lista) =>
      lista.map((item) =>
        item.questao_id === atual.questao_id
          ? {
              ...item,
              refeita_hoje: true,
              tentativa_hoje: {
                resposta: r.resposta,
                correta: r.correta,
                gabarito: r.gabarito,
                explicacao: r.explicacao ?? null,
              },
              total_erros: r.correta ? item.total_erros : item.total_erros + 1,
            }
          : item,
      ),
    );
  }

  // ------------------------------------------------------------------ carregando
  if (carregando) {
    return (
      <div className="flex min-h-[50dvh] flex-col items-center justify-center gap-3 text-center">
        <IconeSpinner className="h-8 w-8 text-blue-700" />
        <p className="text-sm text-slate-600">Carregando o caderno...</p>
      </div>
    );
  }

  // ------------------------------------------------------------------ erro de carga
  if (erroCarga) {
    return (
      <div className="animate-fade-up rounded-3xl bg-white p-6 text-center shadow-sm shadow-slate-200/70">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-rose-50 text-rose-700">
          <IconeX className="h-6 w-6" />
        </span>
        <h1 className="mt-3 text-lg font-bold text-slate-900">Não foi possível carregar o caderno</h1>
        <p className="mt-2 text-sm text-slate-600">{erroCarga}</p>
        <div className="mt-5 grid gap-2.5">
          <button type="button" onClick={tentarNovamente} className={BOTAO_PRIMARIO}>
            Tentar novamente
          </button>
          <Link href="/caderno" className={BOTAO_SECUNDARIO}>
            Voltar ao caderno
          </Link>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------ caderno vazio
  if (itens.length === 0) {
    return (
      <div className="animate-fade-up rounded-3xl bg-white p-6 text-center shadow-sm shadow-slate-200/70">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-blue-50 text-blue-700">
          <IconeLivro className="h-6 w-6" />
        </span>
        <h1 className="mt-3 text-base font-bold text-slate-900">Nenhum erro no caderno</h1>
        <p className="mt-1 text-sm leading-relaxed text-slate-600">
          Erre uma questão no simulado ou no desafio rápido para ela aparecer aqui.
        </p>
        <div className="mt-5 grid gap-2.5">
          <Link href="/caderno" className={BOTAO_SECUNDARIO}>
            Voltar ao caderno
          </Link>
        </div>
      </div>
    );
  }

  if (!atual) {
    return (
      <div className="animate-fade-up rounded-3xl bg-white p-6 text-center shadow-sm shadow-slate-200/70">
        <p className="text-sm font-semibold text-slate-900">Questão não encontrada no seu caderno</p>
        <Link href="/caderno" className={`mt-4 ${BOTAO_PRIMARIO}`}>
          Voltar ao caderno
        </Link>
      </div>
    );
  }

  if (atual.bloqueada_desforra) {
    return (
      <div className="animate-fade-up space-y-5">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/caderno"
            className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-blue-700 transition hover:text-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <IconeSetaEsquerda className="h-4 w-4" />
            Caderno
          </Link>
        </div>
        <div className="rounded-3xl bg-white p-6 text-center shadow-sm shadow-slate-200/70">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-amber-50 text-amber-800">
            <IconeRelogio className="h-6 w-6" />
          </span>
          <h1 className="mt-3 text-base font-bold text-slate-900">
            Questão bloqueada pela Desforra em andamento
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Esta questão está em uma Desforra em andamento e não pode ser aberta no Caderno até a
            Desforra terminar ou o prazo acabar.
          </p>
          <div className="mt-5 grid gap-2.5">
            <Link href="/desforra" className={BOTAO_PRIMARIO}>
              Ir para a Desforra
            </Link>
            <Link href="/caderno" className={BOTAO_SECUNDARIO}>
              Voltar ao caderno
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const feedbackDetalhe = tentativa
    ? tentativa.correta
      ? `Você marcou ${tentativa.resposta}.`
      : `Você marcou ${tentativa.resposta}. A correta é ${tentativa.gabarito}.`
    : null;
  const feedbackNota = tentativa
    ? resultado
      ? "Conta para a meta de hoje, sem pontos. Você pode refazer amanhã."
      : "Você já refez esta questão hoje. Volte amanhã."
    : null;

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/caderno"
          className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-blue-700 transition hover:text-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <IconeSetaEsquerda className="h-4 w-4" />
          Caderno
        </Link>
        <span className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold tabular-nums text-slate-700 shadow-sm shadow-slate-200/70">
          {pendentesRestantes === 1 ? "1 pendente hoje" : `${pendentesRestantes} pendentes hoje`}
        </span>
      </div>

      <p
        role="note"
        className="rounded-2xl bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900"
      >
        <strong>Lembrete:</strong> se você refizer esta questão primeiro no Caderno, ela{" "}
        <strong>não vale pontos na Desforra de hoje</strong> e não entra na Desforra.
      </p>

      <QuestaoLeitura
        key={atual.questao_id}
        questao={{
          id: atual.questao_id,
          materia: atual.materia,
          assunto: atual.assunto,
          banca: atual.banca,
          ano: atual.ano,
          is_teste: atual.is_teste,
          enunciado: atual.enunciado,
          texto_apoio: atual.texto_apoio,
          imagem_url: atual.imagem_url,
          alternativas: atual.alternativas,
          resposta: tentativa?.resposta ?? null,
          correta: tentativa?.correta ?? null,
          gabarito: tentativa?.gabarito ?? null,
          explicacao: tentativa?.explicacao ?? null,
        }}
        enviando={enviando}
        letraEnviando={letraEnviando}
        onResponder={(letra) => void responder(letra)}
        erroResposta={erroResposta}
        chipsExtras={
          <span className="rounded-full bg-rose-50 px-2.5 py-1 font-semibold text-rose-700">
            {atual.total_erros} {atual.total_erros === 1 ? "erro" : "erros"}
          </span>
        }
        feedbackDetalhe={feedbackDetalhe}
        feedbackNota={feedbackNota}
      >
        {respondida && (
          <div className="grid gap-2.5">
            {pendentesRestantes > 0 ? (
              <button type="button" onClick={proximaPendente} className={BOTAO_PRIMARIO}>
                Próxima questão pendente
                <IconeSetaDireita className="h-5 w-5" />
              </button>
            ) : (
              <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-center text-sm font-semibold text-emerald-800">
                Você concluiu o caderno por hoje.
              </p>
            )}
            <Link href="/caderno" className={BOTAO_SECUNDARIO}>
              Voltar ao caderno
            </Link>
          </div>
        )}
      </QuestaoLeitura>
    </div>
  );
}

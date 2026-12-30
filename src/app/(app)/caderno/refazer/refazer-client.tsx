"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  IconeCheck,
  IconeLivro,
  IconeSetaEsquerda,
  IconeSetaDireita,
  IconeSpinner,
  IconeX,
} from "@/components/icons";
import { mensagemDeErro } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";
import type { CadernoItem, RespostaCaderno } from "@/lib/types";

type Resultado = { resposta: string; correta: boolean; gabarito: string; pontos: number };

type CargaCaderno = { ok: true; itens: CadernoItem[] } | { ok: false; erro: string };

/** Chama a RPC que lista o caderno. Não toca em estado do React. */
async function buscarCaderno(): Promise<CargaCaderno> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("caderno_listar");
  if (error) return { ok: false, erro: mensagemDeErro(error, "Não foi possível carregar o caderno.") };
  return { ok: true, itens: (data ?? []) as unknown as CadernoItem[] };
}

function classesAlternativa(
  respondida: boolean,
  certa: boolean,
  escolhida: boolean,
  selecionada: boolean,
): string {
  const base =
    "flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left text-[15px] leading-snug transition active:scale-[0.995] disabled:cursor-default";
  if (respondida) {
    if (certa) return `${base} border-emerald-400 bg-emerald-50 text-emerald-900`;
    if (escolhida) return `${base} border-rose-400 bg-rose-50 text-rose-900`;
    return `${base} border-slate-200 bg-white text-slate-400`;
  }
  if (selecionada) {
    return `${base} border-blue-500 bg-blue-50 text-slate-900 ring-2 ring-blue-500/20`;
  }
  return `${base} border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/40`;
}

function classesLetra(respondida: boolean, certa: boolean, escolhida: boolean): string {
  const base = "grid h-7 w-7 shrink-0 place-items-center rounded-full border text-sm font-bold";
  if (respondida) {
    if (certa) return `${base} border-emerald-500 bg-emerald-500 text-white`;
    if (escolhida) return `${base} border-rose-500 bg-rose-500 text-white`;
    return `${base} border-slate-300 bg-white text-slate-400`;
  }
  return `${base} border-slate-300 bg-white text-slate-600`;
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

  const escolherInicial = useCallback((lista: CadernoItem[]) => {
    if (questaoInicial) {
      const pedida = lista.find((i) => i.questao_id === questaoInicial);
      if (pedida) return pedida.questao_id;
    }
    const pendente = lista.find((i) => !i.refeita_hoje);
    return pendente?.questao_id ?? lista[0]?.questao_id ?? null;
  }, [questaoInicial]);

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
  const pendentesRestantes = itens.filter((i) => !i.refeita_hoje).length;

  function irPara(id: string) {
    setAtualId(id);
    setResultado(null);
    setLetraEnviando(null);
    setErroResposta("");
    window.scrollTo({ top: 0 });
  }

  function proximaPendente() {
    const proxima = itens.find((i) => !i.refeita_hoje && i.questao_id !== atualId);
    if (proxima) irPara(proxima.questao_id);
  }

  async function responder(letra: string) {
    if (!atual || enviando || respondida) return;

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
    };
    setResultado(novo);
    setItens((lista) =>
      lista.map((item) =>
        item.questao_id === atual.questao_id
          ? {
              ...item,
              refeita_hoje: true,
              tentativa_hoje: { resposta: r.resposta, correta: r.correta, gabarito: r.gabarito },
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
      <div className="rounded-3xl border border-rose-200 bg-white p-6 text-center shadow-sm">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-rose-100 text-rose-600">
          <IconeX className="h-6 w-6" />
        </span>
        <h1 className="mt-3 text-lg font-bold text-slate-900">Não foi possível carregar o caderno</h1>
        <p className="mt-2 text-sm text-slate-600">{erroCarga}</p>
        <div className="mt-5 grid gap-2">
          <button
            type="button"
            onClick={tentarNovamente}
            className="inline-flex h-12 items-center justify-center rounded-xl bg-blue-700 px-5 text-base font-semibold text-white hover:bg-blue-800"
          >
            Tentar novamente
          </button>
          <Link
            href="/caderno"
            className="inline-flex h-12 items-center justify-center rounded-xl border border-slate-200 px-5 text-base font-semibold text-slate-700 hover:bg-slate-50"
          >
            Voltar ao caderno
          </Link>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------ caderno vazio
  if (itens.length === 0) {
    return (
      <div className="animate-fade-up rounded-3xl border border-dashed border-slate-300 bg-white p-6 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-500">
          <IconeLivro className="h-6 w-6" />
        </span>
        <p className="mt-3 text-sm font-semibold text-slate-900">Nenhum erro no caderno ainda</p>
        <p className="mt-1 text-sm leading-relaxed text-slate-600">
          Erre uma questão no simulado ou no sprint para ela aparecer aqui.
        </p>
        <div className="mt-5 grid gap-2">
          <Link
            href="/hoje"
            className="inline-flex h-12 items-center justify-center rounded-xl bg-blue-700 px-5 text-base font-semibold text-white hover:bg-blue-800"
          >
            Ir para Hoje
          </Link>
          <Link
            href="/caderno"
            className="inline-flex h-12 items-center justify-center rounded-xl border border-slate-200 px-5 text-base font-semibold text-slate-700 hover:bg-slate-50"
          >
            Voltar ao caderno
          </Link>
        </div>
      </div>
    );
  }

  if (!atual) {
    return (
      <div className="animate-fade-up rounded-3xl border border-slate-200 bg-white p-6 text-center">
        <p className="text-sm font-semibold text-slate-900">Questão não encontrada no seu caderno</p>
        <Link
          href="/caderno"
          className="mt-4 inline-flex h-12 items-center justify-center rounded-xl bg-blue-700 px-5 text-base font-semibold text-white hover:bg-blue-800"
        >
          Voltar ao caderno
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-fade-up space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/caderno"
          className="-ml-1 inline-flex items-center gap-1.5 rounded-lg px-1 py-1 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <IconeSetaEsquerda className="h-4 w-4" />
          Caderno
        </Link>
        <p className="text-xs font-medium tabular-nums text-slate-500">
          {pendentesRestantes === 1 ? "1 pendente hoje" : `${pendentesRestantes} pendentes hoje`}
        </p>
      </div>

      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-blue-700">
            {atual.materia}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-600">
            {atual.banca} · {atual.ano}
          </span>
          {atual.is_teste && (
            <span
              className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 font-semibold text-amber-700"
              title="Questão fictícia, usada só para testar o app"
            >
              Teste
            </span>
          )}
          <span className="ml-auto rounded-full bg-rose-50 px-2.5 py-1 font-semibold text-rose-700">
            {atual.total_erros} {atual.total_erros === 1 ? "erro" : "erros"}
          </span>
        </div>
        <p className="mt-2 text-xs font-medium text-slate-500">{atual.assunto}</p>

        {atual.texto_apoio && (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
            {atual.texto_apoio}
          </div>
        )}

        {atual.imagem_url && (
          // eslint-disable-next-line @next/next/no-img-element -- imagem da questão vem do banco como data URI/URL externa
          <img
            src={atual.imagem_url}
            alt="Figura da questão"
            className="mt-4 w-full rounded-2xl border border-slate-200 bg-white"
          />
        )}

        <h1 className="mt-4 text-[17px] font-semibold leading-relaxed text-slate-900">{atual.enunciado}</h1>

        <div className="mt-4 space-y-2.5" role="group" aria-label="Alternativas">
          {atual.alternativas.map((alt) => {
            const certa = tentativa !== null && alt.letra === tentativa.gabarito;
            const escolhida = tentativa !== null && alt.letra === tentativa.resposta;
            const mostrarCheck = certa;
            const mostrarX = escolhida && !tentativa.correta;
            return (
              <button
                key={alt.letra}
                type="button"
                disabled={enviando || respondida}
                aria-pressed={tentativa ? alt.letra === tentativa.resposta : undefined}
                onClick={() => void responder(alt.letra)}
                className={classesAlternativa(
                  respondida,
                  certa,
                  escolhida,
                  enviando && letraEnviando === alt.letra,
                )}
              >
                <span className={classesLetra(respondida, certa, escolhida)}>
                  {mostrarCheck ? (
                    <IconeCheck className="h-4 w-4" />
                  ) : mostrarX ? (
                    <IconeX className="h-4 w-4" />
                  ) : (
                    alt.letra
                  )}
                </span>
                <span className="flex-1 pt-0.5">{alt.texto}</span>
              </button>
            );
          })}
        </div>

        {enviando && (
          <p className="mt-3 flex items-center gap-2 text-sm text-slate-500" role="status">
            <IconeSpinner className="h-4 w-4" />
            Corrigindo...
          </p>
        )}

        {!respondida && !enviando && (
          <p className="mt-3 text-center text-xs text-slate-500">
            Você tem 1 tentativa por dia para esta questão. O gabarito aparece depois de responder.
          </p>
        )}

        {erroResposta && (
          <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {erroResposta}
          </p>
        )}

        {tentativa && (
          <div
            role="status"
            className={`mt-4 rounded-2xl border p-4 ${
              tentativa.correta
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            <p className="flex items-center gap-2 font-semibold">
              {tentativa.correta ? <IconeCheck className="h-5 w-5" /> : <IconeX className="h-5 w-5" />}
              {tentativa.correta ? "Resposta correta!" : "Resposta incorreta"}
            </p>
            <p className="mt-1 text-sm leading-relaxed">
              {tentativa.correta
                ? `Você marcou ${tentativa.resposta}.`
                : `Você marcou ${tentativa.resposta}. A alternativa correta é a ${tentativa.gabarito}.`}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed">
              {resultado
                ? "Tentativa de hoje registrada: 0 pontos nesta fase, e a questão conta para a meta do dia. Volte amanhã para refazer."
                : "Você já refez esta questão hoje. Cada questão pode ser refeita 1 vez por dia; volte amanhã."}
            </p>
          </div>
        )}

        {respondida && (
          <div className="mt-5 grid gap-2">
            {pendentesRestantes > 0 ? (
              <button
                type="button"
                onClick={proximaPendente}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 text-base font-semibold text-white shadow-sm shadow-blue-700/20 transition hover:bg-blue-800 active:scale-[0.99]"
              >
                Próxima questão pendente
                <IconeSetaDireita className="h-5 w-5" />
              </button>
            ) : (
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-center text-sm text-emerald-800">
                Você concluiu todas as questões pendentes do caderno hoje. Volte amanhã!
              </p>
            )}
            <Link
              href="/caderno"
              className="flex h-12 w-full items-center justify-center rounded-xl border border-slate-200 px-5 text-base font-semibold text-slate-700 transition hover:bg-slate-50 active:scale-[0.99]"
            >
              Voltar ao caderno
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}

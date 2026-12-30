"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  IconeProva,
  IconeSetaDireita,
  IconeSetaEsquerda,
  IconeSpinner,
  IconeX,
} from "@/components/icons";
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO } from "@/components/ui";
import { mensagemDeErro } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";
import type {
  ModoGabaritoEstudo,
  ProvaEstudo,
  SimuladoEstudoLista,
  SimuladoEstudoPayload,
} from "@/lib/types";

function rotuloModo(modo: ModoGabaritoEstudo): string {
  return modo === "a_cada" ? "Gabarito a cada questão" : "Gabarito só no final";
}

function SeletorModo({
  valor,
  onChange,
  disabled,
}: {
  valor: ModoGabaritoEstudo;
  onChange: (modo: ModoGabaritoEstudo) => void;
  disabled?: boolean;
}) {
  const opcoes: { valor: ModoGabaritoEstudo; titulo: string; texto: string }[] = [
    {
      valor: "a_cada",
      titulo: "A cada questão",
      texto: "Mostra certo/errado logo após responder.",
    },
    {
      valor: "no_final",
      titulo: "Só no final",
      texto: "Guarda as respostas e revela tudo ao finalizar.",
    },
  ];

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#667085]">
        Quando ver o gabarito
      </p>
      <div className="mt-2 grid gap-2 sm:grid-cols-2" role="group" aria-label="Quando ver o gabarito">
        {opcoes.map((opcao) => {
          const ativo = valor === opcao.valor;
          return (
            <button
              key={opcao.valor}
              type="button"
              aria-pressed={ativo}
              disabled={disabled}
              onClick={() => onChange(opcao.valor)}
              className={`rounded-2xl border p-3 text-left transition active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a77b18] disabled:cursor-not-allowed disabled:opacity-60 ${
                ativo
                  ? "border-[#08101f] bg-[#08101f] text-[#fbf8f2]"
                  : "border-[#e6ddcb] bg-[#f7f2e8] text-[#0b1220] hover:border-[#c79a2e]"
              }`}
            >
              <span
                className={`block text-sm font-extrabold ${
                  ativo ? "text-[#e4b94f]" : "text-[#0b1220]"
                }`}
              >
                {opcao.titulo}
              </span>
              <span
                className={`mt-1 block text-xs leading-snug ${
                  ativo ? "text-[#d7deea]" : "text-[#4f5b6e]"
                }`}
              >
                {opcao.texto}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CartaoProva({ prova }: { prova: ProvaEstudo }) {
  const router = useRouter();
  const [modo, setModo] = useState<ModoGabaritoEstudo>("a_cada");
  const [iniciando, setIniciando] = useState(false);
  const [erro, setErro] = useState("");

  async function iniciar() {
    if (iniciando) return;
    setErro("");
    setIniciando(true);
    const supabase = createClient();
    const { data, error } = await supabase.rpc("iniciar_simulado_prova", {
      p_banca: prova.banca,
      p_ano: prova.ano,
      p_modo_gabarito: modo,
    });
    setIniciando(false);

    if (error) {
      setErro(mensagemDeErro(error, "Não foi possível iniciar a prova."));
      return;
    }

    const p = data as unknown as SimuladoEstudoPayload | null;
    if (!p?.simulado?.id) {
      setErro("Não foi possível iniciar a prova.");
      return;
    }
    router.push(`/mais/simulados/${p.simulado.id}`);
  }

  return (
    <li className="rounded-[24px] bg-[#fffdf8] p-4 shadow-sm shadow-slate-200/60">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-base font-extrabold tracking-[-0.01em] text-[#0b1220]">
            {prova.banca} {prova.ano}
          </p>
          <p className="mt-1 text-sm text-[#4f5b6e]">
            {prova.total_app} {prova.total_app === 1 ? "questão publicada" : "questões publicadas"}{" "}
            no app
          </p>
        </div>
        {prova.incompleta ? (
          <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900">
            Incompleta
          </span>
        ) : (
          <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
            Completa
          </span>
        )}
      </div>

      {prova.incompleta && (
        <p
          role="note"
          className="mt-3 rounded-2xl bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-950"
        >
          <strong>Prova incompleta:</strong> o app tem {prova.total_app} de{" "}
          {prova.total_original} questões desta prova original.
        </p>
      )}

      {prova.aberto ? (
        <div className="mt-4 rounded-2xl bg-[#f7f2e8] p-3.5">
          <p className="text-sm font-bold text-[#0b1220]">
            {prova.aberto.respondidas} de {prova.aberto.total} respondidas
          </p>
          <p className="mt-1 text-xs text-[#4f5b6e]">
            {rotuloModo(prova.aberto.modo_gabarito)}
          </p>
          <Link
            href={`/mais/simulados/${prova.aberto.id}`}
            className={`mt-3 ${BOTAO_PRIMARIO}`}
          >
            Continuar prova
            <IconeSetaDireita className="h-5 w-5" />
          </Link>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <SeletorModo valor={modo} onChange={setModo} disabled={iniciando} />
          {erro && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-2xl bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
            >
              <IconeX className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{erro}</span>
            </p>
          )}
          <button
            type="button"
            onClick={() => void iniciar()}
            disabled={iniciando}
            className={BOTAO_PRIMARIO}
          >
            {iniciando ? (
              <>
                <IconeSpinner className="h-5 w-5" />
                Montando a prova...
              </>
            ) : (
              <>
                Começar prova
                <IconeSetaDireita className="h-5 w-5" />
              </>
            )}
          </button>
        </div>
      )}
    </li>
  );
}

function SimuladoMisto({ dados }: { dados: SimuladoEstudoLista }) {
  const router = useRouter();
  const [tamanho, setTamanho] = useState<20 | 40 | 60>(20);
  const [modo, setModo] = useState<ModoGabaritoEstudo>("a_cada");
  const [iniciando, setIniciando] = useState(false);
  const [erro, setErro] = useState("");

  const aberto = dados.mistos_abertos.find((m) => m.tamanho_solicitado === tamanho) ?? null;
  const disponiveis = dados.total_disponiveis;
  const semQuestoes = disponiveis < 1;
  const menosQuePedido = disponiveis > 0 && disponiveis < tamanho;
  const totalPrevisto = Math.min(tamanho, disponiveis);

  async function iniciar() {
    if (iniciando || semQuestoes) return;
    setErro("");
    setIniciando(true);
    const supabase = createClient();
    const { data, error } = await supabase.rpc("iniciar_simulado_misto", {
      p_tamanho: tamanho,
      p_modo_gabarito: modo,
    });
    setIniciando(false);

    if (error) {
      setErro(mensagemDeErro(error, "Não foi possível iniciar o simulado misto."));
      return;
    }

    const p = data as unknown as SimuladoEstudoPayload | null;
    if (!p?.simulado?.id) {
      setErro("Não foi possível iniciar o simulado misto.");
      return;
    }
    router.push(`/mais/simulados/${p.simulado.id}`);
  }

  return (
    <section className="rounded-[28px] bg-[#08101f] p-5 text-[#fbf8f2] shadow-[0_14px_30px_rgba(8,16,31,0.18)]">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#e4b94f]/10 text-[#e4b94f]">
          <IconeProva className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-extrabold tracking-[-0.01em] text-[#fbf8f2]">
            Simulado misto
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[#d7deea]">
            Questões reais dos seus concursos, priorizando as inéditas como no simulado
            diário.
          </p>
        </div>
      </div>

      <div className="mt-4">
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Tamanho do simulado misto">
          {([20, 40, 60] as const).map((n) => {
            const ativo = tamanho === n;
            return (
              <button
                key={n}
                type="button"
                aria-pressed={ativo}
                disabled={iniciando}
                onClick={() => {
                  setTamanho(n);
                  setErro("");
                }}
                className={`min-h-11 rounded-2xl border px-3 py-2 text-sm font-extrabold transition active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0cf7a] disabled:opacity-60 ${
                  ativo
                    ? "border-[#e4b94f] bg-[#e4b94f] text-[#0b1220]"
                    : "border-white/15 bg-white/5 text-[#fbf8f2] hover:bg-white/10"
                }`}
              >
                {n} questões
              </button>
            );
          })}
        </div>
      </div>

      {aberto ? (
        <div className="mt-4 rounded-2xl bg-[#162744] p-4">
          <p className="text-sm font-bold text-[#fbf8f2]">
            {aberto.respondidas} de {aberto.total} respondidas
          </p>
          <p className="mt-1 text-xs text-[#b6bfce]">{rotuloModo(aberto.modo_gabarito)}</p>
          <Link
            href={`/mais/simulados/${aberto.id}`}
            className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#e4b94f] px-5 text-base font-extrabold text-[#0b1220] transition hover:bg-[#edc45f] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0cf7a]"
          >
            Continuar misto de {tamanho}
            <IconeSetaDireita className="h-5 w-5" />
          </Link>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="rounded-2xl bg-[#162744] p-3.5">
            {semQuestoes ? (
              <p role="alert" className="text-sm font-semibold text-rose-200">
                Não há questões reais publicadas suficientes para o simulado misto.
              </p>
            ) : menosQuePedido ? (
              <p role="alert" className="rounded-xl bg-amber-400/15 p-3 text-xs leading-relaxed text-amber-100">
                <strong className="block text-amber-200">Aviso antes de começar</strong>
                Há {disponiveis} {disponiveis === 1 ? "questão real publicada" : "questões reais publicadas"}.
                O simulado misto terá {disponiveis} {disponiveis === 1 ? "questão" : "questões"} em vez de{" "}
                {tamanho}.
              </p>
            ) : (
              <p className="text-xs leading-relaxed text-[#d7deea]">
                Há {disponiveis} questões reais publicadas. O simulado terá {totalPrevisto}{" "}
                {totalPrevisto === 1 ? "questão" : "questões"}.
              </p>
            )}
          </div>

          <div className="rounded-2xl bg-[#fffdf8] p-3.5 text-[#0b1220]">
            <SeletorModo valor={modo} onChange={setModo} disabled={iniciando} />
          </div>

          {erro && (
            <p
              role="alert"
              className="rounded-2xl bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
            >
              {erro}
            </p>
          )}

          <button
            type="button"
            onClick={() => void iniciar()}
            disabled={iniciando || semQuestoes}
            className="flex h-13 min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#e4b94f] px-5 text-base font-extrabold text-[#0b1220] transition hover:bg-[#edc45f] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0cf7a] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {iniciando ? (
              <>
                <IconeSpinner className="h-5 w-5" />
                Montando o simulado...
              </>
            ) : (
              <>
                {menosQuePedido
                  ? `Começar com ${disponiveis} ${disponiveis === 1 ? "questão" : "questões"}`
                  : `Começar misto de ${tamanho} questões`}
                <IconeSetaDireita className="h-5 w-5" />
              </>
            )}
          </button>
        </div>
      )}
    </section>
  );
}

export function SimuladosLista({ dados }: { dados: SimuladoEstudoLista }) {
  const anos = [...new Set(dados.provas.map((p) => p.ano))].sort((a, b) => b - a);

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/mais"
          className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-[#7d5c12] transition hover:text-[#a77b18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a77b18]"
        >
          <IconeSetaEsquerda className="h-4 w-4" />
          Mais
        </Link>
      </div>

      <header>
        <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#a77b18]">
          Estudo com calma
        </p>
        <h1 className="mt-2 text-[30px] font-extrabold leading-tight tracking-[-0.04em] text-[#0b1220]">
          Simulados
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#4f5b6e]">
          Escolha uma prova por ano ou monte um simulado misto. Sem cronômetro, com respostas
          salvas na hora e possibilidade de continuar depois.
        </p>
        <p className="mt-2 text-xs leading-relaxed text-[#667085]">
          Erros vão para o caderno e respostas contam no desempenho. Sem pontos ou bônus.
        </p>
      </header>

      <SimuladoMisto dados={dados} />

      {anos.length === 0 ? (
        <section className="rounded-[24px] bg-[#fffdf8] p-5 text-center shadow-sm shadow-slate-200/60">
          <p className="text-sm font-semibold text-[#0b1220]">
            Nenhuma prova com questões reais publicadas ainda.
          </p>
          <p className="mt-1 text-sm leading-relaxed text-[#4f5b6e]">
            Assim que houver questões reais publicadas para o seu concurso, elas aparecem aqui
            por ano.
          </p>
        </section>
      ) : (
        <div className="space-y-5">
          {anos.map((ano) => {
            const provasDoAno = dados.provas.filter((p) => p.ano === ano);
            return (
              <section key={ano} aria-labelledby={`ano-${ano}`}>
                <div className="mb-2 flex items-baseline justify-between gap-3">
                  <h2
                    id={`ano-${ano}`}
                    className="text-base font-extrabold tracking-tight text-[#0b1220]"
                  >
                    {ano}
                  </h2>
                  <span className="text-xs font-semibold text-[#667085]">
                    {provasDoAno.length} {provasDoAno.length === 1 ? "prova" : "provas"}
                  </span>
                </div>
                <ul className="space-y-3">
                  {provasDoAno.map((prova) => (
                    <CartaoProva key={`${prova.banca}-${prova.ano}`} prova={prova} />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      <Link href="/hoje" className={BOTAO_SECUNDARIO}>
        Voltar para Hoje
      </Link>
    </div>
  );
}

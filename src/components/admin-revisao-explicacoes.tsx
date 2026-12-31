"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { salvarExplicacaoQuestao } from "@/app/actions/admin";
import { LinkVoltar } from "@/components/link-voltar";
import { IconeCheck, IconeSpinner } from "@/components/icons";
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO_ESCURO } from "@/components/ui";
import { mensagemDeErro } from "@/lib/errors";
import type { AuthState, QuestaoAdmin } from "@/lib/types";

export type MateriaRevisao = {
  slug: string;
  nome: string;
  ordem: number;
};

const CONFIRMAR_DESCARTE =
  "Há alterações não salvas nesta explicação. Deseja descartar e sair do item?";

const BOTAO_NAVEGACAO =
  "inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-[#081322] px-4 text-sm font-bold text-[#cbd5e1] transition hover:border-white/30 hover:text-white active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f] disabled:cursor-not-allowed disabled:opacity-40";

function ordenarFila(questoes: QuestaoAdmin[]): QuestaoAdmin[] {
  return questoes
    .filter((q) => q.explicacao_status === "rascunho")
    .sort((a, b) => {
      if (b.ano !== a.ano) return b.ano - a.ano;
      const numeroA = a.numero ?? Number.MAX_SAFE_INTEGER;
      const numeroB = b.numero ?? Number.MAX_SAFE_INTEGER;
      if (numeroA !== numeroB) return numeroA - numeroB;
      return a.id.localeCompare(b.id);
    });
}

function passaFiltros(questao: QuestaoAdmin, ano: string, materia: string): boolean {
  if (ano !== "todos" && String(questao.ano) !== ano) return false;
  if (materia !== "todas" && questao.materia !== materia) return false;
  return true;
}

function montarFila(lista: QuestaoAdmin[], ano: string, materia: string): QuestaoAdmin[] {
  return ordenarFila(lista.filter((q) => passaFiltros(q, ano, materia)));
}

function nomeFallback(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((parte) => parte.charAt(0).toUpperCase() + parte.slice(1))
    .join(" ");
}

function RevisorItem({
  questao,
  nomeMateria,
  podePular,
  podeAnterior,
  onPular,
  onAnterior,
  onDirtyChange,
  onAprovada,
  onRascunhoSalvo,
}: {
  questao: QuestaoAdmin;
  nomeMateria: string;
  podePular: boolean;
  podeAnterior: boolean;
  onPular: () => void;
  onAnterior: () => void;
  onDirtyChange: (dirty: boolean) => void;
  onAprovada: (id: string, texto: string) => void;
  onRascunhoSalvo: (id: string, texto: string) => void;
}) {
  const [explicacao, setExplicacao] = useState(questao.explicacao ?? "");
  const [textoSalvo, setTextoSalvo] = useState(questao.explicacao ?? "");
  const [acaoSalvando, setAcaoSalvando] = useState<"revisada" | "rascunho" | null>(null);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");

  const dirty = explicacao !== textoSalvo;
  const salvando = acaoSalvando !== null;
  const textoApoio = questao.texto_apoio?.trim() ?? "";

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  useEffect(() => {
    return () => onDirtyChange(false);
  }, [onDirtyChange]);

  function confirmarDescarte(): boolean {
    if (!dirty) return true;
    return window.confirm(CONFIRMAR_DESCARTE);
  }

  function pular() {
    if (salvando || !podePular) return;
    if (!confirmarDescarte()) return;
    onPular();
  }

  function anterior() {
    if (salvando || !podeAnterior) return;
    if (!confirmarDescarte()) return;
    onAnterior();
  }

  async function salvar(status: "revisada" | "rascunho") {
    if (salvando) return;

    setErro("");
    setAviso("");
    setAcaoSalvando(status);

    const texto = explicacao.trim();
    const formData = new FormData();
    formData.set("id", questao.id);
    formData.set("explicacao", texto);
    formData.set("status", status);
    for (const [letra, valor] of Object.entries(questao.explicacao_alternativas ?? {})) {
      const conteudo = typeof valor === "string" ? valor.trim() : "";
      if (conteudo) formData.set(`explicacao_alternativa-${letra}`, conteudo);
    }

    let resultado: AuthState = null;
    try {
      resultado = await salvarExplicacaoQuestao(null, formData);
    } catch (e) {
      setAcaoSalvando(null);
      setErro(
        e instanceof Error
          ? mensagemDeErro(e, "Não foi possível salvar a explicação.")
          : "Não foi possível salvar a explicação.",
      );
      return;
    }

    setAcaoSalvando(null);
    if (resultado?.error) {
      setErro(resultado.error);
      return;
    }

    if (status === "revisada") {
      onAprovada(questao.id, texto);
      return;
    }

    setExplicacao(texto);
    setTextoSalvo(texto);
    onRascunhoSalvo(questao.id, texto);
    setAviso("Rascunho salvo.");
  }

  return (
    <article
      aria-busy={salvando}
      className="rounded-[28px] border border-white/10 bg-[#0b1628] p-4 shadow-[0_14px_30px_rgba(0,0,0,0.22)] sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#17263f] px-2.5 py-1 text-xs font-extrabold tabular-nums text-[#ffd21f]">
            {questao.ano}
          </span>
          <span className="rounded-full bg-[#17263f] px-2.5 py-1 text-xs font-extrabold tabular-nums text-white">
            {questao.numero ? `Questão ${questao.numero}` : "Sem número"}
          </span>
          <span className="rounded-full border border-[#ffd21f]/20 bg-[#ffd21f]/10 px-2.5 py-1 text-xs font-extrabold text-[#ffe58a]">
            {nomeMateria}
          </span>
          {questao.anulada && (
            <span className="rounded-full bg-rose-500/15 px-2.5 py-1 text-xs font-extrabold text-rose-200">
              Anulada
            </span>
          )}
        </div>

        <Link
          href={`/admin?editar=${questao.id}`}
          aria-disabled={salvando}
          onClick={(event) => {
            if (salvando) event.preventDefault();
          }}
          className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#ffd21f]/30 bg-[#ffd21f]/10 px-3.5 text-sm font-bold text-[#ffd21f] transition hover:bg-[#ffd21f]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f] ${
            salvando ? "pointer-events-none opacity-50" : ""
          }`}
        >
          Editar questão
        </Link>
      </div>

      <p className="mt-2 text-xs text-[#9fb0c8]">
        {questao.banca} · {questao.assunto}
      </p>

      {textoApoio && (
        <details className="group mt-4 rounded-2xl border border-[#ffd21f]/20 bg-[#081322]">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2.5 text-sm font-extrabold text-[#ffe58a] marker:content-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f] [&::-webkit-details-marker]:hidden">
            Texto de apoio
            <span
              aria-hidden="true"
              className="text-xs font-semibold text-[#9fb0c8] transition group-open:rotate-180"
            >
              ▾
            </span>
          </summary>
          <div className="border-t border-[#ffd21f]/15 px-4 py-3.5">
            <p className="whitespace-pre-line break-words text-sm leading-relaxed text-[#cbd5e1]">
              {questao.texto_apoio}
            </p>
          </div>
        </details>
      )}

      {questao.imagem_url && (
        // eslint-disable-next-line @next/next/no-img-element -- imagem da questão vem do banco como data URI/URL externa
        <img
          src={questao.imagem_url}
          alt="Figura da questão"
          className="mt-4 w-full rounded-2xl bg-[#081322]"
        />
      )}

      <section className="mt-4">
        <h2 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#9fb0c8]">
          Enunciado
        </h2>
        <p className="mt-2 whitespace-pre-line break-words text-base font-semibold leading-relaxed text-white">
          {questao.enunciado}
        </p>
      </section>

      <section className="mt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#9fb0c8]">
            Alternativas
          </h2>
          {questao.correta ? (
            <span className="rounded-full bg-[#ffd21f] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-[#08101f]">
              Gabarito: {questao.correta}
            </span>
          ) : questao.anulada ? (
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-[#cbd5e1]">
              Sem gabarito
            </span>
          ) : null}
        </div>
        <ul className="mt-2.5 space-y-2.5">
          {questao.alternativas.map((alternativa) => {
            const correta = questao.correta === alternativa.letra;
            return (
              <li
                key={alternativa.letra}
                className={`flex items-start gap-3 rounded-2xl border p-3.5 ${
                  correta
                    ? "border-[#ffd21f] bg-[#ffd21f]/10"
                    : "border-white/10 bg-[#081322]"
                }`}
              >
                <span
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-extrabold ${
                    correta
                      ? "bg-[#ffd21f] text-[#08101f]"
                      : "bg-[#17263f] text-[#cbd5e1]"
                  }`}
                >
                  {alternativa.letra}
                </span>
                <span
                  className={`min-w-0 flex-1 whitespace-pre-line break-words text-sm leading-relaxed ${
                    correta ? "font-bold text-white" : "text-[#cbd5e1]"
                  }`}
                >
                  {alternativa.texto}
                </span>
                {correta && (
                  <span className="shrink-0 rounded-full bg-[#ffd21f] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-[#08101f]">
                    Gabarito
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-5">
        <label
          htmlFor={`explicacao-revisao-${questao.id}`}
          className="block text-sm font-extrabold text-[#ffe58a]"
        >
          Explicação da questão
        </label>
        <p className="mt-0.5 text-xs leading-relaxed text-[#9fb0c8]">
          Texto puro, até 3000 caracteres. As quebras de linha serão preservadas.
        </p>
        <textarea
          id={`explicacao-revisao-${questao.id}`}
          value={explicacao}
          onChange={(evento) => {
            const proximo = evento.target.value;
            setExplicacao(proximo);
            onDirtyChange(proximo !== textoSalvo);
            if (erro) setErro("");
            if (aviso) setAviso("");
          }}
          rows={10}
          maxLength={3000}
          disabled={salvando}
          placeholder="Escreva a explicação que o aluno verá depois que o gabarito for liberado."
          className="mt-2 min-h-[220px] w-full resize-y rounded-2xl border border-white/15 bg-[#081322] px-4 py-3.5 text-base leading-relaxed text-[#f1f5f9] caret-[#ffd21f] outline-none transition placeholder:text-[#7c8aa3] focus:border-[#ffd21f] focus:ring-2 focus:ring-[#ffd21f]/20 disabled:cursor-not-allowed disabled:opacity-70 sm:min-h-[260px]"
        />
        <p className="mt-1 text-right text-[11px] tabular-nums text-[#9fb0c8]">
          {explicacao.length}/3000 caracteres
        </p>
      </section>

      {erro && (
        <p
          role="alert"
          className="mt-3 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm leading-relaxed text-rose-100"
        >
          {erro}
        </p>
      )}
      {aviso && (
        <p
          role="status"
          className="mt-3 flex items-start gap-2 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm leading-relaxed text-emerald-100"
        >
          <IconeCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{aviso}</span>
        </p>
      )}

      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => void salvar("revisada")}
          disabled={salvando}
          className={BOTAO_PRIMARIO}
        >
          {acaoSalvando === "revisada" ? (
            <IconeSpinner className="h-5 w-5" />
          ) : (
            <IconeCheck className="h-5 w-5" />
          )}
          {acaoSalvando === "revisada" ? "Aprovando..." : "Aprovar e próxima"}
        </button>
        <button
          type="button"
          onClick={() => void salvar("rascunho")}
          disabled={salvando}
          className={BOTAO_SECUNDARIO_ESCURO}
        >
          {acaoSalvando === "rascunho" && <IconeSpinner className="h-5 w-5" />}
          {acaoSalvando === "rascunho" ? "Salvando..." : "Salvar rascunho"}
        </button>
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={anterior}
          disabled={salvando || !podeAnterior}
          className={BOTAO_NAVEGACAO}
        >
          Anterior
        </button>
        <button
          type="button"
          onClick={pular}
          disabled={salvando || !podePular}
          className={BOTAO_NAVEGACAO}
        >
          Pular
        </button>
      </div>
    </article>
  );
}

export function AdminRevisaoExplicacoes({
  questoes,
  materias,
}: {
  questoes: QuestaoAdmin[];
  materias: MateriaRevisao[];
}) {
  const [lista, setLista] = useState<QuestaoAdmin[]>(questoes);
  const [filtroAno, setFiltroAno] = useState("todos");
  const [filtroMateria, setFiltroMateria] = useState("todas");
  const [indice, setIndice] = useState(0);
  const [dirty, setDirty] = useState(false);

  const onDirtyChange = useCallback((valor: boolean) => setDirty(valor), []);
  const infoMaterias = useMemo(
    () => new Map(materias.map((materia) => [materia.slug, materia])),
    [materias],
  );
  const nomeMateria = useCallback(
    (slug: string) => infoMaterias.get(slug)?.nome ?? nomeFallback(slug),
    [infoMaterias],
  );

  const questoesComExplicacao = useMemo(
    () =>
      lista.filter(
        (q) => q.explicacao_status === "rascunho" || q.explicacao_status === "revisada",
      ),
    [lista],
  );
  const filtradasComExplicacao = useMemo(
    () =>
      questoesComExplicacao.filter((q) => passaFiltros(q, filtroAno, filtroMateria)),
    [questoesComExplicacao, filtroAno, filtroMateria],
  );
  const fila = useMemo(
    () => ordenarFila(filtradasComExplicacao),
    [filtradasComExplicacao],
  );
  const total = filtradasComExplicacao.length;
  const revisadas = filtradasComExplicacao.filter(
    (q) => q.explicacao_status === "revisada",
  ).length;
  const percentual = total > 0 ? Math.round((100 * revisadas) / total) : 0;
  const indiceAtual = fila.length > 0 ? Math.min(indice, fila.length - 1) : 0;
  const questaoAtual = fila[indiceAtual] ?? null;
  const filtroAtivo = filtroAno !== "todos" || filtroMateria !== "todas";
  const temAlgumaExplicacao = questoesComExplicacao.length > 0;

  const anos = useMemo(
    () =>
      [...new Set(questoesComExplicacao.map((q) => q.ano))].sort((a, b) => b - a),
    [questoesComExplicacao],
  );
  const slugsMaterias = useMemo(
    () =>
      [...new Set(questoesComExplicacao.map((q) => q.materia))].sort((a, b) => {
        const ordemA = infoMaterias.get(a)?.ordem ?? Number.MAX_SAFE_INTEGER;
        const ordemB = infoMaterias.get(b)?.ordem ?? Number.MAX_SAFE_INTEGER;
        if (ordemA !== ordemB) return ordemA - ordemB;
        return nomeMateria(a).localeCompare(nomeMateria(b), "pt-BR");
      }),
    [questoesComExplicacao, infoMaterias, nomeMateria],
  );

  const confirmarSaida = useCallback(() => {
    if (!dirty) return true;
    return window.confirm(CONFIRMAR_DESCARTE);
  }, [dirty]);

  useEffect(() => {
    if (!dirty) return;

    const aoSair = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    const aoClicarLink = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const alvo = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!alvo) return;
      if (
        alvo.hasAttribute("download") ||
        (alvo.getAttribute("target") && alvo.getAttribute("target") !== "_self")
      ) {
        return;
      }
      const href = alvo.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("javascript:")) return;
      if (!window.confirm(CONFIRMAR_DESCARTE)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    window.addEventListener("beforeunload", aoSair);
    document.addEventListener("click", aoClicarLink, true);
    return () => {
      window.removeEventListener("beforeunload", aoSair);
      document.removeEventListener("click", aoClicarLink, true);
    };
  }, [dirty]);

  function mudarFiltro(ano: string, materia: string) {
    if (ano === filtroAno && materia === filtroMateria) return;
    if (!confirmarSaida()) return;
    setFiltroAno(ano);
    setFiltroMateria(materia);
    setIndice(0);
    setDirty(false);
  }

  function aoAprovar(id: string, texto: string) {
    const novaLista = lista.map((q) =>
      q.id === id
        ? {
            ...q,
            explicacao: texto,
            explicacao_status: "revisada" as const,
            explicacao_atualizada_em: new Date().toISOString(),
          }
        : q,
    );
    const novaFila = montarFila(novaLista, filtroAno, filtroMateria);
    const proximoIndice = indiceAtual < novaFila.length ? indiceAtual : 0;
    setLista(novaLista);
    setIndice(proximoIndice);
    setDirty(false);
  }

  function aoRascunhoSalvo(id: string, texto: string) {
    setLista((atual) =>
      atual.map((q) =>
        q.id === id
          ? { ...q, explicacao: texto, explicacao_atualizada_em: new Date().toISOString() }
          : q,
      ),
    );
  }

  return (
    <div className="animate-fade-up space-y-4">
      <div>
        <LinkVoltar href="/admin" rotulo="Admin" />
      </div>

      <section>
        <h1 className="text-2xl font-extrabold tracking-tight text-white">
          Revisar explicações
        </h1>
        <p className="mt-1 text-sm text-[#9fb0c8]">
          Revise as explicações em rascunho uma por vez, sem abrir e fechar questões.
        </p>
      </section>

      <section
        aria-label="Progresso da revisão"
        className="rounded-3xl border border-white/10 bg-[#0b1628] p-4 shadow-[0_14px_30px_rgba(0,0,0,0.22)]"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-base font-extrabold tabular-nums text-white">
            {revisadas} de {total} revisadas
          </p>
          <p className="text-xs font-bold tabular-nums text-[#ffd21f]">{percentual}%</p>
        </div>
        <div
          className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[#17263f]"
          role="progressbar"
          aria-label="Progresso das explicações revisadas"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={revisadas}
        >
          <div
            className="h-full rounded-full bg-[#ffd21f] transition-all duration-300"
            style={{ width: `${percentual}%` }}
          />
        </div>
        {filtroAtivo && (
          <p className="mt-1.5 text-[11px] text-[#9fb0c8]">
            Progresso considerando o filtro selecionado.
          </p>
        )}
      </section>

      <section aria-label="Filtros da fila" className="grid gap-2.5 sm:grid-cols-2">
        <label className="block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#9fb0c8]">
          Ano
          <select
            value={filtroAno}
            onChange={(evento) => mudarFiltro(evento.target.value, filtroMateria)}
            className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#081322] px-3 text-sm font-semibold text-white outline-none transition focus:border-[#ffd21f] focus:ring-2 focus:ring-[#ffd21f]/20"
          >
            <option value="todos">Todos os anos</option>
            {anos.map((ano) => (
              <option key={ano} value={String(ano)}>
                {ano}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#9fb0c8]">
          Matéria
          <select
            value={filtroMateria}
            onChange={(evento) => mudarFiltro(filtroAno, evento.target.value)}
            className="mt-1 h-11 w-full rounded-xl border border-white/15 bg-[#081322] px-3 text-sm font-semibold text-white outline-none transition focus:border-[#ffd21f] focus:ring-2 focus:ring-[#ffd21f]/20"
          >
            <option value="todas">Todas as matérias</option>
            {slugsMaterias.map((slug) => (
              <option key={slug} value={slug}>
                {nomeMateria(slug)}
              </option>
            ))}
          </select>
        </label>
      </section>

      {questaoAtual ? (
        <div className="space-y-3">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#9fb0c8]">
            Item {indiceAtual + 1} de {fila.length} na fila de rascunhos
          </p>
          <RevisorItem
            key={`${questaoAtual.id}-${filtroAno}-${filtroMateria}`}
            questao={questaoAtual}
            nomeMateria={nomeMateria(questaoAtual.materia)}
            podePular={indiceAtual < fila.length - 1}
            podeAnterior={indiceAtual > 0}
            onPular={() => {
              setIndice((atual) => Math.min(Math.min(atual, fila.length - 1) + 1, fila.length - 1));
              setDirty(false);
            }}
            onAnterior={() => {
              setIndice((atual) => Math.max(Math.min(atual, fila.length - 1) - 1, 0));
              setDirty(false);
            }}
            onDirtyChange={onDirtyChange}
            onAprovada={aoAprovar}
            onRascunhoSalvo={aoRascunhoSalvo}
          />
        </div>
      ) : (
        <section className="rounded-[28px] border border-white/10 bg-[#0b1628] p-6 text-center shadow-[0_14px_30px_rgba(0,0,0,0.22)]">
          <p className="text-base font-extrabold text-white">
            {total > 0
              ? "Tudo revisado neste filtro"
              : temAlgumaExplicacao
                ? "Nenhuma explicação neste filtro"
                : "Ainda não há explicações cadastradas"}
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[#9fb0c8]">
            {total > 0
              ? "Não há mais explicações em rascunho neste recorte. Ajuste os filtros ou volte ao admin."
              : temAlgumaExplicacao
                ? "Ajuste ou limpe os filtros para ver outras explicações."
                : "Cadastre uma explicação na lista de questões do admin para começar a revisão."}
          </p>
          <div className="mx-auto mt-4 grid max-w-xs gap-2">
            {filtroAtivo && (
              <button
                type="button"
                onClick={() => mudarFiltro("todos", "todas")}
                className={BOTAO_NAVEGACAO}
              >
                Limpar filtros
              </button>
            )}
            <Link
              href="/admin"
              className="inline-flex min-h-[48px] w-full items-center justify-center rounded-2xl border border-white/15 bg-[#081322] px-4 text-sm font-bold text-[#ffd21f] transition hover:border-[#ffd21f]/50 hover:text-[#ffe062] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f]"
            >
              Voltar ao admin
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}

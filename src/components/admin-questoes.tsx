"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import {
  definirLiberarExplicacoes,
  despublicarQuestoesTeste,
  editarQuestao,
  mudarStatusQuestao,
  salvarExplicacaoQuestao,
} from "@/app/actions/admin";
import { classeStatus, rotuloStatus } from "@/lib/admin";
import type { QuestaoAdmin, StatusQuestao } from "@/lib/types";
import { BotaoPendente } from "./botao-pendente";
import { IconeCheck, IconeX } from "./icons";

type Filtro = "todos" | StatusQuestao;
type FiltroExplicacao = "todas" | "sem_explicacao" | "rascunho" | "revisada";

const CAMPO =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 disabled:bg-slate-50";

function normalizar(valor: string): string {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function EditarQuestaoForm({ questao, onFechar }: { questao: QuestaoAdmin; onFechar: () => void }) {
  const [estado, formAction, pendente] = useActionState(editarQuestao, null);
  const [anulada, setAnulada] = useState(questao.anulada);

  return (
    <form action={formAction} className="mt-3 space-y-3 border-t border-slate-200 pt-3">
      <input type="hidden" name="id" value={questao.id} />

      <div>
        <label htmlFor={`assunto-${questao.id}`} className="mb-1 block text-xs font-semibold text-slate-700">
          Assunto
        </label>
        <input
          id={`assunto-${questao.id}`}
          name="assunto"
          type="text"
          required
          defaultValue={questao.assunto}
          disabled={pendente}
          className={CAMPO}
        />
      </div>

      <div>
        <label htmlFor={`enunciado-${questao.id}`} className="mb-1 block text-xs font-semibold text-slate-700">
          Enunciado
        </label>
        <textarea
          id={`enunciado-${questao.id}`}
          name="enunciado"
          required
          rows={5}
          defaultValue={questao.enunciado}
          disabled={pendente}
          className={CAMPO}
        />
      </div>

      <div>
        <label htmlFor={`texto-apoio-${questao.id}`} className="mb-1 block text-xs font-semibold text-slate-700">
          Texto de apoio <span className="font-normal text-slate-400">(opcional)</span>
        </label>
        <textarea
          id={`texto-apoio-${questao.id}`}
          name="texto_apoio"
          rows={4}
          defaultValue={questao.texto_apoio ?? ""}
          disabled={pendente}
          className={CAMPO}
        />
      </div>

      <div>
        <label htmlFor={`imagem-url-${questao.id}`} className="mb-1 block text-xs font-semibold text-slate-700">
          URL da imagem <span className="font-normal text-slate-400">(opcional)</span>
        </label>
        <input
          id={`imagem-url-${questao.id}`}
          name="imagem_url"
          type="text"
          defaultValue={questao.imagem_url ?? ""}
          disabled={pendente}
          className={CAMPO}
        />
      </div>

      <fieldset className="space-y-2" disabled={pendente}>
        <legend className="text-xs font-semibold text-slate-700">Alternativas</legend>
        {questao.alternativas.map((alt) => (
          <div key={alt.letra} className="flex items-start gap-2">
            <span className="mt-2.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-bold text-slate-700">
              {alt.letra}
            </span>
            <textarea
              name={`alternativa-${alt.letra}`}
              aria-label={`Alternativa ${alt.letra}`}
              required
              rows={2}
              defaultValue={alt.texto}
              className={CAMPO}
            />
          </div>
        ))}
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`correta-${questao.id}`} className="mb-1 block text-xs font-semibold text-slate-700">
            Gabarito
          </label>
          <select
            id={`correta-${questao.id}`}
            name="correta"
            defaultValue={questao.correta ?? ""}
            required={!anulada}
            disabled={pendente || anulada}
            className={CAMPO}
          >
            <option value="">Selecione</option>
            {questao.alternativas.map((alt) => (
              <option key={alt.letra} value={alt.letra}>
                {alt.letra}
              </option>
            ))}
          </select>
        </div>
        <label className="mt-5 flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            name="anulada"
            checked={anulada}
            onChange={(evento) => setAnulada(evento.target.checked)}
            disabled={pendente}
            className="h-4 w-4 accent-blue-700"
          />
          Questão anulada
        </label>
      </div>

      <div>
        <label htmlFor={`observacao-${questao.id}`} className="mb-1 block text-xs font-semibold text-slate-700">
          Observação da importação
        </label>
        <textarea
          id={`observacao-${questao.id}`}
          name="observacao_importacao"
          rows={3}
          defaultValue={questao.observacao_importacao ?? ""}
          disabled={pendente}
          className={CAMPO}
          placeholder="Sem observação"
        />
      </div>

      {estado?.error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {estado.error}
        </p>
      )}
      {estado?.message && (
        <p
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
        >
          <IconeCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{estado.message}</span>
        </p>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onFechar}
          disabled={pendente}
          className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-70"
        >
          Fechar
        </button>
        <BotaoPendente
          pendente="Salvando..."
          className="h-11 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white transition hover:bg-blue-800"
        >
          Salvar edição
        </BotaoPendente>
      </div>
      <p className="text-[11px] leading-relaxed text-slate-500">
        Salvar uma edição envia a questão para o status &quot;Em revisão&quot;. A publicação é um passo separado, questão por questão.
      </p>
    </form>
  );
}

function ExplicacaoQuestaoForm({
  questao,
  onFechar,
}: {
  questao: QuestaoAdmin;
  onFechar: () => void;
}) {
  const [estado, formAction, pendente] = useActionState(salvarExplicacaoQuestao, null);
  const [explicacao, setExplicacao] = useState(questao.explicacao ?? "");
  const statusInicial = questao.explicacao_status === "revisada" ? "revisada" : "rascunho";

  return (
    <form action={formAction} className="mt-3 space-y-3 border-t border-slate-200 pt-3">
      <input type="hidden" name="id" value={questao.id} />

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
        <strong className="text-slate-900">Explicação da questão:</strong> texto puro, até 3000
        caracteres. O aluno só vê quando o status for <strong>Revisada</strong> e o gabarito da
        tentativa dele já tiver sido liberado.
      </div>

      <div>
        <label
          htmlFor={`explicacao-${questao.id}`}
          className="mb-1 block text-xs font-semibold text-slate-700"
        >
          Explicação geral
        </label>
        <textarea
          id={`explicacao-${questao.id}`}
          name="explicacao"
          rows={6}
          maxLength={3000}
          value={explicacao}
          onChange={(evento) => setExplicacao(evento.target.value)}
          disabled={pendente}
          className={CAMPO}
          placeholder="Explique o raciocínio da questão, a fundamentação e o caminho para chegar à resposta."
        />
        <p className="mt-1 text-right text-[11px] tabular-nums text-slate-500">
          {explicacao.length}/3000 caracteres
        </p>
      </div>

      <div>
        <label
          htmlFor={`explicacao-status-${questao.id}`}
          className="mb-1 block text-xs font-semibold text-slate-700"
        >
          Status da explicação
        </label>
        <select
          id={`explicacao-status-${questao.id}`}
          name="status"
          defaultValue={statusInicial}
          disabled={pendente}
          className={CAMPO}
        >
          <option value="rascunho">Rascunho (o aluno não vê)</option>
          <option value="revisada">Revisada (liberada para os alunos)</option>
        </select>
      </div>

      <fieldset className="space-y-3" disabled={pendente}>
        <legend className="text-xs font-semibold text-slate-700">
          Explicação por alternativa{" "}
          <span className="font-normal text-slate-400">(opcional)</span>
        </legend>
        {questao.alternativas.map((alt) => (
          <div key={alt.letra}>
            <label
              htmlFor={`explicacao-alt-${questao.id}-${alt.letra}`}
              className="mb-1 block text-[11px] font-semibold text-slate-600"
            >
              Alternativa {alt.letra}
            </label>
            <textarea
              id={`explicacao-alt-${questao.id}-${alt.letra}`}
              name={`explicacao_alternativa-${alt.letra}`}
              rows={2}
              maxLength={3000}
              defaultValue={questao.explicacao_alternativas?.[alt.letra] ?? ""}
              className={CAMPO}
              placeholder="Opcional: explique por que esta alternativa está certa ou errada."
            />
          </div>
        ))}
      </fieldset>

      {estado?.error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
        >
          {estado.error}
        </p>
      )}
      {estado?.message && (
        <p
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
        >
          <IconeCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{estado.message}</span>
        </p>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onFechar}
          disabled={pendente}
          className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-70"
        >
          Fechar
        </button>
        <BotaoPendente
          pendente="Salvando..."
          className="h-11 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white transition hover:bg-blue-800"
        >
          Salvar explicação
        </BotaoPendente>
      </div>
    </form>
  );
}

function QuestaoAdminCard({
  questao,
  abrirEdicaoInicial = false,
}: {
  questao: QuestaoAdmin;
  abrirEdicaoInicial?: boolean;
}) {
  const [editando, setEditando] = useState(abrirEdicaoInicial);
  const [editandoExplicacao, setEditandoExplicacao] = useState(false);
  const [estadoStatus, acaoStatus, pendenteStatus] = useActionState(mudarStatusQuestao, null);
  const explicacaoRevisada = questao.explicacao_status === "revisada";
  const explicacaoRascunho = questao.explicacao_status === "rascunho";

  return (
    <article
      id={`questao-${questao.id}`}
      className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-sm font-bold text-slate-900">
          {questao.numero ? `Q${questao.numero}` : "Sem número"}
        </span>
        <span className="text-xs text-slate-500">
          {questao.banca} · {questao.ano} · {questao.materia}
        </span>
        {questao.is_teste && (
          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 ring-1 ring-blue-200">
            Teste
          </span>
        )}
        {questao.anulada && (
          <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700 ring-1 ring-rose-200">
            Anulada
          </span>
        )}
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ${
            explicacaoRevisada
              ? "bg-emerald-50 text-emerald-800 ring-emerald-200"
              : explicacaoRascunho
                ? "bg-amber-50 text-amber-800 ring-amber-200"
                : "bg-slate-100 text-slate-600 ring-slate-200"
          }`}
        >
          {explicacaoRevisada
            ? "Explicação revisada"
            : explicacaoRascunho
              ? "Explicação em rascunho"
              : "Sem explicação"}
        </span>
        <span
          className={`ml-auto rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${classeStatus(questao.status)}`}
        >
          {rotuloStatus(questao.status)}
        </span>
      </div>

      <p className="mt-1 text-xs font-medium text-slate-500">{questao.assunto}</p>
      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">{questao.enunciado}</p>

      {questao.observacao_importacao && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
            Observação da importação
          </p>
          <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-amber-900">
            {questao.observacao_importacao}
          </p>
        </div>
      )}

      {estadoStatus?.error && (
        <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {estadoStatus.error}
        </p>
      )}
      {estadoStatus?.message && (
        <p
          role="status"
          className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
        >
          <IconeCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{estadoStatus.message}</span>
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setEditando((valor) => !valor)}
          aria-expanded={editando}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          {editando ? <IconeX className="h-4 w-4" /> : null}
          {editando ? "Fechar edição" : "Editar"}
        </button>

        <button
          type="button"
          onClick={() => setEditandoExplicacao((valor) => !valor)}
          aria-expanded={editandoExplicacao}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          {editandoExplicacao ? <IconeX className="h-4 w-4" /> : null}
          {editandoExplicacao
            ? "Fechar explicação"
            : questao.explicacao_status === "sem_explicacao"
              ? "Escrever explicação"
              : "Editar explicação"}
        </button>

        {questao.status === "publicado" ? (
          <form action={acaoStatus}>
            <input type="hidden" name="id" value={questao.id} />
            <input type="hidden" name="status" value="rascunho" />
            <BotaoPendente
              pendente="Alterando..."
              disabled={pendenteStatus}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Voltar a rascunho
            </BotaoPendente>
          </form>
        ) : (
          <>
            <form action={acaoStatus}>
              <input type="hidden" name="id" value={questao.id} />
              <input type="hidden" name="status" value="revisao" />
              <BotaoPendente
                pendente="Alterando..."
                disabled={pendenteStatus}
                className="h-10 rounded-xl border border-amber-200 bg-amber-50 px-3.5 text-sm font-semibold text-amber-800 transition hover:bg-amber-100"
              >
                Em revisão
              </BotaoPendente>
            </form>
            <form
              action={acaoStatus}
              onSubmit={(evento) => {
                const rotulo = questao.numero ? `Q${questao.numero}` : "esta questão";
                if (
                  !window.confirm(
                    `Publicar ${rotulo}? Ela ficará disponível nos simulados até ser despublicada.`,
                  )
                ) {
                  evento.preventDefault();
                }
              }}
            >
              <input type="hidden" name="id" value={questao.id} />
              <input type="hidden" name="status" value="publicado" />
              <BotaoPendente
                pendente="Publicando..."
                disabled={pendenteStatus}
                className="h-10 rounded-xl bg-emerald-700 px-3.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
              >
                Publicar esta questão
              </BotaoPendente>
            </form>
          </>
        )}
      </div>

      {editando && <EditarQuestaoForm questao={questao} onFechar={() => setEditando(false)} />}
      {editandoExplicacao && (
        <ExplicacaoQuestaoForm
          questao={questao}
          onFechar={() => setEditandoExplicacao(false)}
        />
      )}
    </article>
  );
}

export function AdminQuestoes({
  questoes,
  liberarExplicacoesTodos = true,
  editarInicial = null,
}: {
  questoes: QuestaoAdmin[];
  liberarExplicacoesTodos?: boolean;
  editarInicial?: string | null;
}) {
  const alvoEdicao =
    editarInicial && questoes.some((questao) => questao.id === editarInicial)
      ? editarInicial
      : null;
  const [filtro, setFiltro] = useState<Filtro>(alvoEdicao ? "todos" : "rascunho");
  const [filtroExplicacao, setFiltroExplicacao] = useState<FiltroExplicacao>("todas");
  const [busca, setBusca] = useState("");
  useEffect(() => {
    if (!alvoEdicao) return;
    const elemento = document.getElementById(`questao-${alvoEdicao}`);
    elemento?.scrollIntoView({ block: "start" });
  }, [alvoEdicao]);
  const [estadoLote, acaoLote, pendenteLote] = useActionState(despublicarQuestoesTeste, null);
  const [estadoConfig, acaoConfig, pendenteConfig] = useActionState(
    definirLiberarExplicacoes,
    null,
  );
  const publicadasTeste = questoes.filter(
    (questao) =>
      questao.status === "publicado" &&
      questao.banca.trim().toLocaleLowerCase("pt-BR") === "teste",
  ).length;

  const contagens = useMemo(() => {
    const base: Record<Filtro, number> = {
      todos: questoes.length,
      rascunho: 0,
      revisao: 0,
      possivelmente_desatualizada: 0,
      publicado: 0,
    };
    for (const q of questoes) base[q.status] += 1;
    return base;
  }, [questoes]);

  const contagensExplicacao = useMemo(() => {
    const base: Record<FiltroExplicacao, number> = {
      todas: questoes.length,
      sem_explicacao: 0,
      rascunho: 0,
      revisada: 0,
    };
    for (const q of questoes) base[q.explicacao_status] += 1;
    return base;
  }, [questoes]);

  const filtradas = useMemo(() => {
    const termo = normalizar(busca.trim());
    return questoes.filter((q) => {
      if (filtro !== "todos" && q.status !== filtro) return false;
      if (filtroExplicacao !== "todas" && q.explicacao_status !== filtroExplicacao) return false;
      if (!termo) return true;
      const alvo = normalizar(
        [
          q.numero ? `q${q.numero}` : "",
          q.assunto,
          q.enunciado,
          q.materia,
          q.banca,
          String(q.ano),
          q.observacao_importacao ?? "",
          q.explicacao ?? "",
          ...Object.values(q.explicacao_alternativas ?? {}),
        ].join(" "),
      );
      return alvo.includes(termo);
    });
  }, [questoes, filtro, filtroExplicacao, busca]);

  const abas: { valor: Filtro; rotulo: string }[] = [
    { valor: "rascunho", rotulo: "Rascunho" },
    { valor: "revisao", rotulo: "Em revisão" },
    { valor: "possivelmente_desatualizada", rotulo: "Possivelmente desatualizada" },
    { valor: "publicado", rotulo: "Publicadas" },
    { valor: "todos", rotulo: "Todas" },
  ];

  const abasExplicacao: { valor: FiltroExplicacao; rotulo: string }[] = [
    { valor: "todas", rotulo: "Todas" },
    { valor: "sem_explicacao", rotulo: "Sem explicação" },
    { valor: "rascunho", rotulo: "Rascunho" },
    { valor: "revisada", rotulo: "Revisadas" },
  ];

  return (
    <div className="space-y-3">
      <form
        action={acaoConfig}
        className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4 text-xs leading-relaxed text-blue-900"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900">
              Liberar explicações para todos os planos
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Ligada por padrão no período de testes: Recruta também recebe explicações em todos os
              modos. Desligada, vale a regra por plano: Recruta só no simulado diário; Soldado e
              Comando, dentro da validade, em todos os modos.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <label className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700">
              <input
                type="checkbox"
                name="liberar"
                defaultChecked={liberarExplicacoesTodos}
                disabled={pendenteConfig}
                className="h-4 w-4 accent-blue-700"
              />
              Ativa
            </label>
            <BotaoPendente
              pendente="Salvando..."
              disabled={pendenteConfig}
              className="h-11 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white transition hover:bg-blue-800"
            >
              Salvar
            </BotaoPendente>
          </div>
        </div>
        {estadoConfig?.error && (
          <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {estadoConfig.error}
          </p>
        )}
        {estadoConfig?.message && (
          <p
            role="status"
            className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
          >
            <IconeCheck className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{estadoConfig.message}</span>
          </p>
        )}
      </form>

      <div className="rounded-2xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-xs leading-relaxed text-blue-900">
        Revise cada questão e publique <strong>uma por vez</strong>. Questões publicadas entram no sorteio dos simulados;
        as demais ficam fora.
      </div>

      {publicadasTeste > 0 && (
        <form
          action={acaoLote}
          onSubmit={(evento) => {
            if (
              !window.confirm(
                `Despublicar ${publicadasTeste} ${publicadasTeste === 1 ? "questão" : "questões"} da banca "Teste"? Elas deixarão de aparecer nos simulados.`,
              )
            ) {
              evento.preventDefault();
            }
          }}
          className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5"
        >
          <p className="text-xs leading-relaxed text-amber-900">
            Há <strong>{publicadasTeste}</strong>{" "}
            {publicadasTeste === 1 ? "questão publicada" : "questões publicadas"} da banca{" "}
            <strong>Teste</strong>.
          </p>
          <BotaoPendente
            pendente="Despublicando..."
            disabled={pendenteLote}
            className="mt-2 h-10 rounded-xl bg-amber-800 px-3.5 text-sm font-semibold text-white transition hover:bg-amber-900"
          >
            Despublicar questões da banca &quot;Teste&quot; ({publicadasTeste})
          </BotaoPendente>
        </form>
      )}
      {estadoLote?.error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
        >
          {estadoLote.error}
        </p>
      )}
      {estadoLote?.message && (
        <p
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
        >
          <IconeCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{estadoLote.message}</span>
        </p>
      )}

      <div>
        <label htmlFor="busca-admin" className="sr-only">
          Buscar questões
        </label>
        <input
          id="busca-admin"
          type="search"
          value={busca}
          onChange={(evento) => setBusca(evento.target.value)}
          placeholder="Buscar por número, assunto, enunciado, matéria..."
          className={CAMPO}
        />
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filtrar por status">
          {abas.map((aba) => {
            const ativa = filtro === aba.valor;
            return (
              <button
                key={aba.valor}
                type="button"
                role="tab"
                aria-selected={ativa}
                onClick={() => setFiltro(aba.valor)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition ${
                  ativa
                    ? "bg-blue-700 text-white ring-blue-700"
                    : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50"
                }`}
              >
                {aba.rotulo} ({contagens[aba.valor]})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por explicação">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
            Explicação:
          </span>
          {abasExplicacao.map((aba) => {
            const ativa = filtroExplicacao === aba.valor;
            return (
              <button
                key={aba.valor}
                type="button"
                aria-pressed={ativa}
                onClick={() => setFiltroExplicacao(aba.valor)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition ${
                  ativa
                    ? "bg-emerald-700 text-white ring-emerald-700"
                    : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50"
                }`}
              >
                {aba.rotulo} ({contagensExplicacao[aba.valor]})
              </button>
            );
          })}
        </div>

        <p className="text-xs text-slate-600">
          {contagensExplicacao.sem_explicacao === 0
            ? "Todas as questões já têm explicação cadastrada."
            : `Faltam ${contagensExplicacao.sem_explicacao} ${
                contagensExplicacao.sem_explicacao === 1 ? "questão" : "questões"
              } sem explicação.`}
        </p>
      </div>

      {filtradas.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-6 text-center">
          <p className="text-sm font-semibold text-slate-900">Nenhuma questão encontrada</p>
          <p className="mt-1 text-sm text-slate-600">Ajuste o filtro ou a busca.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtradas.map((questao) => (
            <QuestaoAdminCard
              key={questao.id}
              questao={questao}
              abrirEdicaoInicial={alvoEdicao === questao.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}

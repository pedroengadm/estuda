"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import {
  IconeArquivo,
  IconeSetaEsquerda,
  IconeSpinner,
} from "@/components/icons";
import { BOTAO_PRIMARIO, BOTAO_SUAVE } from "@/components/ui";
import {
  alterarStatusMaterial,
  confirmarNovoMaterial,
  confirmarSubstituicaoArquivo,
  excluirMaterial,
  prepararUploadPdf,
  salvarMetadadosMaterial,
  salvarPlano,
} from "@/app/actions/materiais-admin";
import { mensagemDeErro } from "@/lib/errors";
import {
  BUCKET_MATERIAIS,
  CATEGORIAS_MATERIAIS,
  formatarBytes,
  LIMITE_PDF_BYTES,
  nomeParecePdf,
  rotuloCategoria,
} from "@/lib/materiais";
import { createClient } from "@/lib/supabase/client";
import type { MaterialAdmin, Plano, UsoStorage } from "@/lib/types";

type ConcursoOpcao = { id: string; nome: string };

type UploadDireto =
  | { ok: true; path: string; tamanho: number; nome: string }
  | { ok: false; error: string };

async function enviarPdfDireto(file: File): Promise<UploadDireto> {
  if (!nomeParecePdf(file.name)) return { ok: false, error: "Envie apenas arquivos PDF." };
  if (file.size <= 0) return { ok: false, error: "O arquivo está vazio." };
  if (file.size > LIMITE_PDF_BYTES) return { ok: false, error: "O PDF deve ter no máximo 20 MB." };

  const prep = await prepararUploadPdf(file.name, file.size);
  if (!prep.ok) return { ok: false, error: prep.error };

  const supabase = createClient();
  const { error } = await supabase.storage
    .from(BUCKET_MATERIAIS)
    .uploadToSignedUrl(prep.path, prep.token, file, { contentType: "application/pdf" });
  if (error) {
    return { ok: false, error: mensagemDeErro(error, "Não foi possível enviar o PDF ao Storage.") };
  }
  return { ok: true, path: prep.path, tamanho: file.size, nome: file.name };
}

function Aviso({ tipo, texto }: { tipo: "ok" | "erro"; texto: string }) {
  return (
    <p
      role={tipo === "erro" ? "alert" : "status"}
      className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
        tipo === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"
      }`}
    >
      {texto}
    </p>
  );
}

function CamposMaterial({
  concursoId,
  setConcursoId,
  categoria,
  setCategoria,
  modulo,
  setModulo,
  titulo,
  setTitulo,
  descricao,
  setDescricao,
  ordem,
  setOrdem,
  concursos,
  planos,
  planosSelecionados,
  togglePlano,
}: {
  concursoId: string;
  setConcursoId: (v: string) => void;
  categoria: string;
  setCategoria: (v: string) => void;
  modulo: string;
  setModulo: (v: string) => void;
  titulo: string;
  setTitulo: (v: string) => void;
  descricao: string;
  setDescricao: (v: string) => void;
  ordem: number;
  setOrdem: (v: number) => void;
  concursos: ConcursoOpcao[];
  planos: Plano[];
  planosSelecionados: string[];
  togglePlano: (id: string) => void;
}) {
  const input =
    "h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20";
  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="text-xs font-semibold text-slate-700">
          Concurso
          <select
            value={concursoId}
            onChange={(e) => setConcursoId(e.target.value)}
            className={`mt-1 ${input}`}
          >
            {concursos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-semibold text-slate-700">
          Categoria
          <select
            value={categoria}
            onChange={(e) => setCategoria(e.target.value)}
            className={`mt-1 ${input}`}
          >
            {CATEGORIAS_MATERIAIS.map((c) => (
              <option key={c.valor} value={c.valor}>
                {c.rotulo}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="grid gap-2 sm:grid-cols-[1fr_110px]">
        <label className="text-xs font-semibold text-slate-700">
          Módulo (opcional)
          <input
            value={modulo}
            onChange={(e) => setModulo(e.target.value)}
            placeholder="Ex.: Módulo 1 — Língua Portuguesa"
            className={`mt-1 ${input}`}
          />
        </label>
        <label className="text-xs font-semibold text-slate-700">
          Ordem
          <input
            type="number"
            min={0}
            value={ordem}
            onChange={(e) => setOrdem(Number(e.target.value) || 0)}
            className={`mt-1 ${input}`}
          />
        </label>
      </div>
      <label className="block text-xs font-semibold text-slate-700">
        Título
        <input
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          maxLength={160}
          required
          className={`mt-1 ${input}`}
        />
      </label>
      <label className="block text-xs font-semibold text-slate-700">
        Descrição
        <textarea
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          rows={2}
          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
        />
      </label>
      <fieldset>
        <legend className="text-xs font-semibold text-slate-700">
          Planos com acesso (marque ao menos um)
        </legend>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {planos.map((plano) => {
            const marcado = planosSelecionados.includes(plano.id);
            return (
              <label
                key={plano.id}
                className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-3.5 text-xs font-semibold ${
                  marcado
                    ? "bg-blue-700 text-white"
                    : "bg-white text-slate-700 shadow-sm shadow-slate-200/70"
                } ${!plano.ativo ? "opacity-50" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={marcado}
                  onChange={() => togglePlano(plano.id)}
                  className="h-4 w-4 accent-blue-700"
                />
                {plano.nome}
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}

function FormPlano({ plano }: { plano: Plano }) {
  const router = useRouter();
  const [nome, setNome] = useState(plano.nome);
  const [descricao, setDescricao] = useState(plano.descricao ?? "");
  const [ordem, setOrdem] = useState(plano.ordem);
  const [ativo, setAtivo] = useState(plano.ativo);
  const [salvando, setSalvando] = useState(false);
  const [feedback, setFeedback] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setFeedback(null);
    const r = await salvarPlano({ id: plano.id, nome, descricao, ordem, ativo });
    setSalvando(false);
    setFeedback(r.ok ? { tipo: "ok", texto: r.message } : { tipo: "erro", texto: r.error });
    if (r.ok) router.refresh();
  }

  return (
    <form
      onSubmit={(e) => void salvar(e)}
      className="rounded-2xl bg-slate-50 p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
          {plano.codigo}
        </p>
        {plano.codigo === "recruta" && (
          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
            sempre ativo
          </span>
        )}
      </div>
      <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_80px]">
        <input
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          required
          maxLength={80}
          aria-label={`Nome do plano ${plano.codigo}`}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900"
        />
        <input
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          placeholder="Descrição"
          aria-label={`Descrição do plano ${plano.codigo}`}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900"
        />
        <input
          type="number"
          min={0}
          value={ordem}
          onChange={(e) => setOrdem(Number(e.target.value) || 0)}
          aria-label={`Ordem do plano ${plano.codigo}`}
          className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900"
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={ativo}
            disabled={plano.codigo === "recruta"}
            onChange={(e) => setAtivo(e.target.checked)}
            className="h-4 w-4 accent-blue-700"
          />
          Ativo
        </label>
        <button type="submit" disabled={salvando} className={BOTAO_SUAVE}>
          {salvando ? "Salvando..." : "Salvar plano"}
        </button>
      </div>
      {feedback && (
        <div className="mt-2">
          <Aviso tipo={feedback.tipo} texto={feedback.texto} />
        </div>
      )}
    </form>
  );
}

function FormNovoMaterial({
  planos,
  concursos,
}: {
  planos: Plano[];
  concursos: ConcursoOpcao[];
}) {
  const router = useRouter();
  const [concursoId, setConcursoId] = useState(concursos[0]?.id ?? "");
  const [categoria, setCategoria] = useState<string>("provas");
  const [modulo, setModulo] = useState("");
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [ordem, setOrdem] = useState(0);
  const [planosSelecionados, setPlanosSelecionados] = useState<string[]>(
    planos.filter((p) => p.ativo).map((p) => p.id),
  );
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const [status, setStatus] = useState("");
  const [feedback, setFeedback] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  function togglePlano(id: string) {
    setPlanosSelecionados((atual) =>
      atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id],
    );
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    if (!arquivo) {
      setFeedback({ tipo: "erro", texto: "Escolha um PDF." });
      return;
    }
    if (planosSelecionados.length === 0) {
      setFeedback({ tipo: "erro", texto: "Marque ao menos um plano com acesso." });
      return;
    }
    if (!concursoId) {
      setFeedback({ tipo: "erro", texto: "Escolha o concurso." });
      return;
    }

    setEnviando(true);
    setStatus("Enviando PDF direto para o Storage privado...");
    const upload = await enviarPdfDireto(arquivo);
    if (!upload.ok) {
      setEnviando(false);
      setStatus("");
      setFeedback({ tipo: "erro", texto: upload.error });
      return;
    }

    setStatus("Servidor conferindo tipo, tamanho e assinatura do PDF...");
    const r = await confirmarNovoMaterial({
      dados: {
        concurso_id: concursoId,
        categoria,
        modulo,
        titulo,
        descricao,
        ordem,
        planos: planosSelecionados,
      },
      arquivo_path: upload.path,
      arquivo_nome: upload.nome,
      arquivo_tamanho: upload.tamanho,
    });
    setEnviando(false);
    setStatus("");
    setFeedback(r.ok ? { tipo: "ok", texto: r.message } : { tipo: "erro", texto: r.error });
    if (r.ok) {
      setTitulo("");
      setDescricao("");
      setModulo("");
      setOrdem(0);
      setArquivo(null);
      setFileKey((k) => k + 1);
      router.refresh();
    }
  }

  return (
    <form onSubmit={(e) => void enviar(e)} className="space-y-3 rounded-3xl bg-white p-5 shadow-sm shadow-slate-200/70">
      <h2 className="text-sm font-bold text-slate-900">Enviar novo PDF</h2>
      <p className="text-xs leading-relaxed text-slate-600">
        O arquivo vai direto do navegador para o bucket privado com autorização temporária. Só depois
        o servidor valida PDF, tamanho e assinatura; o material nasce despublicado.
      </p>
      <CamposMaterial
        concursoId={concursoId}
        setConcursoId={setConcursoId}
        categoria={categoria}
        setCategoria={setCategoria}
        modulo={modulo}
        setModulo={setModulo}
        titulo={titulo}
        setTitulo={setTitulo}
        descricao={descricao}
        setDescricao={setDescricao}
        ordem={ordem}
        setOrdem={setOrdem}
        concursos={concursos}
        planos={planos}
        planosSelecionados={planosSelecionados}
        togglePlano={togglePlano}
      />
      <label className="block text-xs font-semibold text-slate-700">
        Arquivo PDF (máximo 20 MB)
        <input
          key={fileKey}
          type="file"
          accept="application/pdf,.pdf"
          onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
          className="mt-1 block w-full rounded-xl border border-slate-200 bg-white p-2 text-sm text-slate-700"
        />
      </label>
      {status && (
        <p className="flex items-center gap-2 text-xs font-semibold text-blue-700">
          <IconeSpinner className="h-4 w-4" />
          {status}
        </p>
      )}
      {feedback && <Aviso tipo={feedback.tipo} texto={feedback.texto} />}
      <button type="submit" disabled={enviando} className={BOTAO_PRIMARIO}>
        {enviando ? (
          <>
            <IconeSpinner className="h-5 w-5" />
            Enviando...
          </>
        ) : (
          <>
            <IconeArquivo className="h-5 w-5" />
            Enviar PDF
          </>
        )}
      </button>
    </form>
  );
}

function FormEditarMaterial({
  material,
  planos,
  concursos,
}: {
  material: MaterialAdmin;
  planos: Plano[];
  concursos: ConcursoOpcao[];
}) {
  const router = useRouter();
  const [concursoId, setConcursoId] = useState(material.concurso_id);
  const [categoria, setCategoria] = useState<string>(material.categoria);
  const [modulo, setModulo] = useState(material.modulo ?? "");
  const [titulo, setTitulo] = useState(material.titulo);
  const [descricao, setDescricao] = useState(material.descricao ?? "");
  const [ordem, setOrdem] = useState(material.ordem);
  const [planosSelecionados, setPlanosSelecionados] = useState(
    material.planos.map((p) => p.id),
  );
  const [salvando, setSalvando] = useState(false);
  const [substituindo, setSubstituindo] = useState(false);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [feedback, setFeedback] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  function togglePlano(id: string) {
    setPlanosSelecionados((atual) =>
      atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id],
    );
  }

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    if (planosSelecionados.length === 0) {
      setFeedback({ tipo: "erro", texto: "Marque ao menos um plano com acesso." });
      return;
    }
    setSalvando(true);
    const r = await salvarMetadadosMaterial({
      id: material.id,
      dados: {
        concurso_id: concursoId,
        categoria,
        modulo,
        titulo,
        descricao,
        ordem,
        planos: planosSelecionados,
      },
    });
    setSalvando(false);
    setFeedback(r.ok ? { tipo: "ok", texto: r.message } : { tipo: "erro", texto: r.error });
    if (r.ok) router.refresh();
  }

  async function substituir(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    if (!arquivo) {
      setFeedback({ tipo: "erro", texto: "Escolha um novo PDF." });
      return;
    }
    setSubstituindo(true);
    const upload = await enviarPdfDireto(arquivo);
    if (!upload.ok) {
      setSubstituindo(false);
      setFeedback({ tipo: "erro", texto: upload.error });
      return;
    }
    const r = await confirmarSubstituicaoArquivo({
      material_id: material.id,
      arquivo_path: upload.path,
      arquivo_nome: upload.nome,
      arquivo_tamanho: upload.tamanho,
    });
    setSubstituindo(false);
    setFeedback(r.ok ? { tipo: "ok", texto: r.message } : { tipo: "erro", texto: r.error });
    if (r.ok) {
      setArquivo(null);
      setFileKey((k) => k + 1);
      router.refresh();
    }
  }

  return (
    <div className="mt-3 space-y-4 border-t border-slate-100 pt-4">
      <form onSubmit={(e) => void salvar(e)} className="space-y-3">
        <CamposMaterial
          concursoId={concursoId}
          setConcursoId={setConcursoId}
          categoria={categoria}
          setCategoria={setCategoria}
          modulo={modulo}
          setModulo={setModulo}
          titulo={titulo}
          setTitulo={setTitulo}
          descricao={descricao}
          setDescricao={setDescricao}
          ordem={ordem}
          setOrdem={setOrdem}
          concursos={concursos}
          planos={planos}
          planosSelecionados={planosSelecionados}
          togglePlano={togglePlano}
        />
        <button type="submit" disabled={salvando} className={BOTAO_SUAVE}>
          {salvando ? "Salvando..." : "Salvar alterações"}
        </button>
      </form>

      <form onSubmit={(e) => void substituir(e)} className="rounded-2xl bg-slate-50 p-3.5">
        <p className="text-xs font-bold text-slate-900">Substituir PDF</p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
          O novo arquivo é validado antes de trocar o atual; o antigo só é removido depois.
        </p>
        <input
          key={fileKey}
          type="file"
          accept="application/pdf,.pdf"
          onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
          className="mt-2 block w-full rounded-xl border border-slate-200 bg-white p-2 text-xs text-slate-700"
        />
        <button type="submit" disabled={substituindo} className={`mt-2 ${BOTAO_SUAVE}`}>
          {substituindo ? "Validando..." : "Substituir PDF"}
        </button>
      </form>

      {feedback && <Aviso tipo={feedback.tipo} texto={feedback.texto} />}
    </div>
  );
}

function MaterialCard({
  material,
  planos,
  concursos,
}: {
  material: MaterialAdmin;
  planos: Plano[];
  concursos: ConcursoOpcao[];
}) {
  const router = useRouter();
  const [ocupado, setOcupado] = useState(false);
  const [feedback, setFeedback] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  async function mudarStatus(status: "publicado" | "despublicado") {
    setOcupado(true);
    setFeedback(null);
    const r = await alterarStatusMaterial(material.id, status);
    setOcupado(false);
    setFeedback(r.ok ? { tipo: "ok", texto: r.message } : { tipo: "erro", texto: r.error });
    if (r.ok) router.refresh();
  }

  async function excluir() {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Excluir o material "${material.titulo}" e remover o PDF do Storage?`)
    ) {
      return;
    }
    setOcupado(true);
    setFeedback(null);
    const r = await excluirMaterial(material.id);
    setOcupado(false);
    setFeedback(r.ok ? { tipo: "ok", texto: r.message } : { tipo: "erro", texto: r.error });
    if (r.ok) router.refresh();
  }

  const publicado = material.status === "publicado";
  return (
    <li className="rounded-3xl bg-white p-4 shadow-sm shadow-slate-200/70">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span
          className={`rounded-full px-2.5 py-1 font-semibold ${
            publicado ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-700"
          }`}
        >
          {publicado ? "Publicado" : "Despublicado"}
        </span>
        <span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-blue-700">
          {rotuloCategoria(material.categoria)}
        </span>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">
          {material.concurso_nome}
        </span>
        {material.modulo && (
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">
            {material.modulo}
          </span>
        )}
        <span className="ml-auto text-slate-600">
          {formatarBytes(material.arquivo_tamanho_bytes)}
        </span>
      </div>
      <h3 className="mt-2 text-base font-bold text-slate-900">{material.titulo}</h3>
      {material.descricao && (
        <p className="mt-1 text-xs leading-relaxed text-slate-600">{material.descricao}</p>
      )}
      <p className="mt-1.5 text-xs text-slate-600">
        {material.arquivo_nome_original} · Planos:{" "}
        {material.planos.map((p) => p.nome).join(", ") || "—"}
      </p>
      <p className="mt-1 text-[11px] text-slate-500">
        {material.arquivo_validado_em
          ? `Arquivo validado pelo servidor em ${new Date(material.arquivo_validado_em).toLocaleString("pt-BR", { timeZone: "America/Bahia" })}`
          : "Arquivo ainda não validado"}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <a
          href={`/api/admin/materiais/${material.id}/arquivo`}
          target="_blank"
          rel="noopener noreferrer"
          className={BOTAO_SUAVE}
        >
          Ver PDF
        </a>
        {publicado ? (
          <button
            type="button"
            disabled={ocupado}
            onClick={() => void mudarStatus("despublicado")}
            className={BOTAO_SUAVE}
          >
            Despublicar
          </button>
        ) : (
          <button
            type="button"
            disabled={ocupado || !material.arquivo_validado_em}
            onClick={() => void mudarStatus("publicado")}
            className={BOTAO_SUAVE}
          >
            Publicar
          </button>
        )}
        <button
          type="button"
          disabled={ocupado}
          onClick={() => void excluir()}
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-rose-50 px-4 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
        >
          Excluir
        </button>
      </div>

      {feedback && (
        <div className="mt-2">
          <Aviso tipo={feedback.tipo} texto={feedback.texto} />
        </div>
      )}

      <details className="mt-3">
        <summary className="cursor-pointer text-sm font-semibold text-blue-700">
          Editar material / substituir PDF
        </summary>
        <FormEditarMaterial material={material} planos={planos} concursos={concursos} />
      </details>
    </li>
  );
}

export function AdminMateriais({
  planos,
  materiais,
  concursos,
  usoStorage,
}: {
  planos: Plano[];
  materiais: MaterialAdmin[];
  concursos: ConcursoOpcao[];
  usoStorage: UsoStorage;
}) {
  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/admin"
          className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-blue-700 transition hover:text-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <IconeSetaEsquerda className="h-4 w-4" />
          Admin
        </Link>
      </div>

      <section>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Materiais e planos
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Envie PDFs, edite materiais, escolha os planos com acesso e renomeie os planos.
        </p>
      </section>

      <section
        aria-label="Uso do Storage"
        className="rounded-3xl bg-white p-4 shadow-sm shadow-slate-200/70"
      >
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-600">
          Storage de materiais
        </p>
        {usoStorage.ok ? (
          <>
            <p className="mt-1 text-lg font-extrabold tabular-nums text-slate-900">
              {formatarBytes(usoStorage.bytes)}{" "}
              <span className="text-sm font-semibold text-slate-600">
                usados de {formatarBytes(usoStorage.limiteBytes)} do limite do Storage
              </span>
            </p>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-600"
                style={{
                  width: `${Math.min(100, (usoStorage.bytes / usoStorage.limiteBytes) * 100)}%`,
                }}
              />
            </div>
            <p className="mt-1.5 text-xs text-slate-600">
              {usoStorage.arquivos} {usoStorage.arquivos === 1 ? "arquivo" : "arquivos"} no bucket
              privado materiais.
            </p>
          </>
        ) : (
          <p className="mt-1 text-sm text-amber-800">{usoStorage.erro}</p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">Planos</h2>
        <p className="text-xs leading-relaxed text-slate-600">
          Os nomes podem mudar; os códigos recruta, soldado e comando ficam fixos. O Recruta é
          o plano inicial e sempre ativo.
        </p>
        <div className="space-y-3">
          {planos.map((plano) => (
            <FormPlano key={plano.id} plano={plano} />
          ))}
        </div>
      </section>

      <FormNovoMaterial planos={planos} concursos={concursos} />

      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">
          Materiais cadastrados ({materiais.length})
        </h2>
        {materiais.length === 0 ? (
          <p className="rounded-2xl bg-white p-5 text-center text-sm text-slate-600 shadow-sm shadow-slate-200/70">
            Nenhum material ainda. Envie o primeiro PDF acima.
          </p>
        ) : (
          <ul className="space-y-3">
            {materiais.map((material) => (
              <MaterialCard
                key={material.id}
                material={material}
                planos={planos}
                concursos={concursos}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

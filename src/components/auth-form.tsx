"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { cadastrar, entrar } from "@/app/actions/auth";
import { IconeCheck, IconeSpinner } from "./icons";

const CAMPO =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 disabled:bg-slate-50";

const BOTAO =
  "mt-1 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 text-base font-semibold text-white shadow-sm shadow-blue-700/20 transition hover:bg-blue-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70";

type ConcursoInfo = {
  concursoId?: string;
  cargoId?: string;
  concursoNome: string;
  cargoNome: string;
};

type Props =
  | { modo: "login"; concurso?: undefined }
  | { modo: "cadastro"; concurso?: ConcursoInfo };

function MostrarSenhaBtn({ visivel, onClick }: { visivel: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="absolute inset-y-0 right-0 px-4 text-xs font-semibold text-blue-700 hover:text-blue-800"
      aria-label={visivel ? "Ocultar senha" : "Mostrar senha"}
    >
      {visivel ? "Ocultar" : "Mostrar"}
    </button>
  );
}

export function AuthForm(props: Props) {
  const modo = props.modo;
  const [estado, formAction, pendente] = useActionState(modo === "login" ? entrar : cadastrar, null);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const tipoSenha = mostrarSenha ? "text" : "password";

  return (
    <form
      action={formAction}
      noValidate
      className="rounded-3xl border border-slate-200 bg-white/90 p-5 shadow-sm shadow-slate-200/60 backdrop-blur"
    >
      {modo === "cadastro" && props.concurso && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">Seu concurso</p>
            <p className="mt-0.5 truncate text-sm font-semibold text-slate-900">{props.concurso.concursoNome}</p>
            <p className="text-xs text-slate-600">Cargo: {props.concurso.cargoNome}</p>
          </div>
          <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-200">
            v1
          </span>
        </div>
      )}

      {modo === "cadastro" && props.concurso?.concursoId && (
        <input type="hidden" name="concurso_id" value={props.concurso.concursoId} />
      )}
      {modo === "cadastro" && props.concurso?.cargoId && (
        <input type="hidden" name="cargo_id" value={props.concurso.cargoId} />
      )}

      <div className="space-y-4">
        {modo === "cadastro" && (
          <div>
            <label htmlFor="nome" className="mb-1.5 block text-sm font-medium text-slate-800">
              Nome
            </label>
            <input
              id="nome"
              name="nome"
              type="text"
              required
              autoComplete="name"
              maxLength={80}
              placeholder="Como quer ser chamado(a)"
              disabled={pendente}
              className={CAMPO}
            />
          </div>
        )}

        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-800">
            E-mail
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="voce@email.com"
            disabled={pendente}
            className={CAMPO}
          />
        </div>

        <div>
          <label htmlFor="senha" className="mb-1.5 block text-sm font-medium text-slate-800">
            Senha
          </label>
          <div className="relative">
            <input
              id="senha"
              name="senha"
              type={tipoSenha}
              required
              minLength={modo === "cadastro" ? 6 : undefined}
              autoComplete={modo === "login" ? "current-password" : "new-password"}
              placeholder={modo === "cadastro" ? "Pelo menos 6 caracteres" : "Sua senha"}
              disabled={pendente}
              className={`${CAMPO} pr-20`}
            />
            <MostrarSenhaBtn visivel={mostrarSenha} onClick={() => setMostrarSenha((v) => !v)} />
          </div>
        </div>

        {modo === "cadastro" && (
          <div>
            <label htmlFor="confirmacao" className="mb-1.5 block text-sm font-medium text-slate-800">
              Confirmar senha
            </label>
            <input
              id="confirmacao"
              name="confirmacao"
              type={tipoSenha}
              required
              minLength={6}
              autoComplete="new-password"
              placeholder="Digite a senha novamente"
              disabled={pendente}
              className={CAMPO}
            />
          </div>
        )}
      </div>

      {estado?.error && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {estado.error}
        </p>
      )}
      {estado?.message && (
        <p
          role="status"
          className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <IconeCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{estado.message}</span>
        </p>
      )}

      <button type="submit" disabled={pendente} className={BOTAO}>
        {pendente ? (
          <>
            <IconeSpinner className="h-5 w-5" />
            {modo === "login" ? "Entrando..." : "Criando conta..."}
          </>
        ) : modo === "login" ? (
          "Entrar"
        ) : (
          "Criar conta"
        )}
      </button>

      <p className="mt-4 text-center text-sm text-slate-600">
        {modo === "login" ? (
          <>
            Ainda não tem conta?{" "}
            <Link href="/cadastro" className="font-semibold text-blue-700 hover:text-blue-800">
              Cadastre-se grátis
            </Link>
          </>
        ) : (
          <>
            Já tem conta?{" "}
            <Link href="/login" className="font-semibold text-blue-700 hover:text-blue-800">
              Entrar
            </Link>
          </>
        )}
      </p>
    </form>
  );
}

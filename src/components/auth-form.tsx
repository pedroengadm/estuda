"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { cadastrar, entrar } from "@/app/actions/auth";
import { IconeCheck, IconeSpinner } from "./icons";

const CAMPO =
  "w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-base text-[#f8f4ec] placeholder:text-[#7e8aa0] outline-none transition focus:border-[#e4b94f] focus:ring-2 focus:ring-[#e4b94f]/25 disabled:opacity-60";

const BOTAO =
  "mt-1 inline-flex h-13 min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#e4b94f] px-5 text-base font-extrabold text-[#0b1220] shadow-sm shadow-amber-950/20 transition hover:bg-[#edc45f] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0cf7a] disabled:cursor-not-allowed disabled:opacity-70";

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
      className="absolute inset-y-0 right-0 px-4 text-xs font-semibold text-[#e4b94f] hover:text-[#f0cf7a]"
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
      className="rounded-[28px] border border-white/10 bg-white/[0.045] p-5 shadow-[0_24px_60px_rgba(0,0,0,.22)] backdrop-blur"
    >
      {modo === "cadastro" && props.concurso && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-[#e4b94f]/20 bg-[#e4b94f]/10 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#e4b94f]">
              Seu concurso
            </p>
            <p className="mt-0.5 truncate text-sm font-semibold text-[#f8f4ec]">
              {props.concurso.concursoNome}
            </p>
            <p className="text-xs text-[#9ea7b8]">Cargo: {props.concurso.cargoNome}</p>
          </div>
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
            <label htmlFor="nome" className="mb-1.5 block text-xs font-semibold text-[#d7deea]">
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
          <label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-[#d7deea]">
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
          <label htmlFor="senha" className="mb-1.5 block text-xs font-semibold text-[#d7deea]">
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
            <label htmlFor="confirmacao" className="mb-1.5 block text-xs font-semibold text-[#d7deea]">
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
          className="mt-4 rounded-xl border border-rose-400/25 bg-rose-400/10 px-4 py-3 text-sm text-rose-200"
        >
          {estado.error}
        </p>
      )}
      {estado?.message && (
        <p
          role="status"
          className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200"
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

      <p className="mt-4 text-center text-xs text-[#9ea7b8]">
        {modo === "login" ? (
          <>
            Ainda não tem conta?{" "}
            <Link href="/cadastro" className="font-semibold text-[#e4b94f] hover:text-[#f0cf7a]">
              Cadastre-se grátis
            </Link>
          </>
        ) : (
          <>
            Já tem conta?{" "}
            <Link href="/login" className="font-semibold text-[#e4b94f] hover:text-[#f0cf7a]">
              Entrar
            </Link>
          </>
        )}
      </p>
    </form>
  );
}

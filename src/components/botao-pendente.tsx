"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { IconeSpinner } from "./icons";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  /** Texto exibido enquanto o formulário envia. */
  pendente?: ReactNode;
};

/** Botão de submit que se desabilita e mostra progresso durante o envio do formulário. */
export function BotaoPendente({ children, pendente, disabled, className, ...props }: Props) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className={`inline-flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-70 ${className ?? ""}`}
      {...props}
    >
      {pending ? (
        <>
          <IconeSpinner className="h-4 w-4" />
          {pendente ?? "Aguarde..."}
        </>
      ) : (
        children
      )}
    </button>
  );
}

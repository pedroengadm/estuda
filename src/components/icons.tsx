import type { ReactNode, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function Icone({ children, className = "h-5 w-5", ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {children}
    </svg>
  );
}

export function IconeSol(props: IconProps) {
  return (
    <Icone {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </Icone>
  );
}

export function IconeGrafico(props: IconProps) {
  return (
    <Icone {...props}>
      <path d="M3 3v18h18" />
      <path d="M8 17v-5M13 17V8M18 17v-8" />
    </Icone>
  );
}

export function IconeUsuario(props: IconProps) {
  return (
    <Icone {...props}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" />
    </Icone>
  );
}

export function IconeFogo(props: IconProps) {
  return (
    <Icone {...props}>
      <path d="M12 22c4 0 7-2.7 7-6.6 0-2.9-1.7-5-3.4-6.7-.6 1.2-1.2 1.8-2 2.3.2-2.6-1-5.4-3.6-7.5.1 2.6-1.3 4.4-2.8 6.1C6 11 5 12.9 5 15.4 5 19.3 8 22 12 22Z" />
      <path d="M12 22c1.8 0 3.2-1.3 3.2-3 0-1.5-1-2.6-2-3.6-.3.7-.9 1.2-1.5 1.5-.5-1-1.1-1.8-2-2.5.1 1.3-.6 2.3-1 3.2-.3.6-.5 1.1-.5 1.7 0 1.5 1.6 2.7 3.8 2.7Z" />
    </Icone>
  );
}

export function IconeEstrela(props: IconProps) {
  return (
    <Icone {...props}>
      <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" />
    </Icone>
  );
}

export function IconeAlvo(props: IconProps) {
  return (
    <Icone {...props}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </Icone>
  );
}

export function IconeLivro(props: IconProps) {
  return (
    <Icone {...props}>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
    </Icone>
  );
}

export function IconeCheck(props: IconProps) {
  return (
    <Icone {...props}>
      <path d="M20 6 9 17l-5-5" />
    </Icone>
  );
}

export function IconeRaio(props: IconProps) {
  return (
    <Icone {...props}>
      <path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12L13 2Z" />
    </Icone>
  );
}

export function IconeAjuda(props: IconProps) {
  return (
    <Icone {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.6 9.2a2.5 2.5 0 0 1 4.9.7c0 1.7-2.5 2.1-2.5 3.6" />
      <path d="M12 17h.01" />
    </Icone>
  );
}

export function IconeX(props: IconProps) {
  return (
    <Icone {...props}>
      <path d="M18 6 6 18M6 6l12 12" />
    </Icone>
  );
}

export function IconeSetaEsquerda(props: IconProps) {
  return (
    <Icone {...props}>
      <path d="M19 12H5M12 19l-7-7 7-7" />
    </Icone>
  );
}

export function IconeSetaDireita(props: IconProps) {
  return (
    <Icone {...props}>
      <path d="M5 12h14M12 5l7 7-7 7" />
    </Icone>
  );
}

export function IconeSair(props: IconProps) {
  return (
    <Icone {...props}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5" />
      <path d="M21 12H9" />
    </Icone>
  );
}

export function IconeRelogio(props: IconProps) {
  return (
    <Icone {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </Icone>
  );
}

export function IconeAdmin(props: IconProps) {
  return (
    <Icone {...props}>
      <path d="M12 3 4 6v5c0 5 3.4 8.3 8 10 4.6-1.7 8-5 8-10V6l-8-3Z" />
      <path d="m9 12 2 2 4-4" />
    </Icone>
  );
}

export function IconeRepetir(props: IconProps) {
  return (
    <Icone {...props}>
      <path d="M17 2l4 4-4 4" />
      <path d="M3 11V9a4 4 0 0 1 4-4h14" />
      <path d="M7 22l-4-4 4-4" />
      <path d="M21 13v2a4 4 0 0 1-4 4H3" />
    </Icone>
  );
}

export function IconeTreino(props: IconProps) {
  return (
    <Icone {...props}>
      <path d="M5 4h14v16H5z" />
      <path d="M9 8h6M9 12h6M9 16h4" />
    </Icone>
  );
}

export function IconeProva(props: IconProps) {
  return (
    <Icone {...props}>
      <path d="M6 3h9l4 4v14H6z" />
      <path d="M15 3v4h4" />
      <path d="M9 12h6M9 16h6M9 8h2" />
    </Icone>
  );
}

export function IconePlay(props: IconProps) {
  return (
    <Icone {...props}>
      <path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor" stroke="none" />
    </Icone>
  );
}

export function IconeSino(props: IconProps) {
  return (
    <Icone {...props}>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
      <path d="M10 21h4" />
    </Icone>
  );
}

export function IconeCalendario(props: IconProps) {
  return (
    <Icone {...props}>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M8 3v4M16 3v4M3 10h18" />
      <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01" />
    </Icone>
  );
}

export function IconePlaylist(props: IconProps) {
  return (
    <Icone {...props}>
      <rect x="2.5" y="5" width="19" height="14" rx="4" />
      <path d="m10 9 5 3-5 3V9Z" />
    </Icone>
  );
}

export function IconeLinkExterno(props: IconProps) {
  return (
    <Icone {...props}>
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </Icone>
  );
}

export function IconeCasa(props: IconProps) {
  return (
    <Icone {...props}>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5.5 9.5V21h13V9.5" />
      <path d="M9.5 21v-6h5v6" />
    </Icone>
  );
}

export function IconeArquivo(props: IconProps) {
  return (
    <Icone {...props}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
      <path d="M14 2v6h6" />
      <path d="M8 13h8M8 17h6" />
    </Icone>
  );
}

export function IconeMenu(props: IconProps) {
  return (
    <Icone {...props}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </Icone>
  );
}

export function IconeCadeado(props: IconProps) {
  return (
    <Icone {...props}>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </Icone>
  );
}

export function IconeSpinner({ className = "h-5 w-5", ...props }: IconProps) {
  return (
    <Icone className={`animate-spin ${className}`} {...props}>
      <path d="M21 12a9 9 0 1 1-6.2-8.6" />
    </Icone>
  );
}

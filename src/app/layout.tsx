import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Estuda — Simulado diário para concursos",
    template: "%s · Estuda",
  },
  description:
    "Simulado diário de 10 questões, meta diária, ofensiva com congelamento, sprint de 5 na matéria fraca, caderno de erros e desempenho por matéria.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1d4ed8",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className="h-full">
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}

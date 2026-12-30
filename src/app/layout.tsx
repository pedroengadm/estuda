import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Estuda — Simulado diário para concursos",
    template: "%s · Estuda",
  },
  description:
    "Simulado diário de 10 questões, meta diária, ofensiva com congelamento, desafio rápido de 5 questões na matéria fraca, caderno de erros e desempenho por matéria.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1e40af",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className="h-full">
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}

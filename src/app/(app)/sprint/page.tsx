import type { Metadata } from "next";
import { SprintClient } from "./sprint-client";

export const metadata: Metadata = { title: "Desafio rápido" };

export default function SprintPage() {
  return <SprintClient />;
}

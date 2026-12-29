"use client";

import { createBrowserClient } from "@supabase/ssr";
import { requireSupabaseEnv } from "./env";

let cliente: ReturnType<typeof createBrowserClient> | null = null;

/** Cliente Supabase do navegador (singleton) — usado só para RPCs do simulado. */
export function createClient() {
  if (!cliente) {
    const { url, anonKey } = requireSupabaseEnv();
    cliente = createBrowserClient(url, anonKey);
  }
  return cliente;
}

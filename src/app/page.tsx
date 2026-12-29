import { redirect } from "next/navigation";
import { SetupPendente } from "@/components/setup-pendente";
import { getUsuario } from "@/lib/queries";
import { isSupabaseConfigured } from "@/lib/supabase/env";

// Sempre avaliada em runtime: a configuração vem do ambiente, não do build.
export const dynamic = "force-dynamic";

export default async function Home() {
  if (!isSupabaseConfigured()) {
    return <SetupPendente />;
  }

  const user = await getUsuario();
  redirect(user ? "/hoje" : "/login");
}

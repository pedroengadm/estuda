import { NextResponse } from "next/server";
import { gerarLinkTemporario } from "@/lib/materiais-server";
import { createServiceClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Material inválido." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const { data: perfil, error: erroPerfil } = await supabase
    .from("profiles")
    .select("papel")
    .eq("id", user.id)
    .maybeSingle();
  if (erroPerfil || perfil?.papel !== "admin") {
    return NextResponse.json({ error: "Acesso restrito à administração." }, { status: 403 });
  }

  const service = createServiceClient();
  if (!service) {
    return NextResponse.json(
      { error: "Storage não configurado no servidor." },
      { status: 503 },
    );
  }

  const { data: material, error } = await service
    .from("materiais")
    .select("arquivo_path")
    .eq("id", id)
    .maybeSingle();
  if (error || !material?.arquivo_path) {
    return NextResponse.json({ error: "Material não encontrado." }, { status: 404 });
  }

  const link = await gerarLinkTemporario(material.arquivo_path as string);
  if (!link.ok) {
    return NextResponse.json({ error: link.erro }, { status: 502 });
  }

  const resposta = NextResponse.redirect(link.url, 302);
  resposta.headers.set("Cache-Control", "no-store");
  resposta.headers.set("Referrer-Policy", "no-referrer");
  return resposta;
}

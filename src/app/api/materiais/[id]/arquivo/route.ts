import { NextResponse } from "next/server";
import { mensagemDeErro } from "@/lib/errors";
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

  const service = createServiceClient();
  if (!service) {
    return NextResponse.json(
      { error: "Storage não configurado no servidor." },
      { status: 503 },
    );
  }

  const { data, error } = await service.rpc("material_obter_download", {
    p_user_id: user.id,
    p_material_id: id,
  });
  if (error || !data) {
    return NextResponse.json(
      { error: mensagemDeErro(error, "Material não disponível no seu plano.") },
      { status: 403 },
    );
  }

  const material = data as { arquivo_path?: string };
  if (!material.arquivo_path) {
    return NextResponse.json({ error: "Arquivo não encontrado." }, { status: 404 });
  }

  const link = await gerarLinkTemporario(material.arquivo_path);
  if (!link.ok) {
    return NextResponse.json({ error: link.erro }, { status: 502 });
  }

  const resposta = NextResponse.redirect(link.url, 302);
  resposta.headers.set("Cache-Control", "no-store");
  resposta.headers.set("Referrer-Policy", "no-referrer");
  return resposta;
}

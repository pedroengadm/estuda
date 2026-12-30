import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";

const ROTAS_PROTEGIDAS = [
  "/hoje",
  "/simulado",
  "/desempenho",
  "/perfil",
  "/admin",
  "/materiais",
  "/mais",
];
const ROTAS_DE_AUTH = ["/login", "/cadastro"];

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // Sem .env.local: manda tudo para a tela de configuração em "/".
  const env = getSupabaseEnv();
  if (!env) {
    if (path === "/") return NextResponse.next();
    const destino = request.nextUrl.clone();
    destino.pathname = "/";
    destino.search = "";
    return NextResponse.redirect(destino);
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Não inserir lógica entre createServerClient e getUser(): é aqui que a
  // sessão é validada/renovada e os cookies novos são gravados na resposta.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const protegida = ROTAS_PROTEGIDAS.some((p) => path === p || path.startsWith(`${p}/`));
  const deAuth = ROTAS_DE_AUTH.includes(path);

  const redirecionar = (novoPath: string) => {
    const destino = request.nextUrl.clone();
    destino.pathname = novoPath;
    destino.search = "";
    const redirect = NextResponse.redirect(destino);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  };

  if (!user && protegida) return redirecionar("/login");
  if (user && deAuth) return redirecionar("/hoje");

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};

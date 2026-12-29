import { Logo } from "./logo";

const PASSOS = [
  {
    titulo: "Crie um projeto no Supabase",
    texto: "Em supabase.com, crie um projeto novo e abra o SQL Editor.",
  },
  {
    titulo: "Rode os dois SQLs, nesta ordem",
    texto: "Copie e execute o conteúdo de cada arquivo no SQL Editor:",
    codigos: ["supabase/migrations/001_schema.sql", "supabase/migrations/002_seed_test_questions.sql"],
  },
  {
    titulo: "Desligue a confirmação de e-mail (v1)",
    texto: "Em Authentication → Sign In / Providers → Email, desative “Confirm email” para entrar direto após o cadastro.",
  },
  {
    titulo: "Configure o .env.local",
    texto: "Copie .env.example para .env.local e preencha com a Project URL e a chave anon (Project Settings → API):",
    codigos: ["NEXT_PUBLIC_SUPABASE_URL=...", "NEXT_PUBLIC_SUPABASE_ANON_KEY=..."],
  },
  {
    titulo: "Reinicie o servidor",
    texto: "Pare o terminal (Ctrl+C), rode npm run dev de novo e recarregue esta página.",
  },
];

/** Tela exibida em "/" quando as variáveis do Supabase ainda não foram configuradas. */
export function SetupPendente() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col px-5 py-10">
      <Logo tamanho="lg" />
      <h1 className="mt-6 text-2xl font-bold tracking-tight text-slate-900">
        Falta pouco para o Estuda funcionar
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">
        O app ainda não encontrou as variáveis do Supabase. Siga os passos abaixo (leva cerca de 5
        minutos):
      </p>

      <ol className="mt-6 space-y-3">
        {PASSOS.map((passo, i) => (
          <li key={passo.titulo} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-blue-700 text-sm font-bold text-white">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">{passo.titulo}</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{passo.texto}</p>
                {passo.codigos && (
                  <div className="mt-2 space-y-1.5">
                    {passo.codigos.map((codigo) => (
                      <code
                        key={codigo}
                        className="block overflow-x-auto rounded-lg bg-slate-900 px-3 py-2 text-xs text-slate-100"
                      >
                        {codigo}
                      </code>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>

      <p className="mt-6 text-center text-xs text-slate-500">
        Instruções completas no README.md do projeto.
      </p>
    </div>
  );
}

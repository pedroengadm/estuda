# Estuda — simulado diário para concursos (v1)

App mobile-first (Next.js + Supabase) para estudar para concursos com um **simulado diário de 10 questões sorteadas**, correção na hora, pontos, sequência de dias e gráfico de acertos por matéria.

A v1 atende **um concurso: PM-BA (Soldado)**, sem pagamento e sem painel administrativo. As 20 questões atuais são **fictícias**, marcadas com a banca `Teste` e o selo “Teste” na interface.

## O que tem na v1

| Área | Comportamento |
| --- | --- |
| Cadastro / login | E-mail + senha (Supabase Auth). O perfil é criado automaticamente pelo banco (PM-BA / Soldado). “Confirm email” deve ficar desligado na v1. |
| `/hoje` | Saudação, pontos totais, sequência de dias, simulados concluídos e o cartão do simulado do dia (começar / continuar / ver resultado). |
| `/simulado` | 1 simulado por dia por usuário, com 10 questões sorteadas e equilibradas por matéria. Correção na hora a cada resposta. Pode sair e continuar depois (não reinicia no mesmo dia). Ao responder a última questão, finaliza e mostra o resultado. |
| `/simulado/resultado` | Pontos, acertos, erros, aproveitamento, barras por matéria e gabarito questão a questão. |
| `/desempenho` | Resumo geral + barras de acertos por matéria considerando todas as questões já respondidas. |
| `/perfil` | Dados da conta, edição do nome de exibição e sair. |
| Regras | 10 pontos por acerto (sem bônus). “Dia” calculado no fuso `America/Bahia`. |

Rotas: `/` (redireciona para `/login` ou `/hoje`; mostra instruções de configuração se o Supabase ainda não estiver configurado), `/login`, `/cadastro`, `/hoje`, `/simulado`, `/simulado/resultado`, `/desempenho`, `/perfil`.

## Stack

- **Next.js 16.5.3** (App Router, Turbopack, TypeScript) + **React 19.3.1**
- **Tailwind CSS 4** (tema claro, largura máxima de 480px, navegação inferior fixa)
- **Supabase**: `@supabase/supabase-js` + `@supabase/ssr` (sessão em cookies, renovada em `src/proxy.ts`)
- Sem biblioteca de gráficos (barras em CSS) e sem fontes externas (fontes do sistema)
- Testes: `@electric-sql/pglite` (Postgres em WASM) para validar o SQL localmente + script de segurança contra o projeto real

## Configuração (uma vez)

Pré-requisito: Node.js 20+ e um projeto no [Supabase](https://supabase.com).

1. **Crie o projeto** no Supabase e abra **SQL Editor**.
2. **Execute os SQLs nesta ordem**, copiando o conteúdo de cada arquivo:
   1. `supabase/migrations/001_schema.sql` — tabelas, RLS, permissões, triggers e funções (RPCs);
   2. `supabase/migrations/002_seed_test_questions.sql` — concurso PM-BA/Soldado, 6 matérias e 20 questões fictícias (pode ser executado mais de uma vez sem duplicar).
3. **Desligue a confirmação de e-mail** (v1): *Authentication → Sign In / Providers → Email* → desative **Confirm email** e salve.
4. **Variáveis de ambiente**: copie `.env.example` para `.env.local` (na pasta `plataforma/`) e preencha com *Project Settings → API*:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=SUA_CHAVE_ANON
   SUPABASE_SERVICE_ROLE_KEY=SUA_CHAVE_SERVICE_ROLE
   ```
   O `.env.local` é ignorado pelo git (nunca o versione). A chave **service_role** é usada somente no servidor para o Storage privado de materiais e nunca deve ir para o navegador (`NEXT_PUBLIC_`).
5. **Instale e rode**:
   ```powershell
   npm install
   npm run dev
   ```
   Abra `http://localhost:3000`, crie uma conta em “Cadastre-se grátis” e faça o simulado do dia.

> Se o `.env.local` ainda não existir, a página inicial mostra um passo a passo de configuração em vez de quebrar.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` / `npm run start` | Build e execução em produção |
| `npm run lint` | ESLint |
| `npm run test:sql` | Aplica schema + seed num Postgres temporário (PGlite) e roda 123 verificações: integridade das questões, privilégios, RLS, RPCs, isolamento entre usuários, sequência de dias e modelo de alternativas (2 a 26). Não precisa de Supabase nem internet. |
| `npm run test:seguranca` | Testa o **projeto Supabase real** com a chave anon: cria 2 contas descartáveis e tenta escritas diretas proibidas, leituras indevidas, acesso cruzado entre usuários, vazamento de gabarito, chamadas anônimas etc. Requer `.env.local` preenchido e “Confirm email” desligado. |

O `test:seguranca` imprime `PASS`/`FAIL` por verificação e termina com código de erro se algo falhar. As contas criadas (`estuda-teste-...@example.com`) ficam no projeto e podem ser removidas em *Authentication → Users*.

## Segurança (como o banco protege os dados)

- **Todas as tabelas têm RLS habilitado** e os privilégios partem do zero (`revoke all`).
- `anon` e `authenticated` só podem **ler** o catálogo (`concursos`, `cargos`, `materias`).
- `authenticated` só pode **ler** os próprios registros em `profiles`, `simulados`, `simulado_questoes` e `pontuacoes`.
- `authenticated` **não tem** `INSERT/UPDATE/DELETE` em `simulados`, `simulado_questoes` e `pontuacoes`, nem acesso direto a `questoes`, `alternativas` e `questao_concursos` (essas tabelas só são acessadas por funções internas).
- Em `profiles`, o único `UPDATE` permitido é na coluna `nome`, e apenas no próprio perfil.
- **Toda gravação passa por funções `SECURITY DEFINER`** com `set search_path = ''`, que validam `auth.uid()` e as regras de negócio:
  - `iniciar_simulado()` — cria ou retoma o simulado do dia (10 questões do concurso do usuário, sem anuladas, sorteio equilibrado por matéria). Só devolve gabarito/correção de questões já respondidas.
  - `responder_questao(p_simulado_questao_id, p_resposta)` — valida dono, status, se ainda não foi respondida e se a alternativa existe; corrige na hora e devolve `{ resposta, correta, gabarito }`.
  - `finalizar_simulado(p_simulado_id)` — exige todas respondidas, grava a pontuação (`acertos × 10`) e é **idempotente**.
  - `resultado_simulado(p_simulado_id)` — resultado completo (somente do próprio usuário).
  - `resumo_usuario()` e `desempenho_por_materia()` — dados da home, perfil e gráfico.
- Funções internas (`dia_atual`, `calcular_sequencia`, `validar_questao`, `handle_new_user`) não são executáveis pelo cliente. `PUBLIC` e `anon` não executam nenhuma RPC.
- O cadastro (`auth.users` → trigger `handle_new_user`) sempre lê o concurso/cargo do catálogo e valida se existem e estão ativos.

## Banco de dados

Arquivos:

- `supabase/migrations/001_schema.sql` — esquema completo (idempotência não é objetivo deste arquivo; rode-o uma vez em um projeto limpo).
- `supabase/migrations/002_seed_test_questions.sql` — seed idempotente (IDs fixos + upsert).

Tabelas:

| Tabela | Papel |
| --- | --- |
| `concursos` | Concursos (v1: `pm-ba` — Polícia Militar da Bahia). |
| `cargos` | Cargos de cada concurso (v1: `soldado`). `unique (id, concurso_id)` garante que cargo e concurso do perfil/simulado sejam coerentes. |
| `materias` | Matérias com ordem de exibição. |
| `questoes` | Questão com `materia_id`, `assunto`, `banca`, `ano`, `numero` (nº original), `enunciado`, `texto_apoio`, `imagem_url`, `origem_url`, `gabarito_tipo` (`preliminar`/`definitivo`), `correta` (letra ou nulo se anulada), `anulada`, `is_teste`, `ativo`. |
| `alternativas` | De 2 a 26 alternativas por questão (`ordem`, `letra`, `texto`) — **não há quantidade fixa de 5**. |
| `questao_concursos` | Vínculo N:N: uma questão pode pertencer a vários concursos. |
| `profiles` | Usuário (`id = auth.users.id`), `nome`, `concurso_id`, `cargo_id`. |
| `simulados` | Um por usuário por dia (`unique (user_id, dia)`), com `status` e `total`. |
| `simulado_questoes` | Questões sorteadas (`ordem`), `resposta`, `correta`, `respondida_em`. |
| `pontuacoes` | Uma linha por simulado finalizado: `pontos`, `acertos`, `total`. |

Integridade das questões (garantida por constraints/trigger diferidos no commit):

- `anulada = true` ⇒ `correta` nulo; `anulada = false` ⇒ `correta` preenchido e existente entre as alternativas da questão (FK composta `(id, correta) → alternativas(questao_id, letra)`).
- Entre 2 e 26 alternativas por questão; letras de A a Z.
- Questões anuladas não entram em simulados.

### Como adicionar questões reais depois

O modelo já suporta os campos de prova real (`texto_apoio`, `imagem_url`, `numero`, `origem_url`, `gabarito_tipo`, `anulada`, N alternativas, vários concursos por questão). Para cadastrar uma questão real, insira em `questoes` (com `is_teste = false`, `banca` real, `origem_url` da prova) + `alternativas` + `questao_concursos` na mesma transação; use `gabarito_tipo = 'preliminar'` quando o gabarito ainda não for definitivo. O arquivo `../provas-pm-ba/indice.csv` lista as provas arquivadas para servirem de fonte.

## Estrutura do projeto

```
plataforma/
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx, globals.css, page.tsx (redireciona / mostra setup), error.tsx, not-found.tsx, icon.svg
│  │  ├─ login/, cadastro/            (telas públicas)
│  │  ├─ (app)/                       (casca autenticada: cabeçalho + navegação inferior)
│  │  │  ├─ layout.tsx, error.tsx
│  │  │  ├─ hoje/page.tsx
│  │  │  ├─ desempenho/page.tsx
│  │  │  └─ perfil/page.tsx
│  │  ├─ simulado/page.tsx + simulado-client.tsx   (fluxo do simulado no navegador)
│  │  ├─ simulado/resultado/page.tsx
│  │  └─ actions/auth.ts, actions/perfil.ts        (Server Actions)
│  ├─ components/                     (ícones, logo, formulários, navegação, etc.)
│  ├─ lib/                            (tipos, tradução de erros, formatação, consultas)
│  │  └─ supabase/                    (client navegador, server, leitura de env)
│  └─ proxy.ts                        (renovação da sessão + proteção de rotas)
├─ supabase/migrations/               (001_schema.sql, 002_seed_test_questions.sql)
├─ scripts/sql-test.mjs, security-test.mjs
├─ .env.example
└─ next.config.ts
```

Observações de implementação:

- `src/proxy.ts` é o antigo middleware no Next 16: renova a sessão do Supabase a cada navegação e redireciona usuários sem sessão nas rotas protegidas para `/login` (e usuários logados em `/login`/`/cadastro` para `/hoje`).
- Renderização dinâmica por requisição (sem Cache Components), pois tudo depende da sessão.
- A imagem da questão 8 do seed é um SVG embutido como *data URI* e é exibida com `<img>` simples.
- O “dia” do simulado usa `(now() at time zone 'America/Bahia')::date`.

## Seed de questões de teste (20 questões, todas fictícias)

- **Língua Portuguesa (4):** interpretação e tempos verbais com texto de apoio compartilhado (q1/q2), crase, concordância.
- **Raciocínio Lógico e Matemática (4):** porcentagem, regra de três, probabilidade, geometria com imagem (q8).
- **Direito Constitucional (3):** art. 5º XI, art. 144, fundamentos do art. 1º.
- **Direito Administrativo (3):** moralidade (com `gabarito_tipo = 'preliminar'`, q12), atributos do ato, poder de polícia.
- **História e Atualidades (3):** Revolta dos Búzios, Princesa Isabel, Caatinga.
- **Informática (3):** phishing, `=SOMA(A1:A5)`, e a q20 **anulada** (sem gabarito, fica fora dos simulados).

Alternativas: 9 questões com 5, 10 com 4 e 1 com 3. Número original de 1 a 20, banca `Teste`, `is_teste = true`, `origem_url` nulo. Com a anulada fora, sobram 19 questões elegíveis — o sorteio escolhe 10.

## Limitações da v1 e próximos passos (pré-lançamento)

Fora do escopo da v1 (previsto para antes de abrir ao público):

- Confirmação de e-mail obrigatória e recuperação de senha (“Esqueci minha senha”);
- Política de privacidade e exclusão de conta pelo próprio usuário;
- Painel administrativo / importação das provas reais (hoje o cadastro é via SQL);
- Filtros por matéria/concurso, caderno de erros, ranking, login social, notificações e pagamento;
- Mais de um concurso/cargo na interface (o modelo já suporta; a UI mostra só PM-BA/Soldado).

Detalhes operacionais:

- `001_schema.sql` foi escrito para um projeto Supabase limpo. Se precisar reaplicá-lo, remova antes as tabelas/funções criadas (ou crie outro projeto).
- O teste `test:seguranca` cria contas de teste no projeto real; remova-as manualmente se desejar.
- Se o build for feito em CI/hospedagem, defina `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` também no ambiente de build (variáveis `NEXT_PUBLIC_*` são embutidas no bundle do navegador).

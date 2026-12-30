# Plano em fases — Estuda (pós-Fase 1)

Status: **Fase 2 aprovada e implementada** (migração `004` + telas + testes). Fases 3 a 6 seguem como planejamento, aguardando aprovação de cada uma.

Este documento parte do que já existe (v1 + Fase 1: `001_schema.sql`, `002_seed_test_questions.sql`, `003_admin_status_outdated.sql`) e organiza as ideias novas em fases sequenciais. A fase de pagamento e lançamento (Mercado Pago) entrou **logo após a prova cronometrada**, como pedido na aprovação da Fase 2.

| Fase | Ideia | Escopo resumido | Migração |
| --- | --- | --- | --- |
| 2 | 1 | Meta diária, ofensiva com congelamento, sprint de 5 na matéria fraca, caderno de erros | `004_meta_ofensiva_sprint_caderno.sql` |
| 3 | 2 | Repetição espaçada, mapa de domínio, bônus no caderno sem premiar repetição fácil | `005_repeticao_espacada_dominio.sql` |
| 4 | 3 | Edital por níveis e prova cronometrada no estilo da banca | `006_edital_prova_cronometrada.sql` |
| 5 | — | Pagamento (Mercado Pago) e itens de lançamento do produto | `007_pagamento_lancamento_mercadopago.sql` |
| 6 | 4 | Comentários com votos e moderação, ligas por área, questões similares | `008_comunidade_ligas_similares.sql` |

## Regras que valem para todas as fases

- **Não ler o `.env.local`** em nenhuma etapa.
- **Não alterar os arquivos 001, 002 e 003.** Toda mudança de banco entra em uma migração nova, numerada em sequência, escrita para rodar uma vez depois das anteriores.
- Toda tabela nova tem **RLS habilitado**, privilégios partindo do zero (`revoke all`) e leitura apenas dos próprios registros. Toda escrita passa por funções `SECURITY DEFINER` com `set search_path = ''` que validam `auth.uid()`. `PUBLIC` e `anon` não executam nenhuma RPC.
- O “dia” continua sendo `America/Bahia` (`public.dia_atual()`).
- Gabarito e correção de questão não respondida nunca são devolvidos ao cliente.
- **Cálculos de meta, pontos, bônus e congelamento ficam só no banco** e são idempotentes: repetir a chamada nunca duplica pontos, bônus nem eventos.
- **Não inventar nota de corte nem incidência.** Nenhuma tela, função ou seed cria corte de aprovação, peso estatístico, probabilidade de cair ou ranking de incidência. Dado ausente aparece como “sem dados” ou “não informado”. Indicadores de estudo (ex.: mapa de domínio) usam somente o desempenho do próprio usuário e são rótulos de estudo, não nota de corte.
- Só questões **publicadas e revisadas** (`status = 'publicado'`, não anuladas, com alternativas e gabarito válidos) entram em simulado, sprint, caderno, prova, comentários e questões similares.
- **Comentário por alternativa** e **selo de atualização** ficam fora das Fases 2 a 6. Só entram depois de uma revisão específica e nova aprovação; quando entrarem, só aparecerão em questões que tenham passado por revisão.

---

# Fase 2 — Ideia 1: meta diária, ofensiva com congelamento, sprint e caderno de erros

Status: **aprovada e implementada** na migração `004_meta_ofensiva_sprint_caderno.sql` e nas telas `/hoje`, `/sprint`, `/sprint/resultado`, `/caderno` e `/caderno/refazer`.

## 2.1 Valores aprovados

| Parâmetro | Valor aprovado | Observações |
| --- | --- | --- |
| Meta diária padrão | **15 questões** | Presets na interface: 10, 15, 20, 30 e 50. O banco aceita inteiro de 5 a 100. |
| Troca de meta | **Vale a partir do dia seguinte** | O dia corrente continua com a meta que já estava valendo (retrato diário em `metas_dias`). |
| O que conta para a meta | Questões **distintas** respondidas no dia em simulado, sprint e caderno | Cada questão conta no máximo 1 vez por dia, mesmo que seja respondida de novo em outra atividade. |
| Bônus por bater a meta | **+20 pontos**, 1 vez por dia | Registrado em livro-razão idempotente; não duplica se a função for chamada de novo. |
| Simulado diário | 10 questões; **10 pontos por acerto** ao finalizar | Mantém o comportamento atual (não muda `iniciar_simulado` da 003). |
| Sprint | **1 por dia**, **5 questões**; **10 pontos por acerto** ao finalizar | Só questões publicadas; não repete questão já respondida pelo usuário no dia. Com histórico, usa a matéria fraca; sem histórico suficiente, sorteia matérias variadas. Máximo de 50 pontos/dia. Pode pausar e continuar no mesmo dia. |
| Acerto no caderno de erros (Fase 2) | **0 ponto** nesta fase | Só conta para a meta (1 vez por questão/dia). O bônus com regras anti-repetição fácil entra na Fase 3. |
| Ofensiva | Dias em que a meta foi batida | Substitui o rótulo “sequência de dias” na interface; o campo `sequencia` continua existindo para compatibilidade. |
| Congelamento inicial | **1** por usuário | Usuário novo já nasce com 1. |
| Como ganhar congelamento | **+1 a cada 7 dias consecutivos** de meta batida | Máximo de **2** acumulados; ao chegar em 2, não acumula excedente. |
| Uso do congelamento | **Automático** ao fim de um dia sem meta, se houver ofensiva ativa e saldo | Não expira, não gera pontos e **não soma dia**: mantém a ofensiva, mas o dia congelado não entra na contagem. |
| Limite de congelamentos | Cobre no máximo 1 dia perdido por congelamento | Dois dias seguidos sem meta só são cobertos se houver 2 congelamentos; senão a ofensiva zera. |
| Fechamento do dia | 00:00 de `America/Bahia` | O dia de hoje só é cobrado quando termina; hoje nunca consome congelamento. |
| Histórico legado | Dias antigos com simulado finalizado contam como meta batida | Sem pontos retroativos (`pontos = 0`). Preserva a sequência atual no momento da migração. |
| Gabarito | **Só aparece depois da resposta** | Nunca é devolvido em `iniciar_sprint`, `caderno_listar` nem antes da resposta; aparece apenas na correção de questão respondida/tentativa do dia. |

## 2.2 Ajustes aprovados do usuário (incorporados)

1. Sprint, caderno e simulado usam **só questões publicadas** (`status = 'publicado'`, ativas, não anuladas, vinculadas ao concurso, 2 a 26 alternativas e gabarito válido). O sprint **não repete questão já respondida no dia** (simulado, sprint ou caderno de hoje).
2. **Sem histórico suficiente**, o sprint sorteia matérias variadas. Histórico suficiente = pelo menos uma matéria com ≥ 5 questões respondidas (simulado + sprint). Nesse caso, o sprint sorteia questões de matérias diferentes (uma por matéria enquanto houver).
3. **Mudança de meta vale a partir do dia seguinte.** O dia corrente usa a meta que já estava valendo; a configuração nova só entra no dia seguinte.
4. **Dia congelado mantém a ofensiva, mas não soma dia.**
5. **Meta, pontos, bônus e congelamento são calculados só no banco**, sem duplicar se a chamada for repetida (chaves únicas + `on conflict do nothing` + avanço de `processado_ate`).
6. **O gabarito só aparece depois da resposta.**
7. **A fase de pagamento (Mercado Pago) e os itens de lançamento foram recolocados no plano logo depois da prova cronometrada** (Fase 5, migração `007`), renumerando comunidade e ligas para a Fase 6 (`008`).

## 2.3 Regras detalhadas

### Meta diária
- `profiles.meta_diaria` começa em 15 para todos os perfis existentes e novos.
- Alteração somente pela RPC `definir_meta_diaria(p_meta integer)`, que valida o intervalo de 5 a 100. O usuário comum continua sem `UPDATE` direto na coluna.
- O dia corrente usa um retrato gravado em `metas_dias` na primeira leitura do dia (`garantir_meta_do_dia`). A RPC grava o retrato de hoje com o valor antigo antes de atualizar `profiles.meta_diaria`, então a troca só passa a valer no dia seguinte (quando o novo retrato é criado com o valor novo).
- Progresso do dia = `count(distinct questao_id)` das questões respondidas hoje em:
  - `simulado_questoes` de simulados do usuário com `dia = hoje`;
  - `sprint_questoes` de sprints do usuário com `dia = hoje`;
  - `caderno_tentativas` do usuário com `dia = hoje`.
- Ao registrar qualquer resposta, a função interna `verificar_meta(uid, dia)` confere o retrato do dia. Se a meta foi atingida, grava `pontos_eventos` do tipo `meta` com `referencia = dia` (texto) e `pontos = 20`. A chave única `(user_id, tipo, referencia)` garante 1 bônus por dia.
- Como a meta só muda no dia seguinte, baixar ou aumentar a meta nunca altera o bônus já conquistado no dia corrente.

### Ofensiva e congelamento
- A ofensiva é calculada de forma preguiçosa (sem cron): a função interna `atualizar_ofensiva(uid)` processa os dias fechados ainda não processados, de `processado_ate + 1` até ontem. É chamada ao abrir o app (`resumo_usuario`) e ao responder.
- Para cada dia fechado:
  - **Meta batida** (existe evento `meta` naquele dia): `dias_atual += 1`, atualiza o recorde. Se o novo total for múltiplo de 7, ganha 1 congelamento até o teto de 2 (registrado em `ofensiva_eventos` como `ganho`).
  - **Meta não batida, ofensiva ativa e saldo > 0**: consome 1 congelamento, registra evento `uso` e **mantém `dias_atual` sem somar**.
  - **Meta não batida e sem saldo**: `dias_atual = 0`.
  - **Sem ofensiva ativa**: nada a fazer.
- Ofensiva exibida hoje = `dias_atual` (dias fechados) + 1 se a meta de hoje já foi batida.
- O ganho de congelamento do 7º dia também é creditado na hora quando o dia de hoje bate a meta; o evento único impede crédito duplicado ao fechar o dia.
- Estados na interface: sem histórico, ativa, congelada (usou congelamento no último dia fechado) e zerada.
- O recorde considera a ofensiva exibida (incluindo o dia de hoje quando batido).

### Matéria fraca e sprint
- Matéria fraca = menor percentual de acertos do usuário em **simulado + sprint** (o caderno não entra para não distorcer a conta), considerando apenas matérias com pelo menos 5 questões respondidas e com pelo menos 5 questões elegíveis publicadas e ainda não respondidas hoje.
- Desempates, nesta ordem: maior número de erros, menor número de questões respondidas, ordem da matéria, nome da matéria.
- Sem histórico suficiente (nenhuma matéria com ≥ 5 respondidas), o sprint entra em modo **variado**: sorteia as 5 questões distribuindo entre matérias diferentes (uma por matéria primeiro, depois completa se precisar), priorizando questões que o usuário ainda não respondeu em qualquer atividade.
- Critério de questão elegível (`questao_elegivel`): ativa, não anulada, `status = 'publicado'`, vinculada ao concurso do usuário, com 2 a 26 alternativas e gabarito existente entre elas.
- Seleção das 5: exclui **toda questão já respondida pelo usuário no dia** (simulado do dia, sprint do dia e tentativas do caderno do dia). Se não houver 5 questões elegíveis disponíveis, erro claro (o usuário pode tentar de novo quando houver banco suficiente; a tela mostra a mensagem).
- Um sprint por usuário por dia (`unique (user_id, dia)`), com retomada igual ao simulado. O modo/matéria é sorteado uma vez e fica gravado no sprint.
- Correção na hora, como no simulado, e o gabarito só é revelado depois da resposta. Finalização exige as 5 respondidas, é idempotente e grava `pontos_eventos` tipo `sprint` com `referencia = sprint.id` e `pontos = acertos × 10`.
- Erro no sprint adiciona a questão ao caderno de erros no momento da resposta (mesmo que o sprint não seja finalizado).

### Caderno de erros
- Toda resposta errada em simulado ou sprint adiciona a questão ao caderno do usuário (ou incrementa `total_erros` e atualiza `ultimo_erro_em` se já existir).
- Backfill na migração 004: todas as respostas erradas já existentes em `simulado_questoes` viram linhas do caderno (agrupadas por usuário e questão, somente questões publicadas).
- Na Fase 2 o caderno é um histórico de erros com prática: a questão não sai da lista ao acertar; isso é evoluído na Fase 3 (repetição espaçada e domínio).
- Cada questão do caderno pode ser refeita **no máximo 1 vez por dia** (`unique (user_id, questao_id, dia)`). A correção é na hora e devolve o gabarito só depois da resposta.
- Acerto ou erro no caderno não gera pontos na Fase 2. Erro adicional incrementa `total_erros`.
- O caderno só lista questões publicadas e do próprio usuário; `caderno_listar` não devolve gabarito antes da tentativa do dia.

### Pontos e anti-repetição
- Pontuação total = `sum(pontuacoes.pontos)` (simulados) + `sum(pontos_eventos.pontos)` (meta e sprint). Sem contar duas vezes o mesmo evento.
- Não pontua: repetir questão no caderno, refazer questão já usada no simulado do dia, abandonar sprint sem finalizar (os acertos só valem ao finalizar), bater meta mais de uma vez no dia.
- A meta conta questões distintas por dia, então repetir a mesma questão fácil não infla a meta.

## 2.4 Telas e navegação

Navegação inferior: **Hoje · Caderno · Sprint · Desempenho · Perfil** (+ Admin para administradores).

| Tela | Conteúdo |
| --- | --- |
| `/hoje` (atualizada) | Cartão **Meta de hoje** com barra `respondidas / meta`, bônus de +20 ao bater, aviso quando a meta mudou para amanhã e botão “Editar meta” (presets 10/15/20/30/50 e valor personalizado de 5 a 100, salvo via RPC). Cartão **Ofensiva** com dias, recorde, saldo de congelamentos e aviso quando um congelamento foi usado. Cartões de **Simulado de hoje** (existente), **Sprint** (matéria fraca ou variado, início/continuar/resultado) e **Caderno** (quantidade de erros e link). |
| `/sprint` + cliente | Fluxo de 5 questões no mesmo padrão visual do simulado: alternativa, correção na hora, pausa/retomada no mesmo dia. Na última resposta chama `finalizar_sprint`. |
| `/sprint/resultado` | Acertos, pontos do sprint, lista das questões com gabarito e link para o caderno. |
| `/caderno` | Lista de erros do usuário, filtrável por matéria, com total de erros, data do último erro, status “já refeita hoje” e busca simples. Botão “Refazer” leva à prática. |
| `/caderno/refazer` | Uma questão por vez, alternativas, correção na hora, gabarito após responder. Se a questão já foi refeita hoje, mostra “volte amanhã” (regra de 1 tentativa/dia). Permite seguir para a próxima questão ainda não refeita hoje. |
| `/simulado/resultado` (ajustada) | Indicador do progresso da meta do dia, marcação das questões erradas e link “Ver no caderno”. |
| `/desempenho` (ajuste leve) | Mostra ofensiva/recorde/congelamentos e total no caderno; o mapa de domínio fica para a Fase 3. |

## 2.5 Banco — migração 004 (implementada)

Arquivo: `supabase/migrations/004_meta_ofensiva_sprint_caderno.sql`, em uma transação, rodando uma vez depois de 001, 002 e 003. **Nenhum dos arquivos 001–003 foi editado.**

### Coluna e tabelas novas
- `profiles.meta_diaria smallint not null default 15 check (meta_diaria between 5 and 100)`. O `grant update (nome)` existente não dá permissão sobre a coluna nova.
- `metas_dias`: retrato diário da meta (`user_id`, `dia`, `meta`, `criado_em`; PK `(user_id, dia)`).
- `sprints`: `id`, `user_id`, `concurso_id`, `dia`, `modo` (`materia_fraca`/`variado`), `materia_id`, `status` (`em_andamento`/`finalizado`), `total`, `iniciado_em`, `finalizado_em`; `unique (user_id, dia)`; checagens de coerência entre modo/matéria e status/finalizado_em.
- `sprint_questoes`: `id`, `sprint_id`, `questao_id`, `ordem`, `resposta`, `correta`, `respondida_em`; únicos por sprint/ordem e sprint/questão; checagem de coerência resposta/correta/respondida_em.
- `caderno_erros`: `user_id`, `questao_id`, `adicionada_em`, `ultimo_erro_em`, `total_erros` (check >= 1); chave primária `(user_id, questao_id)`.
- `caderno_tentativas`: `id`, `user_id`, `questao_id`, `dia`, `resposta`, `correta`, `respondida_em`; `unique (user_id, questao_id, dia)`.
- `pontos_eventos`: `id`, `user_id`, `dia`, `tipo` (`meta` ou `sprint`), `pontos` (check >= 0), `referencia` (dia para meta, id do sprint para sprint), `criado_em`; `unique (user_id, tipo, referencia)`.
- `ofensiva`: estado por usuário (`user_id` PK, `dias_atual`, `recorde`, `congelamentos` check entre 0 e 2, `processado_ate`, `atualizado_em`).
- `ofensiva_eventos`: trilha de auditoria (`user_id`, `dia`, `tipo` `inicial`/`ganho`/`uso`, `quantidade`, `criado_em`; PK `(user_id, dia, tipo)`).

### RLS e privilégios
- RLS habilitado em todas as tabelas novas; políticas de `SELECT` apenas para o próprio usuário (`sprint_questoes` via dono do sprint).
- `revoke all` de `public`, `anon` e `authenticated` em todas as tabelas novas; `grant select` apenas para `authenticated` (filtrado por RLS). Sem `INSERT/UPDATE/DELETE` direto.

### Dados iniciais (na mesma migração)
- Backfill de `caderno_erros` a partir das respostas erradas em `simulado_questoes` (só questões publicadas).
- Backfill de `pontos_eventos` tipo `meta` com `pontos = 0` para dias antigos com simulado finalizado (marca legado sem pagar pontos retroativos).
- Linha em `ofensiva` para todo perfil existente, com 1 congelamento inicial e a sequência legada preservada (consistente com `calcular_sequencia`).
- Trigger `after insert on profiles` cria a linha de `ofensiva` e o evento inicial (1 congelamento) para usuários novos, sem alterar `handle_new_user` da 001.

### Funções
Internas (sem `EXECUTE` para cliente):
- `questao_elegivel(p_questao_id, p_concurso_id)` e `questao_respondida_no_dia(p_uid, p_questao_id, p_dia)`.
- `contar_respondidas_dia(p_uid, p_dia)`: questões distintas do dia nas três atividades.
- `garantir_meta_do_dia(p_uid, p_dia)`: grava o retrato da meta do dia sem sobrescrever.
- `verificar_meta(p_uid, p_dia)`: confere o retrato do dia e grava o bônus `meta` uma vez.
- `atualizar_ofensiva(p_uid)`: processa dias fechados, consome/ganha congelamentos e atualiza estado.
- `adicionar_erro_caderno(p_uid, p_questao_id)`: insere ou incrementa o erro.
- `escolher_materia_fraca(p_uid, p_concurso_id, p_dia)`: regra da matéria fraca (NULL quando não há histórico suficiente).
- `criar_ofensiva()`: trigger de novos perfis.

RPCs para `authenticated`:
- `definir_meta_diaria(p_meta integer)`.
- `iniciar_sprint()` — cria ou retoma o sprint do dia, escolhe a matéria fraca ou o modo variado e sorteia as 5 questões sem repetir questão respondida hoje nem revelar gabarito.
- `responder_sprint(p_sprint_questao_id uuid, p_resposta text)` — valida dono, status, dia, alternativa e corrige; registra erro no caderno e chama `verificar_meta`.
- `finalizar_sprint(p_sprint_id uuid)` — exige as 5 respondidas, idempotente, grava `pontos_eventos` do sprint e devolve o resultado.
- `caderno_listar()` — erros do usuário com dados da questão e alternativas, sem gabarito; mostra a tentativa do dia se já existir.
- `caderno_responder(p_questao_id uuid, p_resposta text)` — valida dono, tenta 1 vez por dia, corrige e devolve gabarito; registra erro adicional se errar; chama `verificar_meta`.
- `responder_questao(p_simulado_questao_id uuid, p_resposta text)` — **redefinida na 004** com o mesmo corpo/validações da 001, acrescentando o registro do erro no caderno e a verificação da meta. Não altera a pontuação do simulado.
- `resumo_usuario()` — **redefinida na 004** como `volatile` (chama `atualizar_ofensiva`), mantendo todos os campos atuais e acrescentando `meta_diaria`, `meta_hoje` (respondidas, meta, percentual, batida, pontos_bonus, mudou_para_amanha), `ofensiva` (atual, recorde, congelamentos, congelou_ultimo_dia), `sprint_hoje`, `caderno` (total de erros, refeitas hoje) e a pontuação total somando `pontuacoes` + `pontos_eventos`. O campo `sequencia` continua sendo devolvido com o valor da ofensiva atual.

Não são alteradas na 004: `iniciar_simulado` (versão da 003), `finalizar_simulado`, `resultado_simulado` e `desempenho_por_materia`.

## 2.6 Testes da Fase 2

### Testes SQL (`scripts/sql-test.mjs`, PGlite, sem Supabase e sem internet) — implementados
Aplicar 001 → 002 → 003 → 004 e manter todas as verificações atuais passando. Verificações acrescentadas na seção 11 do script:
1. **Estrutura e segurança**: 004 aplica depois da 003; 8 tabelas novas com RLS; `authenticated` só lê os próprios registros; não consegue inserir/alterar/apagar diretamente em nenhuma tabela nova; não altera `meta_diaria` por `UPDATE` direto; não executa funções internas; `anon` não lê nem executa nada novo; `authenticated` sem sessão é rejeitado; usuário B não lê nem responde sprint/caderno de A.
2. **Meta**: valor padrão 15; validação de faixa 5–100; troca de meta vale só no dia seguinte; progresso conta questões distintas em simulado + sprint + caderno; a mesma questão respondida de novo no caderno não conta duas vezes; bônus de +20 uma única vez por dia; total de pontos = `pontuacoes` + `pontos_eventos`.
3. **Regressão do simulado**: 10 questões, 10 pontos por acerto, finalização idempotente, sem vazamento de gabarito; resposta errada entra no caderno já na resposta; resposta certa não entra.
4. **Sprint**: 1 por dia; 5 questões da matéria fraca calculada pela regra; retomada no mesmo dia; isolamento entre usuários; finalização idempotente e pontos 10 × acertos uma única vez; sem gabarito antes de responder; erro no sprint entra no caderno; modo variado sem histórico suficiente; não repete questão respondida hoje; só questões publicadas.
5. **Caderno**: backfill das respostas erradas antigas agrupadas; nova resposta errada incrementa `total_erros` sem duplicar linha; máximo 1 tentativa por questão/dia; correção e gabarito somente após responder; 0 ponto na Fase 2; contagem na meta uma vez por dia; questão despublicada some da lista e do resumo.
6. **Ofensiva e congelamento**: dia com meta soma; dia sem meta com saldo consome 1 congelamento e mantém a ofensiva sem somar dia; dia perdido sem saldo zera; +1 congelamento a cada 7 dias consecutivos, teto 2; congelamento inicial 1; legado com simulado finalizado preserva a sequência sem pontos retroativos; recorde atualizado; repetir a leitura não duplica nada.
7. **Compatibilidade**: todas as verificações anteriores (001–003, admin, importações, sorteio, seed) continuam passando; 001–003 permanecem intocados.

### Teste de segurança no projeto real (`scripts/security-test.mjs`) — pendente para quando a 004 for aplicada
Rodar somente com autorização e no projeto real (não foi executado nesta implementação). Acrescentar verificações com as contas descartáveis já usadas pelo script: chamadas anônimas bloqueadas; escritas diretas nas tabelas novas negadas; leitura cruzada entre as duas contas negada; `definir_meta_diaria` só afeta o próprio perfil e rejeita valor inválido; ausência de gabarito em `caderno_listar` e `iniciar_sprint`.

### Validação da aplicação
- `npm run lint`, `npx tsc --noEmit` e `npm run build`.
- Checklist manual mobile (480px): `/hoje` com meta, ofensiva, sprint e caderno; editar meta; iniciar/pausar/continuar/finalizar sprint; refazer questão do caderno e ver o bloqueio de segunda tentativa no mesmo dia; resultado do simulado com link para o caderno; navegação e estados vazios (“sem dados”, “meta ainda não batida”).
- Critério de aceite: nenhum ponto duplicado, nenhum gabarito vazado, nenhuma escrita direta do cliente, nenhum dado inventado.

---

# Fase 3 — Ideia 2: repetição espaçada, mapa de domínio e bônus no caderno

Migração `005_repeticao_espacada_dominio.sql` (não altera 001–004).

- **Repetição espaçada**: o caderno passa a ter caixas e próxima revisão por questão (campos novos em `caderno_erros`: caixa, próxima revisão, acertos seguidos, dominada em). Sugestão inicial de intervalos, a confirmar na aprovação da fase: 1, 3, 7, 14 e 30 dias. Acerto na revisão vencida avança a caixa; erro volta à primeira caixa e incrementa `total_erros`; questão sai da fila ativa ao concluir a última caixa (domínio).
- **Sem premiar repetição fácil**: só gera bônus o acerto em revisão **vencida** (na data programada ou depois), uma vez por questão por caixa. Não pontua: revisão antecipada, repetição no mesmo dia, questão recém-errada, questão já dominada. Teto diário de bônus (valor a definir na fase) e registro no mesmo `pontos_eventos` idempotente.
- **Mapa de domínio**: tela `/desempenho/mapa` (ou seção no desempenho) por matéria e assunto, calculada exclusivamente das respostas do próprio usuário (simulado, sprint e revisões). Estados claros: “sem dados”, “em estudo”, “dominado”, com o número de questões que sustenta cada estado. Nenhuma nota de corte, nenhuma incidência, nenhuma comparação com outros usuários.
- **Telas**: fila “Revisar hoje” no caderno, filtro por matéria, calendário simples de próximas revisões e legenda do mapa.
- **Testes**: transições de caixa, questão dominada sai da fila, bônus só em revisão vencida e uma vez por caixa, sem bônus em revisão antecipada/repetida/dominada, teto diário, mapa sem dados não inventa percentual, isolamento entre usuários e RLS.

---

# Fase 4 — Ideia 3: edital por níveis e prova cronometrada no estilo da banca

Migração `006_edital_prova_cronometrada.sql`.

- **Edital por níveis**: estrutura hierárquica cadastrada pela administração a partir do edital oficial (concurso → cargo → disciplina → tópico → subtópico, com ordem). O progresso de cada nó vem apenas das questões que o usuário já respondeu e que o admin vinculou àquele tópico. Nada é inferido: tópico sem vínculo ou sem respostas aparece como “sem dados”.
- **Administração**: telas em `/admin` para criar/editar/reordenar níveis do edital e vincular questões aos tópicos; funções checam `exigir_admin()` no banco.
- **Edital no app**: `/edital` com árvore expansível, progresso por nó, questões vinculadas e filtro para treinar por tópico. O status de estudo do tópico é rótulo de estudo, nunca nota de corte.
- **Prova cronometrada no estilo da banca**: administração cadastra a prova com metadados reais da fonte (banca, ano, cargo, quantidade de questões, duração oficial em minutos, URL de origem). Campo não informado fica nulo e a tela mostra “não informado”; duração nunca é estimada. O “estilo da banca” vem dos filtros e do formato cadastrado (banca, ano, ordem das questões), não de regra inventada de pontuação ou aprovação.
- **Fluxo da prova**: `/provas` lista provas publicadas; `/provas/[id]` inicia tentativa com `iniciado_em` e prazo calculado no servidor. Durante a prova não há correção na hora nem gabarito. Respostas depois do prazo são rejeitadas; ao finalizar ou ao expirar o prazo, o servidor fecha a tentativa com o que foi salvo a tempo e libera o resultado com acertos, aproveitamento e gabarito (indicando `gabarito_tipo = preliminar` quando for o caso). Nenhuma nota de corte, classificação estimada ou comparação com corte.
- **Telas**: `/edital`, `/admin/edital`, `/provas`, `/provas/[id]` (execução com cronômetro visível) e `/provas/resultado`.
- **Testes**: RLS e funções de admin; tentativa de resposta após o prazo rejeitada; finalização após expiração; gabarito não vaza durante a prova; progresso do edital só com questões vinculadas; campos ausentes aparecem como “não informado”; isolamento entre usuários.

---

# Fase 5 — Pagamento (Mercado Pago) e itens de lançamento do produto

Status: **recolocada logo após a prova cronometrada**, conforme ajuste 7 aprovado na Fase 2. Migração `007_pagamento_lancamento_mercadopago.sql` (não altera 001–006). Escopo detalhado a confirmar na aprovação desta fase.

## 5.1 Pagamento com Mercado Pago

- **Modelo comercial**: plano gratuito com limite definido (ex.: simulado diário, sprint e caderno da Fase 2) e plano pago com recursos das fases seguintes (ex.: provas ilimitadas, revisão espaçada completa, mapa de domínio). Preço, período de teste e limites exatos ficam para a aprovação da fase; nada é inventado na interface.
- **Integração no servidor**: criação de preferência/assinatura (Checkout Pro ou assinatura sem cartão, conforme decisão da fase) em uma rota de servidor usando o access token guardado apenas no ambiente do servidor — nunca no cliente nem no repositório. O navegador só recebe a URL/ID de inicialização.
- **Webhook e conciliação**: endpoint dedicado recebe as notificações do Mercado Pago, valida a origem/assinatura e consulta o pagamento/assinatura na API do Mercado Pago antes de confiar em qualquer status. **Idempotência** por `payment_id`/`preapproval_id` em chave única; status final só é aceito depois de confirmado na API.
- **Banco**: tabelas novas `planos` (catálogo real cadastrado pela administração), `assinaturas` (usuário, plano, status, início/fim do período, id externo único, renovação) e `pagamentos` (evento do Mercado Pago idempotente, valor, status, payload mínimo necessário), todas com RLS habilitada e leitura apenas do próprio usuário; escrita apenas pelas funções `SECURITY DEFINER` de servidor/webhook. Nenhum privilégio de escrita direta para `authenticated`/`anon`.
- **Liberação de acesso**: uma função no banco (ex.: `assinatura_ativa(uid)`) decide o acesso pago pelos dados de `assinaturas`, verificada nas RPCs dos recursos pagos. Cancelamento mantém o acesso até o fim do período já pago; falha de renovação segue o status real informado pelo Mercado Pago.
- **Transparência**: telas `/planos` (catálogo com o que cada plano inclui e valores reais), `/conta/assinatura` (situação, próxima renovação, histórico de pagamentos e forma de cancelar) e avisos claros de renovação. Sem promessa de aprovação, nota de corte ou “garantia de passar”.
- **Testes**: RLS nas tabelas novas; webhook rejeita origem/assinatura inválida; evento repetido não duplica pagamento nem período; status não confirmado não libera acesso; cancelamento mantém até o fim do período; acesso pago bloqueado para anônimo e para usuário sem assinatura ativa; valores exibidos vêm do catálogo, sem número inventado.

## 5.2 Itens de lançamento

Ficam nesta mesma fase, depois do pagamento, para o produto poder ir ao ar com segurança e conformidade:

- **Conta e suporte**: recuperação de senha revisada, troca de e-mail com confirmação, exclusão/exportação de dados do usuário (LGPD) e canal de suporte visível.
- **Páginas legais e institucionais**: Termos de Uso, Política de Privacidade, Política de Reembolso/Cancelamento (alinhada às regras reais do Mercado Pago e ao Código de Defesa do Consumidor) e página “Sobre”. Textos revisados antes da publicação; nada de cláusula inventada na interface.
- **Comunicação transacional**: e-mails essenciais (confirmação de conta, mudança de senha, status de assinatura, recibo) com remetente verificado; sem e-mails promocionais sem consentimento.
- **Observabilidade e limites**: registro de erros no servidor sem dados sensíveis, rate limit nas RPCs públicas/webhook, alertas de falha de pagamento e rotina de conciliação diária.
- **Publicação**: domínio próprio com HTTPS, variáveis de ambiente do servidor conferidas no deploy (o `.env.local` continua fora do repositório), backup do banco, página de status e checklist de testes em produção com contas descartáveis.
- **Analytics mínima e opcional**: métricas de uso agregadas e sem dados pessoais; preferência por dados já existentes no banco (ex.: conclusão de simulado/sprint) a rastreadores de terceiros.
- **Fora da Fase 5**: comentários, ligas, questões similares (Fase 6) e comentário por alternativa/selo de atualização (só após revisão específica).

---

# Fase 6 — Ideia 4: comentários com votos e moderação, ligas por área e questões similares

Migração `008_comunidade_ligas_similares.sql`.

- **Comentários com votos e moderação**: comentários vinculados à questão (texto simples, limite de tamanho), voto positivo/negativo único por usuário e por comentário, denúncia e fila de moderação no `/admin`. Comentários passam por moderação antes de aparecer publicamente; o autor vê o próprio comentário como “em análise”. Comentários só em questões publicadas e revisadas; nada de comentário em rascunho ou questão de teste. Regras de limite de envio e exclusão pelo autor.
- **Ligas por área**: ranking por matéria/área com pontuação obtida apenas em acertos daquela área (simulado, sprint e prova), com regra de desempate e janela definida (ex.: semanal). Nomes de exibição apenas, sem e-mail. Sem dados suficientes de participantes, mostrar “liga em formação” em vez de inventar oponentes ou pontuações. Nenhuma nota de corte ou incidência.
- **Questões similares**: relação explícita e transparente — mesmo assunto/matéria cadastrado ou vínculo curado pela administração — exibida apenas entre questões publicadas e revisadas. Se não houver vínculo/critério satisfeito, a seção não aparece; nada de similaridade estatística ou “probabilidade de cair”.
- **Fora desta fase (só após revisão)**: **comentário por alternativa** e **selo de atualização**. Não entram no escopo inicial da Fase 6. Só serão planejados e implementados após revisão específica e nova aprovação; quando existirem, só aparecerão em questões revisadas/publicadas e com metadados reais de revisão.
- **Testes**: moderação (usuário comum não aprova/oculta; admin modera), voto único e não autorizado, limite de comentários, isolamento de dados, liga calculada só com dados reais e sem participantes fictícios, similaridades só entre publicadas/revisadas, RLS em todas as tabelas novas.

---

## Ordem de execução e portões de aprovação

1. ~~Aprovar os valores padrão da Fase 2~~ — aprovada com os 7 ajustes (seção 2.2) e implementada.
2. ~~Implementar somente a Fase 2 (código + migração 004 + testes), sem tocar em 001–003 nem no `.env.local`~~ — concluída.
3. Aprovar os parâmetros da Fase 3 antes de implementá-la (intervalos, bônus e teto diário).
4. Aprovar os parâmetros da Fase 4 (edital, provas e duração oficial).
5. Aprovar a Fase 5 (planos, preços, regras do Mercado Pago e itens de lançamento) depois da prova cronometrada.
6. Aprovar a Fase 6 (comunidade, ligas e similares).
7. Comentário por alternativa e selo de atualização só depois de revisão específica.

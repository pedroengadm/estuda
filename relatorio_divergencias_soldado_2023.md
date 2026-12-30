# Relatório — Soldado PM-BA FCC 2023

## Escolha da prova

Em `provas-pm-ba/soldado` há seis pastas: `2007_fcc`, `2009_fcc`, `2012_fcc`, `2017_ibfc`, `2020_ibfc` e `2023_fcc`. A mais recente e completa é **`2023_fcc`**:

- `provas-pm-ba/soldado/2023_fcc/prova.pdf` — 20 páginas, caderno tipo 1 (PMM), 80 questões objetivas (5 alternativas cada) + Prova Discursiva-Redação;
- `provas-pm-ba/soldado/2023_fcc/gabarito.pdf` — gabarito oficial definitivo, com 80 entradas (`001` a `080`);
- `provas-pm-ba/soldado/2023_fcc/ato_atribuicao_questoes.pdf` — ato de atribuição das questões por tipo de caderno;
- `provas-pm-ba/soldado/2023_fcc/edital.pdf` — Edital SAEB/05/2022 (prova em 22/01/2023).

A prova discursiva (redação) não faz parte do simulado, assim como na importação de 2009.

## Resultado

| Item | Resultado |
| --- | --- |
| Prova | Soldado PM-BA / CBM-BA — FCC 2023, tipo 1 (PMM), 80 objetivas + redação |
| Gabaritos oficiais conferidos | **80/80** com o `gabarito.pdf` (inclui a Q55, com `T`, e as 9 excluídas) |
| Questões importadas | **71 questões** e **355 alternativas** (5 por questão) |
| Questões fora da importação | **9 questões** (Q3, Q4, Q5, Q7, Q10, Q13, Q17, Q29 e Q55) |
| Status no banco | Todas as 71 nascem com `status = 'rascunho'`, `is_teste = false`, `ativo = true`, `observacao_importacao = NULL` |
| Novas matérias | **2** (`igualdade-racial-e-de-genero` e `direito-penal-militar`) |
| Duplicidades com a importação de 2009 | **0** (ver método abaixo) |
| Testes locais (PGlite) | **188/188** verificações passando, 0 falhas |

No JSON de origem ficam todas as 80 questões: 71 com `importar: true` e 9 com `importar: false` + `motivo_exclusao`/`observacao_importacao`. O campo `status_inicial` do JSON é o metadado legado do formato de 2009 (`pendente_revisao`); o gerador ignora esse campo e o SQL grava `status = 'rascunho'` em todas as questões novas.

## Arquivos

| Arquivo | Situação |
| --- | --- |
| `supabase/importacoes/soldado_2023_fcc.json` | Novo — JSON de origem (80 questões) |
| `scripts/gerar-importacao-soldado-2023.mjs` | Novo — valida JSON contra `prova.pdf`/`gabarito.pdf` e gera o SQL |
| `supabase/importacoes/importar_soldado_2023_fcc.sql` | Novo — SQL idempotente e não sobrescritivo (71 questões / 355 alternativas) |
| `scripts/sql-test.mjs` | Alterado — acrescentado o cenário 2023 após o cenário 2009 |
| `relatorio_divergencias_soldado_2023.md` | Novo — este relatório |

## Distribuição das 71 questões importadas

| Matéria (slug) | Questões | Qtd. |
| --- | --- | --- |
| Língua Portuguesa (`lingua-portuguesa`) | Q1, Q2, Q6, Q8, Q9 | 5 |
| Matemática (`raciocinio-logico-matematica`) | Q11, Q12, Q14, Q15, Q16, Q18 | 6 |
| História do Brasil (`historia`) | Q19–Q26 | 8 |
| Geografia do Brasil (`geografia`) | Q27, Q28, Q30–Q34 | 7 |
| Atualidades (`atualidades`) | Q35–Q42 | 8 |
| Informática (`informatica`) | Q43–Q50 | 8 |
| Direito Constitucional (`direito-constitucional`) | Q51–Q54 | 4 |
| Direitos Humanos (`direitos-humanos`) | Q56–Q60 | 5 |
| Direito Administrativo (`direito-administrativo`) | Q61–Q65 | 5 |
| Direito Penal (`direito-penal`) | Q66–Q70 | 5 |
| **Igualdade Racial e de Gênero** (`igualdade-racial-e-de-genero`) — nova | Q71–Q75 | 5 |
| **Direito Penal Militar** (`direito-penal-militar`) — nova | Q76–Q80 | 5 |
| **Total** |  | **71** |

As demais matérias já existiam pelo seed 002 ou pela importação de 2009 e não são alteradas. A matéria de Matemática usa o slug existente `raciocinio-logico-matematica`.

## Questões excluídas da importação (9)

Todas permanecem no JSON com `importar: false`, `motivo_exclusao` e `observacao_importacao`; nenhuma delas é inserida no SQL/banco.

| Questão | Gabarito oficial | Motivo da exclusão |
| --- | --- | --- |
| **Q3** | A | Depende de sublinhado no PDF: o termo sublinhado é “dissensões” (14º parágrafo). Sem a marcação, o enunciado fica ambíguo. |
| **Q4** | A | Depende de sublinhados no PDF: os pronomes sublinhados são os dois “que” dos trechos citados (7º e 14º parágrafos). Sem a marcação, não é possível identificar os pronomes. |
| **Q5** | C | Depende de sublinhado em cada alternativa: (A) “pronto”, (B) “esse”, (C) “aliás”, (D) “muita”, (E) “frente”. Sem a marcação, o enunciado fica ambíguo. |
| **Q7** | C | Depende de sublinhado em cada alternativa: (A) “O senhor”, (B) “jogo”, (C) “a honra da torcida”, (D) “uma frente única”, (E) “uma besteira dessas”. Sem a marcação, o enunciado fica ambíguo. |
| **Q10** | E | Depende de sublinhado no PDF: o segmento sublinhado é “por ter adotado um padrão de crescimento socialmente perverso.”. Sem a marcação, o enunciado fica ambíguo. |
| **Q13** | D | As figuras com palitos de fósforo (Figuras 1, 2 e 3) não foram extraídas do PDF; a sequência depende delas. |
| **Q17** | C | A figura do terreno com as áreas triangulares e as medidas de 20 m não foi extraída do PDF; a área depende da figura. |
| **Q29** | D | O mapa “Bahia: Hidrografia” e os números 1 a 4 da legenda não foram extraídos do PDF; a questão depende do mapa. |
| **Q55** | **T** | O gabarito oficial traz `055 - T`, e a legenda impressa define `T = Questão Atribuída a Todos os Candidatos`. O `ato_atribuicao_questoes.pdf` confirma “Questão 55 tipo 1” para PMF/PMM, mas não há letra de alternativa oficial. Além disso, no PDF as alternativas (B) e (D) estão repetidas. Não foi inventado gabarito A–E. |

## Conferência contra os PDFs

- **Gabaritos:** as 80 entradas de `gabarito_original` no JSON batem com o `gabarito.pdf` (inclusive `T` na Q55). O gabarito foi conferido também visualmente na imagem renderizada.
- **Textos:** enunciados, alternativas e textos de apoio das 80 questões foram conferidos contra o `prova.pdf`. O gerador exige que os tokens do JSON existam, em ordem, no PDF (ignorando acentos, caixa, pontuação, hifenização de linha e diferenças de extração de sobrescrito como `m²` × `m 2`). As páginas de questões (2–17) foram renderizadas e inspecionadas visualmente.
- **Textos de apoio (5 questões incluídas):**
  - Q1, Q2, Q6 e Q8 — crônica “O importuno”, de Carlos Drummond de Andrade, com os **25 parágrafos numerados** exatamente como no PDF (`1.` a `25.`), seguidos da linha de fonte sem número. A numeração é necessária porque alternativas citam “Xº parágrafo” (por exemplo, Q2).
  - Q9 — texto de Ignacy Sachs. As lacunas I, II e III aparecem no PDF como marcadores romanos com linha pontilhada; no texto plano foram representadas como `..... I .....`, `..... II .....` e `..... III .....`, sem acrescentar palavras. A Q10 (excluída) usa o mesmo texto.
- **Ajustes de transcrição conferidos na imagem do PDF (não são invenções):**
  - **Q15:** o texto visual traz `x (x − 1) . (x + 3) . (x² + 16) = 0`; a camada de texto do PDF extrai a equação fora de ordem (`) 16 x ( 2 +`).
  - **Q18:** as alternativas C, D e E são `3/2`, `4/3` e `5/2`; a camada de texto extrai denominador antes do numerador.
  - **Q30:** o texto traz `km²`; a extração separa `km 2`.
  - Q15 e Q18 são as duas únicas exceções em que o gerador aceita cobertura de tokens sem ordem; nas demais questões a conferência é em ordem. Todas as exceções estão documentadas no gerador.
- **Particularidades do original preservadas sem correção:** Q53(B) traz “valores superiores R$ 3.000,00” (sem “a”); Q65 cita “Lei Estadual nº 7.990/2001”; Q67 diz que Adriano efetuou o disparo “contra Adriano”, embora o assaltante seja Flávio; Q75 tem alternativas (A) e (C) sem ponto final; Q76 termina o enunciado com vírgula após “(art. 157),”. Nada disso foi alterado.

## Duplicidade com a importação de 2009

Método: normalização de texto (NFD sem acentos, minúsculas, tokens alfanuméricos) e comparação de todas as 80 questões de 2023 (inclusive excluídas) com as 60 questões do JSON de 2009 (inclusive Q25), considerando enunciado completo e enunciado + alternativas.

Resultado:

- **0** enunciados normalizados idênticos;
- **0** alternativas idênticas (com 6+ tokens);
- maior similaridade de Jaccard por tokens do texto completo: **0,221** (Q68/2023 × Q50/2009);
- maior similaridade de Jaccard por trigramas de caracteres: **0,095** (Q65/2023 × Q54/2009).

As semelhanças são apenas de vocabulário jurídico/administrativo comum; não há questão duplicada entre 2023 e 2009. Os IDs também não colidem: 2023 usa prefixos `ba...` (questões), `bb...` (alternativas) e `ac...` (matérias).

## Garantias do SQL de 2023

- **IDs próprios de 2023:** questões `ba000000-0000-4000-8000-...`, alternativas `bb000000-0000-4000-8000-...` e matérias novas `ac000000-0000-4000-8000-...`. Nada de 2009 (`aa...`/`ab...`) é reutilizado.
- **Matérias:** as duas novas são inseridas com `on conflict (slug) do nothing`; as 11 matérias já existentes (seed 002 + 2009) não são alteradas. O JSON de 2023 lista apenas as duas novas.
- **Nada é sobrescrito:** questões e alternativas usam `on conflict (id) do nothing`; vínculos usam `on conflict do nothing`. Uma tabela temporária `_import_pmba_2023_novas` (`on commit drop`) registra, antes dos inserts, apenas os IDs de questões que **não existiam** antes da execução; alternativas e vínculos só são inseridos para essas questões novas.
- **Trava de segurança:** no fim da transação, um bloco `do $$` verifica apenas as questões novas desta execução: foram inseridas, estão com `status = 'rascunho'`, `is_teste = false`, `ativo = true`, têm 5 alternativas cada e vínculo com o concurso `pm-ba`. Registros pré-existentes (inclusive publicados/editados) não entram na trava nem são alterados.
- Em todas as 71 questões importadas: `banca = 'FCC'`, `ano = 2023`, `gabarito_tipo = 'definitivo'`, `anulada = false`, `imagem_url = NULL`, `origem_url = NULL` e `observacao_importacao = NULL`.
- O SQL é transacional (`begin; ... commit;`) e idempotente: executado de novo, não altera contagens nem registros existentes.

## Testes locais executados (sem Supabase)

`node scripts/sql-test.mjs` (equivalente a `npm run test:sql`) — **188/188 verificações passando, 0 falhas**. O cenário 2023 foi acrescentado após o cenário 2009 e cobre:

- o gerador de 2023 reproduz exatamente o SQL versionado;
- SQL de 2023 executado **duas vezes** após as migrações 001/002/003 e a importação de 2009, sem erro e de forma idempotente:
  - **71 questões** de 2023, todas em `rascunho`, ativas, não-teste e sem `observacao_importacao`;
  - **355 alternativas** e **71 vínculos** com `pm-ba`;
  - totais após a importação: **161 questões**, **793 alternativas**, **131 em rascunho**, **30 publicadas** (nada novo é publicado);
  - as **9 questões excluídas** (Q3, Q4, Q5, Q7, Q10, Q13, Q17, Q29 e Q55) não existem no banco; nenhuma questão de 2023 tem `correta = 'T'`;
  - as duas matérias novas são criadas com nome e ordem corretos; as 11 matérias anteriores permanecem iguais;
  - todos os registros pré-existentes (seed, 2009, vínculos e matérias) permanecem idênticos (comparação de snapshot antes/depois);
  - textos especiais conferidos no banco: Q15 (`x² + 16`), Q18 (alternativa C `3/2`), Q30 (`km²`) e crônica numerada de 1 a 25;
  - questões de 2023 em rascunho não entram no simulado (usuário novo continua recebendo 10 questões, nenhuma de 2023);
  - o admin vê 131 questões em rascunho após a importação (60 anteriores + 71 novas);
- **regressão de sobrescrita:** a Q80 foi simulada como publicada e editada (status, enunciado, assunto e alternativa E) antes de uma 3ª execução do SQL. A execução não deu erro e a Q80 permaneceu exatamente como editada; as outras 70 continuaram em rascunho, com 355 alternativas e 71 vínculos, sem alterar nada que já existia. Ao final, o admin vê 130 em rascunho;
- os testes de 2009 continuam passando sem alteração de expectativa (incluindo a regressão específica de 2009).

Nenhuma execução foi feita no Supabase (inclusive `test:seguranca` não foi executado) e `.env.local` não foi lido. Nada foi alterado no JSON, no gerador, no SQL ou no relatório de 2009, nem nas migrações 001, 002 e 003.

## Como reproduzir localmente

```bash
cd plataforma
node scripts/gerar-importacao-soldado-2023.mjs   # valida contra os PDFs e regera o SQL
node scripts/sql-test.mjs                        # testes locais em PGlite (188 verificações)
```

O SQL para aplicação posterior é `supabase/importacoes/importar_soldado_2023_fcc.sql` (71 questões, 355 alternativas).

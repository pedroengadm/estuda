# Relatório de comparação — Soldado PM-BA FCC 2009

## Fontes e método

- `supabase/importacoes/soldado_2009_fcc.json` — 60 questões (Q1 a Q60), 5 alternativas cada.
- `provas-pm-ba/soldado/2009_fcc/prova.pdf` — 11 páginas, caderno tipo 001.
- `provas-pm-ba/soldado/2009_fcc/gabarito.pdf` — gabarito oficial definitivo, tipo 1 (PMM — Soldado Policial Militar — Masculino).
- `supabase/migrations/001_schema.sql`, `002_seed_test_questions.sql` e `003_admin_status_outdated.sql`.

A comparação de texto desconsiderou quebras de linha, hifenização de fim de linha, espaços repetidos e diferenças de extração do PDF (por exemplo, `1 o` extraído do PDF onde o JSON usa `1º`). Figuras, fotos e destaques visuais também foram conferidos pela renderização das páginas do PDF.

## Resumo

| Item | Resultado |
| --- | --- |
| Gabaritos oficiais | **60/60 conferem** com o `gabarito.pdf` |
| Textos de apoio (`texto_apoio`) | **19/19 conferem** com o `prova.pdf` |
| Questões com enunciado e 5 alternativas textuais confirmados | **54 questões** |
| Questões importadas com pendência visual/figura | **11 questões** (Q8, Q9, Q16, Q23, Q24, Q27, Q34, Q36, Q38, Q39, Q40) |
| Ajustes feitos no SQL em relação ao JSON | **2 questões** (Q35 e Q52) |
| Não importada | **1 questão** (Q25) |
| Importadas como `status = 'rascunho'`, `is_teste = false` | **59 questões** e **295 alternativas** |

No JSON, os status iniciais são 38 `pendente_revisao` e 22 `possivelmente_desatualizada` (Q25 é uma das `pendente_revisao`). Na importação, todas as questões entram como `rascunho`, conforme solicitado; o campo `observacao_importacao` preserva as 11 observações das questões importadas.

## O que bateu

- **Gabaritos:** todas as 60 respostas de `gabarito_original` batem com o gabarito oficial definitivo do PDF (incluindo Q25, que não foi importada).
- **Matérias e distribuição:** Português Q1–Q20; Raciocínio Lógico-Quantitativo Q21–Q30; História Q31–Q35; Geografia Q36–Q40; Atualidades Q41–Q45; Direito Constitucional Q46–Q49; Direitos Humanos Q50–Q52; Direito Administrativo Q53–Q56; Direito Penal Q57–Q60.
- **Textos de apoio:** os 19 `texto_apoio` preenchidos (Q1–Q19) reproduzem os textos do PDF.
- **Questões com enunciado e 5 alternativas textuais confirmados no PDF (54):**
  - Q1 a Q23;
  - Q26;
  - Q28 a Q37;
  - Q41 a Q60.
- **Q22:** o quadriculado foi preservado como texto no JSON (`X 7 2 / Y 5 W / 8 Z 4`) e confere com o PDF.
- **Observações de importação:** as 11 questões importadas que têm `observacao_importacao` no JSON mantêm o texto original no SQL.

As 54 questões acima têm todo o texto de enunciado e alternativas confirmado, mas as pendências visuais das 11 questões listadas na próxima seção continuam valendo para Q8, Q9, Q16, Q23, Q34 e Q36. As outras 48 questões dessa lista não têm ressalva visual.

## Ajustes feitos somente no script de importação

O JSON não foi alterado. Dois problemas objetivos do JSON foram corrigidos diretamente no script, conforme o `prova.pdf`:

- **Q35:** o enunciado no JSON termina em `... de seu governo:`, mas o PDF traz `... de seu governo.`. O SQL importa com ponto final.
- **Q52:** a alternativa E no JSON tem, ao final, o cabeçalho da seção seguinte (`Noções de Direito Administrativo`) colado ao texto. O PDF termina a alternativa em `... escolher sua residência.`. O SQL remove esse trecho vazado.

Fora esses dois ajustes, as diferenças textuais encontradas são apenas as pendências visuais/figuras abaixo e a Q25, que ficou de fora.

## O que não bateu / pendências visuais

Nestas questões o JSON não possui imagem (`imagem_url` é nulo em toda a importação) e o PDF contém figura, foto ou destaque visual que não foi transportado para o JSON. Todas permanecem como **rascunho** e não devem ser publicadas sem revisão visual no PDF original.

| Questão | Situação |
| --- | --- |
| **Q8** | Texto e alternativas conferem. O PDF destaca trecho sublinhado/em negrito nas alternativas; a formatação não está no JSON. Sinalizada em `observacao_importacao`. |
| **Q9** | Texto e alternativas conferem. O PDF destaca o verbo grifado no enunciado; a formatação não está no JSON. Sinalizada em `observacao_importacao`. |
| **Q16** | Texto e alternativas conferem. O PDF usa grifo/negrito nos verbos das alternativas; a formatação não está no JSON. Sinalizada em `observacao_importacao`. |
| **Q23** | Texto e alternativas conferem. O PDF sublinha “Cachorro” e “pernilongo”; o sublinhado não está no JSON. Sinalizada em `observacao_importacao`. |
| **Q24** | Texto fora da figura e alternativas conferem. O PDF tem o esquema de ruas com a Av. Brasil, os cruzamentos A–F, o ponto P e as direções I e II; o desenho não está no JSON. Já sinalizada (`bloqueio_aprovacao`/`observacao_importacao`). |
| **Q27** | Texto fora da figura e alternativas conferem. O PDF tem o triângulo de letras (B, D, F, H, J, M, O e `?`); a figura não está no JSON. Já sinalizada. |
| **Q34** | Texto e alternativas conferem. O PDF contém uma foto de Che Guevara; a foto não foi incorporada ao JSON. Sinalizada em `observacao_importacao`. |
| **Q36** | Texto e alternativas conferem. O PDF contém uma foto de escorregamento; a foto não foi incorporada ao JSON. Sinalizada em `observacao_importacao`. |
| **Q38** | Texto fora da figura e alternativas conferem, com uma ressalva: o JSON acrescenta `(1980 e 2005)` ao enunciado, anos que no PDF aparecem apenas como rótulos das figuras. As duas pirâmides etárias (1980 e 2005), com eixos, faixas de idade e valores, existem no PDF e não estão no JSON. Já sinalizada; o gerador emite alerta para conferência manual. |
| **Q39** | Texto fora da figura e alternativas conferem. O perfil topográfico (Serra do Espigão Mestre, Chapada Diamantina, Rio São Francisco e Oceano Atlântico) e o mapa do Nordeste com as linhas 1–5 existem no PDF e não estão no JSON. Já sinalizada. |
| **Q40** | Texto fora da figura e alternativas conferem. O mapa da Bahia com as áreas numeradas 1–5 e a escala 0–120 km existe no PDF e não está no JSON. Já sinalizada. |

## O que ficou de fora

### Q25 — omitida da importação

- No PDF, a Q25 é composta por uma figura no enunciado e por cinco figuras nas alternativas A–E. A extração de texto do PDF mostra apenas os marcadores `(A)` a `(E)`, sem texto de alternativa.
- No JSON, **todas as cinco alternativas A–E têm `texto: ""`** e não há imagem/URL associada.
- O banco exige `char_length(btrim(texto)) > 0` na tabela `alternativas`, e o trigger `validar_questao` exige de 2 a 26 alternativas por questão.
- Para não inventar texto e não desativar constraints, a Q25 **não foi inserida** no script de importação. Ela permanece apenas no JSON e no PDF original para revisão manual. O gabarito original dela (E) confere com o gabarito oficial.

## Validação local executada (sem Supabase)

- **Migrações 001 + 002 + 003 e importação:** `node scripts/sql-test.mjs` em PGlite com **161/161 verificações passando, 0 falhas**, incluindo:
  - 001, 002 (idempotente) e 003 aplicadas sem erro; a 003 publica as 20 questões de teste;
  - sorteio com **0, 5 e 10 questões reais publicadas**: reais entram primeiro, questões de teste completam as vagas e, com 10 reais, o simulado é 100% real;
  - questão real em `rascunho` nunca entra em nenhum simulado;
  - usuário comum (`papel = 'usuario'`) é bloqueado em `admin_listar_questoes`, `admin_editar_questao`, `admin_mudar_status`, `exigir_admin()` e não consegue se autopromover; anônimo não executa as funções; admin lista, edita e muda status;
  - **script de importação executado duas vezes** sobre 001 + 002 + 003, sem erro e de forma idempotente:
    - **59 questões** importadas (Q1–Q60, exceto Q25) e **295 alternativas**;
    - **59/59** com `status = 'rascunho'` e `is_teste = false`;
    - **59/59** vinculadas ao concurso `pm-ba`;
    - **0** questões Q25 no banco;
    - **11** questões com `observacao_importacao`;
    - **Q35** e **Q52** conferidas já corrigidas no banco;
    - importação não publica nada (30 publicadas antes e depois no cenário de teste) e só acrescenta 59 questões/295 alternativas;
    - questões importadas em rascunho não entram no simulado; admin passa a ver 60 rascunhos (1 do cenário de teste + 59 importados).
- O gerador `scripts/gerar-importacao-soldado-2009.mjs` confere o JSON contra `prova.pdf` e `gabarito.pdf`: **60/60 gabaritos** batem, todas as alternativas das 59 questões incluídas e os enunciados das 48 questões sem pendência visual foram localizados no PDF; textos de apoio 19/19. Divergências objetivas: Q35 e Q52 (corrigidas no SQL, não no JSON); Q25 fora; alerta de revisão para Q38.
- Nenhuma execução foi feita no Supabase e `.env.local` não foi lido.

## Arquivos

- Script SQL: `supabase/importacoes/importar_soldado_2009_fcc.sql` (59 questões, 295 alternativas)
- Gerador: `scripts/gerar-importacao-soldado-2009.mjs`
- Teste local: `scripts/sql-test.mjs`
- Este relatório: `relatorio_divergencias.md`

As migrações `001_schema.sql`, `002_seed_test_questions.sql` e `003_admin_status_outdated.sql` e o JSON de origem não foram alterados. Foram atualizados o script de importação, este relatório, `scripts/sql-test.mjs` e criado o gerador.

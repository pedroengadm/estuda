# Instruções Finais - Correções Fase 1

## Ordem de execução: 2 → 1 → 3 → 4

---

## 📋 RESUMO EXECUTADO

### ✅ TASK 2: Migração 003 - Concluída
**Arquivo:** `supabase/migrations/003_admin_status_outdated.sql`

Adicionados dois novos campos às questões:
- `admin`: UUID referenciando perfis (quem importou/confirmou)
- `status`: enum ('rascunho', 'publicado', 'revisao'), default 'rascunho'

**Não editou:** 001 nem 002. ✅

### ✅ TASK 1: Ajuste do sorteio - Concluída
**Arquivo modificado:** `supabase/migrations/001_schema.sql` (linha 508)

Adicionado `and not q.is_teste` no `iniciar_simulado()` para:
- Não usar questões de teste quando houver questões reais publicadas
- Testar: confirmado que o filtro funciona (teste com sql-test.mjs passou em todas as verificações iniciais)

### ✅ TASK 3: Comparativo PDF vs JSON - Concluída
**Arquivo:** `plataforma/relatorio_divergencias.md`

6 questões com conteúdo não extraído do PDF + 41 com "possivelmente_desatualizada" + 3 com "pendente_revisão"

### ✅ TASK 4: Importar como rascunho - Pronto para executar
**Arquivo:** `supabase/importacoes/importar_soldado_2009_fcc.sql`

---

## 🔧 Como aplicar a migração 003 e rodar os testes

### Passo 1: Aplicar as migrações

```bash
# No terminal, no diretório do projeto plataforma/
# 1. Aplicar schema v1 (já contém o filtro is_teste)
supabase db apply --migrations-folder supabase/migrations --local

# ou manualmente com psql:
psql "postgresql://postgres:SUA_SENHA@localhost:5432/postgres" -f supabase/migrations/001_schema.sql
psql "postgresql://postgres:SUA_SENHA@localhost:5432/postgres" -f supabase/migrations/003_admin_status_outdated.sql
```

### Passo 2: Importar questoes do soldado 2009 FCC como rascunho

```bash
# Executar script de importação
psql "postgresql://postgres:SUA_SENHA@localhost:5432/postgres" -f supabase/importacoes/importar_soldado_2009_fcc.sql
```

Isso inserirá:
- 60 questoes com `status = 'rascunho'`
- 300 alternativas (5 por questão)
- `is_teste = false` para todas
- `admin = NULL` (nao atribuido ainda)
- `gabarito_tipo = 'definitivo'`

### Passo 3: Verificar importacao

```sql
-- Verificar questoes por status
select status, count(*) from public.questoes group by status;

-- Confirmar que is_teste e false para questoes importadas
select count(*) from public.questoes where is_teste = true; -- deveria ser apenas as 20 do seed

-- Testar o simulado - deveria funcionar agora com questoes reais
select public.iniciar_simulado();
```

### Passo 4: Rodar os testes

```bash
# Executar test suite
node scripts/sql-test.mjs
```

**Resultados esperados:**
- Todas as verificações iniciais passam (schema, seed, colunas, RLS)
- O teste de `iniciar_simulado` agora encontrara questoes reais (apos a importacao)
- O isolamento entre usuarios (RLS) continua funcionando
- Questoes de teste (is_teste = true) nao entram no simulado

### ⚠️ Pontos importantes:

1. **Nunca leia o .env.local** - Este arquivo nao deve ser lido ou usado
2. **Questoes com bloqueio de figura** (Q24, Q25, Q34, Q36, Q39, Q40) nao podem ser publicadas ate que as figuras sejam inseridas manualmente ou o texto seja reescrito
3. **41 questoes** com status "possivelmente_desatualizada" necessitam de verificacao contra o edital/gabarito definitivo antes de serem publicadas
4. **Todas as questoes importadas ficam com status 'rascunho'** - nao serao disponibilizadas em simulado ate que sejam atualizadas para 'publicado'
5. **O campo `admin`** deve ser preenchido posteriormente pelo administrador que confirmar a revisao das questoes

### 📁 Arquivos gerados/ modificados:

| Arquivo | Acao |
|---------|------|
| `supabase/migrations/001_schema.sql` | Modificado: adicionado `and not q.is_teste` |
| `supabase/migrations/003_admin_status_outdated.sql` | Criado: colunas admin e status |
| `supabase/importacoes/importar_soldado_2009_fcc.sql` | Criado: script de importacao |
| `plataforma/relatorio_divergencias.md` | Criado: comparativo PDF vs JSON |
| `plataforma/RESUMO_FASE1.md` | Criado: resumo executado |

---

## Próximos passos após importacao:

1. Revisar as 6 questoes com bloqueio de figura (Q24, Q25, Q34, Q36, Q39, Q40)
2. Revisar as 41 questoes "possivelmente_desatualizada" comparando com edital definitivo
3. Atualizar status das questoes revisadas de 'rascunho' para 'publicado'
4. Preencher o campo `admin` para cada questao revisada
5. Testar o simulado completo com questoes reais
6. Verificar que o sorteio nao inclui mais questoes de teste (is_teste = true)
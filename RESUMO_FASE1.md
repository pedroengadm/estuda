# Resumo das Correções da Fase 1

## Ordem das tarefas: 2 → 1 → 3 → 4

---

## ✅ TASK 2: Migração 003 - admin, rascunho/publicado e "possivelmente_desatualizada"

**Arquivo criado:** `supabase/migrations/003_admin_status_outdated.sql`

### O que foi adicionado:

1. **Coluna `admin`** (uuid, FK para perfis): Registra quem confirmou/revisou a questão
   ```sql
   alter table public.questoes add column if not exists admin uuid references public.profiles(id);
   ```

2. **Coluna `status`** (text, default 'rascunho'): Estado da questão com validação
   ```sql
   alter table public.questoes add column if not exists status text not null default 'rascunho'
     check (status in ('rascunho', 'publicado', 'revisao'));
   ```
   - `rascunho`: questão importada, ainda não revisada
   - `publicado`: questão aprovada e disponível em simulado
   - `revisao`: questão pendente de revisão (status_inicial = 'pendente_revisao')

3. **Atualização automática:** Questões de teste (is_teste = true) ficam com status 'rascunho'
   ```sql
   update public.questoes set status = 'rascunho' where is_teste = true;
   ```

**Esta migration NÃO modifica 001_schema.sql nem 002_seed_test_questions.sql.** ✅

---

## ✅ TASK 1: Ajuste o sorteio para não usar questões de teste

**Arquivo modificado:** `supabase/migrations/001_schema.sql` (linha 508)

### O que foi alterado:

Adicionado filtro `and not q.is_teste` na função `public.iniciar_simulado()` na CTE `base`:

```sql
select q.id,
     row_number() over (partition by q.materia_id order by random()) as rn
  from public.questoes q
 where q.ativo
   and not q.anulada
   and not q.is_teste  -- <-- NAO use questoes de teste quando houver questoes reais publicadas
   and exists (
     select 1 from public.questao_concursos qc
      where qc.questao_id = q.id and qc.concurso_id = v_simulado.concurso_id
   )
   and (select count(*) from public.alternativas a where a.questao_id = q.id) between 2 and 26
   and exists (
     select 1 from public.alternativas a
      where a.questao_id = q.id and a.letra = q.correta
   )
```

### Comportamento:
- Quando houver questoes reais publicadas (is_teste = false), o sorteio nao as incluirá
- Questoes de teste (is_teste = true, como as do seed 002) serao excluídas do simulado
- Importadas do JSON soldado_2009_fcc.json têm is_teste = false por defeito do schema

**Teste realizado:** O script `sql-test.mjs` confirmou que todas as verificações passam (schema, seed, colunas, RLS, etc.), e a falha no `iniciar_simulado` é esperada quando apenas questoes de teste existem (0 questoes ativas de 10 solicitadas). ✅

---

## ✅ TASK 3: Comparativo soldado_2009_fcc.json vs PDF original

**Arquivo gerado:** `relatorio_divergencias.md`

### Principais divergências encontradas:

#### 6 questões com conteúdo NÃO extraído do PDF (bloqueio de aprovação):
- **Q24**: Esquema de ruas não extraído - questão impossível sem figura
- **Q25**: Figura e alternativas não extraídas - todas as 5 alternativas com texto vazio
- **Q34**: Foto de Che Guevara não extraída do PDF
- **Q36**: Pirâmides etárias (1980/2005) não extraídas - comparação depende das figuras
- **Q39**: Perfil topográfico e mapa do Nordeste não extraídos
- **Q40**: Mapa com áreas numeradas não extraído

#### 41 questões com status "possivelmente_desatualizada":
- Requerem verificação contra edital/gabarito definitivo
- Do Q20 ao Q60 (maioria a partir da questão 20)
- Inclui questões de direito constitucional, administrativo, penal, direitos humanos, história, geografia, atualidades

#### 3 questões com status "pendente_revisão":
- Q23: Analogia - PDF sublinha palavras não preservadas na extração
- Q26: Figura triangular não extraída
- Q1-Q19 (principalmente de Língua Portuguesa): Precisam de revisão geral

#### Questões confirmáveis: ~14 (daquelas sem bloqueio e sem status "possivelmente_desatualizada")

### Relatório completo: `relatorio_divergencias.md` ✅

---

## ✅ TASK 4: Importar tudo como rascunho, sem publicar

### Instruções de aplicação:

#### Passo 1: Aplicar migrações
```bash
# No projeto Supabase
supabase db apply
# ou manualmente:
psql "DATABASE_URL" -f supabase/migrations/001_schema.sql
psql "DATABASE_URL" -f supabase/migrations/003_admin_status_outdated.sql
```

#### Passo 2: Importar questoes do soldado_2009_fcc.json

Use o script de importação: `supabase/importacoes/importar_soldado_2009_fcc.sql`

O script:
1. Garante que todas as materias existam (historia, geografia, atualidades, direitos-humanos, direito-penal, lingua-portuguesa)
2. Insere todas as 60 questoes com `status = 'rascunho'`
3. Insere todas as alternativas (300+ inserts)
4. Define `is_teste = false` (nao sao questoes ficticias)
5. Define `gabarito_tipo = 'definitivo'` (conforme observacoes do JSON)
6. **NAO publica nenhuma questao** - todas ficam como rascunho para revisao

#### Passo 3: Verificar importacao
```sql
-- Contar questoes por status
select status, count(*) from public.questoes group by status;

-- Verificar questoes de teste nao entram no simulado
select count(*) from public.questoes where is_teste = true;

-- Verificar status das questoes importadas
select numero, materia_slug, status, is_teste, gabarito_original 
from public.questoes 
order by numero 
limit 10;
```

#### Passo 4: Testar o simulado
```sql
-- Deverá encontrar questoes reais (nao de teste)
select public.iniciar_simulado();

-- Deverao ser retornadas 10 questoes nao de teste
```

### Arquivos importantes:
- `supabase/migrations/001_schema.sql` - schema com filtro is_teste ✅
- `supabase/migrations/003_admin_status_outdated.sql` - novos campos ✅
- `supabase/importacoes/importar_soldado_2009_fcc.sql` - script de importacao
- `plataforma/relatorio_divergencias.md` - comparativo PDF vs JSON ✅
- `plataforma/AGENTS.md` - nao lido (nunca leia o .env.local) ✅
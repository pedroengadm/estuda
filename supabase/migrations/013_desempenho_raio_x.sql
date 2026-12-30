-- ============================================================================
-- Estuda - Migração 013: Desempenho analítico e Raio-X PMBA
--
-- Regras:
--   * Fonte única: respostas registradas no simulado diário, no treino livre e
--     nos simulados de estudo (provas e mistos), exatamente como já ocorre em
--     desempenho_por_materia() e nos totais de resumo_usuario().
--   * Histórico semanal (8 semanas, incluindo a atual) e mensal (6 meses,
--     incluindo o atual), com semanas/meses vazios preservados (percentual null).
--   * Comparativos móveis de 7 e 30 dias contra os 7/30 dias anteriores.
--   * Dificuldades por matéria e por assunto, assuntos dominados e
--     recomendações automáticas de estudo.
--   * Indicador de preparação (0-100) apenas como estimativa interna:
--       - exige ao menos 20 questões respondidas;
--       - 75% aproveitamento geral + 25% volume (até 200 questões).
--     Não é previsão de aprovação nem considera edital, concorrência ou nota.
--   * Nenhuma tabela nova; somente RPC SECURITY DEFINER com dados de auth.uid().
-- ============================================================================
begin;

create or replace function public.desempenho_analise()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with base as (
    select sq.questao_id,
           sq.correta,
           (sq.respondida_em at time zone 'America/Bahia')::date as dia
      from public.simulado_questoes sq
      join public.simulados s on s.id = sq.simulado_id
     where s.user_id = auth.uid()
       and sq.resposta is not null
       and sq.respondida_em is not null
    union all
    select tq.questao_id,
           tq.correta,
           (tq.respondida_em at time zone 'America/Bahia')::date as dia
      from public.treino_livre_questoes tq
      join public.treino_livre_rodadas r on r.id = tq.rodada_id
     where r.user_id = auth.uid()
       and tq.resposta is not null
       and tq.respondida_em is not null
    union all
    select eq.questao_id,
           eq.correta,
           (eq.respondida_em at time zone 'America/Bahia')::date as dia
      from public.simulados_estudo_questoes eq
      join public.simulados_estudo e on e.id = eq.simulado_id
     where e.user_id = auth.uid()
       and eq.resposta is not null
       and eq.respondida_em is not null
  ),
  tentativas as (
    select b.questao_id,
           coalesce(b.correta, false) as correta,
           b.dia,
           q.materia_id,
           m.nome as materia,
           m.ordem as materia_ordem,
           q.assunto
      from base b
      join public.questoes q on q.id = b.questao_id
      join public.materias m on m.id = q.materia_id
  ),
  totais as (
    select count(*)::int as total,
           count(*) filter (where correta)::int as acertos
      from tentativas
  ),
  totais_json as (
    select total,
           acertos,
           (total - acertos)::int as erros,
           case when total = 0 then null
                else round(100.0 * acertos / total)::int end as percentual
      from totais
  ),
  indice as (
    select case when total < 20 then null
                else round(0.75 * percentual + 0.25 * least(100, total / 2.0))::int
           end as valor
      from totais_json
  ),
  semanas as (
    select gs::date as inicio,
           (gs + interval '6 days')::date as fim
      from generate_series(
        date_trunc('week', public.dia_atual())::date - interval '7 weeks',
        date_trunc('week', public.dia_atual())::date,
        interval '1 week'
      ) as gs
  ),
  semanal as (
    select s.inicio,
           s.fim,
           count(t.questao_id)::int as total,
           count(*) filter (where t.correta)::int as acertos,
           (count(t.questao_id) - count(*) filter (where t.correta))::int as erros,
           case when count(t.questao_id) = 0 then null
                else round(100.0 * count(*) filter (where t.correta) / count(t.questao_id))::int
           end as percentual
      from semanas s
      left join tentativas t on t.dia between s.inicio and s.fim
     group by s.inicio, s.fim
  ),
  meses as (
    select gs::date as inicio,
           (gs + interval '1 month' - interval '1 day')::date as fim
      from generate_series(
        date_trunc('month', public.dia_atual())::date - interval '5 months',
        date_trunc('month', public.dia_atual())::date,
        interval '1 month'
      ) as gs
  ),
  mensal as (
    select m.inicio,
           m.fim,
           count(t.questao_id)::int as total,
           count(*) filter (where t.correta)::int as acertos,
           (count(t.questao_id) - count(*) filter (where t.correta))::int as erros,
           case when count(t.questao_id) = 0 then null
                else round(100.0 * count(*) filter (where t.correta) / count(t.questao_id))::int
           end as percentual
      from meses m
      left join tentativas t on t.dia between m.inicio and m.fim
     group by m.inicio, m.fim
  ),
  comp7 as (
    select count(*) filter (
             where dia between public.dia_atual() - 6 and public.dia_atual()
           )::int as atual_total,
           count(*) filter (
             where correta and dia between public.dia_atual() - 6 and public.dia_atual()
           )::int as atual_acertos,
           count(*) filter (
             where dia between public.dia_atual() - 13 and public.dia_atual() - 7
           )::int as anterior_total,
           count(*) filter (
             where correta and dia between public.dia_atual() - 13 and public.dia_atual() - 7
           )::int as anterior_acertos
      from tentativas
  ),
  comp7_calc as (
    select *,
           case when atual_total = 0 then null
                else round(100.0 * atual_acertos / atual_total)::int end as atual_percentual,
           case when anterior_total = 0 then null
                else round(100.0 * anterior_acertos / anterior_total)::int end as anterior_percentual
      from comp7
  ),
  comp30 as (
    select count(*) filter (
             where dia between public.dia_atual() - 29 and public.dia_atual()
           )::int as atual_total,
           count(*) filter (
             where correta and dia between public.dia_atual() - 29 and public.dia_atual()
           )::int as atual_acertos,
           count(*) filter (
             where dia between public.dia_atual() - 59 and public.dia_atual() - 30
           )::int as anterior_total,
           count(*) filter (
             where correta and dia between public.dia_atual() - 59 and public.dia_atual() - 30
           )::int as anterior_acertos
      from tentativas
  ),
  comp30_calc as (
    select *,
           case when atual_total = 0 then null
                else round(100.0 * atual_acertos / atual_total)::int end as atual_percentual,
           case when anterior_total = 0 then null
                else round(100.0 * anterior_acertos / anterior_total)::int end as anterior_percentual
      from comp30
  ),
  materias as (
    select materia_id,
           materia,
           materia_ordem as ordem,
           count(*)::int as total,
           count(*) filter (where correta)::int as acertos,
           count(*) filter (where not correta)::int as erros,
           round(100.0 * count(*) filter (where correta) / count(*))::int as percentual
      from tentativas
     group by materia_id, materia, materia_ordem
  ),
  materias_publicas as (
    select m.materia_id,
           m.materia,
           m.total,
           m.acertos,
           m.erros,
           m.percentual,
           (m.percentual < coalesce((select percentual from totais_json), 0)) as abaixo_da_media,
           m.ordem
      from materias m
  ),
  materias_json as (
    select coalesce(
             jsonb_agg(
               jsonb_build_object(
                 'materia_id', materia_id,
                 'materia', materia,
                 'total', total,
                 'acertos', acertos,
                 'erros', erros,
                 'percentual', percentual,
                 'abaixo_da_media', abaixo_da_media
               )
               order by ordem, materia
             ),
             '[]'::jsonb
           ) as lista
      from materias_publicas
  ),
  limiar_materias as (
    select least(3, coalesce(max(total), 0)) as n from materias
  ),
  materias_dificeis as (
    select m.*
      from materias_publicas m
     where m.total >= (select n from limiar_materias)
     order by m.percentual asc, m.erros desc, m.total desc, m.materia asc
     limit 5
  ),
  materias_dificeis_json as (
    select coalesce(
             jsonb_agg(
               jsonb_build_object(
                 'materia_id', materia_id,
                 'materia', materia,
                 'total', total,
                 'acertos', acertos,
                 'erros', erros,
                 'percentual', percentual,
                 'abaixo_da_media', abaixo_da_media
               )
               order by percentual asc, erros desc, total desc, materia asc
             ),
             '[]'::jsonb
           ) as lista
      from materias_dificeis
  ),
  assuntos as (
    select materia_id,
           materia,
           materia_ordem as ordem,
           assunto,
           count(*)::int as total,
           count(*) filter (where correta)::int as acertos,
           count(*) filter (where not correta)::int as erros,
           round(100.0 * count(*) filter (where correta) / count(*))::int as percentual
      from tentativas
     group by materia_id, materia, materia_ordem, assunto
  ),
  limiar_assuntos as (
    select least(2, coalesce(max(total), 0)) as n from assuntos
  ),
  assuntos_relevantes as (
    select a.*
      from assuntos a
     where a.total >= (select n from limiar_assuntos)
  ),
  assuntos_dificeis as (
    select *
      from assuntos_relevantes
     where erros > 0
     order by percentual asc, erros desc, total desc, materia asc, assunto asc
     limit 5
  ),
  assuntos_dificeis_json as (
    select coalesce(
             jsonb_agg(
               jsonb_build_object(
                 'materia_id', materia_id,
                 'materia', materia,
                 'assunto', assunto,
                 'total', total,
                 'acertos', acertos,
                 'erros', erros,
                 'percentual', percentual
               )
               order by percentual asc, erros desc, total desc, materia asc, assunto asc
             ),
             '[]'::jsonb
           ) as lista
      from assuntos_dificeis
  ),
  assuntos_dominados as (
    select *
      from assuntos_relevantes
     where total >= 2
       and percentual >= 80
     order by percentual desc, total desc, materia asc, assunto asc
     limit 5
  ),
  assuntos_dominados_json as (
    select coalesce(
             jsonb_agg(
               jsonb_build_object(
                 'materia_id', materia_id,
                 'materia', materia,
                 'assunto', assunto,
                 'total', total,
                 'acertos', acertos,
                 'erros', erros,
                 'percentual', percentual
               )
               order by percentual desc, total desc, materia asc, assunto asc
             ),
             '[]'::jsonb
           ) as lista
      from assuntos_dominados
  ),
  recomendacoes_base as (
    select md.materia_id,
           md.materia,
           md.percentual,
           md.total,
           md.acertos,
           md.erros,
           coalesce((select percentual from totais_json), 0) as media_geral,
           md.abaixo_da_media,
           top.assunto,
           top.percentual as assunto_percentual,
           top.total as assunto_total,
           top.erros as assunto_erros
      from (
        select *
          from materias_dificeis
         order by percentual asc, erros desc, total desc, materia asc
         limit 3
      ) md
      left join lateral (
        select a.assunto,
               a.percentual,
               a.total,
               a.erros
          from assuntos_relevantes a
         where a.materia_id = md.materia_id
           and a.erros > 0
         order by a.percentual asc, a.erros desc, a.total desc, a.assunto asc
         limit 1
      ) top on true
  ),
  recomendacoes_json as (
    select coalesce(
             jsonb_agg(
               jsonb_build_object(
                 'materia_id', materia_id,
                 'materia', materia,
                 'percentual', percentual,
                 'media_geral', media_geral,
                 'abaixo_da_media', abaixo_da_media,
                 'total', total,
                 'acertos', acertos,
                 'erros', erros,
                 'assunto', assunto,
                 'assunto_percentual', assunto_percentual,
                 'assunto_total', assunto_total,
                 'assunto_erros', assunto_erros
               )
               order by percentual asc, erros desc, total desc, materia asc
             ),
             '[]'::jsonb
           ) as lista
      from recomendacoes_base
  )
  select jsonb_build_object(
    'gerado_em', now(),
    'totais', (
      select jsonb_build_object(
        'total', total,
        'acertos', acertos,
        'erros', erros,
        'percentual', percentual
      )
      from totais_json
    ),
    'indice_preparacao', (select valor from indice),
    'minimo_questoes_indicador', 20,
    'semanal', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'inicio', inicio,
            'fim', fim,
            'total', total,
            'acertos', acertos,
            'erros', erros,
            'percentual', percentual
          )
          order by inicio
        ),
        '[]'::jsonb
      )
      from semanal
    ),
    'mensal', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'inicio', inicio,
            'fim', fim,
            'total', total,
            'acertos', acertos,
            'erros', erros,
            'percentual', percentual
          )
          order by inicio
        ),
        '[]'::jsonb
      )
      from mensal
    ),
    'comparativo_7d', (
      select jsonb_build_object(
        'atual', jsonb_build_object(
          'total', atual_total,
          'acertos', atual_acertos,
          'erros', atual_total - atual_acertos,
          'percentual', atual_percentual
        ),
        'anterior', jsonb_build_object(
          'total', anterior_total,
          'acertos', anterior_acertos,
          'erros', anterior_total - anterior_acertos,
          'percentual', anterior_percentual
        ),
        'variacao_pp', case
          when atual_percentual is null or anterior_percentual is null then null
          else atual_percentual - anterior_percentual
        end
      )
      from comp7_calc
    ),
    'comparativo_30d', (
      select jsonb_build_object(
        'atual', jsonb_build_object(
          'total', atual_total,
          'acertos', atual_acertos,
          'erros', atual_total - atual_acertos,
          'percentual', atual_percentual
        ),
        'anterior', jsonb_build_object(
          'total', anterior_total,
          'acertos', anterior_acertos,
          'erros', anterior_total - anterior_acertos,
          'percentual', anterior_percentual
        ),
        'variacao_pp', case
          when atual_percentual is null or anterior_percentual is null then null
          else atual_percentual - anterior_percentual
        end
      )
      from comp30_calc
    ),
    'materias', (select lista from materias_json),
    'materias_dificeis', (select lista from materias_dificeis_json),
    'assuntos_dificeis', (select lista from assuntos_dificeis_json),
    'assuntos_dominados', (select lista from assuntos_dominados_json),
    'recomendacoes', (select lista from recomendacoes_json)
  );
$$;

revoke all on function public.desempenho_analise() from public, anon;
grant execute on function public.desempenho_analise() to authenticated;

commit;

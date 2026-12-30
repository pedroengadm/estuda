-- ============================================================================
-- Estuda — Migração 008: prioridade do simulado diário por histórico do aluno.
--
-- Regras:
--   * Mantém as questões elegíveis da 003: publicadas, ativas, não anuladas,
--     vinculadas ao concurso, 2..26 alternativas e gabarito existente.
--   * Mantém reais antes das questões de teste e 1 simulado por dia.
--   * Prioriza questões que o aluno nunca respondeu em nenhum modo
--     (simulado, sprint, caderno ou Desforra).
--   * Quando faltam inéditas, completa primeiro com as respondidas cuja
--     última tentativa foi errada e depois com as acertadas; dentro de cada
--     grupo, das respondidas há mais tempo para as mais recentes.
--   * Dentro de cada faixa, o row_number por matéria preserva o equilíbrio
--     entre matérias (especialmente entre as ainda inéditas).
--   * Retrato por tentativa: usa a resposta mais recente do aluno na questão;
--     em empate de horário, considera erro.
-- ============================================================================
begin;

create or replace function public.iniciar_simulado()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid         uuid := auth.uid();
  v_concurso_id uuid;
  v_cargo_id    uuid;
  v_dia         date := public.dia_atual();
  v_simulado    public.simulados;
  v_qtd         integer;
  v_res         jsonb;
  c_total       constant smallint := 10;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select p.concurso_id, p.cargo_id into v_concurso_id, v_cargo_id
    from public.profiles p where p.id = v_uid;
  if not found then
    raise exception 'Perfil não encontrado.' using errcode = 'P0002';
  end if;

  select * into v_simulado from public.simulados s
   where s.user_id = v_uid and s.dia = v_dia;

  if not found then
    begin
      insert into public.simulados (user_id, concurso_id, cargo_id, dia, total)
      values (v_uid, v_concurso_id, v_cargo_id, v_dia, c_total)
      returning * into v_simulado;
    exception when unique_violation then
      select * into v_simulado from public.simulados s
       where s.user_id = v_uid and s.dia = v_dia;
    end;
  end if;

  if not exists (select 1 from public.simulado_questoes sq where sq.simulado_id = v_simulado.id) then
    with tentativas as (
      select sq.questao_id, sq.respondida_em, sq.correta
        from public.simulado_questoes sq
        join public.simulados s on s.id = sq.simulado_id
       where s.user_id = v_uid
         and sq.resposta is not null
         and sq.respondida_em is not null
      union all
      select sq.questao_id, sq.respondida_em, sq.correta
        from public.sprint_questoes sq
        join public.sprints s on s.id = sq.sprint_id
       where s.user_id = v_uid
         and sq.resposta is not null
         and sq.respondida_em is not null
      union all
      select ct.questao_id, ct.respondida_em, ct.correta
        from public.caderno_tentativas ct
       where ct.user_id = v_uid
         and ct.respondida_em is not null
      union all
      select dq.questao_id, dq.respondida_em, dq.correta
        from public.desforra_questoes dq
        join public.desforras d on d.id = dq.desforra_id
       where d.user_id = v_uid
         and dq.resposta is not null
         and dq.respondida_em is not null
    ),
    ultimas as (
      select distinct on (t.questao_id)
             t.questao_id,
             t.respondida_em as ultima_em,
             t.correta as ultima_correta
        from tentativas t
       order by t.questao_id, t.respondida_em desc, t.correta asc
    ),
    base as (
      select q.id,
             q.is_teste,
             q.materia_id,
             u.ultima_em,
             case
               when u.ultima_em is null then 0
               when u.ultima_correta is false then 1
               else 2
             end as prioridade,
             row_number() over (
               partition by q.is_teste, q.materia_id
               order by
                 case
                   when u.ultima_em is null then 0
                   when u.ultima_correta is false then 1
                   else 2
                 end,
                 u.ultima_em asc nulls first,
                 random()
             ) as rn
        from public.questoes q
        left join ultimas u on u.questao_id = q.id
       where q.ativo
         and not q.anulada
         and q.status = 'publicado'
         and exists (select 1 from public.questao_concursos qc
                      where qc.questao_id = q.id and qc.concurso_id = v_simulado.concurso_id)
         and (select count(*) from public.alternativas a where a.questao_id = q.id) between 2 and 26
         and exists (select 1 from public.alternativas a
                      where a.questao_id = q.id and a.letra = q.correta)
    ),
    top as (
      select b.id,
             b.is_teste,
             b.prioridade,
             b.ultima_em,
             b.rn,
             random() as desempate
        from base b
       order by b.is_teste,
                b.prioridade,
                b.ultima_em asc nulls first,
                b.rn,
                random()
       limit c_total
    )
    insert into public.simulado_questoes (simulado_id, questao_id, ordem)
    select v_simulado.id,
           t.id,
           (row_number() over (
              order by t.is_teste,
                       t.prioridade,
                       t.ultima_em asc nulls first,
                       t.rn,
                       t.desempate
           ))::smallint
      from top t;

    select count(*) into v_qtd from public.simulado_questoes sq
     where sq.simulado_id = v_simulado.id;
    if v_qtd < c_total then
      raise exception 'Não há questões suficientes para montar o simulado (encontradas % de %).',
        v_qtd, c_total using errcode = 'P0001';
    end if;
  end if;

  select jsonb_build_object(
    'simulado', jsonb_build_object(
      'id', v_simulado.id, 'dia', v_simulado.dia, 'status', v_simulado.status,
      'total', v_simulado.total, 'iniciado_em', v_simulado.iniciado_em,
      'finalizado_em', v_simulado.finalizado_em),
    'questoes', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', sq.id, 'ordem', sq.ordem, 'questao_id', q.id,
          'materia', m.nome, 'assunto', q.assunto, 'banca', q.banca,
          'ano', q.ano, 'numero', q.numero, 'enunciado', q.enunciado,
          'texto_apoio', q.texto_apoio, 'imagem_url', q.imagem_url,
          'is_teste', q.is_teste,
          'alternativas', coalesce((
            select jsonb_agg(jsonb_build_object('letra', a.letra, 'texto', a.texto) order by a.ordem)
              from public.alternativas a where a.questao_id = q.id), '[]'::jsonb),
          'resposta', sq.resposta, 'correta', sq.correta,
          'gabarito', case when sq.resposta is not null then q.correta end
        ) order by sq.ordem)
        from public.simulado_questoes sq
        join public.questoes q on q.id = sq.questao_id
        join public.materias m on m.id = q.materia_id
       where sq.simulado_id = v_simulado.id), '[]'::jsonb)
  ) into v_res;

  return v_res;
end;
$$;

commit;

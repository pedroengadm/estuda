-- ============================================================================
-- Estuda — Migração 003: status das questões, papel de admin e sorteio
-- Rodar UMA vez, depois de 001 e 002. Não altera esses arquivos.
-- ============================================================================
begin;

-- 1. Colunas (todos os ALTER antes de qualquer UPDATE)
alter table public.questoes
  add column if not exists status text not null default 'rascunho'
    check (status in ('rascunho', 'revisao', 'possivelmente_desatualizada', 'publicado')),
  add column if not exists observacao_importacao text;

alter table public.profiles
  add column if not exists papel text not null default 'usuario'
    check (papel in ('admin', 'usuario'));
-- O usuário comum não altera "papel": a 001 só libera UPDATE da coluna "nome".

-- 2. Questões de teste continuam publicadas
update public.questoes set status = 'publicado' where is_teste;

-- 3. Sorteio: só publicadas; reais primeiro, teste apenas para completar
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
    with base as (
      select q.id, q.is_teste,
             row_number() over (partition by q.is_teste, q.materia_id order by random()) as rn
        from public.questoes q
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
      select b.id, b.is_teste, b.rn, random() as desempate
        from base b
       order by b.is_teste, b.rn, random()
       limit c_total
    )
    insert into public.simulado_questoes (simulado_id, questao_id, ordem)
    select v_simulado.id, t.id,
           (row_number() over (order by t.is_teste, t.rn, t.desempate))::smallint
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

-- 4. Funções de administração (o papel é conferido no banco)
create or replace function public.exigir_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.profiles p
                  where p.id = auth.uid() and p.papel = 'admin') then
    raise exception 'Acesso restrito à administração.' using errcode = '42501';
  end if;
end;
$$;

create or replace function public.admin_listar_questoes(p_status text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exigir_admin();
  return coalesce((
    select jsonb_agg(to_jsonb(q) || jsonb_build_object(
             'materia', m.slug,
             'alternativas', coalesce((
               select jsonb_agg(jsonb_build_object('letra', a.letra, 'texto', a.texto) order by a.ordem)
                 from public.alternativas a where a.questao_id = q.id), '[]'::jsonb)
           ) order by q.ano, q.numero, q.id)
      from public.questoes q
      join public.materias m on m.id = q.materia_id
     where p_status is null or q.status = p_status
  ), '[]'::jsonb);
end;
$$;

-- Edita só os campos enviados. Toda edição devolve a questão para revisão.
create or replace function public.admin_editar_questao(p_id uuid, p_dados jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_alt record;
begin
  perform public.exigir_admin();

  update public.questoes q set
    enunciado   = case when p_dados ? 'enunciado'   then p_dados->>'enunciado'   else q.enunciado end,
    texto_apoio = case when p_dados ? 'texto_apoio' then p_dados->>'texto_apoio' else q.texto_apoio end,
    imagem_url  = case when p_dados ? 'imagem_url'  then p_dados->>'imagem_url'  else q.imagem_url end,
    assunto     = case when p_dados ? 'assunto'     then p_dados->>'assunto'     else q.assunto end,
    correta     = case when p_dados ? 'correta'     then p_dados->>'correta'     else q.correta end,
    anulada     = case when p_dados ? 'anulada'     then (p_dados->>'anulada')::boolean else q.anulada end,
    observacao_importacao = case when p_dados ? 'observacao_importacao'
                                 then p_dados->>'observacao_importacao'
                                 else q.observacao_importacao end,
    status      = 'revisao'
  where q.id = p_id;

  if not found then
    raise exception 'Questão não encontrada.' using errcode = 'P0002';
  end if;

  for v_alt in select key, value from jsonb_each_text(coalesce(p_dados->'alternativas', '{}'::jsonb))
  loop
    update public.alternativas set texto = v_alt.value
     where questao_id = p_id and letra = v_alt.key;
    if not found then
      raise exception 'Alternativa % não existe nesta questão.', v_alt.key using errcode = '22023';
    end if;
  end loop;
end;
$$;

create or replace function public.admin_mudar_status(p_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.exigir_admin();
  update public.questoes set status = p_status where id = p_id;
  if not found then
    raise exception 'Questão não encontrada.' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.exigir_admin() from public, anon, authenticated;
revoke all on function public.admin_listar_questoes(text) from public, anon;
revoke all on function public.admin_editar_questao(uuid, jsonb) from public, anon;
revoke all on function public.admin_mudar_status(uuid, text) from public, anon;
grant execute on function public.admin_listar_questoes(text) to authenticated;
grant execute on function public.admin_editar_questao(uuid, jsonb) to authenticated;
grant execute on function public.admin_mudar_status(uuid, text) to authenticated;

commit;

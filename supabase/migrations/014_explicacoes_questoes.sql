-- ============================================================================
-- Estuda - Migração 014: Explicações das questões
--
-- Observação: a migração 013 já existe (Desempenho/Raio-X), por isso esta
-- migração entra como 014 sem editar nenhuma migração anterior.
--
-- Regras:
--   * Explicação geral (texto puro, até 3000 caracteres) + explicações
--     opcionais por alternativa, com status 'rascunho' ou 'revisada'.
--   * Aluno só recebe explicação revisada e somente quando o gabarito daquele
--     modo já foi liberado (inclusive respeitando o modo "só no final" dos
--     Simulados de estudo e o sigilo antes da resposta na Desforra).
--   * Plano: com a chave "liberar_explicacoes_todos" ligada (padrão em testes),
--     todos os planos recebem explicações em todos os modos. Desligada, somente
--     Recruta no simulado diário e Soldado/Comando (dentro da validade) em
--     todos os modos.
--   * Nenhuma leitura direta das tabelas de explicação pelo cliente.
-- ============================================================================
begin;

-- ----------------------------------------------------------------------------
-- 1. Tabelas
-- ----------------------------------------------------------------------------

create table if not exists public.configuracoes (
  chave         text primary key check (char_length(btrim(chave)) > 0),
  valor         text not null,
  atualizado_em timestamptz not null default now()
);

insert into public.configuracoes (chave, valor)
values ('liberar_explicacoes_todos', 'true')
on conflict (chave) do nothing;

create table if not exists public.questao_explicacoes (
  questao_id     uuid primary key references public.questoes (id) on delete cascade,
  explicacao     text not null default '' check (char_length(explicacao) <= 3000),
  status         text not null default 'rascunho' check (status in ('rascunho', 'revisada')),
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  revisado_em    timestamptz,
  constraint questao_explicacoes_revisada_ck
    check (status <> 'revisada' or char_length(btrim(explicacao)) > 0)
);

create table if not exists public.questao_explicacoes_alternativas (
  questao_id uuid not null references public.questao_explicacoes (questao_id) on delete cascade,
  letra      text not null check (letra ~ '^[A-Z]$'),
  explicacao text not null check (char_length(btrim(explicacao)) > 0 and char_length(explicacao) <= 3000),
  primary key (questao_id, letra),
  foreign key (questao_id, letra) references public.alternativas (questao_id, letra) on delete cascade
);

-- ----------------------------------------------------------------------------
-- 2. RLS + privilégios (cliente não lê nada diretamente)
-- ----------------------------------------------------------------------------

alter table public.configuracoes                   enable row level security;
alter table public.questao_explicacoes             enable row level security;
alter table public.questao_explicacoes_alternativas enable row level security;

revoke all on table
  public.configuracoes, public.questao_explicacoes, public.questao_explicacoes_alternativas
from public, anon, authenticated;

grant select, insert, update, delete on table
  public.configuracoes, public.questao_explicacoes, public.questao_explicacoes_alternativas
to service_role;

-- ----------------------------------------------------------------------------
-- 3. Funções internas: plano e leitura controlada da explicação
-- ----------------------------------------------------------------------------

create or replace function public.explicacao_liberada(p_uid uuid, p_modo text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_codigo text;
begin
  if p_uid is null then
    return false;
  end if;

  if exists (
    select 1 from public.configuracoes c
     where c.chave = 'liberar_explicacoes_todos'
       and lower(btrim(c.valor)) = 'true'
  ) then
    return true;
  end if;

  select pl.codigo into v_codigo
    from public.planos pl
   where pl.id = public.plano_efetivo_id(p_uid);

  if v_codigo in ('soldado', 'comando') then
    return true;
  end if;

  return v_codigo = 'recruta' and p_modo = 'simulado_diario';
end;
$$;

create or replace function public.explicacao_questao(p_questao_id uuid, p_modo text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when not public.explicacao_liberada(auth.uid(), p_modo) then null
    else (
      select jsonb_build_object(
        'texto', qe.explicacao,
        'alternativas', coalesce((
          select jsonb_object_agg(qea.letra, qea.explicacao)
            from public.questao_explicacoes_alternativas qea
           where qea.questao_id = qe.questao_id
        ), '{}'::jsonb)
      )
      from public.questao_explicacoes qe
      where qe.questao_id = p_questao_id
        and qe.status = 'revisada'
    )
  end;
$$;

-- ----------------------------------------------------------------------------
-- 4. RPCs administrativas
-- ----------------------------------------------------------------------------

create or replace function public.admin_obter_config_explicacoes()
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_valor text;
begin
  perform public.exigir_admin();
  select c.valor into v_valor
    from public.configuracoes c
   where c.chave = 'liberar_explicacoes_todos';
  return coalesce(lower(btrim(v_valor)) = 'true', true);
end;
$$;

create or replace function public.admin_definir_liberar_explicacoes(p_liberar boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.exigir_admin();
  if p_liberar is null then
    raise exception 'Informe se as explicações serão liberadas.' using errcode = '22023';
  end if;
  insert into public.configuracoes (chave, valor, atualizado_em)
  values ('liberar_explicacoes_todos', case when p_liberar then 'true' else 'false' end, now())
  on conflict (chave) do update
    set valor = excluded.valor,
        atualizado_em = now();
  return p_liberar;
end;
$$;

create or replace function public.admin_salvar_explicacao(
  p_questao_id uuid,
  p_explicacao text,
  p_status text,
  p_alternativas jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_texto   text := btrim(coalesce(p_explicacao, ''));
  v_status  text := lower(btrim(coalesce(p_status, '')));
  v_alts    jsonb := coalesce(p_alternativas, '{}'::jsonb);
  v_alt     record;
  v_valor   text;
  v_qtd     integer := 0;
begin
  perform public.exigir_admin();

  if not exists (select 1 from public.questoes q where q.id = p_questao_id) then
    raise exception 'Questão não encontrada.' using errcode = 'P0002';
  end if;

  if v_status not in ('rascunho', 'revisada') then
    raise exception 'Status de explicação inválido (use rascunho ou revisada).' using errcode = '22023';
  end if;

  if char_length(v_texto) > 3000 then
    raise exception 'A explicação deve ter no máximo 3000 caracteres.' using errcode = '22023';
  end if;

  if jsonb_typeof(v_alts) <> 'object' then
    raise exception 'As explicações por alternativa devem ser um objeto JSON.' using errcode = '22023';
  end if;

  for v_alt in select key, value from jsonb_each_text(v_alts) loop
    if v_alt.key !~ '^[A-Z]$' then
      raise exception 'Letra de alternativa inválida: %.', v_alt.key using errcode = '22023';
    end if;
    v_valor := btrim(coalesce(v_alt.value, ''));
    if char_length(v_valor) > 3000 then
      raise exception 'A explicação da alternativa % deve ter no máximo 3000 caracteres.', v_alt.key using errcode = '22023';
    end if;
    if v_valor <> '' then
      if not exists (
        select 1 from public.alternativas a
         where a.questao_id = p_questao_id and a.letra = v_alt.key
      ) then
        raise exception 'A alternativa % não existe nesta questão.', v_alt.key using errcode = '22023';
      end if;
      v_qtd := v_qtd + 1;
    end if;
  end loop;

  if v_status = 'revisada' and v_texto = '' then
    raise exception 'Escreva a explicação geral antes de marcar como revisada.' using errcode = '22023';
  end if;

  if v_texto = '' and v_qtd = 0 then
    raise exception 'Escreva a explicação da questão ou de ao menos uma alternativa.' using errcode = '22023';
  end if;

  insert into public.questao_explicacoes
    (questao_id, explicacao, status, revisado_em, atualizado_em)
  values
    (p_questao_id, v_texto, v_status,
     case when v_status = 'revisada' then now() else null end,
     now())
  on conflict (questao_id) do update
    set explicacao = excluded.explicacao,
        status = excluded.status,
        revisado_em = excluded.revisado_em,
        atualizado_em = now();

  delete from public.questao_explicacoes_alternativas qea
   where qea.questao_id = p_questao_id;

  for v_alt in
    select key, value from jsonb_each_text(v_alts)
     where btrim(coalesce(value, '')) <> ''
  loop
    insert into public.questao_explicacoes_alternativas (questao_id, letra, explicacao)
    values (p_questao_id, v_alt.key, btrim(v_alt.value));
  end loop;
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
                 from public.alternativas a where a.questao_id = q.id), '[]'::jsonb),
             'explicacao', coalesce(qe.explicacao, ''),
             'explicacao_status', coalesce(qe.status, 'sem_explicacao'),
             'explicacao_alternativas', coalesce((
               select jsonb_object_agg(qea.letra, qea.explicacao)
                 from public.questao_explicacoes_alternativas qea
                where qea.questao_id = q.id
             ), '{}'::jsonb),
             'explicacao_atualizada_em', qe.atualizado_em
           ) order by q.ano, q.numero, q.id)
      from public.questoes q
      join public.materias m on m.id = q.materia_id
      left join public.questao_explicacoes qe on qe.questao_id = q.id
     where p_status is null or q.status = p_status
  ), '[]'::jsonb);
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. RPCs do aluno redefinidas para incluir a explicação somente após liberação
-- ----------------------------------------------------------------------------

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
        left join public.ultimas_tentativas_usuario(v_uid) u on u.questao_id = q.id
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
          'gabarito', case when sq.resposta is not null then q.correta end,
          'explicacao', case when sq.resposta is not null
            then public.explicacao_questao(q.id, 'simulado_diario') else null end
        ) order by sq.ordem)
        from public.simulado_questoes sq
        join public.questoes q on q.id = sq.questao_id
        join public.materias m on m.id = q.materia_id
       where sq.simulado_id = v_simulado.id), '[]'::jsonb)
  ) into v_res;

  return v_res;
end;
$$;

create or replace function public.responder_questao(
  p_simulado_questao_id uuid,
  p_resposta text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_sq       public.simulado_questoes;
  v_sim      public.simulados;
  v_q        public.questoes;
  v_resposta text := upper(btrim(coalesce(p_resposta, '')));
  v_acertou  boolean;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select * into v_sq
    from public.simulado_questoes sq
   where sq.id = p_simulado_questao_id
   for update;

  if not found then
    raise exception 'Questão do simulado não encontrada.' using errcode = 'P0002';
  end if;

  select * into v_sim
    from public.simulados s
   where s.id = v_sq.simulado_id
   for share;

  if not found or v_sim.user_id <> v_uid then
    raise exception 'Questão do simulado não encontrada.' using errcode = 'P0002';
  end if;

  if v_sim.status <> 'em_andamento' then
    raise exception 'Este simulado já foi finalizado.' using errcode = 'P0001';
  end if;

  if v_sq.resposta is not null then
    raise exception 'Esta questão já foi respondida.' using errcode = 'P0001';
  end if;

  if not exists (
    select 1 from public.alternativas a
     where a.questao_id = v_sq.questao_id and a.letra = v_resposta
  ) then
    raise exception 'Alternativa inválida.' using errcode = '22023';
  end if;

  select * into v_q from public.questoes q where q.id = v_sq.questao_id;
  if not found or v_q.correta is null then
    raise exception 'Questão sem gabarito disponível.' using errcode = 'P0001';
  end if;

  v_acertou := (v_resposta = v_q.correta);

  update public.simulado_questoes
     set resposta = v_resposta,
         correta = v_acertou,
         respondida_em = now()
   where id = v_sq.id;

  if not v_acertou then
    perform public.adicionar_erro_caderno(v_uid, v_sq.questao_id);
  end if;

  if v_sim.dia = public.dia_atual() then
    perform public.verificar_meta(v_uid, v_sim.dia);
  end if;

  return jsonb_build_object(
    'questao', v_sq.id,
    'resposta', v_resposta,
    'correta', v_acertou,
    'gabarito', v_q.correta,
    'explicacao', public.explicacao_questao(v_q.id, 'simulado_diario')
  );
end;
$$;

create or replace function public.resultado_simulado(p_simulado_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_res jsonb;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select jsonb_build_object(
    'simulado', jsonb_build_object(
      'id', s.id,
      'dia', s.dia,
      'status', s.status,
      'total', s.total,
      'iniciado_em', s.iniciado_em,
      'finalizado_em', s.finalizado_em
    ),
    'pontuacao', case when pt.id is null then null else jsonb_build_object(
      'pontos', pt.pontos,
      'acertos', pt.acertos,
      'total', pt.total,
      'criado_em', pt.criado_em
    ) end,
    'por_materia', coalesce((
      select jsonb_agg(jsonb_build_object(
          'materia', y.materia,
          'total', y.total,
          'acertos', y.acertos,
          'percentual', y.percentual
        ) order by y.ordem)
        from (
          select m.ordem,
                 m.nome as materia,
                 count(*)::integer as total,
                 (count(*) filter (where sq.correta))::integer as acertos,
                 round(100.0 * count(*) filter (where sq.correta) / count(*))::integer as percentual
            from public.simulado_questoes sq
            join public.questoes q on q.id = sq.questao_id
            join public.materias m on m.id = q.materia_id
           where sq.simulado_id = s.id
             and sq.resposta is not null
           group by m.id, m.nome, m.ordem
        ) y
    ), '[]'::jsonb),
    'questoes', coalesce((
      select jsonb_agg(jsonb_build_object(
          'ordem', sq.ordem,
          'materia', m.nome,
          'assunto', q.assunto,
          'banca', q.banca,
          'ano', q.ano,
          'is_teste', q.is_teste,
          'gabarito_tipo', q.gabarito_tipo,
          'resposta', sq.resposta,
          'gabarito', case when sq.resposta is not null then q.correta end,
          'correta', sq.correta,
          'explicacao', case when sq.resposta is not null
            then public.explicacao_questao(q.id, 'simulado_diario') else null end
        ) order by sq.ordem)
        from public.simulado_questoes sq
        join public.questoes q on q.id = sq.questao_id
        join public.materias m on m.id = q.materia_id
       where sq.simulado_id = s.id
    ), '[]'::jsonb)
  )
  into v_res
  from public.simulados s
  left join public.pontuacoes pt on pt.simulado_id = s.id
  where s.id = p_simulado_id
    and s.user_id = v_uid;

  if v_res is null then
    raise exception 'Simulado não encontrado.' using errcode = 'P0002';
  end if;

  return v_res;
end;
$$;

create or replace function public.iniciar_sprint()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid         uuid := auth.uid();
  v_concurso_id uuid;
  v_dia         date := public.dia_atual();
  v_sprint      public.sprints;
  v_materia     uuid;
  v_qtd         integer;
  v_res         jsonb;
  c_total       constant smallint := 5;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select p.concurso_id into v_concurso_id
    from public.profiles p where p.id = v_uid;

  if not found then
    raise exception 'Perfil não encontrado.' using errcode = 'P0002';
  end if;

  perform public.garantir_meta_do_dia(v_uid, v_dia);

  select * into v_sprint
    from public.sprints s
   where s.user_id = v_uid and s.dia = v_dia;

  if not found then
    v_materia := public.escolher_materia_fraca(v_uid, v_concurso_id, v_dia);
    begin
      insert into public.sprints (user_id, concurso_id, dia, modo, materia_id, total)
      values (
        v_uid,
        v_concurso_id,
        v_dia,
        case when v_materia is null then 'variado' else 'materia_fraca' end,
        v_materia,
        c_total
      )
      returning * into v_sprint;
    exception when unique_violation then
      select * into v_sprint
        from public.sprints s
       where s.user_id = v_uid and s.dia = v_dia;
    end;
  end if;

  if not exists (select 1 from public.sprint_questoes sq where sq.sprint_id = v_sprint.id) then
    if v_sprint.modo = 'materia_fraca' then
      insert into public.sprint_questoes (sprint_id, questao_id, ordem)
      select v_sprint.id, x.id, (row_number() over (order by x.r))::smallint
        from (
          select q.id, random() as r
            from public.questoes q
           where public.questao_elegivel(q.id, v_sprint.concurso_id)
             and q.materia_id = v_sprint.materia_id
             and not public.questao_respondida_no_dia(v_uid, q.id, v_sprint.dia)
             and not exists (
               select 1
                 from public.simulado_questoes sq
                 join public.simulados s on s.id = sq.simulado_id
                where s.user_id = v_uid and s.dia = v_sprint.dia and sq.questao_id = q.id
             )
           order by random()
           limit c_total
        ) x;
    else
      with disponiveis as (
        select q.id,
               q.materia_id,
               random() as r,
               row_number() over (
                 partition by q.materia_id
                 order by case when exists (
                   select 1
                     from public.simulado_questoes sq
                     join public.simulados s on s.id = sq.simulado_id
                    where s.user_id = v_uid and sq.questao_id = q.id and sq.resposta is not null
                   union all
                   select 1
                     from public.sprint_questoes sq
                     join public.sprints s on s.id = sq.sprint_id
                    where s.user_id = v_uid and sq.questao_id = q.id and sq.resposta is not null
                   union all
                   select 1
                     from public.caderno_tentativas ct
                    where ct.user_id = v_uid and ct.questao_id = q.id
                 ) then 1 else 0 end, random()
               ) as rn
          from public.questoes q
         where public.questao_elegivel(q.id, v_sprint.concurso_id)
           and not public.questao_respondida_no_dia(v_uid, q.id, v_sprint.dia)
           and not exists (
             select 1
               from public.simulado_questoes sq
               join public.simulados s on s.id = sq.simulado_id
              where s.user_id = v_uid and s.dia = v_sprint.dia and sq.questao_id = q.id
           )
      ),
      escolhidas as (
        select d.id, row_number() over (order by d.rn, d.r) as ordem
          from disponiveis d
         order by d.rn, d.r
         limit c_total
      )
      insert into public.sprint_questoes (sprint_id, questao_id, ordem)
      select v_sprint.id, e.id, e.ordem::smallint
        from escolhidas e;
    end if;

    select count(*) into v_qtd
      from public.sprint_questoes sq
     where sq.sprint_id = v_sprint.id;

    if v_qtd < c_total then
      raise exception 'Não há questões publicadas suficientes para montar o sprint (encontradas % de %).',
        v_qtd, c_total using errcode = 'P0001';
    end if;
  end if;

  select jsonb_build_object(
    'sprint', jsonb_build_object(
      'id', v_sprint.id,
      'dia', v_sprint.dia,
      'status', v_sprint.status,
      'modo', v_sprint.modo,
      'materia_id', v_sprint.materia_id,
      'materia', (select m.nome from public.materias m where m.id = v_sprint.materia_id),
      'total', v_sprint.total,
      'iniciado_em', v_sprint.iniciado_em,
      'finalizado_em', v_sprint.finalizado_em
    ),
    'questoes', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', sq.id,
          'ordem', sq.ordem,
          'questao_id', q.id,
          'materia', m.nome,
          'assunto', q.assunto,
          'banca', q.banca,
          'ano', q.ano,
          'numero', q.numero,
          'enunciado', q.enunciado,
          'texto_apoio', q.texto_apoio,
          'imagem_url', q.imagem_url,
          'is_teste', q.is_teste,
          'alternativas', coalesce((
            select jsonb_agg(jsonb_build_object('letra', a.letra, 'texto', a.texto) order by a.ordem)
              from public.alternativas a
             where a.questao_id = q.id
          ), '[]'::jsonb),
          'resposta', sq.resposta,
          'correta', sq.correta,
          'gabarito', case when sq.resposta is not null then q.correta end,
          'explicacao', case when sq.resposta is not null
            then public.explicacao_questao(q.id, 'sprint') else null end
        ) order by sq.ordem)
        from public.sprint_questoes sq
        join public.questoes q on q.id = sq.questao_id
        join public.materias m on m.id = q.materia_id
       where sq.sprint_id = v_sprint.id
    ), '[]'::jsonb)
  ) into v_res;

  return v_res;
end;
$$;

create or replace function public.responder_sprint(
  p_sprint_questao_id uuid,
  p_resposta text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_sq       public.sprint_questoes;
  v_sprint   public.sprints;
  v_q        public.questoes;
  v_resposta text := upper(btrim(coalesce(p_resposta, '')));
  v_acertou  boolean;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select * into v_sq
    from public.sprint_questoes sq
   where sq.id = p_sprint_questao_id
   for update;

  if not found then
    raise exception 'Questão do sprint não encontrada.' using errcode = 'P0002';
  end if;

  select * into v_sprint
    from public.sprints s
   where s.id = v_sq.sprint_id
   for share;

  if not found or v_sprint.user_id <> v_uid then
    raise exception 'Questão do sprint não encontrada.' using errcode = 'P0002';
  end if;

  if v_sprint.status <> 'em_andamento' then
    raise exception 'Este sprint já foi finalizado.' using errcode = 'P0001';
  end if;

  if v_sprint.dia <> public.dia_atual() then
    raise exception 'Este sprint não está mais disponível.' using errcode = 'P0001';
  end if;

  if v_sq.resposta is not null then
    raise exception 'Esta questão já foi respondida.' using errcode = 'P0001';
  end if;

  if not exists (
    select 1 from public.alternativas a
     where a.questao_id = v_sq.questao_id and a.letra = v_resposta
  ) then
    raise exception 'Alternativa inválida.' using errcode = '22023';
  end if;

  select * into v_q from public.questoes q where q.id = v_sq.questao_id;
  if not found or v_q.correta is null or not public.questao_elegivel(v_q.id, v_sprint.concurso_id) then
    raise exception 'Questão não está mais disponível.' using errcode = 'P0001';
  end if;

  v_acertou := (v_resposta = v_q.correta);

  update public.sprint_questoes
     set resposta = v_resposta,
         correta = v_acertou,
         respondida_em = now()
   where id = v_sq.id;

  if not v_acertou then
    perform public.adicionar_erro_caderno(v_uid, v_sq.questao_id);
  end if;

  perform public.verificar_meta(v_uid, v_sprint.dia);

  return jsonb_build_object(
    'questao', v_sq.id,
    'resposta', v_resposta,
    'correta', v_acertou,
    'gabarito', v_q.correta,
    'explicacao', public.explicacao_questao(v_q.id, 'sprint')
  );
end;
$$;

create or replace function public.finalizar_sprint(p_sprint_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid         uuid := auth.uid();
  v_sprint      public.sprints;
  v_total       integer;
  v_respondidas integer;
  v_acertos     integer;
  v_pontos      integer;
  v_criado      timestamptz;
  v_res         jsonb;
  c_pontos_por_acerto constant integer := 10;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select * into v_sprint
    from public.sprints s
   where s.id = p_sprint_id
   for update;

  if not found or v_sprint.user_id <> v_uid then
    raise exception 'Sprint não encontrado.' using errcode = 'P0002';
  end if;

  if v_sprint.status = 'em_andamento' then
    select count(*),
           count(*) filter (where sq.resposta is not null),
           count(*) filter (where sq.correta)
      into v_total, v_respondidas, v_acertos
      from public.sprint_questoes sq
     where sq.sprint_id = v_sprint.id;

    if v_total = 0 or v_respondidas < v_total then
      raise exception 'Ainda há questões sem resposta.' using errcode = 'P0001';
    end if;

    v_pontos := v_acertos * c_pontos_por_acerto;

    insert into public.pontos_eventos (user_id, dia, tipo, pontos, referencia)
    values (v_uid, v_sprint.dia, 'sprint', v_pontos, v_sprint.id::text)
    on conflict (user_id, tipo, referencia) do nothing;

    update public.sprints
       set status = 'finalizado',
           finalizado_em = now()
     where id = v_sprint.id
     returning * into v_sprint;
  end if;

  select coalesce((
           select pe.pontos from public.pontos_eventos pe
            where pe.user_id = v_uid and pe.tipo = 'sprint' and pe.referencia = v_sprint.id::text
         ), 0),
         (select pe.criado_em from public.pontos_eventos pe
           where pe.user_id = v_uid and pe.tipo = 'sprint' and pe.referencia = v_sprint.id::text)
    into v_pontos, v_criado;

  select (count(*) filter (where sq.correta))::integer
    into v_acertos
    from public.sprint_questoes sq
   where sq.sprint_id = v_sprint.id;

  select jsonb_build_object(
    'sprint', jsonb_build_object(
      'id', v_sprint.id,
      'dia', v_sprint.dia,
      'status', v_sprint.status,
      'modo', v_sprint.modo,
      'materia_id', v_sprint.materia_id,
      'materia', (select m.nome from public.materias m where m.id = v_sprint.materia_id),
      'total', v_sprint.total,
      'iniciado_em', v_sprint.iniciado_em,
      'finalizado_em', v_sprint.finalizado_em
    ),
    'pontuacao', jsonb_build_object(
      'pontos', v_pontos,
      'acertos', v_acertos,
      'total', v_sprint.total,
      'criado_em', v_criado
    ),
    'questoes', coalesce((
      select jsonb_agg(jsonb_build_object(
          'ordem', sq.ordem,
          'materia', m.nome,
          'assunto', q.assunto,
          'banca', q.banca,
          'ano', q.ano,
          'is_teste', q.is_teste,
          'gabarito_tipo', q.gabarito_tipo,
          'resposta', sq.resposta,
          'gabarito', case when sq.resposta is not null then q.correta end,
          'correta', sq.correta,
          'explicacao', case when sq.resposta is not null
            then public.explicacao_questao(q.id, 'sprint') else null end
        ) order by sq.ordem)
        from public.sprint_questoes sq
        join public.questoes q on q.id = sq.questao_id
        join public.materias m on m.id = q.materia_id
       where sq.sprint_id = v_sprint.id
    ), '[]'::jsonb)
  ) into v_res;

  return v_res;
end;
$$;

create or replace function public.caderno_listar()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid         uuid := auth.uid();
  v_concurso_id uuid;
  v_dia         date := public.dia_atual();
  v_res         jsonb;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select p.concurso_id into v_concurso_id
    from public.profiles p where p.id = v_uid;

  if not found then
    raise exception 'Perfil não encontrado.' using errcode = 'P0002';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
      'questao_id', q.id,
      'materia_id', m.id,
      'materia', m.nome,
      'assunto', q.assunto,
      'banca', q.banca,
      'ano', q.ano,
      'numero', q.numero,
      'enunciado', q.enunciado,
      'texto_apoio', q.texto_apoio,
      'imagem_url', q.imagem_url,
      'is_teste', q.is_teste,
      'alternativas', coalesce((
        select jsonb_agg(jsonb_build_object('letra', a.letra, 'texto', a.texto) order by a.ordem)
          from public.alternativas a where a.questao_id = q.id
      ), '[]'::jsonb),
      'total_erros', ce.total_erros,
      'adicionada_em', ce.adicionada_em,
      'ultimo_erro_em', ce.ultimo_erro_em,
      'refeita_hoje', (ct.id is not null),
      'bloqueada_desforra', public.questao_em_desforra_andamento(v_uid, q.id, v_dia),
      'tentativa_hoje', case when ct.id is null then null else jsonb_build_object(
        'resposta', ct.resposta,
        'correta', ct.correta,
        'gabarito', q.correta,
        'explicacao', public.explicacao_questao(q.id, 'caderno')
      ) end
    ) order by ce.ultimo_erro_em desc, m.ordem, q.id), '[]'::jsonb)
    into v_res
    from public.caderno_erros ce
    join public.questoes q on q.id = ce.questao_id
    join public.materias m on m.id = q.materia_id
    left join public.caderno_tentativas ct
      on ct.user_id = ce.user_id and ct.questao_id = ce.questao_id and ct.dia = v_dia
   where ce.user_id = v_uid
     and public.questao_elegivel(q.id, v_concurso_id);

  return v_res;
end;
$$;

create or replace function public.caderno_responder(
  p_questao_id uuid,
  p_resposta text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid         uuid := auth.uid();
  v_concurso_id uuid;
  v_dia         date := public.dia_atual();
  v_gabarito    text;
  v_resposta    text := upper(btrim(coalesce(p_resposta, '')));
  v_acertou     boolean;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select p.concurso_id into v_concurso_id
    from public.profiles p where p.id = v_uid;

  if not found then
    raise exception 'Perfil não encontrado.' using errcode = 'P0002';
  end if;

  select q.correta into v_gabarito
    from public.caderno_erros ce
    join public.questoes q on q.id = ce.questao_id
   where ce.user_id = v_uid
     and ce.questao_id = p_questao_id
     and public.questao_elegivel(q.id, v_concurso_id);

  if not found then
    raise exception 'Questão não encontrada no seu caderno.' using errcode = 'P0002';
  end if;

  if public.questao_em_desforra_andamento(v_uid, p_questao_id, v_dia) then
    raise exception 'Esta questão está em uma Desforra em andamento e não pode ser aberta no Caderno agora.'
      using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.caderno_tentativas ct
     where ct.user_id = v_uid and ct.questao_id = p_questao_id and ct.dia = v_dia
  ) then
    raise exception 'Esta questão do caderno já foi refeita hoje. Volte amanhã.' using errcode = 'P0001';
  end if;

  if not exists (
    select 1 from public.alternativas a
     where a.questao_id = p_questao_id and a.letra = v_resposta
  ) then
    raise exception 'Alternativa inválida.' using errcode = '22023';
  end if;

  v_acertou := (v_resposta = v_gabarito);

  begin
    insert into public.caderno_tentativas (user_id, questao_id, dia, resposta, correta)
    values (v_uid, p_questao_id, v_dia, v_resposta, v_acertou);
  exception when unique_violation then
    raise exception 'Esta questão do caderno já foi refeita hoje. Volte amanhã.' using errcode = 'P0001';
  end;

  if not v_acertou then
    perform public.adicionar_erro_caderno(v_uid, p_questao_id);
  end if;

  perform public.verificar_meta(v_uid, v_dia);

  return jsonb_build_object(
    'questao', p_questao_id,
    'resposta', v_resposta,
    'correta', v_acertou,
    'gabarito', v_gabarito,
    'pontos', 0,
    'explicacao', public.explicacao_questao(p_questao_id, 'caderno')
  );
end;
$$;

create or replace function public.iniciar_desforra()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid           uuid := auth.uid();
  v_concurso_id   uuid;
  v_dia           date := public.dia_atual();
  v_simulado_id   uuid;
  v_sim_dia       date;
  v_sim_status    text;
  v_cfg           public.concurso_tempos_prova;
  v_desforra      public.desforras;
  v_nova          boolean := false;
  v_total         integer;
  v_segundos      integer;
  v_res           jsonb;
  c_max           constant integer := 5;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select p.concurso_id into v_concurso_id
    from public.profiles p
   where p.id = v_uid;
  if not found then
    raise exception 'Perfil não encontrado.' using errcode = 'P0002';
  end if;

  perform public.fechar_desforras_expiradas(v_uid);

  select * into v_desforra
    from public.desforras d
   where d.user_id = v_uid and d.dia = v_dia;

  if not found then
    select s.id, s.dia, s.status
      into v_simulado_id, v_sim_dia, v_sim_status
      from public.simulados s
     where s.user_id = v_uid and s.dia = v_dia;

    if not found or v_sim_status <> 'finalizado' then
      raise exception 'Finalize o simulado de hoje antes de iniciar a Desforra.' using errcode = 'P0001';
    end if;

    select * into v_cfg
      from public.concurso_tempos_prova t
     where t.concurso_id = v_concurso_id;
    if not found then
      raise exception 'Tempo da prova não configurado para este concurso.' using errcode = 'P0001';
    end if;

    select count(*)::integer into v_total
      from (
        select sq.questao_id
          from public.simulado_questoes sq
          join public.questoes q on q.id = sq.questao_id
         where sq.simulado_id = v_simulado_id
           and sq.correta = false
           and public.questao_elegivel(q.id, v_concurso_id)
           and not exists (
             select 1 from public.caderno_tentativas ct
              where ct.user_id = v_uid
                and ct.questao_id = sq.questao_id
                and ct.dia = v_dia
           )
         order by sq.ordem
         limit c_max
      ) x;

    if v_total < 1 then
      raise exception 'Não há questões erradas do simulado de hoje disponíveis para a Desforra (as já refeitas hoje no Caderno não entram).'
        using errcode = 'P0001';
    end if;

    v_segundos := v_total * v_cfg.tempo_por_questao_seg;

    begin
      insert into public.desforras
        (user_id, concurso_id, simulado_id, dia, total, tempo_por_questao_seg,
         segundos_totais, iniciado_em, expira_em)
      values
        (v_uid, v_concurso_id, v_simulado_id, v_dia, v_total,
         v_cfg.tempo_por_questao_seg, v_segundos, now(),
         now() + (v_segundos::text || ' seconds')::interval)
      returning * into v_desforra;
      v_nova := true;
    exception when unique_violation then
      select * into v_desforra
        from public.desforras d
       where d.user_id = v_uid and d.dia = v_dia
       for update;
      v_nova := false;
    end;

    if v_nova then
      insert into public.desforra_questoes (desforra_id, questao_id, ordem)
      select v_desforra.id, x.questao_id, (row_number() over (order by x.ordem))::smallint
        from (
          select sq.questao_id, sq.ordem
            from public.simulado_questoes sq
            join public.questoes q on q.id = sq.questao_id
           where sq.simulado_id = v_desforra.simulado_id
             and sq.correta = false
             and public.questao_elegivel(q.id, v_desforra.concurso_id)
             and not exists (
               select 1 from public.caderno_tentativas ct
                where ct.user_id = v_uid
                  and ct.questao_id = sq.questao_id
                  and ct.dia = v_desforra.dia
             )
           order by sq.ordem
           limit c_max
        ) x;
    end if;
  end if;

  select jsonb_build_object(
    'desforra', jsonb_build_object(
      'id', v_desforra.id,
      'dia', v_desforra.dia,
      'status', v_desforra.status,
      'total', v_desforra.total,
      'tempo_por_questao_seg', v_desforra.tempo_por_questao_seg,
      'segundos_totais', v_desforra.segundos_totais,
      'iniciado_em', v_desforra.iniciado_em,
      'expira_em', v_desforra.expira_em,
      'finalizado_em', v_desforra.finalizado_em,
      'encerrada_por_tempo', v_desforra.encerrada_por_tempo,
      'respondidas', (
        select count(*)::integer from public.desforra_questoes dq
         where dq.desforra_id = v_desforra.id and dq.resposta is not null
      )
    ),
    'agora', now(),
    'questoes', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', dq.id,
          'ordem', dq.ordem,
          'questao_id', q.id,
          'materia', m.nome,
          'assunto', q.assunto,
          'banca', q.banca,
          'ano', q.ano,
          'numero', q.numero,
          'enunciado', q.enunciado,
          'texto_apoio', q.texto_apoio,
          'imagem_url', q.imagem_url,
          'is_teste', q.is_teste,
          'alternativas', coalesce((
            select jsonb_agg(jsonb_build_object('letra', a.letra, 'texto', a.texto) order by a.ordem)
              from public.alternativas a
             where a.questao_id = q.id
          ), '[]'::jsonb),
          'resposta', dq.resposta,
          'correta', dq.correta,
          'gabarito', case when dq.resposta is not null then q.correta end,
          'explicacao', case when dq.resposta is not null
            then public.explicacao_questao(q.id, 'desforra') else null end
        ) order by dq.ordem)
        from public.desforra_questoes dq
        join public.questoes q on q.id = dq.questao_id
        join public.materias m on m.id = q.materia_id
       where dq.desforra_id = v_desforra.id
    ), '[]'::jsonb)
  ) into v_res;

  return v_res;
end;
$$;

create or replace function public.responder_desforra(
  p_desforra_questao_id uuid,
  p_resposta text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_dq       public.desforra_questoes;
  v_desforra public.desforras;
  v_q        public.questoes;
  v_resposta text := upper(btrim(coalesce(p_resposta, '')));
  v_acertou  boolean;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select * into v_dq
    from public.desforra_questoes dq
   where dq.id = p_desforra_questao_id
   for update;

  if not found then
    raise exception 'Questão da Desforra não encontrada.' using errcode = 'P0002';
  end if;

  select * into v_desforra
    from public.desforras d
   where d.id = v_dq.desforra_id
   for share;

  if not found or v_desforra.user_id <> v_uid then
    raise exception 'Questão da Desforra não encontrada.' using errcode = 'P0002';
  end if;

  if v_desforra.status <> 'em_andamento' then
    raise exception 'Esta Desforra já foi finalizada.' using errcode = 'P0001';
  end if;

  if now() >= v_desforra.expira_em then
    raise exception 'O tempo da Desforra esgotou.' using errcode = 'P0001';
  end if;

  if v_dq.resposta is not null then
    raise exception 'Esta questão já foi respondida.' using errcode = 'P0001';
  end if;

  if not exists (
    select 1 from public.alternativas a
     where a.questao_id = v_dq.questao_id and a.letra = v_resposta
  ) then
    raise exception 'Alternativa inválida.' using errcode = '22023';
  end if;

  select * into v_q from public.questoes q where q.id = v_dq.questao_id;
  if not found or v_q.correta is null
     or not public.questao_elegivel(v_q.id, v_desforra.concurso_id) then
    raise exception 'Questão não está mais disponível.' using errcode = 'P0001';
  end if;

  v_acertou := (v_resposta = v_q.correta);

  update public.desforra_questoes dq
     set resposta = v_resposta,
         correta = v_acertou,
         respondida_em = now()
   where dq.id = v_dq.id;

  -- Acerto na Desforra conta como recuperação no Caderno de hoje.
  if v_acertou then
    insert into public.caderno_tentativas (user_id, questao_id, dia, resposta, correta)
    values (v_uid, v_dq.questao_id, v_desforra.dia, v_resposta, true)
    on conflict (user_id, questao_id, dia) do nothing;
  end if;

  -- Não chama verificar_meta nem altera ofensiva: a questão já contou na meta
  -- de hoje pelo simulado e errar/estourar tempo não tira pontos nem ofensiva.
  return jsonb_build_object(
    'questao', v_dq.id,
    'resposta', v_resposta,
    'correta', v_acertou,
    'gabarito', v_q.correta,
    'explicacao', public.explicacao_questao(v_q.id, 'desforra')
  );
end;
$$;

create or replace function public.resultado_desforra(p_desforra_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_desforra public.desforras;
  v_acertos  integer;
  v_pontos   integer;
  v_criado   timestamptz;
  v_res      jsonb;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  perform public.fechar_desforras_expiradas(v_uid);

  select * into v_desforra
    from public.desforras d
   where d.id = p_desforra_id and d.user_id = v_uid;
  if not found then
    raise exception 'Desforra não encontrada.' using errcode = 'P0002';
  end if;

  if v_desforra.status <> 'finalizado' then
    raise exception 'Desforra ainda está em andamento.' using errcode = 'P0001';
  end if;

  select (count(*) filter (where dq.correta))::integer
    into v_acertos
    from public.desforra_questoes dq
   where dq.desforra_id = v_desforra.id;

  select coalesce((
           select pe.pontos from public.pontos_eventos pe
            where pe.user_id = v_uid and pe.tipo = 'desforra'
              and pe.referencia = v_desforra.id::text
         ), 0),
         (select pe.criado_em from public.pontos_eventos pe
           where pe.user_id = v_uid and pe.tipo = 'desforra'
             and pe.referencia = v_desforra.id::text)
    into v_pontos, v_criado;

  select jsonb_build_object(
    'desforra', jsonb_build_object(
      'id', v_desforra.id,
      'dia', v_desforra.dia,
      'status', v_desforra.status,
      'total', v_desforra.total,
      'tempo_por_questao_seg', v_desforra.tempo_por_questao_seg,
      'segundos_totais', v_desforra.segundos_totais,
      'iniciado_em', v_desforra.iniciado_em,
      'expira_em', v_desforra.expira_em,
      'finalizado_em', v_desforra.finalizado_em,
      'encerrada_por_tempo', v_desforra.encerrada_por_tempo
    ),
    'pontuacao', jsonb_build_object(
      'pontos', v_pontos,
      'acertos', v_acertos,
      'total', v_desforra.total,
      'criado_em', v_criado
    ),
    'questoes', coalesce((
      select jsonb_agg(jsonb_build_object(
          'ordem', dq.ordem,
          'materia', m.nome,
          'assunto', q.assunto,
          'banca', q.banca,
          'ano', q.ano,
          'is_teste', q.is_teste,
          'gabarito_tipo', q.gabarito_tipo,
          'resposta', dq.resposta,
          'gabarito', case when dq.resposta is not null then q.correta end,
          'correta', dq.correta,
          'explicacao', case when dq.resposta is not null
            then public.explicacao_questao(q.id, 'desforra') else null end
        ) order by dq.ordem)
        from public.desforra_questoes dq
        join public.questoes q on q.id = dq.questao_id
        join public.materias m on m.id = q.materia_id
       where dq.desforra_id = v_desforra.id
    ), '[]'::jsonb)
  ) into v_res;

  return v_res;
end;
$$;

create or replace function public.treino_livre_payload(p_rodada_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'rodada', jsonb_build_object(
      'id', r.id,
      'dia', (r.iniciado_em at time zone 'America/Bahia')::date,
      'materia_id', r.materia_id,
      'materia', (select ma.nome from public.materias ma where ma.id = r.materia_id),
      'tamanho_solicitado', r.tamanho_solicitado,
      'total', r.total,
      'status', r.status,
      'iniciado_em', r.iniciado_em,
      'terminada_em', r.terminada_em,
      'respondidas', (
        select count(*)::integer from public.treino_livre_questoes tq
         where tq.rodada_id = r.id and tq.resposta is not null
      )
    ),
    'questoes', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', tq.id,
          'ordem', tq.ordem,
          'questao_id', q.id,
          'materia', m.nome,
          'assunto', q.assunto,
          'banca', q.banca,
          'ano', q.ano,
          'numero', q.numero,
          'enunciado', q.enunciado,
          'texto_apoio', q.texto_apoio,
          'imagem_url', q.imagem_url,
          'is_teste', q.is_teste,
          'alternativas', coalesce((
            select jsonb_agg(jsonb_build_object('letra', a.letra, 'texto', a.texto) order by a.ordem)
              from public.alternativas a where a.questao_id = q.id
          ), '[]'::jsonb),
          'resposta', tq.resposta,
          'correta', tq.correta,
          'gabarito', case when tq.resposta is not null then q.correta end,
          'explicacao', case when tq.resposta is not null
            then public.explicacao_questao(q.id, 'treino_livre') else null end
        ) order by tq.ordem)
        from public.treino_livre_questoes tq
        join public.questoes q on q.id = tq.questao_id
        join public.materias m on m.id = q.materia_id
       where tq.rodada_id = r.id
    ), '[]'::jsonb)
  )
  from public.treino_livre_rodadas r
  where r.id = p_rodada_id;
$$;

create or replace function public.responder_treino_livre(
  p_treino_questao_id uuid,
  p_resposta text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_tq       public.treino_livre_questoes;
  v_rodada   public.treino_livre_rodadas;
  v_q        public.questoes;
  v_resposta text := upper(btrim(coalesce(p_resposta, '')));
  v_acertou  boolean;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select * into v_tq
    from public.treino_livre_questoes tq
   where tq.id = p_treino_questao_id
   for update;

  if not found then
    raise exception 'Questão do treino livre não encontrada.' using errcode = 'P0002';
  end if;

  select * into v_rodada
    from public.treino_livre_rodadas r
   where r.id = v_tq.rodada_id
   for share;

  if not found or v_rodada.user_id <> v_uid then
    raise exception 'Questão do treino livre não encontrada.' using errcode = 'P0002';
  end if;

  if v_rodada.status = 'encerrada' then
    raise exception 'Este treino livre foi encerrado.' using errcode = 'P0001';
  end if;
  if v_rodada.status <> 'em_andamento' then
    raise exception 'Este treino livre já foi finalizado.' using errcode = 'P0001';
  end if;

  if v_tq.resposta is not null then
    raise exception 'Esta questão já foi respondida.' using errcode = 'P0001';
  end if;

  if not exists (
    select 1 from public.alternativas a
     where a.questao_id = v_tq.questao_id and a.letra = v_resposta
  ) then
    raise exception 'Alternativa inválida.' using errcode = '22023';
  end if;

  select * into v_q from public.questoes q where q.id = v_tq.questao_id;
  if not found or v_q.correta is null or v_q.is_teste
     or not public.questao_elegivel(v_q.id, v_rodada.concurso_id) then
    raise exception 'Questão não está mais disponível.' using errcode = 'P0001';
  end if;

  v_acertou := (v_resposta = v_q.correta);

  update public.treino_livre_questoes tq
     set resposta = v_resposta,
         correta = v_acertou,
         respondida_em = now()
   where tq.id = v_tq.id;

  if not v_acertou then
    perform public.adicionar_erro_caderno(v_uid, v_tq.questao_id);
  end if;

  -- A resposta conta para a meta diária do dia em que foi enviada.
  -- A função verificar_meta também aplica o bônus da meta, se aplicável.
  perform public.verificar_meta(v_uid, public.dia_atual());

  return jsonb_build_object(
    'questao', v_tq.id,
    'resposta', v_resposta,
    'correta', v_acertou,
    'gabarito', v_q.correta,
    'explicacao', public.explicacao_questao(v_q.id, 'treino_livre')
  );
end;
$$;

create or replace function public.resultado_treino_livre(p_rodada_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid        uuid := auth.uid();
  v_rodada     public.treino_livre_rodadas;
  v_acertos    integer;
  v_percentual integer;
  v_res        jsonb;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select * into v_rodada
    from public.treino_livre_rodadas r
   where r.id = p_rodada_id and r.user_id = v_uid;

  if not found then
    raise exception 'Treino livre não encontrado.' using errcode = 'P0002';
  end if;

  if v_rodada.status = 'em_andamento' then
    raise exception 'Treino livre ainda está em andamento.' using errcode = 'P0001';
  end if;
  if v_rodada.status = 'encerrada' then
    raise exception 'Este treino livre foi encerrado sem conclusão.' using errcode = 'P0001';
  end if;

  select (count(*) filter (where tq.correta))::integer
    into v_acertos
    from public.treino_livre_questoes tq
   where tq.rodada_id = v_rodada.id;

  v_percentual := round(100.0 * v_acertos / greatest(v_rodada.total, 1))::integer;

  select jsonb_build_object(
    'rodada', jsonb_build_object(
      'id', v_rodada.id,
      'dia', (v_rodada.iniciado_em at time zone 'America/Bahia')::date,
      'materia_id', v_rodada.materia_id,
      'materia', (select ma.nome from public.materias ma where ma.id = v_rodada.materia_id),
      'tamanho_solicitado', v_rodada.tamanho_solicitado,
      'total', v_rodada.total,
      'status', v_rodada.status,
      'iniciado_em', v_rodada.iniciado_em,
      'terminada_em', v_rodada.terminada_em
    ),
    'resultado', jsonb_build_object(
      'acertos', v_acertos,
      'erros', (v_rodada.total - v_acertos),
      'total', v_rodada.total,
      'percentual', v_percentual
    ),
    'questoes', coalesce((
      select jsonb_agg(jsonb_build_object(
          'ordem', tq.ordem,
          'materia', m.nome,
          'assunto', q.assunto,
          'banca', q.banca,
          'ano', q.ano,
          'is_teste', q.is_teste,
          'gabarito_tipo', q.gabarito_tipo,
          'resposta', tq.resposta,
          'gabarito', case when tq.resposta is not null then q.correta end,
          'correta', tq.correta,
          'explicacao', case when tq.resposta is not null
            then public.explicacao_questao(q.id, 'treino_livre') else null end
        ) order by tq.ordem)
        from public.treino_livre_questoes tq
        join public.questoes q on q.id = tq.questao_id
        join public.materias m on m.id = q.materia_id
       where tq.rodada_id = v_rodada.id
    ), '[]'::jsonb)
  ) into v_res;

  return v_res;
end;
$$;

create or replace function public.simulado_estudo_payload(p_simulado_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'simulado', jsonb_build_object(
      'id', s.id,
      'tipo', s.tipo,
      'banca', s.banca,
      'ano', s.ano,
      'modo_gabarito', s.modo_gabarito,
      'tamanho_solicitado', s.tamanho_solicitado,
      'total', s.total,
      'total_original', s.total_original,
      'incompleta', s.incompleta,
      'status', s.status,
      'dia', (s.iniciado_em at time zone 'America/Bahia')::date,
      'iniciado_em', s.iniciado_em,
      'finalizado_em', s.finalizado_em,
      'respondidas', (
        select count(*)::integer from public.simulados_estudo_questoes tq
         where tq.simulado_id = s.id and tq.resposta is not null
      )
    ),
    'questoes', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', tq.id,
          'ordem', tq.ordem,
          'questao_id', q.id,
          'materia', m.nome,
          'assunto', q.assunto,
          'banca', q.banca,
          'ano', q.ano,
          'numero', q.numero,
          'enunciado', q.enunciado,
          'texto_apoio', q.texto_apoio,
          'imagem_url', q.imagem_url,
          'is_teste', q.is_teste,
          'alternativas', coalesce((
            select jsonb_agg(jsonb_build_object('letra', a.letra, 'texto', a.texto) order by a.ordem)
              from public.alternativas a
             where a.questao_id = q.id
          ), '[]'::jsonb),
          'resposta', tq.resposta,
          'correta', case
            when (s.modo_gabarito = 'a_cada' and tq.resposta is not null)
              or s.status = 'finalizado'
            then tq.correta
            else null
          end,
          'gabarito', case
            when (s.modo_gabarito = 'a_cada' and tq.resposta is not null)
              or s.status = 'finalizado'
            then q.correta
            else null
          end,
          'explicacao', case
            when (s.modo_gabarito = 'a_cada' and tq.resposta is not null)
              or s.status = 'finalizado'
            then public.explicacao_questao(q.id, 'simulado_estudo')
            else null
          end
        ) order by tq.ordem)
        from public.simulados_estudo_questoes tq
        join public.questoes q on q.id = tq.questao_id
        join public.materias m on m.id = q.materia_id
       where tq.simulado_id = s.id
    ), '[]'::jsonb)
  )
  from public.simulados_estudo s
  where s.id = p_simulado_id;
$$;

create or replace function public.responder_simulado_estudo(
  p_simulado_questao_id uuid,
  p_resposta text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_tq       public.simulados_estudo_questoes;
  v_simulado public.simulados_estudo;
  v_q        public.questoes;
  v_resposta text := upper(btrim(coalesce(p_resposta, '')));
  v_acertou  boolean;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select * into v_tq
    from public.simulados_estudo_questoes tq
   where tq.id = p_simulado_questao_id
   for update;

  if not found then
    raise exception 'Questão do simulado não encontrada.' using errcode = 'P0002';
  end if;

  select * into v_simulado
    from public.simulados_estudo s
   where s.id = v_tq.simulado_id
   for share;

  if not found or v_simulado.user_id <> v_uid then
    raise exception 'Questão do simulado não encontrada.' using errcode = 'P0002';
  end if;

  if v_simulado.status <> 'em_andamento' then
    raise exception 'Este simulado já foi finalizado.' using errcode = 'P0001';
  end if;

  if v_tq.resposta is not null then
    raise exception 'Esta questão já foi respondida.' using errcode = 'P0001';
  end if;

  if not exists (
    select 1 from public.alternativas a
     where a.questao_id = v_tq.questao_id and a.letra = v_resposta
  ) then
    raise exception 'Alternativa inválida.' using errcode = '22023';
  end if;

  select * into v_q from public.questoes q where q.id = v_tq.questao_id;
  if not found or v_q.correta is null or v_q.is_teste
     or not public.questao_elegivel(v_q.id, v_simulado.concurso_id) then
    raise exception 'Questão não está mais disponível.' using errcode = 'P0001';
  end if;

  v_acertou := (v_resposta = v_q.correta);

  update public.simulados_estudo_questoes tq
     set resposta = v_resposta,
         correta = v_acertou,
         respondida_em = now()
   where tq.id = v_tq.id;

  if not v_acertou then
    perform public.adicionar_erro_caderno(v_uid, v_tq.questao_id);
  end if;

  -- Importante: NÃO chama verificar_meta; esta área não dá pontos nem bônus.
  return jsonb_build_object(
    'questao', v_tq.id,
    'resposta', v_resposta,
    'correta', case when v_simulado.modo_gabarito = 'a_cada' then v_acertou else null end,
    'gabarito', case when v_simulado.modo_gabarito = 'a_cada' then v_q.correta else null end,
    'explicacao', case when v_simulado.modo_gabarito = 'a_cada'
      then public.explicacao_questao(v_q.id, 'simulado_estudo') else null end
  );
end;
$$;

create or replace function public.finalizar_simulado_estudo(p_simulado_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid         uuid := auth.uid();
  v_simulado    public.simulados_estudo;
  v_total       integer;
  v_respondidas integer;
  v_acertos     integer;
  v_percentual  integer;
  v_res         jsonb;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select * into v_simulado
    from public.simulados_estudo s
   where s.id = p_simulado_id and s.user_id = v_uid
   for update;

  if not found then
    raise exception 'Simulado não encontrado.' using errcode = 'P0002';
  end if;

  if v_simulado.status = 'em_andamento' then
    select count(*),
           count(*) filter (where tq.resposta is not null),
           count(*) filter (where tq.correta)
      into v_total, v_respondidas, v_acertos
      from public.simulados_estudo_questoes tq
     where tq.simulado_id = v_simulado.id;

    if v_total = 0 or v_respondidas < v_total then
      raise exception 'Ainda há questões sem resposta.' using errcode = 'P0001';
    end if;

    update public.simulados_estudo s
       set status = 'finalizado',
           finalizado_em = now()
     where s.id = v_simulado.id
     returning * into v_simulado;
  end if;

  select (count(*) filter (where tq.correta))::integer
    into v_acertos
    from public.simulados_estudo_questoes tq
   where tq.simulado_id = v_simulado.id;

  v_percentual := round(100.0 * v_acertos / greatest(v_simulado.total, 1))::integer;

  select jsonb_build_object(
    'simulado', jsonb_build_object(
      'id', v_simulado.id,
      'tipo', v_simulado.tipo,
      'banca', v_simulado.banca,
      'ano', v_simulado.ano,
      'modo_gabarito', v_simulado.modo_gabarito,
      'tamanho_solicitado', v_simulado.tamanho_solicitado,
      'total', v_simulado.total,
      'total_original', v_simulado.total_original,
      'incompleta', v_simulado.incompleta,
      'status', v_simulado.status,
      'dia', (v_simulado.iniciado_em at time zone 'America/Bahia')::date,
      'iniciado_em', v_simulado.iniciado_em,
      'finalizado_em', v_simulado.finalizado_em
    ),
    'resultado', jsonb_build_object(
      'acertos', v_acertos,
      'erros', (v_simulado.total - v_acertos),
      'total', v_simulado.total,
      'percentual', v_percentual
    ),
    'questoes', coalesce((
      select jsonb_agg(jsonb_build_object(
          'ordem', tq.ordem,
          'materia', m.nome,
          'assunto', q.assunto,
          'banca', q.banca,
          'ano', q.ano,
          'is_teste', q.is_teste,
          'gabarito_tipo', q.gabarito_tipo,
          'resposta', tq.resposta,
          'gabarito', q.correta,
          'correta', tq.correta,
          'explicacao', case when tq.resposta is not null
            then public.explicacao_questao(q.id, 'simulado_estudo') else null end
        ) order by tq.ordem)
        from public.simulados_estudo_questoes tq
        join public.questoes q on q.id = tq.questao_id
        join public.materias m on m.id = q.materia_id
       where tq.simulado_id = v_simulado.id
    ), '[]'::jsonb)
  ) into v_res;

  return v_res;
end;
$$;

-- ----------------------------------------------------------------------------
-- 6. Privilégios
-- ----------------------------------------------------------------------------

revoke all on function public.explicacao_liberada(uuid, text) from public, anon, authenticated;
revoke all on function public.explicacao_questao(uuid, text) from public, anon, authenticated;

revoke all on function public.admin_obter_config_explicacoes() from public, anon;
revoke all on function public.admin_definir_liberar_explicacoes(boolean) from public, anon;
revoke all on function public.admin_salvar_explicacao(uuid, text, text, jsonb) from public, anon;
revoke all on function public.admin_listar_questoes(text) from public, anon;

grant execute on function public.admin_obter_config_explicacoes() to authenticated;
grant execute on function public.admin_definir_liberar_explicacoes(boolean) to authenticated;
grant execute on function public.admin_salvar_explicacao(uuid, text, text, jsonb) to authenticated;
grant execute on function public.admin_listar_questoes(text) to authenticated;

revoke all on function public.iniciar_simulado() from public, anon;
revoke all on function public.responder_questao(uuid, text) from public, anon;
revoke all on function public.resultado_simulado(uuid) from public, anon;
revoke all on function public.iniciar_sprint() from public, anon;
revoke all on function public.responder_sprint(uuid, text) from public, anon;
revoke all on function public.finalizar_sprint(uuid) from public, anon;
revoke all on function public.caderno_listar() from public, anon;
revoke all on function public.caderno_responder(uuid, text) from public, anon;
revoke all on function public.iniciar_desforra() from public, anon;
revoke all on function public.responder_desforra(uuid, text) from public, anon;
revoke all on function public.resultado_desforra(uuid) from public, anon;
revoke all on function public.treino_livre_payload(uuid) from public, anon, authenticated;
revoke all on function public.responder_treino_livre(uuid, text) from public, anon;
revoke all on function public.resultado_treino_livre(uuid) from public, anon;
revoke all on function public.simulado_estudo_payload(uuid) from public, anon, authenticated;
revoke all on function public.responder_simulado_estudo(uuid, text) from public, anon;
revoke all on function public.finalizar_simulado_estudo(uuid) from public, anon;

grant execute on function public.iniciar_simulado() to authenticated;
grant execute on function public.responder_questao(uuid, text) to authenticated;
grant execute on function public.resultado_simulado(uuid) to authenticated;
grant execute on function public.iniciar_sprint() to authenticated;
grant execute on function public.responder_sprint(uuid, text) to authenticated;
grant execute on function public.finalizar_sprint(uuid) to authenticated;
grant execute on function public.caderno_listar() to authenticated;
grant execute on function public.caderno_responder(uuid, text) to authenticated;
grant execute on function public.iniciar_desforra() to authenticated;
grant execute on function public.responder_desforra(uuid, text) to authenticated;
grant execute on function public.resultado_desforra(uuid) to authenticated;
grant execute on function public.responder_treino_livre(uuid, text) to authenticated;
grant execute on function public.resultado_treino_livre(uuid) to authenticated;
grant execute on function public.responder_simulado_estudo(uuid, text) to authenticated;
grant execute on function public.finalizar_simulado_estudo(uuid) to authenticated;

commit;

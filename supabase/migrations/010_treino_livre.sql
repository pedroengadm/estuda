-- ============================================================================
-- Estuda — Migração 010: Treino livre
--
-- Regras:
--   * Rodada avulsa, acessível pela tela Hoje, de 10 (padrão), 20 ou 30
--     questões publicadas e reais (is_teste = false), de uma matéria ou
--     variadas. Se houver menos disponíveis, usa as disponíveis.
--   * Quantas rodadas o aluno quiser por dia; no máximo 1 em andamento.
--   * Cada resposta é salva na hora; retomar continua de onde parou.
--   * Prioridade igual à 008: inéditas em qualquer modo, depois respondidas
--     com última tentativa errada há mais tempo, depois certas há mais tempo.
--   * Gabarito somente após responder.
--   * Erros entram no caderno; respostas contam para a meta diária e o
--     desempenho. Não cria pontuações nem eventos de pontos próprios.
--   * Sem restrição por plano.
-- ============================================================================
begin;

-- ----------------------------------------------------------------------------
-- 1. Tabelas
-- ----------------------------------------------------------------------------

create table if not exists public.treino_livre_rodadas (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references public.profiles (id) on delete cascade,
  concurso_id          uuid not null references public.concursos (id),
  materia_id           uuid references public.materias (id),
  tamanho_solicitado   smallint not null check (tamanho_solicitado in (10, 20, 30)),
  total                smallint not null check (total > 0),
  status               text not null default 'em_andamento'
                         check (status in ('em_andamento', 'finalizada', 'encerrada')),
  iniciado_em          timestamptz not null default now(),
  terminada_em         timestamptz,
  constraint treino_livre_rodadas_status_ck
    check ((status = 'em_andamento') = (terminada_em is null))
);

-- No máximo uma rodada em aberto por aluno.
create unique index if not exists treino_livre_uma_aberta_uidx
  on public.treino_livre_rodadas (user_id)
  where status = 'em_andamento';

create index if not exists treino_livre_rodadas_user_idx
  on public.treino_livre_rodadas (user_id, iniciado_em desc);

create table if not exists public.treino_livre_questoes (
  id             uuid primary key default gen_random_uuid(),
  rodada_id      uuid not null references public.treino_livre_rodadas (id) on delete cascade,
  questao_id     uuid not null references public.questoes (id),
  ordem          smallint not null check (ordem > 0),
  resposta       text check (resposta is null or resposta ~ '^[A-Z]$'),
  correta        boolean,
  respondida_em  timestamptz,
  unique (rodada_id, ordem),
  unique (rodada_id, questao_id),
  constraint treino_livre_questoes_resposta_ck
    check ((resposta is null) = (respondida_em is null)
       and (resposta is null) = (correta is null))
);

create index if not exists treino_livre_questoes_rodada_idx
  on public.treino_livre_questoes (rodada_id, ordem);
create index if not exists treino_livre_questoes_questao_idx
  on public.treino_livre_questoes (questao_id);

-- ----------------------------------------------------------------------------
-- 2. RLS + privilégios
-- ----------------------------------------------------------------------------

alter table public.treino_livre_rodadas   enable row level security;
alter table public.treino_livre_questoes  enable row level security;

create policy "treino_livre_rodadas_select_proprio" on public.treino_livre_rodadas
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "treino_livre_questoes_select_proprio" on public.treino_livre_questoes
  for select to authenticated
  using (exists (
    select 1 from public.treino_livre_rodadas r
     where r.id = rodada_id and r.user_id = (select auth.uid())
  ));

revoke all on table public.treino_livre_rodadas, public.treino_livre_questoes
from public, anon, authenticated;

grant select on table public.treino_livre_rodadas, public.treino_livre_questoes
to authenticated;

grant select, insert, update, delete on table
  public.treino_livre_rodadas, public.treino_livre_questoes
to service_role;

-- ----------------------------------------------------------------------------
-- 3. Histórico unificado de tentativas (todos os modos)
-- ----------------------------------------------------------------------------

create or replace function public.ultimas_tentativas_usuario(p_uid uuid)
returns table (questao_id uuid, ultima_em timestamptz, ultima_correta boolean)
language sql
stable
security definer
set search_path = ''
as $$
  with tentativas as (
    select sq.questao_id, sq.respondida_em, sq.correta
      from public.simulado_questoes sq
      join public.simulados s on s.id = sq.simulado_id
     where s.user_id = p_uid
       and sq.resposta is not null
       and sq.respondida_em is not null
    union all
    select sq.questao_id, sq.respondida_em, sq.correta
      from public.sprint_questoes sq
      join public.sprints s on s.id = sq.sprint_id
     where s.user_id = p_uid
       and sq.resposta is not null
       and sq.respondida_em is not null
    union all
    select ct.questao_id, ct.respondida_em, ct.correta
      from public.caderno_tentativas ct
     where ct.user_id = p_uid
       and ct.respondida_em is not null
    union all
    select dq.questao_id, dq.respondida_em, dq.correta
      from public.desforra_questoes dq
      join public.desforras d on d.id = dq.desforra_id
     where d.user_id = p_uid
       and dq.resposta is not null
       and dq.respondida_em is not null
    union all
    select tq.questao_id, tq.respondida_em, tq.correta
      from public.treino_livre_questoes tq
      join public.treino_livre_rodadas r on r.id = tq.rodada_id
     where r.user_id = p_uid
       and tq.resposta is not null
       and tq.respondida_em is not null
  ),
  ultimas as (
    select distinct on (t.questao_id)
           t.questao_id, t.respondida_em, t.correta
      from tentativas t
     order by t.questao_id, t.respondida_em desc, t.correta asc
  )
  select u.questao_id, u.respondida_em, u.correta
    from ultimas u;
$$;

-- ----------------------------------------------------------------------------
-- 4. Funções de meta e desempenho atualizadas para incluir treino livre
-- ----------------------------------------------------------------------------

create or replace function public.contar_respondidas_dia(p_uid uuid, p_dia date)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(distinct x.questao_id)::integer
    from (
      select sq.questao_id
        from public.simulado_questoes sq
        join public.simulados s on s.id = sq.simulado_id
       where s.user_id = p_uid and s.dia = p_dia and sq.resposta is not null
      union
      select sq.questao_id
        from public.sprint_questoes sq
        join public.sprints s on s.id = sq.sprint_id
       where s.user_id = p_uid and s.dia = p_dia and sq.resposta is not null
      union
      select ct.questao_id
        from public.caderno_tentativas ct
       where ct.user_id = p_uid and ct.dia = p_dia
      union
      select tq.questao_id
        from public.treino_livre_questoes tq
        join public.treino_livre_rodadas r on r.id = tq.rodada_id
       where r.user_id = p_uid
         and tq.resposta is not null
         and (tq.respondida_em at time zone 'America/Bahia')::date = p_dia
    ) x;
$$;

create or replace function public.desempenho_por_materia()
returns table (materia text, total integer, acertos integer, percentual integer)
language sql
stable
security definer
set search_path = ''
as $$
  select m.nome as materia,
         count(*)::integer as total,
         (count(*) filter (where r.correta))::integer as acertos,
         round(100.0 * count(*) filter (where r.correta) / count(*))::integer as percentual
    from (
      select sq.questao_id, sq.correta
        from public.simulado_questoes sq
        join public.simulados s on s.id = sq.simulado_id
       where s.user_id = auth.uid()
         and sq.resposta is not null
      union all
      select tq.questao_id, tq.correta
        from public.treino_livre_questoes tq
        join public.treino_livre_rodadas r on r.id = tq.rodada_id
       where r.user_id = auth.uid()
         and tq.resposta is not null
    ) r
    join public.questoes q on q.id = r.questao_id
    join public.materias m on m.id = q.materia_id
   group by m.id, m.nome, m.ordem
   order by m.ordem, m.nome;
$$;

-- Resumo do usuário: mantém todos os campos atuais e passa a contar também as
-- respostas do treino livre em questões_respondidas e acertos (desempenho geral).
create or replace function public.resumo_usuario()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid             uuid := auth.uid();
  v_dia             date := public.dia_atual();
  v_meta_config     smallint;
  v_concurso_id     uuid;
  v_meta_hoje       smallint;
  v_respondidas     integer;
  v_batida          boolean;
  v_dias            integer;
  v_recorde         integer;
  v_cong            smallint;
  v_congelou        boolean;
  v_desforra        public.desforras;
  v_tem_desforra    boolean := false;
  v_desf_resp       integer := 0;
  v_desf_acertos    integer := 0;
  v_desf_pontos     integer;
  v_desf_cfg_seg    integer;
  v_desf_elegiveis  integer := 0;
  v_desf_disponivel boolean := false;
  v_res             jsonb;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select p.meta_diaria, p.concurso_id
    into v_meta_config, v_concurso_id
    from public.profiles p where p.id = v_uid;

  if not found then
    raise exception 'Perfil não encontrado.' using errcode = 'P0002';
  end if;

  perform public.garantir_meta_do_dia(v_uid, v_dia);
  perform public.verificar_meta(v_uid, v_dia);
  perform public.fechar_desforras_expiradas(v_uid);

  select md.meta into v_meta_hoje
    from public.metas_dias md
   where md.user_id = v_uid and md.dia = v_dia;

  v_respondidas := public.contar_respondidas_dia(v_uid, v_dia);
  v_batida := exists (
    select 1 from public.pontos_eventos pe
     where pe.user_id = v_uid and pe.tipo = 'meta' and pe.referencia = v_dia::text
  );

  select o.dias_atual + case when v_batida then 1 else 0 end,
         o.recorde,
         o.congelamentos
    into v_dias, v_recorde, v_cong
    from public.ofensiva o
   where o.user_id = v_uid;

  v_congelou := exists (
    select 1 from public.ofensiva_eventos oe
     where oe.user_id = v_uid and oe.tipo = 'uso' and oe.dia = v_dia - 1
  );

  select tempo_por_questao_seg into v_desf_cfg_seg
    from public.concurso_tempos_prova t
   where t.concurso_id = v_concurso_id;

  select * into v_desforra
    from public.desforras d
   where d.user_id = v_uid and d.dia = v_dia;

  if found then
    v_tem_desforra := true;
    select count(*) filter (where dq.resposta is not null),
           count(*) filter (where dq.correta)
      into v_desf_resp, v_desf_acertos
      from public.desforra_questoes dq
     where dq.desforra_id = v_desforra.id;

    select pe.pontos into v_desf_pontos
      from public.pontos_eventos pe
     where pe.user_id = v_uid and pe.tipo = 'desforra'
       and pe.referencia = v_desforra.id::text;
  end if;

  select count(*)::integer into v_desf_elegiveis
    from (
      select sq.questao_id
        from public.simulados s
        join public.simulado_questoes sq on sq.simulado_id = s.id
        join public.questoes q on q.id = sq.questao_id
       where s.user_id = v_uid
         and s.dia = v_dia
         and s.status = 'finalizado'
         and sq.correta = false
         and public.questao_elegivel(q.id, s.concurso_id)
         and not exists (
           select 1 from public.caderno_tentativas ct
            where ct.user_id = v_uid
              and ct.questao_id = sq.questao_id
              and ct.dia = v_dia
         )
       order by sq.ordem
       limit 5
    ) x;

  v_desf_disponivel := (not v_tem_desforra and v_desf_elegiveis > 0 and v_desf_cfg_seg is not null);

  select jsonb_build_object(
    'nome', p.nome,
    'concurso', jsonb_build_object('id', c.id, 'nome', c.nome, 'uf', c.uf),
    'cargo', jsonb_build_object('id', ca.id, 'nome', ca.nome),
    'pontos_totais', coalesce((
      select sum(pt.pontos) from public.pontuacoes pt where pt.user_id = v_uid
    ), 0) + coalesce((
      select sum(pe.pontos) from public.pontos_eventos pe where pe.user_id = v_uid
    ), 0),
    'simulados_finalizados', (
      select count(*) from public.simulados s
       where s.user_id = v_uid and s.status = 'finalizado'
    ),
    'questoes_respondidas', (
      select count(*) from (
        select sq.id
          from public.simulado_questoes sq
          join public.simulados s on s.id = sq.simulado_id
         where s.user_id = v_uid and sq.resposta is not null
        union all
        select tq.id
          from public.treino_livre_questoes tq
          join public.treino_livre_rodadas r on r.id = tq.rodada_id
         where r.user_id = v_uid and tq.resposta is not null
      ) respostas
    ),
    'acertos', (
      select count(*) from (
        select sq.id
          from public.simulado_questoes sq
          join public.simulados s on s.id = sq.simulado_id
         where s.user_id = v_uid and sq.correta
        union all
        select tq.id
          from public.treino_livre_questoes tq
          join public.treino_livre_rodadas r on r.id = tq.rodada_id
         where r.user_id = v_uid and tq.correta
      ) acertos
    ),
    'sequencia', coalesce(v_dias, 0),
    'hoje', (
      select jsonb_build_object(
          'simulado_id', s.id,
          'status', s.status,
          'total', s.total,
          'respondidas', (
            select count(*) from public.simulado_questoes sq
             where sq.simulado_id = s.id and sq.resposta is not null
          ),
          'acertos', pt.acertos,
          'pontos', pt.pontos
        )
        from public.simulados s
        left join public.pontuacoes pt on pt.simulado_id = s.id
       where s.user_id = v_uid and s.dia = v_dia
    ),
    'meta_diaria', v_meta_config,
    'meta_hoje', jsonb_build_object(
      'respondidas', v_respondidas,
      'meta', v_meta_hoje,
      'percentual', case when v_meta_hoje is null or v_meta_hoje = 0 then 0
                         else least(100, round(100.0 * v_respondidas / v_meta_hoje)::integer) end,
      'batida', v_batida,
      'pontos_bonus', 20,
      'mudou_para_amanha', (v_meta_hoje is not null and v_meta_config <> v_meta_hoje)
    ),
    'ofensiva', jsonb_build_object(
      'atual', coalesce(v_dias, 0),
      'recorde', coalesce(v_recorde, 0),
      'congelamentos', coalesce(v_cong, 0),
      'congelou_ultimo_dia', coalesce(v_congelou, false)
    ),
    'sprint_hoje', (
      select jsonb_build_object(
          'id', s.id,
          'status', s.status,
          'modo', s.modo,
          'materia_id', s.materia_id,
          'materia', m.nome,
          'total', s.total,
          'respondidas', (
            select count(*) from public.sprint_questoes sq
             where sq.sprint_id = s.id and sq.resposta is not null
          ),
          'acertos', (
            select count(*) from public.sprint_questoes sq
             where sq.sprint_id = s.id and sq.correta
          ),
          'pontos', (
            select pe.pontos from public.pontos_eventos pe
             where pe.user_id = v_uid and pe.tipo = 'sprint' and pe.referencia = s.id::text
          ),
          'iniciado_em', s.iniciado_em,
          'finalizado_em', s.finalizado_em
        )
        from public.sprints s
        left join public.materias m on m.id = s.materia_id
       where s.user_id = v_uid and s.dia = v_dia
    ),
    'caderno', jsonb_build_object(
      'total', (
        select count(*)::integer
          from public.caderno_erros ce
          join public.questoes q on q.id = ce.questao_id
         where ce.user_id = v_uid
           and public.questao_elegivel(q.id, v_concurso_id)
      ),
      'refeitas_hoje', (
        select count(*)::integer
          from public.caderno_tentativas ct
         where ct.user_id = v_uid and ct.dia = v_dia
      )
    ),
    'desforra_hoje', jsonb_build_object(
      'id', case when v_tem_desforra then v_desforra.id end,
      'status', case when v_tem_desforra then v_desforra.status end,
      'total', coalesce(v_desforra.total, 0),
      'respondidas', v_desf_resp,
      'acertos', v_desf_acertos,
      'pontos', v_desf_pontos,
      'tempo_por_questao_seg', coalesce(v_desforra.tempo_por_questao_seg, v_desf_cfg_seg),
      'segundos_totais', v_desforra.segundos_totais,
      'expira_em', v_desforra.expira_em,
      'finalizado_em', v_desforra.finalizado_em,
      'encerrada_por_tempo', coalesce(v_desforra.encerrada_por_tempo, false),
      'disponivel', v_desf_disponivel,
      'elegiveis', v_desf_elegiveis
    )
  )
  into v_res
  from public.profiles p
  join public.concursos c on c.id = p.concurso_id
  join public.cargos ca on ca.id = p.cargo_id
  where p.id = v_uid;

  if v_res is null then
    raise exception 'Perfil não encontrado.' using errcode = 'P0002';
  end if;

  return v_res;
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. Simulado (008) passa a considerar também tentativas do treino livre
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

-- ----------------------------------------------------------------------------
-- 6. RPCs do treino livre
-- ----------------------------------------------------------------------------

create or replace function public.treino_livre_disponiveis(p_materia_id uuid default null)
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid         uuid := auth.uid();
  v_concurso_id uuid;
  v_total       integer;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select p.concurso_id into v_concurso_id
    from public.profiles p where p.id = v_uid;
  if not found then
    raise exception 'Perfil não encontrado.' using errcode = 'P0002';
  end if;

  if p_materia_id is not null
     and not exists (select 1 from public.materias m where m.id = p_materia_id) then
    raise exception 'Matéria inválida.' using errcode = '22023';
  end if;

  select count(*)::integer into v_total
    from public.questoes q
   where q.is_teste = false
     and public.questao_elegivel(q.id, v_concurso_id)
     and (p_materia_id is null or q.materia_id = p_materia_id);

  return v_total;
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
          'gabarito', case when tq.resposta is not null then q.correta end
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

create or replace function public.iniciar_treino_livre(
  p_materia_id uuid default null,
  p_tamanho integer default 10
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid           uuid := auth.uid();
  v_concurso_id   uuid;
  v_disponiveis   integer;
  v_total         integer;
  v_rodada        public.treino_livre_rodadas;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select p.concurso_id into v_concurso_id
    from public.profiles p where p.id = v_uid;
  if not found then
    raise exception 'Perfil não encontrado.' using errcode = 'P0002';
  end if;

  if p_tamanho is null or p_tamanho not in (10, 20, 30) then
    raise exception 'Tamanho do treino livre inválido (use 10, 20 ou 30).' using errcode = '22023';
  end if;

  if p_materia_id is not null
     and not exists (select 1 from public.materias m where m.id = p_materia_id) then
    raise exception 'Matéria inválida.' using errcode = '22023';
  end if;

  -- Serializa a criação por aluno para respeitar a rodada única em aberto.
  perform 1 from public.profiles p where p.id = v_uid for update;

  if exists (
    select 1 from public.treino_livre_rodadas r
     where r.user_id = v_uid and r.status = 'em_andamento'
  ) then
    raise exception 'Você já tem um treino livre em andamento.' using errcode = 'P0001';
  end if;

  select count(*)::integer into v_disponiveis
    from public.questoes q
   where q.is_teste = false
     and public.questao_elegivel(q.id, v_concurso_id)
     and (p_materia_id is null or q.materia_id = p_materia_id);

  if v_disponiveis < 1 then
    raise exception 'Não há questões reais publicadas suficientes para o treino livre.' using errcode = 'P0001';
  end if;

  v_total := least(p_tamanho, v_disponiveis);

  insert into public.treino_livre_rodadas
    (user_id, concurso_id, materia_id, tamanho_solicitado, total)
  values
    (v_uid, v_concurso_id, p_materia_id, p_tamanho::smallint, v_total::smallint)
  returning * into v_rodada;

  with base as (
    select q.id,
           q.materia_id,
           u.ultima_em,
           case
             when u.ultima_em is null then 0
             when u.ultima_correta is false then 1
             else 2
           end as prioridade,
           row_number() over (
             partition by q.materia_id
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
     where q.is_teste = false
       and public.questao_elegivel(q.id, v_concurso_id)
       and (p_materia_id is null or q.materia_id = p_materia_id)
  ),
  escolhidas as (
    select b.id,
           b.prioridade,
           b.ultima_em,
           b.rn,
           random() as desempate
      from base b
     order by b.prioridade,
              b.ultima_em asc nulls first,
              b.rn,
              random()
     limit v_total
  )
  insert into public.treino_livre_questoes (rodada_id, questao_id, ordem)
  select v_rodada.id,
         e.id,
         (row_number() over (
            order by e.prioridade, e.ultima_em asc nulls first, e.rn, e.desempate
         ))::smallint
    from escolhidas e;

  return public.treino_livre_payload(v_rodada.id);
end;
$$;

create or replace function public.treino_livre_aberto()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_rodada public.treino_livre_rodadas;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select * into v_rodada
    from public.treino_livre_rodadas r
   where r.user_id = v_uid and r.status = 'em_andamento'
   order by r.iniciado_em desc
   limit 1;

  if not found then
    return null;
  end if;

  return public.treino_livre_payload(v_rodada.id);
end;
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
    'gabarito', v_q.correta
  );
end;
$$;

create or replace function public.finalizar_treino_livre(p_rodada_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid        uuid := auth.uid();
  v_rodada     public.treino_livre_rodadas;
  v_total      integer;
  v_respondidas integer;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select * into v_rodada
    from public.treino_livre_rodadas r
   where r.id = p_rodada_id and r.user_id = v_uid
   for update;

  if not found then
    raise exception 'Treino livre não encontrado.' using errcode = 'P0002';
  end if;

  if v_rodada.status = 'encerrada' then
    raise exception 'Este treino livre foi encerrado sem conclusão.' using errcode = 'P0001';
  end if;

  if v_rodada.status = 'em_andamento' then
    select count(*),
           count(*) filter (where tq.resposta is not null)
      into v_total, v_respondidas
      from public.treino_livre_questoes tq
     where tq.rodada_id = v_rodada.id;

    if v_total = 0 or v_respondidas < v_total then
      raise exception 'Ainda há questões sem resposta.' using errcode = 'P0001';
    end if;

    update public.treino_livre_rodadas r
       set status = 'finalizada',
           terminada_em = now()
     where r.id = v_rodada.id;
  end if;

  return public.resultado_treino_livre(p_rodada_id);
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
          'correta', tq.correta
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

create or replace function public.encerrar_treino_livre()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_rodada public.treino_livre_rodadas;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select * into v_rodada
    from public.treino_livre_rodadas r
   where r.user_id = v_uid and r.status = 'em_andamento'
   for update;

  if not found then
    raise exception 'Nenhum treino livre em andamento.' using errcode = 'P0002';
  end if;

  update public.treino_livre_rodadas r
     set status = 'encerrada',
         terminada_em = now()
   where r.id = v_rodada.id;

  return jsonb_build_object('id', v_rodada.id, 'status', 'encerrada');
end;
$$;

-- ----------------------------------------------------------------------------
-- 7. Privilégios de execução
-- ----------------------------------------------------------------------------

revoke all on function public.ultimas_tentativas_usuario(uuid) from public, anon, authenticated;
revoke all on function public.contar_respondidas_dia(uuid, date) from public, anon, authenticated;
revoke all on function public.treino_livre_payload(uuid) from public, anon, authenticated;

revoke all on function public.iniciar_simulado() from public, anon;
revoke all on function public.desempenho_por_materia() from public, anon;
revoke all on function public.resumo_usuario() from public, anon;
revoke all on function public.treino_livre_disponiveis(uuid) from public, anon;
revoke all on function public.iniciar_treino_livre(uuid, integer) from public, anon;
revoke all on function public.treino_livre_aberto() from public, anon;
revoke all on function public.responder_treino_livre(uuid, text) from public, anon;
revoke all on function public.finalizar_treino_livre(uuid) from public, anon;
revoke all on function public.resultado_treino_livre(uuid) from public, anon;
revoke all on function public.encerrar_treino_livre() from public, anon;

grant execute on function public.iniciar_simulado() to authenticated;
grant execute on function public.desempenho_por_materia() to authenticated;
grant execute on function public.resumo_usuario() to authenticated;
grant execute on function public.treino_livre_disponiveis(uuid) to authenticated;
grant execute on function public.iniciar_treino_livre(uuid, integer) to authenticated;
grant execute on function public.treino_livre_aberto() to authenticated;
grant execute on function public.responder_treino_livre(uuid, text) to authenticated;
grant execute on function public.finalizar_treino_livre(uuid) to authenticated;
grant execute on function public.resultado_treino_livre(uuid) to authenticated;
grant execute on function public.encerrar_treino_livre() to authenticated;

commit;

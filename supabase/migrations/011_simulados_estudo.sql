-- ============================================================================
-- Estuda — Migração 011: área "Simulados" (estudo com calma)
--
-- Regras:
--   * Provas por banca/ano com apenas questões reais publicadas e elegíveis,
--     na ordem original (número da questão na prova).
--   * Simulado misto de 20, 40 ou 60 questões reais, priorizando inéditas como
--     na 008 (inéditas -> erradas há mais tempo -> certas há mais tempo).
--   * Sem cronômetro; cada resposta é salva na hora e pode ser retomada.
--   * Modo de gabarito escolhido antes de começar: 'a_cada' (revela ao
--     responder) ou 'no_final' (só depois de finalizar). O payload mascara
--     correta/gabarito enquanto não puder revelar; as tabelas não têm leitura
--     direta pelo cliente.
--   * Mostra total de questões no app e avisa quando a prova está incompleta
--     em relação ao total original (maior número da prova).
--   * Erros entram no caderno; respostas contam no desempenho geral e por
--     matéria. Não cria pontuação nem evento de pontos, e não entra na meta
--     diária (portanto não gera bônus de meta).
--   * Reaproveita o histórico unificado do Treino livre, ampliando-o para
--     incluir também as respostas desta área.
-- ============================================================================
begin;

-- ----------------------------------------------------------------------------
-- 1. Tabelas
-- ----------------------------------------------------------------------------

create table if not exists public.simulados_estudo (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references public.profiles (id) on delete cascade,
  concurso_id          uuid not null references public.concursos (id),
  tipo                 text not null check (tipo in ('prova', 'misto')),
  banca                text,
  ano                  integer check (ano is null or ano between 1900 and 2100),
  modo_gabarito        text not null check (modo_gabarito in ('a_cada', 'no_final')),
  tamanho_solicitado   smallint check (tamanho_solicitado is null or tamanho_solicitado in (20, 40, 60)),
  total                smallint not null check (total > 0),
  total_original       integer check (total_original is null or total_original > 0),
  incompleta           boolean not null default false,
  status               text not null default 'em_andamento'
                         check (status in ('em_andamento', 'finalizado')),
  iniciado_em          timestamptz not null default now(),
  finalizado_em        timestamptz,
  constraint simulados_estudo_tipo_ck
    check (
      (tipo = 'prova' and banca is not null and ano is not null
       and tamanho_solicitado is null and total_original is not null)
      or
      (tipo = 'misto' and banca is null and ano is null
       and tamanho_solicitado is not null and total_original is null
       and not incompleta)
    ),
  constraint simulados_estudo_finalizado_ck
    check ((status = 'finalizado') = (finalizado_em is not null))
);

create unique index if not exists simulados_estudo_prova_aberta_uidx
  on public.simulados_estudo (user_id, concurso_id, banca, ano)
  where status = 'em_andamento' and tipo = 'prova';

create unique index if not exists simulados_estudo_misto_aberto_uidx
  on public.simulados_estudo (user_id, concurso_id, tamanho_solicitado)
  where status = 'em_andamento' and tipo = 'misto';

create index if not exists simulados_estudo_user_idx
  on public.simulados_estudo (user_id, iniciado_em desc);

create table if not exists public.simulados_estudo_questoes (
  id             uuid primary key default gen_random_uuid(),
  simulado_id    uuid not null references public.simulados_estudo (id) on delete cascade,
  questao_id     uuid not null references public.questoes (id),
  ordem          smallint not null check (ordem > 0),
  resposta       text check (resposta is null or resposta ~ '^[A-Z]$'),
  correta        boolean,
  respondida_em  timestamptz,
  unique (simulado_id, ordem),
  unique (simulado_id, questao_id),
  constraint simulados_estudo_questoes_resposta_ck
    check ((resposta is null) = (respondida_em is null)
       and (resposta is null) = (correta is null))
);

create index if not exists simulados_estudo_questoes_simulado_idx
  on public.simulados_estudo_questoes (simulado_id, ordem);
create index if not exists simulados_estudo_questoes_questao_idx
  on public.simulados_estudo_questoes (questao_id);

-- ----------------------------------------------------------------------------
-- 2. RLS + privilégios
--    Sem leitura/escrita direta para o cliente: tudo passa por RPCs SECURITY
--    DEFINER, o que evita vazar correta/gabarito no modo "só no final".
-- ----------------------------------------------------------------------------

alter table public.simulados_estudo            enable row level security;
alter table public.simulados_estudo_questoes   enable row level security;

revoke all on table public.simulados_estudo, public.simulados_estudo_questoes
from public, anon, authenticated;

grant select, insert, update, delete on table
  public.simulados_estudo, public.simulados_estudo_questoes
to service_role;

-- ----------------------------------------------------------------------------
-- 3. Histórico unificado de tentativas (todos os modos, inclusive esta área)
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
    union all
    select eq.questao_id, eq.respondida_em, eq.correta
      from public.simulados_estudo_questoes eq
      join public.simulados_estudo e on e.id = eq.simulado_id
     where e.user_id = p_uid
       and eq.resposta is not null
       and eq.respondida_em is not null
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
-- 4. Desempenho por matéria e resumo do usuário (incluem esta área; meta não)
-- ----------------------------------------------------------------------------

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
      union all
      select eq.questao_id, eq.correta
        from public.simulados_estudo_questoes eq
        join public.simulados_estudo e on e.id = eq.simulado_id
       where e.user_id = auth.uid()
         and eq.resposta is not null
    ) r
    join public.questoes q on q.id = r.questao_id
    join public.materias m on m.id = q.materia_id
   group by m.id, m.nome, m.ordem
   order by m.ordem, m.nome;
$$;

-- Resumo do usuário: mantém todos os campos atuais e passa a contar também as
-- respostas do treino livre e dos simulados de estudo em questões_respondidas
-- e acertos (desempenho geral). A meta diária continua sem contar esta área.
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
        union all
        select eq.id
          from public.simulados_estudo_questoes eq
          join public.simulados_estudo e on e.id = eq.simulado_id
         where e.user_id = v_uid and eq.resposta is not null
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
        union all
        select eq.id
          from public.simulados_estudo_questoes eq
          join public.simulados_estudo e on e.id = eq.simulado_id
         where e.user_id = v_uid and eq.correta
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
-- 5. Listagem de provas e simulado misto
-- ----------------------------------------------------------------------------

create or replace function public.simulados_estudo_listar()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid         uuid := auth.uid();
  v_concurso_id uuid;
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

  with elegiveis as (
    select q.id, q.banca, q.ano
      from public.questoes q
     where q.is_teste = false
       and public.questao_elegivel(q.id, v_concurso_id)
  ),
  grupos as (
    select e.banca, e.ano, count(*)::integer as total_app
      from elegiveis e
     group by e.banca, e.ano
  ),
  originais as (
    select q.banca, q.ano,
           greatest(coalesce(max(q.numero), 0), count(*))::integer as total_original
      from public.questoes q
      join public.questao_concursos qc
        on qc.questao_id = q.id and qc.concurso_id = v_concurso_id
     where q.is_teste = false
       and q.banca is not null
       and q.ano is not null
     group by q.banca, q.ano
  ),
  provas as (
    select g.banca, g.ano, g.total_app, o.total_original,
           (g.total_app < o.total_original) as incompleta,
           (
             select jsonb_build_object(
                 'id', s.id,
                 'respondidas', (
                   select count(*)::integer from public.simulados_estudo_questoes tq
                    where tq.simulado_id = s.id and tq.resposta is not null
                 ),
                 'total', s.total,
                 'modo_gabarito', s.modo_gabarito
               )
               from public.simulados_estudo s
              where s.user_id = v_uid
                and s.concurso_id = v_concurso_id
                and s.tipo = 'prova'
                and s.banca = g.banca
                and s.ano = g.ano
                and s.status = 'em_andamento'
              order by s.iniciado_em desc
              limit 1
           ) as aberto
      from grupos g
      join originais o using (banca, ano)
  )
  select jsonb_build_object(
    'provas', coalesce((
      select jsonb_agg(jsonb_build_object(
          'banca', p.banca,
          'ano', p.ano,
          'total_app', p.total_app,
          'total_original', p.total_original,
          'incompleta', p.incompleta,
          'aberto', p.aberto
        ) order by p.ano desc, p.banca asc)
        from provas p
    ), '[]'::jsonb),
    'total_disponiveis', (select count(*)::integer from elegiveis),
    'mistos_abertos', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', s.id,
          'tamanho_solicitado', s.tamanho_solicitado,
          'respondidas', (
            select count(*)::integer from public.simulados_estudo_questoes tq
             where tq.simulado_id = s.id and tq.resposta is not null
          ),
          'total', s.total,
          'modo_gabarito', s.modo_gabarito
        ) order by s.tamanho_solicitado)
        from public.simulados_estudo s
       where s.user_id = v_uid
         and s.concurso_id = v_concurso_id
         and s.tipo = 'misto'
         and s.status = 'em_andamento'
    ), '[]'::jsonb)
  ) into v_res;

  return v_res;
end;
$$;

-- Payload interno: mascara correta/gabarito conforme modo e status.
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

create or replace function public.iniciar_simulado_prova(
  p_banca text,
  p_ano integer,
  p_modo_gabarito text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid           uuid := auth.uid();
  v_concurso_id   uuid;
  v_banca         text := btrim(coalesce(p_banca, ''));
  v_modo          text := lower(btrim(coalesce(p_modo_gabarito, '')));
  v_existente     public.simulados_estudo;
  v_simulado      public.simulados_estudo;
  v_total         integer;
  v_original      integer;
  v_incompleta    boolean;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select p.concurso_id into v_concurso_id
    from public.profiles p where p.id = v_uid;
  if not found then
    raise exception 'Perfil não encontrado.' using errcode = 'P0002';
  end if;

  if v_modo not in ('a_cada', 'no_final') then
    raise exception 'Modo de gabarito inválido (use a_cada ou no_final).' using errcode = '22023';
  end if;

  if v_banca = '' or p_ano is null or p_ano not between 1900 and 2100 then
    raise exception 'Prova inválida.' using errcode = '22023';
  end if;

  perform 1 from public.profiles p where p.id = v_uid for update;

  select * into v_existente
    from public.simulados_estudo s
   where s.user_id = v_uid
     and s.concurso_id = v_concurso_id
     and s.tipo = 'prova'
     and s.banca = v_banca
     and s.ano = p_ano
     and s.status = 'em_andamento'
   limit 1;

  if found then
    return public.simulado_estudo_payload(v_existente.id);
  end if;

  select count(*)::integer into v_total
    from public.questoes q
   where q.is_teste = false
     and q.banca = v_banca
     and q.ano = p_ano
     and public.questao_elegivel(q.id, v_concurso_id);

  if v_total < 1 then
    raise exception 'Não há questões publicadas desta prova para o seu concurso.'
      using errcode = 'P0001';
  end if;

  select greatest(coalesce(max(q.numero), 0), count(*))::integer into v_original
    from public.questoes q
    join public.questao_concursos qc
      on qc.questao_id = q.id and qc.concurso_id = v_concurso_id
   where q.is_teste = false
     and q.banca = v_banca
     and q.ano = p_ano;

  v_incompleta := v_total < v_original;

  insert into public.simulados_estudo
    (user_id, concurso_id, tipo, banca, ano, modo_gabarito,
     tamanho_solicitado, total, total_original, incompleta)
  values
    (v_uid, v_concurso_id, 'prova', v_banca, p_ano, v_modo,
     null, v_total::smallint, v_original, v_incompleta)
  returning * into v_simulado;

  with base as (
    select q.id,
           row_number() over (order by q.numero asc nulls last, q.id asc) as rn
      from public.questoes q
     where q.is_teste = false
       and q.banca = v_banca
       and q.ano = p_ano
       and public.questao_elegivel(q.id, v_concurso_id)
  )
  insert into public.simulados_estudo_questoes (simulado_id, questao_id, ordem)
  select v_simulado.id, b.id, b.rn::smallint
    from base b;

  return public.simulado_estudo_payload(v_simulado.id);
end;
$$;

create or replace function public.iniciar_simulado_misto(
  p_tamanho integer,
  p_modo_gabarito text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid            uuid := auth.uid();
  v_concurso_id    uuid;
  v_modo           text := lower(btrim(coalesce(p_modo_gabarito, '')));
  v_existente      public.simulados_estudo;
  v_simulado       public.simulados_estudo;
  v_disponiveis    integer;
  v_total          integer;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select p.concurso_id into v_concurso_id
    from public.profiles p where p.id = v_uid;
  if not found then
    raise exception 'Perfil não encontrado.' using errcode = 'P0002';
  end if;

  if v_modo not in ('a_cada', 'no_final') then
    raise exception 'Modo de gabarito inválido (use a_cada ou no_final).' using errcode = '22023';
  end if;

  if p_tamanho is null or p_tamanho not in (20, 40, 60) then
    raise exception 'Tamanho do simulado misto inválido (use 20, 40 ou 60).' using errcode = '22023';
  end if;

  perform 1 from public.profiles p where p.id = v_uid for update;

  select * into v_existente
    from public.simulados_estudo s
   where s.user_id = v_uid
     and s.concurso_id = v_concurso_id
     and s.tipo = 'misto'
     and s.tamanho_solicitado = p_tamanho
     and s.status = 'em_andamento'
   limit 1;

  if found then
    return public.simulado_estudo_payload(v_existente.id);
  end if;

  select count(*)::integer into v_disponiveis
    from public.questoes q
   where q.is_teste = false
     and public.questao_elegivel(q.id, v_concurso_id);

  if v_disponiveis < 1 then
    raise exception 'Não há questões reais publicadas suficientes para o simulado misto.'
      using errcode = 'P0001';
  end if;

  v_total := least(p_tamanho, v_disponiveis);

  insert into public.simulados_estudo
    (user_id, concurso_id, tipo, banca, ano, modo_gabarito,
     tamanho_solicitado, total, total_original, incompleta)
  values
    (v_uid, v_concurso_id, 'misto', null, null, v_modo,
     p_tamanho::smallint, v_total::smallint, null, false)
  returning * into v_simulado;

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
  ),
  escolhidas as (
    select b.id, b.prioridade, b.ultima_em, b.rn, random() as desempate
      from base b
     order by b.prioridade,
              b.ultima_em asc nulls first,
              b.rn,
              random()
     limit v_total
  )
  insert into public.simulados_estudo_questoes (simulado_id, questao_id, ordem)
  select v_simulado.id,
         e.id,
         (row_number() over (
            order by e.prioridade, e.ultima_em asc nulls first, e.rn, e.desempate
         ))::smallint
    from escolhidas e;

  return public.simulado_estudo_payload(v_simulado.id);
end;
$$;

create or replace function public.obter_simulado_estudo(p_simulado_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_simulado public.simulados_estudo;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select * into v_simulado
    from public.simulados_estudo s
   where s.id = p_simulado_id and s.user_id = v_uid;

  if not found then
    raise exception 'Simulado não encontrado.' using errcode = 'P0002';
  end if;

  return public.simulado_estudo_payload(v_simulado.id);
end;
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
    'gabarito', case when v_simulado.modo_gabarito = 'a_cada' then v_q.correta else null end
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
          'correta', tq.correta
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
-- 6. Privilégios de execução
-- ----------------------------------------------------------------------------

revoke all on function public.ultimas_tentativas_usuario(uuid) from public, anon, authenticated;
revoke all on function public.simulado_estudo_payload(uuid) from public, anon, authenticated;

revoke all on function public.desempenho_por_materia() from public, anon;
revoke all on function public.resumo_usuario() from public, anon;
revoke all on function public.simulados_estudo_listar() from public, anon;
revoke all on function public.iniciar_simulado_prova(text, integer, text) from public, anon;
revoke all on function public.iniciar_simulado_misto(integer, text) from public, anon;
revoke all on function public.obter_simulado_estudo(uuid) from public, anon;
revoke all on function public.responder_simulado_estudo(uuid, text) from public, anon;
revoke all on function public.finalizar_simulado_estudo(uuid) from public, anon;

grant execute on function public.desempenho_por_materia() to authenticated;
grant execute on function public.resumo_usuario() to authenticated;
grant execute on function public.simulados_estudo_listar() to authenticated;
grant execute on function public.iniciar_simulado_prova(text, integer, text) to authenticated;
grant execute on function public.iniciar_simulado_misto(integer, text) to authenticated;
grant execute on function public.obter_simulado_estudo(uuid) to authenticated;
grant execute on function public.responder_simulado_estudo(uuid, text) to authenticated;
grant execute on function public.finalizar_simulado_estudo(uuid) to authenticated;

commit;

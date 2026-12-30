-- ============================================================================
-- Estuda — Migração 005: Desforra (erros do simulado do dia), tempo por
-- concurso e bloqueio recíproco com o Caderno.
-- Rodar UMA vez, depois de 001, 002, 003 e 004. Não altera esses arquivos.
--
-- Regras desta migração:
--   * Desforra é opcional, depois do simulado do dia finalizado, com até 5
--     questões erradas do simulado de hoje (publicadas/elegíveis).
--   * Questão já refeita hoje no Caderno não entra na Desforra.
--   * Questão em Desforra em andamento não pode ser respondida no Caderno.
--   * Acerto na Desforra conta como recuperação no Caderno (grava tentativa
--     do dia com acerto), mas não entra de novo na meta nem na ofensiva.
--   * Uma tentativa por dia (unique user_id, dia) e pontos idempotentes.
--   * Valor base 4 pontos x 1,5 = 6 pontos por acerto; máximo 5 x 6 = 30/dia.
--   * Tempo lido de concurso_tempos_prova e retratado na tentativa.
--   * Gabarito só é devolvido para questão já respondida.
-- ============================================================================
begin;

-- ----------------------------------------------------------------------------
-- 1. Tabelas novas
-- ----------------------------------------------------------------------------

-- Tempo oficial/parametrizado por concurso: duração total da prova, número de
-- questões objetivas, reserva da redação e tempo médio por questão. O tempo
-- por questão fica gravado para não ser recalculado no cliente.
create table if not exists public.concurso_tempos_prova (
  concurso_id            uuid primary key references public.concursos (id) on delete cascade,
  duracao_total_min      integer not null check (duracao_total_min > 0),
  questoes_objetivas     integer not null check (questoes_objetivas > 0),
  reserva_redacao_min    integer not null check (reserva_redacao_min >= 0),
  tempo_por_questao_seg  integer not null check (tempo_por_questao_seg > 0),
  fonte_edital           text,
  atualizado_em          timestamptz not null default now(),
  constraint concurso_tempos_prova_reserva_ck
    check (reserva_redacao_min < duracao_total_min)
);

-- Valores aprovados para a PM-BA (Edital Soldado PM-BA 2023 / FCC):
-- 4h30min = 270 min; 80 objetivas; reserva de 70 min para a redação;
-- (270 - 70) * 60 / 80 = 150 s por questão.
insert into public.concurso_tempos_prova
  (concurso_id, duracao_total_min, questoes_objetivas, reserva_redacao_min,
   tempo_por_questao_seg, fonte_edital)
select c.id, 270, 80, 70, 150,
       'Edital Soldado PM-BA 2023 (FCC), itens 7.1, 7.3, 7.4 e 9.2: 4h30min totais, 80 objetivas; reserva de 70 min para a redação definida no app.'
  from public.concursos c
 where c.slug = 'pm-ba'
on conflict (concurso_id) do nothing;

create table if not exists public.desforras (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null references public.profiles (id) on delete cascade,
  concurso_id            uuid not null references public.concursos (id),
  simulado_id            uuid not null references public.simulados (id) on delete cascade,
  dia                    date not null,
  status                 text not null default 'em_andamento'
                           check (status in ('em_andamento', 'finalizado')),
  total                  smallint not null check (total between 1 and 5),
  tempo_por_questao_seg  integer not null check (tempo_por_questao_seg > 0),
  segundos_totais        integer not null check (segundos_totais > 0),
  iniciado_em            timestamptz not null default now(),
  expira_em              timestamptz not null,
  finalizado_em          timestamptz,
  encerrada_por_tempo    boolean not null default false,
  unique (user_id, dia),
  unique (simulado_id),
  constraint desforras_finalizado_ck
    check ((status = 'finalizado') = (finalizado_em is not null)),
  constraint desforras_tempo_ck
    check (segundos_totais = total * tempo_por_questao_seg),
  constraint desforras_expira_ck
    check (expira_em > iniciado_em)
);

create index if not exists desforras_user_dia_idx
  on public.desforras (user_id, dia desc);

create table if not exists public.desforra_questoes (
  id             uuid primary key default gen_random_uuid(),
  desforra_id    uuid not null references public.desforras (id) on delete cascade,
  questao_id     uuid not null references public.questoes (id),
  ordem          smallint not null check (ordem > 0),
  resposta       text check (resposta is null or resposta ~ '^[A-Z]$'),
  correta        boolean,
  respondida_em  timestamptz,
  unique (desforra_id, ordem),
  unique (desforra_id, questao_id),
  constraint desforra_questoes_resposta_ck
    check ((resposta is null) = (respondida_em is null)
       and (resposta is null) = (correta is null))
);

create index if not exists desforra_questoes_desforra_idx
  on public.desforra_questoes (desforra_id, ordem);
create index if not exists desforra_questoes_questao_idx
  on public.desforra_questoes (questao_id);

-- Livro-razão de pontos ganha o tipo 'desforra'. Um único crédito por
-- usuário/dia, além da unicidade (user_id, tipo, referencia) já existente.
alter table public.pontos_eventos
  drop constraint if exists pontos_eventos_tipo_check;
alter table public.pontos_eventos
  add constraint pontos_eventos_tipo_check
  check (tipo in ('meta', 'sprint', 'desforra'));

create unique index if not exists pontos_eventos_desforra_dia_uidx
  on public.pontos_eventos (user_id, dia)
  where tipo = 'desforra';

-- ----------------------------------------------------------------------------
-- 2. RLS + privilégios (leitura só dos próprios registros; escrita via RPC)
-- ----------------------------------------------------------------------------

alter table public.concurso_tempos_prova enable row level security;
alter table public.desforras              enable row level security;
alter table public.desforra_questoes      enable row level security;

create policy "concurso_tempos_prova_select_auth" on public.concurso_tempos_prova
  for select to authenticated using (true);

create policy "desforras_select_proprio" on public.desforras
  for select to authenticated using (user_id = (select auth.uid()));

create policy "desforra_questoes_select_proprio" on public.desforra_questoes
  for select to authenticated
  using (exists (
    select 1 from public.desforras d
     where d.id = desforra_id and d.user_id = (select auth.uid())
  ));

revoke all on table
  public.concurso_tempos_prova, public.desforras, public.desforra_questoes
from public, anon, authenticated;

grant select on table
  public.concurso_tempos_prova, public.desforras, public.desforra_questoes
to authenticated;

-- ----------------------------------------------------------------------------
-- 3. Funções auxiliares internas
-- ----------------------------------------------------------------------------

-- Questão que pertence a uma Desforra de hoje ainda em andamento (prazo vivo).
create or replace function public.questao_em_desforra_andamento(
  p_uid uuid,
  p_questao_id uuid,
  p_dia date
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.desforra_questoes dq
      join public.desforras d on d.id = dq.desforra_id
     where d.user_id = p_uid
       and d.dia = p_dia
       and d.status = 'em_andamento'
       and d.expira_em > now()
       and dq.questao_id = p_questao_id
  );
$$;

-- Fecha uma Desforra em andamento (manual ou por expiração), creditando os
-- pontos uma única vez. p_manual=false só fecha se o prazo já venceu.
create or replace function public.fechar_desforra(
  p_uid uuid,
  p_desforra_id uuid,
  p_manual boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_desforra      public.desforras;
  v_total         integer;
  v_respondidas   integer;
  v_acertos       integer;
  v_expirou       boolean;
  v_todas         boolean;
  v_pontos        integer;
  c_pontos_acerto constant integer := 6;
begin
  select * into v_desforra
    from public.desforras d
   where d.id = p_desforra_id
     and d.user_id = p_uid
   for update;

  if not found then
    raise exception 'Desforra não encontrada.' using errcode = 'P0002';
  end if;

  if v_desforra.status = 'finalizado' then
    return;
  end if;

  v_expirou := now() >= v_desforra.expira_em;
  if not p_manual and not v_expirou then
    return;
  end if;

  select count(*),
         count(*) filter (where dq.resposta is not null),
         count(*) filter (where dq.correta)
    into v_total, v_respondidas, v_acertos
    from public.desforra_questoes dq
   where dq.desforra_id = v_desforra.id;

  v_todas := (v_total > 0 and v_respondidas = v_total);
  v_pontos := v_acertos * c_pontos_acerto;

  insert into public.pontos_eventos (user_id, dia, tipo, pontos, referencia)
  values (p_uid, v_desforra.dia, 'desforra', v_pontos, v_desforra.id::text)
  on conflict (user_id, tipo, referencia) do nothing;

  update public.desforras
     set status = 'finalizado',
         finalizado_em = now(),
         encerrada_por_tempo = (v_expirou and not v_todas)
   where id = v_desforra.id;
end;
$$;

-- Fecha as Desforras vencidas do usuário (chamado nas leituras/RPCs; sem cron).
create or replace function public.fechar_desforras_expiradas(p_uid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  for v_id in
    select d.id
      from public.desforras d
     where d.user_id = p_uid
       and d.status = 'em_andamento'
       and d.expira_em <= now()
     for update
  loop
    perform public.fechar_desforra(p_uid, v_id, false);
  end loop;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. RPCs
-- ----------------------------------------------------------------------------

-- 4.1 Administração: define o tempo da prova por concurso (novo edital).
create or replace function public.admin_definir_tempo_prova(
  p_concurso_id uuid,
  p_duracao_total_min integer,
  p_questoes_objetivas integer,
  p_reserva_redacao_min integer,
  p_fonte_edital text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_seg integer;
  v_reg public.concurso_tempos_prova;
begin
  perform public.exigir_admin();

  if p_concurso_id is null
     or not exists (select 1 from public.concursos c where c.id = p_concurso_id) then
    raise exception 'Concurso inválido.' using errcode = '22023';
  end if;

  if p_duracao_total_min is null or p_duracao_total_min <= 0
     or p_questoes_objetivas is null or p_questoes_objetivas <= 0
     or p_reserva_redacao_min is null or p_reserva_redacao_min < 0
     or p_reserva_redacao_min >= p_duracao_total_min then
    raise exception 'Tempo de prova inválido.' using errcode = '22023';
  end if;

  v_seg := round(((p_duracao_total_min - p_reserva_redacao_min)::numeric * 60) / p_questoes_objetivas)::integer;
  if v_seg is null or v_seg <= 0 then
    raise exception 'Tempo por questão inválido.' using errcode = '22023';
  end if;

  insert into public.concurso_tempos_prova
    (concurso_id, duracao_total_min, questoes_objetivas, reserva_redacao_min,
     tempo_por_questao_seg, fonte_edital, atualizado_em)
  values
    (p_concurso_id, p_duracao_total_min, p_questoes_objetivas, p_reserva_redacao_min,
     v_seg, nullif(btrim(coalesce(p_fonte_edital, '')), ''), now())
  on conflict (concurso_id) do update
    set duracao_total_min = excluded.duracao_total_min,
        questoes_objetivas = excluded.questoes_objetivas,
        reserva_redacao_min = excluded.reserva_redacao_min,
        tempo_por_questao_seg = excluded.tempo_por_questao_seg,
        fonte_edital = excluded.fonte_edital,
        atualizado_em = now()
  returning * into v_reg;

  return jsonb_build_object(
    'concurso_id', v_reg.concurso_id,
    'duracao_total_min', v_reg.duracao_total_min,
    'questoes_objetivas', v_reg.questoes_objetivas,
    'reserva_redacao_min', v_reg.reserva_redacao_min,
    'tempo_por_questao_seg', v_reg.tempo_por_questao_seg,
    'fonte_edital', v_reg.fonte_edital,
    'atualizado_em', v_reg.atualizado_em
  );
end;
$$;

-- 4.2 Inicia (ou retoma) a Desforra do dia. Nunca devolve gabarito de questão
--     ainda não respondida.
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
          'gabarito', case when dq.resposta is not null then q.correta end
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

-- 4.3 Responde uma questão da Desforra do próprio usuário.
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
    'gabarito', v_q.correta
  );
end;
$$;

-- 4.4 Finaliza a Desforra (antecipada, ao responder tudo ou por expiração) e
--     devolve o resultado. Idempotente.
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
          'correta', dq.correta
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

create or replace function public.finalizar_desforra(p_desforra_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  perform public.fechar_desforra(v_uid, p_desforra_id, true);
  return public.resultado_desforra(p_desforra_id);
end;
$$;

-- 4.5 Caderno listar: acrescenta bloqueada_desforra (não revela gabarito).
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
        'gabarito', q.correta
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

-- 4.6 Caderno responder: bloqueado enquanto a questão estiver em Desforra em
--     andamento. Continua 0 ponto (o caderno comum não paga).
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
    'pontos', 0
  );
end;
$$;

-- 4.7 Resumo do usuário: mantém tudo da 004 e acrescenta desforra_hoje.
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
      select count(*) from public.simulado_questoes sq
        join public.simulados s on s.id = sq.simulado_id
       where s.user_id = v_uid and sq.resposta is not null
    ),
    'acertos', (
      select count(*) from public.simulado_questoes sq
        join public.simulados s on s.id = sq.simulado_id
       where s.user_id = v_uid and sq.correta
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
-- 5. Privilégios de execução
-- ----------------------------------------------------------------------------

revoke all on function public.questao_em_desforra_andamento(uuid, uuid, date) from public, anon, authenticated;
revoke all on function public.fechar_desforra(uuid, uuid, boolean) from public, anon, authenticated;
revoke all on function public.fechar_desforras_expiradas(uuid) from public, anon, authenticated;

revoke all on function public.admin_definir_tempo_prova(uuid, integer, integer, integer, text) from public, anon;
revoke all on function public.iniciar_desforra() from public, anon;
revoke all on function public.responder_desforra(uuid, text) from public, anon;
revoke all on function public.finalizar_desforra(uuid) from public, anon;
revoke all on function public.resultado_desforra(uuid) from public, anon;
revoke all on function public.caderno_listar() from public, anon;
revoke all on function public.caderno_responder(uuid, text) from public, anon;
revoke all on function public.resumo_usuario() from public, anon;

grant execute on function public.admin_definir_tempo_prova(uuid, integer, integer, integer, text) to authenticated;
grant execute on function public.iniciar_desforra() to authenticated;
grant execute on function public.responder_desforra(uuid, text) to authenticated;
grant execute on function public.finalizar_desforra(uuid) to authenticated;
grant execute on function public.resultado_desforra(uuid) to authenticated;
grant execute on function public.caderno_listar() to authenticated;
grant execute on function public.caderno_responder(uuid, text) to authenticated;
grant execute on function public.resumo_usuario() to authenticated;

commit;

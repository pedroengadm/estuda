-- ============================================================================
-- Estuda — Migração 004: meta diária, ofensiva com congelamento, sprint de 5
-- na matéria fraca e caderno de erros.
-- Rodar UMA vez, depois de 001, 002 e 003. Não altera esses arquivos.
--
-- Regras desta migração:
--   * Só questões publicadas (status = 'publicado') entram em simulado, sprint
--     e caderno (via public.questao_elegivel).
--   * Meta, pontos, bônus e congelamento são calculados somente no banco;
--     todas as gravações são idempotentes (chaves únicas + ON CONFLICT).
--   * Mudança de meta vale a partir do dia seguinte: o dia corrente usa o
--     retrato gravado em metas_dias; profiles.meta_diaria vale para os
--     próximos dias.
--   * Dia congelado mantém a ofensiva, mas não soma dia.
--   * Gabarito só é devolvido para questão já respondida.
-- ============================================================================
begin;

-- ----------------------------------------------------------------------------
-- 1. Coluna e tabelas novas
-- ----------------------------------------------------------------------------

alter table public.profiles
  add column if not exists meta_diaria smallint not null default 15
    check (meta_diaria between 5 and 100);
-- O grant de UPDATE continua só na coluna "nome" (001); meta_diaria só muda
-- pela RPC definir_meta_diaria.

-- Retrato da meta efetiva de cada dia (garante que a troca só vale no dia seguinte).
create table if not exists public.metas_dias (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  dia        date not null,
  meta       smallint not null check (meta between 5 and 100),
  criado_em  timestamptz not null default now(),
  primary key (user_id, dia)
);

create table if not exists public.sprints (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  concurso_id   uuid not null references public.concursos (id),
  dia           date not null,
  modo          text not null check (modo in ('materia_fraca', 'variado')),
  materia_id    uuid references public.materias (id),
  status        text not null default 'em_andamento'
                  check (status in ('em_andamento', 'finalizado')),
  total         smallint not null default 5 check (total > 0),
  iniciado_em   timestamptz not null default now(),
  finalizado_em timestamptz,
  unique (user_id, dia),
  constraint sprints_materia_modo_ck
    check ((modo = 'materia_fraca') = (materia_id is not null)),
  constraint sprints_finalizado_ck
    check ((status = 'finalizado') = (finalizado_em is not null))
);

create index if not exists sprints_user_dia_idx on public.sprints (user_id, dia desc);

create table if not exists public.sprint_questoes (
  id            uuid primary key default gen_random_uuid(),
  sprint_id     uuid not null references public.sprints (id) on delete cascade,
  questao_id    uuid not null references public.questoes (id),
  ordem         smallint not null check (ordem > 0),
  resposta      text check (resposta is null or resposta ~ '^[A-Z]$'),
  correta       boolean,
  respondida_em timestamptz,
  unique (sprint_id, ordem),
  unique (sprint_id, questao_id),
  constraint sprint_questoes_resposta_ck
    check ((resposta is null) = (respondida_em is null)
       and (resposta is null) = (correta is null))
);

create index if not exists sprint_questoes_sprint_idx on public.sprint_questoes (sprint_id, ordem);
create index if not exists sprint_questoes_questao_idx on public.sprint_questoes (questao_id);

create table if not exists public.caderno_erros (
  user_id        uuid not null references public.profiles (id) on delete cascade,
  questao_id     uuid not null references public.questoes (id) on delete cascade,
  adicionada_em  timestamptz not null default now(),
  ultimo_erro_em timestamptz not null default now(),
  total_erros    integer not null default 1 check (total_erros >= 1),
  primary key (user_id, questao_id)
);

create index if not exists caderno_erros_user_idx
  on public.caderno_erros (user_id, ultimo_erro_em desc);

create table if not exists public.caderno_tentativas (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  questao_id    uuid not null references public.questoes (id) on delete cascade,
  dia           date not null,
  resposta      text not null check (resposta ~ '^[A-Z]$'),
  correta       boolean not null,
  respondida_em timestamptz not null default now(),
  unique (user_id, questao_id, dia)
);

create index if not exists caderno_tentativas_user_dia_idx
  on public.caderno_tentativas (user_id, dia);

-- Livro-razão dos pontos novos (bônus de meta e acertos do sprint). Os pontos
-- do simulado continuam em public.pontuacoes.
create table if not exists public.pontos_eventos (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  dia         date not null,
  tipo        text not null check (tipo in ('meta', 'sprint')),
  pontos      integer not null check (pontos >= 0),
  referencia  text not null,
  criado_em   timestamptz not null default now(),
  unique (user_id, tipo, referencia)
);

create index if not exists pontos_eventos_user_dia_idx on public.pontos_eventos (user_id, dia);

-- Estado da ofensiva por usuário. dias_atual conta os dias fechados já
-- processados; o dia de hoje é somado apenas na leitura quando a meta foi batida.
create table if not exists public.ofensiva (
  user_id        uuid primary key references public.profiles (id) on delete cascade,
  dias_atual     integer not null default 0 check (dias_atual >= 0),
  recorde        integer not null default 0 check (recorde >= 0),
  congelamentos  smallint not null default 1 check (congelamentos between 0 and 2),
  processado_ate date not null,
  atualizado_em  timestamptz not null default now()
);

create table if not exists public.ofensiva_eventos (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  dia        date not null,
  tipo       text not null check (tipo in ('inicial', 'ganho', 'uso')),
  quantidade smallint not null default 1 check (quantidade > 0),
  criado_em  timestamptz not null default now(),
  primary key (user_id, dia, tipo)
);

-- ----------------------------------------------------------------------------
-- 2. RLS + privilégios (leitura só dos próprios registros; escrita via RPC)
-- ----------------------------------------------------------------------------

alter table public.metas_dias          enable row level security;
alter table public.sprints             enable row level security;
alter table public.sprint_questoes     enable row level security;
alter table public.caderno_erros       enable row level security;
alter table public.caderno_tentativas  enable row level security;
alter table public.pontos_eventos      enable row level security;
alter table public.ofensiva            enable row level security;
alter table public.ofensiva_eventos    enable row level security;

create policy "metas_dias_select_proprio" on public.metas_dias
  for select to authenticated using (user_id = (select auth.uid()));
create policy "sprints_select_proprio" on public.sprints
  for select to authenticated using (user_id = (select auth.uid()));
create policy "sprint_questoes_select_proprio" on public.sprint_questoes
  for select to authenticated
  using (exists (
    select 1 from public.sprints s
    where s.id = sprint_id and s.user_id = (select auth.uid())
  ));
create policy "caderno_erros_select_proprio" on public.caderno_erros
  for select to authenticated using (user_id = (select auth.uid()));
create policy "caderno_tentativas_select_proprio" on public.caderno_tentativas
  for select to authenticated using (user_id = (select auth.uid()));
create policy "pontos_eventos_select_proprio" on public.pontos_eventos
  for select to authenticated using (user_id = (select auth.uid()));
create policy "ofensiva_select_proprio" on public.ofensiva
  for select to authenticated using (user_id = (select auth.uid()));
create policy "ofensiva_eventos_select_proprio" on public.ofensiva_eventos
  for select to authenticated using (user_id = (select auth.uid()));

revoke all on table
  public.metas_dias, public.sprints, public.sprint_questoes,
  public.caderno_erros, public.caderno_tentativas, public.pontos_eventos,
  public.ofensiva, public.ofensiva_eventos
from public, anon, authenticated;

grant select on table
  public.metas_dias, public.sprints, public.sprint_questoes,
  public.caderno_erros, public.caderno_tentativas, public.pontos_eventos,
  public.ofensiva, public.ofensiva_eventos
to authenticated;

-- ----------------------------------------------------------------------------
-- 3. Funções auxiliares internas
-- ----------------------------------------------------------------------------

-- Questão publicada e elegível para o concurso (mesmo critério do sorteio).
create or replace function public.questao_elegivel(p_questao_id uuid, p_concurso_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.questoes q
     where q.id = p_questao_id
       and q.ativo
       and not q.anulada
       and q.status = 'publicado'
       and exists (select 1 from public.questao_concursos qc
                    where qc.questao_id = q.id and qc.concurso_id = p_concurso_id)
       and (select count(*) from public.alternativas a where a.questao_id = q.id) between 2 and 26
       and exists (select 1 from public.alternativas a
                    where a.questao_id = q.id and a.letra = q.correta)
  );
$$;

-- Questão já respondida pelo usuário no dia (simulado, sprint ou caderno).
create or replace function public.questao_respondida_no_dia(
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
      from public.simulado_questoes sq
      join public.simulados s on s.id = sq.simulado_id
     where s.user_id = p_uid and s.dia = p_dia
       and sq.questao_id = p_questao_id and sq.resposta is not null
  ) or exists (
    select 1
      from public.sprint_questoes sq
      join public.sprints s on s.id = sq.sprint_id
     where s.user_id = p_uid and s.dia = p_dia
       and sq.questao_id = p_questao_id and sq.resposta is not null
  ) or exists (
    select 1
      from public.caderno_tentativas ct
     where ct.user_id = p_uid and ct.questao_id = p_questao_id and ct.dia = p_dia
  );
$$;

-- Questões distintas respondidas pelo usuário no dia (todas as atividades).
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
    ) x;
$$;

-- Garante o retrato da meta do dia (o primeiro contato do dia congela o valor).
create or replace function public.garantir_meta_do_dia(p_uid uuid, p_dia date)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.metas_dias (user_id, dia, meta)
  select p_uid, p_dia, p.meta_diaria
    from public.profiles p
   where p.id = p_uid
  on conflict (user_id, dia) do nothing;
$$;

create or replace function public.adicionar_erro_caderno(p_uid uuid, p_questao_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.caderno_erros (user_id, questao_id, adicionada_em, ultimo_erro_em, total_erros)
  values (p_uid, p_questao_id, now(), now(), 1)
  on conflict (user_id, questao_id) do update
    set ultimo_erro_em = now(),
        total_erros = public.caderno_erros.total_erros + 1;
$$;

-- Processa os dias fechados da ofensiva (sem cron): quem deve congelar, zera
-- ou soma. Repetir a chamada não muda nada (processado_ate avança e os eventos
-- são únicos por dia/tipo).
create or replace function public.atualizar_ofensiva(p_uid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hoje      date := public.dia_atual();
  v_reg       public.ofensiva;
  v_dia       date;
  v_dia_meta  boolean;
  v_exibida   integer;
  v_inseriu   integer;
begin
  select * into v_reg from public.ofensiva o where o.user_id = p_uid for update;
  if not found then
    insert into public.ofensiva (user_id, processado_ate)
    values (p_uid, v_hoje - 1)
    on conflict (user_id) do nothing;
    select * into v_reg from public.ofensiva o where o.user_id = p_uid for update;
  end if;

  if v_reg.processado_ate < v_hoje - 1 then
    v_dia := v_reg.processado_ate + 1;
    while v_dia <= v_hoje - 1 loop
      v_dia_meta := exists (
        select 1 from public.pontos_eventos pe
         where pe.user_id = p_uid and pe.tipo = 'meta' and pe.referencia = v_dia::text
      );

      if v_dia_meta then
        v_reg.dias_atual := v_reg.dias_atual + 1;

        -- Ganha 1 congelamento a cada 7 dias consecutivos (teto 2).
        if v_reg.dias_atual % 7 = 0 and v_reg.congelamentos < 2 then
          v_inseriu := null;
          insert into public.ofensiva_eventos (user_id, dia, tipo, quantidade)
          values (p_uid, v_dia, 'ganho', 1)
          on conflict (user_id, dia, tipo) do nothing
          returning 1 into v_inseriu;
          if v_inseriu is not null then
            v_reg.congelamentos := v_reg.congelamentos + 1;
          end if;
        end if;

        if v_reg.dias_atual > v_reg.recorde then
          v_reg.recorde := v_reg.dias_atual;
        end if;
      elsif v_reg.dias_atual > 0 and v_reg.congelamentos > 0 then
        -- Dia congelado: mantém a ofensiva, mas não soma dia.
        v_inseriu := null;
        insert into public.ofensiva_eventos (user_id, dia, tipo, quantidade)
        values (p_uid, v_dia, 'uso', 1)
        on conflict (user_id, dia, tipo) do nothing
        returning 1 into v_inseriu;
        if v_inseriu is not null then
          v_reg.congelamentos := v_reg.congelamentos - 1;
        end if;
      elsif v_reg.dias_atual > 0 then
        v_reg.dias_atual := 0;
      end if;

      v_dia := v_dia + 1;
    end loop;
    v_reg.processado_ate := v_hoje - 1;
  end if;

  v_exibida := v_reg.dias_atual + case when exists (
    select 1 from public.pontos_eventos pe
     where pe.user_id = p_uid and pe.tipo = 'meta' and pe.referencia = v_hoje::text
  ) then 1 else 0 end;

  if v_exibida > v_reg.recorde then
    v_reg.recorde := v_exibida;
  end if;

  -- Se o dia de hoje acabou de fechar um múltiplo de 7, credita na hora;
  -- ao fechar o dia, o evento único impede creditar de novo.
  if exists (
    select 1 from public.pontos_eventos pe
     where pe.user_id = p_uid and pe.tipo = 'meta' and pe.referencia = v_hoje::text
  ) and (v_reg.dias_atual + 1) % 7 = 0 and v_reg.congelamentos < 2 then
    v_inseriu := null;
    insert into public.ofensiva_eventos (user_id, dia, tipo, quantidade)
    values (p_uid, v_hoje, 'ganho', 1)
    on conflict (user_id, dia, tipo) do nothing
    returning 1 into v_inseriu;
    if v_inseriu is not null then
      v_reg.congelamentos := v_reg.congelamentos + 1;
    end if;
  end if;

  update public.ofensiva
     set dias_atual = v_reg.dias_atual,
         recorde = v_reg.recorde,
         congelamentos = v_reg.congelamentos,
         processado_ate = v_reg.processado_ate,
         atualizado_em = now()
   where user_id = p_uid;
end;
$$;

-- Verifica a meta do dia, grava o bônus (+20) uma única vez e atualiza a ofensiva.
create or replace function public.verificar_meta(p_uid uuid, p_dia date)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_respondidas integer;
  v_meta        smallint;
begin
  if p_uid is null or p_dia is null then
    return false;
  end if;

  perform public.garantir_meta_do_dia(p_uid, p_dia);
  v_respondidas := public.contar_respondidas_dia(p_uid, p_dia);

  select md.meta into v_meta
    from public.metas_dias md
   where md.user_id = p_uid and md.dia = p_dia;

  if v_meta is not null and v_respondidas >= v_meta then
    insert into public.pontos_eventos (user_id, dia, tipo, pontos, referencia)
    values (p_uid, p_dia, 'meta', 20, p_dia::text)
    on conflict (user_id, tipo, referencia) do nothing;
  end if;

  perform public.atualizar_ofensiva(p_uid);

  return exists (
    select 1 from public.pontos_eventos pe
     where pe.user_id = p_uid and pe.tipo = 'meta' and pe.referencia = p_dia::text
  );
end;
$$;

-- Matéria fraca: menor aproveitamento em simulado + sprint (mínimo 5
-- respondidas e 5 questões disponíveis hoje). Retorna NULL quando não há
-- histórico suficiente -> o sprint sorteará matérias variadas.
create or replace function public.escolher_materia_fraca(
  p_uid uuid,
  p_concurso_id uuid,
  p_dia date
)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.id
    from public.materias m
    join (
      select q.materia_id,
             count(*)::integer as total,
             (count(*) filter (where r.correta))::integer as acertos
        from (
          select sq.questao_id, sq.correta
            from public.simulado_questoes sq
            join public.simulados s on s.id = sq.simulado_id
           where s.user_id = p_uid and sq.resposta is not null
          union all
          select sq.questao_id, sq.correta
            from public.sprint_questoes sq
            join public.sprints s on s.id = sq.sprint_id
           where s.user_id = p_uid and sq.resposta is not null
        ) r
        join public.questoes q on q.id = r.questao_id
       where q.status = 'publicado' and q.ativo and not q.anulada
       group by q.materia_id
      having count(*) >= 5
    ) d on d.materia_id = m.id
   where (
      select count(*)
        from public.questoes q
       where q.materia_id = m.id
         and public.questao_elegivel(q.id, p_concurso_id)
         and not public.questao_respondida_no_dia(p_uid, q.id, p_dia)
         and not exists (
           select 1
             from public.simulado_questoes sq
             join public.simulados s on s.id = sq.simulado_id
            where s.user_id = p_uid and s.dia = p_dia and sq.questao_id = q.id
         )
     ) >= 5
   order by (d.acertos::numeric / d.total) asc,
            (d.total - d.acertos) desc,
            d.total asc,
            m.ordem asc,
            m.nome asc
   limit 1;
$$;

-- Cria a ofensiva para usuários novos (1 congelamento inicial).
create or replace function public.criar_ofensiva()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hoje date := public.dia_atual();
begin
  insert into public.ofensiva (user_id, processado_ate)
  values (new.id, v_hoje - 1)
  on conflict (user_id) do nothing;

  insert into public.ofensiva_eventos (user_id, dia, tipo, quantidade)
  values (new.id, v_hoje, 'inicial', 1)
  on conflict (user_id, dia, tipo) do nothing;

  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. Backfill dos dados existentes (antes de ligar o trigger de novos perfis)
-- ----------------------------------------------------------------------------

-- 4.1 Caderno: todas as respostas erradas já existentes (só questões publicadas).
insert into public.caderno_erros (user_id, questao_id, adicionada_em, ultimo_erro_em, total_erros)
select s.user_id,
       sq.questao_id,
       min(coalesce(sq.respondida_em, now())),
       max(coalesce(sq.respondida_em, now())),
       count(*)::integer
  from public.simulado_questoes sq
  join public.simulados s on s.id = sq.simulado_id
  join public.questoes q on q.id = sq.questao_id
 where sq.correta = false
   and q.status = 'publicado'
   and q.ativo
   and not q.anulada
 group by s.user_id, sq.questao_id
on conflict (user_id, questao_id) do nothing;

-- 4.2 Histórico legado: dia com simulado finalizado conta como meta batida,
-- sem pontos retroativos.
insert into public.pontos_eventos (user_id, dia, tipo, pontos, referencia)
select distinct s.user_id, s.dia, 'meta', 0, s.dia::text
  from public.simulados s
 where s.status = 'finalizado'
on conflict (user_id, tipo, referencia) do nothing;

-- 4.3 Ofensiva dos perfis existentes: preserva a sequência legada (regra antiga
-- de simulado finalizado), começa com 1 congelamento e já processou até ontem.
insert into public.ofensiva (user_id, dias_atual, recorde, congelamentos, processado_ate)
select p.id,
       greatest(
         public.calcular_sequencia(p.id) - case when exists (
           select 1 from public.pontos_eventos pe
            where pe.user_id = p.id and pe.tipo = 'meta'
              and pe.referencia = public.dia_atual()::text
         ) then 1 else 0 end,
         0
       ),
       public.calcular_sequencia(p.id),
       1,
       public.dia_atual() - 1
  from public.profiles p
on conflict (user_id) do nothing;

insert into public.ofensiva_eventos (user_id, dia, tipo, quantidade)
select p.id, public.dia_atual(), 'inicial', 1
  from public.profiles p
on conflict (user_id, dia, tipo) do nothing;

create trigger on_profile_created_ofensiva
  after insert on public.profiles
  for each row execute function public.criar_ofensiva();

-- ----------------------------------------------------------------------------
-- 5. RPCs do simulado (redefinida), da meta, do sprint e do caderno
-- ----------------------------------------------------------------------------

-- 5.1 Responder questão do simulado: mesmo corpo da 001 + caderno + meta.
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
    'gabarito', v_q.correta
  );
end;
$$;

-- 5.2 Meta diária: a nova meta só vale a partir do dia seguinte.
create or replace function public.definir_meta_diaria(p_meta integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid  uuid := auth.uid();
  v_dia  date := public.dia_atual();
  v_hoje smallint;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  if p_meta is null or p_meta < 5 or p_meta > 100 then
    raise exception 'A meta diária deve estar entre 5 e 100 questões.' using errcode = '22023';
  end if;

  if not exists (select 1 from public.profiles p where p.id = v_uid) then
    raise exception 'Perfil não encontrado.' using errcode = 'P0002';
  end if;

  -- Garante o retrato de hoje com o valor antigo antes de mudar a configuração.
  perform public.garantir_meta_do_dia(v_uid, v_dia);

  update public.profiles p set meta_diaria = p_meta where p.id = v_uid;

  select md.meta into v_hoje
    from public.metas_dias md
   where md.user_id = v_uid and md.dia = v_dia;

  return jsonb_build_object(
    'meta_diaria', p_meta,
    'meta_hoje', v_hoje,
    'aplica_em', v_dia + 1
  );
end;
$$;

-- 5.3 Iniciar (ou retomar) o sprint do dia. Sem histórico suficiente, sorteia
-- matérias variadas; com histórico, 5 questões da matéria fraca. Só questões
-- publicadas e nunca repete questão já respondida hoje nem a do simulado de hoje.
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
          'gabarito', case when sq.resposta is not null then q.correta end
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

-- 5.4 Responder questão do sprint do dia.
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
    'gabarito', v_q.correta
  );
end;
$$;

-- 5.5 Finalizar o sprint (idempotente): 10 pontos por acerto, evento único.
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
          'correta', sq.correta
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

-- 5.6 Caderno de erros: lista só questões publicadas e nunca revela gabarito
-- antes da tentativa do dia.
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

-- 5.7 Refazer questão do caderno: 1 tentativa por questão/dia, sem pontos na
-- Fase 2 (conta para a meta). Gabarito só depois da resposta.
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

-- 5.8 Resumo do usuário: mantém os campos atuais e acrescenta meta, ofensiva,
-- sprint de hoje e caderno. Volatile porque atualiza a ofensiva e a meta.
create or replace function public.resumo_usuario()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid         uuid := auth.uid();
  v_dia         date := public.dia_atual();
  v_meta_config smallint;
  v_meta_hoje   smallint;
  v_respondidas integer;
  v_batida      boolean;
  v_dias        integer;
  v_recorde     integer;
  v_cong        smallint;
  v_congelou    boolean;
  v_res         jsonb;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select p.meta_diaria into v_meta_config
    from public.profiles p where p.id = v_uid;

  if not found then
    raise exception 'Perfil não encontrado.' using errcode = 'P0002';
  end if;

  perform public.garantir_meta_do_dia(v_uid, v_dia);
  perform public.verificar_meta(v_uid, v_dia);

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
           and public.questao_elegivel(q.id, p.concurso_id)
      ),
      'refeitas_hoje', (
        select count(*)::integer
          from public.caderno_tentativas ct
         where ct.user_id = v_uid and ct.dia = v_dia
      )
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
-- 6. Privilégios de execução
-- ----------------------------------------------------------------------------

revoke all on function public.questao_elegivel(uuid, uuid) from public, anon, authenticated;
revoke all on function public.questao_respondida_no_dia(uuid, uuid, date) from public, anon, authenticated;
revoke all on function public.contar_respondidas_dia(uuid, date) from public, anon, authenticated;
revoke all on function public.garantir_meta_do_dia(uuid, date) from public, anon, authenticated;
revoke all on function public.adicionar_erro_caderno(uuid, uuid) from public, anon, authenticated;
revoke all on function public.atualizar_ofensiva(uuid) from public, anon, authenticated;
revoke all on function public.verificar_meta(uuid, date) from public, anon, authenticated;
revoke all on function public.escolher_materia_fraca(uuid, uuid, date) from public, anon, authenticated;
revoke all on function public.criar_ofensiva() from public, anon, authenticated;

revoke all on function public.responder_questao(uuid, text) from public, anon;
revoke all on function public.definir_meta_diaria(integer) from public, anon;
revoke all on function public.iniciar_sprint() from public, anon;
revoke all on function public.responder_sprint(uuid, text) from public, anon;
revoke all on function public.finalizar_sprint(uuid) from public, anon;
revoke all on function public.caderno_listar() from public, anon;
revoke all on function public.caderno_responder(uuid, text) from public, anon;
revoke all on function public.resumo_usuario() from public, anon;

grant execute on function public.responder_questao(uuid, text) to authenticated;
grant execute on function public.definir_meta_diaria(integer) to authenticated;
grant execute on function public.iniciar_sprint() to authenticated;
grant execute on function public.responder_sprint(uuid, text) to authenticated;
grant execute on function public.finalizar_sprint(uuid) to authenticated;
grant execute on function public.caderno_listar() to authenticated;
grant execute on function public.caderno_responder(uuid, text) to authenticated;
grant execute on function public.resumo_usuario() to authenticated;

commit;

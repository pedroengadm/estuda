-- ============================================================================
-- Estuda — Esquema v1 (28/12/2026)
--
-- Regras estruturais:
--   * Vários concursos: concursos > cargos; questões podem pertencer a vários
--     concursos (questao_concursos); usuário e simulado ficam ligados a um
--     concurso + cargo.
--   * Questões com texto de apoio, imagem, número original, origem (link),
--     tipo de gabarito (preliminar/definitivo), anulada e N alternativas
--     (tabela alternativas — não há limite fixo em cinco).
--   * O cliente (role authenticated) NÃO escreve em nenhuma tabela de dados
--     de usuário (simulados, simulado_questoes, pontuacoes) nem no banco de
--     questões: só lê os próprios dados. Toda gravação passa pelas funções
--     SECURITY DEFINER abaixo, que validam auth.uid().
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Catálogo
-- ----------------------------------------------------------------------------

create table public.concursos (
  id        uuid primary key default gen_random_uuid(),
  slug      text not null unique,
  nome      text not null,
  uf        text check (uf is null or char_length(uf) = 2),
  ativo     boolean not null default true,
  criado_em timestamptz not null default now()
);

create table public.cargos (
  id          uuid primary key default gen_random_uuid(),
  concurso_id uuid not null references public.concursos (id) on delete cascade,
  slug        text not null,
  nome        text not null,
  ativo       boolean not null default true,
  criado_em   timestamptz not null default now(),
  unique (concurso_id, slug),
  constraint cargos_id_concurso_unique unique (id, concurso_id)
);

create table public.materias (
  id        uuid primary key default gen_random_uuid(),
  slug      text not null unique,
  nome      text not null,
  ordem     integer not null default 0,
  criado_em timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 2. Questões e alternativas
-- ----------------------------------------------------------------------------

create table public.questoes (
  id            uuid primary key default gen_random_uuid(),
  materia_id    uuid not null references public.materias (id),
  assunto       text not null,
  banca         text not null,
  ano           integer not null check (ano between 1900 and 2100),
  numero        integer check (numero is null or numero > 0), -- nº original na prova
  enunciado     text not null check (char_length(btrim(enunciado)) > 0),
  texto_apoio   text,               -- texto de apoio compartilhado (opcional)
  imagem_url    text,               -- URL da imagem da questão (opcional)
  origem_url    text,               -- link da prova/fonte (opcional; nulo em questões de teste)
  gabarito_tipo text not null default 'definitivo'
                  check (gabarito_tipo in ('preliminar', 'definitivo')),
  -- Gabarito vigente: letra da alternativa correta, ou NULL quando anulada.
  correta       text check (correta is null or correta ~ '^[A-Z]$'),
  anulada       boolean not null default false,
  is_teste      boolean not null default false,
  ativo         boolean not null default true,
  criado_em     timestamptz not null default now(),
  constraint questoes_gabarito_anulada_ck
    check ((anulada and correta is null) or (not anulada and correta is not null))
);

create table public.alternativas (
  id         uuid primary key default gen_random_uuid(),
  questao_id uuid not null references public.questoes (id) on delete cascade,
  ordem      smallint not null check (ordem between 1 and 26),
  letra      text not null check (letra ~ '^[A-Z]$'),
  texto      text not null check (char_length(btrim(texto)) > 0),
  unique (questao_id, ordem),
  unique (questao_id, letra)
);

create index alternativas_questao_idx on public.alternativas (questao_id);
create index questoes_materia_idx on public.questoes (materia_id);

-- A letra correta precisa existir entre as alternativas da própria questão.
-- Deferida para permitir inserir a questão e suas alternativas na mesma transação.
alter table public.questoes
  add constraint questoes_correta_alternativa_fk
  foreign key (id, correta) references public.alternativas (questao_id, letra)
  deferrable initially deferred;

-- Validação de integridade da questão (2 a 26 alternativas; gabarito existente
-- quando não anulada). Dispara ao final da transação.
create or replace function public.validar_questao()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_questao_id uuid;
  v_anulada    boolean;
  v_correta    text;
  v_total      integer;
  v_tem_correta boolean;
begin
  if tg_table_name = 'questoes' then
    if tg_op = 'DELETE' then
      return null;
    end if;
    v_questao_id := new.id;
  else
    if tg_op = 'DELETE' then
      v_questao_id := old.questao_id;
    else
      v_questao_id := new.questao_id;
    end if;
  end if;

  select q.anulada, q.correta
    into v_anulada, v_correta
    from public.questoes q
   where q.id = v_questao_id;

  -- Questão removida (inclusive cascata): nada a validar.
  if not found then
    return null;
  end if;

  select count(*), coalesce(bool_or(a.letra = v_correta), false)
    into v_total, v_tem_correta
    from public.alternativas a
   where a.questao_id = v_questao_id;

  if v_total < 2 then
    raise exception 'A questão % precisa ter ao menos 2 alternativas (tem %).', v_questao_id, v_total;
  end if;

  if not v_anulada then
    if v_correta is null then
      raise exception 'A questão % não está anulada, mas está sem gabarito (correta).', v_questao_id;
    end if;
    if not v_tem_correta then
      raise exception 'A questão % tem gabarito "%" que não existe entre suas alternativas.', v_questao_id, v_correta;
    end if;
  end if;

  return null;
end;
$$;

create constraint trigger trg_questoes_validar_ins
  after insert on public.questoes
  deferrable initially deferred
  for each row execute function public.validar_questao();

create constraint trigger trg_questoes_validar_upd
  after update on public.questoes
  deferrable initially deferred
  for each row execute function public.validar_questao();

create constraint trigger trg_alternativas_validar_ins
  after insert on public.alternativas
  deferrable initially deferred
  for each row execute function public.validar_questao();

create constraint trigger trg_alternativas_validar_upd
  after update on public.alternativas
  deferrable initially deferred
  for each row execute function public.validar_questao();

create constraint trigger trg_alternativas_validar_del
  after delete on public.alternativas
  deferrable initially deferred
  for each row execute function public.validar_questao();

-- Uma questão pode pertencer a vários concursos.
create table public.questao_concursos (
  questao_id  uuid not null references public.questoes (id) on delete cascade,
  concurso_id uuid not null references public.concursos (id) on delete cascade,
  primary key (questao_id, concurso_id)
);

create index questao_concursos_concurso_idx on public.questao_concursos (concurso_id);

-- ----------------------------------------------------------------------------
-- 3. Usuários, simulados, respostas e pontos
-- ----------------------------------------------------------------------------

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  nome        text not null check (char_length(btrim(nome)) between 1 and 80),
  concurso_id uuid not null references public.concursos (id),
  cargo_id    uuid not null,
  criado_em   timestamptz not null default now(),
  foreign key (cargo_id, concurso_id) references public.cargos (id, concurso_id)
);

create index profiles_concurso_idx on public.profiles (concurso_id);
create index profiles_cargo_idx on public.profiles (cargo_id);

create table public.simulados (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  concurso_id   uuid not null references public.concursos (id),
  cargo_id      uuid not null,
  dia           date not null,
  status        text not null default 'em_andamento'
                  check (status in ('em_andamento', 'finalizado')),
  total         smallint not null check (total > 0),
  iniciado_em   timestamptz not null default now(),
  finalizado_em timestamptz,
  unique (user_id, dia),
  foreign key (cargo_id, concurso_id) references public.cargos (id, concurso_id),
  constraint simulados_finalizado_ck
    check ((status = 'finalizado') = (finalizado_em is not null))
);

create index simulados_user_dia_idx on public.simulados (user_id, dia desc);

-- Questões sorteadas para o simulado + resposta do usuário (correção na hora).
create table public.simulado_questoes (
  id            uuid primary key default gen_random_uuid(),
  simulado_id   uuid not null references public.simulados (id) on delete cascade,
  questao_id    uuid not null references public.questoes (id),
  ordem         smallint not null check (ordem > 0),
  resposta      text check (resposta is null or resposta ~ '^[A-Z]$'),
  correta       boolean,
  respondida_em timestamptz,
  unique (simulado_id, ordem),
  unique (simulado_id, questao_id),
  constraint simulado_questoes_resposta_ck
    check ((resposta is null) = (respondida_em is null)
       and (resposta is null) = (correta is null))
);

create index simulado_questoes_simulado_idx on public.simulado_questoes (simulado_id, ordem);
create index simulado_questoes_questao_idx on public.simulado_questoes (questao_id);

-- Livro-razão de pontos: uma linha por simulado finalizado.
create table public.pontuacoes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  simulado_id uuid not null unique references public.simulados (id) on delete cascade,
  pontos      integer not null check (pontos >= 0),
  acertos     smallint not null check (acertos >= 0),
  total       smallint not null check (total > 0),
  criado_em   timestamptz not null default now(),
  constraint pontuacoes_acertos_ck check (acertos <= total)
);

create index pontuacoes_user_idx on public.pontuacoes (user_id);

-- ----------------------------------------------------------------------------
-- 4. Row Level Security + privilégios
--    authenticated: SOMENTE SELECT nos próprios dados (e UPDATE só de nome).
--    Nenhum INSERT/UPDATE/DELETE direto em simulados, respostas ou pontos.
-- ----------------------------------------------------------------------------

alter table public.concursos          enable row level security;
alter table public.cargos             enable row level security;
alter table public.materias           enable row level security;
alter table public.questoes           enable row level security;
alter table public.alternativas       enable row level security;
alter table public.questao_concursos  enable row level security;
alter table public.profiles           enable row level security;
alter table public.simulados          enable row level security;
alter table public.simulado_questoes  enable row level security;
alter table public.pontuacoes         enable row level security;

-- Catálogo: leitura pública (inclusive anônimo, para a tela de cadastro).
create policy "catalogo_select_publico" on public.concursos
  for select to anon, authenticated using (true);
create policy "catalogo_select_publico" on public.cargos
  for select to anon, authenticated using (true);
create policy "catalogo_select_publico" on public.materias
  for select to anon, authenticated using (true);

-- Perfil: cada um lê e edita (apenas o nome, via grant de coluna) o próprio.
create policy "perfil_select_proprio" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "perfil_update_proprio" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Simulados, respostas e pontos: leitura apenas dos próprios registros.
create policy "simulado_select_proprio" on public.simulados
  for select to authenticated using (user_id = (select auth.uid()));

create policy "simulado_questoes_select_proprio" on public.simulado_questoes
  for select to authenticated
  using (exists (
    select 1 from public.simulados s
    where s.id = simulado_id and s.user_id = (select auth.uid())
  ));

create policy "pontuacoes_select_proprio" on public.pontuacoes
  for select to authenticated using (user_id = (select auth.uid()));

-- Questões, alternativas e vínculos não têm policy: acesso somente via RPC.

-- Privilégios: parte do zero em todas as tabelas do app.
revoke all on table
  public.concursos, public.cargos, public.materias,
  public.questoes, public.alternativas, public.questao_concursos,
  public.profiles, public.simulados, public.simulado_questoes, public.pontuacoes
from public, anon, authenticated;

-- Leitura pública do catálogo.
grant select on table public.concursos, public.cargos, public.materias to anon, authenticated;

-- Leitura dos próprios dados (filtrada por RLS).
grant select on table
  public.profiles, public.simulados, public.simulado_questoes, public.pontuacoes
to authenticated;

-- O usuário só pode alterar o próprio nome (coluna), nunca concurso/cargo.
grant update (nome) on table public.profiles to authenticated;

revoke create on schema public from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5. Funções auxiliares
-- ----------------------------------------------------------------------------

-- "Hoje" no fuso da Bahia (horário de Brasília).
create or replace function public.dia_atual()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'America/Bahia')::date;
$$;

-- Sequência: dias consecutivos com simulado finalizado, terminando hoje ou
-- ontem (se o último foi ontem, a sequência segue viva até o fim de hoje).
create or replace function public.calcular_sequencia(p_user_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  with dias as (
    select distinct s.dia
      from public.simulados s
     where s.user_id = p_user_id
       and s.status = 'finalizado'
  ),
  numerado as (
    select d.dia, (row_number() over (order by d.dia desc))::integer as pos
      from dias d
  ),
  ancora as (
    select max(d.dia) as ultimo from dias d
  ),
  corrente as (
    select count(*)::integer as total
      from numerado n, ancora a
     where n.dia <= a.ultimo
       and (a.ultimo - n.dia) = (n.pos - 1)
  )
  select case
    when (select ultimo from ancora) is null then 0
    when (select ultimo from ancora) < public.dia_atual() - 1 then 0
    else (select total from corrente)
  end;
$$;

-- ----------------------------------------------------------------------------
-- 6. Criação automática do perfil no cadastro (auth.users -> profiles)
-- ----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nome       text;
  v_concurso_id uuid;
  v_cargo_id   uuid;
begin
  v_nome := left(
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'nome'), ''),
      split_part(coalesce(new.email, 'estudante'), '@', 1)
    ),
    80
  );

  begin
    v_concurso_id := nullif(new.raw_user_meta_data ->> 'concurso_id', '')::uuid;
  exception when others then
    v_concurso_id := null;
  end;

  if v_concurso_id is null then
    select c.id into v_concurso_id
      from public.concursos c
     where c.slug = 'pm-ba' and c.ativo;
  end if;

  if v_concurso_id is null
     or not exists (select 1 from public.concursos c where c.id = v_concurso_id and c.ativo) then
    raise exception 'Concurso inválido ou não configurado.' using errcode = '22023';
  end if;

  begin
    v_cargo_id := nullif(new.raw_user_meta_data ->> 'cargo_id', '')::uuid;
  exception when others then
    v_cargo_id := null;
  end;

  if v_cargo_id is null then
    select ca.id into v_cargo_id
      from public.cargos ca
     where ca.concurso_id = v_concurso_id and ca.ativo
     order by (ca.slug = 'soldado') desc, ca.nome
     limit 1;
  end if;

  if v_cargo_id is null
     or not exists (
       select 1 from public.cargos ca
        where ca.id = v_cargo_id and ca.concurso_id = v_concurso_id and ca.ativo
     ) then
    raise exception 'Cargo inválido para o concurso informado.' using errcode = '22023';
  end if;

  insert into public.profiles (id, nome, concurso_id, cargo_id)
  values (new.id, v_nome, v_concurso_id, v_cargo_id);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 7. Funções do simulado (únicas portas de escrita)
-- ----------------------------------------------------------------------------

-- 7.1 Inicia (ou retoma) o simulado do dia: 10 questões sorteadas do concurso
--     do usuário, equilibrando por matéria. Nunca devolve o gabarito de
--     questão ainda não respondida.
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

  select p.concurso_id, p.cargo_id
    into v_concurso_id, v_cargo_id
    from public.profiles p
   where p.id = v_uid;

  if not found then
    raise exception 'Perfil não encontrado.' using errcode = 'P0002';
  end if;

  select * into v_simulado
    from public.simulados s
   where s.user_id = v_uid and s.dia = v_dia;

  if not found then
    begin
      insert into public.simulados (user_id, concurso_id, cargo_id, dia, total)
      values (v_uid, v_concurso_id, v_cargo_id, v_dia, c_total)
      returning * into v_simulado;
    exception when unique_violation then
      select * into v_simulado
        from public.simulados s
       where s.user_id = v_uid and s.dia = v_dia;
    end;
  end if;

  if not exists (select 1 from public.simulado_questoes sq where sq.simulado_id = v_simulado.id) then
    with base as (
      select q.id,
             row_number() over (partition by q.materia_id order by random()) as rn
        from public.questoes q
       where q.ativo
         and not q.anulada
         and exists (
           select 1 from public.questao_concursos qc
            where qc.questao_id = q.id and qc.concurso_id = v_simulado.concurso_id
         )
         and (select count(*) from public.alternativas a where a.questao_id = q.id) between 2 and 26
         and exists (
           select 1 from public.alternativas a
            where a.questao_id = q.id and a.letra = q.correta
         )
    ),
    top as (
      select b.id, b.rn, random() as desempate
        from base b
       order by b.rn, random()
       limit c_total
    )
    insert into public.simulado_questoes (simulado_id, questao_id, ordem)
    select v_simulado.id, t.id, (row_number() over (order by t.rn, t.desempate))::smallint
      from top t;

    select count(*) into v_qtd
      from public.simulado_questoes sq
     where sq.simulado_id = v_simulado.id;

    if v_qtd < c_total then
      raise exception 'Não há questões ativas suficientes para montar o simulado (encontradas % de %).',
        v_qtd, c_total using errcode = 'P0001';
    end if;
  end if;

  select jsonb_build_object(
    'simulado', jsonb_build_object(
      'id', v_simulado.id,
      'dia', v_simulado.dia,
      'status', v_simulado.status,
      'total', v_simulado.total,
      'iniciado_em', v_simulado.iniciado_em,
      'finalizado_em', v_simulado.finalizado_em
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
        from public.simulado_questoes sq
        join public.questoes q on q.id = sq.questao_id
        join public.materias m on m.id = q.materia_id
       where sq.simulado_id = v_simulado.id
    ), '[]'::jsonb)
  )
  into v_res;

  return v_res;
end;
$$;

-- 7.2 Responde uma questão do simulado do próprio usuário e corrige na hora.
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

  return jsonb_build_object(
    'questao', v_sq.id,
    'resposta', v_resposta,
    'correta', v_acertou,
    'gabarito', v_q.correta
  );
end;
$$;

-- 7.3 Finaliza o simulado do próprio usuário, registra a pontuação (10 pontos
--     por acerto) e devolve o resultado completo. Idempotente: chamar de novo
--     devolve o mesmo resultado sem duplicar pontos.
create or replace function public.finalizar_simulado(p_simulado_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid         uuid := auth.uid();
  v_sim         public.simulados;
  v_total       integer;
  v_respondidas integer;
  v_acertos     integer;
  v_pontos      integer;
  c_pontos_por_acerto constant integer := 10;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select * into v_sim
    from public.simulados s
   where s.id = p_simulado_id
   for update;

  if not found or v_sim.user_id <> v_uid then
    raise exception 'Simulado não encontrado.' using errcode = 'P0002';
  end if;

  if v_sim.status = 'em_andamento' then
    select count(*),
           count(*) filter (where sq.resposta is not null),
           count(*) filter (where sq.correta)
      into v_total, v_respondidas, v_acertos
      from public.simulado_questoes sq
     where sq.simulado_id = v_sim.id;

    if v_total = 0 or v_respondidas < v_total then
      raise exception 'Ainda há questões sem resposta.' using errcode = 'P0001';
    end if;

    v_pontos := v_acertos * c_pontos_por_acerto;

    insert into public.pontuacoes (user_id, simulado_id, pontos, acertos, total)
    values (v_uid, v_sim.id, v_pontos, v_acertos, v_total)
    on conflict (simulado_id) do nothing;

    update public.simulados
       set status = 'finalizado',
           finalizado_em = now()
     where id = v_sim.id;
  end if;

  return public.resultado_simulado(v_sim.id);
end;
$$;

-- 7.4 Resultado de um simulado do próprio usuário.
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
          'correta', sq.correta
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

-- 7.5 Resumo do usuário para a home/perfil (pontos, sequência, simulado de hoje).
create or replace function public.resumo_usuario()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_dia date := public.dia_atual();
  v_res jsonb;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select jsonb_build_object(
    'nome', p.nome,
    'concurso', jsonb_build_object('id', c.id, 'nome', c.nome, 'uf', c.uf),
    'cargo', jsonb_build_object('id', ca.id, 'nome', ca.nome),
    'pontos_totais', coalesce((
      select sum(pt.pontos) from public.pontuacoes pt where pt.user_id = v_uid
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
    'sequencia', public.calcular_sequencia(v_uid),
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

-- 7.6 Desempenho por matéria (todos os simulados do usuário; só respondidas).
create or replace function public.desempenho_por_materia()
returns table (materia text, total integer, acertos integer, percentual integer)
language sql
stable
security definer
set search_path = ''
as $$
  select m.nome as materia,
         count(*)::integer as total,
         (count(*) filter (where sq.correta))::integer as acertos,
         round(100.0 * count(*) filter (where sq.correta) / count(*))::integer as percentual
    from public.simulado_questoes sq
    join public.simulados s on s.id = sq.simulado_id
    join public.questoes q on q.id = sq.questao_id
    join public.materias m on m.id = q.materia_id
   where s.user_id = auth.uid()
     and sq.resposta is not null
   group by m.id, m.nome, m.ordem
   order by m.ordem, m.nome;
$$;

-- ----------------------------------------------------------------------------
-- 8. Privilégios de execução das funções
--    (por padrão o PostgreSQL concede EXECUTE a PUBLIC; revogamos e liberamos
--     somente as RPCs do app para authenticated)
-- ----------------------------------------------------------------------------

revoke all on function public.validar_questao() from public, anon, authenticated;
revoke all on function public.dia_atual() from public, anon, authenticated;
revoke all on function public.calcular_sequencia(uuid) from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;

revoke all on function public.iniciar_simulado() from public, anon;
revoke all on function public.responder_questao(uuid, text) from public, anon;
revoke all on function public.finalizar_simulado(uuid) from public, anon;
revoke all on function public.resultado_simulado(uuid) from public, anon;
revoke all on function public.resumo_usuario() from public, anon;
revoke all on function public.desempenho_por_materia() from public, anon;

grant execute on function public.iniciar_simulado() to authenticated;
grant execute on function public.responder_questao(uuid, text) to authenticated;
grant execute on function public.finalizar_simulado(uuid) to authenticated;
grant execute on function public.resultado_simulado(uuid) to authenticated;
grant execute on function public.resumo_usuario() to authenticated;
grant execute on function public.desempenho_por_materia() to authenticated;

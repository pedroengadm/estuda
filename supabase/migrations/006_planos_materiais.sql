-- ============================================================================
-- Estuda — Migração 006: planos (Recruta/Soldado/Comando), materiais em PDF e
-- acesso por plano. Não altera 001–005.
--
-- Regras desta migração:
--   * Planos têm código fixo (recruta/soldado/comando) e nome editável.
--   * Todo aluno começa no Recruta, sem validade. Plano pago exige validade e
--     vale até o fim do dia de valido_ate no fuso America/Bahia (dia_atual).
--     Plano vencido cai automaticamente para o acesso do Recruta.
--   * Materiais são PDFs privados; o arquivo só é registrado como validado por
--     função executável apenas por service_role, depois da checagem no
--     servidor (tipo, tamanho e assinatura %PDF-).
--   * Publicar exige arquivo validado. Aluno só vê materiais publicados do seu
--     concurso; bloqueado não recebe caminho nem dados do arquivo.
--   * Bucket 'materiais' nasce privado, só PDF e limite de 20 MB, quando o
--     schema storage existir (Supabase). Sem políticas públicas.
--   * Preparado para Mercado Pago: origem + referencia_externa em acessos.
-- ============================================================================
begin;

-- ----------------------------------------------------------------------------
-- 1. Tabelas
-- ----------------------------------------------------------------------------

create table if not exists public.planos (
  id             uuid primary key default gen_random_uuid(),
  codigo         text not null unique
                   check (codigo in ('recruta', 'soldado', 'comando')),
  nome           text not null
                   check (char_length(btrim(nome)) between 1 and 80),
  descricao      text,
  ordem          smallint not null default 0 check (ordem >= 0),
  ativo          boolean not null default true,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  constraint planos_recruta_ativo_ck check (codigo <> 'recruta' or ativo)
);

insert into public.planos (codigo, nome, descricao, ordem)
values
  ('recruta', 'Recruta', 'Plano gratuito', 1),
  ('soldado', 'Soldado', 'PDFs das provas', 2),
  ('comando', 'Comando', 'PDFs e módulos de estudo', 3)
on conflict (codigo) do nothing;

create table if not exists public.acessos_alunos (
  user_id             uuid primary key references public.profiles (id) on delete cascade,
  plano_id            uuid not null references public.planos (id),
  valido_ate          date,
  origem              text not null default 'padrao'
                        check (origem in ('padrao', 'manual', 'mercadopago')),
  referencia_externa  text,
  atualizado_por      uuid references public.profiles (id) on delete set null,
  atualizado_em       timestamptz not null default now()
);

create unique index if not exists acessos_alunos_origem_ref_uidx
  on public.acessos_alunos (origem, referencia_externa)
  where referencia_externa is not null;

create index if not exists acessos_alunos_plano_idx
  on public.acessos_alunos (plano_id);

create table if not exists public.materiais (
  id                      uuid primary key default gen_random_uuid(),
  concurso_id             uuid not null references public.concursos (id) on delete cascade,
  categoria               text not null
                            check (categoria in ('provas', 'modulos', 'editais', 'outros')),
  modulo                  text,
  titulo                  text not null
                            check (char_length(btrim(titulo)) between 1 and 160),
  descricao               text,
  ordem                   integer not null default 0,
  status                  text not null default 'despublicado'
                            check (status in ('despublicado', 'publicado')),
  arquivo_path            text not null unique
                            check (char_length(btrim(arquivo_path)) > 0),
  arquivo_nome_original   text not null
                            check (char_length(btrim(arquivo_nome_original)) between 1 and 255),
  arquivo_mime            text not null default 'application/pdf'
                            check (arquivo_mime = 'application/pdf'),
  arquivo_tamanho_bytes   bigint not null
                            check (arquivo_tamanho_bytes > 0 and arquivo_tamanho_bytes <= 20971520),
  arquivo_validado_em     timestamptz,
  criado_por              uuid references public.profiles (id) on delete set null,
  atualizado_por          uuid references public.profiles (id) on delete set null,
  criado_em               timestamptz not null default now(),
  atualizado_em           timestamptz not null default now(),
  publicado_em            timestamptz,
  constraint materiais_publicado_ck
    check ((status = 'publicado') = (publicado_em is not null)),
  constraint materiais_publicado_validado_ck
    check (status <> 'publicado' or arquivo_validado_em is not null)
);

create index if not exists materiais_concurso_status_idx
  on public.materiais (concurso_id, status, categoria, ordem);

create table if not exists public.material_planos (
  material_id uuid not null references public.materiais (id) on delete cascade,
  plano_id    uuid not null references public.planos (id) on delete cascade,
  primary key (material_id, plano_id)
);

create index if not exists material_planos_plano_idx
  on public.material_planos (plano_id);

-- Backfill: todos os perfis existentes começam no Recruta.
insert into public.acessos_alunos (user_id, plano_id, valido_ate, origem)
select p.id, pl.id, null, 'padrao'
  from public.profiles p
  join public.planos pl on pl.codigo = 'recruta'
on conflict (user_id) do nothing;

-- Novos perfis recebem Recruta automaticamente.
create or replace function public.criar_acesso_recruta()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plano_id uuid;
begin
  select pl.id into v_plano_id
    from public.planos pl
   where pl.codigo = 'recruta';
  if v_plano_id is not null then
    insert into public.acessos_alunos (user_id, plano_id, valido_ate, origem)
    values (new.id, v_plano_id, null, 'padrao')
    on conflict (user_id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists on_profile_created_acesso on public.profiles;
create trigger on_profile_created_acesso
  after insert on public.profiles
  for each row execute function public.criar_acesso_recruta();

-- Bucket privado (quando o schema storage do Supabase existir). Sem políticas
-- para anon/authenticated: upload/download passam pelo servidor.
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('materiais', 'materiais', false, 20971520, array['application/pdf'])
    on conflict (id) do update
      set public = false,
          file_size_limit = excluded.file_size_limit,
          allowed_mime_types = excluded.allowed_mime_types;
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. RLS + privilégios
-- ----------------------------------------------------------------------------

alter table public.planos             enable row level security;
alter table public.acessos_alunos     enable row level security;
alter table public.materiais          enable row level security;
alter table public.material_planos    enable row level security;

create policy "planos_select_auth" on public.planos
  for select to authenticated using (true);

create policy "acessos_select_proprio" on public.acessos_alunos
  for select to authenticated using (user_id = (select auth.uid()));

-- materiais e material_planos não têm leitura direta: somente via RPC.

revoke all on table
  public.planos, public.acessos_alunos, public.materiais, public.material_planos
from public, anon, authenticated;

grant select on table public.planos, public.acessos_alunos to authenticated;

-- ----------------------------------------------------------------------------
-- 3. Funções auxiliares internas
-- ----------------------------------------------------------------------------

-- Plano efetivo hoje: plano ativo e dentro da validade; senão Recruta.
-- A validade vale até o fim do dia no fuso America/Bahia (dia_atual()).
create or replace function public.plano_efetivo_id(p_uid uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select pl.id
        from public.acessos_alunos aa
        join public.planos pl on pl.id = aa.plano_id
       where aa.user_id = p_uid
         and pl.ativo
         and (aa.valido_ate is null or aa.valido_ate >= public.dia_atual())
    ),
    (select pl.id from public.planos pl where pl.codigo = 'recruta')
  );
$$;

create or replace function public.material_liberado(p_uid uuid, p_material_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.materiais m
      join public.profiles p on p.id = p_uid
      join public.material_planos mp on mp.material_id = m.id
     where m.id = p_material_id
       and m.status = 'publicado'
       and m.concurso_id = p.concurso_id
       and mp.plano_id = public.plano_efetivo_id(p_uid)
  );
$$;

-- ----------------------------------------------------------------------------
-- 4. RPCs do aluno
-- ----------------------------------------------------------------------------

create or replace function public.meu_plano()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid     uuid := auth.uid();
  v_acesso  record;
  v_efetivo record;
  v_expirado boolean := false;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  select aa.valido_ate, aa.origem, pl.codigo, pl.nome
    into v_acesso
    from public.acessos_alunos aa
    join public.planos pl on pl.id = aa.plano_id
   where aa.user_id = v_uid;

  if not found then
    select pl.id, pl.codigo, pl.nome
      into v_efetivo
      from public.planos pl
     where pl.codigo = 'recruta';
    return jsonb_build_object(
      'plano_id', v_efetivo.id,
      'codigo', v_efetivo.codigo,
      'nome', v_efetivo.nome,
      'valido_ate', null,
      'expirado', false,
      'plano_contratado_nome', null,
      'origem', 'padrao'
    );
  end if;

  select pl.id, pl.codigo, pl.nome
    into v_efetivo
    from public.planos pl
   where pl.id = public.plano_efetivo_id(v_uid);

  v_expirado := v_acesso.valido_ate is not null
                and v_acesso.valido_ate < public.dia_atual();

  return jsonb_build_object(
    'plano_id', v_efetivo.id,
    'codigo', v_efetivo.codigo,
    'nome', v_efetivo.nome,
    'valido_ate', v_acesso.valido_ate,
    'expirado', v_expirado,
    'plano_contratado_nome',
      case when v_acesso.codigo <> v_efetivo.codigo then v_acesso.nome else null end,
    'origem', v_acesso.origem
  );
end;
$$;

-- Lista publicados do concurso do aluno. Bloqueados não expõem arquivo.
create or replace function public.materiais_listar()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid         uuid := auth.uid();
  v_concurso_id uuid;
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

  return coalesce((
    select jsonb_agg(jsonb_build_object(
        'id', m.id,
        'concurso_id', m.concurso_id,
        'categoria', m.categoria,
        'modulo', m.modulo,
        'titulo', m.titulo,
        'descricao', m.descricao,
        'ordem', m.ordem,
        'liberado', public.material_liberado(v_uid, m.id),
        'planos', coalesce((
          select jsonb_agg(pl.nome order by pl.ordem, pl.codigo)
            from public.material_planos mp
            join public.planos pl on pl.id = mp.plano_id
           where mp.material_id = m.id
        ), '[]'::jsonb),
        'arquivo_nome_original',
          case when public.material_liberado(v_uid, m.id) then m.arquivo_nome_original end,
        'arquivo_tamanho_bytes',
          case when public.material_liberado(v_uid, m.id) then m.arquivo_tamanho_bytes end
      ) order by m.categoria, m.ordem, m.titulo, m.id)
      from public.materiais m
     where m.concurso_id = v_concurso_id
       and m.status = 'publicado'
  ), '[]'::jsonb);
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. RPCs administrativas (authenticated + exigir_admin)
-- ----------------------------------------------------------------------------

create or replace function public.admin_listar_planos()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exigir_admin();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
        'id', pl.id,
        'codigo', pl.codigo,
        'nome', pl.nome,
        'descricao', pl.descricao,
        'ordem', pl.ordem,
        'ativo', pl.ativo,
        'atualizado_em', pl.atualizado_em
      ) order by pl.ordem, pl.codigo)
      from public.planos pl
  ), '[]'::jsonb);
end;
$$;

create or replace function public.admin_editar_plano(
  p_plano_id uuid,
  p_nome text,
  p_descricao text,
  p_ordem integer,
  p_ativo boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plano public.planos;
begin
  perform public.exigir_admin();

  if p_nome is null or char_length(btrim(p_nome)) not between 1 and 80 then
    raise exception 'Nome do plano inválido.' using errcode = '22023';
  end if;
  if p_ordem is null or p_ordem < 0 then
    raise exception 'Ordem do plano inválida.' using errcode = '22023';
  end if;

  select * into v_plano
    from public.planos pl
   where pl.id = p_plano_id
   for update;
  if not found then
    raise exception 'Plano não encontrado.' using errcode = 'P0002';
  end if;

  if v_plano.codigo = 'recruta' and coalesce(p_ativo, false) = false then
    raise exception 'O plano Recruta não pode ser desativado.' using errcode = 'P0001';
  end if;

  update public.planos
     set nome = btrim(p_nome),
         descricao = nullif(btrim(coalesce(p_descricao, '')), ''),
         ordem = p_ordem,
         ativo = coalesce(p_ativo, true),
         atualizado_em = now()
   where id = p_plano_id
   returning * into v_plano;

  return jsonb_build_object(
    'id', v_plano.id,
    'codigo', v_plano.codigo,
    'nome', v_plano.nome,
    'descricao', v_plano.descricao,
    'ordem', v_plano.ordem,
    'ativo', v_plano.ativo
  );
end;
$$;

create or replace function public.admin_listar_alunos(p_busca text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_busca text := nullif(btrim(coalesce(p_busca, '')), '');
begin
  perform public.exigir_admin();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
        'id', p.id,
        'nome', p.nome,
        'email', u.email,
        'concurso_id', p.concurso_id,
        'concurso_nome', c.nome,
        'plano_id', pl.id,
        'plano_codigo', pl.codigo,
        'plano_nome', pl.nome,
        'valido_ate', aa.valido_ate,
        'origem', aa.origem,
        'situacao', case
            when pl.codigo = 'recruta' then 'gratuito'
            when aa.valido_ate is not null and aa.valido_ate < public.dia_atual() then 'vencido'
            else 'ativo'
          end,
        'plano_efetivo_codigo', pe.codigo,
        'plano_efetivo_nome', pe.nome
      ) order by p.nome, p.id)
      from public.profiles p
      join public.concursos c on c.id = p.concurso_id
      left join auth.users u on u.id = p.id
      join public.acessos_alunos aa on aa.user_id = p.id
      join public.planos pl on pl.id = aa.plano_id
      left join public.planos pe on pe.id = public.plano_efetivo_id(p.id)
     where v_busca is null
        or p.nome ilike ('%' || v_busca || '%')
        or coalesce(u.email, '') ilike ('%' || v_busca || '%')
     limit 200
  ), '[]'::jsonb);
end;
$$;

create or replace function public.admin_definir_plano_aluno(
  p_user_id uuid,
  p_plano_id uuid,
  p_valido_ate date
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid       uuid := auth.uid();
  v_plano     public.planos;
  v_validade  date;
  v_reg       public.acessos_alunos;
begin
  perform public.exigir_admin();

  if not exists (select 1 from public.profiles p where p.id = p_user_id) then
    raise exception 'Aluno não encontrado.' using errcode = 'P0002';
  end if;

  select * into v_plano from public.planos pl where pl.id = p_plano_id;
  if not found then
    raise exception 'Plano não encontrado.' using errcode = 'P0002';
  end if;

  if v_plano.codigo = 'recruta' then
    v_validade := null;
  else
    if p_valido_ate is null then
      raise exception 'Plano pago exige data de validade.' using errcode = '22023';
    end if;
    v_validade := p_valido_ate;
  end if;

  insert into public.acessos_alunos
    (user_id, plano_id, valido_ate, origem, referencia_externa, atualizado_por, atualizado_em)
  values
    (p_user_id, p_plano_id, v_validade, 'manual', null, v_uid, now())
  on conflict (user_id) do update
    set plano_id = excluded.plano_id,
        valido_ate = excluded.valido_ate,
        origem = 'manual',
        referencia_externa = null,
        atualizado_por = v_uid,
        atualizado_em = now()
  returning * into v_reg;

  return jsonb_build_object(
    'user_id', v_reg.user_id,
    'plano_id', v_plano.id,
    'plano_codigo', v_plano.codigo,
    'plano_nome', v_plano.nome,
    'valido_ate', v_reg.valido_ate,
    'origem', v_reg.origem
  );
end;
$$;

create or replace function public.admin_listar_materiais(
  p_status text default null,
  p_concurso_id uuid default null,
  p_categoria text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exigir_admin();

  if p_status is not null and p_status not in ('despublicado', 'publicado') then
    raise exception 'Status inválido.' using errcode = '22023';
  end if;
  if p_categoria is not null and p_categoria not in ('provas', 'modulos', 'editais', 'outros') then
    raise exception 'Categoria inválida.' using errcode = '22023';
  end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
        'id', m.id,
        'concurso_id', m.concurso_id,
        'concurso_nome', c.nome,
        'categoria', m.categoria,
        'modulo', m.modulo,
        'titulo', m.titulo,
        'descricao', m.descricao,
        'ordem', m.ordem,
        'status', m.status,
        'arquivo_nome_original', m.arquivo_nome_original,
        'arquivo_mime', m.arquivo_mime,
        'arquivo_tamanho_bytes', m.arquivo_tamanho_bytes,
        'arquivo_validado_em', m.arquivo_validado_em,
        'publicado_em', m.publicado_em,
        'criado_em', m.criado_em,
        'atualizado_em', m.atualizado_em,
        'planos', coalesce((
          select jsonb_agg(jsonb_build_object(
              'id', pl.id,
              'codigo', pl.codigo,
              'nome', pl.nome
            ) order by pl.ordem, pl.codigo)
            from public.material_planos mp
            join public.planos pl on pl.id = mp.plano_id
           where mp.material_id = m.id
        ), '[]'::jsonb)
      ) order by c.nome, m.categoria, m.ordem, m.titulo, m.id)
      from public.materiais m
      join public.concursos c on c.id = m.concurso_id
     where (p_status is null or m.status = p_status)
       and (p_concurso_id is null or m.concurso_id = p_concurso_id)
       and (p_categoria is null or m.categoria = p_categoria)
  ), '[]'::jsonb);
end;
$$;

-- Valida e extrai os metadados comuns de material (uso interno das RPCs).
create or replace function public.validar_dados_material(
  p_dados jsonb,
  p_para_criar boolean
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_titulo      text;
  v_categoria   text;
  v_modulo      text;
  v_descricao   text;
  v_ordem       integer;
  v_concurso_id uuid;
  v_planos      jsonb;
  v_qtd         integer;
  v_validos     integer;
begin
  if p_para_criar then
    if p_dados is null or jsonb_typeof(p_dados) <> 'object' then
      raise exception 'Dados do material inválidos.' using errcode = '22023';
    end if;
    v_concurso_id := nullif(p_dados->>'concurso_id', '')::uuid;
    if v_concurso_id is null
       or not exists (select 1 from public.concursos c where c.id = v_concurso_id) then
      raise exception 'Concurso inválido.' using errcode = '22023';
    end if;
  end if;

  v_titulo := btrim(coalesce(p_dados->>'titulo', ''));
  if char_length(v_titulo) not between 1 and 160 then
    raise exception 'Título do material inválido.' using errcode = '22023';
  end if;

  v_categoria := coalesce(p_dados->>'categoria', '');
  if v_categoria not in ('provas', 'modulos', 'editais', 'outros') then
    raise exception 'Categoria inválida.' using errcode = '22023';
  end if;

  v_modulo := nullif(btrim(coalesce(p_dados->>'modulo', '')), '');
  v_descricao := nullif(btrim(coalesce(p_dados->>'descricao', '')), '');
  v_ordem := coalesce((p_dados->>'ordem')::integer, 0);
  if v_ordem is null or v_ordem < 0 then
    raise exception 'Ordem inválida.' using errcode = '22023';
  end if;

  v_planos := coalesce(p_dados->'planos', '[]'::jsonb);
  if jsonb_typeof(v_planos) <> 'array' then
    raise exception 'Planos inválidos.' using errcode = '22023';
  end if;
  select count(distinct x::uuid) into v_qtd
    from jsonb_array_elements_text(v_planos) x;
  if v_qtd < 1 then
    raise exception 'Escolha ao menos um plano com acesso.' using errcode = '22023';
  end if;
  select count(*) into v_validos
    from public.planos pl
   where pl.id in (
     select x::uuid from jsonb_array_elements_text(v_planos) x
   );
  if v_validos <> v_qtd then
    raise exception 'Plano inválido.' using errcode = '22023';
  end if;

  return jsonb_build_object(
    'concurso_id', v_concurso_id,
    'categoria', v_categoria,
    'modulo', v_modulo,
    'titulo', v_titulo,
    'descricao', v_descricao,
    'ordem', v_ordem,
    'planos', (
      select jsonb_agg(distinct x::uuid)
        from jsonb_array_elements_text(v_planos) x
    )
  );
end;
$$;

create or replace function public.admin_editar_material(
  p_material_id uuid,
  p_dados jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid       uuid := auth.uid();
  v_meta      jsonb;
  v_material  public.materiais;
begin
  perform public.exigir_admin();

  if p_material_id is null then
    raise exception 'Material inválido.' using errcode = '22023';
  end if;

  perform 1 from public.materiais m where m.id = p_material_id for update;
  if not found then
    raise exception 'Material não encontrado.' using errcode = 'P0002';
  end if;

  v_meta := public.validar_dados_material(p_dados, true);

  update public.materiais
     set concurso_id = (v_meta->>'concurso_id')::uuid,
         categoria = v_meta->>'categoria',
         modulo = v_meta->>'modulo',
         titulo = v_meta->>'titulo',
         descricao = v_meta->>'descricao',
         ordem = (v_meta->>'ordem')::integer,
         atualizado_por = v_uid,
         atualizado_em = now()
   where id = p_material_id
   returning * into v_material;

  delete from public.material_planos mp where mp.material_id = p_material_id;
  insert into public.material_planos (material_id, plano_id)
  select p_material_id, x::uuid
    from jsonb_array_elements_text(v_meta->'planos') x;

  return jsonb_build_object(
    'id', v_material.id,
    'titulo', v_material.titulo,
    'status', v_material.status,
    'atualizado_em', v_material.atualizado_em
  );
end;
$$;

create or replace function public.admin_definir_status_material(
  p_material_id uuid,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_material public.materiais;
begin
  perform public.exigir_admin();

  if p_status is null or p_status not in ('despublicado', 'publicado') then
    raise exception 'Status inválido.' using errcode = '22023';
  end if;

  select * into v_material
    from public.materiais m
   where m.id = p_material_id
   for update;
  if not found then
    raise exception 'Material não encontrado.' using errcode = 'P0002';
  end if;

  if p_status = 'publicado' and v_material.arquivo_validado_em is null then
    raise exception 'O arquivo PDF ainda não foi validado pelo servidor.' using errcode = 'P0001';
  end if;

  update public.materiais m
     set status = p_status,
         publicado_em = case when p_status = 'publicado' then coalesce(m.publicado_em, now()) else null end,
         atualizado_por = v_uid,
         atualizado_em = now()
   where m.id = p_material_id
   returning * into v_material;

  return jsonb_build_object(
    'id', v_material.id,
    'status', v_material.status,
    'publicado_em', v_material.publicado_em
  );
end;
$$;

create or replace function public.admin_excluir_material(p_material_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_path text;
begin
  perform public.exigir_admin();

  delete from public.materiais m
   where m.id = p_material_id
  returning m.arquivo_path into v_path;

  if v_path is null then
    raise exception 'Material não encontrado.' using errcode = 'P0002';
  end if;

  return jsonb_build_object('id', p_material_id, 'arquivo_path', v_path);
end;
$$;

-- ----------------------------------------------------------------------------
-- 6. RPCs exclusivas do service role (servidor)
-- ----------------------------------------------------------------------------

-- Registra o arquivo JÁ VALIDADO pelo servidor (tipo, tamanho e assinatura
-- PDF conferidos antes desta chamada). Cria material despublicado ou troca o
-- arquivo de um material existente devolvendo o caminho antigo para remoção.
create or replace function public.registrar_material_arquivo(
  p_admin_id uuid,
  p_material_id uuid,
  p_dados jsonb,
  p_arquivo_path text,
  p_arquivo_nome text,
  p_tamanho bigint
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_meta     jsonb;
  v_material public.materiais;
  v_antigo   text;
begin
  if p_admin_id is null
     or not exists (
       select 1 from public.profiles p
        where p.id = p_admin_id and p.papel = 'admin'
     ) then
    raise exception 'Acesso restrito à administração.' using errcode = '42501';
  end if;

  if p_arquivo_path is null or char_length(btrim(p_arquivo_path)) = 0 then
    raise exception 'Caminho do arquivo inválido.' using errcode = '22023';
  end if;
  if p_arquivo_nome is null or char_length(btrim(p_arquivo_nome)) not between 1 and 255 then
    raise exception 'Nome do arquivo inválido.' using errcode = '22023';
  end if;
  if p_tamanho is null or p_tamanho < 1 or p_tamanho > 20971520 then
    raise exception 'Tamanho do arquivo inválido (limite de 20 MB).' using errcode = '22023';
  end if;

  if p_material_id is null then
    v_meta := public.validar_dados_material(p_dados, true);

    insert into public.materiais
      (concurso_id, categoria, modulo, titulo, descricao, ordem, status,
       arquivo_path, arquivo_nome_original, arquivo_mime, arquivo_tamanho_bytes,
       arquivo_validado_em, criado_por, atualizado_por)
    values
      ((v_meta->>'concurso_id')::uuid,
       v_meta->>'categoria',
       v_meta->>'modulo',
       v_meta->>'titulo',
       v_meta->>'descricao',
       (v_meta->>'ordem')::integer,
       'despublicado',
       btrim(p_arquivo_path),
       btrim(p_arquivo_nome),
       'application/pdf',
       p_tamanho,
       now(),
       p_admin_id,
       p_admin_id)
    returning * into v_material;

    insert into public.material_planos (material_id, plano_id)
    select v_material.id, x::uuid
      from jsonb_array_elements_text(v_meta->'planos') x;

    return jsonb_build_object(
      'id', v_material.id,
      'status', v_material.status,
      'arquivo_path', v_material.arquivo_path,
      'arquivo_path_anterior', null
    );
  end if;

  select * into v_material
    from public.materiais m
   where m.id = p_material_id
   for update;
  if not found then
    raise exception 'Material não encontrado.' using errcode = 'P0002';
  end if;
  v_antigo := v_material.arquivo_path;

  update public.materiais
     set arquivo_path = btrim(p_arquivo_path),
         arquivo_nome_original = btrim(p_arquivo_nome),
         arquivo_mime = 'application/pdf',
         arquivo_tamanho_bytes = p_tamanho,
         arquivo_validado_em = now(),
         atualizado_por = p_admin_id,
         atualizado_em = now()
   where id = p_material_id
   returning * into v_material;

  return jsonb_build_object(
    'id', v_material.id,
    'status', v_material.status,
    'arquivo_path', v_material.arquivo_path,
    'arquivo_path_anterior', v_antigo
  );
end;
$$;

-- Usado apenas pela rota de download do servidor, depois de validar a sessão.
create or replace function public.material_obter_download(
  p_user_id uuid,
  p_material_id uuid
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_material public.materiais;
begin
  if p_user_id is null
     or not exists (select 1 from public.profiles p where p.id = p_user_id) then
    raise exception 'Usuário não encontrado.' using errcode = 'P0002';
  end if;

  if p_material_id is null
     or not public.material_liberado(p_user_id, p_material_id) then
    raise exception 'Material não disponível no seu plano.' using errcode = 'P0001';
  end if;

  select * into v_material
    from public.materiais m
   where m.id = p_material_id;
  if not found or v_material.status <> 'publicado' then
    raise exception 'Material não disponível no seu plano.' using errcode = 'P0001';
  end if;

  return jsonb_build_object(
    'arquivo_path', v_material.arquivo_path,
    'arquivo_nome_original', v_material.arquivo_nome_original,
    'arquivo_mime', v_material.arquivo_mime
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- 7. Privilégios de execução
-- ----------------------------------------------------------------------------

revoke all on function public.criar_acesso_recruta() from public, anon, authenticated;
revoke all on function public.plano_efetivo_id(uuid) from public, anon, authenticated;
revoke all on function public.material_liberado(uuid, uuid) from public, anon, authenticated;
revoke all on function public.validar_dados_material(jsonb, boolean) from public, anon, authenticated;

revoke all on function public.meu_plano() from public, anon;
revoke all on function public.materiais_listar() from public, anon;
grant execute on function public.meu_plano() to authenticated;
grant execute on function public.materiais_listar() to authenticated;

revoke all on function public.admin_listar_planos() from public, anon;
revoke all on function public.admin_editar_plano(uuid, text, text, integer, boolean) from public, anon;
revoke all on function public.admin_listar_alunos(text) from public, anon;
revoke all on function public.admin_definir_plano_aluno(uuid, uuid, date) from public, anon;
revoke all on function public.admin_listar_materiais(text, uuid, text) from public, anon;
revoke all on function public.admin_editar_material(uuid, jsonb) from public, anon;
revoke all on function public.admin_definir_status_material(uuid, text) from public, anon;
revoke all on function public.admin_excluir_material(uuid) from public, anon;

grant execute on function public.admin_listar_planos() to authenticated;
grant execute on function public.admin_editar_plano(uuid, text, text, integer, boolean) to authenticated;
grant execute on function public.admin_listar_alunos(text) to authenticated;
grant execute on function public.admin_definir_plano_aluno(uuid, uuid, date) to authenticated;
grant execute on function public.admin_listar_materiais(text, uuid, text) to authenticated;
grant execute on function public.admin_editar_material(uuid, jsonb) to authenticated;
grant execute on function public.admin_definir_status_material(uuid, text) to authenticated;
grant execute on function public.admin_excluir_material(uuid) to authenticated;

revoke all on function public.registrar_material_arquivo(uuid, uuid, jsonb, text, text, bigint) from public, anon, authenticated;
revoke all on function public.material_obter_download(uuid, uuid) from public, anon, authenticated;
grant execute on function public.registrar_material_arquivo(uuid, uuid, jsonb, text, text, bigint) to service_role;
grant execute on function public.material_obter_download(uuid, uuid) to service_role;

commit;

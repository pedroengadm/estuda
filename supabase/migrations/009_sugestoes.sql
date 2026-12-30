-- ============================================================================
-- Estuda — Migração 009: canal "Como podemos melhorar?" (sugestões dos alunos)
--
-- Regras:
--   * Aluno autenticado envia sugestão por RPC: tipo, texto (1..1000 chars) e
--     limite de 5 envios por dia no fuso America/Bahia.
--   * Aluno não lê nem altera sugestões direto (nem as próprias) e não chama
--     RPCs administrativas.
--   * Apenas admin lista todas e altera status (nova/planejada/feita).
--   * Texto é armazenado/devolvido como texto puro; a interface deve escapar
--     HTML (React já escapa por padrão).
--   * service_role recebe DML explícito na tabela (sem grants para
--     anon/authenticated); RLS habilitado e sem policies de tabela.
-- ============================================================================
begin;

create table if not exists public.sugestoes (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  dia             date not null,
  tipo            text not null
                    check (tipo in ('sugestao', 'erro_questao', 'problema_app', 'outro')),
  texto           text not null
                    check (char_length(btrim(texto)) between 1 and 1000),
  status          text not null default 'nova'
                    check (status in ('nova', 'planejada', 'feita')),
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);

create index if not exists sugestoes_user_dia_idx
  on public.sugestoes (user_id, dia);
create index if not exists sugestoes_status_idx
  on public.sugestoes (status, criado_em desc);

alter table public.sugestoes enable row level security;

-- Sem acesso direto de cliente: aluno só usa a RPC de envio; admin usa as RPCs
-- administrativas. service_role recebe DML explícito para operação/servidor.
revoke all on table public.sugestoes from public, anon, authenticated;
grant select, insert, update, delete on table public.sugestoes to service_role;

create or replace function public.enviar_sugestao(
  p_tipo text,
  p_texto text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_dia   date := public.dia_atual();
  v_tipo  text := lower(btrim(coalesce(p_tipo, '')));
  v_texto text := btrim(coalesce(p_texto, ''));
  v_total integer;
  v_sug   public.sugestoes;
begin
  if v_uid is null then
    raise exception 'Não autenticado.' using errcode = '28000';
  end if;

  if not exists (select 1 from public.profiles p where p.id = v_uid) then
    raise exception 'Perfil não encontrado.' using errcode = 'P0002';
  end if;

  if v_tipo not in ('sugestao', 'erro_questao', 'problema_app', 'outro') then
    raise exception 'Tipo de sugestão inválido.' using errcode = '22023';
  end if;

  if char_length(v_texto) < 1 or char_length(v_texto) > 1000 then
    raise exception 'O texto deve ter entre 1 e 1000 caracteres.' using errcode = '22023';
  end if;

  -- Serializa envios concorrentes do mesmo aluno para o limite de 5/dia.
  perform 1 from public.profiles p where p.id = v_uid for update;

  select count(*)::integer into v_total
    from public.sugestoes s
   where s.user_id = v_uid and s.dia = v_dia;

  if v_total >= 5 then
    raise exception 'Limite de 5 sugestões por dia atingido.' using errcode = 'P0001';
  end if;

  insert into public.sugestoes (user_id, dia, tipo, texto)
  values (v_uid, v_dia, v_tipo, v_texto)
  returning * into v_sug;

  return jsonb_build_object(
    'id', v_sug.id,
    'tipo', v_sug.tipo,
    'texto', v_sug.texto,
    'status', v_sug.status,
    'dia', v_sug.dia,
    'criado_em', v_sug.criado_em
  );
end;
$$;

create or replace function public.admin_listar_sugestoes(p_status text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_status text := lower(btrim(coalesce(p_status, '')));
begin
  perform public.exigir_admin();

  if v_status <> '' and v_status not in ('nova', 'planejada', 'feita') then
    raise exception 'Status inválido.' using errcode = '22023';
  end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
        'id', s.id,
        'user_id', s.user_id,
        'nome', coalesce(p.nome, ''),
        'data', s.dia,
        'criado_em', s.criado_em,
        'tipo', s.tipo,
        'texto', s.texto,
        'status', s.status,
        'atualizado_em', s.atualizado_em
      ) order by s.criado_em desc, s.id desc)
      from public.sugestoes s
      join public.profiles p on p.id = s.user_id
     where v_status = '' or s.status = v_status
  ), '[]'::jsonb);
end;
$$;

create or replace function public.admin_definir_status_sugestao(
  p_sugestao_id uuid,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text := lower(btrim(coalesce(p_status, '')));
  v_sug    public.sugestoes;
begin
  perform public.exigir_admin();

  if v_status not in ('nova', 'planejada', 'feita') then
    raise exception 'Status inválido.' using errcode = '22023';
  end if;

  update public.sugestoes s
     set status = v_status,
         atualizado_em = now()
   where s.id = p_sugestao_id
   returning * into v_sug;

  if not found then
    raise exception 'Sugestão não encontrada.' using errcode = 'P0002';
  end if;

  return jsonb_build_object(
    'id', v_sug.id,
    'status', v_sug.status,
    'atualizado_em', v_sug.atualizado_em
  );
end;
$$;

revoke all on function public.enviar_sugestao(text, text) from public, anon;
revoke all on function public.admin_listar_sugestoes(text) from public, anon;
revoke all on function public.admin_definir_status_sugestao(uuid, text) from public, anon;

grant execute on function public.enviar_sugestao(text, text) to authenticated;
grant execute on function public.admin_listar_sugestoes(text) to authenticated;
grant execute on function public.admin_definir_status_sugestao(uuid, text) to authenticated;

commit;

begin;
grant select, update (papel) on table public.profiles to service_role;
grant select on table public.pontuacoes, public.pontos_eventos to service_role;
commit;

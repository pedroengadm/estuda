-- ============================================================================
-- Estuda — Migração 007: corrige os grants de tabela para service_role nas
-- tabelas criadas pela 006 (planos, acessos_alunos, materiais, material_planos).
--
-- A partir de 30/10/2026 a Supabase não concede privilégios automáticos em
-- tabelas novas do schema public. BYPASSRLS não substitui GRANT. A 006 deu
-- EXECUTE ao service_role nas funções service-only, mas não os privilégios de
-- tabela usados pelo service_role (preview administrativo e fixtures do teste
-- de segurança). Esta migração concede somente DML ao service_role e não
-- altera privilégios de anon nem de authenticated.
-- ============================================================================
begin;

grant select, insert, update, delete on table
  public.planos,
  public.acessos_alunos,
  public.materiais,
  public.material_planos
to service_role;

commit;

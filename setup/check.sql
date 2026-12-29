-- Read-only. Select the correct project in the dashboard first.
-- Returns one status. CUMULUS_EMPTY is a necessary condition, not a guarantee.
with cumulus_structure as (
-- Structural preflight. Reads only catalog metadata, never application rows.
-- Run as a project administrator with the normal Supabase search path.
with env as (
  select to_regnamespace('cumulus_private') as ns,
         to_regclass('public.cumulus_workspaces') as ws,
         to_regnamespace('public') as pub,
         to_regrole('cumulus_receipt_writer') as writer
), objects as (
  select env.*, obj_description(ns,'pg_namespace') as stamp,
    (select count(*) from pg_proc p where p.pronamespace=pub and p.proname like 'cumulus\_%') as apis,
    (select count(*) from pg_proc p where p.pronamespace=ns) as impls,
    exists(select from pg_class r where r.relnamespace=pub and r.relkind in ('r','p','m','v','f')
      and r.relname not in ('cumulus_workspaces','spatial_ref_sys')
      and not exists(select from pg_depend d where d.classid='pg_class'::regclass and d.objid=r.oid and deptype='e')
    ) as other_tables
  from env
), clients as (
  select * from pg_roles where rolname in ('anon','authenticated','service_role','cumulus_receipt_writer')
), reviewed(name,sig,result,lang,sha) as (values
  -- BEGIN REVIEWED ROUTINES
  ('identity','cumulus_private.identity(boolean)','uuid','sql','aba1d046348c0d3efe2945e52cf73d74b22bd3ea187c9b20f25ce58494872f47'),
  ('access','cumulus_private.access(boolean)','boolean','sql','c983a9a7cd175bf9b5ea9993b809f068eb688ee7b608b264256c0f4c32afb53d'),
  ('status','cumulus_private.status()','jsonb','sql','f355b7cc33d31c5427f7a82c47fd6b9c315e092e4f20ccd5e58c24bda2d3c00a'),
  ('enroll','cumulus_private.enroll()','jsonb','plpgsql','3b665f9df456d5a11697815f8148d080ddd8824421864b0b7ba0659fdc0ae075'),
  ('step_revision','cumulus_private.step_revision()','trigger','plpgsql','2814b7f51e3d094c25679a609d80b450b1847df75e405b4585ce2ca1d6681a2f'),
  ('close_account','cumulus_private.close_account(uuid)','jsonb','plpgsql','2bd861f870d19246ac8a36cd0074ebd1ae12f2f28fb6f3076bb3fd20646b1084'),
  ('record_purchase','cumulus_private.record_purchase(uuid,text,timestamptz,timestamptz,boolean,text,timestamptz)','boolean','plpgsql','43ff299146697db1856ca6c15c2760cea99b244cf5e26381f4f9d576e1a7f801'),
  ('cumulus_status','public.cumulus_status()','jsonb','sql','40b5d35d0fbb1b22e34e26db9885285847196078c0d73ab8b56bd3e33d8f271e'),
  ('cumulus_enroll','public.cumulus_enroll()','jsonb','sql','5ff252469b36de896e8b0b3e5f95ac8af2ee0e070047288be3d4c0bc7062bffa'),
  ('cumulus_close_account','public.cumulus_close_account(uuid)','jsonb','sql','7ffccec26efc349a0e32caec992a5e7f3c7b7782f2b32a4c7e740fa8de855463')
  -- END REVIEWED ROUTINES
), bodies as (
  select name, oid, p.pronamespace, p.prosecdef, p.proconfig,
    p.prorettype=to_regtype(result) and p.prokind='f'
    and (select lanname from pg_language where pg_language.oid=p.prolang)=lang
    and encode(sha256(convert_to(p.prosrc,'UTF8')),'hex')=sha as identical
  from reviewed join pg_proc p on p.oid=to_regprocedure(sig)
), expressions as (
  select '((owner_id = ( SELECT auth.uid() AS uid)) AND ( SELECT cumulus_private.access(false) AS access))' as readable,
         '((owner_id = ( SELECT auth.uid() AS uid)) AND ( SELECT cumulus_private.access(true) AS access))' as writable,
         '((owner_id = ( SELECT auth.uid() AS uid)) AND ( SELECT cumulus_private.access(true) AS access) AND (revision = 1))' as creatable
), expected as (
  select 'read_own' as name,'r' as cmd,readable as using_clause,null::text as with_check from expressions
  union all select 'create_own','a',null,creatable from expressions
  union all select 'update_own','w',writable,writable from expressions
  union all select 'remove_own','d',readable,null from expressions
), audit as (
  select objects.*,
    exists(select from clients r where r.rolname in ('anon','authenticated') and
      (r.rolsuper or r.rolbypassrls or r.rolcreaterole or r.rolcreatedb or r.rolreplication
      or pg_has_role(r.oid,'service_role','member')
      or has_schema_privilege(r.oid,pub,'create')
      or has_schema_privilege(r.oid,to_regnamespace('auth'),'create')
      or has_table_privilege(r.oid,to_regclass('auth.users'),'select,insert,update,delete,trigger')
      or has_any_column_privilege(r.oid,to_regclass('auth.users'),'select,insert,update')
      or has_any_column_privilege(r.oid,to_regclass('auth.sessions'),'select,insert,update')
      or has_any_column_privilege(r.oid,to_regclass('auth.mfa_factors'),'select,insert,update')
      or has_schema_privilege(r.oid,to_regnamespace('vault'),'usage')
      or has_schema_privilege(r.oid,to_regnamespace('pf_internal'),'usage'))) as privileged_client,
    (select count(*) from pg_policy p join expected e on p.polname=e.name and p.polcmd::text=e.cmd
      where p.polrelid=ws and p.polpermissive
        and p.polroles=array[(select oid from pg_roles where rolname='authenticated')]
        and pg_get_expr(p.polqual,ws) is not distinct from e.using_clause
        and pg_get_expr(p.polwithcheck,ws) is not distinct from e.with_check) as policies,
    (select count(*) from pg_policy where polrelid=ws) as policy_total,
    (select count(*) from pg_class r where r.relnamespace=ns and r.relkind='r' and r.relrowsecurity and
       r.relname in ('installation','entitlements','members') and
       (select count(*) from pg_policy p where p.polrelid=r.oid)=1 and
       exists(select from pg_policy p where p.polrelid=r.oid and p.polcmd='*' and not p.polpermissive
        and p.polroles=array[0::oid] and pg_get_expr(p.polqual,r.oid)='false' and pg_get_expr(p.polwithcheck,r.oid)='false')
       and not exists(select from clients u where
          has_table_privilege(u.oid,r.oid,'select,insert,update,delete,truncate,references,trigger')
           or has_any_column_privilege(u.oid,r.oid,'select,insert,update,references'))) as hidden_tables,
    exists(select from bodies b where b.identical is not true or b.proconfig is distinct from array['search_path=""']
      or b.prosecdef<>(b.pronamespace=ns and b.name<>'step_revision')
      or has_function_privilege('anon',b.oid,'execute')<>(b.name in ('status','cumulus_status'))
      or has_function_privilege('authenticated',b.oid,'execute')<>(b.name in
          ('status','cumulus_status','access','enroll','cumulus_enroll','close_account','cumulus_close_account'))
      or has_function_privilege('service_role',b.oid,'execute')
      or (writer is not null and has_function_privilege(writer,b.oid,'execute')<>(b.name='record_purchase'))
    ) as wrong_functions,
    exists(select from clients u where
      has_schema_privilege(u.oid,ns,'create')
      or has_schema_privilege(u.oid,ns,'usage')<>(u.rolname<>'service_role')
      or (u.rolname<>'authenticated' and
        (has_table_privilege(u.oid,ws,'select,insert,update,delete,truncate,references,trigger')
         or has_any_column_privilege(u.oid,ws,'select,insert,update,references')))) as wrong_grants,
    exists(select from clients w where w.oid=writer and
       (w.rolsuper or w.rolcreaterole or w.rolbypassrls or w.rolinherit or w.rolcreatedb or w.rolreplication
        or exists(select from pg_auth_members where member=w.oid)
        or exists(select from clients u where u.oid<>w.oid and pg_has_role(u.oid,w.oid,'member'))
        or has_schema_privilege(w.oid,pub,'create')
        or has_schema_privilege(w.oid,to_regnamespace('pf_internal'),'usage')
        or has_schema_privilege(w.oid,to_regnamespace('vault'),'usage')
        or has_any_column_privilege(w.oid,to_regclass('auth.users'),'select,insert,update')
        or has_any_column_privilege(w.oid,to_regclass('auth.sessions'),'select,insert,update')
        or exists(select from pg_class r where r.relnamespace=pub and r.relkind in ('r','p','v','m','f')
          and r.relname<>'spatial_ref_sys' and has_any_column_privilege(w.oid,r.oid,'select,insert,update')))) as privileged_writer
  from objects
)
select case
  when stamp is distinct from 'cumulus/v1/managed' and (other_tables or to_regnamespace('pf_internal') is not null) then 'CUMULUS_MIXED'
  when to_regclass('auth.users') is null or to_regclass('auth.sessions') is null
    or to_regclass('auth.mfa_factors') is null or to_regprocedure('auth.jwt()') is null
    or to_regprocedure('auth.uid()') is null or current_setting('server_version_num')::int<150000
    or privileged_client or pg_has_role('authenticated','anon','member') or pg_has_role('anon','authenticated','member')
    then 'CUMULUS_UNSAFE'
  when ns is null and ws is null and apis=0 and writer is null then 'CUMULUS_EMPTY'
  when ((stamp='cumulus/v1/self_hosted' and writer is null)
     or (stamp='cumulus/v1/managed' and writer is not null and not privileged_writer))
    and ws is not null and apis=3 and impls=7 and (select count(*) from bodies)=10
    and hidden_tables=3 and not wrong_functions and not wrong_grants and policies=4 and policy_total=4
    and not exists(select from pg_class r where r.relnamespace=ns and r.relkind in ('r','p','m','v','f')
          and r.relname not in ('installation','entitlements','members'))
    and exists(select from pg_class r where r.oid=ws and r.relkind='r' and r.relrowsecurity and r.relforcerowsecurity)
    and not exists(select from pg_rewrite where ev_class=ws)
    and (select count(*) from pg_trigger t where t.tgrelid=ws and not t.tgisinternal)=1
    and exists(select from pg_trigger t where t.tgrelid=ws and t.tgname='cumulus_step' and t.tgenabled='O'
      and t.tgtype=23 and t.tgqual is null and t.tgfoid=to_regprocedure('cumulus_private.step_revision()'))
    and not has_table_privilege('authenticated',ws,'insert,update,truncate,references,trigger')
    and has_table_privilege('authenticated',ws,'select') and has_table_privilege('authenticated',ws,'delete')
    and (select count(*) from pg_attribute c where c.attrelid=ws and c.attnum>0 and not c.attisdropped)=6
    and not exists(select from pg_attribute c where c.attrelid=ws and c.attnum>0 and not c.attisdropped and (
      not c.attnotnull or c.attname not in ('owner_id','revision','workspace_id','edit_id','sealed','updated_at')
      or has_column_privilege('authenticated',ws,c.attnum,'references')
      or has_column_privilege('authenticated',ws,c.attnum,'update')<>(c.attname in ('revision','edit_id','sealed'))
      or has_column_privilege('authenticated',ws,c.attnum,'insert')<>(c.attname in ('workspace_id','edit_id','sealed'))))
    then case when stamp='cumulus/v1/managed' then 'CUMULUS_MANAGED' else 'CUMULUS_READY_V1' end
  else 'CUMULUS_UNSAFE' end as cumulus_check
from audit
)
select case when cumulus_check='CUMULUS_EMPTY' and (
    pg_catalog.row_security_active('auth.users'::regclass)
    or exists(select from auth.users)
    or exists(select from auth.sessions)
    or exists(select from pg_catalog.pg_trigger t
      where t.tgrelid in ('auth.users'::regclass,'auth.sessions'::regclass)
        and not t.tgisinternal)
    or exists(select from pg_catalog.pg_policy p join pg_catalog.pg_class c on c.oid=p.polrelid
      where c.relnamespace=pg_catalog.to_regnamespace('storage'))
    or exists(select from pg_catalog.pg_proc p
      where p.pronamespace='public'::regnamespace
        and not exists(select from pg_catalog.pg_depend d
          where d.classid='pg_catalog.pg_proc'::regclass and d.objid=p.oid and d.deptype='e'))
    or exists(select from pg_catalog.pg_class c
      join pg_catalog.pg_namespace n on n.oid=c.relnamespace
      where c.relkind in ('r','p','m','v','f','S')
        and n.nspname !~ '^pg_'
        and n.nspname not in ('information_schema','auth','storage','extensions','graphql',
          'graphql_public','realtime','_realtime','vault','supabase_migrations','supabase_functions',
          'pgsodium','pgsodium_masks','pgbouncer','net','cron')
        and not exists(select from pg_catalog.pg_depend d
          where d.classid='pg_catalog.pg_class'::regclass and d.objid=c.oid and d.deptype='e'))
    or pg_catalog.row_security_active('storage.buckets'::regclass)
    or pg_catalog.row_security_active('storage.objects'::regclass)
    or exists(select from storage.buckets)
    or exists(select from storage.objects)
  ) then 'CUMULUS_MIXED' else cumulus_check end as cumulus_check
from cumulus_structure;

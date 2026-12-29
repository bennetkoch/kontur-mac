-- Cumulus self-hosted sync v1. New, dedicated Supabase projects only.
-- Run this WHOLE file, after reviewing it. Never run selected fragments.
-- No account, workspace or file is removed by installation. A routine for
-- later authenticated account closure is defined here, never called here.
begin;
set local lock_timeout = '4s';
set local statement_timeout = '45s';
set local search_path = pg_catalog, public;
set local row_security = off;
set local cumulus.install_mode = 'self_hosted';
set local cumulus.store_environment = 'Production';

do $dedicated$
declare checked text;
begin
  select q.cumulus_check into strict checked from (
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
  ) then 'CUMULUS_MIXED' else cumulus_check end as cumulus_check
from cumulus_structure
  ) as q;
  if checked is distinct from 'CUMULUS_EMPTY' then
    raise exception 'Stop. Choose an empty, dedicated Supabase project.';
  end if;
  if pg_catalog.to_regnamespace('storage') is not null then
    if pg_catalog.to_regclass('storage.buckets') is null
      or pg_catalog.to_regclass('storage.objects') is null then
      raise exception 'Stop. The Storage installation is incomplete.';
    end if;
    if false
    or pg_catalog.row_security_active('storage.buckets'::regclass)
    or pg_catalog.row_security_active('storage.objects'::regclass)
    or exists(select from storage.buckets)
    or exists(select from storage.objects) then
      raise exception 'Stop. Select a project without Storage data.';
    end if;
  end if;
end
$dedicated$;

do $install$
declare mode text := coalesce(nullif(current_setting('cumulus.install_mode',true),''),'self_hosted');
  store text := coalesce(nullif(current_setting('cumulus.store_environment',true),''),'Production');
begin
  if mode not in ('managed','self_hosted') then raise exception 'Unknown installation mode'; end if;
  if store not in ('Production','Sandbox') or
    (store='Sandbox' and (mode <> 'managed' or to_regnamespace('pf_internal') is not null or to_regclass('public.pf_snapshot') is not null))
    then raise exception 'Sandbox requires a separate managed test project'; end if;
  if to_regrole('cumulus_receipt_writer') is not null then
    raise exception 'Reserved role already exists. Refusing to reuse it.';
  end if;
  if to_regnamespace('cumulus_private') is not null or to_regclass('public.cumulus_workspaces') is not null
    or exists(select 1 from pg_proc where pronamespace='public'::regnamespace and proname like 'cumulus\_%')
    then raise exception 'Cumulus objects already exist. Check version before upgrading.'; end if;
  if (to_regnamespace('pf_internal') is not null or to_regclass('public.pf_snapshot') is not null)
    and (mode <> 'managed' or current_setting('cumulus.reviewed_existing_host',true) is distinct from 'yes')
    then raise exception 'Existing owner service. An explicit operator review is required.'; end if;
  if exists(select from pg_roles r where r.rolname in ('anon','authenticated')
      and (r.rolbypassrls or r.rolsuper or r.rolcreaterole or r.rolcreatedb or r.rolreplication
        or pg_has_role(r.oid, 'service_role', 'member')
        or has_schema_privilege(r.oid, 'public','create')
        or has_schema_privilege(r.oid, 'auth','create')
        or has_table_privilege(r.oid,'auth.users','select,insert,update,delete')
        or has_any_column_privilege(r.oid,'auth.sessions','select,insert,update')))
     or pg_has_role('authenticated','anon','member') or pg_has_role('anon','authenticated','member')
    then raise exception 'Unexpected client roles or privileges'; end if;
  if to_regclass('auth.sessions') is null or to_regprocedure('auth.uid()') is null
    or to_regprocedure('auth.jwt()') is null or current_setting('server_version_num')::int < 150000
    then raise exception 'Supabase Auth and Postgres 15+ are required'; end if;
  if mode='self_hosted' and exists(
    select from pg_class r where r.relnamespace='public'::regnamespace and r.relkind in ('r','p','m','v','f')
      and r.relname <> 'spatial_ref_sys'
      and not exists(select from pg_depend d where d.classid='pg_class'::regclass and d.objid=r.oid and d.deptype='e')
    ) then raise exception 'Self-hosting requires an empty, dedicated project.'; end if;
  if mode='managed' and exists(select from auth.users) then
    raise exception 'Managed installation requires a dedicated, unused Auth directory';
  end if;
end;
$install$;

create schema cumulus_private;
revoke all on schema cumulus_private from public, anon, authenticated, service_role;
do $version$
begin
  if current_setting('cumulus.install_mode',true)='managed' then
    comment on schema cumulus_private is 'cumulus/v1/managed';
  else
    comment on schema cumulus_private is 'cumulus/v1/self_hosted';
  end if;
end;
$version$;
alter default privileges in schema cumulus_private revoke execute on functions from public;
alter default privileges in schema cumulus_private revoke all on tables from public,anon,authenticated,service_role;

create table cumulus_private.installation (
  id boolean primary key default true check (id), mode text not null check (mode in ('self_hosted','managed')),
  accepting_members boolean not null default false,
  store_environment text not null default 'Production' check (store_environment in ('Production','Sandbox')),
  installed_at timestamptz not null default clock_timestamp()
);
-- The return path stays available to existing users. Operators open new
-- managed enrollments only after mail and storefront delivery have passed.
insert into cumulus_private.installation(mode,store_environment,accepting_members)
values(coalesce(nullif(current_setting('cumulus.install_mode',true),''),'self_hosted'),
       coalesce(nullif(current_setting('cumulus.store_environment',true),''),'Production'),
       current_setting('cumulus.install_mode',true) is distinct from 'managed');

create table cumulus_private.members (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  store_token uuid unique not null default gen_random_uuid(),
  joined_at timestamptz not null default clock_timestamp()
);

-- No email address, Apple account, raw receipt or unencrypted banking record.
create table cumulus_private.entitlements (
  purchase_hash text primary key check (purchase_hash ~ '^[0-9a-f]{64}$'),
  store_token uuid not null references cumulus_private.members(store_token) on delete cascade,
  purchased_at timestamptz not null,
  valid_until timestamptz not null, signed_at timestamptz not null, revoked boolean not null,
  environment text not null check(environment in ('Production','Sandbox'))
);
create index cumulus_entitlement_owner on cumulus_private.entitlements(store_token,valid_until);
alter table cumulus_private.installation enable row level security;
alter table cumulus_private.members enable row level security;
alter table cumulus_private.entitlements enable row level security;
revoke all on all tables in schema cumulus_private from public,anon,authenticated,service_role;
create policy no_install_access on cumulus_private.installation as restrictive for all to public using(false) with check(false);
create policy no_members_access on cumulus_private.members as restrictive for all to public using(false) with check(false);
create policy no_billing_access on cumulus_private.entitlements as restrictive for all to public using(false) with check(false);

-- The only exposed table is an opaque, authenticated envelope. The owner comes
-- from the verified JWT. Neither identity nor workspace can change during a save.
create table public.cumulus_workspaces (
  owner_id uuid primary key default auth.uid() references cumulus_private.members(owner_id) on delete cascade,
  workspace_id uuid not null,
  revision bigint not null default 1 check (revision between 1 and 9007199254740991),
  edit_id uuid not null,
  sealed text not null check (octet_length(sealed) between 48 and 8388608 and
      sealed like 'CM1.%' and length(sealed) % 4 = 0 and substring(sealed from 5) !~ '[^A-Za-z0-9+/=]'),
  updated_at timestamptz not null default clock_timestamp()
);
alter table public.cumulus_workspaces enable row level security;
alter table public.cumulus_workspaces force row level security;
revoke all on public.cumulus_workspaces from public,anon,authenticated,service_role;

-- No user-supplied identifiers, metadata claims or dynamic SQL in the auth path.
-- OAuth clients and stale bearer tokens cannot inherit a finance session.
create function cumulus_private.identity(fresh boolean default false) returns uuid
language sql stable security definer set search_path = '' as $$
  select u.id from auth.users u
  join auth.sessions s on s.user_id = u.id
  where u.id = (select auth.uid())
    and s.id = (select (auth.jwt()->>'session_id')::uuid)
    and (select auth.jwt()->>'role') = 'authenticated'
    and (select auth.jwt()->>'is_anonymous') = 'false'
    and (select auth.jwt()->>'aud') = 'authenticated'
    and u.email is not null and u.is_anonymous is false and u.email_confirmed_at is not null
    and u.deleted_at is null and (u.banned_until is null or u.banned_until <= now())
    and (s.not_after is null or s.not_after > now())
    and (to_jsonb(s)->>'oauth_client_id') is null
    and (not fresh or s.created_at >= now() - interval '5 minutes')
    and (not exists (select 1 from auth.mfa_factors f where f.user_id=u.id and f.status='verified')
         or (select auth.jwt()->>'aal')='aal2')
$$;

create function cumulus_private.access(write_access boolean) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from cumulus_private.members m cross join cumulus_private.installation i
    where m.owner_id=(select cumulus_private.identity(false)) and
      (not write_access or i.mode='self_hosted' or exists(
         select 1 from cumulus_private.entitlements e where e.store_token=m.store_token
         and not e.revoked and e.valid_until>now() and e.environment=i.store_environment
      ))
  )
$$;

create function cumulus_private.status() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'version',1,'mode',i.mode,'registered',m.owner_id is not null,
    'write',cumulus_private.access(true),'new_accounts',i.accepting_members,
    'store_token',case when i.mode='managed' then m.store_token end,
    'paid_until',(select max(e.valid_until) from cumulus_private.entitlements e
                  where e.store_token=m.store_token and not e.revoked and e.environment=i.store_environment),
    'account_deletion',coalesce(u.created_at>=i.installed_at,false)
  ) from cumulus_private.installation i
  left join cumulus_private.members m on m.owner_id=(select cumulus_private.identity(false))
  left join auth.users u on u.id=m.owner_id
$$;

create function cumulus_private.enroll() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare actor uuid := cumulus_private.identity(false);
begin
  if actor is null then raise insufficient_privilege using message='Sign in with a verified email first'; end if;
  if not exists(select from cumulus_private.members where owner_id=actor) then
    if not exists(select from cumulus_private.installation where accepting_members) then
      raise insufficient_privilege using message='New account registration is closed';
    end if;
    insert into cumulus_private.members(owner_id) values(actor) on conflict(owner_id) do nothing;
  end if;
  return cumulus_private.status();
end
$$;

create function cumulus_private.step_revision() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if tg_op='INSERT' then
    if new.revision<>1 then raise exception 'Initial revision must be one' using errcode='40001'; end if;
  elsif new.owner_id<>old.owner_id or new.workspace_id<>old.workspace_id
        or new.revision<>old.revision+1 or new.edit_id=old.edit_id or new.sealed=old.sealed then
    raise exception 'Refresh this workspace' using errcode='40001';
  end if;
  new.updated_at=clock_timestamp();
  return new;
end
$$;
create trigger cumulus_step before insert or update on public.cumulus_workspaces
for each row execute function cumulus_private.step_revision();

-- Full account closure only affects a confirmed Cumulus enrollment on a fresh
-- session. Existing Auth identities pre-dating installation are never removed.
create function cumulus_private.close_account(confirmation uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare actor uuid := cumulus_private.identity(true);
begin
  if actor is null or confirmation is distinct from actor then
    raise insufficient_privilege using message='Sign in again to close this account';
  end if;
  perform 1 from cumulus_private.members m join auth.users u on u.id=m.owner_id
    cross join cumulus_private.installation i
    where m.owner_id=actor and u.created_at>=i.installed_at for update of m;
  if not found then raise insufficient_privilege using message='No dedicated Cumulus identity'; end if;
  delete from auth.sessions where user_id=actor;
  delete from auth.users where id=actor;
  if not found then raise exception 'Account removal failed'; end if;
  return jsonb_build_object('deleted',true);
end
$$;

-- A dedicated verifier can call this one routine, without a service-role key.
-- A new signature on an old renewal period cannot undo a more recent renewal.
-- Sandbox receipts are accepted only on a separate Sandbox installation.
create function cumulus_private.record_purchase(
  account_token uuid, receipt_hash text, ends_at timestamptz, event_at timestamptz,
  is_revoked boolean, store_environment text, period_at timestamptz
) returns boolean language plpgsql volatile security definer set search_path='' as $$
begin
  if account_token is null or receipt_hash is null or ends_at is null or event_at is null
    or is_revoked is null or store_environment not in ('Production','Sandbox') or store_environment is null
    or not exists (select from cumulus_private.installation i where i.mode='managed' and i.store_environment=$6)
    or period_at is null or not isfinite(period_at) or period_at>=ends_at or period_at>event_at+interval '5 minutes'
    or not exists (select from cumulus_private.members where store_token=account_token)
    or event_at>now()+interval '5 minutes' or ends_at>now()+interval '40 days'
    or not isfinite(event_at) or not isfinite(ends_at)
    then return false; end if;
  insert into cumulus_private.entitlements as e
   (purchase_hash,store_token,purchased_at,valid_until,signed_at,revoked,environment)
   values(receipt_hash,account_token,period_at,ends_at,event_at,is_revoked,store_environment)
   on conflict(purchase_hash) do update set purchased_at=excluded.purchased_at, valid_until=excluded.valid_until,
    signed_at=excluded.signed_at, revoked=excluded.revoked
   where e.store_token=excluded.store_token and e.environment=excluded.environment
    and (e.purchased_at<excluded.purchased_at or
        (e.purchased_at=excluded.purchased_at and
         (e.signed_at<excluded.signed_at or
          (e.signed_at=excluded.signed_at and (excluded.revoked or
           (e.revoked=excluded.revoked and e.valid_until=excluded.valid_until))))));
  return found;
end
$$;

-- Only security-invoker façades are in an API-exposed schema.
create function public.cumulus_status() returns jsonb
language sql stable security invoker set search_path='' as $$select cumulus_private.status()$$;
create function public.cumulus_enroll() returns jsonb
language sql volatile security invoker set search_path='' as $$select cumulus_private.enroll()$$;
create function public.cumulus_close_account(confirmation uuid) returns jsonb
language sql volatile security invoker set search_path='' as $$select cumulus_private.close_account(confirmation)$$;

revoke all on all functions in schema cumulus_private from public,anon,authenticated,service_role;
revoke all on function public.cumulus_status(),public.cumulus_enroll(),public.cumulus_close_account(uuid)
 from public,anon,authenticated,service_role;
grant usage on schema cumulus_private to anon,authenticated;
grant execute on function cumulus_private.status(),public.cumulus_status() to anon,authenticated;
grant execute on function cumulus_private.access(boolean),cumulus_private.enroll(),public.cumulus_enroll(),
  cumulus_private.close_account(uuid),public.cumulus_close_account(uuid) to authenticated;
grant select,delete on public.cumulus_workspaces to authenticated;
grant insert(workspace_id,edit_id,sealed),update(revision,edit_id,sealed) on public.cumulus_workspaces to authenticated;

create policy read_own on public.cumulus_workspaces for select to authenticated
 using (owner_id=(select auth.uid()) and (select cumulus_private.access(false)));
create policy create_own on public.cumulus_workspaces for insert to authenticated
 with check (owner_id=(select auth.uid()) and (select cumulus_private.access(true)) and revision=1);
create policy update_own on public.cumulus_workspaces for update to authenticated
 using (owner_id=(select auth.uid()) and (select cumulus_private.access(true)))
 with check (owner_id=(select auth.uid()) and (select cumulus_private.access(true)));
create policy remove_own on public.cumulus_workspaces for delete to authenticated
 using (owner_id=(select auth.uid()) and (select cumulus_private.access(false)));

-- Reject unexpected effective permissions inside the same transaction.
do $inspect$
declare checked text;
begin
  select q.cumulus_check into strict checked from (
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
  ) as q;
  if checked is distinct from 'CUMULUS_READY_V1' then
    raise exception 'Cumulus verification failed. Rolling back installation.';
  end if;
end
$inspect$;

notify pgrst, 'reload schema';
commit;

-- Report the actual committed state even if only this statement is selected.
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
from audit;

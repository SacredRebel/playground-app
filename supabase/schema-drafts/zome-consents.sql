-- B-13 durable consent review candidate. No package installation, runtime, permission seeds or hosted apply.
-- Existing active_session is the account authority. Registry and policy are operator-reviewed only.
begin;
create function playground_private.valid_zome_permissions_v1(p text[]) returns boolean
language plpgsql immutable set search_path='' as $$
begin
 if p is null or cardinality(p)>16 or coalesce(array_ndims(p),1)<>1 or coalesce(array_lower(p,1),1)<>1 then return false; end if;
 return not exists(select 1 from unnest(p) v where v is null or v !~ '^[a-z][a-z0-9.-]{0,63}$')
  and (select count(distinct v) from unnest(p) v)=cardinality(p);
end $$;
revoke all on function playground_private.valid_zome_permissions_v1(text[]) from public,anon,authenticated;
grant execute on function playground_private.valid_zome_permissions_v1(text[]) to service_role;
create table public.zome_permission_policy_v1 (
 permission text primary key check(permission ~ '^[a-z][a-z0-9.-]{0,63}$'),
 enabled boolean not null default false
);
create table public.zome_registry_v1 (
 id text not null check(id ~ '^[a-z][a-z0-9-]{0,63}$'),
 version text not null check(version ~ '^(0|[1-9][0-9]{0,5})[.](0|[1-9][0-9]{0,5})[.](0|[1-9][0-9]{0,5})$'),
 adapter_version integer not null default 1 check(adapter_version=1),
 title text not null check(title=btrim(title, U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF') and char_length(title) between 1 and 100 and title !~ U&'[\0001-\001F\007F]'),
 description text not null default '' check(char_length(description)<=400 and description !~ U&'[\0001-\001F\007F]'),
 bundle_sha256 text not null check(bundle_sha256 ~ '^[0-9a-f]{64}$'),
 permissions text[] not null default '{}' check(playground_private.valid_zome_permissions_v1(permissions)),
 status text not null default 'draft' check(status in ('draft','approved','withdrawn')),
 revision integer not null default 1 check(revision>0),
 primary key(id,version)
);
-- Any reviewed metadata, digest, permission or status change invalidates existing consent.
create function playground_private.bump_zome_registry_v1() returns trigger
language plpgsql set search_path='' as $$
begin
 if new.id<>old.id or new.version<>old.version then raise exception 'Registry identity is immutable'; end if;
 if new is distinct from old then new.revision:=old.revision+1; end if;
 return new;
end $$;
revoke all on function playground_private.bump_zome_registry_v1() from public,anon,authenticated;
create trigger zome_registry_revision before update on public.zome_registry_v1
 for each row execute function playground_private.bump_zome_registry_v1();
-- A policy change invalidates prior reviewed consent even if permission is later re-enabled.
-- The registry revision is the invalidation epoch, not a client-provided timestamp.
create function playground_private.invalidate_zome_policy_v1() returns trigger
 language plpgsql set search_path='' as $$
declare before_permission text; after_permission text;
begin
 if tg_op='UPDATE' then
  if new is not distinct from old then return new;end if;
  before_permission:=old.permission;after_permission:=new.permission;
 elsif tg_op='INSERT' then after_permission:=new.permission;
 else before_permission:=old.permission;end if;
 update public.zome_registry_v1 set revision=revision+1
 where before_permission=any(permissions) or after_permission=any(permissions);
 if tg_op='DELETE' then return old;else return new;end if;
end $$;
revoke all on function playground_private.invalidate_zome_policy_v1() from public,anon,authenticated;
create trigger zome_policy_invalidation after insert or update or delete on public.zome_permission_policy_v1
 for each row execute function playground_private.invalidate_zome_policy_v1();
create table public.zome_account_consents_v1 (
 user_id uuid not null references auth.users(id) on delete cascade,
 zome_id text not null,
 version text not null,
 registry_revision integer not null check(registry_revision>0),
 bundle_sha256 text not null check(bundle_sha256 ~ '^[0-9a-f]{64}$'),
 permissions text[] not null default '{}' check(playground_private.valid_zome_permissions_v1(permissions)),
 status text not null check(status in ('active','revoked')),
 revision integer not null default 0 check(revision>=0),
 updated_at timestamptz not null default now(),
 check(status<>'revoked' or cardinality(permissions)=0),
 primary key(user_id,zome_id,version),
 foreign key(zome_id,version) references public.zome_registry_v1(id,version) on delete restrict
);
do $$ declare t text; begin
 foreach t in array array['zome_permission_policy_v1','zome_registry_v1','zome_account_consents_v1'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant all on public.%I to service_role',t);
 end loop;
end $$;
grant select on public.zome_account_consents_v1 to authenticated;
create policy own_zome_consent_read on public.zome_account_consents_v1 for select to authenticated
 using(user_id=(select auth.uid()) and (select playground_private.active_session()));
create function playground_private.zome_policy_allows_v1(p text[]) returns boolean
language sql stable security invoker set search_path='' as $$
 select playground_private.valid_zome_permissions_v1(p) and not exists(
 select 1 from unnest(p) x where not exists(select 1 from public.zome_permission_policy_v1 a where a.permission=x and a.enabled))
 $$;
revoke all on function playground_private.zome_policy_allows_v1(text[]) from public,anon,authenticated;
-- Read only an exact reviewed manifest. No package URL or executable content returned.
create function playground_private.reviewed_zome_manifest_v1(p_id text,p_version text) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('status','approved','revision',r.revision,'manifest',
 jsonb_build_object('schemaVersion',1,'id',r.id,'version',r.version,'adapterVersion',r.adapter_version,
 'title',r.title,'description',r.description,'bundleSha256',r.bundle_sha256,'permissions',to_jsonb(r.permissions)))
 from public.zome_registry_v1 r where playground_private.active_session()
 and coalesce(auth.jwt()->>'is_anonymous','false')<>'true'
 and r.id=p_id and r.version=p_version and r.status='approved' and playground_private.zome_policy_allows_v1(r.permissions)
 $$;
create function playground_private.set_zome_consent_v1(p_id text,p_version text,p_registry_revision integer,p_digest text,p_selected text[],p_expected integer,p_consent boolean)
returns public.zome_account_consents_v1 language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); r public.zome_registry_v1%rowtype; c public.zome_account_consents_v1%rowtype; chosen text[];
begin
 if not playground_private.active_session() or coalesce(auth.jwt()->>'is_anonymous','false')='true' or p_consent is distinct from true
 or p_id is null or p_id !~ '^[a-z][a-z0-9-]{0,63}$' or p_version is null or char_length(p_version)>32
 or p_expected is null or p_expected< -1 or p_registry_revision is null or p_digest is null
 or not playground_private.valid_zome_permissions_v1(p_selected) then raise exception 'Explicit valid consent required'; end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text||':'||p_id||':'||p_version,1313));
 select * into r from public.zome_registry_v1 where id=p_id and version=p_version for share;
 if not found or r.status<>'approved' or r.revision<>p_registry_revision or r.bundle_sha256<>p_digest
 or not (p_selected<@r.permissions) or not playground_private.zome_policy_allows_v1(r.permissions) then raise exception 'Reviewed manifest unavailable';end if;
 select coalesce(array_agg(x order by x collate "C"),'{}') into chosen from unnest(p_selected) x;
 select * into c from public.zome_account_consents_v1 where user_id=u and zome_id=p_id and version=p_version for update;
 if not found then
  if p_expected<>-1 then raise exception 'Consent revision conflict';end if;
  insert into public.zome_account_consents_v1(user_id,zome_id,version,registry_revision,bundle_sha256,permissions,status)
   values(u,p_id,p_version,r.revision,r.bundle_sha256,chosen,'active') returning * into c;return c;
 end if;
 if p_expected=-1 and c.revision=0 and c.status='active' and c.registry_revision=r.revision and c.bundle_sha256=r.bundle_sha256 and c.permissions=chosen then return c;end if;
 if c.revision<>p_expected then raise exception 'Consent revision conflict';end if;
 update public.zome_account_consents_v1 set registry_revision=r.revision,bundle_sha256=r.bundle_sha256,permissions=chosen,
 status='active',revision=revision+1,updated_at=now() where user_id=u and zome_id=p_id and version=p_version returning * into c;
 return c;
end $$;
create function playground_private.revoke_zome_consent_v1(p_id text,p_version text,p_expected integer)
returns public.zome_account_consents_v1 language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); c public.zome_account_consents_v1%rowtype;
begin
 if not playground_private.active_session() or coalesce(auth.jwt()->>'is_anonymous','false')='true'
 or p_id is null or p_id !~ '^[a-z][a-z0-9-]{0,63}$' or p_version is null or char_length(p_version)>32 or p_expected is null or p_expected<0 then raise exception 'Invalid revocation';end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text||':'||p_id||':'||p_version,1313));
 select * into c from public.zome_account_consents_v1 where user_id=u and zome_id=p_id and version=p_version for update;
 if not found then raise exception 'Consent unavailable';end if;
 if c.status='revoked' and (c.revision=p_expected or c.revision-1=p_expected) then return c;end if;
 if c.revision<>p_expected then raise exception 'Consent revision conflict';end if;
 update public.zome_account_consents_v1 set permissions='{}',status='revoked',revision=revision+1,updated_at=now()
 where user_id=u and zome_id=p_id and version=p_version returning * into c;return c;
end $$;
-- Consent status is not a capability token. A future operation must recheck this predicate in its own transaction.
create function playground_private.check_zome_consent_v1(p_id text,p_version text,p_permission text) returns boolean
language sql stable security definer set search_path='' as $$
 select playground_private.active_session() and coalesce(auth.jwt()->>'is_anonymous','false')<>'true' and exists(
 select 1 from public.zome_account_consents_v1 c join public.zome_registry_v1 r on r.id=c.zome_id and r.version=c.version
 where c.user_id=auth.uid() and c.zome_id=p_id and c.version=p_version and c.status='active' and r.status='approved'
 and c.registry_revision=r.revision and c.bundle_sha256=r.bundle_sha256 and c.permissions<@r.permissions
 and p_permission=any(c.permissions) and playground_private.zome_policy_allows_v1(r.permissions))
 $$;
create function public.reviewed_zome_manifest_v1(p_id text,p_version text) returns jsonb
 language sql stable security invoker set search_path='' as $$select playground_private.reviewed_zome_manifest_v1(p_id,p_version)$$;
create function public.set_zome_consent_v1(p_id text,p_version text,p_registry_revision integer,p_digest text,p_selected text[],p_expected integer,p_consent boolean)
 returns public.zome_account_consents_v1 language sql security invoker set search_path='' as $$select playground_private.set_zome_consent_v1(p_id,p_version,p_registry_revision,p_digest,p_selected,p_expected,p_consent)$$;
create function public.revoke_zome_consent_v1(p_id text,p_version text,p_expected integer)
 returns public.zome_account_consents_v1 language sql security invoker set search_path='' as $$select playground_private.revoke_zome_consent_v1(p_id,p_version,p_expected)$$;
create function public.check_zome_consent_v1(p_id text,p_version text,p_permission text) returns boolean
 language sql stable security invoker set search_path='' as $$select playground_private.check_zome_consent_v1(p_id,p_version,p_permission)$$;
do $$ declare s text; f text;begin
 foreach s in array array['public','playground_private'] loop
 foreach f in array array['reviewed_zome_manifest_v1(text,text)','set_zome_consent_v1(text,text,integer,text,text[],integer,boolean)','revoke_zome_consent_v1(text,text,integer)','check_zome_consent_v1(text,text,text)'] loop
 execute format('revoke all on function %I.%s from public,anon,authenticated',s,f);
 execute format('grant execute on function %I.%s to authenticated',s,f);
 end loop;end loop;
end $$;
commit;

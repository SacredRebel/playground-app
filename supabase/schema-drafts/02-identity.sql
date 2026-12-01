-- Local candidate: generated as a migration by CLI in disposable CI, never applied to hosted projects.
create schema if not exists playground_private;
revoke all on schema playground_private from public,anon,authenticated;
grant usage on schema playground_private to authenticated;
-- JWT alone is not enough after sign-out/deletion. Check its actual session.
create function playground_private.active_session() returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(select 1 from auth.sessions s where s.user_id=auth.uid() and s.id::text=auth.jwt()->>'session_id' and (s.not_after is null or s.not_after>now()))
$$;
revoke all on function playground_private.active_session() from public,anon,authenticated;
grant execute on function playground_private.active_session() to authenticated;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default '' check(char_length(display_name)<=80),
 avatar_url text check(avatar_url is null or (char_length(avatar_url)<=2048 and avatar_url ~ '^https://api[.]dicebear[.]com/9[.]x/[a-z0-9-]+/svg[?]')),
 region text not null default '' check(char_length(region)<=80),
 public_opt_in boolean not null default false
);
create table public.roles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 role text not null default 'participant' check(role in ('participant','steward','admin'))
);
alter table public.profiles enable row level security;
alter table public.roles enable row level security;
revoke all on public.profiles,public.roles from public,anon,authenticated;
grant select,insert,update on public.profiles to authenticated;
grant select on public.roles to authenticated;
grant all on public.profiles,public.roles to service_role;
create policy profile_read on public.profiles for select to authenticated using ((select auth.uid())=id and (select playground_private.active_session()));
create policy profile_insert on public.profiles for insert to authenticated with check ((select auth.uid())=id and (select playground_private.active_session()));
create policy profile_update on public.profiles for update to authenticated using ((select auth.uid())=id and (select playground_private.active_session())) with check ((select auth.uid())=id and (select playground_private.active_session()));
create policy own_role on public.roles for select to authenticated using ((select auth.uid())=user_id and (select playground_private.active_session()));
-- Self-only account deletion: no user ID parameter, private definer, explicit grants.
-- Later phases must review retention and all new FK/storage dependencies before shipping deletion.
create function playground_private.delete_self() returns void language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();
begin
 if uid is null or not playground_private.active_session() then raise exception 'Active account required';end if;
 delete from auth.sessions where user_id=uid;
 delete from auth.users where id=uid;
 if not found then raise exception 'Account unavailable';end if;
end $$;
revoke all on function playground_private.delete_self() from public,anon,authenticated;
grant execute on function playground_private.delete_self() to authenticated;
create function public.delete_my_account() returns void language sql security invoker set search_path='' as $$select playground_private.delete_self()$$;
revoke all on function public.delete_my_account() from public,anon,authenticated;
grant execute on function public.delete_my_account() to authenticated;

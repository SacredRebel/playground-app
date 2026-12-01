-- Generate via CLI on disposable local stack before committing migration.
create table public.higher_selves(user_id uuid primary key references auth.users(id) on delete cascade,name text not null check(char_length(btrim(name)) between 1 and 60),skin text not null check(skin ~ '^#[0-9a-fA-F]{6}$'),outfit text not null check(outfit ~ '^#[0-9a-fA-F]{6}$'),hair text not null check(hair ~ '^#[0-9a-fA-F]{6}$'),path text not null check(path in ('earth','community','creative','technology')));
alter table public.higher_selves enable row level security;
revoke all on public.higher_selves from public,anon,authenticated;
grant select,insert,update on public.higher_selves to authenticated;
grant all on public.higher_selves to service_role;
create policy own_higher_self_read on public.higher_selves for select to authenticated using(user_id=(select auth.uid()) and (select playground_private.active_session()));
create policy own_higher_self_insert on public.higher_selves for insert to authenticated with check(user_id=(select auth.uid()) and (select playground_private.active_session()));
create policy own_higher_self_update on public.higher_selves for update to authenticated using(user_id=(select auth.uid()) and (select playground_private.active_session())) with check(user_id=(select auth.uid()) and (select playground_private.active_session()));

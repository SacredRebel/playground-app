-- Candidate only: validate in a local Supabase project, then generate a migration via CLI.
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default '' check(char_length(display_name)<=80),
 avatar_url text check(avatar_url is null or (char_length(avatar_url)<=2048 and avatar_url like 'https://api.dicebear.com/%')),
 region text not null default '' check(char_length(region)<=80),
 public_opt_in boolean not null default false
);
create table public.roles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 role text not null default 'participant' check(role in ('participant','steward','admin'))
);
alter table public.profiles enable row level security;
alter table public.roles enable row level security;
revoke all on public.profiles,public.roles from anon,authenticated;
grant select,insert,update on public.profiles to authenticated;
grant select on public.roles to authenticated;
create policy profile_read on public.profiles for select to authenticated using ((select auth.uid())=id);
create policy profile_insert on public.profiles for insert to authenticated with check ((select auth.uid())=id);
create policy profile_update on public.profiles for update to authenticated using ((select auth.uid())=id) with check ((select auth.uid())=id);
create policy own_role on public.roles for select to authenticated using ((select auth.uid())=user_id);
-- No browser role grants. Missing role is participant; server operations check explicit steward/admin.

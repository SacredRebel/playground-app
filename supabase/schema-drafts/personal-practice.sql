-- B-06 additive candidate; use CLI-generated migration in disposable CI.
-- Personal self-reports are never verified contributions or token rewards.
create table public.personal_goals (
 user_id uuid not null references auth.users(id) on delete cascade,
 goal_id uuid not null,
 title text not null check(char_length(title) between 1 and 120 and char_length(btrim(title))>=1),
 status text not null default 'active' check(status in ('active','completed','archived')),
 primary key(user_id,goal_id)
);
create table public.personal_practice_checkins (
 user_id uuid not null references auth.users(id) on delete cascade,
 practice_date date not null check(practice_date between date '2000-01-01' and date '9999-12-31'),
 completed boolean not null default false,
 minutes integer not null default 0 check(minutes between 0 and 1440),
 reflection text not null default '' check(char_length(reflection)<=1000),
 primary key(user_id,practice_date)
);
do $$
declare t text;
begin
 foreach t in array array['personal_goals','personal_practice_checkins'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
  execute format('grant select,insert,update,delete on public.%I to authenticated',t);
  execute format('grant all on public.%I to service_role',t);
  execute format('create policy own_read on public.%I for select to authenticated using (user_id=(select auth.uid()) and (select playground_private.active_session()))',t);
  execute format('create policy own_insert on public.%I for insert to authenticated with check (user_id=(select auth.uid()) and (select playground_private.active_session()))',t);
  execute format('create policy own_update on public.%I for update to authenticated using (user_id=(select auth.uid()) and (select playground_private.active_session())) with check (user_id=(select auth.uid()) and (select playground_private.active_session()))',t);
  execute format('create policy own_delete on public.%I for delete to authenticated using (user_id=(select auth.uid()) and (select playground_private.active_session()))',t);
 end loop;
end $$;

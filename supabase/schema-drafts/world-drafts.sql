-- Candidate only. Apply to disposable local database for review, not hosted.
create table public.world_drafts (
 id uuid primary key,
 owner_id uuid not null references auth.users(id) on delete cascade,
 layout jsonb not null check (jsonb_typeof(layout)='object' and octet_length(layout::text)<=64000 and layout->>'status'='concept_only' and layout->>'version'='1' and jsonb_typeof(layout->'pieces')='array' and jsonb_array_length(layout->'pieces')<=40 and char_length(btrim(layout->>'name')) between 1 and 80),
 updated_at timestamptz not null default now()
);
create index world_drafts_owner_idx on public.world_drafts(owner_id,updated_at desc);
alter table public.world_drafts enable row level security;
revoke all on public.world_drafts from public,anon,authenticated;
grant select,insert,update,delete on public.world_drafts to authenticated;
grant all on public.world_drafts to service_role;
create policy own_world_read on public.world_drafts for select to authenticated using ((select playground_private.active_session()) and owner_id=(select auth.uid()));
create policy own_world_insert on public.world_drafts for insert to authenticated with check ((select playground_private.active_session()) and owner_id=(select auth.uid()));
create policy own_world_update on public.world_drafts for update to authenticated using ((select playground_private.active_session()) and owner_id=(select auth.uid())) with check ((select playground_private.active_session()) and owner_id=(select auth.uid()));
create policy own_world_delete on public.world_drafts for delete to authenticated using ((select playground_private.active_session()) and owner_id=(select auth.uid()));
-- Before hosted release add exact piece validation, rate/storage quotas, audit and advisor checks.

-- Candidate; test locally before generating migration.
create table public.missions (
 id text not null,version integer not null check(version>0),status text not null default 'draft' check(status in ('draft','published','paused','retired')),
 title text not null,category text not null,difficulty text not null check(difficulty in ('beginner','intermediate','advanced')),
 expected_minutes integer not null check(expected_minutes>0),xp integer not null check(xp between 0 and 250),
 steps jsonb not null default '[]',success_criteria text not null,evidence_requirements jsonb not null default '[]',
 safety_notes text not null,required_permissions text not null,accessibility_notes text not null,region_scope text not null,
 capacity integer check(capacity>0),ends_at timestamptz,primary key(id,version),
 check(jsonb_typeof(steps)='array' and jsonb_typeof(evidence_requirements)='array'),
 check(status='draft' or (jsonb_array_length(steps)>0 and jsonb_array_length(evidence_requirements)>0 and capacity is not null and ends_at is not null))
);
alter table public.missions enable row level security;
revoke all on public.missions from anon,authenticated;
grant select on public.missions to anon,authenticated;
create policy published_catalog on public.missions for select to anon,authenticated using (status='published');
create function public.prevent_published_edit() returns trigger language plpgsql set search_path='' as $$ begin
 if old.status <> 'draft' and (to_jsonb(old)-'status') is distinct from (to_jsonb(new)-'status') then raise exception 'Published version immutable'; end if;
 if old.status <> 'draft' and new.status='draft' then raise exception 'Cannot revert to draft'; end if;
 return new; end $$;
create trigger mission_version_immutable before update on public.missions for each row execute function public.prevent_published_edit();
-- Draft import and staff publishing need server authorization and explicit steward approval. No public mutation grants.

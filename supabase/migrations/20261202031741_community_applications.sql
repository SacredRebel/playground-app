-- Private community intake. Not a public node, land claim, or financial offer.
create table public.community_applications(
 id uuid primary key,
 applicant uuid not null references auth.users(id) on delete cascade,
 name text not null check(char_length(btrim(name)) between 2 and 120),
 region text not null check(region in ('africa','asia','europe','north-america','south-america','oceania')),
 kind text not null check(kind in ('landowner','community-founder','partner')),
 summary text not null check(char_length(btrim(summary)) between 20 and 1000),
 status text not null default 'pending' check(status in ('pending','accepted_for_review','declined','withdrawn')),
 created_at timestamptz not null default now(),
 reviewed_at timestamptz,
 reviewer uuid references auth.users(id) on delete set null
);
alter table public.community_applications enable row level security;
revoke all on public.community_applications from public,anon,authenticated;
grant select on public.community_applications to authenticated;
grant all on public.community_applications to service_role;
create policy application_private_read on public.community_applications for select to authenticated
 using((select playground_private.active_session()) and (applicant=(select auth.uid()) or (select playground_private.is_program_admin())));
create function playground_private.submit_community_application(p_id uuid,p_name text,p_region text,p_kind text,p_summary text,p_consent boolean) returns uuid
 language plpgsql security definer set search_path='' as $$
 declare prior public.community_applications%rowtype;
 begin
 if not playground_private.active_session() or p_consent is distinct from true then raise exception 'Active account and consent required';end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,982));
 select * into prior from public.community_applications where id=p_id;
 if found then
  if prior.applicant=auth.uid() and prior.name=btrim(p_name) and prior.region=p_region and prior.kind=p_kind and prior.summary=btrim(p_summary) then return prior.id;end if;
  raise exception 'Application unavailable';
 end if;
 if (select count(*) from public.community_applications where applicant=auth.uid() and created_at>now()-interval '24 hours')>=3 then raise exception 'Application limit reached';end if;
 insert into public.community_applications(id,applicant,name,region,kind,summary) values(p_id,auth.uid(),btrim(p_name),p_region,p_kind,btrim(p_summary));
 return p_id;
 end $$;
create function playground_private.decide_community_application(p_id uuid,p_decision text) returns void
 language plpgsql security definer set search_path='' as $$
 begin
 if not playground_private.active_session() then raise exception 'Active account required';end if;
 if p_decision='withdrawn' then
  update public.community_applications set status='withdrawn' where id=p_id and applicant=auth.uid() and status='pending';
 elsif p_decision in ('accepted_for_review','declined') and playground_private.is_program_admin() then
  update public.community_applications set status=p_decision,reviewed_at=now(),reviewer=auth.uid() where id=p_id and applicant<>auth.uid() and status='pending';
 else raise exception 'Unauthorized decision';end if;
 if not found then raise exception 'Pending application unavailable';end if;
 end $$;
revoke all on function playground_private.submit_community_application(uuid,text,text,text,text,boolean),playground_private.decide_community_application(uuid,text) from public,anon,authenticated;
grant execute on function playground_private.submit_community_application(uuid,text,text,text,text,boolean),playground_private.decide_community_application(uuid,text) to authenticated;
create function public.submit_community_application(p_id uuid,p_name text,p_region text,p_kind text,p_summary text,p_consent boolean) returns uuid language sql security invoker set search_path='' as $$select playground_private.submit_community_application(p_id,p_name,p_region,p_kind,p_summary,p_consent)$$;
create function public.decide_community_application(p_id uuid,p_decision text) returns void language sql security invoker set search_path='' as $$select playground_private.decide_community_application(p_id,p_decision)$$;
revoke all on function public.submit_community_application(uuid,text,text,text,text,boolean),public.decide_community_application(uuid,text) from public,anon,authenticated;
grant execute on function public.submit_community_application(uuid,text,text,text,text,boolean),public.decide_community_application(uuid,text) to authenticated;

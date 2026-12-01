-- Devnet QA only. This migration has NO transfer or production activation path.
create table public.wallet_links(user_id uuid primary key references auth.users(id) on delete cascade,address text not null unique check(address ~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$'),verified_at timestamptz not null default now());
create table public.wallet_challenges(id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,session_id uuid not null,address text not null,origin text not null,expires_at timestamptz not null,used boolean not null default false);
create table public.reward_qa_control(singleton boolean primary key default true check(singleton),enabled boolean not null default false);
insert into public.reward_qa_control values(true,false);
create table public.reward_qa_budgets(id uuid primary key default gen_random_uuid(),mint text not null check(mint~'^[1-9A-HJ-NP-Za-km-z]{32,44}$'),funded bigint not null check(funded>0 and funded<=9000000000000000),reserved bigint not null default 0 check(reserved>=0 and reserved<=funded),settled bigint not null default 0 check(settled>=0 and reserved+settled<=funded),funding_reference text not null check(char_length(funding_reference) between 1 and 200));
create table public.reward_qa_offers(id uuid primary key default gen_random_uuid(),budget_id uuid not null references public.reward_qa_budgets(id),mission_id text not null,version int not null,amount bigint not null check(amount>0 and amount<=9000000000000000),max_claims int not null check(max_claims between 1 and 10000),ends_at timestamptz not null,enabled boolean not null default false,foreign key(mission_id,version) references public.missions(id,version));
-- One intent per verified instance. Do not cascade-delete financial reservations on account deletion.
create table public.reward_qa_intents(id uuid primary key default gen_random_uuid(),instance_id uuid not null unique,participant uuid,offer_id uuid not null references public.reward_qa_offers(id),budget_id uuid not null references public.reward_qa_budgets(id),address text not null,mint text not null,amount bigint not null check(amount>0),state text not null default 'reserved' check(state in ('reserved','prepared','submitted','finalized','cancelled')),plan jsonb,message_hash text check(message_hash is null or message_hash~'^[a-f0-9]{64} uuid not null,created_at timestamptz not null default now());
create table public.reward_qa_events(id bigint generated always as identity primary key,intent_id uuid not null references public.reward_qa_intents(id),kind text not null check(kind in ('reserved','prepared','submitted','finalized','cancelled')),created_at timestamptz not null default now(),unique(intent_id,kind));
do $$declare t text;begin foreach t in array array['wallet_links','wallet_challenges','reward_qa_control','reward_qa_budgets','reward_qa_offers','reward_qa_intents','reward_qa_events'] loop execute format('alter table public.%I enable row level security',t);execute format('revoke all on public.%I from public,anon,authenticated',t);execute format('grant all on public.%I to service_role',t);end loop;end $$;
grant select on public.wallet_links to authenticated;
create policy own_wallet on public.wallet_links for select to authenticated using(user_id=(select auth.uid()) and (select playground_private.active_session()));
-- Only the trusted edge function calls these, after auth.getUser and Ed25519 validation.
create function playground_private.new_wallet_challenge(p_user uuid,p_session uuid,p_address text,p_origin text) returns jsonb language plpgsql security definer set search_path='' as $$
declare c public.wallet_challenges%rowtype;
begin
 if not exists(select 1 from auth.sessions where id=p_session and user_id=p_user and (not_after is null or not_after>now())) then raise exception 'Session unavailable';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,80));
 delete from public.wallet_challenges where user_id=p_user and expires_at<now();
 if (select count(*) from public.wallet_challenges where user_id=p_user)>=5 then raise exception 'Challenge limit reached';end if;
 insert into public.wallet_challenges(user_id,session_id,address,origin,expires_at) values(p_user,p_session,p_address,p_origin,now()+interval '2 minutes') returning * into c;
 return jsonb_build_object('id',c.id,'address',c.address,'origin',c.origin,'expiresAt',to_char(c.expires_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
end $$;
create function playground_private.confirm_wallet(p_user uuid,p_session uuid,p_id uuid,p_address text,p_origin text) returns void language plpgsql security definer set search_path='' as $$
declare c public.wallet_challenges%rowtype;
begin
 if not exists(select 1 from auth.sessions where id=p_session and user_id=p_user and (not_after is null or not_after>now())) then raise exception 'Session unavailable';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,80));
 select * into c from public.wallet_challenges where id=p_id and user_id=p_user and session_id=p_session and address=p_address and origin=p_origin and not used and expires_at>now() for update;
 if not found then raise exception 'Challenge invalid';end if;
 if exists(select 1 from public.reward_qa_intents where participant=p_user and state in ('reserved','prepared','submitted') and address<>p_address) then raise exception 'Resolve existing reservation before changing wallet';end if;
 insert into public.wallet_links(user_id,address) values(p_user,p_address) on conflict(user_id) do update set address=excluded.address,verified_at=now();
 update public.wallet_challenges set used=true where id=p_id;
end $$;
create function public.new_wallet_challenge(p_user uuid,p_session uuid,p_address text,p_origin text) returns jsonb language sql security invoker set search_path='' as $$select playground_private.new_wallet_challenge(p_user,p_session,p_address,p_origin)$$;
create function public.confirm_wallet(p_user uuid,p_session uuid,p_id uuid,p_address text,p_origin text) returns void language sql security invoker set search_path='' as $$select playground_private.confirm_wallet(p_user,p_session,p_id,p_address,p_origin)$$;
grant usage on schema playground_private to service_role;
revoke all on function playground_private.new_wallet_challenge(uuid,uuid,text,text),playground_private.confirm_wallet(uuid,uuid,uuid,text,text),public.new_wallet_challenge(uuid,uuid,text,text),public.confirm_wallet(uuid,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function playground_private.new_wallet_challenge(uuid,uuid,text,text),playground_private.confirm_wallet(uuid,uuid,uuid,text,text),public.new_wallet_challenge(uuid,uuid,text,text),public.confirm_wallet(uuid,uuid,uuid,text,text) to service_role;
-- Service-only QA reservation. A human-approved test offer is required; no user-supplied amount or recipient.
create function public.reserve_reward_qa(p_instance uuid,p_offer uuid,p_approver uuid) returns uuid language plpgsql security invoker set search_path='' as $$
declare v public.verified_contributions%rowtype;o public.reward_qa_offers%rowtype;b public.reward_qa_budgets%rowtype;w public.wallet_links%rowtype;i public.reward_qa_intents%rowtype;
begin
 if not exists(select 1 from public.reward_qa_control where singleton and enabled for share) then raise exception 'QA rewards paused';end if;
 if not exists(select 1 from public.roles where user_id=p_approver and role='admin') then raise exception 'Approved QA operator required';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_instance::text,81));
 select * into i from public.reward_qa_intents where instance_id=p_instance;
 if found then if i.offer_id<>p_offer or i.state<>'reserved' then raise exception 'Intent already exists';end if;return i.id;end if;
 select * into v from public.verified_contributions where instance_id=p_instance;
 if not found or v.participant=p_approver or v.reviewer=p_approver then raise exception 'Independent approval and verified contribution required';end if;
 perform pg_advisory_xact_lock(hashtextextended(v.participant::text,80));
 select * into w from public.wallet_links where user_id=v.participant;
 if not found then raise exception 'Verified wallet required';end if;
 select * into o from public.reward_qa_offers where id=p_offer and enabled and ends_at>now() and mission_id=v.mission_id and version=v.version for update;
 if not found then raise exception 'Offer unavailable';end if;
 select * into b from public.reward_qa_budgets where id=o.budget_id for update;
 if b.reserved+b.settled+o.amount>b.funded or (select count(*) from public.reward_qa_intents where offer_id=o.id and state<>'cancelled')>=o.max_claims then raise exception 'QA budget or cap exhausted';end if;
 update public.reward_qa_budgets set reserved=reserved+o.amount where id=b.id;
 insert into public.reward_qa_intents(instance_id,participant,offer_id,budget_id,address,mint,amount,approved_by) values(p_instance,v.participant,o.id,b.id,w.address,b.mint,o.amount,p_approver) returning * into i;
 insert into public.reward_qa_events(intent_id,kind) values(i.id,'reserved');
 return i.id;
end $$;
create function public.cancel_reward_qa(p_intent uuid) returns void language plpgsql security invoker set search_path='' as $$
declare i public.reward_qa_intents%rowtype;
begin
 select * into i from public.reward_qa_intents where id=p_intent for update;
 if not found then raise exception 'Intent unavailable';end if;
 if i.state='cancelled' then return;end if;
 if i.state<>'reserved' then raise exception 'Prepared or submitted intent cannot be cancelled; reconciliation required';end if;
 -- No broadcasting exists in this QA schema, so cancellation is safe. Future submitted states must never use this path.
 update public.reward_qa_budgets set reserved=reserved-i.amount where id=i.budget_id;
 update public.reward_qa_intents set state='cancelled' where id=i.id;
 insert into public.reward_qa_events(intent_id,kind) values(i.id,'cancelled');
end $$;
revoke all on function public.reserve_reward_qa(uuid,uuid,uuid),public.cancel_reward_qa(uuid) from public,anon,authenticated;
grant execute on function public.reserve_reward_qa(uuid,uuid,uuid),public.cancel_reward_qa(uuid) to service_role;
create function playground_private.reward_status(p_instance uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare i public.reward_qa_intents%rowtype;
begin
 if not playground_private.active_session() or not exists(select 1 from public.mission_instances where id=p_instance and participant=auth.uid()) then raise exception 'Access denied';end if;
 select * into i from public.reward_qa_intents where instance_id=p_instance and participant=auth.uid();
 if not found then return jsonb_build_object('state','not_eligible','offerId',null,'approvedBaseUnits',null,'mint',null,'network',null,'finalizedSignature',null);end if;
 return jsonb_build_object('state',i.state,'offerId',i.offer_id,'approvedBaseUnits',i.amount::text,'mint',i.mint,'network','devnet','finalizedSignature',case when i.state='finalized' then i.signature else null end);
end $;
create function public.get_reward_status(p_instance uuid) returns jsonb language sql stable security invoker set search_path='' as $$select playground_private.reward_status(p_instance)$$;
revoke all on function playground_private.reward_status(uuid),public.get_reward_status(uuid) from public,anon,authenticated;
grant execute on function playground_private.reward_status(uuid),public.get_reward_status(uuid) to authenticated;
),signature text unique,finalized_slot bigint,approved_by uuid not null,created_at timestamptz not null default now());
create table public.reward_qa_events(id bigint generated always as identity primary key,intent_id uuid not null references public.reward_qa_intents(id),kind text not null check(kind in ('reserved','cancelled')),created_at timestamptz not null default now(),unique(intent_id,kind));
do $$declare t text;begin foreach t in array array['wallet_links','wallet_challenges','reward_qa_control','reward_qa_budgets','reward_qa_offers','reward_qa_intents','reward_qa_events'] loop execute format('alter table public.%I enable row level security',t);execute format('revoke all on public.%I from public,anon,authenticated',t);execute format('grant all on public.%I to service_role',t);end loop;end $$;
grant select on public.wallet_links to authenticated;
create policy own_wallet on public.wallet_links for select to authenticated using(user_id=(select auth.uid()) and (select playground_private.active_session()));
-- Only the trusted edge function calls these, after auth.getUser and Ed25519 validation.
create function playground_private.new_wallet_challenge(p_user uuid,p_session uuid,p_address text,p_origin text) returns jsonb language plpgsql security definer set search_path='' as $$
declare c public.wallet_challenges%rowtype;
begin
 if not exists(select 1 from auth.sessions where id=p_session and user_id=p_user and (not_after is null or not_after>now())) then raise exception 'Session unavailable';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,80));
 delete from public.wallet_challenges where user_id=p_user and expires_at<now();
 if (select count(*) from public.wallet_challenges where user_id=p_user)>=5 then raise exception 'Challenge limit reached';end if;
 insert into public.wallet_challenges(user_id,session_id,address,origin,expires_at) values(p_user,p_session,p_address,p_origin,now()+interval '2 minutes') returning * into c;
 return jsonb_build_object('id',c.id,'address',c.address,'origin',c.origin,'expiresAt',to_char(c.expires_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
end $$;
create function playground_private.confirm_wallet(p_user uuid,p_session uuid,p_id uuid,p_address text,p_origin text) returns void language plpgsql security definer set search_path='' as $$
declare c public.wallet_challenges%rowtype;
begin
 if not exists(select 1 from auth.sessions where id=p_session and user_id=p_user and (not_after is null or not_after>now())) then raise exception 'Session unavailable';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,80));
 select * into c from public.wallet_challenges where id=p_id and user_id=p_user and session_id=p_session and address=p_address and origin=p_origin and not used and expires_at>now() for update;
 if not found then raise exception 'Challenge invalid';end if;
 if exists(select 1 from public.reward_qa_intents where participant=p_user and state='reserved' and address<>p_address) then raise exception 'Resolve existing reservation before changing wallet';end if;
 insert into public.wallet_links(user_id,address) values(p_user,p_address) on conflict(user_id) do update set address=excluded.address,verified_at=now();
 update public.wallet_challenges set used=true where id=p_id;
end $$;
create function public.new_wallet_challenge(p_user uuid,p_session uuid,p_address text,p_origin text) returns jsonb language sql security invoker set search_path='' as $$select playground_private.new_wallet_challenge(p_user,p_session,p_address,p_origin)$$;
create function public.confirm_wallet(p_user uuid,p_session uuid,p_id uuid,p_address text,p_origin text) returns void language sql security invoker set search_path='' as $$select playground_private.confirm_wallet(p_user,p_session,p_id,p_address,p_origin)$$;
grant usage on schema playground_private to service_role;
revoke all on function playground_private.new_wallet_challenge(uuid,uuid,text,text),playground_private.confirm_wallet(uuid,uuid,uuid,text,text),public.new_wallet_challenge(uuid,uuid,text,text),public.confirm_wallet(uuid,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function playground_private.new_wallet_challenge(uuid,uuid,text,text),playground_private.confirm_wallet(uuid,uuid,uuid,text,text),public.new_wallet_challenge(uuid,uuid,text,text),public.confirm_wallet(uuid,uuid,uuid,text,text) to service_role;
-- Service-only QA reservation. A human-approved test offer is required; no user-supplied amount or recipient.
create function public.reserve_reward_qa(p_instance uuid,p_offer uuid,p_approver uuid) returns uuid language plpgsql security invoker set search_path='' as $$
declare v public.verified_contributions%rowtype;o public.reward_qa_offers%rowtype;b public.reward_qa_budgets%rowtype;w public.wallet_links%rowtype;i public.reward_qa_intents%rowtype;
begin
 if not exists(select 1 from public.reward_qa_control where singleton and enabled for share) then raise exception 'QA rewards paused';end if;
 if not exists(select 1 from public.roles where user_id=p_approver and role='admin') then raise exception 'Approved QA operator required';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_instance::text,81));
 select * into i from public.reward_qa_intents where instance_id=p_instance;
 if found then if i.offer_id<>p_offer or i.state<>'reserved' then raise exception 'Intent already exists';end if;return i.id;end if;
 select * into v from public.verified_contributions where instance_id=p_instance;
 if not found or v.participant=p_approver or v.reviewer=p_approver then raise exception 'Independent approval and verified contribution required';end if;
 perform pg_advisory_xact_lock(hashtextextended(v.participant::text,80));
 select * into w from public.wallet_links where user_id=v.participant;
 if not found then raise exception 'Verified wallet required';end if;
 select * into o from public.reward_qa_offers where id=p_offer and enabled and ends_at>now() and mission_id=v.mission_id and version=v.version for update;
 if not found then raise exception 'Offer unavailable';end if;
 select * into b from public.reward_qa_budgets where id=o.budget_id for update;
 if b.reserved+o.amount>b.funded or (select count(*) from public.reward_qa_intents where offer_id=o.id and state='reserved')>=o.max_claims then raise exception 'QA budget or cap exhausted';end if;
 update public.reward_qa_budgets set reserved=reserved+o.amount where id=b.id;
 insert into public.reward_qa_intents(instance_id,participant,offer_id,budget_id,address,mint,amount,approved_by) values(p_instance,v.participant,o.id,b.id,w.address,b.mint,o.amount,p_approver) returning * into i;
 insert into public.reward_qa_events(intent_id,kind) values(i.id,'reserved');
 return i.id;
end $$;
create function public.cancel_reward_qa(p_intent uuid) returns void language plpgsql security invoker set search_path='' as $$
declare i public.reward_qa_intents%rowtype;
begin
 select * into i from public.reward_qa_intents where id=p_intent for update;
 if not found then raise exception 'Intent unavailable';end if;
 if i.state='cancelled' then return;end if;
 -- No broadcasting exists in this QA schema, so cancellation is safe. Future submitted states must never use this path.
 update public.reward_qa_budgets set reserved=reserved-i.amount where id=i.budget_id;
 update public.reward_qa_intents set state='cancelled' where id=i.id;
 insert into public.reward_qa_events(intent_id,kind) values(i.id,'cancelled');
end $$;
revoke all on function public.reserve_reward_qa(uuid,uuid,uuid),public.cancel_reward_qa(uuid) from public,anon,authenticated;
grant execute on function public.reserve_reward_qa(uuid,uuid,uuid),public.cancel_reward_qa(uuid) to service_role;
create function playground_private.reward_status(p_instance uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare i public.reward_qa_intents%rowtype;
begin
 if not playground_private.active_session() or not exists(select 1 from public.mission_instances where id=p_instance and participant=auth.uid()) then raise exception 'Access denied';end if;
 select * into i from public.reward_qa_intents where instance_id=p_instance and participant=auth.uid();
 if not found then return jsonb_build_object('state','not_eligible','offerId',null,'approvedBaseUnits',null,'mint',null,'network',null,'finalizedSignature',null);end if;
 return jsonb_build_object('state',i.state,'offerId',i.offer_id,'approvedBaseUnits',i.amount::text,'mint',i.mint,'network','devnet','finalizedSignature',null);
end $$;
create function public.get_reward_status(p_instance uuid) returns jsonb language sql stable security invoker set search_path='' as $$select playground_private.reward_status(p_instance)$$;
revoke all on function playground_private.reward_status(uuid),public.get_reward_status(uuid) from public,anon,authenticated;
grant execute on function playground_private.reward_status(uuid),public.get_reward_status(uuid) to authenticated;

-- Trusted operator only. No browser may prepare, submit, settle or release a reward.
-- The plan is checked against the reserved immutable intent and validated by the devnet operator.
create function public.prepare_reward_qa(p_intent uuid,p_plan jsonb,p_hash text) returns void language plpgsql security invoker set search_path='' as $$
declare i public.reward_qa_intents%rowtype;
begin
 if not exists(select 1 from public.reward_qa_control where singleton and enabled for share) then raise exception 'QA rewards paused';end if;
 select * into i from public.reward_qa_intents where id=p_intent for update;
 if not found then raise exception 'Intent unavailable';end if;
 if i.state='prepared' and i.plan=p_plan and i.message_hash=p_hash then return;end if;
 if i.state<>'reserved' or p_hash is null or p_hash!~'^[a-f0-9]{64}$' or p_plan is null or p_plan->>'network' is distinct from 'devnet' or p_plan->>'mint' is distinct from i.mint or p_plan->>'recipient' is distinct from i.address or p_plan->>'amount' is distinct from i.amount::text or p_plan->>'memo' is distinct from ('playground-qa:'||i.id::text) or coalesce(p_plan->>'signer','')!~'^[1-9A-HJ-NP-Za-km-z]{32,44}$' or coalesce(p_plan->>'source','')!~'^[1-9A-HJ-NP-Za-km-z]{32,44}$' or coalesce(p_plan->>'destination','')!~'^[1-9A-HJ-NP-Za-km-z]{32,44}$' or coalesce(p_plan->>'blockhash','')!~'^[1-9A-HJ-NP-Za-km-z]{32,44}$' or char_length(p_plan::text)>4000 then raise exception 'Plan does not match reservation';end if;
 update public.reward_qa_intents set state='prepared',plan=p_plan,message_hash=p_hash where id=i.id;
 insert into public.reward_qa_events(intent_id,kind) values(i.id,'prepared');
end $$;
create function public.submit_reward_qa(p_intent uuid,p_hash text,p_signature text) returns void language plpgsql security invoker set search_path='' as $$
declare i public.reward_qa_intents%rowtype;
begin
 if not exists(select 1 from public.reward_qa_control where singleton and enabled for share) then raise exception 'QA rewards paused';end if;
 select * into i from public.reward_qa_intents where id=p_intent for update;
 if not found then raise exception 'Intent unavailable';end if;
 if i.state in ('submitted','finalized') and i.signature=p_signature and i.message_hash=p_hash then return;end if;
 if i.state<>'prepared' or p_hash is distinct from i.message_hash or p_signature is null or p_signature!~'^[1-9A-HJ-NP-Za-km-z]{64,88}$' then raise exception 'Signed message does not match plan';end if;
 update public.reward_qa_intents set state='submitted',signature=p_signature where id=i.id;
 insert into public.reward_qa_events(intent_id,kind) values(i.id,'submitted');
end $$;
create function public.finalize_reward_qa(p_intent uuid,p_signature text,p_slot bigint) returns void language plpgsql security invoker set search_path='' as $$
declare i public.reward_qa_intents%rowtype;
begin
 -- Reconciliation remains available while intake is paused.
 select * into i from public.reward_qa_intents where id=p_intent for update;
 if not found then raise exception 'Intent unavailable';end if;
 if i.state='finalized' and i.signature=p_signature and i.finalized_slot=p_slot then return;end if;
 if i.state<>'submitted' or p_signature is distinct from i.signature or p_slot is null or p_slot<=0 then raise exception 'Finality does not match submitted intent';end if;
 update public.reward_qa_budgets set reserved=reserved-i.amount,settled=settled+i.amount where id=i.budget_id;
 update public.reward_qa_intents set state='finalized',finalized_slot=p_slot where id=i.id;
 insert into public.reward_qa_events(intent_id,kind) values(i.id,'finalized');
end $$;
revoke all on function public.prepare_reward_qa(uuid,jsonb,text),public.submit_reward_qa(uuid,text,text),public.finalize_reward_qa(uuid,text,bigint) from public,anon,authenticated;
grant execute on function public.prepare_reward_qa(uuid,jsonb,text),public.submit_reward_qa(uuid,text,text),public.finalize_reward_qa(uuid,text,bigint) to service_role;

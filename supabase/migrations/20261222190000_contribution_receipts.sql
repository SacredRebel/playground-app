-- Eternal sprint: on-chain contribution receipts. A receipt is a public proof, not a token: no mint, amount,
-- transfer, custody or payout. XP stays in verified_contributions and never converts.
create table public.contribution_receipts(
 instance_id uuid primary key references public.verified_contributions(instance_id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 address text not null check(address ~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$'),
 network text not null check(network in ('devnet','localnet')),
 salt text not null check(salt ~ '^[a-f0-9]{64}$'),
 commitment text not null unique check(commitment ~ '^[a-f0-9]{64}$'),
 issuer text not null check(issuer ~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$'),
 memo text not null unique check(char_length(memo) between 100 and 400),
 state text not null default 'prepared' check(state in ('prepared','finalized')),
 signature text unique check(signature ~ '^[1-9A-HJ-NP-Za-km-z]{64,88}$'),
 slot bigint check(slot>=0),
 block_time timestamptz,
 created_at timestamptz not null default now(),
 finalized_at timestamptz,
 check((state='finalized')=(signature is not null and slot is not null and finalized_at is not null))
);
create index contribution_receipts_user on public.contribution_receipts(user_id);
alter table public.contribution_receipts enable row level security;
revoke all on public.contribution_receipts from public,anon,authenticated;
grant select on public.contribution_receipts to authenticated;
grant all on public.contribution_receipts to service_role;
create policy own_receipts on public.contribution_receipts for select to authenticated
 using(user_id=(select auth.uid()) and (select playground_private.active_session()));

-- Only the contribution-receipt edge function calls these, after auth.getUser. The caller never chooses the address.
create function playground_private.prepare_contribution_receipt(p_user uuid,p_session uuid,p_instance uuid,p_address text,p_network text,p_salt text,p_commitment text,p_issuer text,p_memo text)
returns public.contribution_receipts language plpgsql security definer set search_path='' as $$
declare r public.contribution_receipts%rowtype;
begin
 if not exists(select 1 from auth.sessions where id=p_session and user_id=p_user and (not_after is null or not_after>now())) then raise exception 'Session unavailable';end if;
 -- Same lock as confirm_wallet, so the linked address cannot change underneath.
 perform pg_advisory_xact_lock(hashtextextended(p_user::text,80));
 if not exists(select 1 from public.verified_contributions where instance_id=p_instance and participant=p_user) then raise exception 'Verified contribution required';end if;
 if not exists(select 1 from public.wallet_links where user_id=p_user and address=p_address) then raise exception 'Linked wallet required';end if;
 -- A finalized receipt never changes. An unfinished one is reissued only for a different wallet or network.
 insert into public.contribution_receipts as c(instance_id,user_id,address,network,salt,commitment,issuer,memo)
 values(p_instance,p_user,p_address,p_network,p_salt,p_commitment,p_issuer,p_memo)
 on conflict(instance_id) do update set address=excluded.address,network=excluded.network,salt=excluded.salt,commitment=excluded.commitment,issuer=excluded.issuer,memo=excluded.memo,created_at=now()
 where c.state='prepared' and (c.address<>excluded.address or c.network<>excluded.network);
 select * into strict r from public.contribution_receipts where instance_id=p_instance and user_id=p_user;
 return r;
end $$;
create function playground_private.finalize_contribution_receipt(p_user uuid,p_instance uuid,p_commitment text,p_signature text,p_slot bigint,p_block_time timestamptz)
returns public.contribution_receipts language plpgsql security definer set search_path='' as $$
declare r public.contribution_receipts%rowtype;
begin
 select * into r from public.contribution_receipts where instance_id=p_instance and user_id=p_user for update;
 if not found or r.commitment<>p_commitment then raise exception 'Receipt unavailable';end if;
 if r.state='finalized' then return r;end if;
 update public.contribution_receipts set state='finalized',signature=p_signature,slot=p_slot,block_time=p_block_time,finalized_at=now() where instance_id=p_instance returning * into r;
 return r;
end $$;
create function public.prepare_contribution_receipt(p_user uuid,p_session uuid,p_instance uuid,p_address text,p_network text,p_salt text,p_commitment text,p_issuer text,p_memo text)
returns public.contribution_receipts language sql security invoker set search_path='' as $$select * from playground_private.prepare_contribution_receipt(p_user,p_session,p_instance,p_address,p_network,p_salt,p_commitment,p_issuer,p_memo)$$;
create function public.finalize_contribution_receipt(p_user uuid,p_instance uuid,p_commitment text,p_signature text,p_slot bigint,p_block_time timestamptz)
returns public.contribution_receipts language sql security invoker set search_path='' as $$select * from playground_private.finalize_contribution_receipt(p_user,p_instance,p_commitment,p_signature,p_slot,p_block_time)$$;
revoke all on function playground_private.prepare_contribution_receipt(uuid,uuid,uuid,text,text,text,text,text,text),playground_private.finalize_contribution_receipt(uuid,uuid,text,text,bigint,timestamptz),public.prepare_contribution_receipt(uuid,uuid,uuid,text,text,text,text,text,text),public.finalize_contribution_receipt(uuid,uuid,text,text,bigint,timestamptz) from public,anon,authenticated;
grant execute on function playground_private.prepare_contribution_receipt(uuid,uuid,uuid,text,text,text,text,text,text),playground_private.finalize_contribution_receipt(uuid,uuid,text,text,bigint,timestamptz),public.prepare_contribution_receipt(uuid,uuid,uuid,text,text,text,text,text,text),public.finalize_contribution_receipt(uuid,uuid,text,text,bigint,timestamptz) to service_role;

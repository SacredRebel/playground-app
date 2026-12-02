-- Service-only identity mapping candidate. No public signup or financial access.
create table playground_private.identity_link_challenges(
 nonce_digest text primary key check(nonce_digest~'^[a-f0-9]{64}$'),
 game_subject uuid not null references auth.users(id) on delete cascade,
 lemuria_subject uuid not null,
 game_session_digest text not null check(game_session_digest~'^[a-f0-9]{64}$'),
 lemuria_session_digest text not null check(lemuria_session_digest~'^[a-f0-9]{64}$'),
 expires_at timestamptz not null
);
create table playground_private.identity_links(
 game_subject uuid primary key references auth.users(id) on delete cascade,
 lemuria_subject uuid not null unique,
 consent_version text not null check(consent_version='shared-identity-v1'),
 linked_at timestamptz not null default clock_timestamp()
);
alter table playground_private.identity_link_challenges enable row level security;
alter table playground_private.identity_links enable row level security;
revoke all on playground_private.identity_link_challenges,playground_private.identity_links from public,anon,authenticated;
grant usage on schema playground_private to service_role;
grant select,insert,delete on playground_private.identity_link_challenges,playground_private.identity_links to service_role;
-- Invoker executes as trusted service role only. Real issuer/session verification is upstream.
create function public.identity_link_prepare(p_nonce text,p_game uuid,p_lemuria uuid,p_game_session text,p_lemuria_session text) returns void
language plpgsql security invoker set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(p_game::text,317));
 delete from playground_private.identity_link_challenges where game_subject=p_game and expires_at<=clock_timestamp();
 if (select count(*) from playground_private.identity_link_challenges where game_subject=p_game)>=5 then raise exception 'Challenge limit reached';end if;
 insert into playground_private.identity_link_challenges(nonce_digest,game_subject,lemuria_subject,game_session_digest,lemuria_session_digest,expires_at)
 values(p_nonce,p_game,p_lemuria,p_game_session,p_lemuria_session,clock_timestamp()+interval '2 minutes');
end $$;
create function public.identity_link_consume(p_nonce text,p_game uuid,p_lemuria uuid,p_game_session text,p_lemuria_session text,p_consent text) returns boolean
language plpgsql security invoker set search_path='' as $$
declare inserted uuid;
begin
 if p_consent is distinct from 'shared-identity-v1' then return false;end if;
 perform pg_advisory_xact_lock(hashtextextended(p_game::text,317));
 delete from playground_private.identity_link_challenges where nonce_digest=p_nonce and game_subject=p_game and lemuria_subject=p_lemuria and game_session_digest=p_game_session and lemuria_session_digest=p_lemuria_session and expires_at>clock_timestamp();
 if not found then return false;end if;
 insert into playground_private.identity_links(game_subject,lemuria_subject,consent_version) values(p_game,p_lemuria,p_consent) on conflict do nothing returning game_subject into inserted;
 return inserted is not null;
end $$;
create function public.identity_link_unlink(p_game uuid,p_lemuria uuid) returns boolean
language plpgsql security invoker set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(p_game::text,317));
 delete from playground_private.identity_links where game_subject=p_game and lemuria_subject=p_lemuria;
 if not found then return false;end if;
 -- Revoke any outstanding challenges for the game account.
 delete from playground_private.identity_link_challenges where game_subject=p_game;
 return true;
end $$;
revoke all on function public.identity_link_prepare(text,uuid,uuid,text,text),public.identity_link_consume(text,uuid,uuid,text,text,text),public.identity_link_unlink(uuid,uuid) from public,anon,authenticated;
grant execute on function public.identity_link_prepare(text,uuid,uuid,text,text),public.identity_link_consume(text,uuid,uuid,text,text,text),public.identity_link_unlink(uuid,uuid) to service_role;

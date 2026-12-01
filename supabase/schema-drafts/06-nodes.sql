-- Candidate. Public records only, no member coordinates.
create table public.nodes(id text primary key,name text not null,lat numeric not null check(lat between -90 and 90),lng numeric not null check(lng between -180 and 180),url text check(url is null or url like 'https://%' or (url like '/%' and url not like '//%')),node_type text not null,description text not null,status text not null check(status in ('verified','concept','proposal','demo')),source_url text,public_opt_in boolean not null default false,check(status<>'verified' or source_url is not null));
alter table public.nodes enable row level security;
revoke all on public.nodes from anon,authenticated;
grant select(id,name,lat,lng,url,node_type,description,status) on public.nodes to anon,authenticated;
create policy public_node on public.nodes for select to anon,authenticated using(public_opt_in);
-- No automatic import or private land access. BMR remains proposal.

-- Candidate: public read-only RPC, published records only via RLS.
create function public.list_missions(p_filters jsonb default '{}'::jsonb) returns jsonb language sql stable security invoker set search_path='' as $$
with f as (select greatest(0,coalesce((nullif(p_filters->>'cursor',''))::int,0)) off,least(50,greatest(1,coalesce((p_filters->>'limit')::int,12))) lim),
q as(select m.* from public.missions m where status='published' and (coalesce(p_filters->>'search','')='' or title ilike '%'||(p_filters->>'search')||'%') and (coalesce(p_filters->>'category','')='' or category=p_filters->>'category') and (coalesce(p_filters->>'difficulty','')='' or difficulty=p_filters->>'difficulty') and (coalesce(p_filters->>'regionScope','')='' or region_scope=p_filters->>'regionScope') and (p_filters->>'maxMinutes' is null or expected_minutes<=(p_filters->>'maxMinutes')::int) order by id,version offset (select off from f) limit (select lim+1 from f)),
numbered as(select q.*,row_number() over(order by id,version) n from q)
select jsonb_build_object('items',coalesce(jsonb_agg(jsonb_build_object('id',id,'version',version,'title',title,'category',category,'difficulty',difficulty,'expectedMinutes',expected_minutes,'xp',xp,'status',status,'rewardMode','xp_only','rewardOfferId',null) order by id,version) filter(where n<=(select lim from f)),'[]'::jsonb),'nextCursor',case when count(*)>(select lim from f) then ((select off+lim from f))::text else null end) from numbered
$$;
revoke all on function public.list_missions(jsonb) from public;
grant execute on function public.list_missions(jsonb) to anon,authenticated;
create function public.get_mission(p_ref jsonb) returns jsonb language sql stable security invoker set search_path='' as $$
select jsonb_build_object('id',id,'version',version,'title',title,'category',category,'difficulty',difficulty,'expectedMinutes',expected_minutes,'xp',xp,'status',status,'rewardMode','xp_only','rewardOfferId',null,'steps',steps,'successCriteria',success_criteria,'evidenceRequirements',evidence_requirements,'safetyNotes',safety_notes,'requiredPermissions',required_permissions,'accessibilityNotes',accessibility_notes,'regionScope',region_scope,'capacity',capacity,'endsAt',ends_at) from public.missions where status='published' and id=p_ref->>'id' and version=(p_ref->>'version')::int
$$;
revoke all on function public.get_mission(jsonb) from public;
grant execute on function public.get_mission(jsonb) to anon,authenticated;
-- No public aggregate exposed until privacy and count reconciliation tests pass.

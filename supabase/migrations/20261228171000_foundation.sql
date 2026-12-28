-- Foundation: user-owned typed study entities with optimistic versioning
begin;
create table public.study_items (
 user_id uuid not null references auth.users(id) on delete cascade,
 id uuid not null,
 kind text not null check (kind in ('error','subject','exam','review','question','attempt','study','mock','legal','plan','settings','batch','flashcard')),
 data jsonb not null check (jsonb_typeof(data)='object' and octet_length(data::text)<=120000),
 version bigint not null default 1 check (version>0),
 deleted boolean not null default false,
 updated_at timestamptz not null default now(),
 primary key(user_id,id)
);
create index study_items_kind_idx on public.study_items(user_id,kind) where not deleted;
create index study_items_due_idx on public.study_items(user_id,(data->>'proxima_revisao')) where kind='error' and not deleted;
create index study_items_updated_idx on public.study_items(user_id,updated_at);
alter table public.study_items enable row level security;
revoke all on public.study_items from anon, authenticated;
grant select,insert,update on public.study_items to authenticated;
create policy select_own on public.study_items for select to authenticated using ((select auth.uid())=user_id);
create policy insert_own on public.study_items for insert to authenticated with check ((select auth.uid())=user_id);
create policy update_own on public.study_items for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create function public.sync_study_item(p_id uuid,p_kind text,p_data jsonb,p_deleted boolean,p_version bigint)
returns setof public.study_items language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'authentication required'; end if;
 if p_version < 0 then raise exception 'invalid version'; end if;
 if p_version=0 then
  return query insert into public.study_items(user_id,id,kind,data,deleted)
   values(auth.uid(),p_id,p_kind,p_data,p_deleted) on conflict(user_id,id) do nothing returning *;
 else
  return query update public.study_items set data=p_data,deleted=p_deleted,version=version+1,updated_at=now()
   where user_id=auth.uid() and id=p_id and version=p_version and kind=p_kind returning *;
 end if;
end $$;
revoke all on function public.sync_study_item(uuid,text,jsonb,boolean,bigint) from public,anon;
grant execute on function public.sync_study_item(uuid,text,jsonb,boolean,bigint) to authenticated;
create schema if not exists cei_private;
revoke all on schema cei_private from public,anon,authenticated;
create table cei_private.ai_usage (user_id uuid not null references auth.users(id) on delete cascade, usage_day date not null, total integer not null default 0, last_call timestamptz not null default now(),primary key(user_id,usage_day));
alter table cei_private.ai_usage enable row level security;
create table cei_private.global_usage (usage_day date primary key,total integer not null default 0);
alter table cei_private.global_usage enable row level security;
grant usage on schema cei_private to service_role;
grant select,insert,update on all tables in schema cei_private to service_role;
create function public.reserve_ai_usage(p_user uuid) returns boolean language plpgsql security invoker set search_path='' as $$
declare n integer; g integer;
begin
 perform pg_advisory_xact_lock(hashtext('cei_ai_global'));
 select total into g from cei_private.global_usage where usage_day=current_date;
 if coalesce(g,0)>=200 then return false; end if;
 insert into cei_private.ai_usage(user_id,usage_day,total,last_call) values(p_user,current_date,1,now())
 on conflict(user_id,usage_day) do update set total=cei_private.ai_usage.total+1,last_call=now()
 where cei_private.ai_usage.total<20 and cei_private.ai_usage.last_call<now()-interval '8 seconds' returning total into n;
 if n is null then return false; end if;
 insert into cei_private.global_usage(usage_day,total) values(current_date,1)
 on conflict(usage_day) do update set total=cei_private.global_usage.total+1;
 return true;
end $$;
revoke all on function public.reserve_ai_usage(uuid) from public,anon,authenticated;
grant execute on function public.reserve_ai_usage(uuid) to service_role;
commit;

begin;
insert into auth.users(id,aud,role,email,created_at,updated_at)
values ('11111111-1111-4111-8111-111111111111','authenticated','authenticated','cei-test-a@example.invalid',now(),now()),
('22222222-2222-4222-8222-222222222222','authenticated','authenticated','cei-test-b@example.invalid',now(),now());
set local role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',true);
do $$ declare n integer; begin
select count(*) into n from public.sync_study_item('33333333-3333-4333-8333-333333333333','error','{"assunto":"teste A"}',false,0);
if n<>1 then raise exception 'A insert failed'; end if;
select count(*) into n from public.sync_study_item('33333333-3333-4333-8333-333333333333','error','{"assunto":"A edit"}',false,1);
if n<>1 then raise exception 'A update failed'; end if;
select count(*) into n from public.sync_study_item('33333333-3333-4333-8333-333333333333','error','{}',false,1);
if n<>0 then raise exception 'stale version accepted'; end if;
end $$;
select set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',true);
do $$ declare n integer; begin
select count(*) into n from public.study_items where id='33333333-3333-4333-8333-333333333333';
if n<>0 then raise exception 'B read A'; end if;
update public.study_items set data='{"bad":true}' where id='33333333-3333-4333-8333-333333333333';
get diagnostics n=row_count; if n<>0 then raise exception 'B updated A'; end if;
begin
insert into public.study_items(user_id,id,kind,data) values('11111111-1111-4111-8111-111111111111','44444444-4444-4444-8444-444444444444','error','{}');
raise exception 'B spoofed A';
exception when insufficient_privilege then null; end;
select count(*) into n from public.sync_study_item('33333333-3333-4333-8333-333333333333','error','{"assunto":"B own"}',false,0);
if n<>1 then raise exception 'B own insert failed'; end if;
begin update public.study_items set user_id='11111111-1111-4111-8111-111111111111' where id='33333333-3333-4333-8333-333333333333';raise exception 'owner change accepted'; exception when insufficient_privilege then null;end;
end $$;
reset role;
select 'PASS: own write, stale version, cross-user read/write and spoof blocked' as result;
rollback;

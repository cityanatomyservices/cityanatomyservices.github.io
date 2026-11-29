-- Run in a transaction, optionally appended to migration 0028 before its commit.
begin;
select set_config('test.nearby_member',gen_random_uuid()::text,true),
       set_config('test.nearby_guest',gen_random_uuid()::text,true),
       set_config('test.nearby_far',gen_random_uuid()::text,true);
insert into auth.users(id,is_anonymous,email_confirmed_at)
  values(current_setting('test.nearby_member')::uuid,false,now()),
        (current_setting('test.nearby_guest')::uuid,true,null),
        (current_setting('test.nearby_far')::uuid,true,null);
insert into public.profiles(id,handle) values(current_setting('test.nearby_member')::uuid,'Near'||left(current_setting('test.nearby_member'),8))
  on conflict(id) do update set handle=excluded.handle;
set local role authenticated;
do $$
declare
  a uuid:=current_setting('test.nearby_member')::uuid;
  b uuid:=current_setting('test.nearby_guest')::uuid;
  c uuid:=current_setting('test.nearby_far')::uuid;
  va uuid:=gen_random_uuid(); vb uuid:=gen_random_uuid(); vc uuid:=gen_random_uuid();
  r jsonb; request uuid:=gen_random_uuid(); setting jsonb:='{"scope":0,"profile":true,"visible":false}';
begin
  assert not has_schema_privilege(current_user,'nearby_private','usage');
  assert not has_function_privilege('anon','public.nearby_chat(uuid,integer,integer,integer,text,boolean,boolean,text,uuid)','execute');
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'is_anonymous',true)::text,true);
  perform public.nearby_chat(vb,0,305,305,'holly',true);
  perform public.nearby_chat(gen_random_uuid(),0,305,305,'holly',true);
  begin perform public.nearby_chat_settings(true,setting); raise exception 'Guest saved settings';
    exception when others then if sqlerrm='Guest saved settings' then raise; end if; end;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',c,'is_anonymous',true)::text,true);
  perform public.nearby_chat(vc,1,310,305,'hyde-park',true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'is_anonymous',false)::text,true);
  r:=public.nearby_chat(va,0,300,305,'downtown',true,true);
  assert r->>'name'='Near'||left(a::text,8);
  assert r->'counts'->>'1'='0' and r->'counts'->>'2'='1' and r->'counts'->>'4'='1';
  assert exists(select 1 from jsonb_array_elements(r->'people') p
    where p->>'neighborhood'='holly' and (p-'name'-'neighborhood')='{}'::jsonb);
  assert not exists(select 1 from jsonb_array_elements(r->'people') p where p->>'neighborhood'='hyde-park');
  assert public.nearby_chat_settings(true,setting)=setting and public.nearby_chat_settings()=setting;
  assert public.nearby_chat_settings(true,null) is null;
  r:=public.nearby_chat(va,0,300,305,'downtown',true,false,'Hello fixture',request);
  assert r->>'name'<>'Near'||left(a::text,8);
  r:=public.nearby_chat(va,0,300,305,'downtown',true,false,'Hello fixture',request);
  assert jsonb_array_length(r->'messages')=1;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'is_anonymous',true)::text,true);
  r:=public.nearby_chat(vb,0,305,305,'holly',true);
  assert r->'messages'->0->>'body'='Hello fixture' and r->'messages'->0->>'neighborhood'='downtown';
  assert ((r->'messages'->0)-'id'-'name'-'neighborhood'-'body'-'self')='{}'::jsonb;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',c,'is_anonymous',true)::text,true);
  r:=public.nearby_chat(vc,0,310,305,'hyde-park',true);
  assert r->'messages'='[]'::jsonb;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'is_anonymous',false)::text,true);
  perform public.nearby_chat(va);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'is_anonymous',true)::text,true);
  r:=public.nearby_chat(vb,2,305,305,'holly',true);
  assert not exists(select 1 from jsonb_array_elements(r->'people') p where p->>'neighborhood'='downtown');
  assert r->'messages'='[]'::jsonb;
end $$;
rollback;

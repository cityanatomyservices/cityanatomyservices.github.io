-- Every fixture, role and message is rolled back. No live participant receives a test post.
begin;
select set_config('tourqa.a',gen_random_uuid()::text,true),
       set_config('tourqa.b',gen_random_uuid()::text,true),
       set_config('tourqa.pro',gen_random_uuid()::text,true);
insert into auth.users(id,email,email_confirmed_at,is_anonymous)
  values(current_setting('tourqa.a')::uuid,null,null,true),(current_setting('tourqa.b')::uuid,null,null,true),
    (current_setting('tourqa.pro')::uuid,current_setting('tourqa.pro')||'@example.invalid',now(),false);
insert into billing_private.members(mode,owner_id,status,pro_until)
  values('live',current_setting('tourqa.pro')::uuid,'active',now()+interval '1 day');
update billing_private.testing_settings set visitors_enabled=false,pro_enabled=false where singleton;
set local role anon;
do $$begin
  assert not has_function_privilege(current_user,'public.tour_chat(text,uuid,uuid,text,uuid,boolean)','execute');
end$$;
reset role;
set local role authenticated;
do $$
declare
  a uuid:=current_setting('tourqa.a')::uuid; b uuid:=current_setting('tourqa.b')::uuid;
  pro uuid:=current_setting('tourqa.pro')::uuid;
  va uuid:=gen_random_uuid(); vb uuid:=gen_random_uuid(); vc uuid:=gen_random_uuid(); vp uuid:=gen_random_uuid();
  ta uuid; tb uuid; tc uuid; tp uuid; req uuid:=gen_random_uuid();
  msg text:='tour-qa-'||req::text; r jsonb; room text;
begin
  assert not has_schema_privilege(current_user,'tour_chat_private','usage');
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'is_anonymous',true)::text,true);
  foreach room in array array['1885','moontower','bogus'] loop
    begin perform public.tour_chat(room,va);raise exception 'Unauthorized room admitted';exception when insufficient_privilege then null;end;
  end loop;
  ta:=(public.tour_chat('tejano-trail',va)->>'ticket')::uuid;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'is_anonymous',true)::text,true);
  tb:=(public.tour_chat('tejano-trail',vb)->>'ticket')::uuid;
  tc:=(public.tour_chat('red-river-after-dark',vc)->>'ticket')::uuid;
  begin perform public.tour_chat('tejano-trail',va,ta);raise exception 'Borrowed ticket worked';exception when sqlstate 'PT409' then null;end;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'is_anonymous',true)::text,true);
  perform public.tour_chat('tejano-trail',va,ta,msg,req);
  r:=public.tour_chat('tejano-trail',va,ta,msg,req);
  assert (select count(*) from jsonb_array_elements(r->'messages') m where m->>'body'=msg)=1;
  begin perform public.tour_chat('red-river-after-dark',va,ta,msg,gen_random_uuid());raise exception 'Cross-tour send worked';exception when sqlstate 'PT409' then null;end;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'is_anonymous',true)::text,true);
  r:=public.tour_chat('tejano-trail',vb,tb);
  assert exists(select 1 from jsonb_array_elements(r->'messages') m where m->>'body'=msg and not (m->>'self')::boolean);
  r:=public.tour_chat('red-river-after-dark',vc,tc);
  assert not exists(select 1 from jsonb_array_elements(r->'messages') m where m->>'body'=msg);
  perform public.tour_chat('tejano-trail',vb,tb,p_leave=>true);
  begin perform public.tour_chat('tejano-trail',vb,tb,msg,gen_random_uuid());raise exception 'Left ticket posted';exception when sqlstate 'PT409' then null;end;
  r:=public.tour_chat('tejano-trail',gen_random_uuid());
  assert not exists(select 1 from jsonb_array_elements(r->'messages') m where m->>'body'=msg),'Guest history replayed';
  perform set_config('request.jwt.claims',jsonb_build_object('sub',pro,'is_anonymous',false)::text,true);
  tp:=(public.tour_chat('1885',vp)->>'ticket')::uuid;
  perform public.tour_chat('1885',vp,tp,msg,gen_random_uuid());
  r:=public.tour_chat('1885',gen_random_uuid());
  assert exists(select 1 from jsonb_array_elements(r->'messages') m where m->>'body'=msg),'Registered history missing';
  r:=public.tour_chat('moontower',gen_random_uuid());
  assert not exists(select 1 from jsonb_array_elements(r->'messages') m where m->>'body'=msg),'Pro rooms mixed';
end$$;
rollback;

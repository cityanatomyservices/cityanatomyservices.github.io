begin;
set local role anon;
do $test$
declare
  req uuid := gen_random_uuid();
  posted bigint;
  sample record;
begin
  if has_schema_privilege('anon','notes_private','usage')
     or has_schema_privilege('authenticated','notes_private','usage') then
    raise exception 'Private storage must be inaccessible';
  end if;
  posted := public.notes_post(req, '  Sample  ', E'  Testing #Austin\n#follow-up  ');
  if posted is distinct from public.notes_post(req,'Sample',E'Testing #Austin\n#follow-up') then
    raise exception 'Retry made a duplicate';
  end if;
  select * into strict sample from public.notes_feed(posted-1) where id=posted;
  if sample.author <> 'Sample' or sample.body <> E'Testing #Austin\n#follow-up'
     or sample.posted_at is null or exists(select from public.notes_feed(posted) where id=posted) then
    raise exception 'Unexpected feed entry';
  end if;
  begin
    perform public.notes_post(req,'','different');
    raise exception 'Duplicate request accepted';
  exception when sqlstate 'PT409' then null; end;
  begin
    perform public.notes_post(gen_random_uuid(),'',E' \t \n');
    raise exception 'Blank note accepted';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.notes_post(gen_random_uuid(),'',repeat('x',4001));
    raise exception 'Oversized note accepted';
  exception when invalid_parameter_value then null; end;
end $test$;
set local role authenticated;
do $test$
declare posted bigint;
begin
  posted := public.notes_post(gen_random_uuid(),null,'Second device');
  if not exists(select from public.notes_feed(posted-1) where id=posted and author='') then
    raise exception 'No anonymous attribution';
  end if;
end $test$;
reset role;
rollback;

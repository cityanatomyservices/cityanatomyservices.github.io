-- Home-map chat. Only approximate 125 m cells ever reach this schema.
begin;
create schema nearby_private;
revoke all on schema nearby_private from public, anon, authenticated;

create table nearby_private.people (
  owner_id uuid not null references auth.users on delete cascade,
  visit uuid not null,
  ticket uuid not null default gen_random_uuid(),
  cell_x integer not null, cell_y integer not null,
  neighborhood text not null,
  nickname text not null,
  reach integer not null,
  expires_at timestamptz not null,
  last_sent timestamptz,
  primary key (owner_id, visit)
);
create index nearby_people_expiry on nearby_private.people(expires_at);
create table nearby_private.messages (
  id bigint generated always as identity primary key,
  ticket uuid not null, request_id uuid not null,
  nickname text not null, neighborhood text not null, body text not null,
  audience uuid[] not null, created_at timestamptz not null default now(),
  unique (ticket, request_id)
);
create index nearby_message_audience on nearby_private.messages using gin(audience);
create index nearby_message_age on nearby_private.messages(created_at);
revoke all on all tables in schema nearby_private from public, anon, authenticated;
alter table nearby_private.messages enable row level security;
alter table nearby_private.people enable row level security;

-- Independent of the profile nickname. The same visit keeps its alias between reads.
create function nearby_private.alias(visit uuid) returns text
language sql immutable set search_path='' as $$
  select (array['Sunny','Breezy','Mossy','Lucky','Jazzy','Peachy','Cosmic','Frosty'])[1+get_byte(uuid_send(visit),0)%8]
      || (array['Otter','Robin','Wren','Fox','Cactus','Gecko','Owl','Comet'])[1+get_byte(uuid_send(visit),1)%8]
      || '-' || right(visit::text,4);
$$;

create function public.nearby_chat(p_visit uuid, p_scope integer default 1,
  p_x integer default null, p_y integer default null, p_neighborhood text default null,
  p_visible boolean default false, p_profile boolean default false,
  p_text text default null, p_request uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid();
  ranges constant integer[] := array[1,2,4,0]; -- quarter miles, zero is citywide
  label text := nearby_private.alias(p_visit);
  mine nearby_private.people;
  recipients uuid[];
  counts jsonb; people jsonb; lines jsonb := '[]';
begin
  if uid is null or p_visit is null or p_scope is null or not (p_scope = any(ranges))
    or (p_x is null) <> (p_y is null) or abs(p_x::bigint)>500 or abs(p_y::bigint)>600
    then raise exception 'Invalid chat range or area'; end if;
  if p_visible and (p_x is null or p_neighborhood is null or length(p_neighborhood) not between 1 and 64
    or not (p_neighborhood = any(array[
      'allandale','barton-hills','bouldin-creek','brentwood','central-east-austin',
      'chestnut','coronado-hills','crestview','dawson','downtown',
      'east-cesar-chavez','east-congress','east-oak-hill','franklin-park','galindo',
      'garrison-park','gateway','georgian-acres','govalle','hancock',
      'heritage-hills','highland','holly','hyde-park','johnston-terrace',
      'mckinney','mlk','mlk-183','montopolis','north-austin-civic-association',
      'north-burnet','north-lamar','north-loop','north-shoal-creek','north-university',
      'old-enfield','old-west-austin','parker-lane','pecan-springs-springdale','pleasant-valley',
      'riverside','rmma','rosedale','rosewood','south-lamar',
      'south-manchaca','south-river-city','southeast','st.-edwards','st.-john',
      'sweetbriar','triangle-state','university-hills','upper-boggy-creek','ut',
      'west-austin-neighborhood-group','west-congress','west-oak-hill','west-university','westgate',
      'windsor-hills','windsor-park','windsor-road','wooten','zilker',
      'austin'
    ]))) then raise exception 'An Austin area is required'; end if;

  if p_profile and coalesce(auth.jwt()->>'is_anonymous','true')='false' then
    select handle into label from public.profiles where id=uid;
    if label is null then raise exception 'Choose a profile nickname in Account first'; end if;
  end if;
  if p_visible then
    insert into nearby_private.people as old (owner_id,visit,cell_x,cell_y,neighborhood,nickname,reach,expires_at)
      values(uid,p_visit,p_x,p_y,p_neighborhood,label,p_scope,now()+interval '40 seconds')
      on conflict(owner_id,visit) do update set
        ticket=case when old.expires_at<=now() or old.reach<>excluded.reach or old.nickname<>excluded.nickname
                then gen_random_uuid() else old.ticket end,
        cell_x=excluded.cell_x,cell_y=excluded.cell_y,neighborhood=excluded.neighborhood,
        nickname=excluded.nickname,reach=excluded.reach,expires_at=excluded.expires_at
      returning * into mine;
  else
    delete from nearby_private.people where owner_id=uid and visit=p_visit;
  end if;

  -- Apply both people's distance choices before counting, listing or delivering.
  -- Never project locations, exact distances, account IDs or private tickets.
  with distances as (
    select p.*, sqrt(((p.cell_x-p_x)*125.0)^2+((p.cell_y-p_y)*125.0)^2) as metres
    from nearby_private.people p where p.expires_at>now() and p.owner_id<>uid
  ), available as (
    select * from distances where reach=0 or metres<=reach*402.336
  ), in_range as (
    select * from available where p_scope=0 or metres<=p_scope*402.336
  ), roster as (
    select distinct on(owner_id) nickname, neighborhood, owner_id from in_range order by owner_id,expires_at desc,visit
  )
  select (select jsonb_object_agg(r,case when r<>0 and p_x is null then null else
     (select count(distinct owner_id) from available where r=0 or metres<=r*402.336) end) from unnest(ranges) r),
    (select coalesce(jsonb_agg(jsonb_build_object('name',nickname,'neighborhood',neighborhood) order by nickname,neighborhood),'[]') from roster),
    (select coalesce(array_agg(ticket),'{}') from in_range)
    into counts,people,recipients;

  if p_text is not null then
    if mine.ticket is null or p_request is null or length(btrim(p_text)) not between 1 and 240 then
      raise exception 'Join visibly and enter a message of 1–240 characters'; end if;
    if not exists(select 1 from nearby_private.messages where ticket=mine.ticket and request_id=p_request) then
      if mine.last_sent>now()-interval '1 second' then raise exception 'Please wait before sending again'; end if;
      if cardinality(recipients)=0 then raise exception 'Nobody else is available in this range yet'; end if;
      insert into nearby_private.messages(ticket,request_id,nickname,neighborhood,body,audience)
        values(mine.ticket,p_request,label,p_neighborhood,btrim(p_text),array_append(recipients,mine.ticket));
      update nearby_private.people set last_sent=now() where owner_id=uid and visit=p_visit;
    end if;
  end if;
  if mine.ticket is not null then
    select coalesce(jsonb_agg(to_jsonb(m) order by m.id),'[]') into lines from
      (select id,nickname as name,neighborhood,body,ticket=mine.ticket as self from nearby_private.messages
       where audience @> array[mine.ticket] and created_at>now()-interval '10 minutes' order by id desc limit 100) m;
  end if;
  return jsonb_build_object('name',label,'counts',counts,'people',people,'messages',lines);
end $$;
revoke all on function public.nearby_chat(uuid,integer,integer,integer,text,boolean,boolean,text,uuid) from public,anon;
grant execute on function public.nearby_chat(uuid,integer,integer,integer,text,boolean,boolean,text,uuid) to authenticated;

create function public.nearby_chat_settings(p_write boolean default false,p_value jsonb default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
begin
  if auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous','true')<>'false' then
    raise exception 'Sign in to save chat settings'; end if;
  if p_write then
    if p_value is null then
      update public.member_preferences set settings=settings-'nearbyChat',updated_at=now() where owner_id=auth.uid();
    else
      if not (p_value ?& array['scope','profile','visible']) or jsonb_typeof(p_value)<>'object'
        or p_value->'scope' not in ('0','1','2','4') or jsonb_typeof(p_value->'profile')<>'boolean'
        or jsonb_typeof(p_value->'visible')<>'boolean' then raise exception 'Invalid chat settings'; end if;
      insert into public.member_preferences(owner_id,settings) values(auth.uid(),jsonb_build_object('nearbyChat',
        jsonb_build_object('scope',p_value->'scope','profile',p_value->'profile','visible',p_value->'visible')))
        on conflict(owner_id) do update set settings=public.member_preferences.settings||excluded.settings,updated_at=now();
    end if;
  end if;
  return (select settings->'nearbyChat' from public.member_preferences where owner_id=auth.uid());
end $$;
revoke all on function public.nearby_chat_settings(boolean,jsonb) from public,anon;
grant execute on function public.nearby_chat_settings(boolean,jsonb) to authenticated;

select cron.schedule('expire-nearby-chat','* * * * *',
  $$delete from nearby_private.people where expires_at<=now();
    delete from nearby_private.messages where created_at<=now()-interval '10 minutes';$$);
notify pgrst,'reload schema';
commit;

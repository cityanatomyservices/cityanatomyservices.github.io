-- Public tour pages share the RPC. The server controls which rooms exist and require Pro.
begin;
create table tour_chat_private.rooms (
  slug text primary key,
  requires_pro boolean not null
);
revoke all on tour_chat_private.rooms from public, anon, authenticated;
alter table tour_chat_private.rooms enable row level security;
insert into tour_chat_private.rooms(slug,requires_pro) values
  ('1885',true), ('moontower',true), ('tejano-trail',false),
  ('red-river-after-dark',false), ('south-congress-neon',false);

create or replace function public.tour_chat(
  p_room text, p_visit uuid, p_ticket uuid default null,
  p_text text default null, p_request uuid default null, p_leave boolean default false
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid();
  requires_pro boolean;
  member boolean := coalesce(auth.jwt()->>'is_anonymous'='false', false);
  mine tour_chat_private.visits;
  nickname text;
  people integer;
  lines jsonb;
begin
  select r.requires_pro into requires_pro from tour_chat_private.rooms r where r.slug=p_room;
  if uid is null or p_visit is null or not found then
    raise exception 'Unknown tour or session' using errcode='42501';
  end if;
  if p_leave then
    delete from tour_chat_private.visits where owner_id=uid and visit=p_visit and room=p_room and ticket=p_ticket;
    return '{}'::jsonb;
  end if;
  if requires_pro then
    if public.membership_read()->>'plan' is distinct from 'pro' then
      raise exception 'This room requires access to the tour' using errcode='42501';
    end if;
  end if;

  if p_ticket is null and p_text is null then
    insert into tour_chat_private.visits as v (owner_id,visit,room,expires_at)
      values(uid,p_visit,p_room,clock_timestamp()+interval '45 seconds')
      on conflict(owner_id,visit) do update set expires_at=excluded.expires_at,
        ticket=case when v.expires_at<=clock_timestamp() then gen_random_uuid() else v.ticket end,
        joined_at=case when v.expires_at<=clock_timestamp() then clock_timestamp() else v.joined_at end
        where v.room=excluded.room
      returning * into mine;
  else
    update tour_chat_private.visits set expires_at=clock_timestamp()+interval '45 seconds'
      where ticket=p_ticket and owner_id=uid and visit=p_visit and room=p_room and expires_at>clock_timestamp()
      returning * into mine;
  end if;
  if mine.ticket is null then raise exception 'Rejoin this tour chat' using errcode='PT409'; end if;
  if member then select nullif(btrim(handle),'') into nickname from public.profiles where id=uid; end if;
  -- Keep a guest recognizable when reopening this room, with a different
  -- alias on other tours. The account identifier is never sent to peers.
  nickname := coalesce(nickname,nearby_private.alias(md5(uid::text || ':' || p_room)::uuid));

  if p_text is not null then
    if p_request is null or char_length(btrim(p_text)) not between 1 and 240 then
      raise exception 'Enter 1–240 characters' using errcode='PT422';
    end if;
    -- Serialize sends from a user, including retries and separate tabs.
    perform pg_advisory_xact_lock(hashtextextended(uid::text,30));
    if not exists(select 1 from tour_chat_private.messages where room=p_room and owner_id=uid and request_id=p_request) then
      if exists(select 1 from tour_chat_private.messages where owner_id=uid and created_at>clock_timestamp()-interval '1 second') then
        raise exception 'Please wait a moment before sending again' using errcode='PT429';
      end if;
      insert into tour_chat_private.messages(room,owner_id,request_id,name,body,registered)
        values(p_room,uid,p_request,nickname,btrim(p_text),member);
    end if;
  end if;

  select count(distinct owner_id) into people from tour_chat_private.visits
    where room=p_room and expires_at>clock_timestamp();
  select coalesce(jsonb_agg(to_jsonb(m) order by m.id),'[]'::jsonb) into lines from (
    select id,name,body,created_at,owner_id=uid as self from tour_chat_private.messages
    where room=p_room and ((registered and created_at>now()-interval '30 days') or
      (not registered and created_at>=mine.joined_at and created_at>now()-interval '10 minutes'))
    order by id desc limit 75
  ) m;
  return jsonb_build_object('ticket',mine.ticket,'name',nickname,'people',people,'messages',lines);
end $$;
notify pgrst,'reload schema';
commit;

-- Each public guide has its own room in the existing map chat service.
begin;
insert into tour_chat_private.rooms(slug,requires_pro) values
  ('austin-golf',false), ('austin-vintage',false), ('austin-records',false)
on conflict (slug) do nothing;
commit;

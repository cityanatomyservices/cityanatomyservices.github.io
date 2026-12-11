begin;
insert into tour_chat_private.rooms (slug, requires_pro) values
  ('austin-wine-shops', true),
  ('austin-cheese-counters', true),
  ('austin-wine-bars-tasting-rooms', true)
on conflict (slug) do update set requires_pro = excluded.requires_pro;
commit;

begin;
insert into tour_chat_private.rooms (slug, requires_pro)
values
  ('austin-landscape-supply', true),
  ('austin-native-nurseries', true),
  ('austin-appliance-outlets', true),
  ('austin-masonry-yards', true),
  ('austin-countertop-slabs', true),
  ('austin-architectural-salvage', true),
  ('austin-specialty-lumber', true),
  ('austin-cabinets-vanities', true),
  ('austin-rainwater-irrigation', true)
on conflict (slug) do update set requires_pro = excluded.requires_pro;
commit;

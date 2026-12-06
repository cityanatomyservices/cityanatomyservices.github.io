-- Each paid guide has its own membership-checked room.
begin;
insert into tour_chat_private.rooms(slug,requires_pro) values
  ('austin-horseback-riding',true),
  ('austin-golf-courses',true),
  ('austin-bike-shops',true),
  ('austin-vintage-guitar',true),
  ('austin-toy-stores',true),
  ('PoolOpenings',true),
  ('austin-pizza',true)
on conflict (slug) do update set requires_pro=excluded.requires_pro;
commit;

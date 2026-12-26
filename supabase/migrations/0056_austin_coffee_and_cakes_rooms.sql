begin;
insert into tour_chat_private.rooms (slug, requires_pro) values
  ('austin-independent-coffee-shops', true),
  ('austin-local-coffee-roasters', true),
  ('austin-coffee-trailers', true),
  ('austin-celebration-cakes', true)
on conflict (slug) do update set requires_pro = excluded.requires_pro;
commit;

begin;
insert into tour_chat_private.rooms (slug, requires_pro) values
  ('austin-breakfast-taco-stops', true),
  ('austin-ice-cream-shops', true),
  ('austin-doughnut-kolache-shops', true),
  ('austin-local-gift-shops', true),
  ('austin-tea-matcha-boba-stops', true),
  ('austin-chocolate-candy-stops', true),
  ('austin-furniture-showrooms', true),
  ('austin-running-and-trail-shops', true),
  ('austin-art-prints-and-framing', true),
  ('austin-watch-and-clock-shops', true)
on conflict (slug) do update set requires_pro = excluded.requires_pro;
commit;

begin;
insert into tour_chat_private.rooms (slug, requires_pro)
values
  ('austin-stand-up-clubs', true),
  ('austin-improv-sketch', true),
  ('austin-open-mics-showcases', true),
  ('austin-comedy-touring-stages', true),
  ('austin-comedy-classes-jams', true)
on conflict (slug) do update set requires_pro = excluded.requires_pro;
commit;

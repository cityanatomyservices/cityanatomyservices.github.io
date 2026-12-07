begin;
insert into tour_chat_private.rooms (slug, requires_pro)
values
  ('austin-pottery-kilns', true),
  ('austin-woodworking', true),
  ('austin-sewing-fiber', true),
  ('austin-jewelry-metalsmithing', true),
  ('austin-printmaking-bookarts', true),
  ('austin-film-darkrooms', true),
  ('austin-digital-fabrication', true),
  ('highland-lakes-boat-ramps', true),
  ('highland-lakes-paddling', true),
  ('highland-lakes-marinas', true),
  ('highland-lakes-shore-fishing', true),
  ('highland-lakes-swimming', true),
  ('highland-lakes-boat-repair', true)
on conflict (slug) do update set requires_pro = excluded.requires_pro;
commit;

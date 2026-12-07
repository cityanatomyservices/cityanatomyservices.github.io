begin;
insert into tour_chat_private.rooms (slug, requires_pro)
values
  ('austin-treatment-intake', true),
  ('austin-detox-residential', true),
  ('austin-outpatient-treatment', true),
  ('austin-addiction-medication', true),
  ('austin-youth-family-recovery', true),
  ('austin-peer-harm-reduction', true)
on conflict (slug) do update set requires_pro = excluded.requires_pro;
commit;

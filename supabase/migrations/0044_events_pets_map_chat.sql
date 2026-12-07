begin;
insert into tour_chat_private.rooms (slug, requires_pro)
values
  ('austin-wedding-event-venues', true),
  ('austin-private-dining', true),
  ('austin-party-event-rentals', true),
  ('austin-event-catering', true),
  ('austin-event-flowers', true),
  ('austin-event-sound-lighting', true),
  ('austin-off-leash-dog-parks', true),
  ('austin-pet-boarding-daycare', true),
  ('austin-groomers-dog-washes', true),
  ('austin-dog-training-agility', true),
  ('austin-low-cost-pet-clinics', true)
on conflict (slug) do update set requires_pro = excluded.requires_pro;
commit;

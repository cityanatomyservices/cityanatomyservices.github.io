begin;
insert into tour_chat_private.rooms (slug, requires_pro)
values
  ('austin-adhd-assessment', true),
  ('austin-adhd-prescribers', true),
  ('austin-adhd-therapy', true),
  ('austin-adhd-school-access', true),
  ('austin-neurology-referrals', true)
on conflict (slug) do update set requires_pro = excluded.requires_pro;
commit;

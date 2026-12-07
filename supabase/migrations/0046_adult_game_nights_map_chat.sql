begin;
insert into tour_chat_private.rooms (slug, requires_pro)
values
  ('austin-escape-mysteries', true),
  ('austin-team-challenges', true),
  ('austin-arcades-pinball', true),
  ('austin-social-mini-golf', true),
  ('austin-trivia-bingo', true)
on conflict (slug) do update set requires_pro = excluded.requires_pro;
commit;

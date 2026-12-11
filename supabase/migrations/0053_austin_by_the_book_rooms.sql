begin;
insert into tour_chat_private.rooms (slug, requires_pro) values
  ('austin-bookshops-used-books', true),
  ('austin-zines-art-books', true),
  ('texas-history-old-austin', true)
on conflict (slug) do update set requires_pro = excluded.requires_pro;
commit;

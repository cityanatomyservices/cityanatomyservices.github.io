begin;
insert into tour_chat_private.rooms (slug, requires_pro)
values ('austin-hifi', true)
on conflict (slug) do update set requires_pro = excluded.requires_pro;
commit;

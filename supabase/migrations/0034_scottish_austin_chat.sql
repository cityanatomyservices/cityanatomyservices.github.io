-- A public room dedicated to the Scottish Austin walking and biking tour.
begin;
insert into tour_chat_private.rooms(slug,requires_pro)
values ('austin-scottish-history',false)
on conflict (slug) do nothing;
commit;

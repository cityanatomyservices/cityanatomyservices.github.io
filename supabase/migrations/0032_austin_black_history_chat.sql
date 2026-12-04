-- A public room dedicated to the Austin Black History walking and biking tour.
begin;
insert into tour_chat_private.rooms(slug,requires_pro)
values ('austin-black-history',false)
on conflict (slug) do nothing;
commit;

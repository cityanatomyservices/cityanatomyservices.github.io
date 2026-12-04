-- A public room dedicated to the Austin German History walking and biking tour.
begin;
insert into tour_chat_private.rooms(slug,requires_pro)
values ('austin-german-history',false)
on conflict (slug) do nothing;
commit;

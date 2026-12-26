-- Every fixture, role and message is rolled back. No live participant receives a test post.
begin;
select set_config('tourqa.a',gen_random_uuid()::text,true),
       set_config('tourqa.b',gen_random_uuid()::text,true),
       set_config('tourqa.pro',gen_random_uuid()::text,true),
       set_config('tourqa.reader',gen_random_uuid()::text,true);
insert into auth.users(id,email,email_confirmed_at,is_anonymous)
  values(current_setting('tourqa.a')::uuid,null,null,true),(current_setting('tourqa.b')::uuid,null,null,true),
    (current_setting('tourqa.pro')::uuid,current_setting('tourqa.pro')||'@example.invalid',now(),false),
    (current_setting('tourqa.reader')::uuid,current_setting('tourqa.reader')||'@example.invalid',now(),false);
insert into billing_private.members(mode,owner_id,status,pro_until)
  values('live',current_setting('tourqa.pro')::uuid,'active',now()+interval '1 day'),
        ('live',current_setting('tourqa.reader')::uuid,'active',now()+interval '1 day');
update billing_private.testing_settings set visitors_enabled=false,pro_enabled=false where singleton;
set local role anon;
do $$begin
  assert not has_function_privilege(current_user,'public.tour_chat(text,uuid,uuid,text,uuid,boolean)','execute');
end$$;
reset role;
set local role authenticated;
do $$
declare
  a uuid:=current_setting('tourqa.a')::uuid; b uuid:=current_setting('tourqa.b')::uuid;
  pro uuid:=current_setting('tourqa.pro')::uuid;
  va uuid:=gen_random_uuid(); vb uuid:=gen_random_uuid(); vc uuid:=gen_random_uuid(); vp uuid:=gen_random_uuid();
  ta uuid; tb uuid; tc uuid; tp uuid; req uuid:=gen_random_uuid();
  msg text:='tour-qa-'||req::text; r jsonb; room text; other_room text;
  paid_guides text[]:=array['austin-horseback-riding','austin-golf-courses','austin-bike-shops','austin-vintage-guitar','austin-toy-stores','PoolOpenings','austin-pizza','austin-high-fashion','austin-boot-trail','austin-hifi','austin-spas-and-hot-tubs','austin-exercise',
    'austin-landscape-supply',
    'austin-native-nurseries',
    'austin-appliance-outlets',
    'austin-masonry-yards',
    'austin-countertop-slabs',
    'austin-architectural-salvage',
    'austin-specialty-lumber',
    'austin-cabinets-vanities',
    'austin-rainwater-irrigation',
    'austin-pottery-kilns',
    'austin-woodworking',
    'austin-sewing-fiber',
    'austin-jewelry-metalsmithing',
    'austin-printmaking-bookarts',
    'austin-film-darkrooms',
    'austin-digital-fabrication',
    'highland-lakes-boat-ramps',
    'highland-lakes-paddling',
    'highland-lakes-marinas',
    'highland-lakes-shore-fishing',
    'highland-lakes-swimming',
    'highland-lakes-boat-repair',
    'austin-wedding-event-venues',
    'austin-private-dining',
    'austin-party-event-rentals',
    'austin-event-catering',
    'austin-event-flowers',
    'austin-event-sound-lighting',
    'austin-off-leash-dog-parks',
    'austin-pet-boarding-daycare',
    'austin-groomers-dog-washes',
    'austin-dog-training-agility',
    'austin-low-cost-pet-clinics',
    'austin-butchers-brisket',
    'austin-cooking-wood',
    'austin-smokers-grills',
    'austin-barbecue-provisions',
    'austin-barbecue-classes',
    'austin-sell-consign',
    'austin-donate-household',
    'austin-hard-to-recycle',
    'austin-moving-containers',
    'austin-bulky-items',
    'austin-tortillas-masa',
    'austin-east-asian-groceries',
    'austin-south-asian-groceries',
    'austin-mediterranean-markets',
    'austin-flour-baking',
    'austin-kids-resale',
    'austin-family-gear-rentals',
    'austin-play-lending',
    'austin-youth-sports-resale',
    'austin-kids-gear-buyback',
    'austin-boot-shoe-repair',
    'austin-denim-alterations',
    'austin-bag-leather-repair',
    'austin-edge-sharpening',
    'austin-lamp-appliance-repair',
    'austin-rehearsal-rooms',
    'austin-instrument-hire',
    'austin-instrument-repair',
    'austin-recording-rooms',
    'austin-jams-open-mics',
    'austin-board-game-libraries',
    'austin-trading-card-play',
    'austin-role-playing-tables',
    'austin-miniatures-paint',
    'austin-book-a-game-table',
    'austin-escape-mysteries',
    'austin-team-challenges',
    'austin-arcades-pinball',
    'austin-social-mini-golf',
    'austin-trivia-bingo',
    'austin-stand-up-clubs',
    'austin-improv-sketch',
    'austin-open-mics-showcases',
    'austin-comedy-touring-stages',
    'austin-comedy-classes-jams',
    'austin-treatment-intake',
    'austin-detox-residential',
    'austin-outpatient-treatment',
    'austin-addiction-medication',
    'austin-youth-family-recovery',
    'austin-peer-harm-reduction',
    'austin-adhd-assessment',
    'austin-adhd-prescribers',
    'austin-adhd-therapy',
    'austin-adhd-school-access',
    'austin-neurology-referrals',
    'austin-auto-repair',
    'austin-auto-dealerships',
    'austin-bookshops-used-books',
    'austin-zines-art-books',
    'texas-history-old-austin',
    'austin-wine-shops',
    'austin-cheese-counters',
    'austin-wine-bars-tasting-rooms',
    'austin-independent-coffee-shops',
    'austin-local-coffee-roasters',
    'austin-coffee-trailers',
    'austin-celebration-cakes',
    'austin-breakfast-taco-stops',
    'austin-ice-cream-shops',
    'austin-doughnut-kolache-shops',
    'austin-local-gift-shops',
    'austin-tea-matcha-boba-stops',
    'austin-chocolate-candy-stops',
    'austin-furniture-showrooms',
    'austin-running-and-trail-shops',
    'austin-art-prints-and-framing',
    'austin-watch-and-clock-shops'];
  rooms text[]:=array['1885','moontower','tejano-trail','red-river-after-dark','south-congress-neon','austin-black-history','austin-german-history','austin-scottish-history','austin-golf','austin-vintage','austin-records'] || paid_guides;
begin
  assert not has_schema_privilege(current_user,'tour_chat_private','usage');
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'is_anonymous',true)::text,true);
  foreach room in array (array['1885','moontower','bogus'] || paid_guides) loop
    begin perform public.tour_chat(room,va);raise exception 'Unauthorized room admitted';exception when insufficient_privilege then null;end;
  end loop;
  ta:=(public.tour_chat('tejano-trail',va)->>'ticket')::uuid;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'is_anonymous',true)::text,true);
  tb:=(public.tour_chat('tejano-trail',vb)->>'ticket')::uuid;
  tc:=(public.tour_chat('red-river-after-dark',vc)->>'ticket')::uuid;
  begin perform public.tour_chat('tejano-trail',va,ta);raise exception 'Borrowed ticket worked';exception when sqlstate 'PT409' then null;end;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'is_anonymous',true)::text,true);
  perform public.tour_chat('tejano-trail',va,ta,msg,req);
  r:=public.tour_chat('tejano-trail',va,ta,msg,req);
  assert (select count(*) from jsonb_array_elements(r->'messages') m where m->>'body'=msg)=1;
  begin perform public.tour_chat('red-river-after-dark',va,ta,msg,gen_random_uuid());raise exception 'Cross-tour send worked';exception when sqlstate 'PT409' then null;end;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'is_anonymous',true)::text,true);
  r:=public.tour_chat('tejano-trail',vb,tb);
  assert exists(select 1 from jsonb_array_elements(r->'messages') m where m->>'body'=msg and not (m->>'self')::boolean);
  r:=public.tour_chat('red-river-after-dark',vc,tc);
  assert not exists(select 1 from jsonb_array_elements(r->'messages') m where m->>'body'=msg);
  perform public.tour_chat('tejano-trail',vb,tb,p_leave=>true);
  begin perform public.tour_chat('tejano-trail',vb,tb,msg,gen_random_uuid());raise exception 'Left ticket posted';exception when sqlstate 'PT409' then null;end;
  r:=public.tour_chat('tejano-trail',gen_random_uuid());
  assert not exists(select 1 from jsonb_array_elements(r->'messages') m where m->>'body'=msg),'Guest history replayed';
  -- Two visible golf maps receive the same guest message. A record map open
  -- for the same reader has its own visit and sees only that map's feed.
  vb:=gen_random_uuid(); vc:=gen_random_uuid();
  tb:=(public.tour_chat('austin-golf',vb)->>'ticket')::uuid;
  tc:=(public.tour_chat('austin-records',vc)->>'ticket')::uuid;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'is_anonymous',true)::text,true);
  va:=gen_random_uuid(); ta:=(public.tour_chat('austin-golf',va)->>'ticket')::uuid;
  perform pg_sleep(1.05);
  msg:='golf-qa-'||gen_random_uuid()::text;
  perform public.tour_chat('austin-golf',va,ta,msg,gen_random_uuid());
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'is_anonymous',true)::text,true);
  r:=public.tour_chat('austin-golf',vb,tb);
  assert exists(select 1 from jsonb_array_elements(r->'messages') m where m->>'body'=msg);
  r:=public.tour_chat('austin-records',vc,tc);
  assert not exists(select 1 from jsonb_array_elements(r->'messages') m where m->>'body'=msg);
  foreach room in array rooms loop
    -- Respect the account-wide one-second send interval when changing rooms.
    if room <> rooms[1] then perform pg_sleep(1.05); end if;
    other_room:=rooms[1 + array_position(rooms,room) % cardinality(rooms)];
    perform set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('tourqa.reader'),'is_anonymous',false)::text,true);
    vb:=gen_random_uuid(); tb:=(public.tour_chat(room,vb)->>'ticket')::uuid;
    vc:=gen_random_uuid(); tc:=(public.tour_chat(other_room,vc)->>'ticket')::uuid;
    perform set_config('request.jwt.claims',jsonb_build_object('sub',pro,'is_anonymous',false)::text,true);
    vp:=gen_random_uuid(); msg:='tour-qa-'||room||'-'||req::text;
    tp:=(public.tour_chat(room,vp)->>'ticket')::uuid;
    perform public.tour_chat(room,vp,tp,msg,gen_random_uuid());
    perform set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('tourqa.reader'),'is_anonymous',false)::text,true);
    r:=public.tour_chat(room,vb,tb);
    assert exists(select 1 from jsonb_array_elements(r->'messages') m where m->>'body'=msg and not (m->>'self')::boolean),'Missing live message in '||room;
    r:=public.tour_chat(other_room,vc,tc);
    assert not exists(select 1 from jsonb_array_elements(r->'messages') m where m->>'body'=msg),'Leaked message from '||room;
    r:=public.tour_chat(room,gen_random_uuid());
    assert not exists(select 1 from jsonb_array_elements(r->'messages') m where m->>'body'=msg),'Late-arriving member saw prior chat in '||room;
  end loop;
end$$;
reset role;
update billing_private.testing_settings set visitors_enabled=true,pro_enabled=true where singleton;
set local role authenticated;
do $$
declare
  sender_visit uuid:=gen_random_uuid(); reader_visit uuid:=gen_random_uuid(); other_visit uuid:=gen_random_uuid();
  sender_ticket uuid; reader_ticket uuid; other_ticket uuid;
  body text:='visitor-qa-'||gen_random_uuid();
  snapshot jsonb;
begin
  perform set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('tourqa.b'),'is_anonymous',true)::text,true);
  reader_ticket:=(public.tour_chat('austin-cooking-wood',reader_visit)->>'ticket')::uuid;
  other_ticket:=(public.tour_chat('austin-smokers-grills',other_visit)->>'ticket')::uuid;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('tourqa.a'),'is_anonymous',true)::text,true);
  sender_ticket:=(public.tour_chat('austin-cooking-wood',sender_visit)->>'ticket')::uuid;
  perform public.tour_chat('austin-cooking-wood',sender_visit,sender_ticket,body,gen_random_uuid());
  perform set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('tourqa.b'),'is_anonymous',true)::text,true);
  snapshot:=public.tour_chat('austin-cooking-wood',reader_visit,reader_ticket);
  assert exists(select 1 from jsonb_array_elements(snapshot->'messages') m where m->>'body'=body);
  snapshot:=public.tour_chat('austin-smokers-grills',other_visit,other_ticket);
  assert not exists(select 1 from jsonb_array_elements(snapshot->'messages') m where m->>'body'=body);
end$$;
rollback;

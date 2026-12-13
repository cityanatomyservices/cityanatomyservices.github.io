-- One intentionally public, append-only channel. Never use account or profile data.
begin;
create schema notes_private;
revoke all on schema notes_private from public, anon, authenticated;

create table notes_private.entries (
  id bigint generated always as identity primary key,
  request_id uuid not null unique,
  posted_at timestamptz not null default clock_timestamp(),
  author text not null check (char_length(author) <= 40 and author !~ '[[:cntrl:]]'),
  body text not null check (char_length(body) between 1 and 4000 and body ~ '[^[:space:]]')
);
alter table notes_private.entries enable row level security;
revoke all on notes_private.entries from public, anon, authenticated;
create index notes_posted_at on notes_private.entries (posted_at desc);

-- The browser keeps a cursor while open. Only return new entries, in bounded pages.
create function public.notes_feed(p_after bigint default 0)
returns table(id bigint, posted_at timestamptz, author text, body text)
language sql stable security definer set search_path = '' as $$
  select n.id, n.posted_at, n.author, n.body
  from notes_private.entries n where n.id > greatest(p_after, 0)
  order by n.id limit 150;
$$;

create function public.notes_post(p_request uuid, p_author text, p_body text)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  existing notes_private.entries%rowtype;
  new_id bigint;
begin
  p_author := btrim(coalesce(p_author,''));
  p_body := btrim(p_body);
  if p_request is null or p_body is null or p_body !~ '[^[:space:]]'
     or char_length(p_body) > 4000 or char_length(p_author) > 40 or p_author ~ '[[:cntrl:]]' then
    raise exception using errcode='22023', message='Invalid note';
  end if;

  -- Serialize this small channel so commits follow cursor order, including retries.
  perform pg_advisory_xact_lock(hashtextextended('notes_private.entries', 0));
  select * into existing from notes_private.entries where request_id=p_request;
  if found then
    if existing.body <> p_body or existing.author <> p_author then
      raise exception using errcode='PT409', message='That request has already been used';
    end if;
    return existing.id;
  end if;
  if exists (select 1 from notes_private.entries
             where posted_at > clock_timestamp() - interval '1 minute' offset 29) then
    raise exception using errcode='PT429', message='Too many notes. Try again in a minute.';
  end if;
  insert into notes_private.entries(request_id,author,body)
    values(p_request,p_author,p_body) returning id into new_id;
  return new_id;
end;
$$;

revoke all on function public.notes_feed(bigint), public.notes_post(uuid,text,text) from public;
grant execute on function public.notes_feed(bigint), public.notes_post(uuid,text,text) to anon, authenticated;
notify pgrst, 'reload schema';
commit;

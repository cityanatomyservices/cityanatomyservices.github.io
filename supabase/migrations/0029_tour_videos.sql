-- The private tour-videos bucket is populated through the Storage API.
-- Apply the tour's existing membership rules when issuing a playback URL.
create policy tour_videos_read on storage.objects for select to authenticated
using (
  case when bucket_id = 'tour-videos'
    then (select public.membership_read() ->> 'plan') = 'pro'
    else false
  end
);

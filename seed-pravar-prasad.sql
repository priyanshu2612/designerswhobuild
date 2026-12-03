-- Seed: Pravar Prasad + Little Workshop post
-- Run AFTER avatars/pravar-prasad.webp and media/little-workshop-pravar.mp4 are live on designerswhobuild.co

with p as (
  insert into profiles (name, role, company, experience_years, avatar_url, linkedin_url, tags, total_projects, live_projects)
  values ('Pravar Prasad', 'Product Design Lead', 'LinkedPhone', 6,
          'https://designerswhobuild.co/avatars/pravar-prasad.webp',
          'https://www.linkedin.com/in/pravarprasad/', '{}', 1, 1)
  returning id
)
insert into posts (
  profile_id, title, description, status, category, post_categories, helpful_tags, live_url,
  media_layout, media_urls, media_video_url, tools_used, source, featured
)
select
  p.id,
  'Little Workshop — a rhythm game where you build wooden toys on the beat',
  $desc$Little Workshop is a rhythm game where you build wooden toys on the beat.

The workshop plays you a phrase. You play it back: tap to hammer, hold to tighten a screw, and let go on the beat. Every blow is a note, so when you get it right the toy comes together and so does the song.

Seven toys, seven songs: a xylophone, a music box, a kalimba, a ukulele, a marching drum, a cajón and a little train. Finish the music box and it plays back every note you hit.

Free, in your browser, no download. Sound on.$desc$,
  'live', 'Web', array['Game'], array['fun'], 'https://lnkd.in/dq7NtAcf',
  'video', '{}', 'https://designerswhobuild.co/media/little-workshop-pravar.mp4',
  '[]'::jsonb, 'LinkedIn', true
from p
returning id, profile_id, title;

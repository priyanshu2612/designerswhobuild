-- Seed: Rajat Subhra Das + Motion Folios post
-- Run AFTER avatars/rajat-subhra-das.webp and media/motionfolios-rajat.mp4 are live on designerswhobuild.co

with p as (
  insert into profiles (name, company, experience_years, avatar_url, tags, total_projects, live_projects)
  values ('Rajat Subhra Das', 'Powerup Money', 7,
          'https://designerswhobuild.co/avatars/rajat-subhra-das.webp', '{}', 1, 1)
  returning id
)
insert into posts (
  profile_id, title, description, status, category, helpful_tags, live_url,
  media_layout, media_urls, media_video_url, tools_used, source, featured, roles
)
select
  p.id,
  'Motion Folios — a curated home for motion design portfolios and inspiration',
  E'🚀 I finally shipped something small but meaningful!\n\n'
  'Over the past year, while working on my own portfolio website, I kept facing one challenge — there wasn’t a single place dedicated to high-quality motion design portfolios and inspirations. Most existing sites are generic, and it was hard to find focused, high-quality references.\n\n'
  'I’d saved so many over time for myself, and one day it just clicked — why not turn that personal collection into something others can use too?\n'
  'So… I quietly started building one.\n'
  'Not a big project, not perfect, but something I genuinely wanted to give back to the motion design community.\n\n'
  E'✨ Introducing Motion Folios — www.motionfolios.com\n'
  E'A simple repo website with:\n'
  E'Inspirations: Handpicked motion designers I’ve followed and admired.\n'
  E'Studios: Leading teams in motion design industry.\n'
  E'Resources: Day to day useful tools & links.\n'
  E'Portfolios (submissions): coming soon — so designers can share their work and get discovered.\n\n'
  'This project taught me a lot — especially because I was learning HTML, CSS & JS along the way. It wasn’t vibe-coded in a weekend; it’s been a slow, steady, learning-by-doing journey. And that made it special to build.\n\n'
  'I’ll be updating the lists every week, and hopefully it becomes useful for designers who are looking for direction and inspiration.\n\n'
  'If you’re into motion design, would love for you to check it out — and feel free to share portfolios for the upcoming section!\n'
  E'🌱 Small project, but built with a lot of heart.',
  'live', 'Web', array['utility'], 'https://www.motionfolios.com',
  'video', '{}', 'https://designerswhobuild.co/media/motionfolios-rajat.mp4',
  '["HTML","CSS","JavaScript"]'::jsonb, 'LinkedIn', true, array['Designer who codes']
from p;

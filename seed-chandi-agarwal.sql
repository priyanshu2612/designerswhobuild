-- Seed: Chandi Agarwal + Numi's Math Odyssey post
-- Run AFTER avatars/chandi-agarwal.webp and media/numis-math-odyssey-chandi.mp4 are live on designerswhobuild.co

with p as (
  insert into profiles (name, role, company, experience_years, avatar_url, linkedin_url, tags, total_projects, live_projects)
  values ('Chandi Agarwal', 'Lead Product Designer', 'Park+', 8,
          'https://designerswhobuild.co/avatars/chandi-agarwal.webp',
          'https://www.linkedin.com/in/chandiagarwal/', '{}', 1, 1)
  returning id
)
insert into posts (
  profile_id, title, description, status, category, post_categories, helpful_tags, live_url,
  media_layout, media_urls, media_video_url, tools_used, source, featured, roles
)
select
  p.id,
  'Numi''s Math Odyssey: 3D Streak Realm — a 3D math game built in a weekend with Google AI Studio',
  $desc$What happens when a Product Designer decides to experiment beyond Figma? 👀

A little curiosity, a new tool, and a weekend experiment later… I built a small 3D math game! 🎮

Introducing Numi's Math Odyssey: 3D Streak Realm.

This was my first hands-on experiment with Google AI Studio, and I wanted to explore how quickly I could turn an idea into something interactive and playable.
It's not a full-fledged product, nor is it about creating pixel-perfect UI.

It was about exploring:
→ How quickly can an idea become a working prototype?
→ How can AI accelerate experimentation?
→ How can we make learning experiences more interactive?
→ What happens when designers step outside their usual tools and workflows?

One thing I'm increasingly excited about is how tools like AI Studio are lowering the barrier between having an idea and actually building it.
As Product Designers, I believe our curiosity shouldn't stop at wireframes, prototypes or Figma files.

Sometimes, the best way to understand a new technology is simply to build something with it.
A small experiment, but a fun learning experience!

Give it a try and let me know how far you get! 👇

Also, a shoutout to Google AI Studio for making this experimentation possible.$desc$,
  'live', 'Web', array['Game'], array['fun'], 'https://lnkd.in/g49f3ib5',
  'video', '{}', 'https://designerswhobuild.co/media/numis-math-odyssey-chandi.mp4',
  '["Google AI Studio"]'::jsonb, 'LinkedIn', true, array['Vibe coder']
from p
returning id, profile_id, title;

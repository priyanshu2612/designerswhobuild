-- Seed: Satish Kumar + JoyGrid post
-- Run AFTER avatars/satish-kumar.webp, media/joygrid-hero.jpg and media/joygrid-poster.jpg are live on designerswhobuild.co

with p as (
  insert into profiles (name, role, company, experience_years, avatar_url, tags, total_projects, live_projects)
  values ('Satish Kumar', 'Senior Product Designer', 'CloudKeeper', 4.5,
          'https://designerswhobuild.co/avatars/satish-kumar.webp', '{}', 1, 1)
  returning id
)
insert into posts (
  profile_id, title, description, status, category, post_categories, helpful_tags,
  media_layout, media_urls, tools_used, source, featured, roles
)
select
  p.id,
  'JoyGrid — a mini-game arcade with 10+ playable games in one app',
  $desc$Why did I build JoyGrid? And why is it so special to me?

I wanted to challenge myself and go beyond UI/UX design.

JoyGrid wasn’t built just by writing a few AI prompts. It took me 2+ months of learning, designing, experimenting and building.

During this journey, I learned:

1. Game Design: Designed game UIs and understood gameplay logic.

2. Development: Learned React, TypeScript, Vite and Capacitor.

3. AI Tools: Worked with Cursor and Claude.

4. Backend & Analytics: Explored Firebase, Supabase and Analytics.

5. Monetisation: Learned AdMob integration and app publishing.

I designed each game’s UI, understood its logic and used that knowledge to build 10 playable games.

There were bugs, failed builds and unexpected challenges. But every problem taught me something new.

The best part? I now understand what it takes to turn a Figma design into a real, working product.

JoyGrid is more than just an app for me. It’s a journey from Product Designer to Product Builder. ❤️

And I’m genuinely proud of this one!$desc$,
  'live', 'Android app', array['Game'], array['fun'],
  'carousel',
  array['https://designerswhobuild.co/media/joygrid-hero.jpg','https://designerswhobuild.co/media/joygrid-poster.jpg'],
  '["Cursor","Claude","React","TypeScript","Vite","Capacitor","Firebase","Supabase","AdMob"]'::jsonb,
  'LinkedIn', true, array['Designer who codes']
from p
returning id, profile_id, title;

-- Seed: Snake post for Pravar Prasad (profile already exists, see seed-pravar-prasad.sql)
-- Run AFTER media/snake-pravar.mp4 is live on designerswhobuild.co

with pr as (select id from profiles where name = 'Pravar Prasad' and linkedin_url = 'https://www.linkedin.com/in/pravarprasad/' limit 1),
ins as (
  insert into posts (
    profile_id, title, description, status, post_categories, helpful_tags,
    media_layout, media_urls, media_video_url, tools_used, source, featured
  )
  select pr.id,
    'Snake, redesigned for thumbs — a 3D Snake with one smooth heading instead of four keys',
    $desc$Every Snake I've played on a smartphone has felt slightly off. The one on that old Nokia always felt right.

I think it's because Snake was designed for four keys. Up, down, left, right. Put it on a touchscreen and you're tapping invisible arrows, fighting a game that was never built for your thumb.

So I wondered: what if Snake had been designed for what we hold now? A thumb, a mouse pointer, a trackpad. How would it feel? What would it look like?

That's what I built. You steer with one smooth heading instead of four right angles. It's 3D, with a chase camera so you're inside the turn, and a radar so you never lose your own tail.

Something bigger built on it is coming soon.$desc$,
    'live', array['Game'], array['fun'],
    'video', '{}', 'https://designerswhobuild.co/media/snake-pravar.mp4',
    '[]'::jsonb, 'LinkedIn', true
  from pr
  returning id, profile_id, title
),
upd as (
  update profiles set total_projects = coalesce(total_projects,0) + 1, live_projects = coalesce(live_projects,0) + 1
  where id in (select profile_id from ins)
)
select * from ins;

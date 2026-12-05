/* Desktop layout builder (>=1024px). Mobile is untouched. */
(function () {
  var mq = window.matchMedia('(min-width:1024px)');
  if (mq.addEventListener) mq.addEventListener('change', function () { location.reload(); });
  if (!mq.matches) return;
  var body = document.body;
  body.classList.add('dsk');

  // click outside the menu sheet closes it
  document.addEventListener('click', function (e) {
    var m = document.getElementById('navMenuOverlay');
    if (m && m.classList.contains('open') && !m.contains(e.target) && !e.target.closest('#navHamburger')) window.closeNavMenu && window.closeNavMenu();
  });

  // ── left sidebar: site name, tabs, share, menu/profile ──
  var row = document.querySelector('.header-top-row');
  var bell = document.getElementById('notifBellBtn');
  if (row && bell) {
    var ic = {
      home: '<path d="M3 10.5 12 3l9 7.5V21h-6v-6.5H9V21H3z"/>',
      trending: '<path d="M3 17l6-6 4 4 7-8M20 7h-5M20 7v5"/>',
      feed: '<path d="M4 6h16M4 12h16M4 18h10"/>',
      contributors: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.6"/><path d="M17 14c2.5 0 4 1.8 4 4.5"/>'
    };
    var svg = function (p) { return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; };
    var tabs = document.createElement('div');
    tabs.className = 'dsk-tabs';
    [['home', 'Home'], ['trending', 'Trending'], ['feed', 'Feed'], ['contributors', 'Community']].forEach(function (t) {
      var b = document.createElement('button');
      b.className = 'dsk-tab'; b.setAttribute('data-t', t[0]);
      b.innerHTML = svg(ic[t[0]]) + '<span>' + t[1] + '</span>';
      b.onclick = function () { window.switchTab(t[0]); };
      tabs.appendChild(b);
    });
    var share = document.createElement('button');
    share.className = 'dsk-share'; share.textContent = 'Share a build';
    share.onclick = function () { window.openPostCreate && window.openPostCreate(); };
    var menu = document.createElement('button');
    menu.className = 'dsk-tab dsk-menu';
    menu.innerHTML = svg('<path d="M4 7h16M4 12h16M4 17h16"/>') + '<span>Menu</span>';
    menu.onclick = function () { window.openNavMenu && window.openNavMenu(); };
    row.insertBefore(tabs, bell);
    row.insertBefore(share, bell);
    row.insertBefore(menu, bell);
    var sync = function () {
      var cur = body.getAttribute('data-tab') || 'home';
      tabs.querySelectorAll('.dsk-tab').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-t') === cur); });
    };
    new MutationObserver(sync).observe(body, { attributes: true, attributeFilter: ['data-tab'] });
    sync();
  }

  // ── home: two columns ──
  var home = document.getElementById('view-home');
  if (!home) return;
  var kids = Array.prototype.slice.call(home.children);
  var by = function (cls) { return kids.filter(function (c) { return c.classList.contains(cls); }); };
  var trendHead = by('section')[0], trendScroll = by('trending-scroll')[0];
  if (!trendHead || !trendScroll) return;

  var grid = document.createElement('div'); grid.className = 'dsk-grid';
  var main = document.createElement('div'); main.className = 'dsk-main';
  var side = document.createElement('div'); side.className = 'dsk-side';
  home.insertBefore(grid, home.firstChild);
  grid.appendChild(main); grid.appendChild(side);

  kids.forEach(function (c) {
    if (c === trendHead || c === trendScroll) side.appendChild(c);
    else if (c.classList.contains('bottom-pad')) { /* leave at the bottom */ }
    else main.appendChild(c);
  });
  // panel card around Trending
  var tp = document.createElement('div'); tp.className = 'dsk-panel';
  side.insertBefore(tp, trendHead); tp.appendChild(trendHead); tp.appendChild(trendScroll);
  // tighten the side heading's top padding
  var sh = trendHead.querySelector('.spotlight-header'); if (sh) sh.style.paddingTop = '0';

  
  // ── right column: Latest posts, Just joined (then Trending); each has a View all link ──
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }); };
  var ago = function (iso) {
    var t = new Date(iso).getTime(); if (!t) return '';
    var m = Math.max(0, Math.floor((Date.now() - t) / 60000));
    if (m < 60) return (m < 1 ? 'just now' : m + 'm ago');
    var h = Math.floor(m / 60); if (h < 24) return h + 'h ago';
    var d = Math.floor(h / 24); if (d < 30) return d + 'd ago';
    var mo = Math.floor(d / 30); return mo < 12 ? mo + 'mo ago' : Math.floor(mo / 12) + 'y ago';
  };
  var panel = function (emoji, title, viewJs, cls) {
    var el = document.createElement('div'); el.className = 'dsk-panel ' + cls;
    el.innerHTML =
      '<div class="spotlight-header" style="padding-top:0;"><span class="spotlight-emoji">' + emoji + '</span>' +
      '<div class="spotlight-glow-wrap"><h2 class="spotlight-title">' + title + '</h2></div>' +
      '<p class="spotlight-sub"><span class="view-all-link" style="margin-left:0;font-size:11px;letter-spacing:0.5px;vertical-align:middle;" onclick="' + viewJs + '">View all</span></p></div>' +
      '<div class="dsk-comm-list"></div>';
    return el;
  };
  var latest = panel('📝', 'Latest posts', "switchTab('feed')", 'dsk-latest');
  var joined = panel('👋', 'Just joined', "switchTab('contributors')", 'dsk-joined');
  side.insertBefore(latest, tp); side.insertBefore(joined, tp);
  var avatar = function (src, name) { return '<img src="' + esc(src) + '" alt="" data-name="' + esc(name) + '" onerror="window._onAvatarErr && _onAvatarErr(this)">'; };
  var empty = function (el, msg) { el.querySelector('.dsk-comm-list').innerHTML = '<div class="dsk-comm-sub" style="padding:8px 4px;">' + msg + '</div>'; };

  var loadLatest = async function () {
    try {
      var r = await sb.from('posts').select('id,title,created_at,media_layout,media_urls,media_video_url,profiles(id,name,role,company,avatar_url)').order('created_at', { ascending: false }).limit(20);
      var rows = (r.data || []).filter(function (p) { return p.profiles && String(p.title || '').trim().length >= 15; }).slice(0, 4);
      if (!rows.length) return empty(latest, 'No posts yet.');
      latest.querySelector('.dsk-comm-list').innerHTML = rows.map(function (p) {
        var mu = Array.isArray(p.media_urls) ? p.media_urls : [];
        // the thumbnail is always the post's own media (never the author's avatar)
        var thumb = '';
        if (mu[0]) thumb = '<img class="sq" src="' + esc(mu[0]) + '" alt="">';
        else if (window.dwbYtThumb && window.dwbYtThumb(p.media_video_url)) thumb = '<img class="sq" src="' + esc(window.dwbYtThumb(p.media_video_url)) + '" alt="">';
        else if (p.media_layout === 'video' && p.media_video_url) thumb = '<video class="sq" src="' + esc(p.media_video_url) + '#t=0.5" muted playsinline preload="metadata"></video>';
        else if (mu[0]) thumb = '<img class="sq" src="' + esc(mu[0]) + '" alt="">';
        return '<div class="dsk-comm-row" onclick="openPostDetail(\'' + esc(p.id) + '\')">' + thumb +
          '<div class="dsk-comm-txt"><div class="dsk-comm-name">' + esc(p.title) + '</div>' +
          '<div class="dsk-comm-sub">' + esc(p.profiles.name) + ' · ' + ago(p.created_at) + '</div></div></div>';
      }).join('');
    } catch (e) { empty(latest, 'Couldn’t load.'); }
  };
  var loadJoined = async function () {
    try {
      var r = await sb.from('profiles').select('id,name,role,company,avatar_url,created_at,auth_id').not('auth_id', 'is', null).order('created_at', { ascending: false }).limit(12);
      var rows = (r.data || []).filter(function (p) { return p.name; }).slice(0, 5);
      if (!rows.length) return empty(joined, 'No new members yet.');
      joined.querySelector('.dsk-comm-list').innerHTML = rows.map(function (p) {
        var subs = [p.role, p.company].filter(Boolean).map(function (t) { return '<div class="dsk-comm-sub">' + esc(t) + '</div>'; }).join('');
        return '<div class="dsk-comm-row" onclick="viewProfile(\'' + esc(p.id) + '\')">' + avatar(p.avatar_url, p.name) +
          '<div class="dsk-comm-txt"><div class="dsk-comm-name">' + esc(p.name) + '</div>' + (subs || '<div class="dsk-comm-sub">New member</div>') + '</div>' +
          '<span class="dsk-comm-n">' + ago(p.created_at) + '</span></div>';
      }).join('');
    } catch (e) { empty(joined, 'Couldn’t load.'); }
  };
  loadLatest(); loadJoined();
  // sticky: once the column's bottom reaches the viewport bottom it stays put
  var stick = function () {
    var top = Math.min(24, window.innerHeight - side.offsetHeight - 20);
    side.style.top = top + 'px';
  };
  side.style.position = 'sticky';
  stick(); window.addEventListener('resize', stick);
  if (window.ResizeObserver) new ResizeObserver(stick).observe(side);
})();

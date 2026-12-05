/* ───────────────────────────────────────────────────────────────
   home-live.js — fills every homepage section from the posts table.

   How posts are distributed (all deterministic, no hand-picking):
   • Quality gate ...... title ≥ 15 chars (drops "Test test", "Yes").
   • Score ............. reactions×3 + comments×4 + media(4) + live(2)
                         + live link(1) + recency boost (10·e^(-age/30d)).
   • Builds of the day . top 6 scored VIDEO posts, one per author.
   • Thoughtfully built  by helpful_tags; gaps are filled by keyword match
                         (self-care) and then by best remaining posts.
   • What's your vibe? . Games & more · Surprise me = daily · Games & more
                         seeded shuffle · Playful tools = games / interactive /
                         fun / emoji titles.
   • Spotlight ......... EVERY post, best first; chips filter by category.
   • Founding contributors .. profiles ranked by number of builds, then score.
   • Trending .......... top 10 by score (24h / week / month windows, falling
                         back to all-time when a window is nearly empty).
   • New from community  the 4 newest posts as full cards.
   Icons: uploaded thumbnail → else placeholder by build type
   (Game / iOS / Android / macOS & Windows / Web / Extension).
   ─────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  const esc = s => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const DAY = 864e5;

  // ── Normalise a raw row ─────────────────────────────
  function norm(p) {
    const pr = p.profiles || {};
    const rx = (p.reactions || []);
    const cm = (p.comments || []);
    const mediaImg = (p.media_urls || [])[0] || null;
    const age = (Date.now() - new Date(p.created_at).getTime()) / DAY;
    const hasMedia = !!(p.media_video_url || mediaImg || p.thumbnail_url);
    const parts = String(p.title || '').split(/\s[—–]\s/);
    const name = p.app_name || parts[0] || p.title || 'Untitled';
    const tagline = parts.length > 1 ? parts.slice(1).join(' — ') : (p.title || '');
    const n = {
      raw: p, id: p.id, profile: pr,
      name, tagline, title: p.title || name,
      status: p.status === 'live' ? 'live' : 'wip',
      category: p.category || 'Build',
      postCats: Array.isArray(p.post_categories) ? p.post_categories : [],
      tags: Array.isArray(p.helpful_tags) ? p.helpful_tags : [],
      video: (p.media_video_url && !(window.dwbYtId && window.dwbYtId(p.media_video_url))) ? p.media_video_url : null,   // YouTube links aren't playable <video> sources
      image: mediaImg || p.thumbnail_url || (window.dwbYtThumb && window.dwbYtThumb(p.media_video_url)) || null,
      hasMedia, age,
      rx: rx.length, cm: cm.length,
      created: p.created_at,
    };
    n.score = n.rx * 3 + n.cm * 4 + (hasMedia ? 4 : 0) + (n.status === 'live' ? 2 : 0) +
      (p.live_url ? 1 : 0) + 10 * Math.exp(-age / 30);
    n.hot = (n.rx + n.cm) > 0 ? '+' + (n.rx + n.cm) : 'New';
    n.meta = p.source ? n.category : n.category + ' · ' + getTimeAgo(p.created_at);   // LinkedIn-sourced posts carry no "x days ago"
    n.author = pr.name || 'Unknown';
    n.role = [pr.role, pr.company].filter(Boolean).join(' · ');
    n.avatar = pr.avatar_url || null;
    return n;
  }

  // Placeholder icon by build type (user's rule: uploaded icon, else per-type placeholder)
  function iconFor(n) {
    if (n.raw.thumbnail_url) return n.raw.thumbnail_url;
    const cats = n.postCats.map(c => c.toLowerCase());
    if (cats.includes('game')) return _categoryIcon('game');
    let c = (n.category || '').toLowerCase();
    if (c.includes('windows')) c = 'macos';
    else if (c.includes('figma') || c.includes('dashboard')) c = 'web';
    return _categoryIcon(c);
  }
  const hasRealIcon = n => !!n.raw.thumbnail_url;

  const avatarImg = n => `<img src="${esc(n.avatar || _initialsAvatar(n.author))}" data-name="${esc(n.author)}" onerror="_onAvatarErr(this)" alt="">`;
  const GRADS = [
    'linear-gradient(135deg,#2D1B4E 0%,#1a1030 100%)',
    'linear-gradient(135deg,#12324A 0%,#0b1c2b 100%)',
    'linear-gradient(135deg,#4A1B2D 0%,#2b0b17 100%)',
    'linear-gradient(135deg,#1B4A3A 0%,#0b2b20 100%)',
  ];

  // ── Hero-style card (Builds of the day + Spotlight) ──
  // ── Aspect-aware media fit (videos AND pictures): portrait/square fill the card; landscape is shown whole over a blurred backdrop ──
  (function () {
    const css = document.createElement('style');
    css.textContent = '.hmiss-card,.botd-card{clip-path:inset(0 round 20px);-webkit-mask-image:-webkit-radial-gradient(white,black);isolation:isolate}.hmiss-video.fit-contain{object-fit:contain}.hmiss-bgc{position:absolute;inset:-12%;width:124%;height:124%;filter:blur(22px) saturate(1.25);opacity:.9;pointer-events:none}';
    document.head.appendChild(css);
    function fit(v) {
      const isImg = !!v && v.tagName === 'IMG';
      if (!v || (v.tagName !== 'VIDEO' && !isImg) || v._fitDone) return;
      const W = isImg ? v.naturalWidth : v.videoWidth, H = isImg ? v.naturalHeight : v.videoHeight;
      if (!W || !H) return;
      v._fitDone = true;
      const oc = (v.parentElement && v.parentElement.getAttribute('onclick')) || '';
      if (/1e264947-3888-44a5-acb0-4e2fb89cc694|f0f612a2-319b-4a94-9a70-64467681b2b6/.test(oc)) return;   // Snowboard game + Vibe Village: always fill the card
      // videos: portrait + square keep filling the card. Pictures (screenshots!) are shown whole unless filling would cut off
      // less than ~15% (card is 3:4, so only ratios between 0.64 and 0.88 still fill it)
      if (isImg ? (W / H > 0.6375 && W / H <= 0.882) : (W / H <= 1.0)) return;
      v.classList.add('fit-contain');
      const card = v.parentElement;
      const cv = document.createElement('canvas'); cv.className = 'hmiss-bgc'; cv.width = 64; cv.height = 64;
      card.insertBefore(cv, v);
      const ctx = cv.getContext('2d');
      let raf = 0, last = 0;
      const draw = () => { try { ctx.drawImage(v, 0, 0, 64, 64); } catch (e) {} };
      const loop = t => { if (t - last > 90) { draw(); last = t; } raf = v.paused ? 0 : requestAnimationFrame(loop); };
      v.addEventListener('play', () => { if (!raf) raf = requestAnimationFrame(loop); });
      v.addEventListener('loadeddata', draw); v.addEventListener('seeked', draw); v.addEventListener('pause', draw);
      draw();
      if (isImg) return;   // a picture only needs its backdrop drawn once
      if (!v.paused && !raf) raf = requestAnimationFrame(loop);
    }
    ['loadedmetadata', 'loadeddata', 'load'].forEach(ev => document.addEventListener(ev, e => { if (e.target.classList && e.target.classList.contains('hmiss-video')) fit(e.target); }, true));
    const scan = () => document.querySelectorAll('video.hmiss-video, img.hmiss-video').forEach(fit);
    setInterval(scan, 1500);
  })();

  // ── "Peek" hint: first time a hero carousel scrolls into view, nudge it sideways and back ──
  (function () {
    const els = [...document.querySelectorAll('.botd-scroll')];
    if (!els.length || !('IntersectionObserver' in window)) return;
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    els.forEach(el => {
      let done = false, cancelled = false;
      const stop = () => { cancelled = true; };
      ['touchstart', 'wheel', 'mousedown'].forEach(ev => el.addEventListener(ev, stop, { passive: true }));
      const io = new IntersectionObserver(es => {
        if (done || !es.some(e => e.isIntersecting)) return;
        done = true; io.disconnect();
        setTimeout(() => {
          if (cancelled || el.scrollLeft > 4) return;
          const dist = Math.min(90, el.clientWidth * 0.22), dur = 1100, t0 = performance.now();
          const snap = el.style.scrollSnapType; el.style.scrollSnapType = 'none';
          const end = () => { el.style.scrollSnapType = snap; };
          const step = now => {
            if (cancelled) { end(); return; }
            const p = Math.min(1, (now - t0) / dur);
            el.scrollLeft = dist * Math.sin(Math.PI * p) * (1 - 0.15 * p);   // out and back, ends at 0
            if (p < 1) requestAnimationFrame(step); else { el.scrollLeft = 0; end(); }
          };
          requestAnimationFrame(step);
        }, 450);
      }, { threshold: 0.6 });
      io.observe(el);
    });
  })();

  // ── Mute / unmute on the video-first cards (top right) ──
  const _ICO_OFF = '<svg class="ic-off" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z" fill="currentColor"/><path d="M23 9l-6 6M17 9l6 6"/></svg>';
  const _ICO_ON = '<svg class="ic-on" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>';
  (function () {
    const css = document.createElement('style');
    css.textContent = '.hmiss-mute{position:absolute;top:12px;right:12px;z-index:4;width:36px;height:36px;border-radius:50%;border:0;padding:0;background:rgba(16,25,45,.55);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}.hmiss-mute .ic-on{display:none}.hmiss-mute.on .ic-on{display:block}.hmiss-mute.on .ic-off{display:none}';
    document.head.appendChild(css);
  })();
  // ── Sound is a per-PAGE setting: switch it on/off on any video and every video on that page follows ──
  const _PREF = {};          // page id ('home', 'trending', 'vibe', 'feed', 'postdetail', …) → sound on?
  let _quiet = false;        // true while we silence things ourselves (leaving a page) so it isn't mistaken for a user choice
  const _PV = 'video.hmiss-video, video.post-video, video.pd-hero-video';
  const _pageOf = el => { const tv = el.closest && el.closest('.tab-view'); return tv ? tv.id.replace(/^view-/, '') : 'home'; };
  const _curPage = () => document.body.getAttribute('data-tab') || 'home';
  let _syncQ = 0;
  function _syncSoundUI() {
    cancelAnimationFrame(_syncQ);
    _syncQ = requestAnimationFrame(() => {
      try { if (typeof _setSound === 'function') _setSound(!!_PREF[_curPage()], false); } catch (e) {}   // body.sound-on → feed icons + existing feed logic
      document.querySelectorAll('.hmiss-mute').forEach(b => {
        const v = b.parentElement.querySelector('video.hmiss-video'); if (!v) return;
        const on = v.paused ? !!_PREF[_pageOf(v)] : !v.muted;
        b.classList.toggle('on', on); b.setAttribute('aria-label', on ? 'Mute' : 'Unmute');
      });
    });
  }
  function _setPageSound(page, on, tapped) {
    _PREF[page] = !!on;
    const root = document.getElementById('view-' + page) || document;
    root.querySelectorAll(_PV).forEach(v => { try { v.muted = !on; } catch (e) {} });
    if (on && tapped) {   // the tap is a user gesture, so this is allowed to start with sound
      const p = tapped.play();
      if (p && p.catch) p.catch(() => { _PREF[page] = false; root.querySelectorAll(_PV).forEach(v => { v.muted = true; }); _syncSoundUI(); });
    }
    _syncSoundUI();
  }
  window.dwbToggleVideoSound = function (v) {
    if (!v) return;
    const page = _pageOf(v);
    _setPageSound(page, v.paused ? !_PREF[page] : v.muted, v);   // playing + muted → turn sound on; otherwise flip the page setting
  };
  window.dwbToggleMute = function (btn) { window.dwbToggleVideoSound(btn.parentElement.querySelector('video.hmiss-video')); };
  // every time a video starts, it follows its page's setting
  document.addEventListener('play', e => {
    const v = e.target; if (!v || !v.matches || !v.matches(_PV)) return;
    const wantMuted = !_PREF[_pageOf(v)];
    if (v.muted !== wantMuted) {
      v.muted = wantMuted;
      if (!wantMuted) setTimeout(() => { if (v.paused && !v.ended) { v.muted = true; v.play().catch(() => {}); _syncSoundUI(); } }, 450);   // browser refused sound without a tap → carry on muted
    }
    _syncSoundUI();
  }, true);
  ['pause', 'loadeddata'].forEach(ev => document.addEventListener(ev, e => { if (e.target && e.target.matches && e.target.matches(_PV)) _syncSoundUI(); }, true));
  // native controls on the build page: the user's choice there becomes that page's setting
  document.addEventListener('volumechange', e => {
    const v = e.target; if (_quiet || !v || !v.classList || !v.classList.contains('pd-hero-video')) return;
    _PREF[_pageOf(v)] = !v.muted; _syncSoundUI();
  }, true);

  // ── Leaving a page ends its sound: pause + mute anything playing in a view that just got hidden ──
  (function () {
    function hush() {
      _quiet = true;
      document.querySelectorAll('.tab-view.hidden video').forEach(v => { try { if (!v.muted || v.closest('#view-postdetail')) { v.pause(); v.muted = true; } } catch (e) {} });
      _quiet = false; _syncSoundUI();
    }
    new MutationObserver(hush).observe(document.body, { attributes: true, attributeFilter: ['data-tab'] });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) return;
      _quiet = true;
      document.querySelectorAll('video').forEach(v => { try { if (!v.muted) { v.pause(); v.muted = true; } } catch (e) {} });
      _quiet = false; _syncSoundUI();
    });
    window.addEventListener('pagehide', () => { document.querySelectorAll('video').forEach(v => { try { v.pause(); } catch (e) {} }); });
  })();

  // ── Resilient media loading: slow / flaky networks ──
  (function () {
    const conn = () => navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    window._dwbSlow = () => { const c = conn(); return !!c && (!!c.saveData || /(^|-)(2g|3g)$/.test(c.effectiveType || '')); };
    const css = document.createElement('style');
    css.textContent = '.vid-spin{position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:3px solid rgba(255,255,255,.35);border-top-color:#fff;animation:dwbspin .8s linear infinite;z-index:3;pointer-events:none;opacity:0;transition:opacity .25s}.is-buffering>.vid-spin{opacity:1}@keyframes dwbspin{to{transform:rotate(360deg)}}img.img-failed{opacity:0}';
    document.head.appendChild(css);

    const VID = 'hmiss-video post-video pd-hero-video';
    const isVid = el => el && el.tagName === 'VIDEO' && VID.split(' ').some(c => el.classList.contains(c));
    const S = new WeakMap();
    const st = v => { let s = S.get(v); if (!s) { s = { tries: 0, wd: 0 }; S.set(v, s); } return s; };
    function buffering(v, on) {
      const p = v.parentElement; if (!p) return;
      if (on && !p.querySelector(':scope > .vid-spin')) { const d = document.createElement('div'); d.className = 'vid-spin'; p.appendChild(d); }
      p.classList.toggle('is-buffering', !!on);
    }
    function reload(v) {
      const was = !v.paused, t = v.currentTime || 0;
      try { v.load(); } catch (e) { return; }
      if (t > 0.3) v.addEventListener('loadedmetadata', () => { try { v.currentTime = t; } catch (e) {} }, { once: true });
      if (was) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
    }
    function watch(v) {   // stuck buffering for a long time → nudge the connection with a reload
      const s = st(v); clearTimeout(s.wd);
      s.wd = setTimeout(() => { if (!v.paused && v.readyState < 3 && s.tries < 4) { s.tries++; reload(v); } }, 9000);
    }
    ['waiting', 'stalled'].forEach(ev => document.addEventListener(ev, e => {
      const v = e.target; if (!isVid(v) || v.paused || v.readyState >= 3) return;
      buffering(v, true); watch(v);
    }, true));
    document.addEventListener('play', e => { const v = e.target; if (isVid(v) && v.readyState < 3) { buffering(v, true); watch(v); } }, true);
    ['playing', 'canplay', 'loadeddata'].forEach(ev => document.addEventListener(ev, e => {
      const v = e.target; if (!isVid(v)) return;
      buffering(v, false); clearTimeout(st(v).wd);
      if (ev === 'playing') st(v).tries = 0;
    }, true));
    document.addEventListener('error', e => {
      const el = e.target; if (!el) return;
      if (isVid(el)) {
        const s = st(el);
        if (s.tries < 4) { const d = 1500 * Math.pow(2, s.tries); s.tries++; setTimeout(() => reload(el), d); }
        else { buffering(el, false); el.parentElement && el.parentElement.classList.add('media-failed'); }
      } else if (el.tagName === 'IMG' && !el.hasAttribute('onerror') && !el.dataset.name && !/^data:/.test(el.src)) {
        const n = +el.dataset.rt || 0;
        if (n < 3) {
          el.dataset.rt = n + 1;
          const base = el.dataset.src0 || (el.dataset.src0 = el.src.replace(/([?&])_r=\d+/, '').replace(/[?&]$/, ''));
          setTimeout(() => { el.src = base + (base.includes('?') ? '&' : '?') + '_r=' + Date.now(); }, 1200 * Math.pow(2, n));
        } else el.classList.add('img-failed');
      }
    }, true);
    // feed videos: start fetching shortly before they scroll into view (a screen or so ahead), so they begin quickly
    if ('IntersectionObserver' in window) {
      const warm = new IntersectionObserver(es => es.forEach(en => {
        if (!en.isIntersecting) return;
        const v = en.target; warm.unobserve(v);
        if (v.preload !== 'auto' && !(window._dwbSlow && window._dwbSlow())) v.preload = 'auto';   // no load(): never interrupts a video that is already playing
      }), { rootMargin: '700px 0px' });
      const seen = new WeakSet();
      const scan = () => document.querySelectorAll('video.post-video').forEach(v => { if (!seen.has(v)) { seen.add(v); warm.observe(v); } });
      new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
      scan();
    }
    // connection came back: retry anything that failed
    window.addEventListener('online', () => {
      document.querySelectorAll('video').forEach(v => { if (isVid(v) && (v.error || (v.readyState === 0 && v.networkState === 3))) { st(v).tries = 0; v.parentElement && v.parentElement.classList.remove('media-failed'); reload(v); } });
      document.querySelectorAll('img.img-failed, img').forEach(im => { if (im.complete && im.naturalWidth === 0 && im.src && !/^data:/.test(im.src) && !im.hasAttribute('onerror')) { im.classList.remove('img-failed'); im.dataset.rt = 0; const b = im.dataset.src0 || im.src; im.src = b + (b.includes('?') ? '&' : '?') + '_r=' + Date.now(); } });
    });
  })();

  function heroCard(n, cls, i) {
    const style = n.hasMedia ? 'cursor:pointer;' : `background:${GRADS[i % GRADS.length]};cursor:pointer;`;
    const media = n.video
      ? `<video class="hmiss-video" src="${esc(n.video)}#t=0.1" preload="${i < (window._dwbSlow && window._dwbSlow() ? 1 : 2) ? 'auto' : 'metadata'}" loop muted playsinline></video>`
      : (n.image ? `<img class="hmiss-video" src="${esc(n.image)}" alt="" loading="lazy">` : '');
    const blurs = n.hasMedia
      ? '<div class="hmiss-blur-1"></div><div class="hmiss-blur-2"></div><div class="hmiss-blur-3"></div><div class="hmiss-blur-4"></div>' : '';
    const ov = n.hasMedia ? '' : ' style="background:linear-gradient(to top,rgba(0,0,0,0.88) 0%,rgba(0,0,0,0.55) 40%,rgba(0,0,0,0.1) 100%);"';
    const muteBtn = n.video
      ? `<button type="button" class="hmiss-mute" aria-label="Unmute" onclick="event.stopPropagation();dwbToggleMute(this)">${_ICO_OFF}${_ICO_ON}</button>` : '';
    return `<div class="${cls}" onclick="openPostDetail('${n.id}')" style="${style}">
      ${media}${blurs}${muteBtn}
      <div class="hmiss-overlay"${ov}>
        <div class="hmiss-meta-label"><span>${esc(n.meta)}</span><span class="hmiss-meta-fire">${n.hot === 'New' ? '' : '🔥 ' + n.hot}</span></div>
        <div class="hmiss-title">${esc(n.title)}</div>
        <div class="hmiss-author-row" onclick="event.stopPropagation();viewProfile('${n.profile.id}')">
          <div class="hmiss-author-avatar">${avatarImg(n)}</div>
          <div class="hmiss-author-info">
            <div class="hmiss-author-name">${esc(n.author)}</div>
            <div class="hmiss-author-role">${esc(n.role)}</div>
          </div>
        </div>
      </div>
    </div>`;
  }

  // ── List-style card (Trending / Thoughtfully built / vibe pages) ──
  function listCard(n, rank, rankColor) {
    const badge = n.status === 'live'
      ? '<span class="badge-live">Live</span>'
      : '<span class="badge-platform" style="background:#FFF4E6;color:#FF8C00">WIP</span>';
    const icon = iconFor(n);
    return `<div class="project-card" onclick="openPostDetail('${n.id}')" style="cursor:pointer;">
      <div class="card-top-row">
        <div class="card-thumb-wrap">
          ${rank ? `<span class="rank-badge" style="color:${rankColor}">#${rank}</span>` : ''}
          ${_postThumb(n.raw)}
        </div>
        <div class="card-info">
          <div class="card-name-row"><span class="card-app-name">${esc(n.name)}</span>${badge}</div>
          <div class="card-desc">${esc(n.tagline)}</div>
          <div class="card-meta-row">
            <span class="card-platform">${esc(n.meta)}</span>
            <span class="card-time">🔥 <span class="hot-count">${n.hot === 'New' ? '' : n.hot}</span></span>
          </div>
        </div>
      </div>
      <div class="card-divider"></div>
      <div class="card-author-row"><span class="card-author">${esc(n.author)}</span><span class="card-author-role">&middot; ${esc(n.role)}</span></div>
    </div>`;
  }

  // Object shape used by the existing renderHelpfulCards / trending / vibe renderers
  function legacyObj(n, rank) {
    return {
      key: n.id, rank, rankColor: rank === 1 ? '#FF8140' : rank === 2 ? '#EFB351' : rank === 3 ? '#596378' : '#293142',
      img: hasRealIcon(n) ? n.raw.thumbnail_url : iconFor(n),
      name: n.name, status: n.status, desc: n.tagline, meta: n.meta, hot: n.hot === 'New' ? '' : n.hot,
      author: n.author, role: n.role, previewImg: n.image, liveUrl: n.raw.live_url || '#', thumbHtml: _postThumb(n.raw),
    };
  }

  // ── Make openPostDetail() work for DB posts ──
  function registerDetail(n) {
    const p = n.raw, pr = n.profile;
    const cnt = t => (p.reactions || []).filter(r => r.type === t).length;
    let tools = [];
    try { tools = Array.isArray(p.tools_used) ? p.tools_used : JSON.parse(p.tools_used || '[]'); } catch (e) {}
    tools = tools.map(t => {
      const name = typeof t === 'string' ? t : (t.name || '');
      const icon = typeof t === 'string' ? (typeof _getToolIcon === 'function' ? _getToolIcon(t) : null) : (t.icon_url || t.img);
      return { name, img: icon || _AVATAR_FB };
    });
    const imgs = (p.media_urls || []).filter(Boolean);
    _postDetailData[n.id] = {
      key: n.id, raw: p, title: n.name, desc: p.description || n.title,
      status: n.status, category: p.category || '',
      video: n.video, images: imgs, hasMedia: n.hasMedia,
      img: imgs[0] || p.thumbnail_url || iconFor(n),
      liveUrl: p.live_url || null,
      rxn: { tm: cnt('teach_me'), tb: cnt('buy_this'), tu: cnt('use_this'), comments: n.cm },
      tools, roles: Array.isArray(p.roles) ? p.roles : [], categories: n.postCats,
      builtInDays: p.built_in_days || null,
      author: { name: pr.name || '', role: pr.role || '', company: pr.company || '', avatar: pr.avatar_url || null, id: pr.id || null },
    };
  }

  // ── Seeded shuffle (changes daily, stable within a day) ──
  function seeded(seedStr) {
    let h = 2166136261;
    for (const ch of seedStr) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    return function () { h += 0x6D2B79F5; let t = Math.imul(h ^ (h >>> 15), 1 | h); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function shuffle(arr, seed) {
    const r = seeded(seed), a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // Owner's rule: this author's posts always rank last, in every section
  const LAST_AUTHOR = 'James Chughh';
  const demote = (list, nameOf) => {
    const f = nameOf || (n => n.author);
    return [...list.filter(n => f(n) !== LAST_AUTHOR), ...list.filter(n => f(n) === LAST_AUTHOR)];
  };

  // ── Variety engine ──
  // Every section picks its posts through this, so featured slots spread across many creators and
  // build types instead of the top scorers appearing everywhere. Rules:
  //  • one post per creator within a section
  //  • creators already featured in an earlier section are pushed down (EXP)
  //  • a category already used in this section is pushed down
  //  • a small daily-seeded jitter rotates who gets spotlight, so everyone gets a turn over time
  const EXP = {};
  let RANK = new Map();
  const DAYKEY = new Date().toISOString().slice(0, 10);
  function pickDiverse(pool, n, opt) {
    opt = opt || {};
    const expw = opt.expw == null ? 9 : opt.expw;
    const have = opt.have || new Set();
    const cats = {}, out = [];
    let rest = pool.slice();
    while (out.length < n && rest.length) {
      let best = null, bs = Infinity;
      for (const c of rest) {
        const aid = c.profile.id;
        if (have.has(aid)) continue;
        const jit = seeded(DAYKEY + c.id)() * 7;
        const s = (RANK.get(c.id) || 0) + expw * (EXP[aid] || 0) + 3 * (cats[c.category] || 0) + jit + (c.author === LAST_AUTHOR ? 100 : 0);
        if (s < bs) { bs = s; best = c; }
      }
      if (!best) break;
      out.push(best); have.add(best.profile.id);
      cats[best.category] = (cats[best.category] || 0) + 1;
      EXP[best.profile.id] = (EXP[best.profile.id] || 0) + 1;
      rest = rest.filter(x => x !== best);
    }
    return out;
  }

  // ───────────────────────── sections ─────────────────────────
  function buildBotd(all) {
    const el = document.querySelector('#botdCards');
    if (!el) return;
    // Owner's fixed order: Rhea Thampy's Desktop stickers → Vibe Village → Snake → Stash → Motion Folios → Chandi Agarwal's Numi
    const PINNED = [/^Desktop stickers/i, /^Vibe Village/i, /^Snake, redesigned/i, /^Stash/i, /^Motion Folios/i, /^Numi/i];
    const vids = all.filter(x => x.video);
    const pinned = PINNED.map(re => vids.find(n => re.test(n.title))).filter(Boolean);
    const rest = pickDiverse(vids.filter(n => !pinned.includes(n)), Math.max(0, 6 - pinned.length));
    const pick = [...pinned, ...rest];
    el.innerHTML = pick.map((n, i) => heroCard(n, 'botd-card', i)).join('');
    el.querySelectorAll('video.hmiss-video').forEach(v => { try { hmissObserver.observe(v); } catch (e) {} });
    if (typeof _updateBotdHero === 'function') _updateBotdHero();
  }

  const SELFCARE = /mood|journal|calm|breath|mindful|meditat|wellness|habit|self[- ]?track|pomodoro|sleep|health|remind|focus|timer/i;
  let _helpN = {};
  // Fun is the first tab; "Useful" merges the old Utility + Productivity tabs.
  // Fun is hand-ordered: PaperPop is always 2nd, EnginePawn 3rd, Snake 4th, Vibe Village is always last (JoyGrid just before it).
  const isSnake = n => /^Snake, redesigned/i.test(n.title);
  const isSatish = n => n.author === 'Satish Kumar';
  const isVibeV = n => /^Vibe Village/i.test(n.title);
  function buildHelpful(all) {
    const tabs = ['fun', 'useful', 'self-care'];
    tabs.forEach(t => { _helpN[t] = []; });
    const by = t => all.filter(n => t === 'self-care'
      ? (n.tags.includes(t) || SELFCARE.test(n.title + ' ' + (n.raw.description || '').slice(0, 300)))
      : t === 'useful' ? (n.tags.includes('utility') || n.tags.includes('productivity'))
      : n.tags.includes(t));
    tabs.forEach(t => {
      let picked;
      if (t === 'fun') {
        const fun = by('fun');
        const snake = fun.find(isSnake), satish = fun.find(isSatish);
        const vv = fun.find(isVibeV);
        const pawn = all.find(n => /^EnginePawn/i.test(n.title));            // Pallavi's chess app: always 3rd
        const paper = all.find(n => /^PaperPop/i.test(n.title));            // Kamalnath K's PaperPop: always 2nd
        const rest = fun.filter(n => n !== snake && n !== satish && n !== vv && n !== pawn && n !== paper);
        const lead = pickDiverse(rest, Math.max(0, 3 - (pawn ? 1 : 0) - (paper ? 1 : 0)));   // position 1 (more if a pinned build is missing)
        const mid = pickDiverse(rest.filter(n => !lead.includes(n)), 1);   // position 5
        picked = [...lead];
        if (paper) picked.splice(Math.min(1, picked.length), 0, paper);     // position 2
        if (pawn) picked.push(pawn);                                        // position 3
        if (snake) picked.push(snake);                                      // position 4
        picked.push(...mid);
        if (satish) picked.push(satish);
        if (vv) picked.push(vv);                                            // Vibe Village always last
        // Owner's swap: Chandi Agarwal's and Rhea Thampy's builds trade places (when both are in the list)
        const ci = picked.findIndex(n => n.author === 'Chandi Agarwal'), ri = picked.findIndex(n => n.author === 'Rhea Thampy');
        if (ci > -1 && ri > -1) { [picked[ci], picked[ri]] = [picked[ri], picked[ci]]; }
      } else {
        picked = pickDiverse(by(t), 6);
      }
      // top up every tab to at least 3 with posts from creators not already in this tab
      if (picked.length < 3) {
        const have = new Set(picked.map(n => n.profile.id));
        const extra = pickDiverse(all.filter(n => !picked.includes(n)), 3 - picked.length, { have });
        picked.push(...extra);
      }
      _helpN[t] = picked;
    });
    const active = document.querySelector('.helpful-tab.active');
    const m = active && /setHelpfulTab\('([^']+)'/.exec(active.getAttribute('onclick') || '');
    renderHelpfulCards(m ? m[1] : 'fun');
  }

  // Carousel hero scaling (same behaviour as Builds of the day)
  function updateHero(s) {
    const cx = s.scrollLeft + s.clientWidth / 2;
    let hero = null, min = Infinity;
    const cards = s.querySelectorAll('.botd-card');
    cards.forEach(c => { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - cx); if (d < min) { min = d; hero = c; } });
    cards.forEach(c => {
      const h = c === hero; c.classList.toggle('botd-hero', h);
      const v = c.querySelector('video.hmiss-video');
      if (v) { h ? v.play().catch(() => {}) : v.pause(); }
    });
  }
  // Replaces the old vertical list: Thoughtfully built is now a card carousel
  window.renderHelpfulCards = function (tab) {
    const el = document.getElementById('helpfulCards');
    if (!el) return;
    const list = _helpN[tab] || [];
    el.className = 'botd-scroll helpful-carousel';
    el.style.cssText = '';   // inherit .botd-scroll padding (10% inset) like Must checkout builds
    el.scrollLeft = 0;
    el.innerHTML = list.map((n, i) => heroCard(n, 'botd-card', i)).join('');
    el.querySelectorAll('video.hmiss-video').forEach(v => { try { hmissObserver.observe(v); } catch (e) {} });
    if (!el._heroBound) { el.addEventListener('scroll', () => updateHero(el), { passive: true }); el._heroBound = true; }
    updateHero(el);
  };

  function buildVibes(all) {
    const day = new Date().toISOString().slice(0, 10);
    const surprise = shuffle(all, day).slice(0, 10);
    const isGame = n => n.postCats.includes('Game') || /game/i.test(n.category) || /\bgame\b/i.test(n.title);
    const games = all.filter(isGame);
    const gamesMore = games.concat(all.filter(n => !isGame(n) && n.tags.includes('fun'))).slice(0, 12);   // "& more": other playful builds fill it out
    let weird = all.filter(n => !isGame(n) && (n.tags.includes('fun') || /interactive|figma plugin/i.test(n.category) || /\p{Extended_Pictographic}/u.test(n.title)));
    if (weird.length < 3) weird = weird.concat(all.filter(n => !weird.includes(n)).slice(-(3 - weird.length)));
    const sets = { 'Games & more': demote(gamesMore), 'Surprise me': demote(surprise), 'Playful tools': demote(weird).slice(0, 2) };   // only its top 2
    Object.keys(sets).forEach(k => { _vibeData[k] = sets[k].map((n, i) => legacyObj(n, i + 1)); });
    window._vibeNodes = sets;   // full nodes, for the video-first cards on the vibe pages
    document.querySelectorAll('.vibe-card').forEach(card => {
      const m = /openVibePage\('([^']+)'\)/.exec((card.getAttribute('onclick') || '').replace(/&amp;/g, '&'));
      const set = m && sets[m[1]];
      if (!set) return;
      const c = card.querySelector('.vibe-count');
      if (c) c.textContent = set.length + (set.length === 1 ? ' build' : ' builds');
    });
  }

  const COMMUNITY = {
    all: () => true,
    mobile: n => /ios|android|mobile/i.test(n.category),
    macos: n => /mac|windows|desktop/i.test(n.category) || n.postCats.includes('Desktop app'),
    interactive: n => /interactive|game|figma/i.test(n.category) || n.postCats.includes('Game') || n.tags.includes('fun'),
    web: n => /web|extension/i.test(n.category),
  };
  let _spotAll = [];
  const _spotPick = {};
  function buildSpotlightPicks(all) {
    const have = new Set();
    // Owner's pick: the macOS Spotlight is always Vishal Bhardwaj's Pastery
    const pastery = all.find(n => /\bPastery\b/i.test(n.title) && COMMUNITY.macos(n));
    if (pastery) { _spotPick.macos = [pastery]; have.add(pastery.profile.id); }
    ['mobile', 'macos', 'web'].forEach(t => { if (t === 'macos' && pastery) return; _spotPick[t] = pickDiverse(all.filter(COMMUNITY[t]), 1, { have }); });
  }
  function renderSpotlight(tab) {
    const row = document.querySelector('.hmiss-row');
    if (!row) return;
    // Spotlight shows ONE card: the top-scoring post in the chosen category
    const list = (_spotPick[tab] || _spotAll.filter(COMMUNITY[tab] || COMMUNITY.all)).slice(0, 1);
    row.innerHTML = list.length
      ? list.map((n, i) => heroCard(n, 'hmiss-card', i)).join('')
      : '<div style="padding:24px 16px;color:#8492A6;font-family:Outfit,sans-serif;">No builds here yet.</div>';
    row.querySelectorAll('video.hmiss-video').forEach(v => { try { hmissObserver.observe(v); } catch (e) {} });
  }
  window.setCommunityTab = function (tab, btn) {
    document.querySelectorAll('.community-tab').forEach(t => t.classList.remove('active'));
    if (btn) btn.classList.add('active');
    renderSpotlight(tab);
  };

  // ── Latest builds: newest first, each card says when it was posted (green dot, top left) ──
  function _postedAgo(iso) {
    const m = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
    if (m < 2) return 'Just now';
    if (m < 60) return m + 'm ago';
    const hr = Math.floor(m / 60);
    if (hr < 24) return hr + 'h ago';
    const d = Math.floor(hr / 24);
    return d === 1 ? 'Yesterday' : d + 'd ago';
  }
  function buildLatest(all) {
    const el = document.getElementById('latestCards');
    if (!el) return;
    const list = [...all].sort((a, b) => new Date(b.created) - new Date(a.created)).slice(0, 8);
    el.scrollLeft = 0;
    el.innerHTML = list.map((n, i) => heroCard(n, 'botd-card', i)
      .replace('<div class="hmiss-overlay"', `<div class="latest-when"><i></i>${esc(_postedAgo(n.created))}</div><div class="hmiss-overlay"`)).join('');
    el.querySelectorAll('video.hmiss-video').forEach(v => { try { hmissObserver.observe(v); } catch (e) {} });
    if (!el._heroBound) { el.addEventListener('scroll', () => { updateHero(el); syncLatestArrows(); }, { passive: true }); el._heroBound = true; }
    updateHero(el); syncLatestArrows();
  }
  function syncLatestArrows() {
    const el = document.getElementById('latestCards'), w = el && el.parentElement;
    if (!w) return;
    w.querySelector('.prev').style.visibility = el.scrollLeft > 8 ? 'visible' : 'hidden';
    w.querySelector('.next').style.visibility = el.scrollLeft + el.clientWidth < el.scrollWidth - 8 ? 'visible' : 'hidden';
  }
  window.dwbLatestScroll = function (dir) {
    const el = document.getElementById('latestCards'); if (!el) return;
    const card = el.querySelector('.botd-card');
    el.scrollBy({ left: dir * ((card ? card.offsetWidth : 340) + 12), behavior: 'smooth' });
  };

  function buildContributors(all) {
    const row = document.querySelector('.contributors-row');
    if (!row) return;
    const g = new Map();
    all.forEach(n => {
      const k = n.profile.id; if (!k) return;
      if (!g.has(k)) g.set(k, { profile: n.profile, posts: [], score: 0 });
      const e = g.get(k); e.posts.push(n); e.score += n.score;
    });
    const sortedAll = demote([...g.values()].sort((a, b) => b.posts.length - a.posts.length || b.score - a.score), e => e.profile.name);
    // Owner's pick: Gowtham Oleti is always #1; everyone else keeps their order below him
    const top = sortedAll.find(e => e.profile.name === 'Gowtham Oleti');
    const ranked = (top ? [top, ...sortedAll.filter(e => e !== top)] : sortedAll).slice(0, 8);
    const bg = ['#F0E9E0', '#F5E7EE', '#E8EDF7', '#EBF0E8', '#E8F2ED', '#EFE8F5', '#F5EDE3', '#E8EBF5'];
    const rc = ['#FF8140', '#EFB351', '#596378'];
    row.innerHTML = ranked.map((e, i) => {
      const pr = e.profile, cats = {};
      e.posts.forEach(p => { cats[p.category] = (cats[p.category] || 0) + 1; });
      const tags = Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, pr.experience_years ? 1 : 2)   // exp pill + top category keeps one tidy row
        .map(([c, k]) => `<span class="ctag">${k} ${esc(c)}</span>`).join('');
      return `<div class="contributor-card" onclick="viewProfile('${pr.id}')" style="cursor:pointer;background:${bg[i % bg.length]};">
        <div class="contrib-av-wrap">
          <span class="rank-badge" style="color:${rc[i] || '#293142'}">#${i + 1}</span>
          <img class="contrib-avatar" src="${esc(pr.avatar_url || _initialsAvatar(pr.name))}" data-name="${esc(pr.name)}" onerror="_onAvatarErr(this)" alt="">
          <div class="contrib-sticker">
            <img src="https://ik.imagekit.io/424h6me27c/Frame%202147207780.png" alt="">
            <div class="sticker-count"><span class="sticker-num">${String(e.posts.length).padStart(2, '0')}</span><span class="sticker-lbl">${e.posts.length === 1 ? 'BUILD' : 'BUILDS'}</span></div>
          </div>
        </div>
        <div class="contrib-name">${esc(pr.name)}</div>
        ${_roleLines(pr.role, pr.company)}
        <div class="contrib-tags"><div class="ctag-row">${pr.experience_years ? `<span class="ctag ctag-exp">${esc(pr.experience_years)} yrs exp</span>` : ''}${tags}</div></div>
      </div>`;
    }).join('') + `<div class="contributor-card contrib-more" onclick="switchTab('contributors')" role="button" tabindex="0">
        <span class="contrib-more-ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
        <div class="contrib-more-t">See more</div>
        <div class="contrib-more-s">Meet everyone building</div>
      </div>`;
  }

  // ── Trending page: one ranked list of video-first cards ──
  function renderTrendPage() {
    const el = document.getElementById('trendingCards');
    if (!el) return;
    const rc = ['#FF8140', '#EFB351', '#596378'];
    const list = window._trendList || [];
    if (!list.length) { el.innerHTML = window._dwbLoad === 'error' ? window._dwbErrHtml() : '<div style="padding:16px;display:flex;flex-direction:column;gap:12px">' + _sk('100%', '300px', 'border-radius:20px') + _sk('100%', '300px', 'border-radius:20px') + '</div>'; return; }
    el.innerHTML = list.map((n, i) => {
      const card = heroCard(n, 'hmiss-card trend-card', i);
      return card.replace('<div class="hmiss-overlay"', `<div class="trend-rank" style="color:${rc[i] || '#293142'}">#${i + 1}</div><div class="hmiss-overlay"`);
    }).join('');
    el.querySelectorAll('video.hmiss-video').forEach(v => { try { hmissObserver.observe(v); } catch (e) {} });
  }
  window.renderTrendingCards = renderTrendPage;

  // Vibe pages (Games & more / Surprise me / Playful tools): same big video-first cards as Trending, without ranks
  const _origRenderVibe = window.renderVibeCards;
  window.renderVibeCards = function (label) {
    const nodes = window._vibeNodes && window._vibeNodes[label];
    const el = document.getElementById('vibeCards');
    if (el && !nodes) { el.innerHTML = window._dwbLoad === 'error' ? window._dwbErrHtml() : '<div style="padding:16px;display:flex;flex-direction:column;gap:12px">' + _sk('100%', '300px', 'border-radius:20px') + _sk('100%', '300px', 'border-radius:20px') + '</div>'; return; }
    if (!nodes || !el) { if (_origRenderVibe) _origRenderVibe(label); return; }
    el.innerHTML = nodes.map((n, i) => heroCard(n, 'hmiss-card trend-card', i)).join('');
    el.querySelectorAll('video.hmiss-video').forEach(v => { try { hmissObserver.observe(v); } catch (e) {} });
  };

  function buildTrending(all) {
    const windows = { '24h': 1, 'week': 7, 'month': 30 };
    Object.entries(windows).forEach(([k, d]) => {
      let list = all.filter(n => n.age <= d);
      if (list.length < 3) list = all;
      trendingData[k] = list.slice(0, 10).map((n, i) => legacyObj(n, i + 1));
    });
    const trend = pickDiverse(all, 10, { expw: 4 });
    // Owner's pick: Brink always holds rank #5 (it takes the place of whatever would have been 5th)
    const brink = all.find(n => /^Brink\b/i.test(n.title));
    if (brink) { const k = trend.indexOf(brink); if (k > -1) { [trend[k], trend[4]] = [trend[4], trend[k]]; } else { trend[4] = brink; } }
    const grid = document.querySelector('.trending-grid');
    if (grid) {
      const rc = ['#FF8140', '#EFB351', '#596378'];
      grid.innerHTML = trend.slice(0, 6).map((n, i) => listCard(n, i + 1, rc[i] || '#293142')).join('');
    }
    window._trendList = trend;
    renderTrendPage();
  }

  function buildCommunityFeed(posts) {
    const sec = document.querySelector('.nebuild-section');
    if (!sec) return;
    const h = sec.querySelector('.h-black');
    if (h) h.textContent = 'All builds from the community';
    const holder = document.createElement('div');
    holder.id = 'homeLiveFeed';
    const skel = document.getElementById('homeFeedSkel');
    if (skel) { skel.parentNode.insertBefore(holder, skel); skel.remove(); } else sec.appendChild(holder);
    const list = demote([...posts].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)), p => (p.profiles && p.profiles.name) || '');
    const STEP = 5;
    let shown = 0;
    const more = document.createElement('div');
    more.style.cssText = 'padding:8px 16px 24px;text-align:center;';
    more.innerHTML = '<button type="button" style="width:100%;height:44px;border:1.5px solid #3169ED;border-radius:10px;background:#fff;color:#3169ED;font-family:Outfit,sans-serif;font-size:15px;font-weight:600;cursor:pointer;">Show more posts</button>';
    holder.after(more);
    function renderMore() {
      const chunk = list.slice(shown, shown + STEP);
      const box = document.createElement('div');
      box.innerHTML = chunk.map(renderFullPostCard).join('');
      holder.append(...box.childNodes);
      _hydratePosts(holder);          // after insertion, so "read more" can measure the text
      shown += chunk.length;
      if (shown >= list.length) more.remove();
    }
    more.querySelector('button').addEventListener('click', renderMore);
    renderMore();
    // endless feed: keep loading the next batch as the viewer nears the end of the list
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => {
        if (shown < list.length && es.some(e => e.isIntersecting)) renderMore();
        if (shown >= list.length) io.disconnect();
      }, { rootMargin: '900px 0px' });
      io.observe(more);
    }
  }

  // ── Tag pills: one scrollable row; wrap to a 2nd row only if 2+ pills are cut off ──
  function flowTags() {
    document.querySelectorAll('.tag-flow:not([data-flowed])').forEach(f => {
      const row = f.querySelector('.tag-flow-row');
      if (!row || !row.clientWidth) return;       // hidden tab — try again later
      f.setAttribute('data-flowed', '1');
      const inner = row.firstElementChild;
      const left = row.getBoundingClientRect().left, W = row.clientWidth;
      const pills = [...inner.children];
      const idx = pills.findIndex(p => p.getBoundingClientRect().right - left > W + 1);
      const over = idx === -1 ? [] : pills.slice(idx);
      if (over.length < 2) return;                // 0–1 clipped → keep single row
      const row2 = row.cloneNode(false), inner2 = inner.cloneNode(false);
      row2.style.marginTop = '8px';
      row2.appendChild(inner2); over.forEach(p => inner2.appendChild(p));
      row.after(row2);
    });
  }
  function resetFlow() {
    document.querySelectorAll('.tag-flow[data-flowed]').forEach(f => {
      const rows = f.querySelectorAll('.tag-flow-row');
      if (rows.length > 1) { for (let i = 1; i < rows.length; i++) { [...rows[i].firstElementChild.children].forEach(p => rows[0].firstElementChild.appendChild(p)); rows[i].remove(); } }
      f.removeAttribute('data-flowed');
    });
    flowTags();
  }
  let _raf = 0;
  const schedule = () => { cancelAnimationFrame(_raf); _raf = requestAnimationFrame(flowTags); };
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', () => { clearTimeout(window._flowT); window._flowT = setTimeout(resetFlow, 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(resetFlow);

  // ── Small style additions ──
  const st = document.createElement('style');
  st.textContent = `
    .post-source { color:#A9B0BE; display:inline-flex; align-items:center; gap:4px; font-size:13px; vertical-align:baseline; }
    .post-source svg { flex-shrink:0; position:relative; top:1px; }
    .card-time:has(.hot-count:empty) { display:none; }
    .helpful-carousel { margin-top:0; padding-top:0 !important; }
    .latest-wrap { position:relative; }
    .latest-scroll .botd-card { width:min(80vw, 360px); }
    .latest-when { position:absolute; top:12px; left:12px; z-index:4; display:flex; align-items:center; gap:7px; padding:6px 12px 6px 10px; border-radius:999px; background:rgba(16,25,45,.55); -webkit-backdrop-filter:blur(8px); backdrop-filter:blur(8px); color:#fff; font:600 12px/1 'Outfit',sans-serif; letter-spacing:.1px; }
    .latest-when i { width:8px; height:8px; border-radius:50%; background:#2BD576; box-shadow:0 0 0 0 rgba(43,213,118,.65); animation:ldPulse 1.8s infinite; }
    @keyframes ldPulse { 70% { box-shadow:0 0 0 7px rgba(43,213,118,0); } 100% { box-shadow:0 0 0 0 rgba(43,213,118,0); } }
    .latest-arrow { display:none; position:absolute; top:50%; z-index:6; width:42px; height:42px; margin-top:-12px; border-radius:50%; border:0; background:rgba(16,25,45,.78); color:#fff; font:400 28px/1 'Outfit',sans-serif; cursor:pointer; align-items:center; justify-content:center; padding:0 0 3px; }
    .latest-arrow.prev { left:14px; } .latest-arrow.next { right:14px; }
    @media (hover:hover) and (min-width:820px) { .latest-arrow { display:flex; } }
    /* Founding contributors (home) — clean hierarchy: name > role > company, then a divider and one pill row */
    .contributors-row .contributor-card { padding-bottom: 16px; }
    .contributors-row .contrib-av-wrap + .contrib-name + .contrib-role { margin-bottom:0; }
    .contributors-row .contrib-name { margin-bottom:0; }
    .contributors-row .contrib-tags::before { content:''; display:block; }
    .contributors-row .contrib-name { font-size:18px; font-weight:600; margin-top:18px; }
    .contributors-row .contrib-role { font-size:14px; font-weight:500; color:#4A5368; margin-top:4px; -webkit-line-clamp:1; }
    .contributors-row .contrib-role.contrib-co { font-size:13px; font-weight:400; color:#8A91A3; margin-top:1px; margin-bottom:14px; -webkit-line-clamp:1; }
    .contributors-row .contrib-tags { margin-top:auto; padding:12px 0 0; border-top:1px solid rgba(16,25,45,0.08); justify-content:center; }
    .contributors-row .contributor-card > .contrib-tags { margin-top:auto; }
    .contributors-row .contrib-tags { position:relative; top:0; }
    .contributors-row .ctag-row { display:flex; flex-wrap:wrap; gap:6px; justify-content:center; }
    .contributors-row .ctag { font-size:12px; font-weight:500; padding:4px 9px; border-radius:999px; white-space:nowrap; }
    .contributors-row .ctag-exp { background:transparent; color:#596378; border-color:rgba(16,25,45,0.16); }
    .trending-grid .card-author-row { flex-wrap:nowrap; align-items:baseline; overflow:hidden; }
    .trending-grid .card-author { flex-shrink:0; white-space:nowrap; }
    .trending-grid .card-author-role { flex:1 1 auto; min-width:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .contrib-more { align-items:center; justify-content:center; text-align:center; background:#F3F5FA; border:1.5px dashed #C9D1E3; gap:6px; cursor:pointer; }
    .contrib-more-ic { width:52px; height:52px; border-radius:50%; background:#10192D; color:#fff; display:flex; align-items:center; justify-content:center; margin-bottom:6px; }
    .contrib-more-t { font-size:18px; font-weight:600; color:#10192D; }
    .contrib-more-s { font-size:13px; color:#717684; }
    /* Spotlight: centred chips + a single centred card */
    .community-tab-row .community-tab:first-child { margin-left:auto; }
    .community-tab-row .community-tab:last-child { margin-right:auto; }
    /* Full-width video-first cards: Trending page + Spotlight */
    .inner-page-cards .trend-card { width:100%; }
    #view-vibe .preview-toggle-bar { display:none; }
    .hmiss-scroll .hmiss-row { width:100%; }
    .hmiss-scroll .hmiss-card { width:100%; }
    .trend-rank { position:absolute; left:14px; top:12px; z-index:3; font:900 38px/1 'Outfit',sans-serif; transform:rotate(-8deg);
      -webkit-text-stroke:7px #fff; paint-order:stroke fill; text-shadow:0 2px 8px rgba(0,0,0,.18); pointer-events:none; }
    .trend-note { margin:4px 16px 14px; padding:10px 12px; border-radius:12px; background:#F3F6FC; color:#6B7790; font:500 13px/1.4 'Outfit',sans-serif; display:flex; flex-direction:row; gap:10px; align-items:center; text-align:left; }
    .trend-note b { color:#293142; font-weight:600; }
    .trend-note-ic { color:#3169ED; flex-shrink:0; }
    /* long names no longer spill out of list cards */
    .project-card .card-info { min-width:0; flex:1; }
    .project-card .card-name-row { min-width:0; }
    .project-card .card-app-name { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; min-width:0; }
    .project-card .badge-live, .project-card .badge-platform { flex-shrink:0; }
    .project-card .card-desc { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }`;
  document.head.appendChild(st);

  // ── Desktop heads-up banner (this site is designed phone-first) ──
  function desktopBanner() {
    const isDesktop = window.matchMedia('(min-width: 820px) and (max-width: 1023px)').matches && !window.matchMedia('(pointer: coarse)').matches;
    let dismissed = false; try { dismissed = sessionStorage.getItem('dwb_desktop_banner') === '1'; } catch (e) {}
    if (!isDesktop || dismissed) return;
    const bar = document.createElement('div');
    bar.id = 'desktopBanner';
    bar.innerHTML = '<span>🚧 This website isn’t optimised for desktop yet — it’s still a work in progress. Please open it on your phone for the best experience.</span><button type="button" aria-label="Dismiss">✕</button>';
    document.body.prepend(bar);
    document.body.classList.add('has-desktop-banner');
    bar.querySelector('button').addEventListener('click', () => {
      bar.remove(); document.body.classList.remove('has-desktop-banner');
      try { sessionStorage.setItem('dwb_desktop_banner', '1'); } catch (e) {}
    });
  }

  // ── First-visit note: honest disclaimer about LinkedIn-sourced data ──
  function firstVisitSheet() {
    if (document.getElementById('disclaimerSheet')) return;
    const wrap = document.createElement('div');
    wrap.id = 'disclaimerSheet';
    wrap.innerHTML = `
      <div class="dsc-backdrop"></div>
      <div class="dsc-sheet" role="dialog" aria-modal="true" aria-labelledby="dscTitle">
        <div class="dsc-grab"></div>
        <h3 id="dscTitle">A quick, honest note 👋</h3>
        <ul>
          <li>The content you see is <b>mostly gathered from LinkedIn</b>, by hand.</li>
          <li>A few <b>mistakes may have slipped in</b>. They’re honest ones, never intentional.</li>
          <li>It’s a sincere attempt to bring everything designers build <b>onto one platform</b>.</li>
          <li>Want something <b>removed or corrected</b>? Tell me via <b>Menu (☰) → Share feedback</b>.</li>
        </ul>
        <p>Thank you for being kind. 💙</p>
        <button type="button" class="dsc-btn">Got it, let’s explore</button>
      </div>`;
    document.body.appendChild(wrap);
    requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add('open')));
    const close = () => {
      wrap.classList.remove('open');
      setTimeout(() => wrap.remove(), 350);
    };
    wrap.querySelector('.dsc-btn').addEventListener('click', close);
    wrap.querySelector('.dsc-backdrop').addEventListener('click', close);
  }

  const st2 = document.createElement('style');
  st2.textContent = `
    #desktopBanner { position:sticky; top:0; z-index:400; display:flex; align-items:center; justify-content:center; gap:12px;
      padding:9px 16px; background:#FFF4D6; color:#6B4E00; font:500 13px/1.35 'Outfit',sans-serif; text-align:center; border-bottom:1px solid #F1DFA6; }
    #desktopBanner button { flex-shrink:0; border:none; background:transparent; color:#6B4E00; font-size:14px; cursor:pointer; padding:2px 6px; }
    body.has-desktop-banner .sticky-nav { top:40px; }
    #disclaimerSheet { position:fixed; inset:0; z-index:1000; pointer-events:none; }
    #disclaimerSheet.open { pointer-events:all; }
    #disclaimerSheet .dsc-backdrop { position:absolute; inset:0; background:rgba(16,25,45,0.5); opacity:0; transition:opacity .3s; }
    #disclaimerSheet.open .dsc-backdrop { opacity:1; }
    #disclaimerSheet .dsc-sheet { position:absolute; left:50%; bottom:0; width:100%; max-width:560px; transform:translate(-50%,100%);
      transition:transform .35s cubic-bezier(.22,1,.36,1); background:#fff; border-radius:24px 24px 0 0; padding:12px 22px 26px;
      font-family:'Outfit',sans-serif; color:#10192D; max-height:88vh; overflow-y:auto; }
    #disclaimerSheet.open .dsc-sheet { transform:translate(-50%,0); }
    #disclaimerSheet .dsc-grab { width:40px; height:4px; border-radius:2px; background:#E0E5EF; margin:0 auto 16px; }
    #disclaimerSheet h3 { font-size:20px; font-weight:800; line-height:1.25; margin-bottom:12px; }
    #disclaimerSheet ul { list-style:none; display:flex; flex-direction:column; gap:10px; margin-bottom:14px; }
    #disclaimerSheet li { position:relative; padding-left:20px; font-size:14.5px; line-height:1.5; color:#454C5F; }
    #disclaimerSheet li::before { content:''; position:absolute; left:2px; top:8px; width:7px; height:7px; border-radius:50%; background:#3169ED; }
    #disclaimerSheet li b { color:#10192D; font-weight:600; }
    #disclaimerSheet p { font-size:14px; color:#596378; margin-bottom:18px; }
    #disclaimerSheet .dsc-btn { width:100%; height:48px; border:none; border-radius:12px; background:#3169ED; color:#fff; font:600 16px 'Outfit',sans-serif; cursor:pointer; }`;
  document.head.appendChild(st2);
  desktopBanner();
  // The note now lives in the hamburger menu (A quick, honest note) — it no longer pops up on first visit.
  window.openDisclaimer = firstVisitSheet;

  // ── Loading skeletons + error state (never placeholder people) ──
  window._dwbLoad = 'loading';   // 'loading' | 'ok' | 'error'
  (function () {
    const css = document.createElement('style');
    css.textContent = '.dwb-skel{background:linear-gradient(100deg,#EEF1F6 30%,#F8F9FC 50%,#EEF1F6 70%);background-size:300% 100%;animation:dwbShim 1.4s linear infinite;border-radius:16px;flex-shrink:0}@keyframes dwbShim{to{background-position:-300% 0}}'
      + '.dwb-err{margin:16px;padding:26px 20px;border:1.5px dashed #D5DAE5;border-radius:18px;text-align:center;font-family:Outfit,sans-serif;background:#FAFBFD}.dwb-err-t{font-size:16px;font-weight:700;color:#10192D}.dwb-err-s{font-size:14px;color:#717684;margin-top:4px}'
      + '.dwb-err button{margin-top:14px;border:1.5px solid #3169ED;background:#fff;color:#3169ED;font:600 14px Outfit,sans-serif;padding:9px 18px;border-radius:10px;cursor:pointer}'
      + '.dwb-err.mini{padding:14px;margin:8px 16px}.dwb-err.mini .dwb-err-t{font-size:14px;font-weight:600}'
      + '.botd-scroll>.dwb-err,.helpful-cards>.dwb-err{flex:0 0 calc(100vw - 32px);margin:0}';
    document.head.appendChild(css);
  })();
  window._dwbErrHtml = (retry, mini) => `<div class="dwb-err${mini ? ' mini' : ''}"><div class="dwb-err-t">We couldn’t load this right now</div>${mini ? '' : '<div class="dwb-err-s">Please check your connection and try again.</div>'}<button type="button" onclick="${retry || 'dwbRetryLoad()'}">Try again</button></div>`;
  const _sk = (w, h, extra) => `<div class="dwb-skel" style="width:${w};height:${h};${extra || ''}"></div>`;
  function showSkeletons() {
    window._dwbLoad = 'loading';
    const set = (sel, html) => { const el = typeof sel === 'string' ? document.querySelector(sel) : sel; if (el) el.innerHTML = html; };
    set('#botdCards', _sk('80vw', 'calc(80vw * 4 / 3)', 'border-radius:20px'));
    set('#latestCards', _sk('80vw', 'calc(80vw * 4 / 3)', 'border-radius:20px'));
    set('#helpfulCards', _sk('80vw', 'calc(80vw * 4 / 3)', 'border-radius:20px;margin:0 10%'));
    set('.contributors-row', [1, 2, 3].map(() => _sk('208px', '330px')).join(''));
    set('.trending-grid', [1, 2, 3, 4, 5, 6].map(() => _sk('280px', '124px')).join(''));
    set('.hmiss-row', _sk('310px', '413px', 'border-radius:20px'));
    const sec = document.querySelector('.nebuild-section');
    if (sec) {
      let f = document.getElementById('homeFeedSkel');
      if (!f) { f = document.createElement('div'); f.id = 'homeFeedSkel'; sec.appendChild(f); }
      f.innerHTML = '<div style="padding:18px 16px;display:flex;flex-direction:column;gap:14px">' + _sk('100%', '70px', 'border-radius:14px') + _sk('100%', '300px', 'border-radius:14px') + _sk('100%', '70px', 'border-radius:14px') + '</div>';
    }
  }
  function showLoadError() {
    window._dwbLoad = 'error';
    const set = (sel, html) => { const el = typeof sel === 'string' ? document.querySelector(sel) : sel; if (el) el.innerHTML = html; };
    set('#botdCards', window._dwbErrHtml());
    set('#latestCards', window._dwbErrHtml());
    set('#helpfulCards', window._dwbErrHtml('dwbRetryLoad()', true));
    set('.contributors-row', window._dwbErrHtml('dwbRetryLoad()', true));
    set('.trending-grid', '<div style="width:calc(100vw - 32px)">' + window._dwbErrHtml('dwbRetryLoad()', true) + '</div>');
    set('.hmiss-row', window._dwbErrHtml('dwbRetryLoad()', true));
    const f = document.getElementById('homeFeedSkel'); if (f) f.innerHTML = window._dwbErrHtml();
    ['renderTrendPage', 'renderVibeCards'].forEach(() => {});
  }
  window.dwbRetryLoad = function () { showSkeletons(); run(); };
  showSkeletons();

  // ───────────────────────── boot ─────────────────────────
  let _booted = false;
  async function run() {
    // Retry the data fetch a few times (slow / dropped connections), then fall back to the static homepage
    let data = null;
    for (let attempt = 0; attempt < 3 && !data; attempt++) {
      try {
        const res = await sb.from('posts')
          .select('*, profiles(*), reactions(type), comments(id)')
          .order('created_at', { ascending: false });
        if (!res.error && res.data && res.data.length) data = res.data;
      } catch (e) { /* network hiccup: retry */ }
      if (!data && attempt < 2) await new Promise(r => setTimeout(r, 1500 * (attempt + 1)));
    }
    if (!data) { showLoadError(); return; }   // a later "online" event (or the Try again button) tries once more
    try {
      _booted = true; window._dwbLoad = 'ok';
      const usable = data.filter(p => String(p.title || '').trim().length >= 15 && p.profiles);
      const ranked = usable.map(norm).sort((a, b) => b.score - a.score);
      const all = demote(ranked);
      all.forEach(registerDetail);
      _spotAll = all;
      RANK = new Map(all.map((n, i) => [n.id, i]));
      buildLatest(all);
      buildBotd(all);
      buildHelpful(all);
      buildVibes(all);
      buildSpotlightPicks(all);
      renderSpotlight('mobile');
      buildContributors(all);
      buildTrending(all);
      buildCommunityFeed(usable);
    } catch (e) {
      console.warn('home-live: build failed', e); showLoadError();
    }
  }
  window.addEventListener('online', () => { if (!_booted) run(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();

  // ── Mobile autoplay safety net ──
  // Some phones (iOS Low Power Mode, Data Saver, strict autoplay) refuse silent autoplay until the
  // user touches the page. Force muted, and retry on the first touch / tap, plus when metadata loads.
  function _kickVideos() {
    const vh = window.innerHeight || 800;
    document.querySelectorAll('video.hmiss-video, video.post-video').forEach(v => {
      if (!v.paused || v._userPaused) return;   // already playing, or the viewer paused it on purpose
      const card = v.closest('.botd-card');
      if (card && !card.classList.contains('botd-hero')) return;
      const r = v.getBoundingClientRect();
      if (!r.width || r.bottom < vh * 0.1 || r.top > vh * 0.9) return;
      const rx = r.left + r.width / 2;
      if (rx < 0 || rx > window.innerWidth) return;
      try { v.defaultMuted = true; v.muted = !document.body.classList.contains('sound-on'); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); } catch (e) {}
      const p = v.play();
      if (p && p.catch) p.catch(() => { try { v.muted = true; v.play().catch(() => {}); } catch (e) {} });
    });
  }
  ['touchstart', 'touchend', 'pointerdown', 'click', 'keydown'].forEach(ev =>
    document.addEventListener(ev, () => setTimeout(_kickVideos, 0), { passive: true }));
  window.addEventListener('scroll', (() => { let t; return () => { clearTimeout(t); t = setTimeout(_kickVideos, 250); }; })(), { passive: true });
  setTimeout(_kickVideos, 1200); setTimeout(_kickVideos, 3000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) _kickVideos(); });

  // ── Preload the centred card's video and its neighbours so they start instantly ──
  function _warmCarousel(sc) {
    const cards = [...sc.querySelectorAll('.botd-card, .hmiss-card')];
    if (!cards.length) return;
    const cx = sc.scrollLeft + sc.clientWidth / 2;
    let best = 0, bd = Infinity;
    cards.forEach((c, k) => { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - cx); if (d < bd) { bd = d; best = k; } });
    (window._dwbSlow && window._dwbSlow() ? [best, best + 1] : [best - 1, best, best + 1, best + 2]).forEach(k => {
      const v = cards[k] && cards[k].querySelector('video');
      if (v && v.preload !== 'auto') { v.preload = 'auto'; try { v.load(); } catch (e) {} }
    });
  }
  function _warmAll() { document.querySelectorAll('.botd-scroll, .hmiss-scroll').forEach(_warmCarousel); }
  document.addEventListener('scroll', e => { const t = e.target; if (t && t.classList && (t.classList.contains('botd-scroll') || t.classList.contains('hmiss-scroll'))) _warmCarousel(t); }, { passive: true, capture: true });
  setTimeout(_warmAll, 800); setTimeout(_warmAll, 2500);
})();

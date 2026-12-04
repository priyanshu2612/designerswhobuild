/* track.js — privacy-light analytics for designerswhobuild.co
   Sends anonymous events (random visitor id, page name, signed-in yes/no, device type) to Supabase.
   No names, emails, IP addresses or cookies. Skipped entirely on the owner's own browser. */
(function () {
  'use strict';
  try { if (localStorage.getItem('dwb_owner') === '1') return; } catch (e) {}
  // never count local previews / dev copies of the site
  var _h = location.hostname; if (_h === 'localhost' || _h === '127.0.0.1' || _h === '[::1]' || /\.(localhost|test)$/.test(_h)) return;
  var URL_ = 'https://lrhiwutrgypxulawjdri.supabase.co/rest/v1/rpc/track_event';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxyaGl3dXRyZ3lweHVsYXdqZHJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgyMzU3OTQsImV4cCI6MjA5MzgxMTc5NH0.UU8_L67xLHJXwmA-0Ju7NtWoUUgCLGpJKgICIILaDT4';
  function rid() { return (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()).replace(/-/g, ''); }
  var vid; try { vid = localStorage.getItem('dwb_vid'); if (!vid) { vid = rid(); localStorage.setItem('dwb_vid', vid); } } catch (e) { vid = rid(); }
  var sid, now = Date.now();
  try {
    sid = sessionStorage.getItem('dwb_sid'); var last = +sessionStorage.getItem('dwb_sid_t') || 0;
    if (!sid || now - last > 30 * 60 * 1000) { sid = rid(); sessionStorage.setItem('dwb_sid', sid); }
    sessionStorage.setItem('dwb_sid_t', String(now));
  } catch (e) { sid = rid(); }
  function signedIn() { try { return typeof currentUser !== 'undefined' && !!currentUser; } catch (e) { return false; } }
  function device() { return window.matchMedia('(pointer: coarse)').matches || innerWidth < 820 ? 'mobile' : 'desktop'; }
  function ref() { try { var h = new URL(document.referrer).hostname; return h && h !== location.hostname ? h.replace(/^www\./, '') : ''; } catch (e) { return ''; } }
  function send(event, page) {
    try {
      sessionStorage.setItem('dwb_sid_t', String(Date.now()));
      fetch(URL_, { method: 'POST', keepalive: true,
        headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + KEY },
        body: JSON.stringify({ p_visitor: vid, p_session: sid, p_event: event, p_page: page || null, p_signed_in: signedIn(), p_device: device(), p_ref: ref() }) }).catch(function () {});
    } catch (e) {}
  }
  window.dwbTrack = send;

  var lastPage = null, t;
  function pageView() {
    var p = document.body.getAttribute('data-tab') || 'home';
    if (document.body.hasAttribute('data-static-page')) p = document.body.getAttribute('data-static-page');
    if (p === lastPage) return; lastPage = p; send('view', p);
  }
  function start() {
    pageView();
    new MutationObserver(function () { clearTimeout(t); t = setTimeout(pageView, 350); })
      .observe(document.body, { attributes: true, attributeFilter: ['data-tab'] });
    // menu / sheet actions (wrap the app's own functions)
    [['openNavMenu', 'menu_open'], ['openFeedbackSheet', 'feedback_open'], ['openJoinUsPage', 'join_open'], ['openAuthModal', 'signin_open']].forEach(function (p) {
      var o = window[p[0]]; if (typeof o !== 'function') return;
      window[p[0]] = function () { send(p[1], document.body.getAttribute('data-tab') || 'home'); return o.apply(this, arguments); };
    });
    // "live now" heartbeat: only while the tab is visible AND the person has touched the page in the last 5 minutes;
    // never more than one per 25s and at most 120 per page load (an idle tab left open can't flood the stats)
    var lastActive = Date.now(), lastPing = 0, pings = 0;
    function maybePing() {
      var n = Date.now();
      if (document.hidden || n - lastActive > 5 * 60 * 1000 || n - lastPing < 25000 || pings >= 120) return;
      lastPing = n; pings++; send('ping', lastPage);
    }
    ['pointerdown', 'touchstart', 'keydown', 'scroll', 'mousemove'].forEach(function (ev) {
      addEventListener(ev, function () { lastActive = Date.now(); }, { passive: true, capture: true });
    });
    ['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) { addEventListener(ev, maybePing, { passive: true, capture: true }); });
    setInterval(maybePing, 30000);
    document.addEventListener('visibilitychange', maybePing);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

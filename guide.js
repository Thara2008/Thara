/* Ceylon FC site guide. One file, no dependencies.
   Install: add a script tag for guide.js after motion.js, just before the closing body tag.
   Edit STEPS, PATHS and FIND below to change the wording. */
(function () {
  'use strict';
  if (window.CeylonGuide) return;

  var SEEN_KEY = 'ceylonfc_guide_seen_v1';

  var STEPS = [
    { id: 'home', icon: '🏠', title: 'Home', what: 'Your starting line. The next fixtures, latest results, club news and the current fan poll all sit here.', tip: 'Tap My team on the Next up strip to see only your own matches.' },
    { id: 'league', icon: '🏆', title: 'League', what: 'Live tables, every result and the knockout bracket for each tournament.', tip: 'Open a tournament, then hover a team in the bracket to trace its whole run.' },
    { id: 'reg', icon: '📝', title: 'Reg', what: 'Sign a team up for a tournament with your name, in-game username and UID.', tip: 'Only looking around? Nothing is added until you press Register team.' },
    { id: 'fixtures', icon: '📅', title: 'Fixtures', what: 'Every upcoming kickoff in your own time zone, plus finished results with full match reports.', tip: 'Press Add to calendar to get a reminder in Google, Apple or Outlook.' },
    { id: 'news', icon: '📰', title: 'News', what: 'Match reports, club announcements, transfers and interviews.', tip: 'Filter by category, or open a story and share its link with a friend.' },
    { id: 'fans', icon: '🎮', title: 'Fan Zone', what: 'Predict scores, vote for Man of the Match, build a Team of the Week and answer polls.', tip: 'You get one vote per device. An exact score earns 3 points, the right result 1.' },
    { id: 'players', icon: '👟', title: 'Players', what: 'Squads with XP, levels and badges earned from wins, goals and clean sheets.', tip: 'Open a profile to see goals, clean sheets and the best unbeaten run.' },
    { id: 'power', icon: '⚡', title: 'Power', what: 'The admins’ power rankings, with arrows showing who climbed and who slipped.', tip: 'Read the short note beside each team to see why it moved.' },
    { id: 'hall', icon: '🏅', title: 'Honours', what: 'Club records and every past champion.', tip: 'Tap a number on the honours board to watch it count up.' },
    { id: 'about', icon: '📖', title: 'About', what: 'The club story, mission, season format, staff, links and sponsors.', tip: 'This is where the Discord, WhatsApp and YouTube links live.' }
  ];
  var byId = {};
  STEPS.forEach(function (s) { byId[s.id] = s; });

  var PATHS = [
    { key: 'fan', icon: '🎟️', title: 'I’m a fan', sub: 'Matches, news and games to join in on', ids: ['home', 'fixtures', 'fans', 'news'] },
    { key: 'play', icon: '🎮', title: 'I’m playing', sub: 'Sign up, follow your team, track your XP', ids: ['reg', 'league', 'fixtures', 'players'] },
    { key: 'all', icon: '🧭', title: 'Show me everything', sub: 'A quick look at all ' + STEPS.length + ' pages', ids: STEPS.map(function (s) { return s.id; }) }
  ];

  /* [question, page id, extra search words] */
  var FIND = [
    ['When is my next match?', 'fixtures', 'schedule kickoff time upcoming'],
    ['How do I register my team?', 'reg', 'sign up join enter uid username'],
    ['Where are the standings and bracket?', 'league', 'table points knockout groups'],
    ['How do I vote for Man of the Match?', 'fans', 'motm vote'],
    ['Where are the match reports?', 'fixtures', 'results score report'],
    ['Can I add a match to my calendar?', 'fixtures', 'reminder ics google apple outlook'],
    ['Where is the Discord or WhatsApp link?', 'about', 'social links contact community'],
    ['Who has won before?', 'hall', 'champions trophies history honours'],
    ['How do players earn XP?', 'players', 'level badges xp'],
    ['Which team is in form?', 'power', 'rankings movement'],
    ['What is the latest club news?', 'news', 'stories announcements transfers']
  ];

  var st = document.createElement('style');
  st.textContent = ".cfg-fab,.cfg-panel,.cfg-nudge,.cfg-ring{box-sizing:border-box}\n.cfg-fab[hidden],.cfg-panel[hidden],.cfg-nudge[hidden],.cfg-ring[hidden]{display:none}\n.cfg-fab{position:fixed;z-index:9000;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));display:flex;align-items:center;gap:8px;padding:12px 18px;border:1px solid var(--acc-line,rgba(30,144,255,.5));border-radius:999px;background:var(--surface-2,#061a42);color:var(--txt,#f6f1e0);font:600 19px/1 var(--ui,\"Barlow Condensed\",\"Arial Narrow\",sans-serif);cursor:pointer;box-shadow:0 14px 34px -12px rgba(0,0,0,.8);transition:transform .2s var(--ease,ease),border-color .2s}\n.cfg-fab:hover{transform:translateY(-2px);border-color:var(--acc,#1e90ff)}\n.cfg-pulse::after{content:\"\";position:absolute;inset:-5px;border-radius:inherit;border:2px solid var(--acc,#1e90ff);animation:cfgPulse 1.8s ease-out 3}\n@keyframes cfgPulse{from{opacity:.9;transform:scale(1)}to{opacity:0;transform:scale(1.25)}}\n.cfg-ring{position:fixed;z-index:8990;pointer-events:none;border-radius:8px;border:2px solid var(--gold,#f2c14e);box-shadow:0 0 0 9999px rgba(2,11,34,.62),0 0 24px rgba(242,193,78,.55);transition:left .28s var(--ease,ease),top .28s var(--ease,ease),width .28s var(--ease,ease),height .28s var(--ease,ease)}\n.cfg-panel,.cfg-nudge{position:fixed;z-index:9001;right:max(16px,env(safe-area-inset-right));bottom:calc(max(16px,env(safe-area-inset-bottom)) + 62px);background:var(--surface,#04122f);color:var(--txt,#f6f1e0);border:1px solid var(--line-strong,rgba(255,246,220,.28));border-radius:var(--radius,4px);box-shadow:0 30px 70px -20px rgba(0,0,0,.9);font-family:var(--ui,\"Barlow Condensed\",\"Arial Narrow\",sans-serif);animation:cfgIn .26s var(--ease,ease)}\n@keyframes cfgIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}\n.cfg-panel{width:min(420px,calc(100vw - 32px));max-height:min(74vh,660px);display:flex;flex-direction:column}\n.cfg-panel:focus,.cfg-panel h2:focus{outline:none}\n.cfg-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:16px 16px 4px}\n.cfg-head h2{margin:0;font:400 28px/1.1 var(--display,\"Anton\",\"Arial Narrow\",sans-serif)}\n.cfg-kicker{margin:0 0 4px;color:var(--dim,#8fa6cf);font-size:17px}\n.cfg-x{flex:none;width:40px;height:40px;border:1px solid var(--line-strong,rgba(255,246,220,.28));border-radius:50%;background:transparent;color:inherit;font-size:24px;line-height:1;cursor:pointer}\n.cfg-body{padding:8px 16px 16px;overflow:auto}\n.cfg-lead{margin:6px 0 14px;font-size:20px;line-height:1.4;color:var(--chalk,#fff6dc)}\n.cfg-paths{display:grid;gap:8px}\n.cfg-path{display:flex;align-items:center;gap:14px;width:100%;padding:12px 14px;text-align:left;background:var(--surface-2,#061a42);border:1px solid var(--line,rgba(255,246,220,.12));border-radius:var(--radius,4px);color:inherit;font:inherit;cursor:pointer;transition:border-color .2s,background .2s}\n.cfg-path:hover{border-color:var(--acc,#1e90ff);background:var(--surface-3,#0a2456)}\n.cfg-ico{font-size:28px}\n.cfg-path b{display:block;font-size:22px;font-weight:600}\n.cfg-path small{display:block;color:var(--dim,#8fa6cf);font-size:17px}\n.cfg-h3{margin:20px 0 8px;font-size:20px;font-weight:600}\n.cfg-q{width:100%;padding:11px 12px;background:var(--bg,#020b22);border:1px solid var(--line-strong,rgba(255,246,220,.28));border-radius:var(--radius-sm,3px);color:inherit;font:inherit;font-size:19px}\n.cfg-find{list-style:none;margin:8px 0 0;padding:0}\n.cfg-find button{display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;min-height:44px;padding:8px 4px;background:none;border:0;border-bottom:1px solid var(--line,rgba(255,246,220,.12));color:inherit;font:inherit;font-size:19px;text-align:left;cursor:pointer}\n.cfg-find button:hover span:first-child{color:var(--gold,#f2c14e)}\n.cfg-find em{flex:none;font-style:normal;color:var(--cyan,#5cc2ff);font-size:17px}\n.cfg-none{padding:10px 4px;color:var(--dim,#8fa6cf)}\n.cfg-tip{display:grid;gap:2px;padding:12px 14px;border-left:3px solid var(--gold,#f2c14e);background:var(--acc-soft,rgba(30,144,255,.12));font-size:19px;line-height:1.35}\n.cfg-tip b{color:var(--gold,#f2c14e);font-weight:600}\n.cfg-dots{display:flex;gap:6px;margin-top:16px}\n.cfg-dots i{flex:1;height:4px;border-radius:2px;background:var(--line-strong,rgba(255,246,220,.28))}\n.cfg-dots i.done{background:var(--acc,#1e90ff)}\n.cfg-dots i.on{background:var(--gold,#f2c14e)}\n.cfg-foot{display:flex;align-items:center;gap:8px;padding:12px 16px;border-top:1px solid var(--line,rgba(255,246,220,.12))}\n.cfg-sp{flex:1}\n.cfg-btn{min-height:44px;padding:10px 16px;border:1px solid var(--line-strong,rgba(255,246,220,.28));border-radius:var(--radius-sm,3px);background:transparent;color:inherit;font:600 19px/1 var(--ui,\"Barlow Condensed\",\"Arial Narrow\",sans-serif);cursor:pointer}\n.cfg-btn:hover{border-color:var(--acc,#1e90ff)}\n.cfg-btn.pri{background:var(--acc,#1e90ff);border-color:var(--acc,#1e90ff);color:var(--ink,#020b22)}\n.cfg-wide{width:100%;margin-top:14px}\n.cfg-nudge{width:min(300px,calc(100vw - 32px));padding:14px;font-size:19px;line-height:1.35}\n.cfg-nudge b{display:block;font-size:22px}\n.cfg-nudge div{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}\n.cfg-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}\n.cfg-fab:focus-visible,.cfg-path:focus-visible,.cfg-btn:focus-visible,.cfg-x:focus-visible,.cfg-find button:focus-visible,.cfg-q:focus-visible{outline:2px solid var(--gold,#f2c14e);outline-offset:2px}\n@media(max-width:560px){.cfg-panel{left:8px;right:8px;width:auto;max-height:68vh;bottom:calc(max(12px,env(safe-area-inset-bottom)) + 58px)}.cfg-nudge{right:8px;bottom:calc(max(12px,env(safe-area-inset-bottom)) + 58px)}}\n@media(prefers-reduced-motion:reduce){.cfg-fab,.cfg-panel,.cfg-nudge,.cfg-ring{animation:none!important;transition:none!important}.cfg-pulse::after{display:none}}\n";
  document.head.appendChild(st);

  var tour = null, target = null, fab, ring, panel, nudge;

  function seen() { try { return localStorage.getItem(SEEN_KEY) === '1'; } catch (e) { return false; } }
  function mark() { try { localStorage.setItem(SEEN_KEY, '1'); } catch (e) { /* private mode */ } }
  function el(tag, cls) { var n = document.createElement(tag); if (cls) n.className = cls; return n; }
  function closeBtn() { return '<button type="button" class="cfg-x" data-cfg="close" aria-label="Close guide">×</button>'; }
  function focusHead() { var h = panel.querySelector('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }

  /* The ring sits on the real nav tab, so it follows whatever the site renders. */
  function place(center) {
    var t = target && document.querySelector('.site-tab[data-val="' + target + '"]');
    if (!t) { ring.hidden = true; return; }
    if (center && t.scrollIntoView) t.scrollIntoView({ block: 'nearest', inline: 'center' });
    var r = t.getBoundingClientRect();
    ring.style.left = (r.left - 6) + 'px';
    ring.style.top = (r.top - 6) + 'px';
    ring.style.width = (r.width + 12) + 'px';
    ring.style.height = (r.height + 12) + 'px';
    ring.hidden = false;
  }
  function go(id) {
    var b = document.querySelector('.site-tab[data-val="' + id + '"]');
    if (b) b.click(); else { try { location.hash = '#' + id; } catch (e) { /* no hash routing */ } }
    window.scrollTo(0, 0);
    setTimeout(function () { place(true); }, 90);
    setTimeout(function () { place(true); }, 400);
  }

  function findHTML(q) {
    var words = q.toLowerCase().split(/\s+/).filter(Boolean);
    var rows = FIND.filter(function (f) {
      var hay = (f[0] + ' ' + byId[f[1]].title + ' ' + (f[2] || '')).toLowerCase();
      return words.every(function (w) { return hay.indexOf(w) !== -1; });
    });
    if (!rows.length) return '<li class="cfg-none">Nothing matches that. Try the search button below.</li>';
    return rows.map(function (f) {
      var s = byId[f[1]];
      return '<li><button type="button" data-cfg="find" data-id="' + f[1] + '"><span>' + f[0] + '</span><em>' + s.icon + ' ' + s.title + '</em></button></li>';
    }).join('');
  }

  function homeView() {
    var h = '<div class="cfg-head"><h2>Find your way around</h2>' + closeBtn() + '</div><div class="cfg-body">' +
      '<p class="cfg-lead">Pick what fits you. The guide opens the real pages for you and changes nothing.</p><div class="cfg-paths">';
    PATHS.forEach(function (p) {
      h += '<button type="button" class="cfg-path" data-cfg="path" data-key="' + p.key + '"><span class="cfg-ico" aria-hidden="true">' + p.icon + '</span><span><b>' + p.title + '</b><small>' + p.sub + '</small></span></button>';
    });
    h += '</div><h3 class="cfg-h3">Where do I find…</h3><label class="cfg-sr" for="cfgQ">Filter questions</label>' +
      '<input id="cfgQ" class="cfg-q" type="search" placeholder="Try register, vote or calendar" autocomplete="off">' +
      '<ul class="cfg-find" id="cfgFind">' + findHTML('') + '</ul>' +
      '<button type="button" class="cfg-btn cfg-wide" data-cfg="search">Search a team, player or fixture</button></div>';
    panel.innerHTML = h;
  }

  function stepView() {
    var s = byId[tour.ids[tour.i]], n = tour.ids.length, last = tour.i === n - 1, dots = '';
    for (var k = 0; k < n; k++) dots += '<i class="' + (k === tour.i ? 'on' : k < tour.i ? 'done' : '') + '"></i>';
    panel.innerHTML = '<div class="cfg-head"><div><p class="cfg-kicker">' + tour.title + ', step ' + (tour.i + 1) + ' of ' + n + '</p><h2><span aria-hidden="true">' + s.icon + '</span> ' + s.title + '</h2></div>' + closeBtn() + '</div>' +
      '<div class="cfg-body"><p class="cfg-lead">' + s.what + '</p><div class="cfg-tip"><b>Try this</b><span>' + s.tip + '</span></div><div class="cfg-dots" aria-hidden="true">' + dots + '</div></div>' +
      '<div class="cfg-foot"><button type="button" class="cfg-btn" data-cfg="menu">All paths</button><span class="cfg-sp"></span>' +
      (tour.i ? '<button type="button" class="cfg-btn" data-cfg="prev">Back</button>' : '') +
      '<button type="button" class="cfg-btn pri" data-cfg="' + (last ? 'finish' : 'next') + '">' + (last ? 'Finish' : 'Next') + '</button></div>';
    target = s.id;
    go(s.id);
    focusHead();
  }

  function finishView() {
    tour = null; target = null; place();
    panel.innerHTML = '<div class="cfg-head"><h2>You’re set</h2>' + closeBtn() + '</div><div class="cfg-body"><p class="cfg-lead">That’s the lay of the land. The Guide button stays in the corner whenever you need it.</p>' +
      '<div class="cfg-paths"><button type="button" class="cfg-path" data-cfg="menu"><span class="cfg-ico" aria-hidden="true">🧭</span><span><b>Try another path</b><small>Or look up where something lives</small></span></button></div></div>';
    focusHead();
  }

  function show() {
    panel.hidden = false; nudge.hidden = true;
    fab.classList.remove('cfg-pulse');
    fab.setAttribute('aria-expanded', 'true');
    mark();
  }
  function open() { tour = null; target = null; place(); homeView(); show(); focusHead(); }
  function close() {
    panel.hidden = true; tour = null; target = null; place();
    fab.setAttribute('aria-expanded', 'false');
    fab.focus({ preventScroll: true });
  }
  function start(key) {
    var p = PATHS.filter(function (x) { return x.key === key; })[0];
    if (!p) return open();
    tour = { ids: p.ids.slice(), i: 0, title: p.title };
    show(); stepView();
  }
  function jump(id) {
    panel.hidden = true; tour = null;
    fab.setAttribute('aria-expanded', 'false');
    target = id; go(id);
    setTimeout(function () { if (!tour) { target = null; place(); } }, 2600);
  }

  function onClick(e) {
    var b = e.target.closest && e.target.closest('[data-cfg]');
    if (!b) return;
    var a = b.getAttribute('data-cfg');
    if (a === 'close') close();
    else if (a === 'path') start(b.getAttribute('data-key'));
    else if (a === 'next' && tour) { tour.i++; stepView(); }
    else if (a === 'prev' && tour) { tour.i--; stepView(); }
    else if (a === 'finish') finishView();
    else if (a === 'menu') { tour = null; target = null; place(); homeView(); focusHead(); }
    else if (a === 'find') jump(b.getAttribute('data-id'));
    else if (a === 'search') {
      close();
      var s = document.getElementById('siteSearch');
      window.scrollTo(0, 0);
      if (s) s.focus();
    }
    else if (a === 'nstart') start('all');
    else if (a === 'nclose') { mark(); nudge.hidden = true; fab.classList.remove('cfg-pulse'); }
  }

  function init() {
    ring = el('div', 'cfg-ring'); ring.hidden = true; ring.setAttribute('aria-hidden', 'true');
    fab = el('button', 'cfg-fab'); fab.type = 'button';
    fab.innerHTML = '<span aria-hidden="true">🧭</span><span>Guide</span>';
    fab.setAttribute('aria-haspopup', 'dialog'); fab.setAttribute('aria-expanded', 'false');
    panel = el('section', 'cfg-panel'); panel.hidden = true; panel.tabIndex = -1;
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Site guide');
    nudge = el('div', 'cfg-nudge'); nudge.hidden = true; nudge.setAttribute('role', 'status');
    nudge.innerHTML = '<b>New here?</b><span>Take a quick tour of the site.</span><div><button type="button" class="cfg-btn pri" data-cfg="nstart">Start the tour</button><button type="button" class="cfg-btn" data-cfg="nclose">Not now</button></div>';
    [ring, fab, panel, nudge].forEach(function (n) { document.body.appendChild(n); });

    fab.addEventListener('click', function () { if (panel.hidden) open(); else close(); });
    panel.addEventListener('click', onClick);
    nudge.addEventListener('click', onClick);
    panel.addEventListener('input', function (e) {
      if (e.target.id === 'cfgQ') document.getElementById('cfgFind').innerHTML = findHTML(e.target.value);
    });
    document.addEventListener('click', function (e) {
      var o = e.target.closest && e.target.closest('[data-guide-open]');
      if (o) { e.preventDefault(); open(); }
    });
    document.addEventListener('keydown', function (e) {
      if (panel.hidden) return;
      if (e.key === 'Escape') { close(); return; }
      if (!tour) return;
      var tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
      if (e.key === 'ArrowRight' && tour.i < tour.ids.length - 1) { tour.i++; stepView(); }
      else if (e.key === 'ArrowLeft' && tour.i > 0) { tour.i--; stepView(); }
    });

    var raf = 0;
    function again() { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; place(); }); }
    window.addEventListener('resize', again);
    window.addEventListener('scroll', again, { passive: true });
    var app = document.getElementById('app'), t = 0;
    if (app && window.MutationObserver) {
      new MutationObserver(function () { clearTimeout(t); t = setTimeout(place, 60); }).observe(app, { childList: true });
    }

    if (!seen()) setTimeout(function () {
      if (panel.hidden) { nudge.hidden = false; fab.classList.add('cfg-pulse'); }
    }, 1600);
    if (/[?&]guide(=|&|$)/.test(location.search)) setTimeout(open, 500);
  }

  window.CeylonGuide = { open: open, close: close, start: start };
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
})();

/* Ceylon FC — motion.js
   Broadcast-style motion for the club site:
   - hero headline letters rise in, broadcast bar draws, crest parallax
   - live results / fixtures ticker that speeds up (and reverses) with your scroll
   - giant faded words behind each section that drift as you scroll
   - sections, cards and rows reveal as they enter the screen, titles wipe in
   - right-hand section navigator on wide screens + scroll progress bar
   - clean line icons in the main nav, emojis removed from headings and buttons

   The app redraws #app whenever data changes (every few seconds on Vercel).
   This file watches for those redraws: entrance animations only play when
   you open a page, never on a background refresh.

   Load it after the main script:  <script src="motion.js" defer></script>
   No libraries needed. Everything is skipped for people with "reduce motion" on. */
(function () {
  'use strict';
  var app = document.getElementById('app');
  if (!app || !window.MutationObserver) return;

  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  root.classList.add('fx-js');
  if (reduce) root.classList.add('fx-reduce');

  /* ---------------- helpers ---------------- */
  var EMOJI = /^\s*((?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:️|‍|\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}])*)\s*/u;
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function textOf(el) {
    if (!el) return '';
    var c = el.cloneNode(true);
    $all('small, .fx-emoji, .sr-only', c).forEach(function (n) { n.remove(); });
    return c.textContent.replace(/\s+/g, ' ').trim();
  }
  function routeKey() {
    var k = '';
    try {
      k += (typeof currentRoute === 'function' ? currentRoute() : location.hash);
      if (typeof routePage !== 'undefined') k += '|' + (routePage || '');
      if (typeof routeParam !== 'undefined') k += '|' + (routeParam || '');
      if (typeof view !== 'undefined' && view && view.type === 'tournament') k += '|t:' + view.id;
      if (typeof fanSub !== 'undefined' && k.indexOf('fans') === 0) k += '|' + fanSub;
    } catch (e) { k = location.hash; }
    return k;
  }

  /* ---------------- 1. tidy: emoji out, line icons in ---------------- */
  var ICONS = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    league: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4a3 3 0 0 0 4 4M16 6h4a3 3 0 0 1-4 4"/><path d="M12 13v4M8 21h8M9 17h6"/>',
    reg: '<rect x="5" y="4" width="14" height="17" rx="1"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>',
    fixtures: '<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 14h2M14 14h2M8 17h2"/>',
    news: '<path d="M4 5h13v15H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v9a2 2 0 0 1-2 2"/><path d="M7 9h7M7 12h7M7 15h4"/>',
    fans: '<path d="M7 9h10a4 4 0 0 1 4 4v1a3 3 0 0 1-5.4 1.8L14.5 14h-5l-1.1 1.8A3 3 0 0 1 3 14v-1a4 4 0 0 1 4-4z"/><path d="M8 11v3M6.5 12.5h3"/><circle cx="16" cy="12" r=".6"/><circle cx="17.6" cy="13.6" r=".6"/>',
    players: '<path d="M9 3l-5 3 2 4 2-1v12h8V9l2 1 2-4-5-3a3 3 0 0 1-6 0z"/>',
    power: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    hall: '<circle cx="12" cy="15" r="6"/><path d="M8.5 10L6 3h4l2 5 2-5h4l-2.5 7"/><path d="M12 12.5l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z"/>',
    about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'
  };
  function svg(name) {
    return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + ICONS[name] + '</svg>';
  }
  function stripEmoji(el) {
    for (var i = 0; i < el.childNodes.length; i++) {
      var n = el.childNodes[i];
      if (n.nodeType === 3 && !n.nodeValue.trim()) continue;
      if (n.nodeType !== 3) return;
      var m = n.nodeValue.match(EMOJI);
      if (!m) return;
      var rest = n.nodeValue.slice(m[0].length);
      if (!rest.trim() && !el.children.length) return; // icon-only button: keep it
      var s = document.createElement('span');
      s.className = 'fx-emoji'; s.setAttribute('aria-hidden', 'true'); s.textContent = m[1];
      el.insertBefore(s, n);
      n.nodeValue = rest;
      return;
    }
  }
  function tidy() {
    $all('.site-tab').forEach(function (t) {
      var ic = t.querySelector('span[aria-hidden]'), key = t.getAttribute('data-val');
      if (ic && ICONS[key]) { ic.className = 'fx-ico'; ic.innerHTML = svg(key); }
    });
    $all('.section-title, .page-head h2, .panel h3, .btn, .hero-kicker, .announce-label, .hero-champ-kicker, .hall-kicker, .champ-tag, .strip-time, .fixture-when')
      .forEach(stripEmoji);
  }

  /* ---------------- 2. hero ---------------- */
  function splitChars(el) {
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = document.createDocumentFragment();
          c.nodeValue.split('').forEach(function (ch) {
            if (ch === ' ') { frag.appendChild(document.createTextNode(' ')); return; }
            var s = document.createElement('span');
            s.className = 'fx-ch'; s.style.setProperty('--i', i++); s.textContent = ch;
            frag.appendChild(s);
          });
          c.parentNode.replaceChild(frag, c);
        } else if (c.nodeType === 1) walk(c);
      });
    })(el);
    el.setAttribute('aria-label', el.textContent);
  }
  function splitWords(el) {
    if (el.querySelector('.fx-w, input, button, img')) return;
    var label = textOf(el);
    var words = label.split(/\s+/);
    if (!words[0]) return;
    el.setAttribute('aria-label', label);
    el.innerHTML = words.map(function (w, i) {
      return '<span class="fx-w" aria-hidden="true"><span style="--i:' + i + '">' + w.replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }) + '</span></span>';
    }).join(' ');
  }
  function setupHero(main) {
    var hero = main.querySelector('.home-hero');
    if (!hero) return null;
    var title = hero.querySelector('.hero-title');
    if (title && !title.querySelector('.fx-ch')) splitChars(title);
    if (!hero.querySelector('.fx-scroll')) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'fx-scroll'; b.setAttribute('aria-label', 'Scroll to the latest');
      b.innerHTML = '<span>Scroll</span><i aria-hidden="true"></i>';
      b.addEventListener('click', function () {
        var next = (document.querySelector('.fx-ticker') || hero).nextElementSibling;
        if (next) next.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      });
      hero.appendChild(b);
    }
    return hero;
  }

  /* ---------------- 3. live ticker ---------------- */
  var ticker = null, tickerAnim = null;
  function buildTicker(main, hero) {
    ticker = null; tickerAnim = null;
    if (!hero) return;
    var items = [];
    $all('.result-row', main).slice(0, 6).forEach(function (r) {
      var n = $all('.rn', r), g = $all('.rg', r);
      if (n.length === 2 && g.length === 2)
        items.push('<b>' + esc(n[0].textContent) + '</b><em>' + esc(g[0].textContent) + '–' + esc(g[1].textContent) + '</em><b>' + esc(n[1].textContent) + '</b><small>FT</small>');
    });
    $all('.strip-match', main).slice(0, 6).forEach(function (m) {
      var s = $all('.strip-teams strong', m);
      if (s.length === 2) items.push('<b>' + esc(s[0].textContent) + '</b><em class="vs">vs</em><b>' + esc(s[1].textContent) + '</b><small>Next</small>');
    });
    var kicker = hero.querySelector('.hero-kicker');
    var brand = ['Ceylon FC', textOf(kicker) || 'FC Mobile league', 'Groups', 'Knockouts', 'Silverware'];
    if (!items.length) items = brand.map(function (w) { return '<b class="big">' + esc(w) + '</b>'; });
    var row = items.map(function (h) { return '<span class="fx-tick">' + h + '</span>'; }).join('');
    while ((row.match(/fx-tick/g) || []).length < 8) row += row; // fill wide screens
    var bar = document.createElement('div');
    bar.className = 'fx-ticker'; bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = '<div class="fx-ticker-label">Live</div><div class="fx-ticker-track"><div class="fx-ticker-row">' + row + row + '</div></div>';
    hero.insertAdjacentElement('afterend', bar);
    ticker = bar;
    if (!reduce && bar.animate) {
      var r = bar.querySelector('.fx-ticker-row');
      var len = (r.textContent || '').length;
      tickerAnim = r.animate([{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(-50%,0,0)' }],
        { duration: Math.max(18000, len * 140), iterations: Infinity });
    }
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

  /* ---------------- 4. ghost words + section navigator ---------------- */
  var ghosts = [], secnav = null, secIO = null;
  function setupSections(main) {
    ghosts = [];
    var sections = [];
    $all(':scope > section, :scope > .panel', main).forEach(function (s) {
      var t = s.querySelector('.section-title, h3');
      var label = textOf(t);
      if (!label || label.length > 34) return;
      if (s.classList.contains('panel') && !s.classList.contains('editor-panel')) {
        s.setAttribute('data-ghost', label);
        ghosts.push(s);
      }
      sections.push({ el: s, label: label });
    });
    buildSecnav(sections);
  }
  function buildSecnav(sections) {
    if (secIO) { secIO.disconnect(); secIO = null; }
    if (secnav) { secnav.remove(); secnav = null; }
    root.classList.remove('fx-has-secnav');
    if (sections.length < 3 || !window.IntersectionObserver) return;
    secnav = document.createElement('nav');
    secnav.className = 'fx-secnav'; secnav.setAttribute('aria-label', 'On this page');
    var hero = document.querySelector('.home-hero, .page-head');
    var list = (hero ? [{ el: hero, label: 'Top' }] : []).concat(sections);
    list.forEach(function (s, i) {
      if (!s.el.id) s.el.id = 'fx-sec-' + i;
      var a = document.createElement('a');
      a.href = '#' + s.el.id; a.textContent = s.label;
      a.addEventListener('click', function (e) {
        e.preventDefault(); // the app uses the hash for routing
        s.el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      });
      s.link = a;
      secnav.appendChild(a);
    });
    document.body.appendChild(secnav);
    root.classList.add('fx-has-secnav');
    secIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        list.forEach(function (s) { s.link.classList.toggle('is-active', s.el === en.target); });
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    list.forEach(function (s) { secIO.observe(s.el); });
  }

  /* ---------------- 5. reveals ---------------- */
  var REVEAL = '.page-head, .wrap > .panel, .wrap > section, .home-hero ~ .editor-bar, .cards > .card, .event-list > .fixture-row, ' +
    '.event-list > .result-row, .news-list > .news-card, .player-grid > .player-card, .hall-grid > .hall-card, ' +
    '.honours-grid > .honour-stat, .rank-list > .rank-row, .power-list > .power-row, .ko-matches > .ko-card, ' +
    '.table-wrap, .spotlight-card, .champ-banner, .staff-grid > .staff-card, .sponsor-grid > .sponsor-card, .stat-grid > .stat-box';
  var revealIO = window.IntersectionObserver ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var el = en.target;
      revealIO.unobserve(el);
      el.classList.add('is-in');
      setTimeout(function () { el.classList.remove('fx-r', 'is-in'); el.style.removeProperty('--i'); }, 1400);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }) : null;

  function setupReveals(main, entering) {
    if (reduce || !revealIO) return;
    var vh = window.innerHeight;
    var counts = new Map();
    $all(REVEAL, main).forEach(function (el) {
      if (el.closest('.fx-ticker')) return;
      var top = el.getBoundingClientRect().top;
      // background refresh: anything already on screen stays put, no replay
      if (!entering && top < vh) return;
      var p = el.parentElement, n = counts.get(p) || 0;
      counts.set(p, n + 1);
      el.style.setProperty('--i', Math.min(n, 8));
      el.classList.add('fx-r');
      revealIO.observe(el);
    });
  }

  /* ---------------- 6. scroll + pointer loop ---------------- */
  var progress = document.createElement('div');
  progress.className = 'fx-progress'; progress.setAttribute('aria-hidden', 'true');
  document.body.appendChild(progress);

  var heroEl = null, lastY = window.scrollY, vel = 0, ticking = false, rate = 1;
  function frame() {
    ticking = false;
    var y = window.scrollY, vh = window.innerHeight;
    var max = Math.max(1, document.documentElement.scrollHeight - vh);
    progress.style.transform = 'scaleX(' + Math.min(1, y / max).toFixed(4) + ')';
    root.classList.toggle('fx-scrolled', y > 40);
    if (reduce) return;
    vel = vel * 0.8 + (y - lastY) * 0.2; lastY = y;
    if (heroEl) {
      var h = heroEl.offsetHeight || 1;
      var hp = Math.max(0, Math.min(1, (y - heroEl.offsetTop + 80) / h));
      heroEl.style.setProperty('--hp', hp.toFixed(3));
    }
    ghosts.forEach(function (g) {
      var r = g.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      var p = (vh - r.top) / (vh + r.height);
      g.style.setProperty('--gx', ((0.5 - p) * 220).toFixed(1) + 'px');
    });
    bands.forEach(function (b, i) {
      var r = b.parentNode.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      var p = (vh - r.top) / (vh + r.height);
      b.style.transform = 'translate3d(' + ((i ? -1 : 1) * (p * 30 - 15) - 25).toFixed(2) + '%,0,0)';
    });
    if (tickerAnim) {
      var target = 1 + Math.max(-5, Math.min(7, vel * 0.25));
      rate += (target - rate) * 0.15;
      if (Math.abs(rate) < 0.05) rate = rate < 0 ? -0.05 : 0.05;
      tickerAnim.playbackRate = rate;
      if (ticker) ticker.style.setProperty('--skew', Math.max(-10, Math.min(10, -vel * 0.35)).toFixed(2) + 'deg');
    }
    if (Math.abs(vel) > 0.1 || Math.abs(rate - 1) > 0.02) request();
  }
  function request() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request, { passive: true });

  if (finePointer && !reduce) {
    var pf = 0, pe = null;
    document.addEventListener('pointermove', function (e) {
      pe = e; if (pf) return;
      pf = requestAnimationFrame(function () {
        pf = 0;
        if (!heroEl) return;
        var r = heroEl.getBoundingClientRect();
        if (r.bottom < 0) return;
        heroEl.style.setProperty('--px', (((pe.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
        heroEl.style.setProperty('--py', (((pe.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
      });
    }, { passive: true });
  }

  /* ---------------- 8. page change: slanted broadcast shutter ---------------- */
  var NAMES = { home: 'Home', league: 'League', reg: 'Register', fixtures: 'Fixtures', news: 'Newsroom', fans: 'Fan Zone',
    players: 'Players', power: 'Power Rank', hall: 'Honours', about: 'The Club' };
  var shut = null, shutState = 'idle', shutTimer = 0, bypass = false, firstDone = false;
  function shutterEl() {
    if (shut) return shut;
    shut = document.createElement('div');
    shut.className = 'fx-shutter'; shut.setAttribute('aria-hidden', 'true');
    shut.innerHTML = '<i style="--n:0"></i><i style="--n:1"></i><i style="--n:2"></i><i style="--n:3"></i><i style="--n:4"></i>' +
      '<div class="fx-shutter-label"><small>Ceylon FC</small><b></b></div>';
    document.body.appendChild(shut);
    return shut;
  }
  function setLabel(txt) {
    shutterEl().querySelector('b').innerHTML = String(txt || 'Ceylon FC').split('').map(function (c, i) {
      return '<span style="--i:' + i + '">' + (c === ' ' ? '&nbsp;' : esc(c)) + '</span>';
    }).join('');
  }
  function cover(label, done) {
    var s = shutterEl(); setLabel(label);
    s.classList.remove('reveal', 'instant'); void s.offsetWidth; s.classList.add('cover');
    shutState = 'covering'; clearTimeout(shutTimer);
    shutTimer = setTimeout(function () { shutState = 'covered'; if (done) done(); }, 520);
  }
  function reveal(label) {
    var s = shutterEl(); clearTimeout(shutTimer);
    if (shutState === 'idle') { // route changed without a click (back button, open a league…)
      setLabel(label); s.classList.add('cover', 'instant'); void s.offsetWidth; s.classList.remove('instant');
    }
    shutState = 'revealing';
    s.classList.add('reveal');
    shutTimer = setTimeout(function () { s.classList.remove('cover', 'reveal'); shutState = 'idle'; }, 900);
  }
  function routeName() {
    var r = ''; try { r = currentRoute(); } catch (e) { r = (location.hash || '#home').slice(1); }
    try { if (typeof view !== 'undefined' && view && view.type === 'tournament') { var t = findTournament(view.id); if (t) return t.name; } } catch (e) {}
    return NAMES[r] || r;
  }
  window.addEventListener('click', function (e) {
    if (bypass || reduce || e.button || e.metaKey || e.ctrlKey || e.shiftKey || shutState !== 'idle') return;
    var el = e.target.closest && e.target.closest('.site-tab[data-action="site-go"], .brand[data-action="site-go"], main [data-action="site-go"]');
    if (!el || !app.contains(el)) return;
    var val = el.getAttribute('data-val') || 'home', cur = '';
    try { cur = currentRoute(); } catch (er) {}
    if (val === cur && !(typeof view !== 'undefined' && view && view.type === 'tournament')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    cover(NAMES[val] || textOf(el) || val, function () {
      var sel = '[data-action="site-go"][data-val="' + val.replace(/"/g, '') + '"]';
      var target = el.isConnected ? el : app.querySelector(sel);
      if (!target) { reveal(); return; }
      bypass = true; try { target.click(); } finally { bypass = false; }
      setTimeout(function () { if (shutState === 'covered') reveal(); }, 80);
    });
  }, true);

  /* ---------------- 9. hero arena: floodlit pitch grid on canvas ---------------- */
  var arenaC = null, actx = null, arenaOn = false, arenaVis = true, aW = 0, aH = 0, aDpr = 1, aT = 0, warp = 0, dots = [], flashes = [];
  function arena(hero) {
    if (reduce || !hero) return;
    if (!arenaC) {
      arenaC = document.createElement('canvas'); arenaC.className = 'fx-arena'; arenaC.setAttribute('aria-hidden', 'true');
      actx = arenaC.getContext('2d');
      for (var i = 0; i < 70; i++) dots.push({ x: Math.random(), y: Math.random(), s: Math.random() * 1.6 + .4, v: Math.random() * .25 + .05, p: Math.random() * 6.28 });
      if (window.IntersectionObserver) new IntersectionObserver(function (en) { arenaVis = en[0].isIntersecting; if (arenaVis) arenaStart(); }).observe(arenaC);
      document.addEventListener('visibilitychange', function () { if (!document.hidden) arenaStart(); });
      window.addEventListener('resize', arenaSize, { passive: true });
    }
    if (arenaC.parentNode !== hero) {
      hero.insertBefore(arenaC, hero.firstChild);
      var beams = document.createElement('div'); beams.className = 'fx-beams'; beams.setAttribute('aria-hidden', 'true');
      beams.innerHTML = '<i></i><i></i>';
      hero.insertBefore(beams, arenaC.nextSibling);
      if (window.IntersectionObserver) { /* re-observe on the new hero */ }
    }
    arenaSize(); arenaStart();
  }
  function arenaSize() {
    if (!arenaC || !arenaC.parentNode) return;
    aDpr = Math.min(window.devicePixelRatio || 1, 1.5);
    aW = arenaC.parentNode.offsetWidth; aH = arenaC.parentNode.offsetHeight;
    arenaC.width = Math.round(aW * aDpr); arenaC.height = Math.round(aH * aDpr);
  }
  function arenaStart() { if (!arenaOn && arenaC) { arenaOn = true; requestAnimationFrame(arenaDraw); } }
  function arenaDraw(now) {
    if (!arenaC || !arenaC.isConnected || !arenaVis || document.hidden) { arenaOn = false; return; }
    requestAnimationFrame(arenaDraw);
    var dt = Math.min(50, now - (aT || now)); aT = now;
    warp += ((Math.min(40, Math.abs(vel)) / 40) - warp) * .08;
    var c = actx, w = aW, h = aH, d = aDpr;
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
    var px = parseFloat(heroEl && heroEl.style.getPropertyValue('--px')) || 0;
    var hy = h * .58, vx = w * (.62 + px * .04); // horizon + vanishing point
    // receding floor lines (move toward you; faster when you scroll)
    var speed = .00018 + warp * .0016, off = (now * speed) % 1;
    for (var k = 0; k < 16; k++) {
      var z = (k + 1 - off) / 16, y = hy + (h - hy) * z * z;
      c.strokeStyle = 'rgba(255,107,44,' + (z * .42).toFixed(3) + ')'; c.lineWidth = z * 1.4 + .2;
      c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke();
    }
    // converging lines
    for (var j = -14; j <= 14; j++) {
      var bx = vx + j * w * .09;
      var g = c.createLinearGradient(0, hy, 0, h); g.addColorStop(0, 'rgba(255,107,44,0)'); g.addColorStop(1, 'rgba(255,107,44,.38)');
      c.strokeStyle = g; c.lineWidth = 1;
      c.beginPath(); c.moveTo(vx + j * 6, hy); c.lineTo(bx + (bx - vx) * 1.2, h); c.stroke();
    }
    // centre circle painted on the floor
    c.strokeStyle = 'rgba(15,27,61,.13)'; c.lineWidth = 1.5;
    c.beginPath(); c.ellipse(vx, hy + (h - hy) * .55, w * .2, (h - hy) * .2, 0, 0, 6.283); c.stroke();
    // horizon glow
    var hg = c.createLinearGradient(0, hy - 60, 0, hy + 40); hg.addColorStop(0, 'rgba(255,107,44,0)'); hg.addColorStop(.6, 'rgba(255,107,44,.22)'); hg.addColorStop(1, 'rgba(255,107,44,0)');
    c.fillStyle = hg; c.fillRect(0, hy - 60, w, 100);
    // floodlight dust drifting up
    for (var i = 0; i < dots.length; i++) {
      var p = dots[i];
      p.y -= p.v * dt / 1000 * (1 + warp * 6); p.p += dt / 600;
      if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
      c.fillStyle = 'rgba(15,27,61,' + (.25 + Math.sin(p.p) * .2).toFixed(3) + ')';
      c.fillRect(p.x * w, p.y * hy * 1.1, p.s, p.s);
    }
    // crowd camera flashes in the stands
    if (Math.random() < .06) flashes.push({ x: Math.random() * w, y: hy * (.55 + Math.random() * .4), a: 1 });
    for (var f = flashes.length - 1; f >= 0; f--) {
      var fl = flashes[f]; fl.a -= dt / 260;
      if (fl.a <= 0) { flashes.splice(f, 1); continue; }
      var rg = c.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, 10);
      rg.addColorStop(0, 'rgba(15,27,61,' + fl.a.toFixed(3) + ')'); rg.addColorStop(1, 'rgba(15,27,61,0)');
      c.fillStyle = rg; c.fillRect(fl.x - 10, fl.y - 10, 20, 20);
    }
  }

  /* ---------------- 10. hero scorebug: cycles the latest results ---------------- */
  var bugTimer = 0, bugIdx = 0;
  function scorebug(main, hero) {
    clearInterval(bugTimer);
    if (!hero) return;
    var res = [];
    $all('.result-row', main).slice(0, 5).forEach(function (r) {
      var n = $all('.rn', r), g = $all('.rg', r), chip = r.querySelector('.chip, .event-round');
      if (n.length === 2 && g.length === 2) res.push({ a: n[0].textContent, b: n[1].textContent, x: +g[0].textContent, y: +g[1].textContent, tag: textOf(chip) });
    });
    if (!res.length) return;
    var bug = document.createElement('div');
    bug.className = 'fx-bug'; bug.setAttribute('aria-hidden', 'true');
    function paint(i, anim) {
      var m = res[i % res.length];
      bug.innerHTML = '<div class="fx-bug-head"><span>Latest result</span><em>FT</em></div>' +
        '<div class="fx-bug-body' + (anim ? ' flip' : '') + '">' +
        '<div class="fx-bug-row' + (m.x > m.y ? ' win' : '') + '"><b>' + esc(m.a) + '</b><strong>' + m.x + '</strong></div>' +
        '<div class="fx-bug-row' + (m.y > m.x ? ' win' : '') + '"><b>' + esc(m.b) + '</b><strong>' + m.y + '</strong></div></div>' +
        '<div class="fx-bug-foot">' + esc(m.tag || 'Ceylon FC') + '<span>' + res.map(function (_, k) { return '<i' + (k === i % res.length ? ' class="on"' : '') + '></i>'; }).join('') + '</span></div>';
    }
    paint(bugIdx, false);
    hero.appendChild(bug);
    if (!reduce && res.length > 1) bugTimer = setInterval(function () {
      if (!bug.isConnected) { clearInterval(bugTimer); return; }
      bugIdx++; paint(bugIdx, true);
    }, 4200);
  }

  /* ---------------- 11. giant scrolling banner between sections ---------------- */
  var bands = [];
  function banner(main, hero) {
    bands = [];
    if (!hero) return;
    var anchor = main.querySelector('.honours-grid');
    anchor = anchor ? anchor.closest('section, .panel') : null;
    if (!anchor || anchor.parentNode !== main) return;
    var season = textOf(hero.querySelector('.hero-kicker')).split('·')[0].trim() || 'FC Mobile';
    var words = ['Ceylon FC', season, 'Groups', 'Knockouts', 'Silverware', 'FC Mobile league'];
    var line = words.map(function (w) { return '<span>' + esc(w) + '</span><i>✦</i>'; }).join('');
    var el = document.createElement('div');
    el.className = 'fx-band'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="fx-band-row a">' + line + line + line + '</div><div class="fx-band-row b">' + line + line + line + '</div>';
    main.insertBefore(el, anchor);
    bands = $all('.fx-band-row', el);
  }

  /* ---------------- 12. title glitch ---------------- */
  var glitchTimer = 0;
  function glitch(hero) { return; /* calmer, professional: effect retired */
    clearInterval(glitchTimer);
    var t = hero && hero.querySelector('.hero-title');
    if (!t || reduce) return;
    function hit() { if (!t.isConnected) { clearInterval(glitchTimer); return; } t.classList.remove('fx-glitch'); void t.offsetWidth; t.classList.add('fx-glitch'); }
    t.addEventListener('pointerenter', hit);
    glitchTimer = setInterval(function () { if (!document.hidden && window.scrollY < innerHeight) hit(); }, 6500);
    setTimeout(hit, 1500);
  }

  /* ---------------- 13. nav: sliding active marker ---------------- */
  var navRect = null;
  function navLine() {
    var nav = document.querySelector('.site-nav'), act = nav && nav.querySelector('.site-tab.active');
    if (!nav || !act) return;
    var line = document.createElement('span'); line.className = 'fx-navline'; line.setAttribute('aria-hidden', 'true');
    nav.appendChild(line);
    var to = { l: act.offsetLeft, w: act.offsetWidth };
    function set(r) { line.style.transform = 'translateX(' + r.l + 'px)'; line.style.width = r.w + 'px'; }
    if (navRect && !reduce && (navRect.l !== to.l)) {
      set(navRect); void line.offsetWidth;
      line.classList.add('go'); set(to);
    } else set(to);
    navRect = to;
  }

  /* ---------------- 14. desktop: 3D tilt, magnetic buttons, cursor ring, click burst ---------------- */
  if (finePointer && !reduce) {
    var TILT = '.card, .honour-stat, .hero-champ, .fx-bug, .spotlight-card, .player-card, .news-card, .hall-card, .staff-card';
    var tiltEl = null, magEl = null;
    var ring = document.createElement('div'); ring.className = 'fx-cursor'; ring.setAttribute('aria-hidden', 'true');
    document.body.appendChild(ring); ring.style.opacity = '0';
    var cx = -100, cy = -100, rx = -100, ry = -100, ringOn = false;
    function ringLoop() {
      rx += (cx - rx) * .22; ry += (cy - ry) * .22;
      ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';
      if (Math.abs(cx - rx) + Math.abs(cy - ry) > .3) requestAnimationFrame(ringLoop); else ringOn = false;
    }
    document.addEventListener('pointermove', function (e) {
      cx = e.clientX; cy = e.clientY;
      if (ring.style.opacity === '0') { ring.style.opacity = ''; rx = cx; ry = cy; }
      if (!ringOn) { ringOn = true; requestAnimationFrame(ringLoop); }
      var t = e.target.closest ? e.target : null;
      ring.classList.toggle('hot', !!(t && t.closest('button, a, [data-action], input, select, textarea, label')));
      // tilt
      var te = t && t.closest(TILT);
      if (tiltEl && tiltEl !== te) { tiltEl.classList.remove('fx-tilting'); tiltEl.style.removeProperty('--rx'); tiltEl.style.removeProperty('--ry'); }
      tiltEl = te;
      if (te) {
        var r = te.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        te.classList.add('fx-tilting');
        te.style.setProperty('--rx', ((.5 - y) * 12).toFixed(2) + 'deg');
        te.style.setProperty('--ry', ((x - .5) * 14).toFixed(2) + 'deg');
        te.style.setProperty('--sx', (x * 100).toFixed(1) + '%'); te.style.setProperty('--sy', (y * 100).toFixed(1) + '%');
      }
      // magnetic buttons
      var me = t && t.closest('.btn.primary, .hero-actions .btn, .fx-scroll');
      if (magEl && magEl !== me) magEl.style.translate = '';
      magEl = me;
      if (me) {
        var b = me.getBoundingClientRect();
        me.style.translate = ((e.clientX - b.left - b.width / 2) * .28).toFixed(1) + 'px ' + ((e.clientY - b.top - b.height / 2) * .35).toFixed(1) + 'px';
      }
    }, { passive: true });
    document.addEventListener('pointerleave', function () { ring.style.opacity = '0'; });
    document.addEventListener('pointerenter', function () { ring.style.opacity = ''; });
    document.addEventListener('pointerdown', function (e) {
      ring.classList.add('down'); setTimeout(function () { ring.classList.remove('down'); }, 180);
      if (!e.target.closest || !e.target.closest('button, [data-action]')) return;
      var bst = document.createElement('span'); bst.className = 'fx-burst'; bst.setAttribute('aria-hidden', 'true');
      bst.style.left = e.clientX + 'px'; bst.style.top = e.clientY + 'px';
      bst.innerHTML = '<i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>';
      document.body.appendChild(bst); setTimeout(function () { bst.remove(); }, 700);
    }, { passive: true });
  }

  /* ---------------- 15. home: live group standings ---------------- */
  function standings(main, hero) {
    if (!hero) return;
    try {
      var ts = (state.tournaments || []).filter(function (t) { return t.groups && t.groups.length && t.matches.some(function (m) { return m.groupId && m.homeGoals != null; }); });
      if (!ts.length) return;
      ts.sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
      var t = ts[0];
      var groups = t.groups.slice(0, 4).map(function (g) {
        var rows = computeGroupTable(t, g.id), max = Math.max(1, rows.reduce(function (m, r) { return Math.max(m, r.pts); }, 0));
        return '<div class="fx-group"><div class="fx-group-head"><b>' + esc(g.name) + '</b>' +
          '<button type="button" class="btn small" data-action="open-tournament" data-id="' + esc(t.id) + '">Full table</button></div>' +
          '<table class="fx-table"><thead><tr><th>#</th><th class="tm">Club</th><th>P</th><th class="x">W</th><th class="x">D</th><th class="x">L</th><th>GD</th><th>Pts</th></tr></thead><tbody>' +
          rows.map(function (r, i) {
            return '<tr class="' + (i < 2 ? 'q' : '') + '" style="--w:' + (r.pts / max * 100).toFixed(0) + '%;--i:' + i + '"><td>' + r.rank + '</td><td class="tm">' + esc(r.team.name) + '</td><td>' + r.p +
              '</td><td class="x">' + r.w + '</td><td class="x">' + r.d + '</td><td class="x">' + r.l + '</td><td>' + (r.gd > 0 ? '+' : '') + r.gd + '</td><td class="pts">' + r.pts + '</td></tr>';
          }).join('') + '</tbody></table></div>';
      }).join('');
      var sec = document.createElement('section');
      sec.className = 'panel fx-standings';
      sec.innerHTML = '<div class="section-title">Group standings <small>' + esc(t.name) + ' · top two go through</small></div><div class="fx-groups">' + groups + '</div>';
      var res = main.querySelector('.event-list');
      var after = res ? res.closest('.panel') : null;
      if (after && after.parentNode === main) after.insertAdjacentElement('afterend', sec);
      else hero.parentNode.insertBefore(sec, (main.querySelector('.fx-ticker') || hero).nextSibling);
    } catch (e) { /* app helpers missing: skip quietly */ }
  }

  /* ---------------- 16. inner pages: animated header band ---------------- */
  function pageBand(main) {
    var head = main.querySelector(':scope > .page-head');
    if (!head) return null;
    var h = head.querySelector('h2');
    head.setAttribute('data-word', textOf(h).split(' ')[0] || '');
    head.classList.add('fx-band-head');
    return head;
  }

  /* ---------------- 17. hero orb: 3D football made of light, reacts to mouse, bursts on click ---------------- */
  var orb = null, octx = null, orbOn = false, orbVis = true, oS = 0, oD = 1, oPts = null, oEdges = null, oYaw = 0, oTx = 0, oTy = 0, oRx = 0, oRy = 0, oBurst = [], oT = 0;
  function orbBuild() {
    var N = 260, ga = Math.PI * (3 - Math.sqrt(5)); oPts = [];
    for (var i = 0; i < N; i++) { var y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * ga; oPts.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
    oEdges = [];
    for (var a1 = 0; a1 < N; a1++) for (var b1 = a1 + 1; b1 < N; b1++) {
      var dx = oPts[a1][0] - oPts[b1][0], dy = oPts[a1][1] - oPts[b1][1], dz = oPts[a1][2] - oPts[b1][2];
      if (dx * dx + dy * dy + dz * dz < .12) oEdges.push([a1, b1]);
    }
  }
  function orbMount(hero) {
    if (reduce || !hero) return;
    if (!orb) {
      orbBuild();
      orb = document.createElement('canvas'); orb.className = 'fx-orb'; orb.setAttribute('aria-label', 'Interactive football. Click for fireworks.'); orb.setAttribute('role', 'img');
      octx = orb.getContext('2d');
      if (window.IntersectionObserver) new IntersectionObserver(function (en) { orbVis = en[0].isIntersecting; if (orbVis) orbStart(); }).observe(orb);
      orb.addEventListener('pointerdown', function (e) {
        var r = orb.getBoundingClientRect(), cx = (e.clientX - r.left) / r.width * oS, cy = (e.clientY - r.top) / r.height * oS;
        for (var i = 0; i < 90; i++) { var a = Math.random() * 6.283, v = Math.random() * 7 + 2; oBurst.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, l: 1, c: Math.random() < .35 ? '15,27,61' : (Math.random() < .3 ? '255,107,44' : '255,107,44') }); }
        oYaw += 1.2;
      });
      window.addEventListener('resize', orbSize, { passive: true });
      document.addEventListener('pointermove', function (e) { oTx = (e.clientX / innerWidth - .5) * 2; oTy = (e.clientY / innerHeight - .5) * 2; }, { passive: true });
    }
    if (orb.parentNode !== hero) hero.appendChild(orb);
    orbSize(); orbStart();
  }
  function orbSize() {
    if (!orb || !orb.parentNode) return;
    oD = Math.min(window.devicePixelRatio || 1, 1.75);
    oS = Math.round(Math.min(Math.max(innerWidth * .34, 300), 560));
    orb.style.width = oS + 'px'; orb.style.height = oS + 'px';
    orb.width = oS * oD; orb.height = oS * oD;
  }
  function orbStart() { if (!orbOn && orb) { orbOn = true; requestAnimationFrame(orbDraw); } }
  function orbDraw(now) {
    if (!orb || !orb.isConnected || !orbVis || document.hidden) { orbOn = false; return; }
    requestAnimationFrame(orbDraw);
    var dt = Math.min(50, now - (oT || now)); oT = now;
    oYaw += dt * .00022 + Math.min(40, Math.abs(vel)) * .0006;
    oRx += (oTy * .35 - oRx) * .06; oRy += (oTx * .5 - oRy) * .06;
    var c = octx, S = oS, R = S * .31, cx = S / 2, cy = S / 2;
    c.setTransform(oD, 0, 0, oD, 0, 0); c.clearRect(0, 0, S, S);
    var g = c.createRadialGradient(cx, cy, R * .2, cx, cy, R * 1.5); g.addColorStop(0, 'rgba(255,107,44,.22)'); g.addColorStop(1, 'rgba(255,107,44,0)');
    c.fillStyle = g; c.fillRect(0, 0, S, S);
    var cyw = Math.cos(oYaw + oRy), syw = Math.sin(oYaw + oRy), cxp = Math.cos(oRx), sxp = Math.sin(oRx), P = [], i;
    for (i = 0; i < oPts.length; i++) {
      var p = oPts[i], x = p[0] * cyw + p[2] * syw, z = -p[0] * syw + p[2] * cyw, y = p[1] * cxp - z * sxp; z = p[1] * sxp + z * cxp;
      var k = 1 / (1 - z * .28); P.push([cx + x * R * k, cy + y * R * k, z]);
    }
    c.lineWidth = 1;
    for (i = 0; i < oEdges.length; i++) {
      var A = P[oEdges[i][0]], B = P[oEdges[i][1]], d = (A[2] + B[2]) / 2;
      c.strokeStyle = 'rgba(' + (d > 0 ? '15,27,61' : '255,107,44') + ',' + (.06 + (d + 1) * .2).toFixed(3) + ')';
      c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.stroke();
    }
    for (i = 0; i < P.length; i++) { var q = P[i], a = .15 + (q[2] + 1) * .42; c.fillStyle = q[2] > 0 ? 'rgba(15,27,61,' + a.toFixed(2) + ')' : 'rgba(255,107,44,' + a.toFixed(2) + ')'; var sz = 1 + (q[2] + 1) * 1.2; c.fillRect(q[0] - sz / 2, q[1] - sz / 2, sz, sz); }
    c.strokeStyle = 'rgba(255,107,44,.55)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(cx, cy, R * 1.28, R * 1.28 * Math.abs(sxp * .5 + .22), -.35, 0, 6.283); c.stroke();
    for (i = oBurst.length - 1; i >= 0; i--) {
      var b = oBurst[i]; b.x += b.vx; b.y += b.vy; b.vy += .12; b.vx *= .985; b.l -= dt / 1100;
      if (b.l <= 0) { oBurst.splice(i, 1); continue; }
      c.fillStyle = 'rgba(' + b.c + ',' + b.l.toFixed(2) + ')'; c.fillRect(b.x, b.y, 3, 3);
    }
  }

  /* ---------------- 18. title letters flee the cursor ---------------- */
  var fleeOn = false, fmx = -999, fmy = -999, fleeHero = null;
  function flee(hero) { return; /* calmer, professional: effect retired */
    fleeHero = hero;
    if (!finePointer || reduce || !hero || fleeOn) return;
    fleeOn = true;
    document.addEventListener('pointermove', function (e) { fmx = e.clientX; fmy = e.clientY; if (!fleeRaf) fleeRaf = requestAnimationFrame(fleeStep); }, { passive: true });
  }
  var fleeRaf = 0;
  function fleeStep() {
    fleeRaf = 0;
    var chs = fleeHero && fleeHero.isConnected ? fleeHero.querySelectorAll('.hero-title .fx-ch') : [], busy = false;
    for (var i = 0; i < chs.length; i++) {
      var el = chs[i], r = el.getBoundingClientRect(), dx = r.left + r.width / 2 - fmx, dy = r.top + r.height / 2 - fmy, d = Math.sqrt(dx * dx + dy * dy), f = Math.max(0, 1 - d / 230);
      if (f > 0) { busy = true; var m = f * f * 46; el.style.translate = (dx / (d || 1) * m).toFixed(1) + 'px ' + (dy / (d || 1) * m * .6).toFixed(1) + 'px'; el.style.rotate = (dx / (d || 1) * f * 14).toFixed(1) + 'deg'; el.__f = 1; }
      else if (el.__f) { el.style.translate = ''; el.style.rotate = ''; el.__f = 0; }
    }
    if (busy) fleeRaf = requestAnimationFrame(fleeStep);
  }

  /* ---------------- 19. headings scramble into place ---------------- */
  var scrSeen = {}, SC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&';
  function scramble(main) { return; /* calmer, professional: effect retired */
    if (reduce || !window.IntersectionObserver) return;
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        if (!x.isIntersecting) return; io.unobserve(x.target);
        var node = x.target.__t, full = node.nodeValue, key = location.hash + full;
        if (scrSeen[key]) return; scrSeen[key] = 1;
        var start = performance.now(), dur = 650 + full.length * 25;
        (function tick(now) {
          var p = Math.min(1, (now - start) / dur), n = Math.floor(p * full.length), out = '';
          for (var i = 0; i < full.length; i++) out += i < n || full[i] === ' ' ? full[i] : SC[Math.floor(Math.random() * SC.length)];
          if (node.isConnected) node.nodeValue = out;
          if (p < 1 && node.isConnected) requestAnimationFrame(tick); else if (node.isConnected) node.nodeValue = full;
        })(start);
      });
    }, { threshold: .6 });
    $all('.section-title', main).forEach(function (t) {
      for (var n = t.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.nodeValue.trim().length > 2) { t.__t = n; io.observe(t); break; }
    });
  }

  /* ---------------- 7. on every redraw ---------------- */
  function intro() {
    var seen = false;
    try { seen = sessionStorage.getItem('cfc_intro') === '1'; sessionStorage.setItem('cfc_intro', '1'); } catch (e) { seen = true; }
    if (seen || reduce) return;
    var el = document.createElement('div');
    el.className = 'fx-intro'; el.setAttribute('aria-hidden', 'true');
    var html = '', i = 0;
    'Ceylon'.split('').forEach(function (c) { html += '<span style="--i:' + (i++) + '">' + c + '</span>'; });
    html += '<span style="--i:' + (i++) + '">&nbsp;</span>';
    'FC'.split('').forEach(function (c) { html += '<span class="b" style="--i:' + (i++) + '">' + c + '</span>'; });
    el.innerHTML = '<div class="fx-intro-word">' + html + '</div><div class="fx-intro-bar"><i></i></div>';
    document.body.appendChild(el);
    var gone = false;
    function out() {
      if (gone) return; gone = true;
      el.classList.add('out');
      var main = app.querySelector('main.wrap');
      if (main) { main.classList.remove('fx-play'); void main.offsetWidth; main.classList.add('fx-play'); setTimeout(function () { main.classList.remove('fx-play'); }, 2600); }
      setTimeout(function () { el.remove(); }, 900);
    }
    el.addEventListener('click', out);
    setTimeout(out, 1350);
  }
  intro();

  var lastKey = null;
  function onRender() {
    var main = app.querySelector('main.wrap');
    tidy();
    if (!main) return;
    var key = routeKey();
    var entering = key !== lastKey;
    lastKey = key;

    heroEl = setupHero(main);
    $all('.page-head h2', main).forEach(splitWords);
    buildTicker(main, heroEl);
    var band = heroEl ? null : pageBand(main);
    arena(heroEl || band);
    standings(main, heroEl);
    orbMount(heroEl); flee(heroEl); scramble(main);
    scorebug(main, heroEl);
    banner(main, heroEl);
    glitch(heroEl);
    navLine();
    setupSections(main);
    setupReveals(main, entering);

    if (entering && !reduce) {
      if (firstDone) reveal(routeName());
      firstDone = true;
      main.classList.add('fx-play');
      setTimeout(function () { main.classList.remove('fx-play'); }, 2600);
    }
    request();
  }

  new MutationObserver(function (muts) {
    for (var i = 0; i < muts.length; i++) if (muts[i].addedNodes.length) { onRender(); return; }
  }).observe(app, { childList: true });
  if (app.children.length) onRender();
})();

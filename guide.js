/* Ceylon FC — site assistant ("Ask Ceylon FC") + guided tour
   Answers from the live league data using the site's own search helpers.
   No server, no AI service, no libraries. Load after the main app script. */
(function () {
  'use strict';
  if (window.__cfcGuide) return; window.__cfcGuide = true;

  var LS_SEEN = 'cfc_guide_seen_v1';
  var doc = document;
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function safe(f, d) { try { return f(); } catch (e) { return d; } }
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- app data helpers (all wrapped: the assistant never breaks the site) ---------- */
  function S() { return safe(function () { return state; }, null); }
  function tournaments() { var s = S(); return (s && s.tournaments) || []; }
  function latestTournament() {
    var ts = tournaments().slice().sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
    return ts.find(function (t) { return t.matches && t.matches.some(function (m) { return m.homeGoals != null; }); }) || ts[0] || null;
  }
  function upcoming() { return safe(function () { return upcomingMatches(); }, []); }
  function finished() { return safe(function () { return finishedMatches(); }, []); }
  function when(m) { return safe(function () { return m.kickoff ? localDateTime(m.kickoff) : 'Kickoff time TBC'; }, 'Kickoff time TBC'); }
  function search(q) { return safe(function () { return searchResultsFor(q); }, null); }

  /* ---------- building blocks for answers ---------- */
  function go(tab, label, sub) { return '<button type="button" class="ga-go" data-ga-go="' + E(tab) + '"' + (sub ? ' data-ga-sub="' + E(sub) + '"' : '') + '>' + E(label) + '</button>'; }
  function act(action, id, label, primary) { return '<button type="button" class="ga-go' + (primary ? ' pri' : '') + '" data-action="' + E(action) + '" data-id="' + E(id) + '">' + E(label) + '</button>'; }
  function row(html) { return '<div class="ga-actions">' + html + '</div>'; }
  function matchLine(x) {
    var score = x.finished ? '<b class="ga-score">' + x.hs + ' – ' + x.as + '</b>' : '<span class="ga-vs">vs</span>';
    return '<button type="button" class="ga-match" data-action="open-match" data-id="' + E(x.key) + '">' +
      '<span class="ga-m-teams">' + E(x.home) + ' ' + score + ' ' + E(x.away) + '</span>' +
      '<small>' + E(x.finished ? (x.round + ' · ' + x.t.name) : (when(x) + ' · ' + x.round)) + '</small></button>';
  }
  function chips(list) {
    return '<div class="ga-chips">' + list.map(function (c) { return '<button type="button" class="ga-chip" data-ga-ask="' + E(c) + '">' + E(c) + '</button>'; }).join('') + '</div>';
  }
  var START_CHIPS = ['Show me around', 'Next matches', 'Group standings', 'Latest results', 'How do I register?', 'Find my team'];

  /* ---------- answers ---------- */
  function aNext(teamId) {
    var list = upcoming();
    if (teamId) list = list.filter(function (x) { return x.homeId === teamId || x.awayId === teamId; });
    list = list.slice(0, 4);
    if (!list.length) return 'No upcoming matches are scheduled yet. Fixtures appear once an admin draws the next round and sets kickoff times.' + row(go('fixtures', 'Open Fixtures'));
    return 'Next up' + (teamId ? '' : ' across Ceylon FC') + '. Times are in your own time zone:' + list.map(matchLine).join('') + row(go('fixtures', 'All fixtures'));
  }
  function aResults() {
    var list = finished().slice(0, 4);
    if (!list.length) return 'No results yet. They show here as soon as the first match is played.' + row(go('fixtures', 'Open Fixtures'));
    return 'Latest results. Tap one for the match report:' + list.map(matchLine).join('') + row(go('fixtures', 'All results'));
  }
  function aTable() {
    var t = latestTournament();
    if (!t || !t.groups || !t.groups.length) return 'There is no group table yet. When a tournament starts, the standings appear on the League page.' + row(go('league', 'Open League'));
    var html = 'Standings in <b>' + E(t.name) + '</b>. The top two in each group go through:';
    t.groups.slice(0, 4).forEach(function (g) {
      var rows = safe(function () { return computeGroupTable(t, g.id); }, []);
      html += '<div class="ga-table"><div class="ga-table-h">' + E(g.name) + '</div>' + rows.map(function (r, i) {
        return '<div class="ga-tr' + (i < 2 ? ' q' : '') + '"><span>' + r.rank + '</span><span class="n">' + E(r.team.name) + '</span><span>' + r.p + ' P</span><b>' + r.pts + '</b></div>';
      }).join('') + '</div>';
    });
    return html + row(act('open-tournament', t.id, 'Full table', true));
  }
  function aRegister() {
    return 'To enter a team:<ol class="ga-steps"><li>Open the <b>Reg</b> page.</li><li>Pick the tournament you want to play in.</li><li>Fill in your name, in-game username and UID, then press <b>Register</b>.</li></ol>' +
      'Nothing is sent until you press Register, and you can look around first without signing up.' + row(go('reg', 'Register a team'));
  }
  function aChampion() {
    var c = safe(function () { return currentChampion(); }, null);
    return (c ? 'The latest champions are <b>' + E(c.name) + '</b>, winners of ' + E(c.t.name) + '.' : 'The next champion is still to be crowned. Nobody has won a tournament yet.') +
      ' Every past winner is on the Honours page.' + row(go('hall', 'Open Honours'));
  }
  function aFans(sub) {
    var t = {
      predict: ['Predictions', 'Guess the score before kickoff. An exact score is worth 3 points and the correct result 1 point. Picks lock at kickoff, one per device, and the fan leaderboard updates after every result.'],
      motm: ['Man of the Match', 'After each match, vote for the best player on the pitch. One vote per device.'],
      fantasy: ['Team of the Week', 'Pick your best XI from the week\'s players and see how your picks compare.'],
      polls: ['Fan polls', 'Answer the club\'s current questions and see live results.']
    }[sub];
    if (t) return '<b>' + t[0] + '</b>: ' + t[1] + row(go('fans', 'Open ' + t[0], sub));
    return 'The <b>Fan Zone</b> has four things to do: predict scores, vote for Man of the Match, pick a Team of the Week and answer polls.' +
      row(go('fans', 'Predictions', 'predict') + go('fans', 'MOTM vote', 'motm') + go('fans', 'Team of the Week', 'fantasy') + go('fans', 'Polls', 'polls'));
  }
  function aTeam(entry) {
    var team = entry.team, t = safe(function () { return findTournament(team.tournamentId); }, null);
    var html = '<b>' + E(team.name) + '</b>, ' + E(team.tournament) + ' · ' + E(team.group) + '.';
    if (t) {
      var g = safe(function () { return groupOfTeam(t, team.id); }, null);
      var r = g && safe(function () { return computeGroupTable(t, g.id).find(function (x) { return x.team.id === team.id; }); }, null);
      if (r) html += ' They are <b>' + ord(r.rank) + '</b> in ' + E(g.name) + ' with <b>' + r.pts + ' pts</b> (W' + r.w + ' D' + r.d + ' L' + r.l + ', GD ' + (r.gd > 0 ? '+' : '') + r.gd + ').';
    }
    var last = finished().find(function (x) { return x.homeId === team.id || x.awayId === team.id; });
    var next = upcoming().find(function (x) { return x.homeId === team.id || x.awayId === team.id; });
    if (last) html += '<div class="ga-sub">Last result</div>' + matchLine(last);
    html += '<div class="ga-sub">Next match</div>' + (next ? matchLine(next) : '<p class="ga-muted">No match scheduled yet.</p>');
    var mine = safe(function () { return myTeamRead(); }, '') === team.id;
    return html + row(act('open-tournament', team.tournamentId, 'Open their league', true) +
      (mine ? '<span class="ga-tag">Your team</span>' : '<button type="button" class="ga-go" data-ga-myteam="' + E(team.id) + '">Make this my team</button>'));
  }
  function ord(n) { var s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  function aSearch(q) {
    var r = search(q);
    if (!r || !r.total) return null;
    if (r.teams.length) {
      var exact = r.teams[0];
      var out = aTeam(exact);
      if (r.teams.length > 1) out += '<div class="ga-sub">Also matching</div>' + chips(r.teams.slice(1, 4).map(function (x) { return x.team.name; }));
      return out;
    }
    var html = 'Here is what I found for “' + E(q) + '”:';
    if (r.players.length) html += '<div class="ga-sub">Players</div>' + r.players.slice(0, 3).map(function (e) { return safe(function () { return searchPlayerRowHTML(e); }, ''); }).join('');
    if (r.matches.length) html += '<div class="ga-sub">Matches</div>' + r.matches.slice(0, 3).map(function (e) { return matchLine(e.match); }).join('');
    if (r.news.length) html += '<div class="ga-sub">News</div>' + r.news.slice(0, 3).map(function (e) { return safe(function () { return searchNewsRowHTML(e); }, ''); }).join('');
    if (r.tournaments.length) html += '<div class="ga-sub">Tournaments</div>' + r.tournaments.slice(0, 2).map(function (e) { return safe(function () { return searchTournamentRowHTML(e); }, ''); }).join('');
    if (r.pages.length) html += '<div class="ga-sub">Pages</div>' + row(r.pages.slice(0, 3).map(function (e) { return go(e.page.tab, e.page.label, e.page.sub); }).join(''));
    return html;
  }

  var RULES = [
    [/\b(tour|show me around|walk ?me|guide me|how (does|do) (this|the) (site|website) work|new here|where (do|can) i start)\b/, function () { startTour(); return 'Starting the tour. Use <b>Next</b> to move along, or <b>Skip</b> any time.'; }],
    [/\b(regist|sign ?up|join|enter (a |my )?team|reg\b|uid)/, aRegister],
    [/\b(predict|prediction|guess)/, function () { return aFans('predict'); }],
    [/\b(motm|man of the match)/, function () { return aFans('motm'); }],
    [/\b(fantasy|team of the week|xi\b)/, function () { return aFans('fantasy'); }],
    [/\b(poll|vote|voting)/, function () { return aFans('polls'); }],
    [/\b(fan ?zone|fans)\b/, function () { return aFans(); }],
    [/\b(my team|find my team|my club)\b/, function () {
      var id = safe(function () { return myTeamRead(); }, '');
      var r = id && safe(function () { return teamOptionsGlobal().find(function (x) { return x.id === id; }); }, null);
      if (r) return aTeam({ team: r });
      return 'Type your team\'s name and I\'ll show where they stand and when they play next. You can then save it as your team.';
    }],
    [/\b(next|upcoming|fixture|schedule|when|kick ?off|today|tonight|tomorrow|weekend)\b/, function () { return aNext(); }],
    [/\b(result|score|scores|latest|won|lost|draw|beat)\b/, aResults],
    [/\b(table|standing|standings|group|groups|points|leader|top of|position|rank in)\b/, aTable],
    [/\b(champion|champions|winner|winners|trophy|trophies|honours|honors|history|hall of fame)\b/, aChampion],
    [/\b(power|ranking|rankings|form)\b/, function () { return 'The <b>Power Rankings</b> rate every team on recent form, results and momentum. Admins update them each week.' + row(go('power', 'Open Power Rankings')); }],
    [/\b(player|players|xp|level|badge|squad)\b/, function () { return 'The <b>Players</b> page lists every squad. Players earn XP for wins, goals and clean sheets, and level up with badges. Type a player\'s name to find them.' + row(go('players', 'Open Players')); }],
    [/\b(news|report|reports|transfer|interview|article|story)\b/, function () { return 'The <b>Newsroom</b> has match reports, announcements, transfers and interviews. Filter by category at the top.' + row(go('news', 'Open News')); }],
    [/\b(bracket|knockout|knockouts|final|semi|quarter)\b/, function () { return 'When the group stage ends, the knockout bracket appears on the tournament\'s League page. Replay it to watch teams advance.' + row(go('league', 'Open League')); }],
    [/\b(admin|login|log in|edit|update|change (a |the )?score|mistake|wrong)\b/, function () { return 'Only club admins can change results, fixtures and news. They use <b>Admin login</b> at the top right. If something looks wrong, contact the club from the About page.' + row(go('about', 'Contact the club')); }],
    [/\b(contact|about|staff|sponsor|whatsapp|discord|facebook|instagram|email)\b/, function () { return 'Club story, staff, sponsors and contact links are all on the <b>About</b> page.' + row(go('about', 'Open About')); }],
    [/\b(time ?zone|calendar|ics|remind)\b/, function () { return 'All kickoff times are shown in your own time zone. On any fixture, <b>Add to calendar</b> saves it to Google Calendar, Apple Calendar or Outlook.' + row(go('fixtures', 'Open Fixtures')); }],
    [/\b(search|find)\b/, function () { return 'Use the search bar at the top of every page to find any team, player, fixture or story. Or just type it here.'; }],
    [/^(hi|hello|hey|yo|ayubowan|vanakkam|sup)\b/, function () { return 'Hi! Ask me about a team, a player, the next matches or how anything on the site works.' + chips(START_CHIPS); }],
    [/\b(thanks|thank you|thx|ty)\b/, function () { return 'Any time. Good luck to your team!'; }],
    [/^(help|\?)$/, function () { return 'I can find teams, players, fixtures and news, or explain any page. Try one of these:' + chips(START_CHIPS); }]
  ];

  function answer(raw) {
    var q = String(raw || '').trim();
    var n = q.toLowerCase();
    // a team or player name wins over keywords ("Galle Warriors next match")
    var r = search(q);
    if (r && r.teams.length && r.teams[0].score >= 55) {
      if (/\b(next|when|fixture|upcoming)\b/.test(n)) return aNext(r.teams[0].team.id);
      return aTeam(r.teams[0]);
    }
    for (var i = 0; i < RULES.length; i++) if (RULES[i][0].test(n)) return RULES[i][1](n);
    var found = aSearch(q);
    if (found) return found;
    return 'I couldn\'t find “' + E(q) + '”. Try a team or player name, or one of these:' + chips(START_CHIPS);
  }

  /* ---------- UI ---------- */
  var root = doc.createElement('div');
  root.className = 'ga';
  root.innerHTML =
    '<button type="button" class="ga-fab" aria-expanded="false" aria-controls="gaPanel">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="9" cy="10.5" r="1.2" fill="currentColor"/><circle cx="12" cy="10.5" r="1.2" fill="currentColor"/><circle cx="15" cy="10.5" r="1.2" fill="currentColor"/></svg>' +
      '<span>Ask Ceylon FC</span></button>' +
    '<div class="ga-nudge" hidden><p><b>New here?</b> I can show you around the site in 30 seconds.</p>' +
      '<div class="ga-actions"><button type="button" class="ga-go pri" data-ga-tour>Show me around</button><button type="button" class="ga-go" data-ga-nudge-close>No thanks</button></div></div>' +
    '<section class="ga-panel" id="gaPanel" role="dialog" aria-label="Ceylon FC assistant" hidden>' +
      '<header class="ga-head"><div><b>Ceylon FC assistant</b><small>Teams, fixtures, players and how the site works</small></div>' +
      '<button type="button" class="ga-x" aria-label="Close assistant">×</button></header>' +
      '<div class="ga-log" aria-live="polite"></div>' +
      '<form class="ga-form"><label for="gaInput" class="ga-sr">Ask the assistant</label>' +
      '<input id="gaInput" type="text" autocomplete="off" maxlength="120" placeholder="Try “Kandy Lions” or “how do I register”">' +
      '<button type="submit" aria-label="Send"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"/></svg></button></form>' +
    '</section>';
  doc.body.appendChild(root);

  var fab = root.querySelector('.ga-fab'), panel = root.querySelector('.ga-panel'), log = root.querySelector('.ga-log');
  var input = root.querySelector('#gaInput'), nudge = root.querySelector('.ga-nudge'), greeted = false;

  function add(who, html) {
    var m = doc.createElement('div');
    m.className = 'ga-msg ' + who;
    m.innerHTML = html;
    log.appendChild(m);
    log.scrollTop = log.scrollHeight;
    return m;
  }
  function botSay(html) {
    var typing = add('bot typing', '<i></i><i></i><i></i>');
    setTimeout(function () {
      typing.className = 'ga-msg bot';
      typing.innerHTML = html;
      log.scrollTop = log.scrollHeight;
      if (log.lastChild === typing && typing.offsetTop > log.clientHeight) log.scrollTop = typing.offsetTop - 12;
    }, reduce ? 0 : 420);
  }
  function ask(q) {
    q = String(q || '').trim();
    if (!q) return;
    add('me', E(q));
    var html; try { html = answer(q); } catch (e) { html = 'Something went wrong looking that up. Try the search bar at the top of the page.'; }
    botSay(html);
  }
  function open() {
    hideNudge(true);
    panel.hidden = false; fab.setAttribute('aria-expanded', 'true'); root.classList.add('on');
    if (!greeted) {
      greeted = true;
      add('bot', 'Hi! I\'m the Ceylon FC assistant. Ask about any team, player or fixture, or how something on the site works.' + chips(START_CHIPS));
    }
    if (window.matchMedia && matchMedia('(pointer:fine)').matches) setTimeout(function () { input.focus(); }, 50);
  }
  function close() { panel.hidden = true; fab.setAttribute('aria-expanded', 'false'); root.classList.remove('on'); }
  function toggle() { if (panel.hidden) open(); else close(); }
  function small() { return window.innerWidth < 720; }

  fab.addEventListener('click', toggle);
  root.querySelector('.ga-x').addEventListener('click', function () { close(); fab.focus(); });
  root.querySelector('.ga-form').addEventListener('submit', function (e) { e.preventDefault(); var v = input.value; input.value = ''; ask(v); });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (tourOn) endTour(); else if (!panel.hidden) { close(); fab.focus(); } } });

  root.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null; if (!t) return;
    var chip = t.closest('[data-ga-ask]');
    if (chip) { if (/^show me around$/i.test(chip.getAttribute('data-ga-ask'))) { add('me', 'Show me around'); botSay('Starting the tour. Use <b>Next</b> to move along, or <b>Skip</b> any time.'); startTour(); return; } ask(chip.getAttribute('data-ga-ask')); return; }
    var g = t.closest('[data-ga-go]');
    if (g) { navTo(g.getAttribute('data-ga-go'), g.getAttribute('data-ga-sub')); if (small()) close(); return; }
    var mt = t.closest('[data-ga-myteam]');
    if (mt) {
      var id = mt.getAttribute('data-ga-myteam');
      safe(function () { myTeamWrite(id); fixtureTeamFilter = id; render(); });
      mt.outerHTML = '<span class="ga-tag">Your team</span>';
      botSay('Saved. Next Up on the home page now shows their matches first. You can change it there any time.');
      return;
    }
    if (t.closest('[data-ga-tour]')) { startTour(); return; }
    if (t.closest('[data-ga-nudge-close]')) { hideNudge(true); return; }
    // app buttons (data-action) navigate through the app's own handler; tidy up on phones
    if (t.closest('[data-action]') && small()) setTimeout(close, 30);
  });

  (function sheetGesture() {
    var head = root.querySelector('.ga-head'), y0 = 0, dy = 0, t0 = 0, drag = false;
    head.style.touchAction = 'none';
    head.addEventListener('pointerdown', function (e) {
      if (!small() || e.target.closest('.ga-x')) return;
      drag = true; y0 = e.clientY; dy = 0; t0 = e.timeStamp; panel.style.transition = 'none'; head.setPointerCapture(e.pointerId);
    });
    head.addEventListener('pointermove', function (e) {
      if (!drag) return; dy = Math.max(0, e.clientY - y0); panel.style.transform = 'translate3d(0,' + dy + 'px,0)';
    });
    function end(e) {
      if (!drag) return; drag = false;
      var v = dy / Math.max(1, e.timeStamp - t0);
      panel.style.transition = 'transform .28s cubic-bezier(.23,1,.32,1)';
      if (dy > 120 || v > .6) { panel.style.transform = 'translate3d(0,100%,0)'; setTimeout(function () { close(); panel.style.transform = ''; panel.style.transition = ''; }, 280); }
      else { panel.style.transform = ''; setTimeout(function () { panel.style.transition = ''; }, 300); }
    }
    head.addEventListener('pointerup', end); head.addEventListener('pointercancel', end);
  })();

  function navTo(tab, sub) {
    if (sub) { safe(function () { fanSub = sub; navigateHash('#' + sub); }); window.scrollTo(0, 0); return; }
    var tabEl = doc.querySelector('.site-tab[data-val="' + tab + '"]');
    if (tabEl) { tabEl.click(); window.scrollTo(0, 0); return; }
    safe(function () { navigateHash('#' + tab); });
  }

  /* ---------- first-visit nudge ---------- */
  function hideNudge(remember) { nudge.hidden = true; if (remember) lsSet(LS_SEEN, '1'); }
  function tryNudge() {
    if (!panel.hidden || tourOn || lsGet(LS_SEEN)) return;
    if (root.classList.contains('dodge')) { setTimeout(tryNudge, 1500); return; }
    nudge.hidden = false;
  }
  if (!lsGet(LS_SEEN)) setTimeout(tryNudge, 6000);

  /* keep the button off the hero's result card: it slides in once you scroll past it */
  var dq = 0;
  function dodge() {
    dq = 0;
    var bug = doc.querySelector('.fx-bug');
    var hit = false;
    if (bug && panel.hidden && !tourOn) {
      // use layout position (ignores the slide-away transform) so it can't flicker
      var a = bug.getBoundingClientRect(), L = fab.offsetLeft, T = fab.offsetTop, R = L + fab.offsetWidth, B = T + fab.offsetHeight;
      hit = a.width > 0 && !(a.right < L - 12 || a.left > R + 12 || a.bottom < T - 12 || a.top > B + 12);
    }
    root.classList.toggle('dodge', hit);
  }
  function qDodge() { if (!dq) dq = requestAnimationFrame(dodge); }
  window.addEventListener('scroll', qDodge, { passive: true });
  window.addEventListener('resize', qDodge, { passive: true });
  setInterval(qDodge, 1000); // the card is rebuilt on each redraw

  /* ---------- guided tour ---------- */
  var STEPS = [
    { sel: '.site-search', title: 'Search anything', text: 'Type a team, player, fixture or story and jump straight to it.' },
    { sel: '.site-tab[data-val="league"]', title: 'League', text: 'Group tables, results and the knockout bracket for every tournament.' },
    { sel: '.site-tab[data-val="fixtures"]', title: 'Fixtures', text: 'Upcoming matches in your own time zone, plus a report for every finished game.' },
    { sel: '.site-tab[data-val="reg"]', title: 'Register', text: 'Enter your team for the next tournament with your name, in-game username and UID.' },
    { sel: '.site-tab[data-val="fans"]', title: 'Fan Zone', text: 'Predict scores, vote for Man of the Match, pick a Team of the Week and answer polls.' },
    { sel: '.site-tab[data-val="players"]', title: 'Players', text: 'Every squad, with XP, levels and badges earned on the pitch.' },
    { sel: '.site-tab[data-val="hall"]', title: 'Honours', text: 'Champions, trophies and the club\'s numbers so far.' },
    { sel: '.ga-fab', title: 'Ask any time', text: 'Stuck? Tap here and ask me. I know every team, fixture and page.' }
  ];
  var tourOn = false, step = 0, tour = null, raf = 0;
  function startTour() {
    hideNudge(true);
    if (small()) close();
    if (!tour) {
      tour = doc.createElement('div');
      tour.className = 'ga-tour';
      tour.innerHTML = '<div class="ga-hole"></div><div class="ga-tip" role="dialog" aria-live="polite"><small></small><b></b><p></p>' +
        '<div class="ga-actions"><button type="button" class="ga-go" data-t="back">Back</button><button type="button" class="ga-go pri" data-t="next">Next</button><button type="button" class="ga-skip" data-t="skip">Skip tour</button></div></div>';
      doc.body.appendChild(tour);
      tour.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-t]');
        if (!b) { if (e.target === tour) next(); return; }
        var k = b.getAttribute('data-t');
        if (k === 'next') next(); else if (k === 'back') show(step - 1); else endTour();
      });
    }
    tourOn = true; tour.hidden = false; doc.documentElement.classList.add('ga-touring');
    window.scrollTo(0, 0);
    show(0);
    if (!raf) loop();
  }
  function next() { if (step >= STEPS.length - 1) endTour(); else show(step + 1); }
  function target(i) {
    var el = doc.querySelector(STEPS[i].sel);
    if (el && !el.getClientRects().length) el = null;
    return el;
  }
  function show(i) {
    // skip steps whose element isn't on this layout
    while (i < STEPS.length && i >= 0 && !target(i)) i += (i < step ? -1 : 1);
    if (i < 0) i = 0;
    if (i >= STEPS.length) { endTour(); return; }
    step = i;
    var s = STEPS[i], el = target(i);
    if (el && el.closest('.site-nav') && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce ? 'auto' : 'smooth' });
    tour.querySelector('small').textContent = 'Step ' + (i + 1) + ' of ' + STEPS.length;
    tour.querySelector('b').textContent = s.title;
    tour.querySelector('p').textContent = s.text;
    tour.querySelector('[data-t="back"]').hidden = i === 0;
    tour.querySelector('[data-t="next"]').textContent = i === STEPS.length - 1 ? 'Done' : 'Next';
    var tip = tour.querySelector('.ga-tip');
    tip.classList.remove('pop'); void tip.offsetWidth; tip.classList.add('pop');
    place();
    setTimeout(function () { tour.querySelector('[data-t="next"]').focus({ preventScroll: true }); }, 30);
  }
  function place() {
    if (!tourOn) return;
    var el = target(step); if (!el) return;
    var r = el.getBoundingClientRect(), pad = 8, hole = tour.querySelector('.ga-hole'), tip = tour.querySelector('.ga-tip');
    hole.style.transform = 'translate(' + (r.left - pad) + 'px,' + (r.top - pad) + 'px)';
    hole.style.width = (r.width + pad * 2) + 'px'; hole.style.height = (r.height + pad * 2) + 'px';
    var vw = window.innerWidth, vh = window.innerHeight, tw = Math.min(320, vw - 32), th = tip.offsetHeight || 170;
    var left = Math.max(16, Math.min(vw - tw - 16, r.left + r.width / 2 - tw / 2));
    var top = r.bottom + 18;
    if (top + th > vh - 16) top = Math.max(16, r.top - th - 18);
    tip.style.width = tw + 'px'; tip.style.left = left + 'px'; tip.style.top = top + 'px';
  }
  function loop() { raf = requestAnimationFrame(function () { raf = 0; if (!tourOn) return; place(); loop(); }); }
  function endTour() {
    tourOn = false; if (tour) tour.hidden = true; doc.documentElement.classList.remove('ga-touring');
  }
  window.addEventListener('resize', place, { passive: true });

  // the app redraws #app every few seconds; the assistant lives outside it, so nothing here needs re-attaching
})();

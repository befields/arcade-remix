(function () {
  'use strict';
  const D = window.ARCADE, G = D.games;
  const $ = (s, r = document) => r.querySelector(s);
  const html = document.documentElement;
  const store = {
    get(k, d) { try { const v = localStorage.getItem('rhar.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('rhar.' + k, JSON.stringify(v)); } catch { /* storage off */ } }
  };
  function el(tag, attrs = {}, kids = []) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'text') e.textContent = v; else if (k === 'class') e.className = v; else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of [].concat(kids)) if (c) e.append(c);
    return e;
  }
  const svg = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = d; return s; };
  const ICON = {
    keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
    mouse: '<rect x="7" y="3" width="10" height="18" rx="5"/><path d="M12 7v3"/>',
    touch: '<path d="M9 11V5a2 2 0 0 1 4 0v6"/><path d="M13 10a2 2 0 0 1 4 0v3a7 7 0 0 1-7 7h-.5A5.5 5.5 0 0 1 4 14.5V13a2 2 0 0 1 4 0"/>',
    gamepad: '<path d="M6 9h12a4 4 0 0 1 4 4v1a3 3 0 0 1-5.4 1.8L15 14H9l-1.6 1.8A3 3 0 0 1 2 14v-1a4 4 0 0 1 4-4z"/><path d="M7 11v3M5.5 12.5h3M16 12h.01M18 13h.01"/>'
  };

  /* ---------- settings: theme (L), motion (M), sound ---------- */
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const S = { theme: store.get('theme', 'dark'), still: store.get('still', reduce), sound: store.get('sound', false) };
  const qs = new URLSearchParams(location.search); // ?theme=light|dark and ?still=1 for screenshots and links
  if (/^(light|dark)$/.test(qs.get('theme') || '')) S.theme = qs.get('theme');
  if (qs.has('still')) S.still = qs.get('still') !== '0';
  function apply() {
    html.dataset.theme = S.theme;
    html.classList.toggle('still', S.still);
    $('#t-theme').setAttribute('aria-pressed', String(S.theme === 'light'));
    $('#t-motion').setAttribute('aria-pressed', String(S.still));
    $('#t-sound').setAttribute('aria-pressed', String(S.sound));
    $('meta[name="theme-color"]').content = S.theme === 'light' ? '#f6f0e6' : '#07080c';
    if (S.still) stopAttract(); else startAttract();
  }
  const toggle = { theme() { S.theme = S.theme === 'light' ? 'dark' : 'light'; store.set('theme', S.theme); apply(); },
    still() { S.still = !S.still; store.set('still', S.still); apply(); },
    sound() { S.sound = !S.sound; store.set('sound', S.sound); apply(); if (S.sound) blip(660, .08); } };
  $('#t-theme').addEventListener('click', toggle.theme);
  $('#t-motion').addEventListener('click', toggle.still);
  $('#t-sound').addEventListener('click', toggle.sound);

  let ac = null;
  function blip(f, d, f2) {
    if (!S.sound) return;
    try {
      ac = ac || new AudioContext();
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.type = 'square'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.gain.setValueAtTime(.07, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02);
    } catch { /* no audio */ }
  }
  const coin = () => { blip(988, .07); setTimeout(() => blip(1319, .28, 1318), 70); };

  /* ---------- attract mode ---------- */
  const A = { i: 0, timer: null, imgs: [] };
  const screen = $('#attract'), dots = $('#attract-dots');
  G.forEach((g, i) => {
    const im = el('img', { src: g.peek, alt: '' }); screen.append(im); A.imgs.push(im);
    const b = el('button', { type: 'button', 'aria-label': g.title });
    b.addEventListener('click', () => { show(i); restartAttract(); });
    dots.append(b);
  });
  function show(i) {
    A.i = (i + G.length) % G.length; const g = G[A.i];
    A.imgs.forEach((im, k) => im.classList.toggle('on', k === A.i));
    [...dots.children].forEach((b, k) => b.setAttribute('aria-current', String(k === A.i)));
    $('#attract-title').textContent = g.title;
    $('#attract-kind').textContent = g.kind + ' · ' + g.topics.join(' · ');
    $('#attract-play').setAttribute('aria-label', 'Press start: play ' + g.title);
  }
  function startAttract() { if (A.timer || S.still) return; A.timer = setInterval(() => show(A.i + 1), 6000); }
  function stopAttract() { clearInterval(A.timer); A.timer = null; }
  function restartAttract() { stopAttract(); startAttract(); }
  $('#attract-prev').addEventListener('click', () => { show(A.i - 1); restartAttract(); blip(440, .05); });
  $('#attract-next').addEventListener('click', () => { show(A.i + 1); restartAttract(); blip(520, .05); });
  $('#attract-play').addEventListener('click', () => play(G[A.i]));
  const cab = $('.cab');
  cab.addEventListener('mouseenter', stopAttract); cab.addEventListener('mouseleave', startAttract);
  cab.addEventListener('focusin', stopAttract); cab.addEventListener('focusout', startAttract);
  show(0);

  /* ---------- catalog ---------- */
  const KIND_C = { Arcade: '#ee0000', Puzzle: '#a98bff', Adventure: '#5ce1e6', Shooter: '#f5921b', Quiz: '#ffcc33', 'Tower defense': '#a3441b' };
  const kinds = ['All', ...new Set(G.map((g) => g.kind))];
  const topics = [...new Set(G.flatMap((g) => g.topics))].sort();
  const F = { kind: 'All', topic: null, q: '' };
  const kindsEl = $('#kinds'), topicsEl = $('#topics');
  kinds.forEach((k) => {
    const b = el('button', { class: 'chip', type: 'button', 'aria-pressed': String(k === F.kind) }, [el('span', { class: 'ball', 'aria-hidden': 'true' }), k]);
    b.querySelector('.ball').style.setProperty('--c', KIND_C[k] || '#9aa0b4');
    b.addEventListener('click', () => { F.kind = k; [...kindsEl.children].forEach((c) => c.setAttribute('aria-pressed', String(c === b))); render(); blip(520, .05); });
    kindsEl.append(b);
  });
  topics.forEach((t) => {
    const b = el('button', { class: 'chip', type: 'button', 'aria-pressed': 'false', text: '#' + t });
    b.addEventListener('click', () => { F.topic = F.topic === t ? null : t; [...topicsEl.children].forEach((c) => c.setAttribute('aria-pressed', String(c === b && F.topic === t))); render(); blip(600, .05); });
    topicsEl.append(b);
  });
  $('#q').addEventListener('input', (e) => { F.q = e.target.value.trim().toLowerCase(); render(); });
  $('#n-games').textContent = String(G.length);

  const plays = store.get('plays', {});
  // A renamed game keeps its old #play= link and its play count (oldIds in games.json).
  for (const g of G) for (const o of g.oldIds || []) if (plays[o]) { plays[g.id] = (plays[g.id] || 0) + plays[o]; delete plays[o]; store.set('plays', plays); }
  const byId = (id) => G.find((x) => x.id === id || (x.oldIds || []).includes(id));
  const showPlays = () => { const n = document.getElementById('n-plays'); if (n) n.textContent = Object.values(plays).reduce((x, y) => x + y, 0); };
  showPlays();
  function card(g) {
    const li = el('li', { class: 'card' });
    li.style.setProperty('--c', g.color);
    const imgs = [el('img', { src: g.peek, alt: g.title + ' title screen', loading: 'lazy', width: 960, height: 540 })];
    if (g.peek2) imgs.push(el('img', { class: 'alt', src: g.peek2, alt: '', loading: 'lazy', width: 960, height: 540 }));
    const playBtn = el('button', { class: 'btn btn-play', type: 'button', 'aria-label': 'Play ' + g.title }, [svg('<path d="M8 5l11 7-11 7z" fill="currentColor"/>'), 'Play']);
    const conBtn = el('button', { class: 'btn btn-ghost', type: 'button', 'aria-label': 'Contribute to ' + g.title }, [svg('<path d="M6 3v12M18 9v12M6 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM18 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM6 9c0-3 12 0 12 0"/>'), 'Contribute']);
    playBtn.addEventListener('click', () => play(g));
    conBtn.addEventListener('click', (e) => contribute(g, e.currentTarget));
    const ctrl = el('p', { class: 'c-ctrl' }, [el('span', { class: 'sr', text: 'Controls: ' + g.controls.join(', ') })]);
    g.controls.forEach((c) => { const s = svg(ICON[c] || ''); s.setAttribute('aria-hidden', 'true'); const w = el('span', { title: c }); w.append(s); ctrl.append(w); });
    const parts = [
      el('div', { class: 'c-marq' }, [el('h3', { text: g.title }), el('span', { class: 'c-kind', text: g.kind })]),
      plays[g.id] ? el('span', { class: 'c-played', text: 'PLAYED ×' + plays[g.id] }) : null,
      el('div', { class: 'c-screen' }, [...imgs, el('div', { class: 'scan', 'aria-hidden': 'true' }), el('span', { class: 'c-start', 'aria-hidden': 'true', text: 'PRESS START' })]),
      el('div', { class: 'c-body' }, [
        el('p', { class: 'c-meta' }, [el('span', { text: '⏱ ' + g.time }), el('span', { text: g.players }), ...g.topics.map((t) => el('span', { text: '#' + t }))]),
        el('p', { class: 'c-blurb', text: g.blurb }),
        el('p', { class: 'c-learn' }, [el('b', { text: 'You’ll learn: ' }), g.learn]),
        ctrl,
        g.hold ? el('p', { class: 'c-hold', text: 'Preview only. ' + g.hold }) : null,
        el('div', { class: 'c-acts' }, [playBtn, conBtn])
      ])
    ];
    li.append(...parts.filter(Boolean));
    return li;
  }
  function render() {
    const grid = $('#grid'); grid.replaceChildren();
    const list = G.filter((g) => (F.kind === 'All' || g.kind === F.kind) && (!F.topic || g.topics.includes(F.topic)) &&
      (!F.q || [g.title, g.kind, g.blurb, g.learn, ...g.topics].join(' ').toLowerCase().includes(F.q)));
    list.forEach((g) => grid.append(card(g)));
    if (!list.length) grid.append(el('li', { class: 'empty', text: 'No games match. Clear the search or pick another filter.' }));
    $('#count').textContent = list.length === G.length ? G.length + ' games' : list.length + ' of ' + G.length + ' games';
  }
  render();

  /* ---------- play in the cabinet ---------- */
  const P = $('#play'), frame = $('#play-frame');
  let lastFocus = null, current = null;
  function play(g) {
    current = g; lastFocus = document.activeElement;
    $('#play-title').textContent = g.title;
    $('#play-tab').href = 'games/' + g.file;
    frame.title = g.title;
    P.hidden = false; document.body.style.overflow = 'hidden';
    stopAttract();
    const ci = $('#coin-in'); ci.classList.remove('go'); void ci.offsetWidth; if (!S.still) ci.classList.add('go');
    coin();
    frame.src = 'games/' + g.file;
    plays[g.id] = (plays[g.id] || 0) + 1; store.set('plays', plays);
    showPlays();
    if (location.hash !== '#play=' + g.id) history.pushState({ play: g.id }, '', '#play=' + g.id);
    $('#play-exit').focus();
    frame.addEventListener('load', () => { try { frame.focus(); } catch { /* cross-origin */ } }, { once: true });
  }
  function exitPlay(fromHistory) {
    if (P.hidden) return;
    frame.src = 'about:blank'; P.hidden = true; document.body.style.overflow = '';
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    render(); startAttract();
    if (!fromHistory && location.hash.startsWith('#play=')) history.back();
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }
  $('#play-exit').addEventListener('click', () => exitPlay(false));
  $('#play-full').addEventListener('click', () => { const t = $('.play-stage'); (t.requestFullscreen ? t.requestFullscreen() : Promise.reject()).catch(() => {}); });
  $('#play-contrib').addEventListener('click', (e) => current && contribute(current, e.currentTarget));
  window.addEventListener('popstate', () => { if (!location.hash.startsWith('#play=')) exitPlay(true); else openFromHash(); });
  function openFromHash() { const m = location.hash.match(/^#play=([\w-]+)$/); const g = m && byId(m[1]); if (g && P.hidden) play(g); }

  /* ---------- contribute sheet ---------- */
  const SH = $('#sheet');
  let sheetReturn = null;
  function contribute(g, from) {
    sheetReturn = from || document.activeElement;
    $('#sheet-title').textContent = g.title;
    const repo = D.site.repoBase + g.id;
    const body = $('#sheet-body'); body.replaceChildren(
      el('p', { text: g.blurb }),
      el('h3', { text: 'Good ways to help' }),
      el('ul', {}, g.help.map((h) => el('li', { text: h }))),
      el('h3', { text: 'Build and test' }),
      el('code', { text: g.build }),
      el('h3', { text: 'House rules' }),
      el('ul', {}, ['One offline file, no network calls.', 'Facts checked against the official docs.', 'Original art, music and ideas only.', 'Keyboard, touch, light and dark, Pause motion.'].map((t) => el('li', { text: t }))),
      el('a', { class: 'btn btn-play', href: repo, target: '_blank', rel: 'noopener' }, ['Open the repository']),
      el('p', { class: 'sheet-note', text: repo.replace('https://', '') })
    );
    SH.hidden = false; $('#sheet-x').focus();
  }
  function closeSheet() { SH.hidden = true; if (sheetReturn && document.contains(sheetReturn)) sheetReturn.focus(); }
  $('#sheet-x').addEventListener('click', closeSheet);
  SH.addEventListener('click', (e) => { if (e.target === SH) closeSheet(); });

  /* focus trap for the two dialogs */
  function trap(root, e) {
    const f = [...root.querySelectorAll('button, a[href], iframe, input')].filter((x) => !x.hidden && x.offsetParent !== null);
    if (!f.length) return; const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ---------- keys ---------- */
  document.addEventListener('keydown', (e) => {
    if (!SH.hidden) { if (e.key === 'Escape') { e.preventDefault(); closeSheet(); } else if (e.key === 'Tab') trap(SH, e); return; }
    if (!P.hidden) { if (e.key === 'Tab') trap(P, e); return; } // Esc belongs to the game
    const t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '/' && !typing) { e.preventDefault(); $('#q').focus(); return; }
    if (typing) { if (e.key === 'Escape') t.blur(); return; }
    if (e.key === 'l' || e.key === 'L') toggle.theme();
    else if (e.key === 'm' || e.key === 'M') toggle.still();
  });

  /* ---------- looks (review picker; shown when the build enables it) ---------- */
  const LP = $('#looks');
  if (D.looks) {
    LP.hidden = false;
    const setLook = (l) => { html.dataset.look = l; store.set('look', l); [...LP.querySelectorAll('button')].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.look === l))); };
    LP.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { setLook(b.dataset.look); blip(700, .05); }));
    setLook(html.dataset.look || 'arcade');
  }

  apply();
  openFromHash();
})();

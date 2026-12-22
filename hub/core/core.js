/* Arcade core: shared by every redesign page. Exposes window.Arcade.
   Gives each design: the game data, settings (theme L, Pause motion M, sound), the Play cabinet,
   the Contribute panel, the #play=<id> link, small DOM helpers and the review switcher between designs. */
(function () {
  'use strict';
  const D = window.ARCADE, html = document.documentElement;
  // Every stored value is checked against the type of its default, so one bad or hand-edited value
  // falls back to the default for that key instead of breaking the page.
  const sameType = (v, d) => d === undefined || (d === null ? v === null : Array.isArray(d) ? Array.isArray(v)
    : typeof d === 'object' ? v !== null && typeof v === 'object' && !Array.isArray(v) : typeof v === typeof d && (typeof v !== 'number' || Number.isFinite(v)));
  const store = {
    get(k, d) { try { const s = localStorage.getItem('rhar.' + k); if (s === null) return d; const v = JSON.parse(s); return sameType(v, d) ? v : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('rhar.' + k, JSON.stringify(v)); } catch { /* storage off */ } }
  };
  function el(tag, attrs = {}, kids = []) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'text') e.textContent = v; else if (k === 'class') e.className = v;
      else if (k === 'style' && typeof v === 'object') for (const [p, x] of Object.entries(v)) e.style.setProperty(p.startsWith('--') ? p : p.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase()), x);
      else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of [].concat(kids)) if (c != null && c !== false) e.append(c);
    return e;
  }
  const NS = 'http://www.w3.org/2000/svg';
  function svg(paths, cls) { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); if (cls) s.setAttribute('class', cls); s.innerHTML = paths; return s; }
  const ICON = {
    play: '<path d="M8 5l11 7-11 7z" fill="currentColor" stroke="none"/>',
    fork: '<path d="M6 3v12M18 9v12M6 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM18 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM6 9c0-3 12 0 12 0"/>',
    left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
    full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z"/>', pause: '<path d="M8 5v14M16 5v14"/>', resume: '<path d="M7 5l12 7-12 7z"/>',
    soundOn: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>', soundOff: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9l5 6M21 9l-5 6"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M16 16l5 5"/>',
    keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
    mouse: '<rect x="7" y="3" width="10" height="18" rx="5"/><path d="M12 7v3"/>',
    touch: '<path d="M9 11V5a2 2 0 0 1 4 0v6"/><path d="M13 10a2 2 0 0 1 4 0v3a7 7 0 0 1-7 7h-.5A5.5 5.5 0 0 1 4 14.5V13a2 2 0 0 1 4 0"/>',
    gamepad: '<path d="M6 9h12a4 4 0 0 1 4 4v1a3 3 0 0 1-5.4 1.8L15 14H9l-1.6 1.8A3 3 0 0 1 2 14v-1a4 4 0 0 1 4-4z"/><path d="M7 11v3M5.5 12.5h3M16 12h.01M18 13h.01"/>'
  };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- settings ---------- */
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const savedTheme = store.get('theme', 'dark');
  const S = { theme: html.dataset.theme || (savedTheme === 'light' ? 'light' : 'dark'), still: html.classList.contains('still') || store.get('still', reduce), sound: store.get('sound', false) };
  const listeners = [];
  function apply() {
    html.dataset.theme = S.theme; html.classList.toggle('still', S.still);
    const m = $('meta[name="theme-color"]'); if (m) m.content = getComputedStyle(document.body).backgroundColor || (S.theme === 'light' ? '#ffffff' : '#000000');
    $$('[data-toggle]').forEach((b) => {
      const k = b.dataset.toggle, on = k === 'theme' ? S.theme === 'light' : S[k];
      b.setAttribute('aria-pressed', String(!!on));
      const ic = b.querySelector('svg'); const map = { theme: on ? 'sun' : 'moon', still: on ? 'resume' : 'pause', sound: on ? 'soundOn' : 'soundOff' };
      if (ic && map[k]) ic.innerHTML = ICON[map[k]];
    });
    listeners.forEach((f) => f(S));
  }
  const toggle = {
    theme() { S.theme = S.theme === 'light' ? 'dark' : 'light'; store.set('theme', S.theme); apply(); },
    still() { S.still = !S.still; store.set('still', S.still); apply(); },
    sound() { S.sound = !S.sound; store.set('sound', S.sound); apply(); if (S.sound) blip(660, .08); }
  };
  /** A ready-made settings button: kind = 'theme' | 'still' | 'sound'. */
  function toggleButton(kind, cls = 'ax-tool') {
    const label = { theme: 'Light mode (L)', still: 'Pause motion (M)', sound: 'Sound effects' }[kind];
    const b = el('button', { type: 'button', class: cls, 'data-toggle': kind, 'aria-pressed': 'false', title: label, 'aria-label': label }, [svg('')]);
    b.addEventListener('click', () => toggle[kind]());
    return b;
  }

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

  /* ---------- play cabinet + contribute panel (markup added by the core) ---------- */
  const P = el('div', { class: 'ax-play', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ax-play-title', hidden: true });
  const makeFrame = () => el('iframe', { title: 'Game', allow: 'fullscreen; gamepad; autoplay', allowfullscreen: true });
  let frame = makeFrame();
  const exitBtn = el('button', { type: 'button', class: 'ax-btn ax-exit' }, [svg(ICON.left), 'Exit']);
  const fullBtn = el('button', { type: 'button', class: 'ax-tool', title: 'Full screen', 'aria-label': 'Full screen' }, [svg(ICON.full)]);
  const tabLink = el('a', { class: 'ax-tool', href: '#', target: '_blank', rel: 'noopener', title: 'Open in a new tab', 'aria-label': 'Open in a new tab' }, [svg(ICON.ext)]);
  const pconBtn = el('button', { type: 'button', class: 'ax-btn ax-ghost' }, ['Contribute']);
  const ptitle = el('h2', { id: 'ax-play-title' });
  const coinIn = el('div', { class: 'ax-coin', 'aria-hidden': 'true' }, [el('span', { text: '1 CREDIT' })]);
  const stage = el('div', { class: 'ax-stage' }, [coinIn, frame]);
  P.append(el('div', { class: 'ax-bar' }, [exitBtn, ptitle, el('div', { class: 'ax-bar-tools' }, [fullBtn, tabLink, pconBtn])]), stage);

  const SH = el('div', { class: 'ax-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ax-sheet-title', hidden: true });
  const sx = el('button', { type: 'button', class: 'ax-tool ax-sheet-x', 'aria-label': 'Close' }, [svg(ICON.close)]);
  const sTitle = el('h2', { id: 'ax-sheet-title' }), sBody = el('div');
  SH.append(el('div', { class: 'ax-sheet-card' }, [sx, el('p', { class: 'ax-kicker', text: 'Contribute' }), sTitle, sBody]));
  document.body.append(P, SH);

  const plays = store.get('plays', {});
  for (const k of Object.keys(plays)) if (!Number.isFinite(plays[k]) || plays[k] < 0) delete plays[k]; // keep only real counts
  // A renamed game keeps its old #play= link and its play count (oldIds in games.json).
  for (const g of D.games) for (const o of g.oldIds || []) if (plays[o]) { plays[g.id] = (plays[g.id] || 0) + plays[o]; delete plays[o]; store.set('plays', plays); }
  const byId = (id) => D.games.find((x) => x.id === id || (x.oldIds || []).includes(id));
  let lastFocus = null, current = null;
  const onPlayChange = [];
  function play(g) {
    current = g; lastFocus = document.activeElement;
    ptitle.textContent = g.title; tabLink.href = 'games/' + g.file; frame.title = g.title;
    P.hidden = false; document.body.style.overflow = 'hidden';
    coinIn.classList.remove('go'); void coinIn.offsetWidth; if (!S.still) coinIn.classList.add('go');
    coin(); frame.src = 'games/' + g.file;
    plays[g.id] = (plays[g.id] || 0) + 1; store.set('plays', plays);
    if (location.hash !== '#play=' + g.id) history.pushState({ play: g.id }, '', '#play=' + g.id);
    exitBtn.focus();
    frame.addEventListener('load', () => { try { frame.focus(); } catch { /* ignore */ } }, { once: true });
    onPlayChange.forEach((f) => f(true, g));
  }
  function exitPlay(fromHistory) {
    if (P.hidden) return;
    // A fresh frame, not frame.src = 'about:blank': blanking adds a history entry, and history.back() below would then
    // bring the game back in the hidden frame, still playing its music.
    const old = frame; frame = makeFrame(); old.replaceWith(frame);
    P.hidden = true; document.body.style.overflow = '';
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    // Step back only over the entry the arcade pushed itself. A visitor who arrived on a shared #play= link
    // has no such entry, and history.back() would take them off the site, so the link is replaced instead.
    if (!fromHistory && location.hash.startsWith('#play=')) {
      if (history.state && history.state.play) history.back();
      else history.replaceState(null, '', location.pathname + location.search);
    }
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
    onPlayChange.forEach((f) => f(false, current));
  }
  exitBtn.addEventListener('click', () => exitPlay(false));
  fullBtn.addEventListener('click', () => { (stage.requestFullscreen ? stage.requestFullscreen() : Promise.reject()).catch(() => {}); });
  pconBtn.addEventListener('click', () => current && contribute(current, pconBtn));
  window.addEventListener('popstate', () => { if (!location.hash.startsWith('#play=')) exitPlay(true); else fromHash(); });
  // A reload lands on the arcade, not inside the game that was open: only a fresh visit to a #play= link opens it.
  function startHash() {
    const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (nav && nav.type === 'reload' && location.hash.startsWith('#play=')) { history.replaceState(null, '', location.pathname + location.search); return; }
    fromHash();
  }
  function fromHash() { const m = location.hash.match(/^#play=([\w-]+)$/); const g = m && byId(m[1]); if (g && P.hidden) play(g); }

  let sheetReturn = null;
  function contribute(g, from) {
    sheetReturn = from || document.activeElement;
    sTitle.textContent = g.title;
    const repo = D.site.repoBase + g.id;
    sBody.replaceChildren(
      el('p', { text: g.blurb }),
      el('h3', { text: 'Good ways to help' }), el('ul', {}, g.help.map((h) => el('li', { text: h }))),
      el('h3', { text: 'Build and test' }), el('code', { text: g.build }),
      el('h3', { text: 'House rules' }),
      el('ul', {}, ['One offline file, no network calls.', 'Facts checked against the official docs.', 'Original art, music and ideas only.', 'Keyboard, touch, light and dark, Pause motion.'].map((t) => el('li', { text: t }))),
      ...(D.site.reposPublic && !g.repoPrivate
        ? [el('a', { class: 'ax-btn ax-primary', href: repo, target: '_blank', rel: 'noopener' }, ['Open the repository']),
          el('p', { class: 'ax-note', text: repo.replace('https://', '') })]
        : [el('p', { class: 'ax-note', text: 'The source code for this game is coming soon.' })])
    );
    SH.hidden = false; sx.focus();
  }
  function closeSheet() { SH.hidden = true; if (sheetReturn && document.contains(sheetReturn)) sheetReturn.focus(); }
  sx.addEventListener('click', closeSheet);
  SH.addEventListener('click', (e) => { if (e.target === SH) closeSheet(); });
  function trap(root, e) {
    const f = $$('button, a[href], iframe, input', root).filter((x) => !x.hidden && x.offsetParent !== null);
    if (!f.length) return; const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ---------- keys: L, M, / (search), Esc. Designs can add their own with Arcade.onKey ---------- */
  const keyHandlers = [];
  document.addEventListener('keydown', (e) => {
    if (!SH.hidden) { if (e.key === 'Escape') { e.preventDefault(); closeSheet(); } else if (e.key === 'Tab') trap(SH, e); return; }
    if (!P.hidden) { if (e.key === 'Tab') trap(P, e); return; } // Esc belongs to the game
    const t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '/' && !typing) { const s = $('[data-search]'); if (s) { e.preventDefault(); s.focus(); return; } }
    if (typing) { if (e.key === 'Escape') t.blur(); return; }
    if (e.key === 'l' || e.key === 'L') { toggle.theme(); return; }
    if (e.key === 'm' || e.key === 'M') { toggle.still(); return; }
    for (const h of keyHandlers) if (h(e) === true) { e.preventDefault(); return; }
  });

  /* ---------- review switcher between designs (only when the build turns it on) ---------- */
  function switcher() {
    if (!D.designs) return;
    const here = D.design || 'original';
    const nav = el('nav', { class: 'ax-designs', 'aria-label': 'Choose a design (review)' }, [el('span', { class: 'ax-designs-h', text: 'Design' })]);
    D.designs.forEach((d) => nav.append(el('a', { href: d.href, 'aria-current': d.id === here ? 'page' : null, text: d.name })));
    document.body.append(nav);
  }

  function filterGames(f) {
    const q = (f.q || '').trim().toLowerCase();
    return D.games.filter((g) => (!f.kind || f.kind === 'All' || g.kind === f.kind) && (!f.topic || g.topics.includes(f.topic)) &&
      (!q || [g.title, g.kind, g.blurb, g.learn, ...g.topics].join(' ').toLowerCase().includes(q)));
  }

  /** Small icons for how a game is played, with a text label for screen readers. */
  function ctrls(g) {
    const names = { keyboard: 'Keyboard', mouse: 'Mouse', touch: 'Touch', gamepad: 'Gamepad' };
    return el('span', { class: 'ax-ctrls', role: 'img', 'aria-label': 'Controls: ' + g.controls.map((c) => names[c]).join(', ') },
      g.controls.map((c) => { const i = svg(ICON[c]); i.insertAdjacentHTML('afterbegin', ''); return el('span', { title: names[c] }, [i]); }));
  }
  const totalPlays = () => Object.values(plays).reduce((a, b) => a + b, 0);

  window.Arcade = {
    site: D.site, games: D.games, kinds: [...new Set(D.games.map((g) => g.kind))], topics: [...new Set(D.games.flatMap((g) => g.topics))].sort(),
    settings: S, toggle, toggleButton, onSettings(f) { listeners.push(f); f(S); }, onKey(f) { keyHandlers.push(f); },
    onPlay(f) { onPlayChange.push(f); }, play, ctrls, totalPlays, contribute, plays, blip, coin, el, svg, ICON, $, $$, store, filterGames,
    logo: { dark: D.logo.reverse, light: D.logo.standard }
  };
  document.addEventListener('DOMContentLoaded', () => { apply(); switcher(); startHash(); });
  if (document.readyState !== 'loading') { apply(); switcher(); setTimeout(startHash); }
})();

/* Remix Console (landing page J): the hero rotates through every game (title still, then real gameplay),
   a cartridge flies from the shelf into an original top-loading console, and the shelf loops without end. */
(function () {
  'use strict';
  const A = window.Arcade, { el, $, $$ } = A;
  const G = A.games, N = G.length, html = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const quiet = () => A.settings.still || reduce; // Pause motion or reduced motion: instant swaps, no flight, no CRT, no clips
  const DUR = 11000, TITLE_MS = 2200, pad = (n) => String(n).padStart(2, '0');
  const lum = (h) => { const c = [1, 3, 5].map((k) => parseInt(h.substr(k, 2), 16) / 255).map((v) => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const ink = (c) => (1.05 / (lum(c) + .05) >= 4.5 ? '#fff' : '#111'); // white text where it reaches 4.5:1, else near-black

  /* ---------- header: REMIX lettering, accent, sound, Pause motion, theme ---------- */
  // REMIX: original angular lettering drawn as SVG (no font file, no licence question)
  const REMIX_PATH = 'M0 0H44L60 16V36L48 44L60 80H40L30 50H18V80H0ZM18 16H38L42 20V30L38 34H18Z' +
    'M68 0H126V16H86V32H118V48H86V64H126V80H68Z' +
    'M134 80V0H152L172 30L192 0H210V80H192V34L172 62L152 34V80Z' +
    'M218 0H236V80H218Z' +
    'M244 0H264L277 26L290 0H310L288 40L310 80H290L277 54L264 80H244L266 40Z';
  const word = $('.brand .rx-word');
  if (word) word.outerHTML = '<svg class="remix rx-brand" viewBox="-14 -4 340 88" aria-hidden="true" focusable="false"><defs><linearGradient id="rx-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--rx1)"/><stop offset="1" stop-color="var(--rx2)"/></linearGradient></defs>' +
    `<g transform="skewX(-12) translate(14 0)"><path class="rx-ghost" d="${REMIX_PATH}" fill-rule="evenodd" transform="translate(5 4)"/><path class="rx-fill" d="${REMIX_PATH}" fill-rule="evenodd" fill="url(#rx-g)"/><path class="rx-cut" d="M-10 44H330"/></g></svg>`;
  const ACCENTS = [['Magenta', '#ff2e93', '#ff8a3d'], ['Volt', '#d4ff2a', '#2affc6'], ['Ultraviolet', '#a259ff', '#2ad4ff']];
  const accBtn = el('button', { type: 'button', class: 'tool acc' }, [el('i', { 'aria-hidden': 'true' })]);
  let acc = 0;
  function setAccent(n) {
    acc = ((n % ACCENTS.length) + ACCENTS.length) % ACCENTS.length;
    const [name, a, b] = ACCENTS[acc];
    html.style.setProperty('--rx1', a); html.style.setProperty('--rx2', b); html.style.setProperty('--acc', a);
    accBtn.title = `Remix colour: ${name}`; accBtn.setAttribute('aria-label', `Remix colour: ${name}`);
  }
  accBtn.addEventListener('click', () => { setAccent(acc + 1); A.store.set('accent', acc); });
  setAccent(A.store.get('accent', 0));
  $('#tools').append(A.toggleButton('sound', 'tool snd'), accBtn, A.toggleButton('still', 'tool'), A.toggleButton('theme', 'tool'));

  /* ---------- sections ---------- */
  const tabs = $$('[role="tab"]');
  function openTab(t, focus) {
    tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
    document.body.dataset.view = t.id.replace('tab-', '');
    if (focus) t.focus();
    if (document.body.dataset.view === 'games') { fitGlow(); place(false); resume(); } else vid.pause();
  }
  // up to 900 px wide the sections sit behind a menu button
  const top = $('.top'), menu = $('#menu');
  const showMenu = (on) => { top.classList.toggle('menu-open', on); menu.setAttribute('aria-expanded', String(on)); };
  menu.addEventListener('click', () => { showMenu(!top.classList.contains('menu-open')); if (top.classList.contains('menu-open')) $('[role="tab"][aria-selected="true"]').focus(); });
  document.addEventListener('click', (e) => { if (!top.contains(e.target)) showMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && top.classList.contains('menu-open')) { showMenu(false); menu.focus(); } });
  tabs.forEach((t, k) => {
    t.addEventListener('click', () => { openTab(t); showMenu(false); });
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); e.stopPropagation(); openTab(tabs[(k + d + tabs.length) % tabs.length], true); }
    });
  });

  /* ---------- the shelf: three identical sets of cartridges; the view stays in the middle set ---------- */
  // When it drifts out by half a set it jumps by one set width, so the loop never rewinds.
  const carts = $('#carts'), SETS = 3;
  let i = Math.max(0, G.findIndex((g) => g.id === A.store.get('remix', ''))), slot = N + i;
  for (let set = 0; set < SETS; set++) G.forEach((g, k) => {
    const copy = set !== 1, s = set * N + k;
    const b = el('button', { class: 'cart', type: 'button', id: copy ? null : 'opt-' + g.id, style: { '--c': g.color, '--ink': ink(g.color) }, 'aria-label': `${g.title}, ${g.kind}, ${g.time}` }, [
      el('span', { class: 'shell', 'aria-hidden': 'true' }),
      el('span', { class: 'label' }, [el('img', { src: g.peek, alt: '', width: 480, height: 270 }), el('b', { text: g.title })])
    ]);
    if (copy) b.tabIndex = -1;
    b.addEventListener('click', () => { if (k === i) A.play(g); else go(k, s, true); });
    const li = el('li', { 'data-id': g.id, 'aria-hidden': copy ? 'true' : null }, [b]);
    carts.append(li);
  });
  const lis = carts.children, cs = $$('.cart', carts);
  const setW = () => lis[N].offsetLeft - lis[0].offsetLeft;
  function lead() { const gap = lis[1].offsetLeft - lis[0].offsetLeft; return carts.clientWidth > gap * 3 ? gap + 16 : 16; }
  function place(smooth) { if (lis[slot].offsetParent) carts.scrollTo({ left: lis[slot].offsetLeft - lead(), behavior: smooth ? 'smooth' : 'auto' }); }
  function mark() { cs.forEach((b, n) => b.setAttribute('aria-current', n === slot)); }
  function recenter() {
    const w = setW(); if (!w) return;
    const sh = carts.scrollLeft < w * .5 ? w : carts.scrollLeft > w * 1.5 ? -w : 0;
    if (sh) { carts.scrollLeft += sh; slot += sh > 0 ? N : -N; mark(); }
  }
  let settle = 0;
  carts.addEventListener('scroll', () => { clearTimeout(settle); settle = setTimeout(recenter, 140); }, { passive: true });
  addEventListener('resize', () => { place(false); if (ic.classList.contains('seated')) fitGlow(); });

  /* ---------- the hero art: the title still, then a muted, looping gameplay clip ---------- */
  const box = $('#artbox'), art = $('#art'), vid = $('#vid'), crt = $('#crt');
  let phaseT = 0, next = null;
  // A still or clip that can't load (say, the page saved on its own) falls back to the inlined screenshot.
  art.addEventListener('error', () => { const g = G[i]; if (art.getAttribute('src') !== g.peek) art.src = g.peek; });
  vid.addEventListener('error', () => box.classList.remove('playing'));
  vid.addEventListener('playing', () => { if (vid.dataset.id === G[i].id && !box.classList.contains('off')) box.classList.add('playing'); });
  function clipOn() { // start (or restart) the gameplay clip once the title has had its moment
    clearTimeout(phaseT);
    const g = G[i], my = seq;
    if (!g.clip || quiet()) return;
    phaseT = setTimeout(() => { if (my === seq && !held()) vid.play().catch(() => box.classList.remove('playing')); }, TITLE_MS);
  }
  function showTitle(g, my) {
    if (my !== seq) return;
    box.classList.remove('off', 'playing'); clearTimeout(phaseT);
    art.src = g.still || g.peek;
    if (g.clip && !quiet()) {
      if (vid.dataset.id !== g.id) { vid.preload = 'auto'; vid.src = g.clip; vid.dataset.id = g.id; }
      try { vid.currentTime = 0; } catch { /* not loaded yet */ }
      clipOn();
      // warm up only the next game's clip, and only its metadata
      const n = G[(i + 1) % N];
      if (n.clip) { next = next || el('video', { muted: true, preload: 'metadata' }); if (next.dataset.id !== n.id) { next.src = n.clip; next.dataset.id = n.id; } }
    } else { vid.pause(); vid.removeAttribute('src'); delete vid.dataset.id; vid.load(); }
    if (!quiet()) { crt.classList.remove('on'); void crt.offsetWidth; crt.classList.add('on'); } // one CRT power-on
  }

  /* ---------- the console: eject, fly in, drop, thunk, green light, glowing title ---------- */
  const con = $('#console'), ic = $('#incart'), led = $('#led'), glow = $('#incart-glow');
  let seq = 0, started = false;
  function fill(g) {
    ic.style.setProperty('--c', g.color); ic.style.setProperty('--ink', ink(g.color));
    $('#incart-img').src = g.peek; $('.incart .strip').textContent = g.title; glow.textContent = g.title;
  }
  // seated label: only the title, as large as fits the label
  function fitGlow() {
    const l = glow.parentElement; if (!l.clientWidth) return;
    let f = Math.min(l.clientHeight * .42, l.clientWidth * .2); glow.style.fontSize = f + 'px';
    for (let n = 0; n < 40 && (glow.scrollWidth > glow.clientWidth + 1 || glow.scrollHeight > glow.clientHeight + 1) && f > 10; n++) { f -= Math.max(1, f * .06); glow.style.fontSize = f + 'px'; }
  }
  function seat(on) { ic.classList.toggle('seated', on); if (on) fitGlow(); }
  if (document.fonts) document.fonts.ready.then(() => { if (ic.classList.contains('seated')) fitGlow(); });

  function go(k, s, user) {
    const prev = i, d = ((k - prev) % N + N) % N;
    i = ((k % N) + N) % N;
    slot = s != null ? s : slot + (d === 1 ? 1 : d === N - 1 ? -1 : i - prev);
    if (slot < 0 || slot >= SETS * N) slot = N + i;
    elapsed = 0;
    const g = G[i], my = ++seq;
    clearTimeout(phaseT);
    con.style.setProperty('--c', g.color); $('#stage').style.setProperty('--glow', g.color);
    con.setAttribute('aria-label', `${i + 1} of ${N}`);
    con.setAttribute('aria-live', user ? 'polite' : 'off'); // announce only what the visitor chose, never the rotation
    $('#h-eyebrow').textContent = `${g.kind} · ${pad(i + 1)} of ${pad(N)} · ${g.time}`;
    $('#h-title').textContent = g.title;
    $('#h-line').textContent = g.line || g.blurb;
    $('#h-play').textContent = A.plays[g.id] ? 'Continue playing' : 'Play now';
    A.store.set('remix', g.id);
    if (user) A.blip(440 + i * 30, .04);
    mark(); place(!quiet());
    $$('.flycart').forEach((f) => f.remove());
    if (quiet() || !started || document.body.dataset.view !== 'games') {
      started = true; ic.className = 'incart'; fill(g); seat(true); led.classList.add('on'); con.classList.remove('ejecting'); showTitle(g, my); return;
    }
    // 1. eject: the label goes back to picture + strip, EJECT presses, the light goes grey, the cartridge rises out, the screen dims
    led.classList.remove('on'); con.classList.add('ejecting'); setTimeout(() => con.classList.remove('ejecting'), 260);
    seat(false); ic.className = 'incart out'; box.classList.add('off'); vid.pause();
    setTimeout(() => {
      if (my !== seq) return;
      // 2. the next cartridge flies from its shelf spot to the slot (a FLIP clone), then drops in
      const src = cs[slot], r0 = src.getBoundingClientRect();
      ic.className = 'incart hide'; fill(g);
      const r1 = ic.getBoundingClientRect();
      const fly = src.cloneNode(true);
      fly.className = 'cart flycart'; fly.removeAttribute('id'); fly.removeAttribute('aria-current'); fly.removeAttribute('aria-label'); fly.setAttribute('aria-hidden', 'true'); fly.tabIndex = -1;
      Object.assign(fly.style, { left: r0.left + 'px', top: r0.top + 'px', width: r0.width + 'px', height: r0.height + 'px', transformOrigin: '0 0', opacity: '1' });
      document.body.append(fly);
      const sx = r1.width / r0.width, sy = r1.height / r0.height, dx = r1.left - r0.left, dy = (r1.top - r1.height * .38) - r0.top;
      fly.animate([{ transform: 'translate(0,0) scale(1)' },
        { transform: `translate(${dx * .55}px,${dy * .55 - 50}px) scale(${(1 + sx) / 2},${(1 + sy) / 2}) rotate(-5deg)`, offset: .55 },
        { transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})` }], { duration: 640, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' })
        .finished.then(() => {
          fly.remove(); if (my !== seq) return;
          ic.className = 'incart in';
          setTimeout(() => {
            if (my !== seq) return;
            // 3. thunk, the light turns green, the label shows only the title, large and glowing; 4. CRT power-on, title, gameplay
            con.classList.remove('thunk'); void con.offsetWidth; con.classList.add('thunk');
            led.classList.add('on'); seat(true); showTitle(g, my);
          }, 400);
        }).catch(() => fly.remove());
    }, 320);
  }
  $('#prev').addEventListener('click', () => go(i - 1, null, true));
  $('#next').addEventListener('click', () => go(i + 1, null, true));
  $('#h-play').addEventListener('click', () => A.play(G[i]));
  $('#h-contrib').addEventListener('click', (e) => A.contribute(G[i], e.currentTarget));
  $('#mbox').addEventListener('click', () => A.play(G[i]));

  /* ---------- rotation: 11 s a game; held while hovered, focused, paused, in a game or on another section ---------- */
  let elapsed = 0, last = performance.now(), hover = false, focusIn = false, playing = false;
  const held = () => A.settings.still || hover || focusIn || playing || document.hidden || document.body.dataset.view !== 'games';
  const stage = $('#stage'), shelf = $('.shelf');
  stage.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
  stage.addEventListener('pointerleave', () => { hover = false; });
  for (const r of [stage, shelf]) {
    r.addEventListener('focusin', () => { focusIn = true; });
    r.addEventListener('focusout', (e) => { if (!stage.contains(e.relatedTarget) && !shelf.contains(e.relatedTarget)) focusIn = false; });
  }
  const prog = $('#prog');
  (function tick(now) {
    const dt = Math.min(100, now - last); last = now;
    if (!held()) elapsed += dt;
    const p = Math.min(1, elapsed / DUR);
    prog.style.width = (p * 100) + '%';
    if (p >= 1) go(i + 1);
    requestAnimationFrame(tick);
  })(last);
  function resume() { if (!held() && box.classList.contains('playing')) vid.play().catch(() => {}); else if (!box.classList.contains('playing')) clipOn(); }
  A.onPlay((on) => { playing = on; if (on) vid.pause(); else { $('#h-play').textContent = 'Continue playing'; resume(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) vid.pause(); else resume(); });
  let wasQuiet = quiet();
  A.onSettings(() => {
    if (quiet() === wasQuiet) return;
    wasQuiet = quiet();
    if (wasQuiet) { vid.pause(); clearTimeout(phaseT); crt.classList.remove('on'); } else if (started) showTitle(G[i], seq);
  });

  A.onKey((e) => {
    if (document.body.dataset.view !== 'games') return;
    if (e.key === 'ArrowRight') { go(i + 1, null, true); return true; }
    if (e.key === 'ArrowLeft') { go(i - 1, null, true); return true; }
    if (e.key === 'c' || e.key === 'C') { A.contribute(G[i], $('#h-contrib')); return true; }
  });

  /* ---------- topic chips filter the shelf ---------- */
  const GROUPS = [['Linux', ['Linux', 'RHEL', 'Bash', 'Command line', 'Permissions', 'Services']], ['Containers', ['Containers']], ['Kubernetes', ['Kubernetes', 'OpenShift']],
    ['Automation', ['Ansible', 'Automation']], ['Networking', ['Networking']], ['Security', ['Security']], ['AI', ['AI']]];
  const inGroup = (g, t) => !t || GROUPS.find((x) => x[0] === t)[1].some((x) => g.topics.includes(x));
  const chips = [null, ...GROUPS.filter(([t]) => G.some((g) => inGroup(g, t))).map(([t]) => t)].map((t) => {
    const c = el('button', { class: 'chip', type: 'button', 'aria-pressed': String(!t), text: t || 'All' });
    c.addEventListener('click', () => {
      chips.forEach((x) => x.setAttribute('aria-pressed', String(x === c)));
      carts.classList.toggle('filtering', !!t);
      [...lis].forEach((li) => li.classList.toggle('on', !!t && inGroup(G.find((g) => g.id === li.dataset.id), t)));
    });
    return c;
  });
  $('#chips').append(...chips);
  $('#shelf-title').textContent = `All ${N} games`;

  /* ---------- Contribute section ---------- */
  if (!A.site.reposPublic) {
    $('#view-contribute h2').textContent = 'Source code coming soon.';
    $('#view-contribute .lede').textContent = 'Each game will get its own public repository. Until then, here is the help each game will welcome.';
  }
  $('#repo-grid').append(...G.map((g) => {
    const b = el('button', { type: 'button', class: 'repo', style: { '--c': g.color } }, [el('b', { text: g.title }), el('span', { text: g.help.slice(0, 2).join(' · ') }), el('i', { text: g.id })]);
    b.addEventListener('click', () => A.contribute(g, b));
    return el('li', {}, [b]);
  }));

  /* ---------- gamepad: D-pad or stick to change game, A to play, X to contribute (only while no game is open) ---------- */
  let pads = {}, lastMove = 0;
  addEventListener('gamepadconnected', () => { $('#pad-hint').hidden = false; requestAnimationFrame(poll); });
  // getGamepads throws where a permissions policy blocks gamepads (some embeds, headless browsers)
  const readPads = () => { try { return [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(Boolean); } catch { return []; } };
  addEventListener('gamepaddisconnected', () => { $('#pad-hint').hidden = !readPads().length; });
  function poll(t) {
    const list = readPads();
    if (!list.length) return;
    if (!playing && document.hasFocus() && document.body.dataset.view === 'games') {
      const p = list[0], ax = p.axes[0] || 0;
      const right = p.buttons[15]?.pressed || ax > .6, left = p.buttons[14]?.pressed || ax < -.6;
      if ((right || left) && t - lastMove > 220) { go(i + (right ? 1 : -1), null, true); lastMove = t; }
      if (p.buttons[0]?.pressed && !pads.a) A.play(G[i]);
      if (p.buttons[2]?.pressed && !pads.x) A.contribute(G[i], $('#h-contrib'));
      pads = { a: p.buttons[0]?.pressed, x: p.buttons[2]?.pressed };
    }
    requestAnimationFrame(poll);
  }

  document.body.dataset.view = 'games';
  go(i, N + i);
})();

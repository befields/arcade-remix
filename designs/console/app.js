/* Console: a TV-style game select. Full-bleed art of the focused game, a tile rail, tabs, gamepad support. */
(function () {
  'use strict';
  const A = window.Arcade, { el, svg, ICON, $, $$ } = A;
  $('#tools').append(A.toggleButton('sound'), A.toggleButton('still'), A.toggleButton('theme'));
  const showPlays = () => { $('#n-plays').textContent = A.totalPlays(); };
  showPlays(); A.onPlay(showPlays);

  /* tabs */
  const tabs = $$('[role="tab"]');
  function openTab(t, focus) {
    tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
    document.body.dataset.view = t.id.replace('tab-', '');
    if (focus) t.focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => openTab(t));
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); e.stopPropagation(); openTab(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });

  /* rail */
  const rail = $('#rail');
  const tiles = A.games.map((g, i) => {
    const t = el('li', { role: 'option', id: 'opt-' + g.id, tabindex: '-1', 'aria-selected': 'false', 'aria-label': `${g.title}, ${g.kind}${g.badge ? `, ${g.badge}` : ''}`, style: { '--c': g.color } }, [
      el('img', { src: g.peek, alt: '', width: 480, height: 270 }),
      el('span', { class: 't-name', text: g.title }),
      g.badge ? el('span', { class: 't-badge', text: g.badge }) : null,
      A.plays[g.id] ? el('span', { class: 't-played', text: '×' + A.plays[g.id] }) : null
    ]);
    t.addEventListener('click', () => { if (cur === i) A.play(g); else focusTile(i); });
    rail.append(t);
    return t;
  });
  rail.tabIndex = 0;
  rail.addEventListener('focus', () => tiles[cur].focus());

  let cur = Math.max(0, A.games.findIndex((g) => g.id === A.store.get('console', ''))), flip = false;
  function focusTile(i, opts = {}) {
    cur = (i + tiles.length) % tiles.length;
    const g = A.games[cur];
    tiles.forEach((t, j) => { t.setAttribute('aria-selected', j === cur); t.tabIndex = j === cur ? 0 : -1; });
    rail.tabIndex = -1;
    if (!opts.noFocus) tiles[cur].focus({ preventScroll: true });
    rail.scrollTo({ left: tiles[cur].offsetLeft - (rail.clientWidth - tiles[cur].offsetWidth) / 2, behavior: A.settings.still ? 'auto' : 'smooth' });
    // backdrop cross-fade
    const a = $('#bd-a'), b = $('#bd-b'), next = flip ? a : b, prev = flip ? b : a; flip = !flip;
    next.src = g.peek; next.classList.add('on'); prev.classList.remove('on');
    document.documentElement.style.setProperty('--c', g.color);
    $('#h-eyebrow').textContent = `${g.kind} · ${String(cur + 1).padStart(2, '0')} of ${String(tiles.length).padStart(2, '0')}`;
    $('#h-title').textContent = g.title;
    $('#h-shot').src = g.peek; $('#s-marq').textContent = g.title;
    $('#h-chips').replaceChildren(...(g.badge ? [el('li', { class: 'c-badge', text: g.badge })] : []), ...[g.time, g.players, ...g.topics].map((t) => el('li', { text: t })), el('li', { class: 'c-ctrl' }, [A.ctrls(g)]));
    $('#h-blurb').replaceChildren(...(g.badgeNote ? [el('strong', { class: 'b-note', text: g.badgeNote }), ' '] : []), g.blurb); $('#h-learn').textContent = g.learn;
    $('#h-play').replaceChildren(svg(ICON.play), A.plays[g.id] ? 'Continue playing' : 'Play now');
    A.store.set('console', g.id); A.blip(440 + cur * 30, .04);
  }
  $('#h-play').addEventListener('click', () => A.play(A.games[cur]));
  $('.screen').addEventListener('click', () => A.play(A.games[cur]));
  $('#h-contrib').addEventListener('click', (e) => A.contribute(A.games[cur], e.currentTarget));

  A.onKey((e) => {
    if (document.body.dataset.view !== 'games') return;
    const inRail = rail.contains(document.activeElement);
    if (e.key === 'ArrowRight' && (inRail || document.activeElement === document.body)) { focusTile(cur + 1); return true; }
    if (e.key === 'ArrowLeft' && (inRail || document.activeElement === document.body)) { focusTile(cur - 1); return true; }
    if (e.key === 'Enter' && inRail) { A.play(A.games[cur]); return true; }
    if (e.key === 'c' || e.key === 'C') { A.contribute(A.games[cur], tiles[cur]); return true; }
  });

  /* while the game repositories are still private, say so instead of promising open repos */
  if (!A.site.reposPublic) {
    $('#view-contribute h2').textContent = 'Source code coming soon.';
    $('#view-contribute .lede').textContent = 'Each game will get its own public repository. Until then, here is the help each game will welcome.';
  }
  /* repo grid on the Contribute tab */
  $('#repo-grid').append(...A.games.map((g) => {
    const b = el('button', { type: 'button', class: 'repo', style: { '--c': g.color } }, [el('b', { text: g.title }), el('span', { text: g.help.slice(0, 2).join(' · ') }), el('i', { text: g.id })]);
    b.addEventListener('click', () => A.contribute(g, b));
    return el('li', {}, [b]);
  }));

  /* gamepad: D-pad / stick to browse, A to play, X to contribute (only while this page has focus and no game is open) */
  let playing = false, last = {}, lastMove = 0;
  A.onPlay((on) => { playing = on; });
  addEventListener('gamepadconnected', () => { $('#pad-hint').hidden = false; requestAnimationFrame(poll); });
  // getGamepads throws where a permissions policy blocks gamepads (some embeds, headless browsers)
  const readPads = () => { try { return [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(Boolean); } catch { return []; } };
  addEventListener('gamepaddisconnected', () => { $('#pad-hint').hidden = !readPads().length; });
  function poll(t) {
    const pads = readPads();
    if (!pads.length) return;
    if (!playing && document.hasFocus() && document.body.dataset.view === 'games') {
      const p = pads[0], ax = p.axes[0] || 0;
      const right = p.buttons[15]?.pressed || ax > .6, left = p.buttons[14]?.pressed || ax < -.6;
      if ((right || left) && t - lastMove > 220) { focusTile(cur + (right ? 1 : -1)); lastMove = t; }
      if (p.buttons[0]?.pressed && !last.a) A.play(A.games[cur]);
      if (p.buttons[2]?.pressed && !last.x) A.contribute(A.games[cur], tiles[cur]);
      last = { a: p.buttons[0]?.pressed, x: p.buttons[2]?.pressed };
    }
    requestAnimationFrame(poll);
  }

  document.body.dataset.view = 'games';
  focusTile(cur, { noFocus: true });
})();

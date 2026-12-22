/* Cabinet Row: walk an aisle of arcade cabinets. The centred cabinet is the selected game. */
(function () {
  'use strict';
  const A = window.Arcade, { el, svg, ICON, $ } = A;
  const aisle = $('#aisle');
  $('#tools').append(A.toggleButton('sound'), A.toggleButton('still'), A.toggleButton('theme'));
  $('#walk-l').append(svg(ICON.left)); $('#walk-r').append(svg(ICON.right));
  const showPlays = () => { $('#n-plays').textContent = A.totalPlays(); };
  showPlays(); A.onPlay(showPlays);

  const items = A.games.map((g, i) => {
    const btn = el('button', { type: 'button', class: 'cab', 'aria-label': `${g.title}, ${g.kind}. Cabinet ${i + 1} of ${A.games.length}` }, [
      el('span', { class: 'cab-marq' }, [el('span', { text: g.title })]),
      el('span', { class: 'cab-screen' }, [el('img', { src: g.peek, alt: '', width: 480, height: 270, loading: i > 2 ? 'lazy' : null })]),
      el('span', { class: 'cab-deck', 'aria-hidden': 'true' }, [el('i', { class: 'stick' }), el('i', { class: 'b1' }), el('i', { class: 'b2' }), el('i', { class: 'b3' })]),
      el('span', { class: 'cab-body', 'aria-hidden': 'true' }, [el('span', { class: 'slot' }), el('span', { class: 'kind', text: g.kind })])
    ]);
    const li = el('li', { style: { '--c': g.color } }, [btn]);
    btn.addEventListener('click', () => { if (cur === i) A.play(g); else go(i); });
    aisle.append(li);
    return li;
  });

  let cur = Math.max(0, A.games.findIndex((g) => g.id === A.store.get('cab', '')));
  function go(i, smooth = true) {
    cur = (i + items.length) % items.length;
    const li = items[cur];
    aisle.scrollTo({ left: li.offsetLeft - (aisle.clientWidth - li.offsetWidth) / 2, behavior: smooth && !A.settings.still ? 'smooth' : 'auto' });
    select(cur);
  }
  function select(i) {
    if (select.last === i) return; select.last = i; cur = i;
    const g = A.games[i];
    items.forEach((li, j) => { li.classList.toggle('on', j === i); li.firstChild.setAttribute('aria-current', j === i ? 'true' : 'false'); });
    document.documentElement.style.setProperty('--sel', g.color);
    $('#p-kind').textContent = `${String(i + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')} · ${g.kind} · ${g.topics.join(' · ')}`;
    $('#p-title').textContent = g.title; $('#p-blurb').textContent = g.blurb; $('#p-learn').textContent = g.learn;
    $('#p-time').textContent = g.time; $('#p-players').textContent = g.players; $('#p-ctrls').replaceChildren(A.ctrls(g));
    A.store.set('cab', g.id); A.blip(520 + i * 40, .05);
  }
  // Depth: cabinets lean toward the centre of the aisle as you scroll.
  let raf = 0;
  function depth() {
    raf = 0;
    const mid = aisle.scrollLeft + aisle.clientWidth / 2; let best = 0, bd = Infinity;
    items.forEach((li, j) => {
      const c = li.offsetLeft + li.offsetWidth / 2, d = (c - mid) / li.offsetWidth;
      li.style.setProperty('--s', Math.max(-1, Math.min(1, d)).toFixed(3)); li.style.setProperty('--a', Math.min(3, Math.abs(d)).toFixed(3));
      if (Math.abs(d) < bd) { bd = Math.abs(d); best = j; }
    });
    select(best);
  }
  aisle.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(depth); }, { passive: true });
  addEventListener('resize', () => go(cur, false));
  $('#walk-l').addEventListener('click', () => go(cur - 1));
  $('#walk-r').addEventListener('click', () => go(cur + 1));
  $('#p-play').addEventListener('click', () => A.play(A.games[cur]));
  $('#p-contrib').addEventListener('click', (e) => A.contribute(A.games[cur], e.currentTarget));
  A.onKey((e) => {
    if (e.key === 'ArrowLeft') { go(cur - 1); items[cur].firstChild.focus({ preventScroll: true }); return true; }
    if (e.key === 'ArrowRight') { go(cur + 1); items[cur].firstChild.focus({ preventScroll: true }); return true; }
    if (e.key === 'Home') { go(0); return true; }
    if (e.key === 'End') { go(items.length - 1); return true; }
  });
  requestAnimationFrame(() => { go(cur, false); depth(); });
})();

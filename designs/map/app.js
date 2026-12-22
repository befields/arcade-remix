/* Mission Map: games are planets on an orbit, topics are stations inside it, lines show what each game teaches. */
(function () {
  'use strict';
  const A = window.Arcade, { el, svg, ICON, $, $$ } = A;
  $('#tools').append(A.toggleButton('sound'), A.toggleButton('still'), A.toggleButton('theme'));
  $('#d-x').append(svg(ICON.close));
  $('#n-topics').textContent = A.topics.length;
  const showPlays = () => { $('#n-plays').textContent = A.totalPlays(); };
  showPlays(); A.onPlay(showPlays);

  const map = $('#map'), nodes = $('#nodes'), links = $('#links');
  links.setAttribute('viewBox', '0 0 100 100'); links.setAttribute('preserveAspectRatio', 'none');
  const NS = 'http://www.w3.org/2000/svg';

  /* layout (percent of the map box) */
  function layout() {
    const narrow = map.clientWidth < 620;
    const rx = narrow ? 36 : 40, ry = narrow ? 40 : 38;
    const gpos = A.games.map((g, i) => {
      const a = -Math.PI / 2 + (i / A.games.length) * Math.PI * 2;
      return { x: 50 + rx * Math.cos(a), y: 50 + ry * Math.sin(a) };
    });
    const tpos = A.topics.map((t, ti) => {
      const ls = A.games.map((g, i) => (g.topics.includes(t) ? gpos[i] : null)).filter(Boolean);
      const mx = ls.reduce((s, p) => s + p.x, 0) / ls.length, my = ls.reduce((s, p) => s + p.y, 0) / ls.length;
      return { x: 50 + (mx - 50) * .5 + Math.cos(ti * 2.4) * 1.5, y: 50 + (my - 50) * .5 + Math.sin(ti * 2.4) * 1.5 };
    });
    // spread the stations so labels do not collide
    for (let k = 0; k < 120; k++) for (let i = 0; i < tpos.length; i++) for (let j = i + 1; j < tpos.length; j++) {
      const a = tpos[i], b = tpos[j], dx = (b.x - a.x) * (narrow ? .6 : 1), dy = (b.y - a.y) * 2.2, d = Math.hypot(dx, dy) || .01, min = 15;
      if (d < min) { const p = (min - d) / d * .25; a.x -= dx * p; a.y -= dy * p / 2.2; b.x += dx * p; b.y += dy * p / 2.2; }
      const lo = narrow ? 32 : 24, hi = 100 - lo; for (const q of [a, b]) { q.x = Math.min(hi, Math.max(lo, q.x)); q.y = Math.min(78, Math.max(22, q.y)); }
    }
    return { gpos, tpos };
  }

  const gBtns = A.games.map((g, i) => {
    const b = el('button', { type: 'button', class: 'planet', style: { '--c': g.color, '--i': i }, 'aria-label': `${g.title}: ${g.kind}, topics ${g.topics.join(', ')}` }, [
      el('span', { class: 'orb' }, [el('img', { src: g.peek, alt: '', width: 160, height: 90 })]),
      el('span', { class: 'p-label' }, [el('b', { text: g.title }), el('i', { text: g.kind })])
    ]);
    b.addEventListener('click', () => pick(i, true));
    b.addEventListener('mouseenter', () => hover(g.topics));
    b.addEventListener('mouseleave', () => hover(null));
    b.addEventListener('focus', () => hover(g.topics));
    b.addEventListener('blur', () => hover(null));
    nodes.append(b); return b;
  });
  let topic = null;
  const tBtns = A.topics.map((t) => {
    const n = A.games.filter((g) => g.topics.includes(t)).length;
    const b = el('button', { type: 'button', class: 'station', 'aria-pressed': 'false', 'aria-label': `${t}: ${n} game${n > 1 ? 's' : ''}` }, [el('span', { text: t }), el('i', { text: n })]);
    b.addEventListener('click', () => { topic = topic === t ? null : t; tBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b && !!topic))); light(); });
    nodes.append(b); return b;
  });
  const lines = [];
  function draw() {
    const { gpos, tpos } = layout();
    gBtns.forEach((b, i) => { b.style.left = gpos[i].x + '%'; b.style.top = gpos[i].y + '%'; });
    tBtns.forEach((b, i) => { b.style.left = tpos[i].x + '%'; b.style.top = tpos[i].y + '%'; });
    links.replaceChildren(); lines.length = 0;
    const orbit = document.createElementNS(NS, 'ellipse');
    orbit.setAttribute('cx', 50); orbit.setAttribute('cy', 50); orbit.setAttribute('rx', Math.abs(gpos[0].y - 50) * 0 + (map.clientWidth < 620 ? 36 : 40)); orbit.setAttribute('ry', map.clientWidth < 620 ? 40 : 38);
    orbit.setAttribute('class', 'orbit'); links.append(orbit);
    A.games.forEach((g, i) => g.topics.forEach((t) => {
      const j = A.topics.indexOf(t), p = document.createElementNS(NS, 'path');
      const a = gpos[i], b = tpos[j], mx = (a.x + b.x) / 2 + (50 - (a.x + b.x) / 2) * .15, my = (a.y + b.y) / 2 + (50 - (a.y + b.y) / 2) * .15;
      p.setAttribute('d', `M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`); p.setAttribute('class', 'link'); p.setAttribute('vector-effect', 'non-scaling-stroke');
      p.style.setProperty('--c', g.color); p.dataset.g = g.id; p.dataset.t = t;
      links.append(p); lines.push(p);
    }));
    light();
  }
  function light(hoverTopics) {
    const sel = selected >= 0 ? A.games[selected] : null;
    gBtns.forEach((b, i) => b.classList.toggle('dim', !!topic && !A.games[i].topics.includes(topic)));
    tBtns.forEach((b, i) => b.classList.toggle('hot', (hoverTopics || (sel ? sel.topics : [])).includes(A.topics[i])));
    lines.forEach((p) => p.classList.toggle('on', (topic && p.dataset.t === topic) || (sel && p.dataset.g === sel.id) || (hoverTopics && hoverTopics.includes(p.dataset.t) && p.dataset.g === hovered)));
  }
  let hovered = null;
  function hover(ts) { hovered = ts ? A.games.find((g) => g.topics === ts).id : null; light(ts); }

  let selected = -1;
  function pick(i, fromUser) {
    selected = i; const g = A.games[i]; if (fromUser) A.store.set('mapPick', g.id);
    gBtns.forEach((b, j) => b.setAttribute('aria-current', j === i ? 'true' : 'false'));
    $('#dock-empty').hidden = true; $('#dock-game').hidden = false;
    $('#dock').style.setProperty('--c', g.color);
    $('#d-img').src = g.peek; $('#d-kind').textContent = `${g.kind} · ${g.topics.join(' · ')}`;
    $('#d-name').textContent = g.title; $('#d-blurb').textContent = g.blurb; $('#d-learn').textContent = g.learn;
    $('#d-time').textContent = g.time; $('#d-players').textContent = g.players; $('#d-ctrls').replaceChildren(A.ctrls(g));
    $('#d-play').replaceChildren(svg(ICON.play), A.plays[g.id] ? 'Launch again' : 'Launch');
    light(); A.blip(330 + i * 60, .06, 660 + i * 60);
    if (fromUser && matchMedia('(max-width: 900px)').matches) $('#dock').scrollIntoView({ behavior: A.settings.still ? 'auto' : 'smooth', block: 'start' });
  }
  $('#d-play').addEventListener('click', () => selected >= 0 && A.play(A.games[selected]));
  $('#d-contrib').addEventListener('click', (e) => selected >= 0 && A.contribute(A.games[selected], e.currentTarget));
  $('#d-x').addEventListener('click', () => { const i = selected; selected = -1; $('#dock-game').hidden = true; $('#dock-empty').hidden = false; gBtns.forEach((b) => b.setAttribute('aria-current', 'false')); light(); if (i >= 0) gBtns[i].focus(); });

  A.onKey((e) => {
    if (!gBtns.includes(document.activeElement)) return;
    const i = gBtns.indexOf(document.activeElement);
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { gBtns[(i + 1) % gBtns.length].focus(); return true; }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { gBtns[(i - 1 + gBtns.length) % gBtns.length].focus(); return true; }
  });

  /* list view (same content, no map) */
  const list = $('#list');
  list.append(...A.games.map((g, i) => {
    const b = el('button', { type: 'button', style: { '--c': g.color } }, [el('img', { src: g.peek, alt: '', width: 160, height: 90, loading: 'lazy' }), el('span', {}, [el('b', { text: g.title }), el('i', { text: `${g.kind} · ${g.topics.join(', ')}` })])]);
    b.addEventListener('click', () => pick(i, true));
    return el('li', {}, [b]);
  }));
  function view(v) {
    $('#v-map').setAttribute('aria-pressed', String(v === 'map')); $('#v-list').setAttribute('aria-pressed', String(v === 'list'));
    map.hidden = v !== 'map'; list.hidden = v !== 'list'; A.store.set('mapView', v);
    if (v === 'map') draw();
  }
  $('#v-map').addEventListener('click', () => view('map'));
  $('#v-list').addEventListener('click', () => view('list'));

  let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(draw, 120); });
  view(A.store.get('mapView', 'map'));
  if (matchMedia('(min-width: 901px)').matches) pick(Math.max(0, A.games.findIndex((g) => g.id === A.store.get('mapPick', ''))), false);
})();

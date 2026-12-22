/* Bento: an app-style dashboard. Sidebar topics filter an asymmetric bento grid of games and stat tiles. */
(function () {
  'use strict';
  const A = window.Arcade, { el, svg, ICON, $ } = A;
  $('#tools').append(A.toggleButton('sound'), A.toggleButton('still'), A.toggleButton('theme'));
  const f = { topic: null, q: '' };

  const topicCount = (t) => A.games.filter((g) => !t || g.topics.includes(t)).length;
  const tlist = $('#topics');
  [null, ...A.topics].forEach((t) => {
    const b = el('button', { type: 'button', 'aria-pressed': String(t === f.topic) }, [el('span', { text: t || 'All games' }), el('i', { text: topicCount(t) })]);
    b.addEventListener('click', () => { f.topic = t; [...tlist.querySelectorAll('button')].forEach((x) => x.setAttribute('aria-pressed', String(x === b))); render(); });
    tlist.append(el('li', {}, [b]));
  });
  $('#q').addEventListener('input', (e) => { f.q = e.target.value; render(); });

  function actions(g) {
    const p = el('button', { type: 'button', class: 'ax-btn ax-primary' }, [svg(ICON.play), 'Play']);
    p.addEventListener('click', () => A.play(g));
    const c = el('button', { type: 'button', class: 'ax-btn' }, ['Contribute']);
    c.addEventListener('click', () => A.contribute(g, c));
    p.setAttribute('aria-label', 'Play ' + g.title); c.setAttribute('aria-label', 'Contribute to ' + g.title);
    return el('div', { class: 'acts' }, [p, c]);
  }
  function featureTile(g) {
    return el('article', { class: 'tile feature', style: { '--c': g.color }, 'aria-labelledby': 'ft-' + g.id }, [
      el('img', { src: g.peek, alt: '', width: 960, height: 540 }),
      el('div', { class: 'f-body' }, [
        el('p', { class: 'tag', text: 'Featured · ' + g.kind }),
        el('h2', { id: 'ft-' + g.id, text: g.title }),
        el('p', { class: 'blurb', text: g.blurb }),
        el('p', { class: 'meta' }, [g.time + ' · ' + g.players + ' · ', A.ctrls(g)]),
        actions(g)
      ])
    ]);
  }
  function gameTile(g, size) {
    return el('article', { class: 'tile game ' + size, style: { '--c': g.color }, 'aria-labelledby': 'gt-' + g.id }, [
      el('div', { class: 'g-img' }, [el('img', { src: g.peek, alt: '', width: 960, height: 540, loading: 'lazy' }), A.plays[g.id] ? el('span', { class: 'played', text: 'Played ×' + A.plays[g.id] }) : null]),
      el('div', { class: 'g-body' }, [
        el('p', { class: 'tag', text: g.kind + ' · ' + g.time }),
        el('h3', { id: 'gt-' + g.id, text: g.title }),
        el('p', { class: 'blurb', text: size === 'wide' ? g.blurb : g.learn }),
        el('ul', { class: 'topics' }, g.topics.map((t) => el('li', { text: t }))),
        actions(g)
      ])
    ]);
  }
  const stat = (n, label, cls = '') => el('div', { class: 'tile stat ' + cls }, [el('b', { text: String(n) }), el('span', { text: label })]);
  function contribTile() {
    const b = el('a', { class: 'tile cta', href: '#contribute' }, [el('span', { class: 'cta-k', text: 'Open source' }), el('b', { text: 'Every game takes pull requests.' }), el('span', { text: 'How to contribute →' })]);
    return b;
  }
  function recentTile() {
    const top = A.games.filter((g) => A.plays[g.id]).sort((a, b) => A.plays[b.id] - A.plays[a.id]).slice(0, 3);
    return el('div', { class: 'tile recent' }, [
      el('h3', { text: 'Your arcade' }),
      top.length ? el('ol', {}, top.map((g) => { const b = el('button', { type: 'button' }, [el('span', { text: g.title }), el('i', { text: '×' + A.plays[g.id] })]); b.addEventListener('click', () => A.play(g)); return el('li', {}, [b]); }))
        : el('p', { text: 'Games you play show up here. Nothing leaves your device.' })
    ]);
  }

  const SIZES = ['wide', 'tall', 'sq', 'sq', 'wide', 'sq', 'tall', 'sq'];
  function render() {
    const list = A.filterGames(f);
    $('#count').textContent = `${list.length} game${list.length === 1 ? '' : 's'} shown`;
    const board = $('#board'); const parts = [];
    if (!list.length) { board.replaceChildren(el('div', { class: 'tile empty' }, [el('h2', { text: 'No games match' }), el('p', { text: 'Try another topic or search.' })])); return; }
    const filtered = f.topic || f.q;
    const featured = filtered ? list[0] : (A.games.find((g) => g.id === A.store.get('bentoFeat', '')) || list[new Date().getDate() % list.length]);
    parts.push(featureTile(featured));
    if (!filtered) parts.push(stat(A.games.length, 'games'), stat(A.totalPlays(), 'your plays', 'gold'), stat('100%', 'offline'), stat(A.topics.length, 'topics'));
    list.filter((g) => g !== featured).forEach((g, i) => {
      parts.push(gameTile(g, SIZES[i % SIZES.length]));
      if (!filtered && i === 1) parts.push(recentTile());
      if (!filtered && i === 3) parts.push(contribTile());
    });
    board.replaceChildren(...parts);
  }
  render();
})();

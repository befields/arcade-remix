/* Magazine: a cover, a contents page, one feature spread per game, and a letters page for contributors. */
(function () {
  'use strict';
  const A = window.Arcade, { el, svg, ICON, $ } = A;
  $('#tools').append(A.toggleButton('still'), A.toggleButton('theme'));
  $('#n-plays').textContent = A.totalPlays();
  A.onPlay(() => { $('#n-plays').textContent = A.totalPlays(); });
  const pg = (i) => String(8 + i * 6).padStart(2, '0');

  /* cover: a fanned stack of three game screens */
  const lead = A.games[0];
  $('#cover-art').append(...[A.games[2], A.games[6], lead].map((g, i) => el('figure', { class: 'cv cv' + i, style: { '--c': g.color } }, [el('img', { src: g.peek, alt: '', width: 960, height: 540 })])));
  $('#cover-lines').append(...A.games.map((g, i) => el('li', {}, [el('a', { href: '#f-' + g.id }, [el('b', { text: g.title }), el('span', { text: g.kind + ' · p.' + pg(i) })])])));

  /* contents */
  $('#toc').append(...A.games.map((g, i) => el('li', { style: { '--c': g.color } }, [
    el('a', { href: '#f-' + g.id }, [el('span', { class: 'pg', text: pg(i) }), el('span', { class: 'tt' }, [el('b', { text: g.title }), el('i', { text: g.blurb.split('. ')[0] + '.' })]), el('span', { class: 'kd', text: g.kind })])
  ])));

  /* features */
  $('#features').append(...A.games.map((g, i) => {
    const play = el('button', { type: 'button', class: 'ax-btn ax-primary' }, [svg(ICON.play), 'Play ' + g.title]);
    play.addEventListener('click', () => A.play(g));
    const con = el('button', { type: 'button', class: 'ax-btn' }, ['Contribute']);
    con.addEventListener('click', () => A.contribute(g, con));
    return el('article', { class: 'feature ' + (i % 2 ? 'flip' : ''), id: 'f-' + g.id, style: { '--c': g.color }, 'aria-labelledby': 'h-' + g.id }, [
      el('figure', { class: 'f-art' }, [el('img', { src: g.peek, alt: `Title screen of ${g.title}`, width: 960, height: 540, loading: 'lazy' }), el('figcaption', { text: `${g.title}, title screen. ${g.controls.length} ways to play.` })]),
      el('div', { class: 'f-text' }, [
        el('p', { class: 'kicker' }, [el('span', { class: 'num', text: String(i + 1).padStart(2, '0') }), ` ${g.kind} · ${g.topics.join(' · ')}`]),
        el('h2', { id: 'h-' + g.id, text: g.title }),
        el('p', { class: 'dek', text: g.blurb }),
        el('blockquote', {}, [el('p', { text: g.learn })]),
        el('dl', { class: 'facts' }, [
          el('div', {}, [el('dt', { text: 'Time' }), el('dd', { text: g.time })]),
          el('div', {}, [el('dt', { text: 'Players' }), el('dd', { text: g.players })]),
          el('div', {}, [el('dt', { text: 'Controls' }), el('dd', {}, [A.ctrls(g)])])
        ]),
        el('div', { class: 'acts' }, [play, con]),
        el('p', { class: 'folio', text: `p.${pg(i)} · Red Hat Arcade Remix` })
      ])
    ]);
  }));

  /* repository index on the letters page */
  $('#repo-index').append(...A.games.map((g) => {
    const b = el('button', { type: 'button', style: { '--c': g.color } }, [el('b', { text: g.title }), el('span', { text: g.help[0] })]);
    b.addEventListener('click', () => A.contribute(g, b));
    return el('li', {}, [b]);
  }));
})();

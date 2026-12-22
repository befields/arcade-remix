// Headless smoke test for the built arcade (run after the build):
// the page loads with no errors, makes no network requests, lists every game,
// browses with the keyboard, opens the selected game in the play cabinet, and opens a renamed
// game from its old #play= link, keeps rotating after a game, and plays, skips, pauses and stops Remix Radio.
// Usage: node tests/smoke.cjs   (CHROME_PATH overrides /usr/bin/google-chrome)
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const games = JSON.parse(fs.readFileSync('hub/games.json', 'utf8')).games.filter((g) => g.public);
const PAGE = 'dist/index.html', TITLE = 'Red Hat Arcade Remix';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function check(browser, file, title) {
  const page = await browser.newPage();
  const errors = [], requests = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (r) => { const u = r.url(); if (!/^(file|data|blob|about):/.test(u)) requests.push(u); });
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto('file://' + path.resolve(file));
  await sleep(1500);
  const fails = [];
  const docTitle = await page.title();
  if (!docTitle.includes(title)) fails.push(`title is "${docTitle}", expected it to include "${title}"`);
  const tiles = await page.$$eval('[id^="opt-"]', (els) => els.map((e) => e.id.slice(4)));
  const missing = games.map((g) => g.id).filter((id) => !tiles.includes(id));
  if (missing.length) fails.push('games missing from the rail: ' + missing.join(', '));
  const before = await page.$eval('#h-title', (e) => e.textContent);
  await page.keyboard.press('ArrowRight');
  await sleep(700);
  const after = await page.$eval('#h-title', (e) => e.textContent);
  if (before === after) fails.push('ArrowRight did not change the selected game');
  const arcadeErrors = errors.splice(0); // errors from the arcade page itself, before any game runs
  await page.click('#h-play');
  await sleep(1500);
  const src = await page.$eval('iframe', (f) => f.getAttribute('src') || '').catch(() => '');
  if (!/^games\/[\w-]+\.html$/.test(src)) fails.push(`Play did not open a game (iframe src "${src}")`);
  else if (!fs.existsSync(path.join(path.dirname(file), src))) fails.push(`the opened game file is missing: ${src}`);
  await page.close();
  if (arcadeErrors.length) fails.push('page errors: ' + arcadeErrors.join(' | '));
  // A game's own errors are its repository's CI's job; show them here without failing the arcade.
  if (errors.length) console.warn(`warn ${file}: the opened game reported: ${errors.join(' | ')}`);
  if (requests.length) fails.push('network requests: ' + requests.join(', '));
  // a renamed game's old #play= link still opens it (oldIds in games.json)
  for (const g of games) for (const old of g.oldIds || []) {
    if (!/^[\w-]+$/.test(old)) { fails.push(`oldIds entry "${old}" is not a plain id`); continue; }
    const p2 = await browser.newPage();
    await p2.goto('file://' + path.resolve(file));
    await sleep(1500);
    await p2.evaluate((h) => { location.hash = h; }, '#play=' + old);
    await sleep(1500);
    const s2 = await p2.$eval('iframe', (f) => f.getAttribute('src') || '').catch(() => '');
    if (s2 !== 'games/' + g.file) fails.push(`#play=${old} opened "${s2}", expected games/${g.file}`);
    await p2.close();
  }
  fails.push(...await checkReturn(browser, file));
  fails.push(...await checkRadio(browser, file));
  fails.push(...await checkShared(browser, file));
  fails.push(...await checkChips(browser, file));
  fails.push(...await checkBadStorage(browser, file));
  fails.push(...await checkGamesBoot(browser, file));
  console.log(`${fails.length ? 'FAIL' : 'ok  '} ${file}: ${tiles.length} games, opened ${src || 'nothing'}`);
  return fails.map((f) => `${file}: ${f}`);
}

// The rotation keeps going with the mouse resting on the hero, and again after leaving a game; leaving a game
// unloads it (it must not come back in a hidden frame and keep playing its music).
async function checkReturn(browser, file) {
  const fails = [];
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto('file://' + path.resolve(file));
  await sleep(1000);
  const prog = () => page.$eval('#prog', (e) => parseFloat(e.style.width) || 0);
  const moving = async (what) => {
    const a = await prog(); await sleep(1500); const b = await prog();
    if (!(b > a)) fails.push(`the game rotation is stuck ${what} (progress ${a.toFixed(1)}% then ${b.toFixed(1)}%)`);
  };
  await page.hover('#stage');
  await moving('with the mouse over the hero');
  for (const round of ['first', 'second']) { // the second game of a visit is the one that used to come back
    await page.click('#h-play');
    await sleep(1500);
    await page.click('.ax-exit');
    await sleep(2500); // long enough for a game that came back in a hidden frame to load again
    const gameFrames = page.frames().filter((f) => /\/games\//.test(f.url()));
    if (gameFrames.length) fails.push(`after leaving the ${round} game it is still running in a hidden frame: ${gameFrames.map((f) => f.url().split('/').pop()).join(', ')}`);
    const hash = await page.evaluate(() => location.hash);
    if (hash.startsWith('#play=')) fails.push(`after leaving the ${round} game the address still says ${hash}`);
  }
  await page.hover('#h-play');
  await moving('after leaving a game');
  // reloading while a game is open comes back to the arcade, not into the game
  await page.click('#h-play');
  await sleep(1500);
  await page.reload();
  await sleep(2000);
  const reloaded = await page.evaluate(() => ({ hash: location.hash, open: [...document.querySelectorAll('iframe')].some((f) => (f.getAttribute('src') || '').startsWith('games/')) }));
  if (reloaded.open || reloaded.hash.startsWith('#play=')) fails.push(`a reload went back into the game (${JSON.stringify(reloaded)})`);
  // every game has a title still and a gameplay clip for the hero
  const noClip = await page.evaluate(() => window.ARCADE.games.filter((g) => !g.clip || !g.still).map((g) => g.id));
  if (noClip.length) fails.push(`these games have no hero clip or title still: ${noClip.join(', ')}`);
  // maximising the window, with the mouse resting on the hero: the gameplay clip still plays
  {
    await page.setViewport({ width: 2560, height: 1440 });
    await page.mouse.move(1280, 500);
    await page.click('#next'); // a fresh game, so its title then its clip
    await page.mouse.move(1280, 500);
    await sleep(6000);
    const clip = await page.evaluate(() => { const v = document.querySelector('#artbox video'); return { playing: document.querySelector('#artbox').classList.contains('playing'), t: v ? v.currentTime : 0 }; });
    if (!clip.playing || !(clip.t > 0)) fails.push(`after the window grew, the gameplay clip did not play (${JSON.stringify(clip)})`);
  }
  await ctx.close();
  return fails;
}

// Remix Radio: silent until the sound button is pressed, then plays a music/ file that exists (a first visit on the
// Retro game channel, a later one on the channel the visitor picked),
// skips to a different track, pauses while a game is open, and goes quiet when sound is turned off.
async function checkRadio(browser, file) {
  const fails = [], dir = path.dirname(file), errors = [];
  const open = async () => { // a fresh context each time, so a remembered sound setting can't carry over
    const ctx = await browser.createBrowserContext();
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(String(e)));
    await p.evaluateOnNewDocument(() => { // note every audio element the page starts (not the clip videos)
      window.__audio = new Set();
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () { if (this instanceof HTMLAudioElement) window.__audio.add(this); return play.call(this); };
    });
    await p.setViewport({ width: 1440, height: 900 });
    await p.goto('file://' + path.resolve(file));
    await sleep(1500);
    return [p, ctx];
  };
  const [page, ctx] = await open();
  const music = await page.evaluate(() => window.ARCADE.music || []);
  if (!music.length) { await ctx.close(); return ['Remix Radio has no tracks']; }
  for (const t of music) if (!/^music\/[\w-]+\.(mp3|ogg|m4a)$/.test(t.src) || !fs.existsSync(path.join(dir, t.src))) fails.push(`music file missing: ${t.src}`);
  const state = () => page.evaluate(() => {
    const on = [...window.__audio].filter((a) => !a.paused);
    return { playing: on.map((a) => a.getAttribute('src')), top: !document.querySelector('#radio-top').hidden, now: document.querySelector('#radio-top .r-now').textContent };
  });
  let s = await state();
  if (s.playing.length || s.top) fails.push('Remix Radio plays or shows before sound is turned on');
  await page.click('.tools .snd');
  await sleep(1200);
  s = await state();
  const first = s.playing[s.playing.length - 1] || '';
  if (!s.top) fails.push('Remix Radio controls did not show with sound on');
  if (!music.some((t) => t.src === first)) fails.push(`sound on did not play a Remix Radio track (playing "${s.playing.join(', ')}")`);
  const ch = await page.$eval('#radio-top .r-ch', (e) => e.textContent);
  if (ch !== 'Retro game') fails.push(`a first visit starts on the "${ch}" channel, not Retro game`);
  else if ((music.find((t) => t.src === first) || {}).channel !== 'Retro game') fails.push(`a first visit on Retro game played "${first}", which is not a Retro game track`);
  if (music.length > 1) {
    await page.click('#radio-top .r-skip');
    await sleep(1200);
    const s2 = await state();
    if (s2.now === s.now || !s2.playing.length || s2.playing[s2.playing.length - 1] === first) fails.push(`Next track did not change the track ("${s.now}" then "${s2.now}")`);
  }
  await page.click('#h-play');
  await sleep(1500);
  s = await state();
  if (s.playing.length) fails.push('Remix Radio kept playing while a game was open');
  await ctx.close();
  // sound off: a fresh page, sound on, then off again
  const [p2, ctx2] = await open();
  await p2.click('.tools .snd');
  await sleep(1200);
  await p2.click('.tools .snd');
  await sleep(1500);
  const off = await p2.evaluate(() => ({ playing: [...window.__audio].filter((a) => !a.paused).length, top: !document.querySelector('#radio-top').hidden }));
  if (off.playing || off.top) fails.push('Remix Radio kept playing or showing after sound was turned off');
  await ctx2.close();
  // a visitor who left with music on comes back to silence: music starts off every visit
  {
    const ctx3 = await browser.createBrowserContext();
    const p3 = await ctx3.newPage();
    await p3.evaluateOnNewDocument(() => {
      window.__audio = new Set();
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () { if (this instanceof HTMLAudioElement) window.__audio.add(this); return play.call(this); };
    });
    await p3.goto('file://' + path.resolve(file));
    await p3.evaluate(() => localStorage.setItem('rhar.sound', 'true'));
    await p3.reload();
    await sleep(1200);
    await p3.mouse.click(5, 300); // a first click, which is when a remembered setting could start audio
    await sleep(1200);
    const r = await p3.evaluate(() => ({ pressed: document.querySelector('.tools .snd').getAttribute('aria-pressed'), audio: [...window.__audio].some((a) => !a.paused) }));
    if (r.pressed !== 'false' || r.audio) fails.push('a remembered "sound on" turned music on at the next visit');
    await ctx3.close();
  }
  // the channel a visitor picks is the one they get at their next visit
  {
    const [p4, ctx4] = await open();
    await p4.click('.tools .snd');
    await sleep(600);
    await p4.click('#radio-top .r-ch');
    await sleep(600);
    const picked = await p4.$eval('#radio-top .r-ch', (e) => e.textContent);
    await p4.reload();
    await sleep(1200);
    await p4.click('.tools .snd');
    await sleep(600);
    const back = await p4.$eval('#radio-top .r-ch', (e) => e.textContent);
    if (picked === 'Retro game' || back !== picked) fails.push(`a picked channel was not kept for the next visit (picked "${picked}", came back to "${back}")`);
    await ctx4.close();
  }
  if (errors.length) fails.push('page errors with Remix Radio: ' + errors.join(' | '));
  return fails;
}

// A visitor who arrives on a shared #play= link from another page and presses Exit stays on the arcade.
async function checkShared(browser, file) {
  const fails = [];
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto('about:blank');
  await page.goto('file://' + path.resolve(file) + '#play=' + games[0].id);
  await sleep(1500);
  const open = await page.$eval('.ax-play', (e) => !e.hidden).catch(() => false);
  if (!open) fails.push(`a shared #play=${games[0].id} link did not open the game`);
  else {
    await page.click('.ax-exit');
    await sleep(1000);
    const u = page.url();
    if (!u.startsWith('file://')) fails.push(`Exit from a shared #play= link left the arcade (now on "${u}")`);
    else if (u.includes('#play=')) fails.push(`after Exit from a shared link the address still says ${u.slice(u.indexOf('#'))}`);
  }
  await ctx.close();
  return fails;
}

// A topic chip limits the arrows to the games in that topic, and says how many there are.
async function checkChips(browser, file) {
  const fails = [];
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto('file://' + path.resolve(file));
  await sleep(1200);
  const chip = await page.$$eval('#chips .chip', (cs) => { const c = cs.find((x) => x.textContent !== 'All'); if (!c) return ''; c.click(); return c.textContent; });
  if (!chip) { await ctx.close(); return ['no topic chips']; }
  await sleep(500);
  const on = await page.$$eval('#carts li.on', (ls) => [...new Set(ls.map((l) => l.dataset.id))]);
  const seen = new Set();
  for (let k = 0; k < on.length + 2; k++) {
    seen.add(await page.$eval('#h-title', (e) => e.textContent));
    await page.keyboard.press('ArrowRight');
    await sleep(500);
  }
  const titles = await page.evaluate((ids) => window.ARCADE.games.filter((g) => ids.includes(g.id)).map((g) => g.title), on);
  const stray = [...seen].filter((t) => !titles.includes(t));
  if (stray.length) fails.push(`with the ${chip} chip on, the arrows landed on games outside it: ${stray.join(', ')}`);
  const said = await page.$eval('[role="status"]', (e) => e.textContent).catch(() => '');
  if (!said) fails.push('choosing a game with the arrows announced nothing in the status line');
  await ctx.close();
  return fails;
}

// One bad stored value must not blank the arcade: every game still shows.
async function checkBadStorage(browser, file) {
  const fails = [];
  for (const [k, v] of [['plays', 'null'], ['plays', '[1,2]'], ['plays', '{"pod-hopper":"x"}'], ['theme', '42'], ['remix', '{}'], ['accent', '"x"'], ['radio', 'null'], ['still', '"yes"'], ['sound', 'not json']]) {
    const ctx = await browser.createBrowserContext();
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto('file://' + path.resolve(file));
    await page.evaluate((key, val) => localStorage.setItem('rhar.' + key, val), k, v);
    await page.reload();
    await sleep(1200);
    const n = await page.$$eval('[id^="opt-"]', (els) => els.length);
    if (n !== games.length || errors.length) fails.push(`with rhar.${k} = ${v} the arcade showed ${n} of ${games.length} games${errors.length ? ' and threw ' + errors.join(' | ') : ''}`);
    await ctx.close();
  }
  return fails;
}

// Every game boots: its page draws something (a canvas or text) with no page errors.
async function checkGamesBoot(_, file) {
  // its own browser with software WebGL (SwiftShader), since most games draw with WebGL and headless Chrome has no GPU
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try { return await bootAll(browser, file); } finally { await browser.close(); }
}
async function bootAll(browser, file) {
  const fails = [], dir = path.dirname(file);
  const list = await (async () => { const p = await browser.newPage(); await p.goto('file://' + path.resolve(file)); const l = await p.evaluate(() => window.ARCADE.games.map((g) => g.file)); await p.close(); return l; })();
  for (const f of list) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.setViewport({ width: 1366, height: 768 });
    await page.goto('file://' + path.resolve(dir, 'games', f), { waitUntil: 'load', timeout: 60000 });
    let drew = false;
    for (let t = 0; t < 20 && !drew; t++) { // up to 10 s (the Unity game unpacks first)
      await sleep(500);
      drew = await page.evaluate(() => [...document.querySelectorAll('canvas')].some((c) => c.width > 0 && c.height > 0) || document.body.innerText.trim().length > 20);
    }
    if (!drew) fails.push(`games/${f} showed nothing after 10 s`);
    if (errors.length) fails.push(`games/${f} threw on start: ${errors.join(' | ')}`);
    await page.close();
  }
  return fails;
}

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
  const fails = [];
  try { fails.push(...await check(browser, PAGE, TITLE)); }
  finally { await browser.close(); }
  if (fails.length) { console.error(fails.join('\n')); process.exit(1); }
  console.log('smoke test passed');
})();

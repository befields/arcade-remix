// Fit test for the landing page (run after the build): at eleven screen sizes, in dark and light, in both editions,
// the page is one screen with no vertical or sideways scroll, nothing is cut off at the edges, every control is a
// 44 px touch target, and every game's seated title fits its cartridge label. With sound on, Remix Radio's controls
// fit too, with every channel name (in the open menu on narrow screens). Then the swap sequence: a game change ejects, flies a cartridge in
// and seats it with the power light on; with reduced motion it swaps at once.
// Usage: node tests/fit.cjs   (CHROME_PATH overrides /usr/bin/google-chrome)
const path = require('path');
const puppeteer = require('puppeteer-core');

const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const EDITIONS = ['dist/index.html', 'dist-open/index.html'];
// the eight sizes, then very wide maximised windows (a super-ultrawide, a window across two screens) and a 21:9 one
const SIZES = [[390, 844], [844, 390], [768, 1024], [1024, 768], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440],
  [5120, 1300], [3840, 1000], [3440, 1330]];
const THEMES = ['dark', 'light'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const url = (file, q) => 'file://' + path.resolve(file) + q;

// Runs in the page: what is wrong with the layout for the game on screen now.
function measure() {
  const W = innerWidth, H = innerHeight, bad = [];
  const shown = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('[hidden]'); };
  const name = (e) => e.id ? '#' + e.id : e.getAttribute('aria-label') || (e.textContent || '').trim().slice(0, 24) || e.className;
  const de = document.documentElement;
  if (de.scrollHeight > H + 1) bad.push(`scrolls vertically (${de.scrollHeight} > ${H})`);
  if (de.scrollWidth > W + 1) bad.push(`scrolls sideways (${de.scrollWidth} > ${W})`);
  // everything the visitor reads or presses sits fully on screen
  const must = ['.top', '.brand', '.mbox', '#h-eyebrow', '#h-play', '#prev', '#next', '.carts'];
  for (const s of must) { const e = document.querySelector(s); if (!e || !shown(e)) bad.push(`${s} is not shown`); }
  const parts = [...document.querySelectorAll('.top a, .top button, .mbox, .info p, .info button, .ctl button, .chip, .shelf-h h2')].filter(shown);
  for (const e of parts) {
    const r = e.getBoundingClientRect();
    if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1) bad.push(`${name(e)} is cut off (${Math.round(r.left)},${Math.round(r.top)} to ${Math.round(r.right)},${Math.round(r.bottom)})`);
  }
  // text never spills out of its own box
  for (const e of [...document.querySelectorAll('.info p')].filter(shown)) if (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2) bad.push(`${name(e)} text overflows`);
  // the shelf shows at least one whole cartridge, inside the window
  const carts = [...document.querySelectorAll('.carts .cart')].map((e) => e.getBoundingClientRect()).filter((r) => r.left >= -1 && r.right <= W + 1 && r.bottom <= H + 1 && r.top >= 0);
  if (!carts.length) bad.push('no whole cartridge is on screen');
  // touch targets
  for (const e of [...document.querySelectorAll('.top button, .info button, .ctl button, .chip')].filter(shown)) {
    const r = e.getBoundingClientRect();
    if (r.width < 44 - .5 || r.height < 44 - .5) bad.push(`${name(e)} is ${Math.round(r.width)}x${Math.round(r.height)}, under 44 px`);
  }
  // the seated label: only the title, large, and it fits
  const g = document.querySelector('#incart-glow');
  if (!document.querySelector('#incart').classList.contains('seated')) bad.push('no cartridge is seated');
  else if (g.scrollWidth > g.clientWidth + 1 || g.scrollHeight > g.clientHeight + 1) bad.push(`seated title "${g.textContent}" does not fit its label`);
  else if (parseFloat(g.style.fontSize) < 10) bad.push(`seated title "${g.textContent}" is under 10 px`);
  if (!document.querySelector('#led').classList.contains('on')) bad.push('the power light is off with a cartridge seated');
  return bad;
}

async function fit(browser, file) {
  const fails = [];
  let checks = 0;
  const seen = {}; // one line per problem, naming the games it affects
  for (const [w, h] of SIZES) for (const theme of THEMES) {
    const ctx = await browser.createBrowserContext(); // fresh storage, so the sound setting starts off every time
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.setViewport({ width: w, height: h });
    await page.goto(url(file, `?theme=${theme}&still=1`));
    await page.evaluate(() => document.fonts.ready);
    await sleep(400);
    const games = await page.$$eval('[id^="opt-"]', (els) => els.length);
    if (games < 2) fails.push(`${file} ${w}x${h} ${theme}: only ${games} games on the shelf`);
    for (let k = 0; k < games; k++) {
      const title = await page.$eval('#h-title', (e) => e.textContent);
      for (const b of await page.evaluate(measure)) { const key = `${file} ${w}x${h} ${theme}: ${b.replace(title, '<title>')}`; (seen[key] = seen[key] || []).push(title); }
      checks++;
      await page.keyboard.press('ArrowRight');
      await sleep(60);
    }
    // big screens scale everything up, not only the screen behind it: past 1600x900 the console outgrows its old 640 px cap
    if (w > 1600 && h > 900) {
      const cw = await page.$eval('#console', (e) => e.getBoundingClientRect().width);
      if (cw <= 640) fails.push(`${file} ${w}x${h} ${theme}: the console stays ${Math.round(cw)} px wide on a big screen`);
    }
    // a very wide window doesn't let the hero's screen outgrow the arcade: the games view keeps to about 2.4:1, centred
    if (w / h > 2.4) {
      const v = await page.$eval('#view-games', (e) => e.getBoundingClientRect().width);
      if (v > h * 2.4 + 2) fails.push(`${file} ${w}x${h} ${theme}: the games view is ${Math.round(v)} px wide, wider than 2.4 x the height, so the screen dwarfs the console`);
    }
    // sound on: Remix Radio's controls fit in the header, or in the open menu on narrow screens
    const narrow = w <= 900;
    if (narrow) { await page.click('#menu'); await sleep(150); }
    await page.click(narrow ? '#radio-menu [data-toggle="sound"]' : '.tools .snd');
    await sleep(300);
    const box = narrow ? '#radio-menu' : '#radio-top';
    const radio = await page.$eval(box, (b) => [...b.querySelectorAll('.r-now, .r-ch, .r-skip')].filter((e) => e.getBoundingClientRect().width > 0 && !e.closest('[hidden]')).length);
    if (!radio) fails.push(`${file} ${w}x${h} ${theme}: Remix Radio controls are not shown with sound on`);
    // every channel's name fits, not only the first: step the channel button round once, measuring each
    const channels = new Set();
    for (let ch = await page.$eval(`${box} .r-ch`, (e) => e.textContent); !channels.has(ch); ch = await page.$eval(`${box} .r-ch`, (e) => e.textContent)) {
      channels.add(ch);
      for (const b of await page.evaluate(measure)) fails.push(`${file} ${w}x${h} ${theme} with sound on${narrow ? ' and the menu open' : ''}, channel ${ch}: ${b}`);
      await page.click(`${box} .r-ch`);
      await sleep(100);
    }
    if (channels.size < 2) fails.push(`${file} ${w}x${h} ${theme}: the channel button did not change channel`);
    if (errors.length) fails.push(`${file} ${w}x${h} ${theme}: page errors: ${errors.join(' | ')}`);
    await ctx.close();
  }
  for (const [k, t] of Object.entries(seen)) fails.push(`${k} (${t.length === checks / (SIZES.length * THEMES.length) ? 'every game' : t.join(', ')})`);
  return { fails, checks };
}

// The swap sequence with motion on, then the instant swap under reduced motion.
async function swap(browser, file) {
  const fails = [];
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(url(file, '?theme=dark&still=0'));
  await sleep(1200);
  const state = () => page.evaluate(() => ({ led: document.querySelector('#led').classList.contains('on'), seated: document.querySelector('#incart').classList.contains('seated'),
    fly: document.querySelectorAll('.flycart').length, dashed: getComputedStyle(document.querySelector('.carts li:has(.cart[aria-current="true"])')).outlineStyle, title: document.querySelector('#h-title').textContent, glow: document.querySelector('#incart-glow').textContent }));
  const before = await state();
  if (!before.led || !before.seated) fails.push(`${file}: the first game is not seated with the light on`);
  await page.keyboard.press('ArrowRight');
  await sleep(150);
  const eject = await state();
  if (eject.led) fails.push(`${file}: the power light stays green while the cartridge ejects`);
  if (eject.seated) fails.push(`${file}: the label still shows the seated title while ejecting`);
  await sleep(450);
  const flying = await state();
  if (flying.fly !== 1) fails.push(`${file}: no cartridge flies to the console (${flying.fly} clones)`);
  await sleep(1300);
  const after = await state();
  if (after.fly) fails.push(`${file}: the flying cartridge was left behind`);
  if (!after.led || !after.seated) fails.push(`${file}: the next game is not seated with the light on`);
  if (after.glow !== after.title || after.title === before.title) fails.push(`${file}: the seated label shows "${after.glow}" for "${after.title}"`);
  if (after.dashed !== 'dashed') fails.push(`${file}: the empty shelf spot is not dashed`);
  await page.close();

  const quiet = await browser.newPage();
  await quiet.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await quiet.setViewport({ width: 1440, height: 900 });
  await quiet.goto(url(file, '?theme=light'));
  await sleep(800);
  const still = await quiet.evaluate(() => document.documentElement.classList.contains('still'));
  if (!still) fails.push(`${file}: reduced motion did not turn on Pause motion`);
  await quiet.keyboard.press('ArrowRight');
  await sleep(80);
  const r = await quiet.evaluate(() => ({ fly: document.querySelectorAll('.flycart').length, seated: document.querySelector('#incart').classList.contains('seated'), led: document.querySelector('#led').classList.contains('on'), playing: document.querySelector('#artbox').classList.contains('playing') }));
  if (r.fly || !r.seated || !r.led) fails.push(`${file}: with reduced motion the swap is not instant (${JSON.stringify(r)})`);
  if (r.playing) fails.push(`${file}: with reduced motion a gameplay clip plays`);
  await quiet.close();
  return fails;
}

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
  const fails = [];
  try {
    for (const f of EDITIONS) {
      const r = await fit(browser, f);
      const s = await swap(browser, f);
      fails.push(...r.fails, ...s);
      console.log(`${r.fails.length + s.length ? 'FAIL' : 'ok  '} ${f}: ${SIZES.length} sizes x ${THEMES.length} themes, ${r.checks} layouts checked, swap sequence ${s.length ? 'failed' : 'ok'}`);
    }
  } finally { await browser.close(); }
  if (fails.length) { console.error(fails.join('\n')); process.exit(1); }
  console.log('fit test passed');
})();

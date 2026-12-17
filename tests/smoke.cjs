// Headless smoke test for both built editions of the arcade (run after the build):
// every page loads with no errors, makes no network requests, lists every game,
// browses with the keyboard, opens the selected game in the play cabinet, and opens a renamed
// game from its old #play= link.
// Usage: node tests/smoke.cjs   (CHROME_PATH overrides /usr/bin/google-chrome)
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const games = JSON.parse(fs.readFileSync('hub/games.json', 'utf8')).games.filter((g) => g.public);
const EDITIONS = [['dist/index.html', 'Red Hat Arcade Remix'], ['dist-open/index.html', 'Open Source Arcade Remix']];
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
  console.log(`${fails.length ? 'FAIL' : 'ok  '} ${file}: ${tiles.length} games, opened ${src || 'nothing'}`);
  return fails.map((f) => `${file}: ${f}`);
}

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
  const fails = [];
  try { for (const [f, t] of EDITIONS) fails.push(...await check(browser, f, t)); }
  finally { await browser.close(); }
  if (fails.length) { console.error(fails.join('\n')); process.exit(1); }
  console.log('smoke test passed');
})();

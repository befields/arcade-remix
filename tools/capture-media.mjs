// Captures the hero media for both editions the same way, so the general (open) arcade gets everything the
// Red Hat one does: each game's title still (1280x720 WebP), a ~10 s gameplay clip from the game's own demo
// (1280x720 VP9 WebM) and its shelf screenshot (960x540 WebP). Run it after `npm run build`, on a machine with
// Chrome and ffmpeg (libvpx-vp9) and ImageMagick.
//
//   node tools/capture-media.mjs                      # both editions, every game
//   node tools/capture-media.mjs --edition open       # only the general edition
//   node tools/capture-media.mjs --only gatekeeper,reconcile --what clip
//   node tools/capture-media.mjs --raw 40             # record 40 s of each demo and keep the frames (to pick clipStart)
//   node tools/capture-media.mjs --retake-peeks       # also replace shelf screenshots that already exist
//
// A shelf screenshot is only taken when the game has none yet, since many are hand-framed; --retake-peeks replaces them.
// Red Hat edition: dist/games/ -> hub/clips/, hub/peeks/.  General edition: dist-open/games/ -> hub/clips-open/,
// hub/peeks-open/. Per-game timing and still adjustments live in tools/capture-media.json and apply to both
// editions alike. CHROME_PATH overrides /usr/bin/google-chrome.
//
// The 3D games need a GPU to record smoothly: Chrome runs headless with ANGLE on EGL (--use-angle=gl-egl), and the tool
// stops if WebGL is not on a GPU rather than make choppy clips. CAPTURE_SOFTWARE=1 drops the GPU flags.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv, opt = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
const editions = { redhat: { dist: 'dist', clips: 'hub/clips', peeks: 'hub/peeks' }, open: { dist: 'dist-open', clips: 'hub/clips-open', peeks: 'hub/peeks-open' } };
const which = opt('--edition', 'both'), only = opt('--only', ''), what = opt('--what', 'still,clip,peek').split(','), raw = Number(opt('--raw', 0));
const cfg = JSON.parse(readFileSync(join(root, 'tools/capture-media.json'), 'utf8'));
const games = JSON.parse(readFileSync(join(root, 'hub/games.json'), 'utf8')).games.filter((g) => g.public && (!only || only.split(',').includes(g.id)));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const run = (cmd, args) => execFileSync(cmd, args, { stdio: ['ignore', 'ignore', 'inherit'] });
const W = 1280, H = 720;

async function open(browser, url, c) {
  const ctx = await browser.createBrowserContext(); // fresh storage: every capture starts from a first visit
  const page = await ctx.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  // Dark mode, as the hero shows the games (headless Chrome would otherwise pick light for the games that follow the system).
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: c.scheme || 'dark' }]);
  await page.goto(url, { waitUntil: 'load' });
  return [page, ctx];
}

// The title screen as a first-time visitor sees it, after the game has had time to draw.
async function title(browser, file, c, out) {
  const [page, ctx] = await open(browser, 'file://' + file, c);
  await sleep(c.titleWait ?? 5000);
  await page.screenshot({ path: out });
  await ctx.close();
}

// Records the demo with the DevTools screencast, keeping each frame's own timestamp.
async function record(browser, file, seconds, dir, c) {
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const [page, ctx] = await open(browser, 'file://' + file + '?demo=1&label=0', c);
  const cdp = await page.createCDPSession(), frames = [];
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    const n = String(frames.length).padStart(5, '0');
    writeFileSync(join(dir, `f${n}.jpg`), Buffer.from(data, 'base64'));
    frames.push({ f: `f${n}.jpg`, t: metadata.timestamp });
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
  await sleep(seconds * 1000);
  await cdp.send('Page.stopScreencast');
  await ctx.close();
  if (frames.length < 2) throw new Error(`${file}: the screencast caught ${frames.length} frames`);
  const t0 = frames[0].t;
  frames.forEach((x) => { x.t -= t0; });
  writeFileSync(join(dir, 'frames.json'), JSON.stringify(frames));
  return frames;
}

// Encodes frames [start, start + len) into a constant-rate clip (30 fps, or the game's fps) in the house format.
function encode(frames, dir, start, len, out, fps = 30) {
  const pick = frames.filter((x, k) => x.t >= start && x.t < start + len || (frames[k + 1] && frames[k + 1].t > start && x.t <= start));
  if (pick.length < 2) throw new Error(`${out}: no frames between ${start} s and ${start + len} s`);
  let list = 'ffconcat version 1.0\n';
  pick.forEach((x, k) => {
    const from = Math.max(x.t, start), to = k + 1 < pick.length ? pick[k + 1].t : start + len;
    list += `file '${x.f}'\nduration ${Math.max(0.001, to - from).toFixed(4)}\n`;
  });
  list += `file '${pick.at(-1).f}'\n`;
  writeFileSync(join(dir, 'list.txt'), list);
  run('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', join(dir, 'list.txt'), '-t', String(len),
    '-vf', `fps=${fps},scale=${W}:${H}:flags=lanczos,format=yuv420p`, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '36', '-row-mt', '1',
    '-deadline', 'good', '-cpu-used', '2', '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-an', '-map_metadata', '-1', out]);
}

// The still as it goes in the hero: optionally shifted right (filled with the game's colour and faded) so the title
// clears the console, then WebP.
function still(png, c, out) {
  const s = c.still || {}, args = [png];
  if (s.shift) {
    // Move the frame right by shift px (the left strip becomes fill), keeping the left 1280 px.
    args.push('-background', s.fill || '#000000', '-gravity', 'west', '-splice', `${s.shift}x0`, '-crop', `${W}x${H}+0+0`, '+repage');
    // Then lay the fill back over the seam: solid up to shift, fading out over the next fade px.
    if (s.fade) args.push('(', '-size', `${W}x${H}`, `xc:${s.fill || '#000000'}`, '(', '-size', `${s.shift}x${H}`, 'xc:white',
      '(', '-size', `${H}x${s.fade}`, 'gradient:white-black', '-rotate', '-90', ')', '+append', '-background', 'black', '-gravity', 'west', '-extent', `${W}x${H}`, ')',
      '-alpha', 'off', '-compose', 'copy-opacity', '-composite', ')', '-gravity', 'west', '-compose', 'over', '-composite');
  }
  run('magick', [...args, '-quality', '82', out]);
}

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--hide-scrollbars', '--force-color-profile=srgb', ...(process.env.CAPTURE_SOFTWARE ? [] : ['--enable-gpu', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=gl-egl'])],
});
// Without a GPU the 3D games render a frame every few seconds, so refuse to record rather than make choppy clips.
if (!process.env.CAPTURE_SOFTWARE) {
  const p = await browser.newPage();
  const gl = await p.evaluate(() => { const c = document.createElement('canvas').getContext('webgl'); const d = c && c.getExtension('WEBGL_debug_renderer_info'); return c ? String(c.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : c.RENDERER)) : 'none'; });
  await p.close();
  if (/none|swiftshader|llvmpipe|software/i.test(gl)) { await browser.close(); throw new Error(`WebGL is not on a GPU (${gl}); run this on a machine with one`); }
  console.log(`WebGL: ${gl}`);
}
const work = join(root, 'work/capture');
for (const [ed, e] of Object.entries(editions)) {
  if (which !== 'both' && which !== ed) continue;
  for (const g of games) {
    const c = cfg[g.id] || {}, file = join(root, e.dist, 'games', g.file), tmp = join(work, ed, g.id);
    if (!existsSync(file)) throw new Error(`missing ${file}: run npm run build first`);
    mkdirSync(tmp, { recursive: true }); mkdirSync(join(root, e.clips), { recursive: true }); mkdirSync(join(root, e.peeks), { recursive: true });
    if (raw) { const fr = await record(browser, file, raw, join(tmp, 'raw'), c); console.log(`${ed} ${g.id}: ${fr.length} frames in ${fr.at(-1).t.toFixed(1)} s (${join(tmp, 'raw')})`); continue; }
    if (what.includes('still') || what.includes('peek')) {
      const png = join(tmp, 'title.png');
      await title(browser, file, c, png);
      if (what.includes('still')) still(png, c, join(root, e.clips, `${g.id}-title.webp`));
      const peek = join(root, e.peeks, `${g.id}.webp`);
      if (what.includes('peek') && (argv.includes('--retake-peeks') || !existsSync(peek))) run('magick', [png, '-resize', '960x540', '-quality', '82', peek]);
    }
    if (what.includes('clip')) {
      const start = c.clipStart ?? 8, len = c.clipLen ?? 10;
      const fr = await record(browser, file, start + len + 1, join(tmp, 'clip'), c);
      encode(fr, join(tmp, 'clip'), start, len, join(root, e.clips, `${g.id}.webm`), c.fps);
    }
    console.log(`${ed} ${g.id}: ${what.join(', ')} done`);
  }
}
await browser.close();

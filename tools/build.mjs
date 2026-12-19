// Builds the Red Hat Arcade Remix into dist/:
//   dist/index.html        the arcade: the chosen design, Remix Console (one file: CSS, JS, fonts, logos and screenshots inlined)
//   dist/clips/            each game's gameplay clip (<id>.webm) and title still (<id>-title.webp) for the hero, loaded on
//                          demand (from hub/clips/, or hub/clips-open/ for the general edition); if one can't load, the page
//                          falls back to the inlined screenshot
//   dist/music/            both editions: Remix Radio's tracks (hub/music/tracks.json), fetched only while sound is on
// Usage: node tools/build.mjs --public   only index.html + games, no design switcher (what gets published)
//        node tools/build.mjs            review build: every design and look, with the switcher
//   dist/games/<id>.html   each game's cleaned build, unchanged
//   dist/feed/             hub.json and <id>.webp: the Presentation Hub's copy of the game list (Red Hat edition)
// Usage: node tools/build.mjs [--preview]   (--preview also includes games marked "public": false)
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
// ImageMagick 7 is `magick`; ImageMagick 6 (Ubuntu's package, as on CI runners) is `convert`.
const MAGICK = (() => { try { execFileSync('magick', ['-version'], { stdio: 'ignore' }); return 'magick'; } catch { return 'convert'; } })();
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const preview = process.argv.includes('--preview');
const rd = (p, enc = 'utf8') => readFileSync(join(root, p), enc);
const b64 = (p) => readFileSync(join(root, p)).toString('base64');

const cfg = JSON.parse(rd('hub/games.json'));
const games = cfg.games.filter((g) => g.public || preview);

const argv = process.argv, opt = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
const brandId = opt('--brand', 'redhat');
if (!['redhat', 'open'].includes(brandId)) throw new Error('--brand must be redhat or open');
const dist = resolve(root, opt('--out', 'dist'));
rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, 'games'), { recursive: true });

// --brand open uses each game's general edition (sourceOpen in games.json). A game without one
// is left out of the general arcade rather than shipped with a Red Hat logo.
const official = ['brand/logo-redhat-reverse.svg', 'brand/logo-redhat-standard.svg', 'brand/icon-hat.svg'].map((f) => b64(f).slice(0, 200));
const hasOfficialLogo = (s) => /alt=\\?["']Red Hat["']/.test(s) || official.some((o) => s.includes(o));
for (const g of [...games]) {
  const source = brandId === 'open' ? g.sourceOpen : g.source;
  if (!source) { games.splice(games.indexOf(g), 1); console.log(`left out of the general arcade (no general edition yet): ${g.id}`); continue; }
  const src = join(root, source);
  if (!existsSync(src)) throw new Error(`missing build for ${g.id}: ${source}`);
  if (brandId === 'open' && hasOfficialLogo(readFileSync(src, 'utf8'))) throw new Error(`${g.id}: ${source} still shows the Red Hat logo`);
  copyFileSync(src, join(dist, 'games', g.file));
  // Both editions get the same media, each captured from its own edition of the game (tools/capture-media.mjs):
  // the Red Hat arcade from hub/peeks/ and hub/clips/, the general arcade from hub/peeks-open/ and hub/clips-open/
  // (no Red Hat logos). The general arcade never borrows the Red Hat files, and a game missing any of them fails
  // the build, so the two editions can't drift apart.
  const peeks = brandId === 'open' ? 'hub/peeks-open' : 'hub/peeks', clips = brandId === 'open' ? 'hub/clips-open' : 'hub/clips';
  const clip = `${clips}/${g.id}.webm`, still = `${clips}/${g.id}-title.webp`, shot = `${peeks}/${g.id}.webp`;
  for (const f of [shot, clip, still]) if (!existsSync(join(root, f))) throw new Error(`${g.id}: missing ${f} (capture it for both editions with tools/capture-media.mjs)`);
  g.peek = 'data:image/webp;base64,' + b64(shot);
  if (existsSync(join(root, `${peeks}/${g.id}-play.webp`))) g.peek2 = 'data:image/webp;base64,' + b64(`${peeks}/${g.id}-play.webp`);
  mkdirSync(join(dist, 'clips'), { recursive: true });
  copyFileSync(join(root, clip), join(dist, 'clips', `${g.id}.webm`)); copyFileSync(join(root, still), join(dist, 'clips', `${g.id}-title.webp`));
  g.clip = `clips/${g.id}.webm`; g.still = `clips/${g.id}-title.webp`;
  delete g.source; delete g.sourceOpen;
  if (g.public) delete g.hold;
}

// Remix Radio: public-domain (CC0) instrumental tracks listed in hub/music/tracks.json, one file each.
// Every entry must say CC0 and instrumental and link its source page (kept in the repo, not in the page).
const music = [];
if (existsSync(join(root, 'hub/music/tracks.json'))) {
  const CH = ['Chill', 'Upbeat', 'Boss', 'Retro game'];
  for (const t of JSON.parse(rd('hub/music/tracks.json')).tracks) {
    const where = `hub/music/tracks.json: ${t.file}`;
    if (t.licence !== 'CC0') throw new Error(`${where}: licence must be CC0, got ${t.licence}`);
    if (t.instrumental !== true) throw new Error(`${where}: only instrumental tracks (no vocals or lyrics)`);
    if (!CH.includes(t.channel)) throw new Error(`${where}: channel must be one of ${CH.join(', ')}`);
    if (!/^https:\/\//.test(t.page || '')) throw new Error(`${where}: needs the https page it came from`);
    if (!/^[\w-]+\.(mp3|ogg|m4a)$/.test(t.file) || !existsSync(join(root, 'hub/music', t.file))) throw new Error(`${where}: missing file`);
    mkdirSync(join(dist, 'music'), { recursive: true });
    copyFileSync(join(root, 'hub/music', t.file), join(dist, 'music', t.file));
    music.push({ src: `music/${t.file}`, title: t.title, artist: t.artist, channel: t.channel, source: t.source });
  }
}

const fonts = [
  ['Red Hat Display', 900, 'RedHatDisplay-Black'], ['Red Hat Display', 700, 'RedHatDisplay-Bold'],
  ['Red Hat Text', 400, 'RedHatText-Regular'], ['Red Hat Text', 500, 'RedHatText-Medium'], ['Red Hat Text', 700, 'RedHatText-Bold'],
  ['Red Hat Mono', 400, 'RedHatMono-Regular']
].map(([fam, w, f]) => `@font-face{font-family:"${fam}";font-weight:${w === 400 ? '400 600' : w};font-style:normal;font-display:swap;src:url(data:font/otf;base64,${b64(`brand/fonts/${f}.otf`)}) format("opentype")}`).join('\n');

const svgUri = (p) => 'data:image/svg+xml;base64,' + b64(p);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// Tab icons. Red Hat edition: the official hat (brand/icon-hat.svg, unaltered). General edition: its own mark.
// PNG fallbacks are rendered from the same SVG: 32 px for browsers without SVG favicons, 180 px for home screens.
const iconSvg = brandId === 'redhat' ? 'brand/icon-hat.svg' : 'brand/open/mark.svg';
const favicon = svgUri(iconSvg);
const png = (args) => 'data:image/png;base64,' + execFileSync(MAGICK, ['-background', 'none', '-density', '600', join(root, iconSvg), ...args, '-strip', 'png:-']).toString('base64');
const faviconPng = png(['-resize', '32x32', '-gravity', 'center', '-extent', '32x32']);
const touchIcon = png(['-resize', '132x132', '-background', '#ffffff', '-gravity', 'center', '-extent', '180x180']);

const pub = process.argv.includes('--public');
const looks = !pub && !process.argv.includes('--no-looks');
// Branding: "redhat" uses the official Red Hat logo and name; "open" is the unbranded Open Source Arcade Remix.
const FONTS_NOTE = 'Red Hat Display, Text and Mono fonts: SIL Open Font License 1.1.';
const BRANDS = {
  redhat: { title: 'Red Hat Arcade Remix',
    mark: (u) => `<img class="logo logo-dark" src="${u.rev}" alt="Red Hat" width="104" height="25">\n    <img class="logo logo-light" src="${u.std}" alt="Red Hat" width="104" height="25">\n    <span class="name">Arcade Remix</span>`,
    markRemix: (u) => `<img class="logo logo-dark" src="${u.rev}" alt="Red Hat" width="104" height="25">\n    <img class="logo logo-light" src="${u.std}" alt="Red Hat" width="104" height="25">\n    <span class="bar" aria-hidden="true"></span><span class="name">Arcade <b class="rx-word">Remix</b></span>`,
    about: 'Red Hat Arcade Remix is a collection of learning games about Red Hat and open source technology. Each game runs in your browser, works offline, and stores scores only on your device.',
    fine: 'Red Hat and the Red Hat logo are trademarks or registered trademarks of Red Hat, Inc. in the U.S. and other countries. ' + FONTS_NOTE },
  open: { title: 'Open Source Arcade Remix',
    mark: (u) => `<img class="logo-mark" src="${u.mark}" alt="" width="34" height="34">\n    <span class="name name-open">Open Source <b>Arcade Remix</b></span>`,
    markRemix: (u) => `<img class="logo-mark" src="${u.mark}" alt="" width="34" height="34">\n    <span class="name name-open"><span class="os">Open Source</span> Arcade <b class="rx-word">Remix</b></span>`,
    about: 'Open Source Arcade Remix is a collection of learning games about Linux, containers, Kubernetes and automation. Each game runs in your browser, works offline, and stores scores only on your device.',
    fine: 'An independent project, not affiliated with or endorsed by Red Hat, Inc. Red Hat, RHEL, OpenShift and Ansible are trademarks of Red Hat, Inc.; other product names belong to their owners. ' + FONTS_NOTE }
};
const BRAND = BRANDS[brandId];
const MAIN = 'remix';
const data = { site: cfg.site, games, looks };
let out = rd('hub/hub.html');
const fill = { TITLE: esc(cfg.site.title), DESC: esc(cfg.site.intro), TAGLINE: esc(cfg.site.tagline), INTRO: esc(cfg.site.intro),
  FAVICON: favicon, FAVICON_PNG: faviconPng, TOUCH_ICON: touchIcon, LOGO_REVERSE: svgUri('brand/logo-redhat-reverse.svg'), LOGO_STANDARD: svgUri('brand/logo-redhat-standard.svg'),
  FONTS: fonts, CSS: rd('hub/hub.css'), LOOKS: rd('hub/looks.css'), DATA: 'window.ARCADE=' + JSON.stringify(data).replace(/</g, '\\u003c') + ';', JS: rd('hub/hub.js') };
for (const [k, v] of Object.entries(fill)) out = out.split(`/*${k}*/`).join(v);
if (/\/\*[A-Z_]+\*\//.test(out)) throw new Error('a placeholder was not filled: ' + out.match(/\/\*[A-Z_]+\*\//)[0]);
const urls = out.match(/https?:\/\/[^\s"'<)]+/g) || [];
const allowed = urls.filter((u) => !u.startsWith('http://www.w3.org/') && !u.startsWith(cfg.site.repoBase));
if (allowed.length) throw new Error('unexpected URLs in the arcade page: ' + [...new Set(allowed)].join(', '));
// Review switcher on the original page too (only while choosing a design).
// A variant reuses a base design and adds designs/<base>/v-<variant>.css on top (html gets data-variant).
const DESIGNS = [['original', 'Original', 'original.html'], ['remix', 'Remix Console', 'remix.html'], ['cabinets', 'Cabinet Row', 'cabinets.html'], ['console', 'Console', 'console.html'],
  ['console-neon', 'Console Neon', 'console-neon.html', 'console', 'neon'], ['console-glass', 'Console Glass', 'console-glass.html', 'console', 'glass'],
  ['console-neonglass', 'Console Neon Glass', 'console-neonglass.html', 'console', 'neonglass'], ['console-showcase', 'Console Showcase', 'console-showcase.html', 'console', 'showcase'],
  ['bento', 'Bento', 'bento.html'], ['map', 'Mission Map', 'map.html'], ['magazine', 'Magazine', 'magazine.html']]
  .map(([id, name, href, base = id, variant = null]) => ({ id, name, href, base, variant }))
  .filter((d) => d.id === 'original' || (existsSync(join(root, 'designs', d.base, 'body.html')) && (!d.variant || existsSync(join(root, 'designs', d.base, `v-${d.variant}.css`)))));
if (looks && DESIGNS.length > 1) {
  const css = rd('hub/core/core.css').split('/* review switcher between designs */')[1];
  const nav = DESIGNS.map((d) => `<a href="${d.href}"${d.id === 'original' ? ' aria-current="page"' : ''}>${d.name}</a>`).join('');
  out = out.replace('</body>', `<style>:root{--ft:"Red Hat Text",system-ui,sans-serif;--fm:"Red Hat Mono",monospace}${css}</style><nav class="ax-designs" aria-label="Choose a design (review)"><span class="ax-designs-h">Design</span>${nav}</nav>\n</body>`);
}
if (!pub && brandId === 'redhat') writeFileSync(join(dist, 'original.html'), out); // the original design has only the Red Hat branding

// The redesigns: designs/<id>/{body.html, style.css, app.js}, sharing hub/core.
const shell = rd('designs/shell.html');
// The general edition exists only for the Console and Remix designs (they carry the brand placeholders).
for (const d of DESIGNS.filter((x) => x.id !== 'original' && (!pub || x.id === MAIN) && (brandId === 'redhat' || x.base === 'console' || x.base === 'remix'))) {
  const dd = { site: { ...cfg.site, title: BRAND.title }, games, music, design: d.id, variant: d.variant, designs: looks ? DESIGNS.map(({ id, name, href }) => ({ id, name, href })) : null,
    logo: brandId === 'redhat' ? { reverse: svgUri('brand/logo-redhat-reverse.svg'), standard: svgUri('brand/logo-redhat-standard.svg') } : { reverse: '', standard: '' } };
  let page = shell;
  const f = { BRAND_TITLE: esc(BRAND.title), BRAND_ABOUT: esc(BRAND.about), BRAND_FINE: esc(BRAND.fine),
    BRAND_MARK: BRAND[d.base === 'remix' ? 'markRemix' : 'mark']({ rev: dd.logo.reverse, std: dd.logo.standard, mark: svgUri('brand/open/mark.svg') }), TITLE: esc(BRAND.title), DESC: esc(cfg.site.intro), FAVICON: favicon, FAVICON_PNG: faviconPng, TOUCH_ICON: touchIcon, FONTS: fonts, CORECSS: pub ? rd('hub/core/core.css').split('/* review switcher between designs */')[0] : rd('hub/core/core.css'),
    CSS: rd(`designs/${d.base}/style.css`) + (d.variant ? '\n' + rd(`designs/${d.base}/v-${d.variant}.css`) : ''), BODY: rd(`designs/${d.base}/body.html`), DATA: 'window.ARCADE=' + JSON.stringify(dd).replace(/</g, '\\u003c') + ';',
    COREJS: rd('hub/core/core.js'), JS: rd(`designs/${d.base}/app.js`), LOGO_REVERSE: dd.logo.reverse, LOGO_STANDARD: dd.logo.standard, VARIANT: d.variant || '' };
  for (const [k, v] of Object.entries(f)) page = page.split(`/*${k}*/`).join(v);
  for (const [k, v] of Object.entries(f)) page = page.split(`/*${k}*/`).join(v); // second pass: placeholders inside BODY
  if (/\/\*[A-Z_]+\*\//.test(page)) throw new Error(`${d.id}: a placeholder was not filled: ` + page.match(/\/\*[A-Z_]+\*\//)[0]);
  const bad = (page.match(/https?:\/\/[^\s"'<)\\]+/g) || []).filter((u) => !u.startsWith('http://www.w3.org/') && !u.startsWith(cfg.site.repoBase));
  if (bad.length) throw new Error(`${d.id}: unexpected URLs: ` + [...new Set(bad)].join(', '));
  if (brandId === 'open' && hasOfficialLogo(page)) throw new Error(`${d.id}: the general arcade still shows the Red Hat logo`);
  // Content-Security-Policy: allow exactly this page's inline scripts by hash instead of 'unsafe-inline'
  // (never rewrite or strip HTML here: split it at the script elements and check each part)
  const SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script\b[^>]*>/gi;
  const scripts = [...page.matchAll(SCRIPT)];
  let outside = '', at = 0;
  for (const m of scripts) { outside += page.slice(at, m.index); at = m.index + m[0].length; }
  outside += page.slice(at);
  if (/<[a-z][^>]*\son[a-z]+\s*=/i.test(outside)) throw new Error(`${d.id}: inline event handlers would break the script hashes`);
  const hashes = scripts.filter((m) => !/\ssrc\s*=/i.test(m[1])).map((m) => `'sha256-${createHash('sha256').update(m[2], 'utf8').digest('base64')}'`);
  if (!page.includes("script-src 'unsafe-inline'")) throw new Error(`${d.id}: the CSP script-src placeholder is missing`);
  page = page.replace("script-src 'unsafe-inline'", `script-src ${[...new Set(hashes)].join(' ')}`);
  if (!pub) writeFileSync(join(dist, d.href), page);
  if (d.id === MAIN) writeFileSync(join(dist, 'index.html'), page);
  console.log(`${opt("--out", "dist")}/${pub ? "index.html" : d.href} ${(page.length / 1024).toFixed(0)} KB${d.id === MAIN && !pub ? ' (also index.html)' : ''}`);
}
writeFileSync(join(dist, '.nojekyll'), '');
// The feed the Presentation Hub copies in (its "npm run arcade"): each game's title, kind and a small screenshot
// (480x270 WebP, metadata stripped). Red Hat edition only; the hub links to this arcade's home page.
if (brandId === 'redhat') {
  mkdirSync(join(dist, 'feed'), { recursive: true });
  const list = games.map((g) => {
    const shot = join(root, 'hub/peeks', `${g.id}.webp`);
    execFileSync(MAGICK, [shot, '-resize', '480x270^', '-gravity', 'center', '-extent', '480x270', '-strip', '-quality', '62', join(dist, 'feed', `${g.id}.webp`)]);
    return { id: g.id, title: g.title, kind: g.kind };
  });
  writeFileSync(join(dist, 'feed', 'hub.json'), JSON.stringify({ version: 1, url: 'https://befields.github.io/arcade-remix/', games: list }, null, 2) + '\n');
}
console.log(`${BRAND.title}: ${games.length} games${pub ? ', public build (no switcher, no other designs)' : ', review build'}${preview ? ' (preview: includes held games)' : ''}`);

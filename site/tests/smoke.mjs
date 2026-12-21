// Smoke tests against the built site in dist/ using the locally installed Chrome.
// Usage: node tests/smoke.mjs [--shots DIR] [--base /min-lille-kogebog/]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, webkit } from 'playwright-core';

const args = process.argv.slice(2);
const shotsDir = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
const base = args.includes('--base') ? args[args.indexOf('--base') + 1] : '/';
const dist = path.join(process.cwd(), 'dist');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.woff': 'font/woff' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (!p.startsWith(base)) { res.writeHead(404); return res.end('outside base'); }
  p = p.slice(base.length - 1);
  let f = path.join(dist, p);
  if (!f.startsWith(dist)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.writeHead(404, { 'Content-Type': 'text/html' }); return res.end(fs.readFileSync(path.join(dist, '404.html'))); }
  res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
  res.end(fs.readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;
const root = origin + base;

let failures = 0;
const fail = (m) => { failures++; console.error('FAIL', m); };
const ok = (m) => console.log('ok  ', m);

const useWebkit = args.includes('--webkit');
const browser = useWebkit ? await webkit.launch({ headless: true }) : await chromium.launch({ channel: 'chrome', headless: true });
console.log('engine', useWebkit ? 'webkit (Safari engine)' : 'chrome');
const iphone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: !useWebkit || true, hasTouch: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' };
const ctx = await browser.newContext({ ...iphone, locale: 'da-DK' });
const page = await ctx.newPage();
const consoleErrors = [];
page.on('pageerror', (e) => consoleErrors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });

// 1. Crawl every internal link; no dead links, no horizontal overflow on a phone.
const seen = new Set();
const queue = [root];
while (queue.length) {
  const u = queue.shift();
  if (seen.has(u)) continue;
  seen.add(u);
  const resp = await page.goto(u, { waitUntil: 'load' });
  if (!resp || resp.status() !== 200) { fail(`${u} -> ${resp?.status()}`); continue; }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (overflow > 1) fail(`horizontal overflow ${overflow}px on ${u}`);
  const links = await page.$$eval('a[href]', (as) => as.map((a) => a.href));
  for (const l of links) {
    const clean = l.split('#')[0].split('?')[0];
    if (clean.startsWith(origin) && !seen.has(clean)) queue.push(clean);
  }
  const assets = await page.$$eval('link[href],script[src]', (els) => els.map((e) => e.href || e.src));
  for (const a of assets) if (a.startsWith(origin)) {
    const r = await ctx.request.get(a);
    if (r.status() !== 200) fail(`asset ${a} -> ${r.status()}`);
  }
}
ok(`crawled ${seen.size} pages`);

// 2. Search by title, by ingredient, with Danish characters and ASCII fallback.
async function searchCount(q) {
  await page.goto(root + 'opskrifter/');
  await page.fill('#q', q);
  await page.waitForTimeout(50);
  return page.$$eval('#results .card', (cs) => cs.filter((c) => !c.hidden).length);
}
const total = await page.$$eval('#results .card', (cs) => cs.length).catch(() => 0);
const dataFile = process.env.MLK_DATA !== 'fixtures' && fs.existsSync('data/recipes.json') ? 'data/recipes.json' : 'fixtures/recipes.synthetic.json';
const recipes = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
const list = Array.isArray(recipes) ? recipes : recipes.recipes;
const sample = list[0];
const firstWord = sample.title.replace(/^Testdata:\s*/, '').split(/\s+/)[0];
if ((await searchCount(firstWord)) < 1) fail(`title search '${firstWord}'`); else ok(`title search '${firstWord}'`);
const ingr = sample.ingredient_groups[0].items.at(-1).name.split(/\s+/)[0];
if ((await searchCount(ingr)) < 1) fail(`ingredient search '${ingr}'`); else ok(`ingredient search '${ingr}'`);
const danish = list.flatMap((r) => r.ingredient_groups.flatMap((g) => g.items.map((i) => i.name))).find((n) => /[æøå]/.test(n));
if (danish) {
  const w = danish.split(/\s+/).find((x) => /[æøå]/.test(x));
  const ascii = w.replace(/æ/g, 'ae').replace(/ø/g, 'oe').replace(/å/g, 'aa');
  const a = await searchCount(w), b = await searchCount(ascii), c = await searchCount(w.toUpperCase());
  if (a < 1 || a !== b || a !== c) fail(`Danish search '${w}'=${a} '${ascii}'=${b} upper=${c}`); else ok(`Danish search '${w}' = '${ascii}' = upper (${a})`);
}
if ((await searchCount('zzqxv')) !== 0 || !(await page.isVisible('#empty'))) fail('empty state'); else ok('empty search state');
await page.goto(root + 'opskrifter/?q=' + encodeURIComponent(firstWord));
if ((await page.inputValue('#q')) !== firstWord) fail('search query from URL'); else ok('search query from homepage URL');

// 3. Category filter chip
await page.goto(root + 'opskrifter/', { waitUntil: 'load' });
await page.waitForTimeout(400);
const chip = page.locator('.chip').nth(1);
await chip.scrollIntoViewIfNeeded();
const expected = parseInt(await chip.locator('.n').innerText());
// WebKit mobile emulation: real iPhones use touch; Playwright's synthetic mouse click is unreliable there.
if (useWebkit) await chip.tap(); else await chip.click();
const shown = await page.$$eval('#results .card', (cs) => cs.filter((c) => !c.hidden).length);
if (shown !== expected) fail(`category chip shows ${shown}, expected ${expected}`); else ok('category chip filter');

// 4. Recipe page: checklist, favourite, scaler, cook mode
const scalableRecipe = list.find((r) => r.servings && r.ingredient_groups.some((g) => g.items.some((i) => i.value != null))) || sample;
await page.goto(root + `opskrift/${scalableRecipe.slug}/`);
await page.locator('.ing-group label').first().click();
if (!(await page.locator('.ing-group input').first().isChecked())) fail('checklist'); else ok('ingredient checklist');
await page.click('#fav');
if ((await page.getAttribute('#fav', 'aria-pressed')) !== 'true') fail('favourite toggle'); else ok('favourite toggle');
await page.goto(root + 'favoritter/');
const favShown = await page.$$eval('.fav-slot', (s) => s.filter((x) => !x.hidden).length);
if (favShown !== 1) fail(`favourites page shows ${favShown}`); else ok('favourites page lists saved recipe');
await page.goto(root + `opskrift/${scalableRecipe.slug}/`);
if (await page.$('.scaler')) {
  const before = await page.$$eval('.qty', (q) => q.map((x) => x.textContent));
  await page.click('.scaler [data-step="1"]');
  const after = await page.$$eval('.qty', (q) => q.map((x) => x.textContent));
  if (JSON.stringify(before) === JSON.stringify(after)) fail('scaler did not change amounts'); else ok('serving scaler');
  const unscalable = await page.$$eval('.qty[data-scalable="0"]', (q) => q.every((x) => x.textContent === x.dataset.orig));
  if (!unscalable) fail('non-scalable amounts changed'); else ok('non-scalable amounts preserved');
  await page.click('#scale-reset');
  const reset = await page.$$eval('.qty', (q) => q.map((x) => x.textContent));
  if (JSON.stringify(before) !== JSON.stringify(reset)) fail('scaler reset'); else ok('scaler reset to original');
}
await page.click('#cook');
if (!(await page.isVisible('#cookmode'))) fail('cook mode'); else ok('cook mode opens');
if (shotsDir) { fs.mkdirSync(shotsDir, { recursive: true }); await page.screenshot({ path: path.join(shotsDir, 'phone-cookmode.png') }); }
await page.keyboard.press('Escape');

// 5. 404 (the console error it causes is expected)
const errorsBefore404 = consoleErrors.length;
const r404 = await page.goto(root + 'findes-ikke/');
if (r404.status() !== 404) fail('404 status'); else ok('404 page');
consoleErrors.length = errorsBefore404;

// 6. Screenshots for visual review
if (shotsDir) {
  const pages = [['home', ''], ['all', 'opskrifter/'], ['cats', 'kategorier/'], ['recipe', `opskrift/${scalableRecipe.slug}/`], ['favs', 'favoritter/'], ['about', 'om/']];
  for (const [name, p] of pages) {
    await page.goto(root + p);
    await page.screenshot({ path: path.join(shotsDir, `phone-${name}.png`), fullPage: true });
  }
  const desk = await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: 'da-DK' });
  const dp = await desk.newPage();
  for (const [name, p] of pages.slice(0, 4)) {
    await dp.goto(root + p);
    await dp.screenshot({ path: path.join(shotsDir, `desk-${name}.png`), fullPage: true });
  }
  await dp.goto(root + `opskrift/${scalableRecipe.slug}/`);
  if (!useWebkit) {
    await dp.emulateMedia({ media: 'print' });
    await dp.pdf({ path: path.join(shotsDir, 'print-recipe.pdf'), format: 'A4' });
  }
  ok(`screenshots in ${shotsDir}`);
}

if (consoleErrors.length) { fail(`console errors: ${[...new Set(consoleErrors)].slice(0, 5).join(' | ')}`); }
await browser.close();
server.close();
console.log(failures ? `${failures} FAILURES` : 'ALL SMOKE TESTS PASSED');
process.exit(failures ? 1 : 0);

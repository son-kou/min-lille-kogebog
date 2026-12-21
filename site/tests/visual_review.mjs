// "After" screenshots for the Patch 05/06 visual review (scrolls first so lazy images load).
// Usage: node tests/visual_review.mjs <outdir> <origin>
import fs from 'node:fs';
import path from 'node:path';
import { chromium, webkit } from 'playwright-core';

const [out, origin = 'http://127.0.0.1:4399/'] = process.argv.slice(2);
const data = JSON.parse(fs.readFileSync('data/recipes.json', 'utf8')).recipes;
const withPhoto = data.find((r) => r.slug === 'klassiske-frikadeller')?.slug ?? data[0].slug;
const noPhoto = data.find((r) => /sandkage/.test(r.slug))?.slug ?? data[1].slug;
const christmas = data.find((r) => r.slug.includes('vaniljekranse'))?.slug ?? data[2].slug;
const pages = [['01-forside', ''], ['02-kategorier', 'kategorier/'], ['03-kategori-kager', 'kategorier/kager/'],
  ['04-til-julen', 'til-julen/'], ['05-alle-opskrifter', 'opskrifter/'], ['06-opskrift-med-foto', `opskrift/${withPhoto}/`],
  ['07-opskrift-illustreret', `opskrift/${noPhoto}/`], ['08-juleopskrift', `opskrift/${christmas}/`], ['09-om', 'om/'], ['10-billeder', 'billeder/']];
async function settle(p) {
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); });
  await p.waitForTimeout(400);
}
const b = await chromium.launch({ channel: 'chrome' });
for (const [vp, opts] of [['mobile', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }],
  ['desktop', { viewport: { width: 1366, height: 900 } }]]) {
  const dir = path.join(out, vp); fs.mkdirSync(dir, { recursive: true });
  const p = await (await b.newContext({ ...opts, locale: 'da-DK' })).newPage();
  for (const [n, u] of pages) {
    await p.goto(origin + u, { waitUntil: 'load' }); await settle(p);
    await p.screenshot({ path: path.join(dir, `${n}.png`), fullPage: true });
    if (vp === 'mobile') await p.screenshot({ path: path.join(dir, `${n}-foerste-skaerm.png`) });
  }
}
await b.close();
const w = await webkit.launch();
const wp = await (await w.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
fs.mkdirSync(path.join(out, 'mobile-webkit'), { recursive: true });
for (const [n, u] of [pages[0], pages[5]]) { await wp.goto(origin + u); await settle(wp); await wp.screenshot({ path: path.join(out, 'mobile-webkit', `${n}.png`), fullPage: true }); }
await w.close();
console.log('done');

// Targeted test after build:release. Uses Chromium; CHROME_PATH can select a local executable.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { tagKey } from '../src/lib/search.mjs';

const base = process.env.BASE || '/min-lille-kogebog/';
const raw = JSON.parse(fs.readFileSync('data/recipes.json', 'utf8'));
const recipes = (Array.isArray(raw) ? raw : raw.recipes).filter(r => r.status === 'VERIFIED');
const root = path.resolve('dist');
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.webp':'image/webp', '.png':'image/png', '.woff2':'font/woff2' };
const server = http.createServer((req,res) => {
  const p = decodeURIComponent(new URL(req.url,'http://local').pathname);
  if (!p.startsWith(base)) { res.writeHead(404); return res.end(); }
  let f = path.resolve(root, '.' + p.slice(base.length-1));
  if (!f.startsWith(root + path.sep) && f !== root) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f,'index.html');
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, {'Content-Type': types[path.extname(f)] || 'application/octet-stream'});
  res.end(fs.readFileSync(f));
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url = 'http://127.0.0.1:' + server.address().port + base;
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath:process.env.CHROME_PATH, args:['--no-sandbox'] } : { channel:'chrome' });
const errors = [];
try {
  for (const viewport of [{ width:390, height:844 }, { width:1280, height:900 }]) {
    const page = await browser.newPage({ viewport, locale:'da-DK' });
    page.on('pageerror', e => errors.push(String(e)));
    const visible = () => page.locator('#results .card:not([hidden])').count();
    const cardSlugs = () => page.locator('#results .card:not([hidden])').evaluateAll(cs => cs.map(c=>c.dataset.cardSlug));
    const reset = () => page.locator('#clear-filters').click();
    const search = q => page.locator('#q').fill(q);
    await page.goto(url + 'opskrifter/');
    await page.locator('#q').waitFor();
    assert.equal(await visible(), recipes.length);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth+1), 'viewport overflow');
    await search('flæskesteg'); const exact = await cardSlugs();
    assert.ok(exact.length > 0);
    await search('flaeskesteg'); assert.deepEqual(await cardSlugs(), exact);
    await search('flæskestg'); assert.deepEqual(await cardSlugs(), exact);
    assert.equal(await page.locator('#match-note').isVisible(), true);
    await search('zzqxv'); assert.equal(await visible(),0); assert.equal(await page.locator('#empty').isVisible(),true);
    await reset();
    await page.locator('#tag-q').fill('æble');
    const chosen = page.locator('button[data-tag="aebler"]');
    assert.equal(await chosen.isVisible(),true);
    await chosen.click();
    const a = recipes.filter(r => r.tags.map(tagKey).includes('aebler'));
    assert.equal(await visible(),a.length);
    assert.ok((await cardSlugs()).every(s => a.some(r=>r.slug===s)));
    await page.locator('#tag-q').fill('jul');
    await page.locator('button[data-tag="jul"]').click();
    const both = a.filter(r=>r.tags.map(tagKey).includes('jul'));
    assert.equal(await visible(),both.length);
    assert.equal(await page.locator('button[data-tag="aebler"]').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('button[data-tag="jul"]').getAttribute('aria-pressed'),'true');
    await page.reload(); assert.equal(await visible(),both.length);
    await page.locator('button[data-prov="ORIGINAL_SAVED_RECIPE"]').click();
    assert.equal(await visible(),both.filter(r=>r.provenance==='ORIGINAL_SAVED_RECIPE').length);
    await reset();
    await page.locator('button[data-cat="Aftensmad"]').click();
    assert.equal(await visible(),recipes.filter(r=>r.category==='Aftensmad').length);
    await page.locator('#tag-q').fill('kylling');
    await page.locator('button[data-tag="kylling"]').click();
    const combo = recipes.filter(r=>r.category==='Aftensmad' && r.tags.map(tagKey).includes('kylling'));
    assert.equal(await visible(),combo.length);
    await search('pasta');
    assert.ok(await visible() > 0 && await visible() < combo.length);
    await reset(); assert.equal(await visible(),recipes.length);
    // Clicking an actual recipe tag navigates back to its exact facet.
    await page.goto(url + 'opskrift/' + a[0].slug + '/');
    await page.locator('.recipe-tags a[href*="tag=aebler"]').click();
    await page.locator('button[data-tag="aebler"][aria-pressed="true"]').waitFor();
    assert.equal(await visible(),a.length);
    assert.equal(await page.locator('button[data-tag="aebler"]').getAttribute('aria-pressed'),'true');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth+1), 'filtered viewport overflow');
    await page.close();
    console.log('Search, URL, tag combinations, category, provenance, reset and overflow passed:', viewport.width);
  }
  assert.deepEqual(errors,[]);
} finally { await browser.close(); server.close(); }

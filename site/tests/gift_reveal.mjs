// Christmas gift reveal tests and screenshot sequence (requires a PUBLIC_JUL_PREVIEW=1 build served at ORIGIN).
// Usage: node tests/gift_reveal.mjs <origin> [shotsDir]
import fs from 'node:fs';
import path from 'node:path';
import { chromium, webkit } from 'playwright-core';

const [origin = 'http://127.0.0.1:4399/', shots] = process.argv.slice(2);
if (shots) fs.mkdirSync(shots, { recursive: true });
let failures = 0;
const ok = (m) => console.log('ok  ', m);
const fail = (m) => { failures++; console.error('FAIL', m); };
const visible = (p) => p.evaluate(() => { const e = document.getElementById('julegave'); return !!e && !e.hidden; });
const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'da-DK' };

for (const [engineName, engine, opts] of [['chrome', chromium, { channel: 'chrome' }], ['webkit', webkit, {}]]) {
  const browser = await engine.launch(opts);
  const ctx = await browser.newContext(phone);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const press = (loc) => (engineName === 'webkit' ? loc.tap() : loc.click());

  // Date boundaries
  for (const [d, expect] of [['2026-12-23', false], ['2026-12-24', true], ['2026-12-25', true], ['2026-12-26', false]]) {
    await page.goto(`${origin}?jul-dato=${d}`, { waitUntil: 'load' });
    const v = await visible(page);
    if (v !== expect) fail(`${engineName} ${d}: overlay ${v}, expected ${expect}`); else ok(`${engineName} ${d}: overlay ${v ? 'shown' : 'not shown'}`);
  }
  // Full sequence on the 24th
  await page.goto(`${origin}?jul-dato=2026-12-24`, { waitUntil: 'load' });
  if (shots && engineName === 'chrome') await page.screenshot({ path: path.join(shots, 'A-gaven.png') });
  const focusedA = await page.evaluate(() => document.activeElement?.textContent?.trim());
  if (focusedA !== 'Åbn din julegave') fail(`${engineName} initial focus: ${focusedA}`); else ok(`${engineName} focus on "Åbn din julegave"`);
  await press(page.locator('.jg-actions-a .jg-primary'));
  await page.waitForTimeout(700);
  if (shots && engineName === 'chrome') await page.screenshot({ path: path.join(shots, 'B-udpakning.png') });
  await page.waitForTimeout(1600);
  if (shots && engineName === 'chrome') await page.screenshot({ path: path.join(shots, 'C-kogebogen.png') });
  await page.waitForTimeout(1400);
  const enterVisible = await page.isVisible('[data-jg="enter"]');
  if (!enterVisible) fail(`${engineName} enter button not visible`); else ok(`${engineName} reveal reaches "Åbn min kogebog" within ~3.7 s`);
  const count = await page.textContent('.jg-count');
  if (!/^\d+ opskrifter/.test(count || '')) fail(`${engineName} recipe count text`); else ok(`${engineName} count: ${count}`);
  if (shots && engineName === 'chrome') await page.screenshot({ path: path.join(shots, 'D-aabn-kogebogen.png') });
  await press(page.locator('[data-jg="enter"]'));
  await page.waitForTimeout(700);
  if (await visible(page)) fail(`${engineName} overlay still visible after enter`); else ok(`${engineName} homepage after "Åbn min kogebog"`);
  const focusAfter = await page.evaluate(() => document.activeElement?.id);
  if (focusAfter !== 'q') fail(`${engineName} focus after close: ${focusAfter}`); else ok(`${engineName} focus moved to search`);
  const scrollable = await page.evaluate(() => !document.documentElement.classList.contains('jg-lock'));
  if (!scrollable) fail(`${engineName} page still scroll-locked`); else ok(`${engineName} scroll lock released`);
  if (shots && engineName === 'chrome') await page.screenshot({ path: path.join(shots, 'E-forsiden.png') });
  // Replay entry during the period
  if (!(await page.isVisible('#jg-replay'))) fail(`${engineName} replay button missing`); else ok(`${engineName} replay entry visible`);
  // Internal navigation must not trigger
  await page.goto(`${origin}opskrifter/?jul-dato=2026-12-24`);
  await page.evaluate((o) => { const a = document.createElement('a'); a.href = o + '?jul-dato=2026-12-24'; a.id = 'x'; a.textContent = 'x'; document.body.appendChild(a); }, origin);
  await Promise.all([page.waitForNavigation(), page.click('#x')]);
  if (await visible(page)) fail(`${engineName} overlay on internal navigation`); else ok(`${engineName} no overlay on internal navigation`);
  // Direct recipe link never interrupted
  const data = JSON.parse(fs.readFileSync('data/recipes.json', 'utf8')).recipes;
  await page.goto(`${origin}opskrift/${data[0].slug}/?jul-dato=2026-12-24`);
  if (await page.$('#julegave')) fail(`${engineName} overlay markup on recipe page`); else ok(`${engineName} direct recipe link not interrupted`);
  // Skip and Escape
  await page.goto(`${origin}?jul-dato=2026-12-25`);
  await press(page.locator('[data-jg="skip"]'));
  await page.waitForTimeout(700);
  if (await visible(page)) fail(`${engineName} skip`); else ok(`${engineName} "Gå direkte til kogebogen" works`);
  if (engineName === 'chrome') {
    await page.goto(`${origin}?jul-dato=2026-12-25`);
    await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
    const inside = await page.evaluate(() => document.getElementById('julegave').contains(document.activeElement));
    if (!inside) fail('focus trap'); else ok('keyboard focus stays inside the dialog');
    await page.keyboard.press('Escape'); await page.waitForTimeout(700);
    if (await visible(page)) fail('Escape'); else ok('Escape closes');
    await page.goto(`${origin}?jul-dato=2026-12-24`);
    await page.keyboard.press('Enter'); await page.waitForTimeout(3300);
    if (!(await page.isVisible('[data-jg="enter"]'))) fail('Enter key opens gift'); else ok('Enter on focused button opens the gift');
  }
  // Landscape
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto(`${origin}?jul-dato=2026-12-24`);
  const fits = await page.evaluate(() => { const b = document.querySelector('.jg-actions-a .jg-primary').getBoundingClientRect(); return b.bottom <= innerHeight && b.top >= 0; });
  if (!fits) fail(`${engineName} landscape: primary button off-screen`); else ok(`${engineName} landscape: primary button visible`);
  if (shots && engineName === 'webkit') await page.screenshot({ path: path.join(shots, 'F-liggende-webkit.png') });
  await press(page.locator('.jg-actions-a .jg-primary'));
  await page.waitForTimeout(3400);
  const fitsEnter = await page.evaluate(() => { const b = document.querySelector('[data-jg="enter"]').getBoundingClientRect(); return b.bottom <= innerHeight + 1; });
  if (!fitsEnter) fail(`${engineName} landscape: enter button off-screen`); else ok(`${engineName} landscape: enter button reachable`);
  if (shots && engineName === 'webkit') await page.screenshot({ path: path.join(shots, 'G-liggende-aabnet-webkit.png') });
  if (errors.length) fail(`${engineName} page errors: ${errors.slice(0, 3).join(' | ')}`);
  await browser.close();
}
// Reduced motion
{
  const b = await chromium.launch({ channel: 'chrome' });
  const ctx = await b.newContext({ ...phone, reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  await p.goto(`${origin}?jul-dato=2026-12-24`);
  const snow = await p.evaluate(() => getComputedStyle(document.querySelector('.jg-snow')).display);
  await p.click('.jg-actions-a .jg-primary'); await p.waitForTimeout(600);
  const ready = await p.isVisible('[data-jg="enter"]');
  if (snow !== 'none' || !ready) fail(`reduced motion: snow=${snow} ready=${ready}`); else ok('reduced motion: no snow/sparkles, reveal within 0.6 s');
  if (shots) await p.screenshot({ path: path.join(shots, 'H-reduceret-bevaegelse.png') });
  // JavaScript disabled
  const ctx2 = await b.newContext({ ...phone, javaScriptEnabled: false });
  const p2 = await ctx2.newPage();
  await p2.goto(`${origin}?jul-dato=2026-12-24`);
  const hiddenNoJs = await p2.evaluate(() => document.getElementById('julegave').hidden);
  const searchOk = await p2.isVisible('#q');
  if (!hiddenNoJs || !searchOk) fail('no-JS fallback'); else ok('JavaScript disabled: no overlay, homepage usable');
  await b.close();
}
console.log(failures ? `${failures} FAILURES` : 'ALL GIFT REVEAL TESTS PASSED');
process.exit(failures ? 1 : 0);

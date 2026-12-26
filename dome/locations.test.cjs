// Run node --test dome/locations.test.cjs with Playwright and local Chrome.
// Defaults to the offline viewer. OBS_SITE can point to the loopback staging server.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const address = process.env.OBS_SITE || pathToFileURL(path.resolve(__dirname, 'index.html')).href;
if (process.env.OBS_SITE) assert.equal(new URL(address).hostname, '127.0.0.1');
const compact = process.env.OBS_PHONE === '1',
  cpu = process.env.OBS_CANVAS === '1';
const source = fs.readFileSync(path.resolve(__dirname, 'horizons/index.js'), 'utf8');
const terrain = JSON.parse(source.split('horizonIndex=')[1].replace(/;\s*$/, ''));
const viewToStation = {
  skirling: '66',
  blackbird: '55',
  winterfell: '54',
  walltop: '62',
  northwatch: '62',
  kingsTower: '62',
  wildwood: '62',
  oldtown: '26',
  oldbridge: '26',
  sunspear: 'sunspear',
  sunterrace: 'sunspear',
  riverrun: '40',
  road: '39',
  standfast: '34',
  dragonstone: '35',
  castleyard: '35',
  cressen: '35',
  shandystone: '23',
};
const stories = {
  dunk: 'standfast',
  jon: 'kingsTower',
  morning: 'wildwood',
  jaime: 'road',
  davos: 'dragonstone',
  arianne: 'shandystone',
  thief: 'skirling',
  crown: 'road',
  smuggler: 'dragonstone',
  stallion: 'kingsTower',
  queenmaker: 'shandystone',
  sam: 'blackbird',
  passage: 'wildwood',
};
test('Eighteen horizons, linked solar clocks and thirteen book and orbit readings', async (t) => {
  assert.deepEqual(Object.keys(terrain).sort(), Object.keys(viewToStation).sort());
  assert.equal(new Set(Object.values(viewToStation)).size, 11);
  const browser = await chromium.launch({ channel: process.env.SKY_BROWSER || 'chrome', headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage({
    viewport: compact ? { width: 390, height: 844 } : { width: 1366, height: 768 },
    isMobile: compact,
    hasTouch: compact,
    reducedMotion: 'reduce',
  });
  if (cpu)
    await page.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (t, ...opts) {
        return t === 'webgl2' ? null : get.call(this, t, ...opts);
      };
    });
  page.setDefaultTimeout(12000);
  const loaded = new Set();
  page.on('response', (r) => {
    const src = new URL(r.url());
    if (r.status() >= 400) errors.push('HTTP ' + r.status() + ' ' + src.pathname);
    if (src.pathname.startsWith('/horizons/') && src.pathname.endsWith('.webp'))
      loaded.add(src.pathname.split('/').pop());
  });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('requestfailed', (r) => errors.push(r.url() + ' ' + r.failure()?.errorText));
  const el = (q) => page.locator(q);
  const site = el('[data-choice=site]'),
    clock = el('output');
  const read = async () => [
    await clock.innerText(),
    await el('#wn-clock').inputValue(),
    await el('#wn-clock').getAttribute('max'),
  ];
  const jump = async (hash, key, look) => {
    await page.goto(address + '#' + hash);
    await page.waitForFunction(
      ([key, look, hash]) =>
        document.querySelector('[data-choice=site]').value === key &&
        document.querySelector('[data-perch]').value === look &&
        (['jaime', 'crown'].includes(hash)
          ? document.querySelector('[data-choice=face]').value === 'zenith'
          : observatoryHorizon.ready(look)),
      [key, look, hash],
    );
  };
  await page.goto(address);
  assert.match((await read())[0], /21:51/);
  await site.selectOption('26');
  assert.match((await read())[0], /21:19/);
  await site.selectOption('sunspear');
  assert.match((await read())[0], /22:35/);
  await el('[data-link-time]').uncheck();
  await el('[data-geography]').click();
  await el('[data-geo-lat]').fill('41.5');
  await el('[data-geo-lon]').fill('-6');
  await el('[data-geo-dialog] button[type=submit]').click();
  assert.match(await el('[data-coordinates]').innerText(), /41.5°N.*6°W/);
  assert.equal(await el('[data-link-time]').isChecked(), true);
  assert.equal(await el('[data-perch]').inputValue(), 'sunspear');
  await el('[data-geography]').click();
  await el('[data-geo-reset]').click();
  if (await el('[data-geo-dialog]').isVisible()) await el('[data-geo-dialog] button[type=submit]').click();
  assert.match(await el('[data-coordinates]').innerText(), /23.5°N.*19°E/);
  let count = 0;
  for (const [name, key] of Object.entries(viewToStation)) {
    await jump(name, key, name);
    const labels = await el('[data-land-options] option').allTextContents();
    assert.deepEqual(
      labels,
      terrain[name].spots.map((s) => s[0]),
    );
    assert.equal(new Set(labels).size, labels.length);
    const info = terrain[name];
    assert.equal(info.ceiling, 90);
    assert.ok(info.highest > 0 && info.highest <= 90);
    assert.ok(info.spots.flatMap((s) => s.slice(1)).every(Number.isFinite));
    const look = el('[data-choice=face]');
    for (let i = 0; i < labels.length; i++) {
      await look.selectOption('land-' + i);
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      );
      assert.equal(await look.inputValue(), 'land-' + i);
      assert.equal(await page.evaluate(() => observatoryHorizon.failed.size), 0);
    }
    count += labels.length;
  }
  assert.equal(count, 71);
  for (const [key, perch] of Object.entries(stories)) {
    await jump(key, key, perch);
    const [label, a, b] = await read();
    assert(+a >= 0 && +a <= +b);
    // The tight zenith crop on phones puts even the tree line outside
    // the frame. Require the correct texture once it can actually appear.
    await el('[data-choice=face]').selectOption('outlook');
    await page.waitForFunction((k) => observatoryHorizon.ready(k), perch);
    assert.deepEqual(await page.evaluate(() => [...observatoryHorizon.failed]), []);
    console.log(key, perch, label, a, b);
  }
  const engine = await page.evaluate(() => observatoryHorizon.engine());
  if (cpu) assert.equal(engine, 'Canvas');
  if (process.env.OBS_SITE) {
    const files = Object.keys(viewToStation).map(
      (n) => n + (compact || engine === 'Canvas' ? '-mobile' : '') + '.webp',
    );
    assert.deepEqual([...loaded].sort(), files.sort());
    // The full study links to its guide. The visitor edition links to the film.
    assert.equal(await el('a.project-link[href="guide/study.html"]').count(), 1);
    const visitor = await page.request.get(new URL('/', address).href);
    assert.ok(visitor.ok());
    assert.match(await visitor.text(), /href="\/reveal\/"/);
    const film = await page.request.get(new URL('/reveal/', address).href);
    assert.ok(film.ok());
    assert.match(await film.text(), /the-same-stars\.mp4/);
  }
  console.log(
    engine,
    compact ? 'phone' : 'desktop',
    count,
    'landmark selections',
    loaded.size,
    'served panoramas',
  );
  assert.deepEqual(errors, []);
});

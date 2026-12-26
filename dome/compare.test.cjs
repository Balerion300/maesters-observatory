// Run from the checkout, or set OBS_VISITOR to a staged loopback visitor.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const hosted = process.env.OBS_VISITOR;
const visitor = new URL(hosted || pathToFileURL(path.join(__dirname, 'visitor.html')));
if (hosted) assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(visitor.hostname));
const guide = hosted ? 'guide/' : 'guide/reader.html';
const study = hosted ? 'study.html' : 'index.html';
const url = (path) => new URL(path, visitor).href;

// Plate, guide slug, distinct lines, common guide lines, common Stellarium lines.
const drawings = [
  ['ice', 'ice-dragon', 9, 7, 7],
  ['rider', 'rider', 10, 7, 7],
  ['ship', 'galley', 9, 5, 5],
  ['swan', 'swan', 7, 5, 5],
  ['crown', 'crown', 6, 6, 6],
  ['cradle', 'cradle', 6, 6, 6],
  ['high-crown', 'high-crown', 8, 6, 6],
  ['hanging-cradle', 'hanging-cradle', 8, 6, 6],
  ['stallion', 'stallion', 7, 6, 4],
  ['lord', 'horned-lord', 6, 5, 3],
  ['maid', 'moonmaid', 7, 4, 2],
  ['ghost', 'ghost', 5, 0, 0],
  ['cat', 'shadowcat', 11, 4, 4],
  ['sword', 'sword', 6, 0, 0],
  ['lantern', 'lantern', 4, 1, 1],
  ['sow', 'sow', 8, 1, 0],
];
test('The guide and artist templates trace exactly the same stars as each drawing in the model', () => {
  const fs = require('node:fs');
  const read = (file, marker) => JSON.parse(fs.readFileSync(path.join(__dirname, file), 'utf8')
    .split(marker)[1].trim().replace(/;$/, ''));
  const fields = read('guide/charts.js', 'const chartFields = ');
  const kit = read('../artists/charts.js', 'const charts = ');
  const model = require('../model/constellations.json');
  const pins = require('../model/illustrations.json');
  const seen = new Set();
  for (const [family, parent] of Object.entries(fields)) {
    const group = model[family === 'high' ? 'crown' : family];
    for (const [id, , labels] of parent.plates) {
      seen.add(id);
      const chart = parent.variants?.[id] || parent;
      const drawing = group.variants?.[id] || group;
      const stars = group.stars.map(s => s.hip);
      if (family === 'high') stars.push(76307);
      assert.equal(pins[id].length, stars.length, id);
      stars.push(...(drawing.extraStars || []).map(s => s.hip));
      assert.deepEqual(chart.labels.map(v => v[2]), stars, id);
      assert.deepEqual(kit[id].marks.map(v => Number(v[4])), stars, id);
      assert.deepEqual(kit[id].marks.map(v => v[2]), labels, id);
      assert.deepEqual(chart.west, drawing.lines, id);
      assert.deepEqual(kit[id].lines, drawing.lines, id);
      assert.deepEqual(new Set(drawing.lines.flat()), new Set(stars.keys()), id);
    }
  }
  assert.deepEqual(seen, new Set(drawings.map(d => d[0])));
  assert.deepEqual(kit.maid.lines, [[2,3,6,0],[6,1,4,5,6]]);
  for (const id of ['ice','rider'])
    assert.deepEqual(kit[id].lines[0].slice(-8), [0,1,2,3,4,5,6,3]);
  assert.deepEqual(kit.stallion.marks.map(m => m[4]), kit.lord.marks.map(m => m[4]));
  assert.notDeepEqual(kit.stallion.lines, kit.lord.lines);
});
async function start(t, width = 1366) {
  const browser = await chromium.launch({ channel: process.env.SKY_BROWSER || 'chrome', headless: true });
  t.after(() => browser.close());
  const p = await browser.newPage({
    viewport: { width, height: 820 },
    reducedMotion: 'reduce',
    hasTouch: width < 600,
  });
  const errors = [];
  p.setDefaultTimeout(9000);
  p.on('pageerror', (err) => errors.push(err.message));
  p.on('requestfailed', (r) => {
    if (r.failure()?.errorText !== 'net::ERR_ABORTED') errors.push(r.url());
  });
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  t.after(() => assert.deepEqual(errors, []));
  return p;
}

test('Both guide charts, all drawings and star identities agree with the comparisons', async (t) => {
  const p = await start(t);
  const loaded = new Set();
  p.on('response', (r) => {
    if (r.ok()) loaded.add(r.url());
  });
  await p.goto(url('guide/compare.html#all'));
  await p.waitForFunction(() => document.querySelector('#all').getBoundingClientRect().top < 80);
  assert.equal(await p.locator('#ledger tbody a').count(), drawings.length);
  assert.equal(await p.locator('#drawing option').count(), drawings.length);
  await p.locator('#ledger a[href="#sword"]').click();
  assert.equal(await p.inputValue('#drawing'), 'sword');
  const catalogue = new Set();
  let assignments = 0;
  for (const [plate, slug, n, g, m] of drawings) {
    await p.selectOption('#drawing', plate);
    assert.equal(new URL(p.url()).hash, '#' + slug);
    assert.equal(await p.locator('#index button.selected').getAttribute('data-art'), plate);
    assert.equal(await p.textContent('#index button.selected strong'),await p.textContent('#westTitle'));
    assert.equal(await p.locator('#openGuide').evaluate((a) => a.href), url(guide + '#' + slug));
    assert.ok((await p.textContent('#books')).trim(), slug);
    assert.equal(await p.locator('#pairs .pairRow:not(.top)').count(), n);
    assert.equal(await p.locator('#pairs .yes:nth-child(3)').count(), g);
    assert.equal(await p.locator('#pairs .yes:nth-child(4)').count(), m);
    assert.equal(await p.textContent('#fraction'), g + ' / ' + n);
    await p.click('#modern');
    assert.equal(await p.textContent('#fraction'), m + ' / ' + n);
    await p.click('#guide');
    const labels = await p.evaluate(() => {
      const s = document.querySelector('#star');
      return Array.from(s.options, (o) => {
        s.value = o.value;
        s.dispatchEvent(new Event('change'));
        return [
          o.value,
          o.textContent.startsWith('HIP ') ? o.textContent : document.querySelector('#identifier').textContent,
          document.querySelector('#part').textContent,
        ];
      });
    });
    for (const [value, name, role] of labels) {
      assert.ok(role.trim(), slug);
      if (value === 'cluster') {
        assert.match(name, /Perseus/);
        continue;
      }
      assert.match(name, /HIP (\d+)$/);
      catalogue.add(name.split('HIP ')[1]);
      assignments++;
    }
    const image = url('guide/figures/' + plate + '.webp');
    if (!loaded.has(image)) await p.waitForResponse(image);
    assert.equal(await p.locator('#missing').isVisible(), false);
  }
  assert.equal(catalogue.size, 87);
  assert.equal(assignments, 124);
  await p.locator('.pairs summary').click();
  const first = p.locator('#pairs button').first();
  const name = await first.textContent();
  await first.click();
  assert.equal(await p.locator('#star option:checked').textContent(), name);
  await p.selectOption('#drawing', 'ice');
  await p.selectOption('#star', '8');
  assert.match(await p.textContent('#star option:checked'), /89937/);
  await p.selectOption('#drawing', 'rider');
  assert.match(await p.textContent('#identifier'), /11767/);
  await p.selectOption('#star', '7');
  await p.selectOption('#drawing', 'ice');
  assert.match(await p.textContent('#star option:checked'), /90647/);
  await p.locator('#ledger a[href="#horned-lord"]').click();
  assert.equal(await p.inputValue('#drawing'), 'lord');
  assert.equal(await p.textContent('#fraction'), '5 / 6');
  await p.click('#back');
  assert.equal(await p.inputValue('#drawing'), 'stallion');
  await p.click('#forward');
  assert.equal(await p.inputValue('#drawing'), 'lord');
});

test('Guide links preserve drawing, selected star and the hidden artwork setting', async (t) => {
  const p = await start(t, 390);
  for (const entry of [guide, hosted ? 'guide/study.html' : 'guide/index.html']) {
    await p.goto(url(entry + '#moonmaid'));
    await p.locator('#register summary').click();
    await p.locator('[data-star-list] button[data-pin="0"]').click();
    const link = p.locator('[data-compare-chart]');
    assert.equal(await link.getAttribute('href'), 'compare.html?hip=65474#moonmaid');
    await p.uncheck('[data-layer=drawing]');
    const requests = [];
    const track = (r) => {
      if (r.url().includes('/figures/')) requests.push(r.url());
    };
    p.on('request', track);
    await link.click();
    await p.waitForURL('**/compare.html?hip=65474&art=off#moonmaid');
    assert.match(await p.textContent('#identifier'), /HIP 65474/);
    assert.equal(await p.isChecked('#art'), false);
    if (hosted) {
      await p.selectOption('#star', '1');
      const chosen = await p.textContent('#identifier');
      await p.reload();
      assert.equal(await p.textContent('#identifier'), chosen);
      assert.equal(await p.isChecked('#art'), false);
    }
    for (const key of ['overlap', 'borders', 'match']) await p.check('#' + key);
    await p.selectOption('#drawing', 'lord');
    assert.deepEqual(requests, []);
    p.off('request', track);
    await p.check('#art');
    await p.locator('#variants button').first().click();
    assert.equal(await p.inputValue('#drawing'), 'stallion');
    for (const width of [320, 375, 430, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 820 });
      assert.ok(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        String(width),
      );
    }
    await p.setViewportSize({ width: 390, height: 820 });
  }
});

test('The dome follows a story, tradition or study plate and omits the link in free sky', async (t) => {
  const p = await start(t, 390);
  const link = p.locator('[data-compare-figure]');
  await p.goto(visitor.href);
  assert.equal(await link.isVisible(), false);
  await p.click('[data-open-sky]');
  await p.selectOption('[data-choice=face]', 'horse');
  assert.equal(await link.getAttribute('href'), 'guide/compare.html#stallion');
  await p.click('[data-open-sky]');
  await p.selectOption('[data-choice=culture]', '1');
  await p.keyboard.press('Escape');
  assert.equal(await link.getAttribute('href'), 'guide/compare.html#horned-lord');
  await p.click('header [data-open-art]');
  await p.check('#illustrations input[value=none]');
  await p.keyboard.press('Escape');
  assert.equal(await link.getAttribute('href'), 'guide/compare.html?art=off#horned-lord');
  assert.equal(await p.getAttribute('[data-compare-all]', 'href'), 'guide/compare.html?art=off#all');
  await p.click('header [data-open-art]');
  await p.check('#illustrations input[value=original]');
  await p.keyboard.press('Escape');
  await p.goto(visitor.href + '#skirling/jon');
  await p.waitForFunction(() => document.querySelector('[data-compare-figure]').hash === '#moonmaid');
  const [tab] = await Promise.all([p.context().waitForEvent('page'), link.click()]);
  await tab.waitForSelector('#star option', { state: 'attached' });
  assert.equal(await tab.inputValue('#drawing'), 'maid');
  assert.equal(await tab.evaluate(() => window.opener), null);
  await tab.close();
  await p.goto(url(study + '#figure-high-crown'));
  assert.equal(await link.getAttribute('href'), 'guide/compare.html#high-crown');
});

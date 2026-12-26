// Run node --test dome/guide.test.cjs for the file edition. Set OBS_SITE to
// the loopback staging server to exercise the exact private edition.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const address = process.env.OBS_SITE || pathToFileURL(path.resolve(__dirname, 'index.html')).href;
const guide = new URL(process.env.OBS_SITE ? 'guide/study.html' : 'guide/index.html', address).href;
if (process.env.OBS_SITE) assert.equal(new URL(guide).hostname, '127.0.0.1');
const groupKeys = {
  cat: 'cat',
  sword: 'sword',
  lantern: 'lantern',
  sow: 'sow',
  ghost: 'ghost',
  maid: 'maid',
  stallion: 'horse',
  lord: 'horse',
  ice: 'ice',
  rider: 'ice',
  ship: 'ship',
  swan: 'swan',
  crown: 'crown',
  cradle: 'crown',
  'high-crown': 'crown',
  'hanging-cradle': 'crown',
};
const verses = ['thief', 'arianne', 'eclipse'];
test('Westeros.org star guide, sources, figures and dome links', { timeout: 150000 }, async (t) => {
  const browser = await chromium.launch({ channel: process.env.SKY_BROWSER || 'chrome', headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1380, height: 940 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(5800);
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('response', (x) => {
    if (x.status() >= 400) errors.push(x.url() + ' ' + x.status());
  });
  page.on('requestfailed', (q) => {
    if (!q.failure()?.errorText?.includes('ABORTED')) errors.push(q.url());
  });
  const read = async (route = '') => {
    await page.goto(guide + route);
    await page.locator('.enhanced').waitFor();
  };
  const alignment = async () =>
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
    );
  await read();
  assert.match(await page.title(), /Westeros\.org/);
  const evidence = await page.evaluate(() => {
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
    const notes = [...document.querySelectorAll('.citations li')];
    const references = [...document.querySelectorAll('.ref')];
    const links = [...document.querySelectorAll('a[href^="#"]')];
    const groups = Object.entries(chartFields)
      .filter(([k]) => k !== 'high')
      .map(([, d]) => d);
    return {
      duplicate: ids.filter((id, i) => ids.indexOf(id) !== i),
      unmatched: links.filter((a) => !ids.includes(a.hash.slice(1))).map((a) => a.href),
      mismatches: references
        .filter((a) => a.hash.slice(1) !== notes[+a.textContent - 1]?.id)
        .map((a) => a.outerHTML),
      uncited: notes.filter((n) => !references.some((a) => a.hash === '#' + n.id)).map((n) => n.id),
      stars: new Set(groups.flatMap(g => [g,...Object.values(g.variants||{})])
        .flatMap(g => g.labels.map(s => s[2]))).size,
      crossing: groups.filter((g) => g.regions.length > 1).length,
      same: groups.filter((g) => g.lines[0] === g.lines[1]).length,
      extras: chartFields.high.labels.at(-1)[2],
      pins: Object.values(chartFields)
        .flatMap((d) => d.plates)
        .reduce((n, v) => n + v[2].length, 0),
      eclipse: chartFields.maid.separations,
      days: chartFields.maid.red.length,
      inventory: [...document.querySelectorAll('[data-art]')].map((e) => [e.id, e.dataset.art]),
    };
  });
  const { inventory, ...info } = evidence;
  assert.deepEqual(info, {
    duplicate: [],
    unmatched: [],
    mismatches: [],
    uncited: [],
    stars: 86,
    crossing: 6,
    same: 1,
    extras: 76307,
    pins: 124,
    eclipse: [2, 2.2],
    days: 57,
  });
  assert.equal(inventory.length, 16);
  const sel = page.locator('#figure'),
    paper = page.locator('[data-chart=sky] canvas'),
    notes = page.locator('.page-text');
  await page.getByRole('button', { name: 'Next figure' }).click();
  assert.equal(await sel.inputValue(), 'sword');
  await page.getByRole('button', { name: 'Previous figure' }).click();
  assert.equal(await sel.inputValue(), 'shadowcat');
  await page.locator('#shadowcat .ref').click();
  const back = page.getByRole('link', { name: 'Back to the passage' });
  await back.waitFor();
  assert.equal(new URL(page.url()).hash, '#jon3');
  await back.click();
  assert.equal(new URL(page.url()).hash, '#shadowcat');
  await alignment();
  assert(await page.locator('#shadowcat .ref').evaluate((a) => a === document.activeElement));
  await page.locator('#register summary').click();
  let selected = 0;
  for (const [id, art] of inventory) {
    await sel.selectOption(id);
    assert(await page.locator('#' + id).isVisible(), id);
    assert.equal(new URL(await page.locator('#go-sky').evaluate((a) => a.href)).hash, '#figure-' + art);
    const count = await page.locator('[data-star-list] button').count();
    for (let i = 0; i < count; i++) {
      const b = page.locator('[data-star-list] button').nth(i);
      await b.evaluate((el) => el.click());
      assert.equal(await b.getAttribute('aria-pressed'), 'true');
      if ((await b.getAttribute('data-pin')) !== 'cloud') selected++;
    }
    await alignment();
    assert.equal(await page.locator('[data-chart=sky] .asset-warning').isVisible(), false);
    assert((await paper.getAttribute('aria-label')).length > 15);
  }
  assert.equal(selected, 124);
  await page.locator('#register summary').click();
  await sel.selectOption('shadowcat');
  const ch = page.locator('[data-layer]');
  for (let i = 0; i < 4; i++) {
    await ch.nth(i).uncheck();
    assert(!(await ch.nth(i).isChecked()));
  }
  for (let i = 0; i < 4; i++) await ch.nth(i).check();
  await page.locator('#passage').selectOption('thief');
  for (const n of [-28, -5, 0, 14, 28]) {
    await page.locator('#days').fill(String(n));
    const str = await page.locator('#offset').innerText();
    assert(str.includes(n === 0 ? 'Midpoint' : String(Math.abs(n))));
  }
  for (const name of verses) {
    await page.locator('#passage').selectOption(name);
    assert(await page.locator('#' + name).isVisible());
    assert.equal(await page.locator('#days').isVisible(), name === 'thief');
    await alignment();
    if (name === 'eclipse')
      assert.match(await page.locator('#wanderers canvas').getAttribute('aria-label'), /Eclipsed Moon/);
  }
  await read('#rider');
  await page.locator('#rider a[href="#ice-dragon"]').click();
  assert.equal(await sel.inputValue(), 'ice-dragon');
  await page.goBack();
  await page.waitForFunction(() => document.querySelector('#figure').value === 'rider');
  // One route per chapter, its two real dome captures and a separate,
  // interactive hypothesis about precession. Day length is local, angles
  // on the celestial sphere are independent of latitude.
  await read('#timeline');
  const links = await page
    .locator('.paired a, .night-ledger dt a, .reckoning a[href$="#crown"]')
    .evaluateAll((els) => els.map((a) => a.hash.slice(1)));
  assert.deepEqual(links, ['thief', 'morning', 'crown', 'stallion', 'smuggler', 'queenmaker', 'sam']);
  assert.deepEqual(
    await page
      .locator('.paired img, .pole-frame img')
      .evaluateAll((imgs) => imgs.map((im) => [im.naturalWidth, im.naturalHeight])),
    [
      [1120, 700],
      [1120, 700],
      [1260, 1260],
    ],
  );
  await read('#interval');
  const reports = () => page.locator('.moon-sequence [data-phase]').allTextContents();
  assert.deepEqual(await reports(), [
    '85.1% lit · 2.6° up, rising',
    '88.8% lit · 27.8° below',
    '89.2% lit · 12.1° below',
  ]);
  await page.locator('[data-start="77"]').click();
  assert.deepEqual(await reports(), [
    '19.0% lit · 2.1° below, falling',
    '10.7% lit · 22.1° up',
    '7.2% lit · 13.9° up',
  ]);
  await page.locator('.other-dates summary').click();
  assert.match(await page.locator('#shift-entries').innerText(), /49\.1% lit/);
  const study = await page.evaluate(() => {
    const input = document.getElementById('capture-day');
    return chapterIntervals.map((row) => {
      input.value = row[0];
      input.dispatchEvent(new Event('input'));
      const dates = [...document.querySelectorAll('[data-chapter-date]')].map((n) =>
        Number(n.textContent.split(' ')[1]),
      );
      return [
        dates[0],
        dates[1] - dates[0],
        dates[2] - dates[0],
        document.querySelectorAll('.moon-sequence path[d]').length,
        document.querySelector('#shift-entries dd:last-child').textContent.includes(row[11].toFixed(1) + '°'),
      ];
    });
  });
  assert.deepEqual(
    study,
    Array.from({ length: 19 }, (_, i) => [i + 62, 61, 63, 3, true]),
  );
  await read('#seasons');
  const values = () =>
    page.evaluate(() =>
      ['sun-hours', 'dark-hours', 'drift', 'eye-gap'].map((id) => document.getElementById(id).value),
    );
  assert.deepEqual(await values(), ['6h 14m', '17h 46m', '23.0°', '23.7°']);
  const pressDial = (n, v) => page.locator('[data-' + n + '="' + v + '"]').click();
  await pressDial('elapsed', 0);
  assert.deepEqual(await values(), ['6h 14m', '17h 46m', '0.0°', '0.7°']);
  await pressDial('elapsed', 182.625);
  assert.deepEqual(await values(), ['6h 14m', '17h 46m', '46.9°', '47.3°']);
  await page.locator('#measure-site').selectOption('23.5');
  assert.deepEqual(await values(), ['10h 47m', '13h 13m', '46.9°', '47.3°']);
  await pressDial('dec', 20);
  assert.deepEqual(await values(), ['13h 13m', '10h 47m', '46.9°', '47.3°']);
  await pressDial('elapsed', 365.25);
  await pressDial('dec', 0);
  assert.deepEqual(await values(), ['12h 00m', '12h 00m', '0.0°', '0.7°']);
  await page.locator('#declination').press('Home');
  await page.locator('#hold-days').press('Home');
  assert.equal(await page.locator('#sun-angle').textContent(), '23.44° south');
  assert.equal(await page.locator('#season-days').textContent(), '0 days');
  assert.equal(await page.locator('#north-now').getAttribute('transform'), 'translate(210 74)');
  await page.locator('.paired a').first().click();
  await page.locator('[data-dates]').waitFor();
  assert.equal(await page.locator('[data-date]').textContent(), '11 Sep · 0');
  await page.locator('[data-date]').click();
  await page.locator('#timeline').waitFor();
  assert.equal(new URL(page.url()).hash, '#timeline');
  await read('#eclipse');
  assert.equal(await page.locator('#passage').inputValue(), 'eclipse');
  for (const [w, h] of [
    [320, 568],
    [375, 800],
    [390, 844],
    [568, 320],
    [768, 1024],
    [844, 390],
    [980, 768],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    await alignment();
    const wrong = await page.evaluate(() => {
      const select = document.querySelector('#figure'),
        issues = [];
      for (const opt of select.options) {
        select.value = opt.value;
        select.dispatchEvent(new Event('change'));
        if (document.documentElement.scrollWidth > innerWidth + 1) issues.push(opt.value);
      }
      return issues;
    });
    assert.deepEqual(wrong, [], w + ' horizontal overflow');
  }
  // Test in a single document too: changing hashes must refresh both art and
  // chapter state, including the aliases used for the two higher crowns.
  await read('#shadowcat');
  await page.locator('#go-sky').click();
  await page.locator('#wsky-night-view').waitFor();
  for (const [id, art] of inventory) {
    await page.goto(address + '#figure-' + art);
    await page.waitForFunction(
      (key) => document.querySelector('[data-choice=face]').value === key,
      groupKeys[art],
    );
    await alignment();
    if (art === 'sow') {
      await page.waitForFunction(() => observatoryHorizon.ready('standfast'));
      await alignment();
      assert.equal(await page.locator('#wn-clock').inputValue(), '40');
    }
    assert.equal(await page.locator('[data-action=visible]').isVisible(), false, id + ' is obstructed');
    const free = ['rider', 'lord', 'cradle', 'hanging-cradle'].includes(art);
    assert.equal(await page.locator('[data-choice=culture]').inputValue(), free ? '1' : '0', id);
    assert.equal(
      await page.locator('[data-study=high]').isChecked(),
      ['high-crown', 'hanging-cradle'].includes(art),
      id,
    );
    await page.locator('[data-action=notes]').click();
    assert.equal(await notes.locator('[data-figure-guide]').evaluate((el) => el.hash), '#' + id);
    await page.locator('[data-action=close]').click();
  }
  await page.locator('[data-action=notes]').click();
  await notes.locator('[data-figure-guide]').click();
  await page.locator('.enhanced').waitFor();
  assert.equal(await sel.inputValue(), 'hanging-cradle');
  assert.deepEqual(errors, []);
  t.diagnostic(
    '16 book notes, 16 chart journeys, 124 star details, 19 chronologies, 8 viewport sizes and the precession dial',
  );
});

// Run with Node and Playwright. OBS_VISITOR may point to a staged loopback copy.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const address = process.env.OBS_VISITOR || pathToFileURL(path.resolve(__dirname, 'visitor.html')).href;
const remote = process.env.OBS_VISITOR !== undefined;
if (remote) assert.equal(new URL(address).hostname, '127.0.0.1');
const mobile = process.env.OBS_PHONE === '1', fallback = process.env.OBS_CANVAS === '1';

test('Place, perch, sky and clock work without the study edition', { timeout: 240000 }, async (t) => {
  const browser = await chromium.launch({ channel: process.env.SKY_BROWSER || 'chrome', headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 768 },
    isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(10500);
  if (fallback) await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...rest) {
      return type === 'webgl2' ? null : get.call(this, type, ...rest);
    };
  });
  const errors = [], loaded = new Set();
  page.on('pageerror', err => errors.push(err.stack.slice(0, 330)));
  page.on('requestfailed', r => {
    if (r.failure()?.errorText !== 'net::ERR_ABORTED') errors.push(r.url());
  });
  page.on('response', r => {
    const url = new URL(r.url());
    if (r.status() >= 400) errors.push(url.pathname + ' ' + r.status());
    if (url.protocol !== 'data:') loaded.add(url.pathname);
  });
  const find = s => page.locator(s);
  const tap = s => mobile ? find(s).tap() : find(s).click();
  const close = () => page.keyboard.press('Escape');
  const until = async key => {
    await page.waitForFunction(k => document.querySelector('[data-visitor]')?.dataset.lookout === k &&
      observatoryHorizon.ready(k) && document.querySelector('[data-loading]').hidden, key);
    assert.deepEqual(errors, []);
    if (remote) assert.equal(new URL(page.url()).hash, '#' + key);
  };
  const time = async minute => {
    await find('#wn-clock').evaluate((el, m) => {
      el.value = m;
      el.dispatchEvent(new Event('input'));
    }, minute);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())));
    assert.deepEqual(errors, []);
  };
  const coverage = async () => {
    const bad = await page.evaluate(() => {
      const shown = [...document.querySelectorAll('header button, footer button, footer select, footer input')].filter(n => n.getClientRects().length);
      return shown.filter(n => {
        const { top, bottom, left, right } = n.getBoundingClientRect();
        const point = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
        return top < -1 || left < -1 || right > innerWidth + 1 || bottom > innerHeight + 1 || !n.contains(point);
      }).map(n => n.outerHTML.slice(0, 90));
    });
    assert.deepEqual(bad, []);
  };
  await page.goto(address);
  await until('winterfell');
  await page.evaluate(() => document.fonts.ready);
  assert.match(await find('.brand').evaluate(e => getComputedStyle(e).fontFamily), /Uncial Antiqua/);
  assert(await page.evaluate(() => [...document.fonts].some(f => f.family.includes('Uncial Antiqua') && f.status === 'loaded')));
  assert(![...loaded].some(u => /Alegreya-Italic|\.mp4$/.test(u)), 'film assets loaded before the visitor chose the film');
  assert.equal(await find('output').innerText(), '00:00');
  assert.equal(await find('[data-year], [data-book], [data-length], [data-orbit], [data-wander-open], [data-geo], #wn-watches').count(), 0);
  assert.equal([...loaded].filter(uri => /\/(guide|reveal|lookouts)\//.test(uri)).length, 0);
  const firstPlates = [...loaded].filter(uri => uri.includes('/plates/'));
  assert(firstPlates.length < 16 && !firstPlates.some(p => /rider|cradle/.test(p)), 'opening downloaded other traditions');
  assert.equal(await find('[data-place]').count(), 11);
  const seen = new Set();
  let landmarks = 0;
  const keys = await find('[data-place]').evaluateAll(nodes => nodes.map(n => n.dataset.place));
  for (const key of keys) {
    await tap('[data-open-places]');
    await page.waitForFunction(() => [...document.querySelectorAll('[data-place] img')].every(i => i.complete && i.naturalWidth > 100));
    await tap('[data-place="' + key + '"]');
    assert.equal(await find('[data-choice="site"]').inputValue(), key);
    const perches = await find('[data-perch] option').evaluateAll(nodes => nodes.map(n => n.value));
    const multi = perches.length > 1;
    assert.equal(await find('[data-perch]').isVisible(), multi);
    for (const id of perches) {
      if (multi) await find('[data-perch]').selectOption(id);
      await until(id);
      assert(!seen.has(id));
      seen.add(id);
      await coverage();
      assert.equal(await find('[data-choice="face"]').inputValue(), 'outlook');
      await tap('[data-open-places]');
      const current = '[data-place][aria-pressed=true] img';
      assert.equal(await find(current).getAttribute('src'), 'lookouts/' + id + '.webp');
      await find(current).evaluate(img => img.decode());
      await close();
      for (const m of [0, 165, 490, 720, 360]) await time(m);
      await tap('[data-open-sky]');
      const targets = await find('[data-land-options] option').evaluateAll(nodes => nodes.map(n => n.value));
      for (const target of targets) {
        await find('[data-choice=face]').selectOption(target);
        assert.equal(await find('[data-sky-dialog]').isVisible(), false);
        landmarks++;
        await tap('[data-open-sky]');
      }
      await close();
      await tap('[data-return-site]');
      await until(id);
    }
  }
  assert.equal(seen.size, 18);
  assert.equal(landmarks, 71);
  for (const name of ['ice','ship','lantern'])
    assert([...loaded].some(p => p.includes('/plates/' + name + '.')), 'missing ' + name);
  for (const [w, h] of [[320,568],[568,320],[390,844],[844,390],[768,1024],[1280,720]]) {
    await page.setViewportSize({width:w,height:h});
    await coverage();
    await tap('[data-open-places]');
    assert(await find('[data-places-dialog]').evaluate(d => d.scrollWidth <= d.clientWidth + 1));
    await close();
    await tap('[data-open-sky]');
    assert(await find('[data-sky-dialog]').evaluate(d => d.scrollWidth <= d.clientWidth + 1));
    await close();
  }
  await tap('[data-open-places]');
  await tap('[data-place="35"]');
  await until('cressen');
  await tap('[data-open-sky]');
  await find('[data-choice=culture]').selectOption('1');
  await find('#wn-pins').uncheck();
  await find('#wn-art').fill('0');
  assert(await find('#wn-pins').isChecked());
  await find('#wn-pins').uncheck();
  assert.equal(await find('#wn-art').inputValue(),'0');
  await find('#wn-pins').check();
  await find('#wn-art').fill('80');
  assert(await find('#wn-pins').isChecked());
  await tap('[data-action=landmarks]');
  assert.equal(await find('[data-action=landmarks]').getAttribute('aria-pressed'), 'true');
  await find('[data-choice=culture]').selectOption('2');
  assert(await find('#wn-pins').isEnabled());
  assert.equal(await find('#wn-pins').isChecked(),false);
  await find('#wn-pins').check();
  await find('[data-choice=culture]').selectOption('0');
  await tap('[data-more]');
  assert(await find('[data-about]').isVisible());
  assert.match(await find('#about-title').evaluate(e => getComputedStyle(e).fontFamily), /Uncial Antiqua/);
  assert.equal(await page.getByRole('link', {name:'A sky for Westeros'}).getAttribute('href'),
    remote ? '/publication/research/index.html' : '../publication/research/index.html');
  await close();
  for (const key of ['w','b','l','g','t','v','ArrowUp','ArrowLeft','+','-','v']) await page.keyboard.press(key);
  await tap('[data-action=hide]');
  assert.equal(await find('[data-open-places]').isVisible(), false);
  await tap('[data-action=restore]');
  await tap('[data-action=play]');
  await page.waitForFunction(() => +document.querySelector('#wn-clock').value > 360);
  await tap('[data-action=play]');
  assert.equal(await find('[data-action=play]').getAttribute('aria-label'), 'Play the night');
  await time(360);
  await tap('[data-open-places]');
  await tap('[data-place="54"]');
  await until('winterfell');
  await page.mouse.move(640, 380);
  await page.mouse.down();
  await page.mouse.move(420, 230, { steps: 4 });
  await page.mouse.up();
  assert.equal(await find('[data-choice=face]').inputValue(), 'free');
  await tap('[data-return-site]');
  await until('winterfell');
  assert.deepEqual(errors, []);
  if (remote) {
    for (const id of ['oldbridge','kingsTower','sunterrace','wildwood']) {
      await page.goto(address + '#' + id);
      await until(id);
    }
    await page.reload();
    await until('wildwood');
    await page.goto(address + '#thief');
    await page.waitForURL(/#skirling\/jon$/);
    await page.waitForFunction(() => document.querySelector('[data-visitor]')?.dataset.story === 'jon' &&
      observatoryHorizon.ready('skirling'));
    assert.equal(await find('[data-study]').count(), 0);
  }
  assert.deepEqual(errors, []);
  t.diagnostic([remote ? 'served' : 'offline', mobile ? 'phone' : 'desktop', fallback ? 'CPU' : 'normal rendering',
    seen.size + ' lookouts', landmarks + ' landmarks', '6 viewports'].join(', '));
});

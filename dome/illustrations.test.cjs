// Exercise the visitor offline. Artist fixtures exist only in the browser's
// request handler and reuse the bundled PNGs without writing any files.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL, fileURLToPath } = require('node:url');
const { chromium } = require('playwright');
const address = pathToFileURL(path.join(__dirname, 'visitor.html')).href;
const open = 'header [data-open-art]', panel = '#illustrations';
const credit = '[data-artist-credit]';
const radio = id => panel + ' input[value="' + id + '"]';

async function visitor(t) {
  const b = await chromium.launch({channel: process.env.SKY_BROWSER || 'chrome', headless: true});
  t.after(() => b.close());
  const page = await b.newPage({viewport: {width:1366, height:768}, reducedMotion:'reduce'});
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  t.after(() => assert.deepEqual(errors, []));
  return page;
}

async function previewSets(p, sets) {
  const code = fs.readFileSync(path.join(__dirname, 'illustrations.js'), 'utf8');
  await p.route('**/illustrations.js*', r => r.fulfill({ contentType:'text/javascript',
    body:code.replace(/const guestIllustrations = \[[\s\S]*?\];/, 'const guestIllustrations = '+JSON.stringify(sets())+';') }));
  await p.route('**/plates/sets/**', r => {
    const id = r.request().url().split('/').pop();
    const file = r.request().url().includes('bad-size') ? 'ice.png' : id;
    return r.fulfill({path:path.join(__dirname, 'plates', file)});
  });
}

test('The illustration menu works offline, including on narrow screens and inside a story', async t => {
  const p = await visitor(t);
  await previewSets(p, () => []);
  const loc = s => p.locator(s);
  await p.goto(address + '#shandystone/arianne');
  await p.waitForFunction(() => observatoryHorizon.ready('shandystone') && document.querySelector('[data-story="arianne"]'));
  const state = () => p.evaluate(() => ['[data-choice=site]', '[data-choice=face]', '#wn-clock', '[data-choice=culture]']
    .map(s => document.querySelector(s).value));
  const before = await state();
  await loc('[data-open-sky]').click();
  await loc('#wn-art').fill('64');
  await loc('#wn-pins').uncheck();
  await loc('.art-picker').click();
  assert.equal(await loc(radio('original')).isChecked(), true);
  assert.equal(await loc(credit).isVisible(), false);
  assert.match(await loc('#credit-original').textContent(), /AI assistance/);
  const kit = await loc('.art-links [download]').evaluate(a => a.href);
  assert(fs.statSync(fileURLToPath(kit)).isFile());
  assert.match(await loc('.art-links a').last().getAttribute('href'), /CONTRIBUTING\.md#offering-a-new-constellation-drawing$/);
  await loc(radio('none')).check();
  assert.equal(await loc('#wn-art').inputValue(), '0');
  assert(await loc('#wn-pins').isChecked());
  await p.keyboard.press('Escape');
  assert(await loc('[data-sky-dialog]').isVisible());
  assert.equal(await loc('[data-current-set]').textContent(), 'No illustrations');
  await p.keyboard.press('Escape');
  await loc(open).click();
  await p.keyboard.press('ArrowUp');
  assert(await loc(radio('original')).isChecked());
  assert.equal(await loc('#wn-art').inputValue(), '64');
  assert.equal(await loc('#wn-pins').isChecked(), false);
  await loc(panel + ' [data-dismiss]').click();
  assert.deepEqual(await state(), before);
  await loc('[data-open-sky]').click();
  await loc('[data-choice=culture]').selectOption('2');
  await loc('.art-picker').click();
  assert.match(await loc('[data-art-message]').innerText(), /Southron or Free folk/);
  await p.keyboard.press('Escape');
  await p.keyboard.press('Escape');
  for (const [width, height] of [[320,568],[390,844],[568,320],[741,700]]) {
    await p.setViewportSize({width,height});
    assert(await loc('header button').evaluateAll(buttons => buttons.every(b => b.getBoundingClientRect().right <= innerWidth)));
    await loc(open).click();
    assert(await loc(panel).evaluate(d => d.scrollWidth === d.clientWidth && d.getBoundingClientRect().bottom <= innerHeight));
    await loc(panel + ' [data-dismiss]').click();
  }
});

test('Approved art takes precedence per figure, and only the artists shown get a byline', async t => {
  const p = await visitor(t);
  const loc = s => p.locator(s);
  const entries = [
    {id:'first', name:'First test set', artist:'Artist A', url:'https://artist.example/', plates:['lantern']},
    {id:'other', name:'Second test set', artist:'Artist B', plates:['ice', 'lantern']},
    {id:'bad-size', name:'Wrong dimensions', artist:'Artist C', url:'javascript:void(0)', plates:['lantern']},
    {id:'north', name:'Northern test', artist:'Artist D', plates:['lord']},
  ];
  let published = entries.slice(0, 1);
  await previewSets(p, () => published);
  await p.addInitScript(() => {
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    window.painted = {};
    CanvasRenderingContext2D.prototype.drawImage = function(image, ...args) {
      if (image.src?.includes('/plates/')) window.painted[image.src.split('/').pop()] = image.src.split('/plates/')[1];
      return draw.call(this, image, ...args);
    };
  });
  const waitForDrawing = (name, src) => p.waitForFunction(([name, src]) => window.painted[name] === src, [name,src]);
  const choose = async id => {
    await loc(open).click();
    await loc(radio(id)).check();
    await p.keyboard.press('Escape');
  };
  await p.goto(address);
  await waitForDrawing('lantern.png', 'sets/first/lantern.png');
  await waitForDrawing('ice.png', 'ice.png');
  assert(await loc(radio('first')).isChecked());
  assert.equal(await loc(radio('featured')).count(), 0);
  assert.equal(await loc(credit).innerText(), 'The Crone’s Lantern by Artist A');
  await loc('[data-open-sky]').click();
  await loc('[data-choice=face]').selectOption('down');
  await loc(credit).waitFor({state:'hidden'});

  published = entries;
  await p.reload();
  await waitForDrawing('lantern.png', 'sets/first/lantern.png');
  await waitForDrawing('ice.png', 'sets/other/ice.png');
  assert.match(await loc(credit).innerText(), /Artist B/);
  assert.equal(await loc(credit+' a').getAttribute('href'), entries[0].url);
  assert.match(await loc(credit+' a').getAttribute('rel'), /noreferrer/);
  await loc(open).click();
  assert(await loc(radio('featured')).isChecked());
  assert.equal(await loc('#credit-bad-size a').count(),0);
  assert.match(await loc('#credit-north').innerText(), /Horned Lord/);
  assert.equal(await loc('#credit-first a').getAttribute('href'), entries[0].url);
  await p.keyboard.press('Escape');
  await choose('other');
  await waitForDrawing('lantern.png', 'sets/other/lantern.png');
  assert.equal(await loc(credit).innerText(), 'Second test set by Artist B');
  await choose('none');
  await loc(credit).waitFor({state:'hidden'});
  await choose('first');
  await waitForDrawing('ice.png', 'ice.png');
  assert.equal(await loc(credit).innerText(), 'The Crone’s Lantern by Artist A');
  await choose('bad-size');
  await waitForDrawing('lantern.png', 'lantern.png');
  assert(await loc(credit).isHidden());
  await loc(open).click();
  assert.match(await loc('[data-art-message]').innerText(), /could not be displayed/);
  await loc(radio('original')).check();
  await p.reload();
  await waitForDrawing('lantern.png', 'lantern.png');
  assert(await loc(radio('original')).isChecked());
  assert(await loc(credit).isHidden());
  await choose('featured');
  await p.reload();
  await waitForDrawing('lantern.png', 'sets/first/lantern.png');
  assert(await loc(radio('featured')).isChecked());
});

test('Spica can mark silk or a fingertip without moving the star', async t => {
  const p = await visitor(t);
  await previewSets(p, () => [{ id:'example', name:'Example', artist:'Artist', plates:['maid'],
    landmarks:{ maid:{1:'Fingertip'} } }]);
  // Retrieve actual projected positions, then use the ordinary hover card.
  const code = fs.readFileSync(path.join(__dirname, 'sky.js'), 'utf8');
  await p.route('**/sky.js*', r => r.fulfill({contentType:'text/javascript',
    body:code.replace(/\}\)\(\);\s*$/, 'window.maidPoint = i => proj(V(maid.ids[i])).slice(0,2);\n})();')}));
  await p.goto(address + '#skirling/jon');
  await p.waitForFunction(() => observatoryHorizon.ready('skirling') && !document.querySelector('[data-artist-credit]').hidden);
  const point = slot => p.evaluate(i => window.maidPoint(i), slot);
  const inspect = async (slot, name) => {
    await p.mouse.move(...await point(slot));
    const card = p.locator('[data-star-card]');
    await card.locator('strong', {hasText:name}).waitFor();
    return card.innerText();
  };
  const spica = await point(0);
  assert.match(await inspect(0,'Spica'), /Moonmaid · Fingertip\s+HIP 65474/);
  assert.doesNotMatch(await inspect(1,'Heze'), /Trailing fingertips/);
  await p.locator(open).click();
  await p.locator(radio('original')).check();
  await p.keyboard.press('Escape');
  assert.deepEqual(await point(0), spica);
  assert.match(await inspect(0,'Spica'), /Moonmaid · Tip of the silk\s+HIP 65474/);
  const comparison = p.locator('[data-compare-star]');
  assert.equal(await comparison.isVisible(), false);
  await p.mouse.down();
  await comparison.waitFor();
  await p.mouse.up();
  assert.equal(await comparison.getAttribute('href'), 'guide/compare.html?hip=65474#moonmaid');
});

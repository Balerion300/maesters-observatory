// Real browser checks against the visitor and its existing chapter engine.
// Run here, or set OBS_VISITOR to the root of a staged loopback copy.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const address = process.env.OBS_VISITOR || pathToFileURL(path.resolve(__dirname, 'visitor.html')).href;
const remote = !!process.env.OBS_VISITOR, phone = process.env.OBS_PHONE === '1';
if (remote) assert.equal(new URL(address).hostname, '127.0.0.1');
const stories = [
  ['66', 'skirling/jon', 'thief', 'maid', 'A Clash of Kings, Jon VI'],
  ['23', 'shandystone/arianne', 'arianne', 'maid', 'The Queenmaker'],
  ['62', 'wildwood/jon', 'morning', 'sword', 'Jon IV'],
  ['62', 'kingsTower/jon', 'stallion', 'horse', 'Jon VII'],
  ['39', 'road/jaime', 'jaime', 'crown', 'Jaime IV'],
  ['34', 'standfast/dunk', 'dunk', 'crown', 'The Sworn Sword'],
  ['55', 'blackbird/sam', 'sam', null, 'Samwell II'],
  ['35', 'dragonstone/davos', 'davos', 'ship', 'Davos VI'],
];

// Observe the same sky directions and the same occlusion mask as the painter.
// This function is injected into the test page in memory only.
function observe() {
  window.sceneCheck = (key) => {
    const fig = maps().find(f => f.key === key);
    const red = lightAt('red').v;
    const target = fig ? centerOf(fig) : red;
    const point = v => {
      const [x, y] = proj(v);
      return [x / w, y / h];
    };
    const seen = v => dot(v, vert) > 0 && !behind(v) && point(v).every(a => a > 0 && a < 1);
    const referenceMoon = [-0.983901047,-0.177454900,0.021177550];
    return {
      key: sceneKey(), t: clock, face: face.value, where: stationId(), day: observer.offset,
      sun: solarAltitude(clock), sunrise: timeString(solarMinutes(observer.length)), sunset: timeString(solarMinutes(0)),
      view: [az, el, fov], label: nameOf('red'), culture: culture.value,
      settings: [opacity.value, show.checked, namesOn(), playing],
      center: point(target), all: maps().every(f => includeFigure(f.key)),
      painted: hit.filter(x => x.visible && !behind(x.pos)).map(x => x.f.key),
      stars: (fig?.ids || []).filter(i => !seen(V(i))),
      spica: acos(dot(red, V(14))) / R, inView: seen(red),
      referenceGap: acos(clamp(dot(referenceMoon, lightAt('luna').v), -1, 1)) / R, moon: seen(lightAt('luna').v),
    };
  };
}

test('Story views stay in the visitor, offer sources and return to the exact earlier sky', {timeout: 160000}, async t => {
  const b = await chromium.launch({channel: process.env.SKY_BROWSER || 'chrome', headless: true});
  t.after(() => b.close());
  const p = await b.newPage({
    viewport: phone ? {width:390,height:844} : {width:1366,height:768},
    isMobile:phone, hasTouch:phone, reducedMotion:'reduce',
  });
  const errors = [];
  p.setDefaultTimeout(9000);
  p.on('pageerror', e => errors.push(e.stack.slice(0,400)));
  p.on('response', r => {if (r.status() >= 400) errors.push(r.url())});
  if (process.env.OBS_CANVAS === '1') await p.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(id, ...args) {
      return id === 'webgl2' ? null : get.call(this,id,...args);
    };
  });
  await p.route('**/sky.js*', async r => {
    const src = remote ? await (await r.fetch()).text() : fs.readFileSync(path.join(__dirname, 'sky.js'), 'utf8');
    const body = src.replace(/\}\)\(\);\s*$/, () => '('+observe.toString()+')();\n})();');
    await r.fulfill({ contentType: 'text/javascript', body });
  });
  const loc = sel => p.locator(sel);
  const tap = async sel => phone ? loc(sel).tap() : loc(sel).click();
  const read = key => p.evaluate(key => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve(window.sceneCheck(key))))),key);
  const go = async id => {
    await tap('[data-open-places]');
    await tap('[data-place="'+id+'"]');
  };
  const button = '[data-story-button]', note = '[data-story-info]';
  const until = async (id, story) => {
    await p.waitForFunction(([id,story]) => {
      const scene = document.querySelector('[data-visitor]')?.dataset;
      return scene?.lookout === id && (scene.story || '') === story && window.sceneCheck;
    }, [id,story || '']);
    await p.waitForFunction(() => document.querySelector('[data-loading]').hidden);
    assert.deepEqual(errors,[]);
  };
  await p.goto(address);
  await until('winterfell');
  await tap(button);
  await tap('[data-scene="thief"]');
  await until('skirling','jon');
  assert.equal(await loc('output').innerText(),'21:30');
  const firstJon = await read('maid');
  assert.equal(firstJon.face,'maid');
  assert.deepEqual(firstJon.stars,[]);
  assert.ok(firstJon.inView);
  await tap(button);
  await until('winterfell');
  await tap(button);
  await tap('[data-scene="arianne"]');
  await until('shandystone','arianne');
  assert.equal(await loc('output').innerText(),'03:45');
  const firstArianne = await read('maid');
  assert.equal(firstArianne.moon,true);
  assert.deepEqual(firstArianne.stars,[]);
  await tap(button);
  await until('winterfell');
  for (const id of ['54','26','sunspear','40']) {
    await go(id);
    assert.equal(await loc(button).isVisible(),true);
    assert.equal(await loc('[data-story-name]').textContent(),'Stories');
    assert.equal(await loc(note).isVisible(),false);
  }
  const before = await read();
  await tap(button);
  assert.equal(await loc('[data-story-choices] button').count(), stories.length);
  await tap('[data-scene="jaime"]');
  await until('road','jaime');
  await tap('[data-open-places]');
  await tap('[data-browse-stories]');
  await tap('[data-scene="morning"]');
  await until('wildwood','jon');
  await tap(button);
  await until(before.where);
  const restored = await read();
  for (const prop of ['t','where','culture','face','view','settings']) assert.deepEqual(restored[prop], before[prop], prop);
  await tap('[data-open-sky]');
  await loc('#wn-art').fill('64');
  await loc('#wn-pins').check();
  await tap('[data-action=landmarks]');
  await loc('[data-choice=culture]').selectOption('2');
  await p.keyboard.press('Escape');
  for (const [site,tag,key,fig,citation] of stories) {
    await go(site);
    if (site === '35') await loc('[data-perch]').selectOption('cressen');
    if (site === '62') await loc('[data-perch]').selectOption('northwatch');
    await loc('#wn-clock').fill('194');
    await loc('canvas').focus();
    await p.keyboard.press('ArrowLeft');
    await p.keyboard.press('+');
    const prior = await read();
    await tap(button);
    if (site === '62') {
      assert.equal(await loc('[data-story-choices] button').count(),2);
      await tap('[data-scene="'+key+'"]');
    }
    const [lookout,who] = tag.split('/');
    await until(lookout,who);
    if (remote) assert.equal(new URL(p.url()).hash,'#'+tag);
    const opening = await read(fig);
    const offsets = {thief:0, jaime:56, morning:81, stallion:98, davos:115, sam:193};
    assert.equal(opening.day, offsets[key] ?? null, tag);
    assert.equal(await loc('[data-evening]').textContent(),'Sunset');
    assert.equal(await loc('[data-morning]').textContent(),'Sunrise');
    assert.equal(await loc('[data-night-hours]').textContent(), 'Sunset '+opening.sunset+' · Sunrise '+opening.sunrise);
    const start = {thief:'21:30',morning:'08:16',stallion:'16:27',davos:'18:44',jaime:'20:29',sam:'21:15',arianne:'03:45',dunk:'22:24'};
    assert.equal(await loc('output').innerText(), start[key]);
    if (key === 'morning') {
      assert(Math.abs(opening.sun+6)<0.05);
      assert.equal(opening.sunrise,'09:33');
    }
    if (key === 'stallion') assert.equal(opening.sunset,'14:58');
    if (key === 'thief') {
      assert.equal(opening.face,'maid');
      assert.deepEqual(opening.stars,[]);
      await tap('[data-story-times] button:first-child');
      assert.equal(await loc('output').innerText(),'19:00');
      assert.equal((await read()).moon,true);
      assert.equal((await read()).face,'luna');
      await tap('[data-story-times] button:nth-child(2)');
    }
    const c = await read(fig);
    assert.equal(c.key,key);
    assert.equal(c.all,true,tag);
    assert.ok(c.center.every(k => k>0.1 && k<0.9),tag+' '+c.center);
    assert.deepEqual(c.stars,[], tag+' missing anchors');
    assert.equal(await loc('[data-choice=site]').inputValue(), site);
    assert.equal(await loc('[data-study], [data-trial-panel], [data-book], #wn-watches').count(), 0);
    assert.equal(await loc('#story-note').isVisible(),false);
    if (key === 'morning' || key === 'stallion') {
      const expected = key === 'morning' ? ['07:16','08:16','08:46'] : ['16:07','16:27','16:57'];
      for (const n of [0,2,1]) {
        await tap('[data-story-times] button:nth-child('+(n+1)+')');
        assert.equal(await loc('output').innerText(),expected[n]);
        const scene = await read(fig);
        assert.deepEqual(scene.stars,[],expected[n]);
        assert.equal(scene.all,true,expected[n]);
      }
    }
    if (key === 'thief' || key === 'sam') {
      assert.equal(c.label,'The Thief');
      assert.equal(c.inView,true,tag);
    }
    if (key === 'thief') {
      assert.ok(Math.abs(c.spica-3.7)<0.16);
      assert.equal(c.moon,false);
      assert.equal(await loc('output').innerText(),'21:30');
    }
    if (key === 'davos') {
      assert.equal(await loc('output').innerText(),'18:44');
      assert.equal(c.moon,false);
      await tap('[data-story-times] button:nth-child(2)');
      assert.equal(await loc('output').innerText(),'20:00');
      assert.equal((await read()).moon,true);
    }
    if (key === 'sam') {
      assert.equal(await loc('output').innerText(),'21:15');
      assert.ok((await loc('#story-text').textContent()).includes('north of west'));
    }
    if (key === 'arianne') {
      assert.equal(c.moon,true);
      await tap('[data-story-times] button:first-child');
      assert.equal(await loc('output').innerText(),'02:30');
      const departure = await read(fig);
      assert.ok(departure.referenceGap < 0.01, JSON.stringify(departure));
      assert.equal(departure.moon,true);
      assert.deepEqual(departure.stars,[14,248,559,620]);
      await tap('[data-story-times] button:nth-child(2)');
      assert.equal(await loc('output').innerText(),'03:15');
      assert.deepEqual((await read(fig)).stars,[559,620]);
      await tap('[data-story-times] button:nth-child(3)');
      assert.equal(await loc('output').innerText(),'03:45');
      assert.deepEqual((await read(fig)).stars,[]);
      assert.equal(c.moon,true);
    }
    if (key === 'morning') assert.deepEqual(
      await loc('[data-land-options] option').allTextContents(),['Face of the Wall','Pines']);
    await p.keyboard.press('d');
    const whole = await read();
    assert.ok(whole.painted.length > 1, 'other constellations must be drawn at '+tag);
    await tap('[data-return-site]');
    await loc('#wn-clock').fill('42');
    await loc('canvas').focus();
    await p.keyboard.press('ArrowRight');
    await tap(note);
    assert.ok((await loc('#story-text').innerText()).length>60);
    assert.ok((await loc('[data-story-source]').textContent()).includes(citation));
    assert.equal(await loc('[data-reason]').evaluate(el => el.open), false);
    await tap('[data-reason] summary');
    assert.ok(await loc('[data-timing]').isVisible());
    assert.match(await loc('[data-essay]').getAttribute('href'), /guide\/(?:reader\.html)?#[\w-]+$/);
    assert.equal((await read()).t,42);
    assert.ok(await loc('#story-note').evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    await p.keyboard.press('Escape');
    assert.equal((await read()).t,42);
    await tap(note);
    assert.equal(await loc('[data-reason]').evaluate(el => el.open), false);
    await tap('[data-story-reset]');
    assert.equal((await read()).t,opening.t);
    await loc('#wn-clock').fill('60');
    await tap('[data-return-site]');
    assert.equal((await read()).t,opening.t);
    await tap(button);
    await until(prior.where);
    const after = await read();
    for (const prop of ['t','where','culture','face','view','settings']) assert.deepEqual(after[prop],prior[prop],prop+' '+tag);
    assert.equal(await loc(note).isVisible(),false);
  }
  await p.goto(address+'#skirling/jon');
  await until('skirling','jon');
  await p.reload();
  await until('skirling','jon');
  assert.equal(await loc('output').innerText(),'21:30');
  await go('54');
  await until('winterfell');
  assert.equal(await loc('output').innerText(), '00:00');
  assert.equal((await read()).culture,'0');
  await p.goto(address+'#shandystone/arianne');
  await until('shandystone','arianne');
  await p.keyboard.press('Escape');
  await until('shandystone');
  assert.deepEqual(errors,[]);
});

test('The catalogue credits preserve both occurrences of Høg in a plain text viewer', async t => {
  const b = await chromium.launch({channel:process.env.SKY_BROWSER || 'chrome', headless:true});
  t.after(() => b.close());
  const p = await b.newPage();
  const link = 'a[href*="notices.txt"]';
  async function check(page) {
    await page.waitForURL(/notices\.txt/);
    const [encoding, body] = await page.evaluate(() => [document.characterSet, document.body.innerText]);
    assert.equal(encoding,'UTF-8');
    assert.match(body,/Erik Høg,/);
    assert.match(body,/Copyright 2000 Høg E\./);
    assert.doesNotMatch(body,/Ã|�/);
  }
  await p.goto(address);
  await p.locator('[data-action=notes]').click();
  const [popup] = await Promise.all([p.context().waitForEvent('page'), p.locator(link).click()]);
  await check(popup);
  const target = popup.url();
  await popup.close();
  await p.goto(new URL(remote ? 'guide/' : 'guide/index.html', address).href);
  await p.locator(link).click();
  await check(p);
  assert.equal(p.url(),target);
  if (remote) {
    await p.route('**/notices.txt*', async route => {
      const response = await route.fetch();
      await route.fulfill({ contentType:'text/plain; charset=windows-1252', body:await response.body() });
    });
    await p.goto(new URL('guide/notices.txt',address).href);
    await check(p);
  }
});

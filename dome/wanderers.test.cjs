// Run node --test dome/wanderers.test.cjs for the offline viewer, or set
// OBS_SITE to the loopback preview of the staged Site for the web edition.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const address = process.env.OBS_SITE || pathToFileURL(path.resolve(__dirname, 'index.html')).href;
if (process.env.OBS_SITE) assert.equal(new URL(address).hostname, '127.0.0.1');
const read = (f) => fs.readFileSync(path.resolve(__dirname, f), 'utf8');
const delta = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const near = (a, b, tol = 1e-10) => assert.ok(Math.abs(a - b) < tol, a + ' vs ' + b);
const R = Math.PI / 180;

test('Seven wanderers, the Sun and the Moon share a clock and retain the original Moonmaid passage', () => {
  const { measure, at, month, year, lights, planets } = vm.runInNewContext(read('wanderers.js') + '; wanderingSky');
  const pos = (id, t) => measure(id, t).v;
  assert.equal(new Set(lights.map((l) => l.id)).size, 9);
  assert.deepEqual([...planets].map(l => l.earth), ['Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Vesta']);
  assert.deepEqual([...lights].filter(l => !planets.includes(l)).map(l => l.id), ['sol', 'luna']);
  near(at(360) - at(0), year);
  near(delta(pos('luna', 0), pos('luna', month)), 0);
  for (const { id } of lights) {
    const movement = [];
    for (let t = at(0); t <= at(360); t++) {
      const { v, light, lit } = measure(id, t);
      near(Math.hypot(...v), 1);
      if (id !== 'sol' && id !== 'luna') {
        assert.ok(light >= 0 && Number.isFinite(light));
        assert.ok(lit >= 0 && lit <= 1);
      }
      if (id === 'w1' || id === 'w2')
        assert.ok(dot(v, pos('sol', t)) > Math.cos((id === 'w1' ? 29 : 48) * R));
      const next = pos(id, t + 1);
      movement.push(v[0] * next[1] - v[1] * next[0]);
    }
    if (planets.some(p => p.id === id) && id !== 'red')
      assert.ok(Math.max(...movement) > 0 && Math.min(...movement) < 0, 'apparent reversal for ' + id);
    const shift = delta(pos(id, -5), pos(id, year - 5));
    if (id === 'sol') near(shift, 0);
    else assert.ok(shift > (id === 'w6' || id === 'w7' ? 0.03 : 0.1), 'annual motion for ' + id);
    if (id === 'w6' || id === 'w7') {
      const expected = id === 'w6' ? 19.19 : 2.361;
      assert.ok(Math.abs(measure(id, 0).r - expected) < expected * (id === 'w6' ? .06 : .092));
      assert.ok(id === 'w6' ? shift < .09 : shift > .5);
      assert.ok(measure(id, 0).light < measure('w5', 0).light);
    }
  }
  // Independent form of the existing inclined circle, including the selected
  // starting longitude. Check all 65 nights illustrated by the guide.
  for (let d = -32; d <= 32; d++) {
    const s = (280 + (360 * d) / 365.25) * R,
      n = 49.56 * R,
      u = (160.89 + (360 * d) / 686.98) * R - n,
      i = 1.85 * R;
    const { cos: c, sin: f } = Math;
    const x = c(s) + 1.5237 * (c(n) * c(u) - f(n) * f(u) * c(i));
    const y = f(s) + 1.5237 * (f(n) * c(u) + c(n) * f(u) * c(i));
    const z = 1.5237 * f(u) * f(i),
      e = 23.44 * R;
    const independent = [x, y * c(e) - z * f(e), y * f(e) + z * c(e)].map((v) => v / Math.hypot(x, y, z));
    near(delta(pos('red', d), independent), 0);
  }
});

test('The curved lane climbs continuously to the foot of the Standfast stairs', () => {
  const { climb, bend } = require('./workshop/standfast-road.cjs');
  const step = (d) => [-10.6 + d * Math.sin(0.673), 70.1 - d * Math.cos(0.673), 12.31];
  const landing = step(14.26);
  const { chain, locate, length } = climb(landing, step(19.35));
  const end = chain.at(-1);
  near(delta([end.x, end.y, end.z], landing), 0);
  assert.ok(length > 65 && length < 85);
  assert.ok(Math.min(...chain.map((p) => p.x)) < -18 && Math.max(...chain.map((p) => p.x)) > 6);
  for (const [j, p] of chain.entries()) {
    const q = locate(p.x, p.y);
    near(q.dist, 0);
    near(q.d, p.d);
    near(q.z, p.z);
    if (p.y <= 24) near(p.x, bend(p.y));
    if (j) {
      const a = chain[j - 1],
        slope = (p.z - a.z) / (p.d - a.d);
      assert.ok(slope >= -1e-10 && slope < 0.21);
      assert.ok(dot([p.nx, p.ny], [a.nx, a.ny]) > 0.97);
    }
  }
});

// In-memory browser instrumentation only. Observe the actual projected lights
// and camera, and advance to the final two animation frames without waiting.
function probe() {
  window.watchCheck = () => ({
    vectors: Object.fromEntries(lights.map(({ id }) => [id, lightAt(id).v])),
    labels: Object.fromEntries(skySymbols.map((s) => [s.id, s.label])),
    points: Object.fromEntries(skySymbols.map((s) => [s.id, [s.x, s.y]])),
    t: timeForLights(),
    clock,
    az,
    el,
    fov,
    face: face.value,
    place: stationId(),
    clasp: acos(dot(V(795), lightAt('red').v)) / R,
    angle: observer.lambda / R,
    runningYear,
    cycleEnd,
    elapsedYears,
    opening: openingMinute(),
    moon: observer.trial ? possibleMoon() : null,
  });
  // Evaluate the functions used by the dome, including the active horizon
  // mask. Nothing here is loaded by the shipped viewer.
  window.testOrbits = times => times.map(t=>lights.map(({id})=>{
    const {v,distance} = stellarSky.measure(id,t);
    return v.map(x=>x*distance);
  }));
  window.readChapter = () => {
    const entry = (v) => {
      const [a, e] = bearing(v),
        [x, y] = proj(v);
      return { az: mod(a, 360), el: e, blocked: behind(v), inFrame: x >= 0 && x < w && y >= 0 && y < h };
    };
    const focus = maps().filter((f) => observer.trial?.focus.includes(f.key));
    const moon = lightAt('luna').v,
      red = lightAt('red').v;
    return {
      stellar: observer.stellar,
      hairHeight: entry(fromEcliptic(inclinedCircle(187.1*R,137*R,5.145*R))).el,
      day: observer.trial?.day,
      angle: observer.lambda / R,
      night: observer.length,
      sun: solarAltitude(clock),
      instant: timeForLights(),
      midnight: timeForLights(-observer.zero),
      anchors: focus.map((f) => [f.key, f.ids.map((i) => entry(V(i)))]),
      hilt: entry(V(6)),
      jewel: entry(V(topJewel)),
      red: entry(red),
      moon: entry(moon),
      spica: acos(dot(red, V(14))) / R,
      illuminated: 50 * (1 - dot(moon, sunDirection)),
      hair: acos(dot(moon, fromEcliptic(inclinedCircle(187.1 * R, 137 * R, 5.145 * R)))) / R,
      offset: observer.zero,
    };
  };
  window.sweepYear = () => {
    if (site.value !== 'morning' || !observatoryHorizon.ready('wildwood')) throw Error('Load the Wall first');
    const t = clock,
      save = +year.value,
      mode = daylight.value,
      linked = linkTime.checked,
      post = posts.get('62');
    const storedClock = freeClock;
    freeClock = 'story';
    const run = (setting) => {
      const sword = [],
        both = [];
      daylight.value = setting;
      linkTime.checked = false;
      posts.set('62', 'wildwood');
      for (let d = 0; d < 365; d++) {
        site.value = '62';
        chooseYear((d * 360) / 365.25);
        setObserver();
        clock = observer.length - 28;
        basis();
        const fits =
          abs(mod(bearing(V(6))[0], 360) - 180) <= 10 &&
          groups.sword.ids.every((i) => dot(V(i), vert) > 0 && !behind(V(i)));
        if (!fits) continue;
        sword.push(d);
        site.value = '39';
        chooseYear((mod(d + 2, 365.25) * 360) / 365.25);
        setObserver();
        if (observer.transit < observer.length && solarAltitude(observer.transit) < -12) both.push(d);
      }
      return { sword, both };
    };
    try {
      const timeline = run('-20'),
        earth = run('base');
      // Slide the entire chronology while retaining the year, clocks,
      // and the separation between every pair of chapter nights.
      const round1 = (x) => Number(x.toFixed(1));
      const sample = (key, shift, at) => {
        site.value = key;
        const day = trials[key].day;
        trials[key].day += shift;
        try {
          setObserver();
          clock = at ?? (key === 'crown' ? observer.best : openingMinute());
          basis();
          const altitudeAt = (m) => {
            clock = m;
            basis();
            return bearing(lightAt('luna').v)[1];
          };
          const minute = clock,
            rising = altitudeAt(minute + 1) > altitudeAt(minute - 1);
          clock = minute;
          basis();
          const moon = lightAt('luna').v,
            red = lightAt('red').v;
          const result = {
            moon: round1(bearing(moon)[1]),
            rising,
            lit: round1(50 * (1 - dot(moon, sunDirection))),
            spica: round1(acos(dot(red, V(14))) / R),
            lowest: round1(min(...horseIDs.map((i) => bearing(V(i))[1]))),
            hilt: round1(mod(bearing(V(6))[0], 360) - 180),
            red: round1(mod(bearing(red)[0], 360)),
            hair: round1(acos(dot(moon, fromEcliptic(inclinedCircle(187.1 * R, 137 * R, 5.145 * R)))) / R),
          };
          return result;
        } finally {
          trials[key].day = day;
        }
      };
      const intervals = timeline.both.map((day) => {
        const shift = day - trials.morning.day;
        const pass = sample('thief', shift),
          wall = sample('morning', shift, 85),
          dawn = sample('morning', shift),
          jaime = sample('crown', shift),
          horse = sample('stallion', shift),
          later = sample('stallion', shift, 127),
          davos = sample('smuggler', shift),
          sam = sample('sam', shift),
          arianne = sample('queenmaker', shift);
        return [
          day - 61,
          pass.lit,
          pass.moon,
          +pass.rising,
          pass.spica,
          wall.moon,
          dawn.hilt,
          jaime.lit,
          jaime.moon,
          davos.lit,
          sam.red,
          arianne.hair,
          wall.lit,
          horse.lowest,
          later.lowest,
        ];
      });
      site.value = 'morning';
      setObserver();
      let highest = -90,
        visible = 0;
      for (clock = 0; clock <= observer.length; clock++) {
        basis();
        const v = lightAt('luna').v;
        highest = max(highest, bearing(v)[1]);
        if (dot(v, vert) > 0 && !behind(v)) visible++;
      }
      return { timeline, earth, highest, visible, intervals };
    } finally {
      site.value = 'morning';
      chooseYear(save);
      daylight.value = mode;
      freeClock = storedClock;
      linkTime.checked = linked;
      if (post) posts.set('62', post);
      else posts.delete('62');
      setObserver();
      clock = t;
      basis();
    }
  };
  window.lastFrames = () => {
    cycleProgress = cycleEnd - 0.1;
  };
}
async function browserPage(t) {
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
  const p = await b.newPage({ viewport: { width: 1360, height: 940 }, reducedMotion: 'reduce' });
  p.setDefaultTimeout(7500);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  t.after(async () => {
    await b.close();
    assert.deepEqual(errors, []);
  });
  const end = /\}\)\(\);\s*$/;
  await p.route('**/sky.js*', async (r) => {
    const src = process.env.OBS_SITE ? await (await r.fetch()).text() : read('sky.js');
    assert.match(src, end);
    await r.fulfill({
      contentType: 'text/javascript',
      body: src.replace(end, () => '(' + probe.toString() + ')();\n})();'),
    });
  });
  const state = () =>
    p.evaluate(
      () =>
        new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(window.watchCheck())))),
    );
  const click = (s) => p.locator(s).click();
  const visit = async (tag, place) => {
    await p.goto(address + '#' + tag);
    await p.waitForFunction(
      (id) => window.watchCheck?.().place === id && observatoryHorizon.ready(id),
      place,
    );
    return state();
  };
  return { p, state, click, visit };
}

test('Five lights over Oldtown, shared sky across traditions, time travel and tracking', async (t) => {
  const { p, state, click, visit } = await browserPage(t);
  const first = await visit('wanderers', 'oldtown');
  near(first.t, -5, 1e-5);
  near(first.clasp, 0.251, 0.002);
  assert.equal(first.face, 'wandering');
  assert.deepEqual(first.labels, { red: 'Red wanderer', w1: '', w2: '', w4: '', w7: '', luna: 'Moon' });
  assert.equal(await p.locator('[data-watch-pair] [data-light]').count(), 2);
  assert.equal(await p.locator('[data-watch-planets] [data-light]').count(), 7);
  assert.equal(await p.locator('[data-wander-options] option').count(), 7);
  assert.equal(await p.locator('[data-pair-options] option').count(), 2);
  assert.match(await p.locator('[data-readout]').innerText(), /of 7 wanderers/);
  await click('[data-tradition="1"]');
  const free = await state();
  assert.equal(free.labels.red, 'The Thief');
  assert.deepEqual(free.vectors, first.vectors);
  await click('[data-tradition="3"]');
  const compared = await state();
  assert.deepEqual(compared.labels, { red: 'Mars', w1: 'Mercury', w2: 'Venus', w4: 'Jupiter', w7: 'Vesta', luna: 'Moon' });
  assert.deepEqual(compared.points, first.points);
  for (const [id, name] of [['w6','Uranus'], ['w7','Vesta']]) {
    assert.ok((await p.locator('[data-light='+id+']').getAttribute('aria-label')).startsWith(name));
  }
  await click('[data-paths]');
  await click('[data-year-play]');
  await p.waitForFunction(() => window.watchCheck().t > -4);
  await click('[data-year-play]');
  const paused = await state();
  assert.equal(paused.runningYear, false);
  near(paused.angle + 360, paused.cycleEnd, 12);
  await click('[data-year-play]');
  await p.evaluate(() => window.lastFrames());
  await p.waitForFunction(() => !window.watchCheck().runningYear);
  const later = await state();
  near(later.t - first.t, 365.25, 1e-5);
  near(later.angle, first.angle);
  assert.equal(later.elapsedYears, 1);
  for (const k of ['clock', 'az', 'el', 'fov']) near(later[k], first[k]);
  for (const id of ['luna', 'w1', 'w2', 'red', 'w4', 'w5'])
    assert.ok(delta(later.vectors[id], first.vectors[id]) > 0.1);
  await p.locator('#wn-year').fill('90');
  const nearSummer = await state();
  near(nearSummer.angle, 90);
  assert.ok(delta(nearSummer.vectors.red, later.vectors.red) > 0.2);
  await p.locator('[data-choice=site]').selectOption('54');
  const north = await state();
  near(north.t, nearSummer.t);
  assert.equal(north.place, 'winterfell');
  for (const id of Object.keys(north.vectors)) near(delta(north.vectors[id], nearSummer.vectors[id]), 0);
  await p.locator('[data-choice=site]').selectOption('26');
  await p.locator('#wn-year').fill('359.9');
  const before = await state();
  await click('[data-year-play]');
  await p.waitForFunction(() => window.watchCheck().angle < 10);
  await click('[data-year-play]');
  const after = await state();
  assert.ok(after.t > before.t && after.t - before.t < 10);
  assert.equal(after.elapsedYears, before.elapsedYears + 1);
  near(after.cycleEnd, before.angle + 360 * (before.elapsedYears + 1));
});

test('Night controls can find hidden lights and leave a chapter at the same place', async (t) => {
  const { p, state, click, visit } = await browserPage(t);
  const first = await visit('wanderers', 'oldtown');
  const [x, y] = first.points.w2;
  await p.locator('canvas').click({ position: { x, y } });
  assert.equal((await state()).face, 'w2');
  await click('[data-light=w5]');
  assert.match(await p.locator('[data-readout]').innerText(), /below/);
  await click('[data-action=visible]');
  assert.match(await p.locator('[data-readout]').innerText(), /up/);
  await click('[data-light=sol]');
  if (await p.locator('[data-action=visible]').isVisible()) await click('[data-action=visible]');
  assert.equal((await state()).face, 'sol');
  const thief = await visit('thief', 'skirling');
  near(thief.clasp, 6.97, 0.02);
  assert.equal(thief.clock, thief.opening);
  await click('[data-wander-open]');
  assert.equal(await p.locator('#wn-year').isVisible(), false);
  await click('[data-leave-trial]');
  assert.equal((await state()).place, thief.place);
  assert.equal(await p.locator('#wn-year').isVisible(), true);
});

test('On the road keeps the tower in perspective on desktop and phone, even after Whole dome', async (t) => {
  const { p, state, click, visit } = await browserPage(t);
  function road(s) {
    assert.equal(s.face, 'outlook');
    near(s.clock, 74);
    assert.ok(s.el >= 8 && s.el < 18 && Math.abs(s.az) < 9);
    assert.ok(s.fov > 45 && s.fov < 90);
  }
  road(await visit('dunk', 'standfast'));
  for (const [width, height] of [
    [1360, 940],
    [390, 844],
    [320, 568],
  ]) {
    await p.setViewportSize({ width, height });
    const stop = (n) => p.locator('[data-places] button').nth(n).click();
    await stop(1);
    const lunar = await state();
    assert.equal(lunar.face, 'luna');
    near(delta(lunar.moon, lunar.vectors.luna), 0);
    await stop(0);
    road(await state());
    await stop(2);
    assert.equal((await state()).face, 'fire');
    await stop(0);
    road(await state());
    await p.locator('[data-choice=face]').selectOption('dome');
    assert.equal((await state()).face, 'dome');
    await stop(0);
    road(await state());
    await click('[data-wander-open]');
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await click('[data-wander-close]');
  }
  await visit('wanderers', 'oldtown');
  assert.equal((await visit('standfast', 'standfast')).face, 'outlook');
});

test('First model retains all seven nights and its original full-year control', async (t) => {
  const { p, state, click, visit } = await browserPage(t);
  const study = async () => p.evaluate(() => window.readChapter());
  const go = async (selector, key, look) => {
    await click(selector);
    await p.waitForFunction(
      ([k, h]) =>
        document.querySelector('[data-choice=site]').value === k && (!h || observatoryHorizon.ready(h)),
      [key, look],
    );
    await state();
    return study();
  };
  const later = (k, h) => go('[data-later]', k, h);
  const checkClock = (q, d) => {
    assert.equal(q.day, d);
    near((q.angle * 365.25) / 360, d, 1e-6);
    near(q.midnight, 16 * 365.25 - (280 * 365.25) / 360 + d, 1e-6);
  };
  const allAbove = (q) => q.anchors.every(([, points]) => points.every((u) => u.el > 0 && !u.blocked));
  const allShown = (q) => allAbove(q) && q.anchors.every(([, points]) => points.every((u) => u.inFrame));
  await visit('first-thief', 'skirling');
  const a = await study();
  checkClock(a, 63);
  assert.equal(a.night, 1159);
  near(a.spica, 2.35, 0.02);
  near(a.red.az, 180.11, 0.02);
  near(a.red.el, 15.19, 0.02);
  assert.ok(a.moon.inFrame && !a.moon.blocked && a.red.inFrame && !a.red.blocked && allShown(a));
  near(a.moon.el, 2.58, 0.02);
  // Hiding the chapter strip must not put the sky in a second grid column.
  const before = p.viewportSize();
  await p.setViewportSize({ width: 1120, height: 700 });
  await click('[data-action=hide]');
  const frame = await p.locator('canvas').first().boundingBox();
  assert.deepEqual(frame, { x: 0, y: 0, width: 1120, height: 700 });
  await click('[data-action=restore]');
  await p.setViewportSize(before);
  const b = await later('morning', 'wildwood');
  checkClock(b, 124);
  near(b.midnight - a.midnight, 61);
  assert.equal(b.night, 1066);
  near(b.hilt.az, 172.08, 0.02);
  near(b.hilt.el, 19.55, 0.02);
  near(b.sun, -2.34, 0.02);
  assert.ok(allShown(b) && b.hilt.inFrame && !b.hilt.blocked);
  // Compare all 365 numbered days through exactly the same controls and
  // horizon sampler. 10 degrees from south, all anchors clear at dawn-28,
  // then mu CrB overhead in darkness (Sun below -12 degrees) two days later.
  const scan = await p.evaluate(() => sweepYear());
  assert.deepEqual(
    scan.timeline.sword,
    Array.from({ length: 19 }, (_, i) => 123 + i),
  );
  assert.deepEqual(scan.timeline.both, scan.timeline.sword);
  assert.equal(scan.earth.sword.length, 11);
  assert.deepEqual(scan.earth.both, []);
  near(scan.highest, 10.46, 0.01);
  assert.equal(scan.visible, 0);
  const intervals = scan.intervals;
  assert.deepEqual(
    intervals.filter((a) => a[7] < 50 && a[8] > 0).map((a) => a[0]),
    [75, 76, 77, 78, 79, 80],
  );
  assert.ok(intervals.slice(-6).every((a) => a[5] > 0 && (a[2] < 0 || !a[3])));
  assert.ok(intervals.every((a) => a[10] > 90 && a[10] < 270 && a[11] > 40 && a[14] > a[13]));
  assert.deepEqual(
    intervals.filter((a) => a[2] > 0 && a[3] && a[1] > 50).map((a) => a[0]),
    [62, 63],
  );
  const generated =
    '// Generated by the One chronology test. See dome/README.md for columns.\nconst chapterIntervals = [\n' +
    intervals.map((a) => '  ' + JSON.stringify(a) + ',').join('\n') +
    '\n];\n';
  if (process.env.OBS_REBUILD_INTERVALS === '1' && !process.env.OBS_SITE)
    fs.writeFileSync(path.resolve(__dirname, 'guide/intervals.js'), generated);
  assert.equal(
    read('guide/intervals.js').replaceAll('\r', ''),
    generated,
    'Regenerate the interval table from the offline dome',
  );

  const back = await go('[data-earlier]', 'thief', 'skirling');
  near(back.instant, a.instant);
  await later('morning', 'wildwood');
  const c = await later('crown');
  checkClock(c, 126);
  near(c.jewel.el, 89.989, 0.002);
  near(c.sun, -25.79, 0.02);
  near(c.moon.el, -12.1, 0.02);
  near(c.illuminated, 89.16, 0.02);
  await click('[data-places] button:nth-child(2)');
  await p.waitForFunction(() => observatoryHorizon.ready('road'));
  const all = await study();
  assert.ok(allShown(all));
  assert.equal(all.anchors.length, 4);
  await click('[data-places] button:nth-child(3)');
  const moon = await study();
  assert.ok(!moon.moon.blocked && moon.moon.inFrame && moon.illuminated > 88);
  const d = await later('stallion', 'kingsTower');
  const start = await state();
  checkClock(d, 142);
  await click('[data-places] button:nth-child(2)');
  const second = await study(),
    end = await state();
  near(end.clock - start.clock, 60);
  near(start.az, end.az);
  near(start.el, end.el);
  assert.ok(allShown(d) && allShown(second));
  assert.ok(d.anchors[0][1].every((v, i) => v.el < second.anchors[0][1][i].el));
  const e = await later('smuggler', 'dragonstone');
  checkClock(e, 206);
  near(e.illuminated, 57.07, 0.02);
  const ship = e.anchors.find(([k]) => k === 'ship')[1];
  assert.ok(ship.every((v) => v.az > 270 && v.el > 0 && !v.blocked && v.inFrame));
  assert.ok(e.anchors.find(([k]) => k === 'lantern')[1].every((v) => v.az < 90 && v.inFrame && !v.blocked));
  const f = await later('sam', 'blackbird');
  checkClock(f, 256);
  near(f.red.az, 200.99, 0.02);
  near(f.red.el, 11.06, 0.02);
  assert.ok(f.red.inFrame && !f.red.blocked);
  const g = await later('queenmaker', 'shandystone');
  checkClock(g, 284);
  near(g.hair, 72.64, 0.02);
  assert.ok(allShown(g) && g.moon.inFrame && !g.moon.blocked);
  assert.equal(await p.locator('[data-later]').isVisible(), false);
  // Old orbit study and chapter sky retain distinct starting points.
  const old = await visit('passage', 'wildwood');
  near(old.t, 0);
  await p.locator('[data-passage]').selectOption('14');
  near((await state()).t, 14);
  const again = await visit('first-thief', 'skirling');
  near(again.t, a.instant);
  await click('[data-wander-open]');
  await click('[data-leave-trial]');
  const free = await state();
  near(free.t, a.instant, 1e-5);
  for (const id of Object.keys(free.vectors)) near(delta(again.vectors[id], free.vectors[id]), 0, 1e-6);
  assert.equal(await p.locator('[data-length]').inputValue(), '-20');
  assert.equal(await p.locator('[data-epoch]').inputValue(), 'story');
  const field = p.locator('[data-model-day]');
  assert.equal(await field.inputValue(), '63');
  await field.fill('124');
  await field.press('Enter');
  const farther = await state();
  near(farther.t - free.t, 61, 1e-5);
  await p.locator('[data-epoch]').selectOption('study');
  near(farther.t - (await state()).t, 16 * 365.25, 1e-5);
  await p.locator('[data-epoch]').selectOption('story');
  near((await state()).t, farther.t, 1e-5);
});

test('Stellar chronology agrees with the Python ephemeris for all nine bodies and every dated sightline', async (t) => {
  const { p, state, click, visit } = await browserPage(t);
  const study = async () => { await state(); return p.evaluate(() => window.readChapter()); };
  const button = k => '[data-places] button:nth-child(' + k + ')';
  const after = async (selector, key, horizon) => {
    await click(selector);
    await p.waitForFunction(([k,h]) => document.querySelector('[data-choice=site]').value === k &&
      (!h || observatoryHorizon.ready(h)), [key,horizon]);
    return study();
  };
  const later = (k,h) => after('[data-later]',k,h);
  const visible = v => v.el > 0 && !v.blocked && v.inFrame;
  const shown = q => q.anchors.every(([,points]) => points.every(visible));
  const check = (q, day, i) => {
    assert.equal(q.stellar,true);
    assert.equal(q.day,day);
    near(q.midnight,day,1e-8);
    near(q.instant,rows[i][0],0.51/1440);
  };
  const start = await visit('thief','skirling');
  // publication/research/stellar.py --vectors. Day relative to reference
  // midnight, then rotated geocentric EQJ (AU) in Sun, Moon, planet order.
  const rows = [[-0.241666666667,[[0.6319378912,0.7633504499,-0.1211297217],[-0.002531266,0.0004707352,-0.0006900628],[0.7986708283,0.5479500253,0.0259155229],[0.629709316,1.4497025288,-0.3535866516],[-0.4025876034,-0.1780748598,-0.0657946969],[-0.651575484,-3.8820439376,1.1327962031],[9.1010266505,-1.0779331697,2.7240405776],[13.1935534275,-11.1393258776,7.3319259745],[2.6102215821,1.9032512013,0.2416040514]]],[-0.158333333333,[[0.630857439,0.7641259282,-0.1216702805],[-0.0025398467,0.0004252663,-0.0006802284],[0.7998323508,0.5504263657,0.0255825534],[0.6270122856,1.4503322921,-0.3545696264],[-0.4029250108,-0.1781707057,-0.06580988],[-0.6520450959,-3.8813973862,1.1324584166],[9.1000968976,-1.0767066401,2.7233965412],[13.1927010501,-11.1383046854,7.331356638],[2.608672928,1.9047791846,0.2407144058]]],[55.828472222223,[[-0.2610016116,0.8722793943,-0.3767142389],[-0.0026012676,-0.0002968004,-0.0005313002],[-0.6210433516,1.023990881,-0.5735919748],[-0.9604370007,0.8189433736,-0.5713848979],[-0.657056944,-0.4743658225,0.0046371284],[-1.129321387,-3.8422858601,1.0087308655],[8.3039111853,-0.6643873184,2.3969937054],[12.4524676752,-10.8640598942,7.0562169608],[1.3306670118,2.4682968594,-0.2596845874]]],[81.311111111112,[[-0.6377216289,0.6418006578,-0.3852061622],[-0.0025133148,0.0006652005,-0.0007692442],[-0.6658208648,0.3481075545,-0.2829414369],[-1.1762564328,0.1549062894,-0.384543886],[-0.6895550846,-0.7580789445,0.111566912],[-1.3150883543,-4.0925322674,1.0566119451],[7.967061699,-0.7558517179,2.3548692803],[12.1436865798,-11.0184980495,7.0381522148],[0.7343555419,2.4050262494,-0.3840815522]]],[97.652083333334,[[-0.8163973418,0.422879284,-0.3498469048],[0.0021576772,0.0012247862,0.0001999904],[-0.4880861945,0.4719667557,-0.2424711633],[-1.1045637334,-0.2279764995,-0.2176931047],[-0.6445260429,-0.96788837,0.2059713309],[-1.3707804492,-4.3202963366,1.1269503771],[7.8127645897,-0.8854949739,2.3683052729],[12.0082540953,-11.1885900056,7.0672679715],[0.4022479815,2.2775842987,-0.4231799105]]],[114.730555555556,[[-0.9311863136,0.1571159262,-0.2821695263],[-0.0013371125,-0.0022001299,0.0002430791],[-0.7724289295,0.5550030992,-0.3742786579],[-0.8957432173,-0.5224724179,-0.0419060923],[-0.5297906072,-1.1899410323,0.3216800041],[-1.3566907462,-4.5921121219,1.2301862441],[7.722474769,-1.0578550431,2.4127808664],[11.9384208253,-11.4032873259,7.1283484658],[0.1177337423,2.0931251127,-0.4327461636]]],[114.783333333335,[[-0.9314146044,0.1562599514,-0.2819172701],[-0.0013106989,-0.002212938,0.0002526605],[-0.7736802457,0.5546418202,-0.3746100986],[-0.8949451312,-0.5231748462,-0.0413935537],[-0.529321941,-1.1906102046,0.3220583621],[-1.3565203019,-4.5929817656,1.2305467877],[7.7223206471,-1.0584222392,2.4129609726],[11.9383311163,-11.4039854692,7.1285802412],[0.1169672739,2.0924967774,-0.4327310707]]],[158.079166666668,[[-0.8462258646,-0.5235870781,-0.0169675227],[-0.000511734,0.0024811707,-0.0007604105],[-1.158621786,-0.7029847474,-0.0680606577],[-0.1856371802,-0.6605672186,0.2301626851],[0.0839466347,-1.6213829333,0.6432941733],[-0.9435719599,-5.2736362495,1.5809483376],[7.8651970359,-1.5011260258,2.6178104369],[12.1366439646,-11.9543074966,7.3765692146],[-0.2628085445,1.5472855312,-0.3567080968]]],[192.821527777776,[[-0.4369197218,-0.8803703652,0.2104534269],[-0.0025514366,-0.0006054785,-0.0004624816],[-0.1286975148,-0.6426310255,0.2374887782],[0.0980895084,-0.3976556044,0.2101257209],[0.8268917641,-1.6649336483,0.8493688529],[-0.2708306516,-5.6161042018,1.8719401963],[8.3163157423,-1.6673248123,2.7957255764],[12.6361920239,-12.2070213228,7.5901941684],[-0.2502592416,1.218913724,-0.26823208]]]];
  const tested = await p.evaluate(times=>window.testOrbits(times),rows.map(([t])=>t));
  for (const [j,[,positions]] of rows.entries()) {
    assert.equal(tested[j].length,9);
    for (const [i,v] of positions.entries()) near(delta(v,tested[j][i]),0,2e-8);
  }
  // Geometric JPL Horizons EQJ vectors for 4 Vesta, Earth centre, 90-day steps
  // from 2035-10-12 00 TDB. Compare directions after the common rotation.
  const horizons = [[-3.22700647,-.12441056,.23903402],[-1.76804453,-1.63529546,-.40873147],
    [-.50460604,-1.24927127,-.29803549],[-.76268514,-1.06725939,-.33157714]];
  const samples = await p.evaluate(()=>window.testOrbits([0,90,180,270]));
  horizons.forEach(([x,y,z],i)=>{
    const a=-146*Math.PI/180;
    const eq=[x*Math.cos(a)-y*Math.sin(a), x*Math.sin(a)+y*Math.cos(a),z];
    const v=samples[i][8];
    assert.ok(dot(eq,v)/(Math.hypot(...eq)*Math.hypot(...v)) > Math.cos(.01*Math.PI/180));
  });
  // The story now opens at 21:30. Keep the independent 21:00 sightline
  // in stellar.py and test visibility at both ends of that half hour.
  const opening = await study();
  near(opening.instant,rows[1][0]+30/1440,0.51/1440);
  assert.ok(visible(opening.red) && shown(opening));
  // Sunset falls between minutes. Avoid rounding the interval from sunset.
  await p.locator('#wn-clock').evaluate((slider, minute) => {
    const step = slider.step;
    slider.step = 'any';
    slider.value = minute;
    slider.dispatchEvent(new Event('input'));
    slider.step = step;
  }, start.clock - 30);
  const thief = await study();
  check(thief,0,1);
  near(thief.spica,3.667,.004);
  near(thief.red.az,161.20,.02);
  near(thief.red.el,14.28,.02);
  assert.ok(visible(thief.red) && shown(thief));
  assert.equal(thief.anchors.flatMap(f=>f[1]).length,7);
  const rise = await after(button(1),'thief','skirling');
  check(rise,0,0);
  near(rise.moon.el,8.31,.02);
  near(rise.illuminated,71.73,.02);
  assert.ok(visible(rise.moon) && rise.moon.az<180);
  const crown = await later('crown');
  check(crown,56,2);
  near(crown.jewel.el,89.989,.003);
  near(crown.illuminated,38.22,.04);
  const all = await after(button(2),'crown','road');
  // The dating calculation uses 29 reference stars. The extra point in
  // the Swan’s far wing must also clear the illustrated horizon in this scene.
  assert.equal(all.anchors.flatMap(f=>f[1]).length,30);
  assert.equal(all.anchors.find(([k])=>k==='swan')[1].length,8);
  assert.ok(shown(all));
  assert.ok(visible((await after(button(3),'crown','road')).moon));
  const morning = await later('morning','wildwood');
  check(morning,81,3);
  near(morning.hilt.az,180.2,.12);
  near(morning.sun,-6.0,.03);
  assert.ok(morning.moon.el<0 && shown(morning));
  const horse = await later('stallion','kingsTower');
  check(horse,98,4);
  near(horse.sun,-8.106,.02);
  const next = await after(button(2),'stallion','kingsTower');
  near(next.instant-horse.instant,1/24);
  assert.ok(shown(horse) && shown(next));
  assert.ok(horse.anchors[0][1].every((v,i)=>v.el<next.anchors[0][1][i].el));
  const stars = await later('smuggler','dragonstone');
  check(stars,115,5);
  assert.ok(stars.moon.blocked);
  assert.equal(stars.anchors.find(([k])=>k==='ship')[1].length,8);
  assert.ok(stars.anchors.filter(([k])=>['ship','lantern'].includes(k)).flatMap(([,a])=>a).every(visible));
  const bay = await after(button(3),'smuggler','dragonstone');
  check(bay,115,6);
  assert.ok(visible(bay.moon));
  near(bay.moon.az,248.97,.03);
  const dorne = await later('queenmaker','shandystone');
  check(dorne,158,7);
  near(dorne.hair,86.72,.03);
  near(dorne.hairHeight,-18.5,.15);
  assert.match(await p.locator('[data-readout]').innerText(),/Eye 22° below.*Hair 23° below/s);
  assert.ok(dorne.moon.el>42 && dorne.anchors.every(([,list])=>list.every(v=>v.el<0)));
  const sea = await later('sam','blackbird');
  check(sea,193,8);
  assert.ok(visible(sea.red));
  near(sea.red.az,281.56,.02);
  near(sea.red.el,22.17,.02);
  const control = p.locator('[data-clock-choice]');
  await control.selectOption('first');
  await p.waitForFunction(()=>window.readChapter().day===256);
  assert.ok(p.url().endsWith('#first-sam'));
  await control.selectOption('stellar');
  await p.waitForFunction(()=>window.readChapter().day===193);
  near((await study()).red.az,sea.red.az);
  await visit('thief','skirling');
  await click('[data-wander-open]');
  await click('[data-leave-trial]');
  const free = await state();
  near(free.t,start.t,1e-7);
  for (const id of Object.keys(free.vectors)) near(delta(start.vectors[id],free.vectors[id]),0,1e-6);
  assert.equal(await p.locator('[data-epoch]').inputValue(),'stellar');
  const field = p.locator('[data-model-day]');
  assert.equal(await field.inputValue(),'0');
  await field.fill('-10');
  await field.press('Enter');
  near((await state()).t-free.t,-10,1e-5);
  await field.fill('81');
  await field.press('Enter');
  near((await state()).t-free.t,81,1e-5);
});

test('The two faint wanderers can be found, tracked and compared without naming them in-world', async (t) => {
  const { p, state, click, visit } = await browserPage(t);
  for (const [id, label, name] of [['w6','Unnamed 5','Uranus'], ['w7','Unnamed 6','Vesta']]) {
    await p.goto('about:blank');
    await visit('wanderers', 'oldtown');
    await click('[data-tradition="0"]');
    const entry = p.locator('[data-light='+id+']');
    assert.ok((await entry.getAttribute('aria-label')).startsWith(label));
    await entry.click();
    assert.equal((await state()).face,id);
    const jump = p.locator('[data-action=visible]');
    for (let count = 0; count < 3 && await jump.isVisible(); count++) await jump.click();
    const seen = await state();
    assert.equal(seen.labels[id], '');
    assert.match(await p.locator('[data-readout]').innerText(),/up/);
    await click('[data-tradition="3"]');
    const compare = await state();
    assert.equal(compare.labels[id], name);
    assert.deepEqual(compare.vectors[id],seen.vectors[id]);
    await click('[data-paths]');
    await p.locator('#wn-year').fill(String((Math.round(seen.angle) + 90) % 360));
    const next = await state();
    assert.equal(next.face,id);
    assert.ok(delta(next.vectors[id],seen.vectors[id]) > 0.001, JSON.stringify({id, before:seen.angle, after:next.angle,
      t1:seen.t, t2:next.t, difference:delta(next.vectors[id],seen.vectors[id])}));
  }
  await visit('thief', 'skirling');
  assert.equal(await p.locator('[data-book]').isChecked(),false);
  await click('[data-wander-open]');
  await click('[data-leave-trial]');
  for (const [width, height] of [[320,568],[568,320],[390,844],[768,1024],[844,390],[1121,780],[1366,768]]) {
    await p.setViewportSize({width, height});
    const layout = await p.evaluate(() => {
      const row = document.querySelector('#wn-watches'), btns = [...row.querySelectorAll('button,select,input')];
      const covered = btns.filter(el => {
        if (!el.getClientRects().length) return false;
        const {left,right,top,bottom} = el.getBoundingClientRect();
        const at = document.elementFromPoint((left+right)*0.5,(top+bottom)*0.5);
        return left < 0 || right > innerWidth+1 || !el.contains(at);
      });
      return [row.scrollWidth > row.clientWidth+1, ...covered.map(el => el.outerHTML.slice(0,68))];
    });
    assert.deepEqual(layout,[false],width+'×'+height+': '+layout);
  }
});

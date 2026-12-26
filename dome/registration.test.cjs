// Run from the repository with node --test dome/registration.test.cjs.
// Playwright and a local Chrome install are only required for this check.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const here = (file) => path.join(__dirname, file);
// The old map stopped at the equator. These twelve positions south of
// it complete the independent reference data (HIP, RA, declination).
// https://github.com/ofrohn/d3-celestial/blob/master/data/stars.6.json
// See ../reference/LICENSE-d3-celestial.txt for the copyright and licence.
const south = [
  [65474, 201.2982, -11.1613],
  [66249, 203.6733, -0.5958],
  [61941, 190.4152, -1.4494],
  [69701, 214.0036, -6.0005],
  [69427, 213.2239, -10.2737],
  [64238, 197.4875, -5.539],
  [24436, 78.6345, -8.2016],
  [24674, 79.4016, -6.8444],
  [23875, 76.9624, -5.0864],
  [26241, 83.8583, -5.9099],
  [26311, 84.0534, -1.2019],
  [25930, 83.0017, -0.2991],
];

// This function runs inside the existing renderer closure in a test browser.
// Only the in-memory response is instrumented. The viewer has no test globals.
function checkSky(cats) {
  const all = Array.from(
    new Set(
      [false, true].flatMap((state) => {
        higher.checked = state;
        return ['0', '1'].flatMap((mode) => {
          culture.value = mode;
          return maps();
        });
      }),
    ),
  );
  face.value = 'sky';
  const allPins = new Set(all.flatMap(plate => plate.ids));
  const metrics = {
    catalogue: count,
    plates: all.length,
    anchors: 0,
    unique: allPins.size,
    assigned: all.reduce((n,plate) => n + plate.ids.length, 0),
    knots: 0,
    hipMaxArcsec: 0,
    nearestProblems: [],
    triangles: 0,
    folded: 0,
    projectionTests: 0,
    inFrame: 0,
    registrationError: 0,
    rasterError: 0,
    roundTrip: 0,
    altitudeError: 0,
    dates: 0,
    focus: 0,
    cropped: 0,
    visibleGroups: {},
    wrongCamera: 0,
    errors: [],
  };
  const refs = new Map(cats.map(([hip, a, b]) => [hip, eq(a * R, b * R)]));
  const norm = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const pts = [];
  for (const plate of all) {
    if (
      plate.hip.length !== plate.ids.length ||
      plate.titles.length !== plate.ids.length ||
      plate.ids.length < plate.pins.length
    )
      metrics.errors.push('Mismatched landmark list ' + plate.art);
    if (plate.img.naturalWidth !== plate.W || plate.img.naturalHeight !== plate.H)
      metrics.errors.push('Image size ' + plate.art);
    for (const [a, b, c] of plate.triangles) {
      metrics.triangles++;
      if (dot(cross(add(b.v, a.v, -1), add(c.v, a.v, -1)), plate.center) <= 0) metrics.folded++;
    }
    metrics.knots += plate.vertices.length;
    for (let j = 0; j < plate.ids.length; j++) {
      const id = plate.ids[j], v = V(id), ref = refs.get(plate.hip[j]);
      if (!ref) throw Error('Missing reference star ' + plate.hip[j]);
      const diff = norm(v, ref);
      metrics.hipMaxArcsec = max(metrics.hipMaxArcsec, ((2 * asin(diff * 0.5)) / R) * 3600);
      if (stars.some((s, i) => i !== id && norm(s.v, ref) < diff - 1e-8))
        metrics.nearestProblems.push(plate.hip[j]);
      if (j >= plate.pins.length) continue;
      metrics.anchors++;
      const [px, py] = plate.pins[j];
      const vertex = plate.vertices.find((a) => a.x === px && a.y === py);
      if (!vertex || !ref) {
        metrics.errors.push('Missing pin or catalogue match for ' + plate.art + ' ' + j);
        continue;
      }
      const trio = plate.triangles.find((tr) => tr.includes(vertex));
      pts.push({ vertex, v, px, py, trio });
    }
  }
  for (const location of Array.from(site.options, (o) => o.value)) {
    site.value = location;
    setObserver();
    const lat = latitude() * R;
    const seen = new Set();
    for (let m = 0; m < observer.length + 10; m += 10) {
      clock = min(observer.length, m);
      basis();
      metrics.dates++;
      const hour = meridian(clock);
      for (const i of allPins) {
        const v = V(i),
          d = asin(v[2]),
          a = atan2(v[1], v[0]);
        const pred = asin(sin(lat) * sin(d) + cos(lat) * cos(d) * cos(hour - a)) / R;
        metrics.altitudeError = max(metrics.altitudeError, abs(pred - bearing(v)[1]));
      }
      for (const dims of [
        [760, 479],
        [1440, 681],
        [320, 332],
        [390, 606],
      ]) {
        w = dims[0];
        usableHeight = h = dims[1];
        ratio = 1;
        face.value = 'sky';
        basis();
        const poses = [
          [-27, 30.78, 75],
          [180, 90, domeFov()],
          [63, 34, 32],
          [120, 70, 50],
        ];
        const targets = [...Object.keys(envelopes), 'eye'].map((key) => [key, true]);
        targets.push(['crown', false]);
        for (const [k, tall] of targets) {
          higher.checked = tall;
          culture.value = '0';
          const cam = focusPose(k);
          culture.value = '1';
          const match = focusPose(k);
          if (cam.some((a, i) => abs(a - match[i]) > 1e-10)) metrics.wrongCamera++;
          poses.push(cam);
          [az, el, fov] = cam;
          basis();
          if (k !== 'eye' && envelopes[k].every((p) => dot(p, vert) > 0.095)) {
            seen.add(k);
            metrics.focus++;
            const clip = envelopes[k].some((p) => {
              const [x, y] = proj(p);
              return x < 0 || x > w || y < 0 || y > h;
            });
            if (clip) {
              metrics.cropped++;
              metrics.errors.push('Cropped ' + [location, clock, k, isHigh(), dims].join(' '));
            }
          }
        }
        poses.push([180, 82, overheadFov()]);
        for (const pose of poses) {
          face.value = pose === poses.at(-1) ? 'zenith' : 'sky';
          [az, el, fov] = pose;
          basis();
          for (const { vertex, v, trio, px, py } of pts) {
            if (dot(v, forward) < -0.4) continue;
            const star = proj(v),
              pin = proj(vertex.v);
            const err = hypot(star[0] - pin[0], star[1] - pin[1]);
            metrics.projectionTests++;
            metrics.registrationError = max(metrics.registrationError, err);
            if (star[0] < 0 || star[0] > w || star[1] < 0 || star[1] > h || dot(v, vert) < 0) continue;
            metrics.inFrame++;
            metrics.roundTrip = max(metrics.roundTrip, norm(inv(...star), v));
            // Independently apply the image-to-screen triangle's affine transform.
            const [a, b, c] = trio,
              A = proj(a.v),
              B = proj(b.v),
              C = proj(c.v);
            const rx = (px - a.x) / (b.x - a.x),
              ry = (py - a.y) / (c.y - a.y);
            const X = A[0] + rx * (B[0] - A[0]) + ry * (C[0] - A[0]),
              Y = A[1] + rx * (B[1] - A[1]) + ry * (C[1] - A[1]);
            metrics.rasterError = max(metrics.rasterError, hypot(X - star[0], Y - star[1]));
          }
        }
      }
    }
    metrics.visibleGroups[location] = [...seen];
  }
  // Exercise latitude, orbital phase and solar declination independently.
  site.value = 'jaime';
  face.value = 'zenith';
  const pole = V(46).slice(),
    mu = V(topJewel);
  metrics.seasons = 0;
  metrics.daytime = 0;
  metrics.culminationError = 0;
  const options = (el) => Array.from(el.options, (o) => o.value);
  for (const lat of options(observerLat))
    for (const year of options(orbit))
      for (const sun of options(sunPath)) {
        observerLat.value = lat;
        orbit.value = year;
        sunPath.value = sun;
        setObserver();
        clock = observer.transit;
        const { best, transit, length } = observer;
        if (transit > length) metrics.daytime++;
        if (best < 0 || best > length) metrics.errors.push('Time beyond night');
        w = 760;
        h = usableHeight = 479;
        az = 180;
        el = 82;
        fov = overheadFov();
        basis();
        const miss = acos(clamp(dot(vert, mu), -1, 1)) / R;
        const expected = abs(+lat - asin(mu[2]) / R);
        metrics.culminationError = max(metrics.culminationError, abs(miss - expected));
        if (norm(pole, V(46)) > 0 || abs(solarAltitude(0)) > 1e-6 || abs(solarAltitude(length)) > 1e-6)
          metrics.errors.push('Sky basis');
        const maxHeight = dot(mu, vert);
        clock = best;
        basis();
        const sample = dot(mu, vert);
        if (sample > maxHeight + 1e-9 || (transit <= length && abs(sample - maxHeight) > 1e-9))
          metrics.errors.push('Selected crossing');
        for (let minute = 0; minute <= length; minute += 15) {
          const phi = +lat * R;
          if (dot(mu, eq(meridian(minute), phi)) > sample + 1e-9)
            metrics.errors.push('A higher moment was available');
        }
        if (+lat === 39 && +year === 330) {
          if (+sun === 20 && sun !== 'base' && round(transit - length) !== 34) metrics.errors.push('Short night');
          if (+sun === -20) {
            if (round(length - transit) !== 104 || miss >= 0.02) metrics.errors.push('Long night');
            const crescent = possibleMoon();
            if (!crescent || abs(bearing(crescent)[1] - 11.26) > 0.1 || dot(crescent, sunDirection) < 0.6)
              metrics.errors.push('Trial Moon');
            if (
              abs(bearing(V(14))[1] - 31.4) > 0.16 ||
              abs(bearing(V(18))[1] - 35.06) > 0.16 ||
              abs(bearing(V(184))[1] - 40.53) > 0.16
            )
              metrics.errors.push('Other chapter clues');
          }
        }
        metrics.seasons++;
      }
  metrics.groups = Object.keys(envelopes);
  return metrics;
}

test('Both traditions retain their registered stars and tracings from dusk to dawn', async (t) => {
  const cats = JSON.parse(fs.readFileSync(here('../reference/stars.json'), 'utf8')).concat(south);
  const source = fs.readFileSync(here('sky.js'), 'utf8');
  const end = /\}\)\(\);\s*$/;
  assert.match(source, end, 'Expected the viewer closure to end here');
  const instrumented = source.replace(end, () => 'window.checkSky=' + checkSky.toString() + ';\n})();');
  const browser = await chromium.launch({ channel: process.env.SKY_BROWSER || 'chrome', headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.route('**/sky.js', (r) => r.fulfill({ contentType: 'text/javascript', body: instrumented }));
  await page.goto(pathToFileURL(here('index.html')).href, { waitUntil: 'load' });
  const place = page.locator('[data-choice="site"]');
  const daylight = page.locator('[data-study="day"]');
  const point = page.locator('[data-study="high"]');
  const result = page.locator('[data-study="result"]');
  const clock = page.locator('#wn-clock');
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    for (const view of ['54', 'jaime']) {
      await place.selectOption(view);
      const box = await page.locator('canvas').boundingBox();
      const footer = await page.locator('footer').boundingBox();
      assert.ok(footer.y >= box.y + box.height - 1, 'Time controls moved above the sky');
      assert.ok(footer.y + footer.height <= height + 1, 'Time controls extend off screen');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    }
    assert.match(await result.innerText(), /1h 44m before dawn/);
    const time = await clock.inputValue();
    await point.uncheck();
    assert.equal(await clock.inputValue(), time, 'Changing the drawing moved the clock');
    await point.check();
    await daylight.selectOption('20');
    assert.match(await result.innerText(), /34m after dawn/);
    assert.equal(await clock.inputValue(), await clock.getAttribute('max'));
    await daylight.selectOption('-20');
    assert.equal(await clock.inputValue(), time);
    await point.uncheck();
    await place.selectOption('54');
  }
  const data = await page.evaluate((cats) => window.checkSky(cats), cats);
  assert.deepEqual(errors, []);
  assert.deepEqual(data.errors, []);
  assert.deepEqual([data.plates, data.unique, data.assigned, data.anchors], [16, 87, 124, 112]);
  assert.ok(data.dates >= 631 && data.inFrame > 0, 'Missing site or time samples');
  assert.deepEqual(data.nearestProblems, [], 'Wrong catalogue match');
  assert.ok(data.hipMaxArcsec < 30, 'Check the HIP identifiers and quantised positions');
  assert.equal(data.folded, 0, 'A mesh triangle changed orientation');
  assert.equal(data.wrongCamera, 0, 'The view shifted between traditions');
  assert.equal(data.cropped, 0, 'A complete figure was cropped in its own view');
  // A full figure may stay below the horizon on a particular date.
  const everSeen = new Set(Object.values(data.visibleGroups).flat());
  for (const key of data.groups) assert.ok(everSeen.has(key), 'No complete view of ' + key);
  for (const [site, seen] of Object.entries(data.visibleGroups)) {
    for (const key of ['ship', 'ice', 'crown', 'horse'])
      assert.ok(seen.includes(key), 'Never completely visible at ' + site + ' · ' + key);
  }
  for (const name of ['registrationError', 'rasterError', 'altitudeError', 'roundTrip', 'culminationError']) {
    assert.ok(data[name] < 1e-6, name + ' reached ' + data[name]);
  }
  t.diagnostic(
    data.plates +
      ' plates, ' +
      data.anchors +
      ' landmarks, ' +
      data.unique +
      ' unique stars, ' +
      data.dates +
      ' site and time samples, ' +
      data.inFrame +
      ' visible projections',
  );
  assert.ok(data.seasons >= 200 && data.daytime > 0, 'Missing combinations of latitude, orbit and daylight');
  t.diagnostic(data.seasons + ' trial skies, ' + data.daytime + ' with upper transit outside the night');
  t.diagnostic(
    'Largest calculated offset in pixels ' + Math.max(data.registrationError, data.rasterError).toExponential(2),
  );
});

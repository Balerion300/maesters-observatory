// Extract the exact registered spherical meshes from the dome and the actual
// geometry used to bake the panoramas. The film never captures the UI.
'use strict';
const fs = require('node:fs'),
  path = require('node:path');
const { pathToFileURL } = require('node:url');
const out = path.resolve(process.env.OBS_RENDER_TEMP || 'cache');
const src = path.resolve(__dirname, '../dome');
fs.mkdirSync(out, { recursive: true });
const save = (name, obj) => fs.writeFileSync(path.join(out, name), JSON.stringify(obj));
function exportSky() {
  const distinct = new Set();
  for (const h of [false, true])
    for (const mode of ['0', '1']) {
      higher.checked = h;
      culture.value = mode;
      for (const f of maps()) distinct.add(f);
    }
  const mesh = {};
  for (const f of distinct) {
    const idx = new Map(f.vertices.map((v, i) => [v, i]));
    mesh[f.art] = {
      ids: f.ids,
      key: f.key,
      center: f.center,
      radius: f.ext,
      edge: f.edge,
      uv: f.pins.map(([x, y]) => [f.reflected ? 1 - x / f.W : x / f.W, y / f.H]),
      trace: [f.trace, ...(f.more || [])].filter(Boolean),
      nominal: f.gain,
      vertices: f.vertices.map((p) => [...p.v, f.reflected ? 1 - p.x / f.W : p.x / f.W, p.y / f.H]),
      faces: f.triangles.map((q) => q.map((v) => idx.get(v))),
    };
  }
  const setups = {};
  for (const key of ['54', '26', 'sunspear', '62', 'davos', 'arianne', 'jon', 'dunk', 'jaime', 'morning']) {
    setPlace(key, true);
    basis();
    const loc = {
      lat: observer.lat,
      lon: observer.lon,
      lst: meridian(0) / R,
      clock,
      length: observer.length,
      defaultLST: (meridian(clock) / R + 720) % 360,
    };
    loc.horizon = Object.fromEntries(maps().map((f) => [f.art, bearing(f.center)]));
    loc.moon = possibleMoon();
    if (key === 'arianne') {
      loc.sun = decemberSky('Sun',clock);
      loc.rise = Array.from({length:76},(_,i)=>[possibleMoon(clock+i),decemberSky('Sun',clock+i)]);
    }
    loc.moonPos = loc.moon ? bearing(loc.moon) : null;
    setups[key] = loc;
  }
  return {
    stars: stars.map(({ v, mag, bv }) => [...v, mag, bv]),
    cloud: skyCatalogue.cloud,
    mesh,
    setups,
    cloudPair,
  };
}
async function sky() {
  const { chromium } = require('playwright');
  const source = fs.readFileSync(path.join(src, 'sky.js'), 'utf8');
  const changed = source.replace(/\}\)\(\);\s*$/, () => 'window.extract=' + exportSky.toString() + ';\n})();');
  const browser = await chromium.launch({ channel: process.env.SKY_BROWSER || 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 640, height: 480 }, reducedMotion: 'reduce' });
    await page.route('**/sky.js', (r) => r.fulfill({ contentType: 'text/javascript', body: changed }));
    await page.goto(pathToFileURL(path.join(src, 'index.html')).href);
    const a = await page.evaluate(() => window.extract());
    save('heavens.json', a);
    console.log(Object.keys(a.mesh).length, 'figures,', a.stars.length, 'stars');
  } finally {
    await browser.close();
  }
}
const materials = [
  'matte',
  'stone',
  'roof',
  'gold',
  'ice',
  'snow',
  'land',
  'water',
  'wood',
  'leaf',
  'sand',
  'earth',
  'street',
  'fire',
  'cloth',
  'slate',
  'tile',
  'marble',
  'ash',
  'fused',
  'glass',
  'polished',
  'painted',
  'bough',
];
function hash(x) {
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
}
function geometry(name, panorama = false) {
  const model = require('../dome/workshop/places.cjs')[name];
  if (!model) throw Error('Missing location ' + name);
  let salt = model.seed;
  const rnd = (a = 0, b = 1) => a + (b - a) * hash(salt++);
  // A moving shot can start nearer the same structure than the static lookout.
  const [east, north] = (!panorama && model.cineAt) || model.at || [0, 0],
    eye = model.eye;
  const info = {
    east,
    north,
    eye,
    glows: [],
    lamps: [],
    smoke: [],
    fires: [],
    light: model.light ?? -52,
    fog: model.fog ?? 480,
    ground: null,
  };
  const stem = (panorama ? 'view-' : '') + name;
  if (panorama) {
    info.pose = model.pose;
    info.spots = [];
    info.key = name;
  }
  const destination = fs.openSync(path.join(out, stem + '.tri'), 'w');
  const smooth = name === 'dragonstone' || name === 'castleyard' || name === 'cressen';
  info.shaped = smooth;
  const stride = smooth ? 20 : 16;
  const block = new ArrayBuffer(stride * 3 * 65536),
    floats = new Float32Array(block),
    packed = new Uint32Array(block);
  let i = 0,
    total = 0,
    skip = false;
  function flush() {
    fs.writeSync(destination, new Uint8Array(block, 0, i * 4));
    total += (i * 4) / (stride * 3);
    i = 0;
  }
  function point(p, c, normal) {
    floats[i++] = p[0] - east;
    floats[i++] = p[1] - north;
    floats[i++] = p[2];
    packed[i++] = c;
    if (smooth)
      packed[i++] = normal
        ? clip(128 + normal[0] * 127) |
          (clip(128 + normal[1] * 127) << 8) |
          (clip(128 + normal[2] * 127) << 16) |
          0xff000000
        : 0;
  }
  const clip = (x) => Math.min(255, Math.max(0, Math.round(x)));
  function face(pts, c, m = 'matte', s = 1, normals) {
    if (skip) return;
    const index = materials.indexOf(m);
    if (index < 0) throw Error(m);
    const code = clip(c[0] * s) | (clip(c[1] * s) << 8) | (clip(c[2] * s) << 16) | ((index + 1) << 24);
    for (let n = 2; n < pts.length; n++) {
      if (i === floats.length) flush();
      point(pts[0], code, normals?.[0]);
      point(pts[n - 1], code, normals?.[n - 1]);
      point(pts[n], code, normals?.[n]);
    }
  }
  const add =
    (list) =>
    (x, y, z, ...args) =>
      list.push([x - east, y - north, z, ...args]);
  const t = require('../dome/workshop/masonry.cjs')({
    east,
    north,
    eye,
    rnd,
    cinema: !panorama,
    face,
    glow: add(info.glows),
    pool: add(info.lamps),
    keyPool: add(info.fires),
    mist: add(info.smoke),
    plane: (z, c, type) => {
      info.ground = { z, c, type };
    },
    sight(label, x, y, z, fov = 66, lift = 0) {
      if (!panorama) return;
      const angle = (a, b) => Math.round((Math.atan2(a, b) * 18000) / Math.PI) / 100;
      const u = x - east,
        v = y - north;
      info.spots.push([label, angle(u, v), angle(z - eye, Math.hypot(u, v)), fov, lift]);
    },
  });
  const tree = t.oak;
  if (name === 'shandystone' || name === 'winterfell')
    t.oak = (...p) => {
      if (!p[5] && !p[6]) return tree(...p);
      skip = true;
      tree(...p);
      skip = false;
      require('./trees.cjs')(t, ...p);
    };
  const detail = require('./details.cjs');
  const pine = t.pine;
  if (name === 'winterfell')
    t.pine = (x, y, z, h, c, fine) => {
      if (y <= 0 || Math.hypot(x, y) > 130) return pine(x, y, z, h, c, fine);
      skip = true;
      pine(x, y, z, h, c, fine);
      skip = false;
      detail.needles(t, x, y, z, h, c || [11, 22, 34]);
    };
  try {
    model.build(t);
    flush();
  } finally {
    fs.closeSync(destination);
  }
  save(stem + '.json', info);
  console.log(name, total, 'triangles,', info.glows.length, 'lights,', info.smoke.length, 'plumes');
}
(async () => {
  const items = process.argv.slice(2);
  const panorama = items[0] === '--lookout';
  if (panorama) items.shift();
  if (!items.length || items.includes('sky')) await sky();
  for (const n of items.length
    ? items
    : ['winterfell', 'dragonstone', 'shandystone', 'walltop', 'oldtown', 'standfast', 'sunspear', 'kingsTower']) {
    if (n !== 'sky') geometry(n, panorama);
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

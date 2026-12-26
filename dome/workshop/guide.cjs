// Static plates for the Westeros.org guide. The dome owns the artwork,
// star positions, knots, comparison lines and orbital model. No dependency
// on a browser, Python or an external data service at reading time.
'use strict';
const fs = require('node:fs'),
  path = require('node:path'),
  sharp = require('sharp');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const { execFileSync } = require('node:child_process');
const src = fs.realpathSync(path.resolve(__dirname, '..'));
const out = path.join(src, 'guide');
const artDir = path.join(out, 'figures');
const { PI, sin, cos, atan2, acos, hypot, max, min, abs, round, floor, ceil } = Math;
let arcs, rotation, red, moon, groups, plates, stars, mesh, catalog, cloudPair;

// Run inside the renderer only during this offline export. No new interface
// or debug data is exposed in the browser edition.
function extractFigures() {
  const groupsOut = {},
    mesh = {},
    plates = {},
    starsOut = {};
  for (const [k, v] of Object.entries(groups)) {
    const model = { ...v, key: k };
    groupsOut[k] = {
      ids: v.ids,
      names: v.names,
      earth: figurePaths(model, true),
    };
  }
  for (const high of [false, true])
    for (const mode of ['0', '1']) {
      higher.checked = high;
      culture.value = mode;
      for (const f of maps()) {
        if (mesh[f.art]) continue;
        const idx = new Map(f.vertices.map((v, i) => [v, i]));
        mesh[f.art] = {
          key: f.key,
          ids: f.ids,
          west: figurePaths(f, false),
          edge: f.edge,
          uv: f.pins.map(([x, y]) => [f.reflected ? 1 - x / f.W : x / f.W, y / f.H]),
          vertices: f.vertices.map((p) => [...p.v, f.reflected ? 1 - p.x / f.W : p.x / f.W, p.y / f.H]),
          faces: f.triangles.map((tr) => tr.map((p) => idx.get(p))),
        };
        plates[f.art] = [f.key, f.titles];
        f.ids.forEach((id, j) => {
          starsOut[id] = { n: f.labels[j], hip: f.hip[j] };
        });
      }
    }
  setPlace('arianne', true);
  const moon = possibleMoon(clock);
  setPlace('passage', true);
  const red = Array.from({ length: 57 }, (_, i) => wanderer(i - 28, openingMinute()));
  return {
    mesh,
    catalog: stars.map(({ v, mag }) => [...v, mag]),
    stars: starsOut,
    groups: groupsOut,
    plates,
    red,
    moon,
    cloudPair,
  };
}
async function collect() {
  const raw = fs.readFileSync(path.join(src, 'sky.js'), 'utf8');
  const code = raw.replace(
    /\}\)\(\);\s*$/,
    () => 'window.extractGuide=' + extractFigures.toString() + ';\n})();',
  );
  const b = await chromium.launch({ channel: process.env.SKY_BROWSER || 'chrome', headless: true });
  try {
    const page = await b.newPage({ viewport: { width: 640, height: 480 }, reducedMotion: 'reduce' });
    await page.route('**/sky.js', (r) => r.fulfill({ contentType: 'text/javascript', body: code }));
    await page.goto(pathToFileURL(path.join(src, 'index.html')).href);
    ({ mesh, catalog, stars, groups, plates, red, moon, cloudPair } = await page.evaluate(() =>
      window.extractGuide(),
    ));
  } finally {
    await b.close();
  }
  if (
    Object.keys(mesh).length !== 16 ||
    Object.keys(groups).length !== 11 ||
    Object.keys(stars).length !== 87
  )
    throw Error('Check the guide inventory');
  const positions = Object.fromEntries(Object.keys(stars).map((id) => [id, pos(id)]));
  const result = JSON.parse(
    execFileSync(process.env.PYTHON || 'python', ['-B', path.join(__dirname, 'guide_iau.py')], {
      input: JSON.stringify(positions),
      encoding: 'utf8',
    }),
  );
  ({ arcs, rotation } = result);
  const genitives = {
    Vir: 'Virginis',
    Leo: 'Leonis',
    Per: 'Persei',
    Ori: 'Orionis',
    UMa: 'Ursae Majoris',
    Com: 'Comae Berenices',
    Her: 'Herculis',
    UMi: 'Ursae Minoris',
    CrB: 'Coronae Borealis',
    Cyg: 'Cygni',
  };
  for (const [id, s] of Object.entries(stars)) {
    s.ia = result.stars[id];
    let [prefix, region] = s.n.split(' ');
    if (genitives[region]) s.n = prefix + ' ' + genitives[region];
  }
  const segments = (lines) =>
    new Set(lines.flatMap((ids) => ids.slice(1).map((id, i) => min(id, ids[i]) + '-' + max(id, ids[i]))));
  for (const g of Object.values(mesh)) {
    const a = segments(g.west),
      b = segments(groups[g.key].earth);
    g.edges = [a.size, [...a].filter((s) => b.has(s)).length, b.size];
    g.c = {};
    for (const i of g.ids) {
      const area = stars[i].ia;
      if (!names[area]) throw Error('Unknown IAU region ' + area);
      g.c[area] = (g.c[area] || 0) + 1;
    }
  }
}
const sub = (a, b) => a.map((v, i) => v - b[i]),
  add = (a, b, s = 1) => a.map((v, i) => v + s * b[i]),
  times = (a, s) => a.map((v) => s * v),
  dot = (a, b) => a.slice(0, 3).reduce((s, v, i) => s + v * b[i], 0),
  unit = (a) => times(a, 1 / hypot(...a)),
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const pos = (i) => catalog[i].slice(0, 3);
function guidePoint(f, id) {
  // Intersect the star's ray with a face of the unmodified illustration mesh.
  // Barycentric weights give the corresponding pixel on the artist's template.
  const star = pos(id);
  for (const [i, j, k] of f.faces) {
    const [a, b, c] = [i, j, k].map(t => f.vertices[t]);
    const d = dot(a, cross(b, c));
    if (abs(d) < 1e-14) continue;
    const u = dot(star, cross(b, c)) / d;
    const v = dot(star, cross(c, a)) / d;
    const w = dot(star, cross(a, b)) / d;
    if (min(u, v, w) < -1e-8) continue;
    return [3, 4].map(t => (a[t] * u + b[t] * v + c[t] * w) / (u + v + w));
  }
  throw Error('Star '+id+' is outside the illustration mesh');
}
const ext = (pts) => {
  let x = pts.map((p) => p[0]),
    y = pts.map((p) => p[1]);
  return [min(...x), min(...y), max(...x), max(...y)];
};
const base = { horse: 'stallion' };
// Gnomonic projection, rotated so the artist's up direction reads upright.
// All cultural variants in a field share exactly the same projection.
function mapFor(key) {
  let high = key === 'high',
    group = high ? 'crown' : key;
  let g = groups[group],
    f = mesh[high ? 'high-crown' : base[key] || key],
    links = Object.keys(mesh).filter((k) => mesh[k].key === group && mesh[k].uv.length === f.uv.length);
  let c = unit(g.ids.map(pos).reduce((a, b) => add(a, b))),
    west = unit(cross(c, [0, 0, 1])),
    south = unit(cross(c, west));
  const xy = (v) => [dot(v, west) / dot(v, c), dot(v, south) / dot(v, c)];
  let A = 0,
    B = 0,
    C = 0,
    D = 0;
  for (let v of f.vertices) {
    let [x, y] = xy(v),
      u = v[3] - 0.5,
      w = v[4] - 0.5;
    A += u * x;
    B += u * y;
    C += w * x;
    D += w * y;
  }
  let rot = atan2(B - C, A + D) + ({ sword: -0.86, lantern: 0.19, maid: -0.17, ice: 0.03 }[key] || 0);
  function p(v) {
    const [x, y] = xy(v);
    return [x * cos(rot) + y * sin(rot), y * cos(rot) - x * sin(rot)];
  }
  const arts = links.flatMap((k) => mesh[k].edge),
    earth = [...new Set(g.earth.flat())].map(pos);
  let starsArt = [...arts, ...f.ids.slice(0, f.uv.length).map(pos), ...(key == 'maid' ? [moon, red[0], red.at(-1)] : [])],
    [l, b, r, t] = ext(starsArt.map(p)),
    [ll, bb, rr, tt] = ext(earth.map(p));
  let unitHeight = t - b;
  let margin = unitHeight * 0.088;
  let e = min(r - l, t - b) * 0.19;
  let L = min(l, max(ll, l - e)) - margin,
    R = max(r, min(rr, r + e)) + margin,
    U = min(b, max(bb, b - e)) - margin,
    V = max(t, min(tt, t + e)) + margin;
  let h = V - U,
    w = R - L;
  // The Santa Fe replay and enlarged Spica chart share this projection.
  // Hold their coordinate frame fixed when a new artist changes the silhouette.
  if (key === 'maid') {
    rot = 0.9749129762833052;
    L = -0.21708007281761582;
    U = -0.3611965359889024;
    h = 0.6742384457182129;
    w = 0.379732556189881;
  }
  const flat = (v) => {
    let [x, y] = p(v);
    return [(x - L) / h, (y - U) / h];
  };
  return { g, f, c, links, flat, w: w / h, h };
}
// NASA/JPL Horizons. Astrometric ICRF, Earth centre (500@399), degrees,
// 2014-04-15 07:45:40 UT. IDs 499 and 301. Independent of the trial clocks.
const eclipse = [
  [195.866481926, -4.31953717],
  [203.141807192, -9.974879748],
];
function fromRaDec([a, b]) {
  let r = (a * PI) / 180,
    d = (b * PI) / 180;
  return [cos(r) * cos(d), sin(r) * cos(d), sin(d)];
}

const num = (x) => round(x * 1000),
  point = (v) => v.map(num);
const names = {
  Dra: 'Draco',
  Cep: 'Cepheus',
  Cas: 'Cassiopeia',
  Per: 'Perseus',
  UMa: 'Ursa Major',
  Vir: 'Virgo',
  Eri: 'Eridanus',
  Leo: 'Leo',
  Ori: 'Orion',
  LMi: 'Leo Minor',
  Her: 'Hercules',
  Cyg: 'Cygnus',
  Com: 'Coma Berenices',
  UMi: 'Ursa Minor',
  CrB: 'Corona Borealis',
};
const alt = {
  rider: 'Ice Dragon & rider',
  cradle: 'Cradle',
  lord: 'Horned Lord',
  'high-crown': 'High Crown',
  'hanging-cradle': 'Hanging Cradle',
};
function IAU(l, b) {
  let x = (l * PI) / 180,
    y = (b * PI) / 180;
  let v = add(add(times(rotation[0], cos(x) * cos(y)), rotation[1], sin(x) * cos(y)), rotation[2], sin(y));
  return v;
}
function edges(t) {
  let { c, flat, w, f, h } = t,
    regions = Object.keys(f.c),
    out = [],
    far = cos(Math.min(1.47, Math.atan(h * 1.86) + 0.29));
  for (const [a, b, vert, cst, start, end] of arcs) {
    let span = end - start,
      n = Math.max(1, Math.ceil(span / (vert ? 2 : 1.75)));
    if (cst > 84 && !vert) n = ceil(span / 8);
    let path = [];
    let protect = regions.includes(a) && regions.includes(b);
    for (let j = 0; j <= n; j++) {
      let u = start + (j / n) * span,
        v = vert ? IAU(cst, u) : IAU(u, cst);
      let take = dot(v, c) > far;
      if (take) {
        let p = point(flat(v));
        if (p[0] < 500 * w - 2500 || p[0] > 500 * w + 2500 || p[1] < -600 || p[1] > 1600) take = false;
        if (take) path.push(p);
      }
      if (!take || j === n) {
        if (path.length > 1) out.push([protect ? 1 : 0, path]);
        path = [];
      }
    }
  }
  return out;
}
function data(key, art) {
  const m = mapFor(key);
  if (art) m.f = mesh[art];
  const { flat, w, c, g, links, f } = m;
  const catalogPoints = [...new Set([...f.ids, ...g.earth.flat()])],
    index = (a) => catalogPoints.indexOf(a);
  const paths = (P) => P.map((row) => row.map(index));
  let snaps = catalogPoints.map((i) => [...point(flat(pos(i))), round(catalog[i][3] * 10)]);
  let keys = f.ids.map((i) => {
    let s = stars[i];
    return [s.n, names[s.ia], s.hip];
  });
  let altPlates = links.map((k) => [k, alt[k] || g.names[0].replace(/^The /, ''), plates[k][1]]);
  let field = [];
  for (let i = 0; i < catalog.length; i++) {
    if (index(i) !== -1 || dot(catalog[i], c) < 0.4) continue;
    let [x, y] = flat(catalog[i]);
    if (abs(x - w / 2) > 1.55 || y < -0.37 || y > 1.37 || catalog[i][3] > (m.h > 0.57 ? 5.7 : 6.25)) continue;
    field.push(num(x), num(y), round(10 * catalog[i][3]));
  }
  const borders = edges(m);
  let regions = Object.entries(f.c).map(([k, n]) => [names[k], n]);
  let O = {
    w: num(w),
    plates: altPlates,
    origin: g.ids.length,
    stars: snaps,
    labels: keys,
    west: paths(f.west),
    earth: paths(g.earth),
    lines: f.edges.slice(0, 2),
    regions,
    borders,
    field,
  };
  if (key === 'lantern') O.glow = cloudPair.map((v) => point(flat(v)));
  if (key === 'maid') {
    O.moon = point(flat(moon));
    O.red = red.map((v) => point(flat(v)));
    O.eclipse = eclipse.map((p) => point(flat(fromRaDec(p))));
    O.separations = eclipse.map((p, i) =>
      Number(((180 / PI) * acos(dot(fromRaDec(p), pos(f.ids[[6, 0][i]])))).toFixed(1)),
    );
  }
  return O;
}
// Sample the registered spherical mesh, including the reflected cradle.
// The chart is a small, static reading copy. Its original stays in ../plates.

async function project(m, k, res = 780, q = 80) {
  const f = mesh[k],
    M = f.vertices.map((v) => [...m.flat(v), v[3], v[4]]);
  const [a, b, r, t] = ext(M),
    w = max(100, round((r - a) * res)),
    h = max(100, round((t - b) * res));
  const projectPx = M.map(([x, y, u, v]) => [((x - a) * w) / (r - a), ((y - b) * h) / (t - b), u, v]);
  const {
    data: raw,
    info: { width: W, height: H },
  } = await sharp(path.join(src, 'plates', k + '.png'))
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const dst = Buffer.alloc(w * h);
  let worst = 0;
  f.uv.forEach(([u, v], i) => {
    let a = M.find((p) => abs(u - p[2]) + abs(v - p[3]) < 1e-8);
    if (!a) throw Error(k + ' missing knot ' + i);
    let z = m.flat(pos(f.ids[i]));
    worst = max(worst, hypot(a[0] - z[0], a[1] - z[1]));
  });
  if (worst > 1e-7) throw Error('knot ' + k + ': ' + worst);
  for (let face of f.faces) {
    const tri = face.map((i) => projectPx[i]),
      [L, T, R, B] = ext(tri),
      [P, Q, F] = tri;
    let [xx, xy, ux, vx] = sub(Q, P),
      [yx, yy, uy, vy] = sub(F, P);
    let det = xx * yy - xy * yx;
    if (abs(det) < 1e-7) continue;
    for (let j = max(0, floor(T)); j < min(h, ceil(B)); j++) {
      for (let i = max(0, floor(L)); i < min(w, ceil(R)); i++) {
        let dx = i + 0.5 - P[0],
          dy = j + 0.5 - P[1],
          s = (dx * yy - dy * yx) / det,
          z = (xx * dy - xy * dx) / det;
        if (s < -0.00001 || z < -0.00001 || s + z > 1.00001) continue;
        let x = max(0, min(W - 1.0001, (P[2] + s * ux + z * uy) * W - 0.5)),
          y = max(0, min(H - 1.0001, (P[3] + s * vx + z * vy) * H - 0.5));
        let ix = floor(x),
          iy = floor(y),
          ee = iy * W + ix,
          fx = x - ix,
          fy = y - iy;
        let color =
          (1 - fy) * ((1 - fx) * raw[ee] + fx * raw[ee + 1]) +
          fy * ((1 - fx) * raw[ee + W] + fx * raw[ee + W + 1]);
        dst[j * w + i] = max(dst[j * w + i], round(color));
      }
    }
  }
  let x0 = w,
    x1 = 0,
    y0 = h,
    y1 = 0;
  for (let p = 0; p < dst.length; p++)
    if (dst[p] > 7) {
      let i = p % w,
        j = floor(p / w);
      x0 = min(x0, i);
      x1 = max(x1, i);
      y0 = min(y0, j);
      y1 = max(y1, j);
    }
  x0 = max(0, x0 - 2);
  x1 = min(w, x1 + 3);
  y0 = max(0, y0 - 2);
  y1 = min(h, y1 + 3);
  const out = await sharp(dst, { raw: { width: w, height: h, channels: 1 } })
    .extract({ left: x0, top: y0, width: x1 - x0, height: y1 - y0 })
    .resize({ width: round((x1 - x0) * 0.83) })
    .webp({ quality: q, effort: 5 })
    .toBuffer();
  const rect = point([
    a + ((r - a) * x0) / w,
    b + ((t - b) * y0) / h,
    ((r - a) * (x1 - x0)) / w,
    ((t - b) * (y1 - y0)) / h,
  ]);
  if (!/^[a-z-]+$/.test(k)) throw Error('Bad drawing key');
  fs.writeFileSync(path.join(artDir, k + '.webp'), out);
  return rect;
}
async function build() {
  for (const folder of [out, artDir]) {
    fs.mkdirSync(folder, { recursive: true });
    if (fs.realpathSync(folder) !== folder) throw Error('Unexpected guide destination');
  }
  await collect();
  const maps = {};
  for (const key of [
    'cat',
    'sword',
    'lantern',
    'sow',
    'ghost',
    'maid',
    'horse',
    'ice',
    'ship',
    'swan',
    'crown',
    'high',
  ]) {
    const m = mapFor(key),
      d = data(key);
    for (const plate of d.plates) {
      const art = plate[0], f = mesh[art];
      plate.push(await project(m, art, 1100, 86));
      if (f.ids.length > f.uv.length) {
        (d.extraPoints ||= {})[art] = f.ids.slice(f.uv.length)
          .map(id => guidePoint(f, id).map(t => Number(t.toFixed(8))));
      }
      if (f !== m.f && (JSON.stringify(f.ids) !== JSON.stringify(m.f.ids) ||
          JSON.stringify(f.west) !== JSON.stringify(m.f.west))) {
        const { plates, w, origin, ...chart } = data(key, art);
        (d.variants ||= {})[art] = chart;
      }
    }
    maps[key] = d;
  }
  const across = Object.values(mesh).filter((g) => Object.keys(g.c).length > 1).length;
  const unchanged = Object.values(mesh).filter((g) => new Set(g.edges).size === 1).length;
  if (across !== 7 || unchanged !== 2) {
    throw Error('Review the guide text against changed star patterns');
  }
  const license = fs.readFileSync(path.join(src, 'catalogue.js'), 'utf8').split('*/')[0] + '*/';
  if (!license.startsWith('/*') || license.length > 5000) throw Error('Missing star data credit');
  const iau = execFileSync(
    process.env.PYTHON || 'python',
    [
      '-B',
      '-c',
      "import importlib.metadata as m; print(m.distribution('astronomy-engine').read_text('LICENSE'))",
    ],
    { encoding: 'utf8' },
  )
    .trim()
    .replace(/\r/g, '');
  if (!iau.includes('Copyright') || iau.includes('*/')) throw Error('Verify Astronomy Engine credit');
  const bytes =
    license +
    '\n/* IAU boundary data derived with Astronomy Engine\n' +
    iau +
    '\n*/\n// Generated by workshop/guide.cjs\nconst chartFields = ' +
    JSON.stringify(maps) +
    ';\n';
  fs.writeFileSync(path.join(out, 'charts.js'), bytes);
  const filmCredit = fs.readFileSync(path.join(src, '..', 'reference', 'LICENSE-d3-celestial.txt'), 'utf8');
  if (!filmCredit.includes('Olaf Frohn')) throw Error('Verify D3-Celestial credit');
  const notices = bytes
    .split('// Generated by workshop/guide.cjs')[0]
    .replaceAll('/* ', '')
    .replaceAll('*/', '');
  fs.writeFileSync(
    path.join(out, 'notices.txt'),
    '\uFEFF' + notices + '\nReference stars from D3-Celestial\n' + filmCredit.replace(/\r/g, '') + "Typefaces\n\nThe Observatory and the film share three typefaces under the SIL Open\nFont License, version 1.1. Full copyright notices and licences accompany\neach typeface in the fonts directory.\n\nUncial Antiqua and Marcellus by Brian J. Bonislawsky, Astigmatic\nhttps://github.com/google/fonts/tree/main/ofl/uncialantiqua\nhttps://github.com/google/fonts/tree/main/ofl/marcellus\n\nAlegreya Italic by Juan Pablo del Peral and the Alegreya Project Authors\nhttps://github.com/google/fonts/tree/main/ofl/alegreya\n\n",
  );
  console.log(
    Object.keys(mesh).length,
    'figures in',
    Object.keys(maps).length,
    'fields;',
    Object.keys(stars).length,
    'distinct stars including the high jewel.',
  );
}
build().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

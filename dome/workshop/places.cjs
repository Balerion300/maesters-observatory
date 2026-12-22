'use strict';
// Reconstructed lookouts. All bearings between buildings, elevations and
// architectural details beyond the cited descriptions are illustrative.
const { PI, max } = Math,
  turn = PI * 2;
const palette = (distant, near) => ({ distant, near });
const north = palette([36, 51, 70], [12, 24, 39]),
  river = palette([40, 53, 70], [15, 26, 38]);
const coast = palette([39, 53, 74], [16, 29, 44]),
  dorne = palette([52, 55, 72], [28, 30, 43]);
// A ship is a curved hull, raised castles and spars with a few furled sails.
// The same hull can be spread out at sea or picked out against a quay.
function vessel(t, x, y, angle, length = 30, sail = false, hullOnly = false, deck = 0) {
  const { F, link, box, local, rgb, beam, rnd, tint, glow, pool } = t;
  const n = length / 30,
    P = local(x, y, angle),
    p = (u, v, h) => P(n * u, n * v, deck + n * h);
  const wood = hullOnly ? rgb(0x413038) : rgb(0x1d1b25),
    gunwale = hullOnly ? rgb(0x503b38) : rgb(0x4b3b31);
  const at = (s, d, b = false) =>
    p(s * 15, d * (0.3 + 3.46 * (1 - s * s)) * (b ? 0.51 : 1), b ? -0.12 : 2.16 + 1.12 * s ** 4);
  for (let i = 0; i < 16; i++) {
    const a = i / 8 - 1,
      b = a + 0.125;
    F([at(a, -1), at(a, 1), at(b, 1), at(b, -1)], wood, 'wood');
    for (const d of [1, -1]) {
      F([at(a, d, true), at(a, d), at(b, d), at(b, d, true)], wood, hullOnly ? 'stone' : 'wood');
      link(at(a, d), at(b, d), n * 0.23, gunwale);
    }
  }
  for (const s of [-1, 1]) {
    box(...p(10.3 * s, 0, 1.94), 4.93 * n, 4.35 * n, n * 1.78, gunwale, hullOnly ? 'stone' : 'wood', angle);
    const a = p(13.45 * s, 0, 2.4),
      b = p(15.7 * s, 0, 4.95);
    link(a, b, n * 0.46, wood);
    link(b, p(15.21 * s, 0, 6), n * 0.31, gunwale);
  }
  if (hullOnly) return;
  for (const [a, h] of length < 20
    ? [[0, 14]]
    : [
        [1.8, 20],
        [-7.3, 14],
      ]) {
    const high = p(a, 0, h);
    link(p(a, 0, 2), high, 0.26 * n, beam);
    const L = local(...p(a, 0, 0).slice(0, 2), angle + 0.69);
    const at = (u, h) => L(u * n, 0, h * n + deck);
    const w = h * 0.333;
    link(at(-w, h - 3), at(w, h - 3), n * 0.21, gunwale);
    if (sail)
      F(
        [at(-w, h - 3), at(w, h - 3), at(w * 1.1, h * 0.36), at(-w * 1.02, h * 0.38)],
        tint(rgb(0x787777), rnd(0.67, 1.12)),
        'cloth',
      );
    else link(at(-w * 0.8, h - 3.23), at(w * 0.81, h - 3.23), n * 0.47, rgb(0x526174), 'cloth');
    for (const k of [-1, 1]) {
      link(p(a + 1.43 * k, 3 * k, 2.41), high, n * 0.085, beam);
      link(p(13 * k, 0, 3.54), high, n * 0.09, beam);
    }
  }
  link(p(-0.11, 0, 2.94), p(19, 0, 6.02), 0.3 * n, beam);
  if (rnd() > 0.31) {
    glow(...p(-9, 0, 4.1), n * 3.3, 1.37);
    pool(...p(-9, 0, 4.1), n * 5.7, 0.77);
  }
}
function harbourLight(t, x, y, z, k = 1) {
  const { box, rgb, glow, pool, beam } = t;
  box(x, y, z, 0.22 * k, 0.22 * k, 3 * k, beam, 'wood');
  box(x, y, z + 2.7 * k, 0.59 * k, 0.59 * k, 0.82 * k, rgb(0xffcc79), 'fire');
  glow(x, y, z + 3.1 * k, k * 6, 1.42);
  pool(x, y, z + 3.1 * k, k * 11, 0.72);
}
module.exports = {
  ...require('./winterfell.cjs')({ north }),
  ...require('./oldtown.cjs')({ coast, river, vessel, harbourLight }),
  blackbird: {
    seed: 2305,
    eye: 4.38,
    colors: coast,
    light: 201,
    fog: 375,
    pose: [184, 8, 68],
    ridges: [0, 0, 0, 0],
    build: require('./blackbird.cjs'),
  },
  ...require('./the-wall.cjs')({ north, palette }),
  skirling: {
    seed: 7253,
    eye: 122,
    colors: north,
    light: 144,
    fog: 472,
    pose: [177, 12, 57],
    ridges: [0, 0, 0, 0],
    build: require('./skirling.cjs'),
  },
  ...require('./sunspear.cjs')({ coast, dorne, vessel }),
  ...require('./northmarch.cjs')({ north, river }),
  ...require('./shandystone.cjs')({ dorne }),
  ...require('./riverlands.cjs')({ river, north, vessel }),
  ...require('./dragonstone.cjs')(vessel),
};

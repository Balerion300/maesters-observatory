'use strict';
// A Feast for Crows, Samwell II. Faded grey sails filled with wind, a
// sheltered rowing deck and quiet water beyond Skagos. Rig, fittings and
// course are a reconstruction. The observer stands by the starboard rail.
module.exports = function blackbird(t) {
  const { F, local, link, box, drum, rnd, rgb, tint, sight, plane, glow, keyPool } = t;
  const { sin, cos, hypot, PI, max, min, abs } = Math;
  const angle = (-135 * PI) / 180,
    L = local(0, 0, angle),
    P = (x, y, z) => L(x - 2.11, y - 1.6, z);
  const wood = rgb(0x362b25),
    tar = rgb(0x171820),
    trim = rgb(0x5b483a),
    iron = rgb(0x141820);
  const cloth = rgb(0x51545e),
    rope = rgb(0x65594b),
    soot = rgb(0x1c1b22);
  const sides = [-1, 1];
  plane(0, rgb(0x112237), 'water');
  const half = (y) => 3.86 - 0.65 * (y / 19) ** 2 - (y > 0 ? 3.12 : 2.08) * (y / 19) ** 4;
  const deck = (y) => 2.79 + 0.08 * (y / 8) ** 2 + 0.68 * (y / 19) ** 8;
  const B = (x, y, z, w, d, h, c = wood) => box(...P(x, y, z), w, d, h, c, 'wood', angle);
  const rail = (s, y, z = 0) => P(half(y) * s, y, deck(y) + z);
  // Longitudinal planks nested inside the deck coaming. Separate channels
  // for every sweep along the low flaring sides.
  for (let j = 0; j < 152; j++) {
    const y = j * 0.25 - 19,
      ny = y + 0.25;
    for (let i = 0; i < 32; i++) {
      const pt = (q, k) => P((k / 16 - 1) * half(q), q, deck(q));
      F(
        [pt(y, i + 0.018), pt(y, i + 1), pt(ny, i + 1), pt(ny, i + 0.018)],
        i % 4 ? wood : trim,
        'wood',
        0.84 + 0.17 * sin(i * 8.6) + rnd(-0.035, 0.035),
      );
    }
    F([rail(-1, y, -0.04), rail(1, y, -0.04), rail(1, ny, -0.04), rail(-1, ny, -0.04)], tar, 'wood');
    for (let s of sides) {
      const hull = (a, q) => P(half(q) * s * (1 - 0.15 * a * a + 0.04 * sin(a * PI)), q, deck(q) * (1 - a));
      for (let k = 0; k < 11; k++) {
        const a = k / 11,
          b = (k + 1) / 11;
        F(
          [hull(a, y), hull(b, y), hull(b, ny), hull(a, ny)],
          k === 1 ? wood : soot,
          'wood',
          0.89 + 0.14 * cos(k * 8),
        );
      }
      for (let k = 0; k < 4; k++) {
        const a = k * 0.172;
        link(rail(s, y, a), rail(s, ny, a), 0.129, k === 2 ? wood : soot, 'wood', 0.181);
      }
      link(rail(s, y, 0.656), rail(s, ny, 0.656), 0.26, trim, 'wood', 0.109);
      link(rail(s, y, 0.55), rail(s, ny, 0.55), 0.18, iron, 'matte', 0.047);
      if (j % 4 === 0) {
        const x = s * (half(y) - 0.15);
        B(x, y, deck(y) - 0.02, 0.18, 0.18, 0.88, tar);
        B(x, y, deck(y) + 0.74, 0.19, 0.19, 0.061, iron);
        B(x, y, deck(y) + 0.85, 0.21, 0.21, 0.05, trim);
      }
    }
  }
  for (const s of sides)
    for (let j = -10; j <= 11; j++) {
      const y = j * 1.14,
        a = P(s * half(y), y, 2.1),
        b = P(s * (half(y) + 4.2), y - 1.35, 0.49);
      link(a, b, 0.105, trim, 'wood', 0.128);
      link(b, P(s * (half(y) + 5.24), y - 1.74, 0.16), 0.323, wood, 'wood', 0.084);
      link(P(s * half(y), y, 1.93), P(s * (half(y) + 0.14), y, 2.24), 0.32, tar);
    }
  function line(a, b, slack = 0.04, w = 0.026, col = rope) {
    let v = a;
    for (let i = 1; i <= 13; i++) {
      const f = i / 13,
        u = a.map((x, j) => x + (b[j] - x) * f - (j === 2 ? slack * 4 * f * (1 - f) : 0));
      link(v, u, w, col);
      v = u;
    }
  }
  function loop(x, y, z, r, w, vertical = false) {
    const p = (a) => P(x + r * cos(a), y + (vertical ? 0 : r * sin(a)), z + (vertical ? r * sin(a) : 0));
    for (let i = 0; i < 28; i++) link(p((2 * PI * i) / 28), p((2 * PI * (i + 1)) / 28), w, rope);
  }
  // Square sails with separate stitched panels, lifted clews, reef points
  // and a dark wet hem. The nearer shrouds carry short lines of ratlines.
  function mast(y, h, span, turn) {
    const base = deck(y),
      top = P(0, y, h);
    drum(...P(0, y, base - 0.17), 0.296, h - base + 0.7, tar, 0.12, 'wood', 23);
    for (let i = 0; i < 15; i++) {
      const z = base + 0.23 + ((h - base - 0.5) * i) / 14,
        r = 0.34 - (0.176 * i) / 14;
      drum(...P(0, y, z), r, 0.139, iron, r, 'matte', 23);
      drum(...P(0, y, z + 0.124), r + 0.004, 0.028, trim, r + 0.004, 'wood', 23);
    }
    const sail = (u, v) => {
      const x = u * span * (1 - 0.13 * v),
        curve = max(0, 1 - u * u),
        wind = sin(v * PI) * curve;
      const seam = 0.091 * sin(u * 30 + 0.34 * v) + 0.029 * cos(u * 101 - 1.4 * v);
      return P(
        x,
        y + 0.47 + x * turn + 1.62 * wind + 0.63 * curve * v + seam * v,
        h - 1 - (h - 6.2) * v + 0.38 * u - 0.83 * curve * v + 0.066 * sin(u * 13 + 2 * v) * v,
      );
    };
    link(sail(-1.09, 0), sail(1.09, 0), 0.21, wood);
    for (let i = 0; i < 192; i++) {
      const u = i / 96 - 1,
        b = (i + 1) / 96 - 1;
      for (let j = 0; j < 36; j++) {
        const f = j / 36,
          g = (j + 1) / 36;
        F(
          [sail(u, f), sail(b, f), sail(b, g), sail(u, g)],
          cloth,
          'cloth',
          (i % 12 === 0 ? 0.67 : 1) * (j > 34 ? 0.6 : 1) * (0.94 + 0.05 * sin(i / 12)),
        );
        if (i % 12 === 0 && (j === 23 || j === 17))
          line(sail(u, f), sail(u + 0.008, f + 0.046), 0.03, 0.026, soot);
      }
      link(sail(u, 1), sail(b, 1), 0.063, rope);
    }
    for (const s of sides) {
      const clew = sail(s, 1);
      line(clew, rail(s, max(-17, y - 5.7), 0.7), 0.29, 0.048);
      line(sail(s * 1.08, 0), top, 0.23, 0.04);
      line(sail(s * 1.06, 0), P(s * 2.9, y - 7, 3.8), 0.28, 0.038);
      const points = [];
      for (let j = 0; j < 5; j++) {
        const foot = rail(s, y - 3.1 + j * 0.42, 0.072);
        const point = (f) => foot.map((v, k) => v * (1 - f) + top[k] * f);
        points.push(point);
        line(foot, top, 0, 0.043, tar);
        for (let l = 0; l < 9; l++)
          link(point(0.017 + l * 0.0025), point(0.019 + l * 0.0025), 0.091, l % 3 ? wood : rope);
      }
      for (let f = 0.04; f < 0.83; f += 0.37 / h) link(points[0](f), points[4](f), 0.027, tar);
      line(sail(s, 0), sail(s, 1), 0.15, 0.064, trim);
    }
    return top;
  }
  const main = mast(-9.45, 17.9, 7.68, 0.3),
    fore = mast(10.75, 14.18, 5.63, -0.43);
  line(main, fore, 0.43, 0.042);
  line(fore, P(0, 20.86, 5.7), 0.23, 0.061);
  line(main, P(0, -18.54, 4.87), 0.12, 0.054);
  link(P(0, 15.2, 3.14), P(0, 21, 5.79), 0.31, wood);
  for (let i = 0; i < 13; i++) {
    const y = 18.08 + i * 0.18;
    link(P(0, y, 4.19 + i * 0.081), P(0, y + 0.045, 4.211 + i * 0.081), 0.354, rope);
  }
  for (const y of [5.02, -4.17]) {
    B(-0.14, y, deck(y), 2.82, 2.3, 0.16, tar);
    for (let i = 0; i < 15; i++) {
      B(-1.4 + i * 0.18, y, deck(y) + 0.16, 0.065, 2.25, 0.085, trim);
      B(-0.14, y - 1.1 + i * 0.15, deck(y) + 0.119, 2.85, 0.046, 0.069, wood);
    }
    for (const s of sides) {
      B(-0.14 + s * 1.39, y, deck(y), 0.17, 2.35, 0.35, wood);
      B(-0.14, y + s * 1.07, deck(y), 2.84, 0.19, 0.36, wood);
    }
  }
  for (const [x, y] of [
    [-2.55, 4.9],
    [2.43, -4.56],
    [-2.9, -6.84],
    [-2.21, 5.74],
    [1.68, 12.25],
    [-2.43, 10.43],
  ]) {
    const z = deck(y);
    drum(...P(x, y, z), 0.38, 0.87, wood, 0.37, 'wood', 16);
    for (let i = 0; i < 4; i++) drum(...P(x, y, z + 0.07 + 0.22 * i), 0.4, 0.052, iron, 0.396, 'matte', 16);
  }
  for (const [x, y] of [
    [2.88, 6.6],
    [2.98, 0.51],
    [-2.64, -2.32],
    [-2.02, 8.45],
    [2.37, 9.71],
  ]) {
    const pt = (i) => {
      const f = i / 232,
        a = f * 13.4 * PI,
        r = 0.117 + 0.312 * f;
      const u = r * cos(a) + 0.045 * sin(3 * a + f),
        v = r * sin(a) * 1.31;
      return P(x + u, y + v, deck(y + v) + 0.034 + 0.008 * sin(3 * a));
    };
    for (let i = 0; i < 232; i++) link(pt(i), pt(i + 1), 0.048, rope);
    let tail = pt(232);
    for (let i = 1; i <= 29; i++) {
      const v = i / 29,
        p = P(x - 0.27 + 0.12 * sin(v * 6.28), y - 0.44 - 0.62 * v, deck(y - 0.44 - 0.62 * v) + 0.033);
      link(tail, p, 0.048, rope);
      tail = p;
    }
  }
  for (const [x, y] of [
    [2.97, 10.7],
    [-2.91, -8.7],
    [-1.58, 15.45],
    [2.01, -16.3],
  ]) {
    const z = deck(y);
    B(x, y, z, 0.139, 0.15, 1.79, wood);
    const mid = P(x, y, 1.93 + z);
    drum(...P(x, y, z + 1.77), 0.154, 0.327, rgb(0xe98e35), 0.166, 'fire', 8);
    drum(...P(x, y, z + 2.09), 0.21, 0.17, iron, 0.041, 'matte', 8);
    drum(...P(x, y, z + 1.71), 0.199, 0.068, iron, 0.186, 'matte', 8);
    for (let k = 0; k < 8; k++) {
      const a = (PI * k) / 4;
      B(x + 0.165 * cos(a), y + 0.165 * sin(a), z + 1.77, 0.029, 0.03, 0.35, iron);
    }
    loop(x, y, z + 2.33, 0.092, 0.018, true);
    glow(...mid, 1.54, 0.56);
    if (y === 10.7 || y < 0) keyPool(...P(x, y, z + 1.683), 5.87, 0.69);
  }
  sight('Foremast', ...P(0, 10.75, 9.6), 76, -6);
  sight('Mainmast', ...P(0, -9.45, 9.36), 88, -5);
  sight('The resting oars', ...P(6, 0.5, 1.04), 67, 9);
  sight('Open water', ...P(19, 1.6, 4.38), 59, 6);
};

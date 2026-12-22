'use strict';
// A modest four-storey house on a crag, seen obliquely from the south-west.
// Angles and heights other than the door are an interpretation. See the
// arrival at Standfast and the return ride in The Sworn Sword.
const { sin, cos, hypot, sqrt, PI, abs, max, min, exp, atan2 } = Math;
const turn = 2 * PI,
  sides = [-1, 1];
module.exports = function standfast(t) {
  const { F, link, drum, box, point, local, rgb, tint, rnd, glow, pool, sight } = t;
  const { ground, stem, loop, flint, tree, trail, trailDist, tuft } = require('./journey.cjs')(t, true);
  const timber = rgb(0x453731),
    oak = rgb(0x342327),
    rope = rgb(0x654834),
    iron = rgb(0x13181f);
  const black = rgb(0x181b27),
    stone = rgb(0x282736),
    grey = rgb(0x696977),
    faced = rgb(0x424355);
  const X = -10.6,
    Y = 70.1,
    angle = 0.673,
    alt = 12.31,
    W = 7.1,
    D = 7.32;
  const at = local(X, Y, angle),
    P = (x, y, z) => at(x, y, alt + z);
  ground();
  function slope(a) {
    return 32.7 + 1.6 * sin(8 * a) + 2.82 * cos(5 * a) + 0.84 * sin(19 * a);
  }
  function hill(x, y) {
    const u = x - X,
      v = y - Y,
      a = atan2(v, u);
    const r = hypot(u, v * 0.92),
      q = max(0, min(1, (r - 16.5) / (slope(a) - 16.5)));
    const main = 1 - q * q * (3 - 2 * q);
    const noise =
      (sin(x * 1.711 - 1.42 * y) + 0.46 * sin(x * 3.1 + y * 2.7) + 0.21 * cos(y * 12.3)) * sin(q * PI);
    return 0.12 + (alt - 0.11) * main + 0.28 * noise;
  }
  // A cut in the southern shoulder carries the road round the outcrop.
  // Match the foot of the stairs exactly and blend the banks into the rock.
  const { climb, blend } = require('./standfast-road.cjs');
  const ascent = climb(P(0, -14.26, 0), P(0, -19.35, 0));
  const tread = rgb(0x5e4938),
    earth = rgb(0x353439),
    verge = rgb(0x443b34);
  function groundPoint(x, y) {
    const r = hypot(x - X, (y - Y) * 0.92),
      edge = slope(atan2(y - Y, x - X));
    const base = r >= edge ? 0.0161 : hill(x, y);
    if (y < 19 || y > 67 || x < -31 || x > 22) return { pos: [x, y, base], d: 25 };
    const p = ascent.locate(x, y),
      d = p.dist;
    if (d > 10) return { pos: [x, y, base], d };
    const u = d / p.width,
      rut = exp(-92 * (u - 0.45) ** 2);
    const cut = 1 - blend((d - p.width - 0.18) / (base > p.z ? 5.4 : 7.7));
    const bed = p.z - 0.046 * rut - 0.038 * min(u, 1) ** 2 + 0.015 * sin(p.d * 3.1 + u * 5);
    const amount = cut * blend((y - 19) / 2.2);
    return { pos: [x, y, base + (bed - base) * amount], d, u, p: p.d, rut };
  }
  const grid = (i, j) => groundPoint(X + i * 0.198, Y + j * 0.2);
  let last;
  for (let j = -255; j <= 210; j++) {
    const row = Array.from({ length: 401 }, (_, i) => grid(i - 200, j));
    if (last)
      for (let i = 0; i < row.length - 1; i++) {
        const a = row[i],
          b = row[i + 1],
          c = last[i + 1],
          d = last[i];
        if (max(a.pos[2], b.pos[2], c.pos[2], d.pos[2]) < 0.021) continue;
        const along = (a.p + b.p + c.p + d.p) * 0.25;
        const u = (a.u + b.u + c.u + d.u) * 0.25;
        const edge = 1 + 0.026 * sin(2.9 * along) + 0.012 * sin(6.39 * along);
        const worn = (a.rut + b.rut + c.rut + d.rut) * 0.25;
        const lane = u < edge;
        const color = lane ? tread : u < edge + 0.26 ? verge : earth;
        const shade = lane ? 1 - 0.21 * worn - 0.09 * u * u + 0.035 * sin(1.61 * along) : 1;
        F([a.pos, b.pos, c.pos, d.pos], color, 'earth', shade);
      }
    last = row;
  }
  for (let j = 0; j < 2660; j++) {
    const a = turn * rnd(),
      r = rnd(15.7, 34),
      x = X + r * cos(a),
      y = Y + (r * sin(a)) / 0.92,
      z = groundPoint(x, y).pos[2];
    const k = j < 84 ? rnd(0.89, 3.54) : j < 420 ? rnd(0.349, 1.336) : rnd(0.13, 0.74);
    if (ascent.locate(x, y).dist < k + 1.65 || (r < 17.5 && k > 1.82)) continue;
    if (j < 425)
      flint(x, y, z - 0.054, k, k * rnd(0.65, 0.97), k * 0.86, tint(stone, rnd(0.67, 1.46)), 'ash', 9);
    else tuft(x, y, z, 0.41 * k + 0.12, rgb(0x5c4d2f), false);
  }
  // The lower two floors have slits. Repaired pale work belongs above
  // the upper windows on the west and north, never on all four faces.
  const h = 17.74;
  box(...P(0, 0, -0.52), W * 2, D * 2, h + 0.49, black, 'stone', angle);
  box(...P(0, 0, -0.2), W * 2 + 0.69, D * 2 + 0.69, 0.66, stone, 'ash', angle);
  for (let j = 0; j < 31; j++) {
    const u = (j - 15) * 0.461;
    link(
      P(u, -D + 0.04, h + 0.01),
      P(u, D - 0.04, h + 0.014 + 0.08 * sin(j)),
      0.449,
      tint(timber, rnd(0.74, 1.27)),
      'wood',
      0.123,
    );
  }
  function rails(p, u, v, z, door = false) {
    const w = door ? 1.87 : 1.55,
      L = door ? 1.21 : 0.99;
    const at = (a, b, c) => p(u + a, v + b, z + c);
    link(at(-w, -0.174, L * 0.53), at(w, -0.174, L * 0.53), L, timber, 'wood', 0.22);
    for (const s of sides) {
      link(at(s * w, -0.19, L), at(s * w, -0.19, -0.12), 0.113, oak);
      link(at(s * w, 0.94, L), at(s * w, 0.94, -0.12), 0.113, timber);
      link(at(s * w, -1.47, 0), at(s * w, -0.22, L), 0.213, oak);
    }
    for (let j = 0; j <= 9; j++) {
      if (door && j > 2 && j < 7) continue;
      const x = 2 * w * (j / 9 - 0.5);
      link(at(x, -0.17, L), at(x, 0.939, L), 0.107, timber);
      if (j !== 9 && (!door || j < 2 || j >= 7))
        link(at(x, 0.94, L), at(x + (2 * w) / 9, 0.94, L), 0.154, timber);
    }
  }
  for (let k = 0; k < 4; k++) {
    const a = angle + (k * PI) / 2,
      L = k % 2 ? D : W,
      reach = k % 2 ? W : D;
    const face = local(X, Y, a);
    const p = (u, v, d = 0) => face(u, -reach - d, alt + v);
    const newer = k === 2 || k === 3;
    const topstone = newer ? grey : stone;
    if (newer) {
      for (let j = 0; j < 6; j++) {
        const x = 2 * L * (j / 6 - 0.5),
          y = x + (2 * L) / 6;
        const low = 15.23 + 0.46 * sin(j * 2.3);
        F([p(x, low, 0.039), p(y, low, 0.039), p(y, h, 0.039), p(x, h, 0.039)], topstone, 'stone');
      }
    }
    for (const z of [0.63, 8.52, 12.81, 17.29, 17.6]) {
      link(
        p(-L - 0.16, z, 0.061),
        p(L + 0.16, z, 0.061),
        z > 17 ? 0.229 : 0.147,
        z > 15 ? topstone : stone,
        'ash',
      );
    }
    for (const z of [1.71, 5.46])
      for (const x of [-4.94, -2.61, 0, 2.61, 4.94]) {
        if (z > 4 && k === 0 && abs(x) < 1.9) continue;
        link(p(x, z, 0.035), p(x, z + 1.51, 0.035), 0.204, t.black, 'wood', 0.074);
        link(p(x - 0.31, z + 1.04, 0.05), p(x + 0.31, z + 1.04, 0.05), 0.139, t.black, 'wood');
        for (const s of sides)
          link(p(x + s * 0.246, z, 0.04), p(x + s * 0.246, z + 1.57, 0.04), 0.164, stone, 'ash');
      }
    for (let j = 0; j < 2; j++) {
      const z = 8.99 + 4.18 * j;
      for (const x of [-4.36, -1.43, 1.43, 4.36]) {
        const u = p(x, z, 0.127);
        const lit =
          (k === 0 && x > 0 && j === 0) ||
          (k === 3 && x < -2.9 && j === 1) ||
          (Math.round(x * 20) + 7 * j + 5 * k) % 9 === 1;
        t.windowAt(...u, cos(a), sin(a), 1.136, 2.34, lit ? 1 : 0, true, true);
        for (const s of sides) {
          link(p(x + s * 0.739, z - 0.19, 0.212), p(x + s * 0.739, z + 1.78, 0.212), 0.199, stone, 'ash');
          link(p(x + s * 0.739, z + 1.78, 0.212), p(x, z + 2.49, 0.212), 0.206, stone, 'ash');
          for (let v = 0; v < 4; v++)
            link(
              p(x + s * (0.86 + 0.108 * v), z, 0.204),
              p(x + s * (0.86 + 0.108 * v), z + 1.68, 0.204),
              0.11,
              oak,
            );
        }
        if (lit) pool(...p(x, z + 1.29, 0.88), 6.2, 0.39);
      }
      rails(p, (j ? 1 : -1) * 3.11, z, 0);
    }
    for (let j = 0; j < 10; j++) {
      const x = 2 * L * ((j + 0.5) / 10 - 0.5);
      box(...p(x, h - 0.16, 0.052), 0.86, 0.74, 1.03, topstone, 'stone', a);
      box(...p(x, h + 0.87, 0.052), 0.92, 0.88, 0.17, topstone, 'ash', a);
      box(...p(x, h - 0.13, 0.041), 1.56, 0.63, 0.36, topstone, 'stone', a);
    }
  }

  // Two repaired turrets at the outer ends of the rebuilt stretches.
  // At the other corners hollowed stone shoulders are barely readable.
  for (const s of sides) {
    const x = s * W,
      y = s * D;
    const q = (u, v, z) => P(x + u, y + v, z);
    for (const [d, r, z, b] of [
      [11.66, 0.35, 1.52, 1.09],
      [13.17, 1.12, 0.52, 1.55],
      [13.66, 1.66, 0.34, 1.7],
      [14, 1.64, 0.173, 1.56],
      [14.15, 1.55, 5.85, 1.5],
      [19.9, 1.47, 0.31, 1.72],
      [20.16, 1.69, 0.13, 1.79],
    ]) {
      drum(...q(0, 0, d), r, z, tint(grey, d < 14 ? 0.67 : 0.84), b, 'stone', 26);
    }
    t.ringLights(...q(0, 0, 16.3), 1.535, 8, 0.456, 1.67, 0.17);
    for (let i = 0; i < 9; i++) {
      const a = (turn * i) / 9;
      box(...q(1.46 * cos(a), 1.46 * sin(a), 20.18), 0.59, 0.67, 0.91, grey, 'stone', a + angle);
    }
    const post = (u, v, z) => P(x + u, -y + v, z);
    for (const [z, r] of [
      [16.1, 0.59],
      [17.04, 0.93],
      [17.48, 1.31],
    ])
      drum(...post(0, 0, z), r, 0.53, black, r + 0.23, 'ash', 9);
    flint(...post(0, 0, 18.43), 1.12, 1.31, 1.11, stone, 'ash', 9);
    flint(...post(s * 0.53, -s * 0.54, 19.37), 0.68, 0.7, 0.87, stone, 'ash', 9);
    for (const k of sides) {
      const end = post(s * 1.03 + k * 0.37, -s * 1.14 + k * 0.41, 17.63);
      stem(post(s * 0.41 + k * 0.67, -s * 0.61 + k * 0.67, 18.98), end, 0.36, 0.226, stone, 'ash');
      flint(...end, 0.41, 0.38, 0.42, stone);
    }
  }
  // The oak door begins exactly twenty feet up. A stone flight gives
  // way to a wooden section restrained by two chains.
  const rise = 6.096;
  const A = (u, v, d) => P(u, -D - d, rise + v);
  rails(A, 0, 0, 0, true);
  for (let i = 0; i < 13; i++) {
    const u = (i - 6) * 0.164;
    link(A(u, 0.01, 0.095), A(u, 2.52 - 0.57 * abs(u) ** 1.62, 0.095), 0.157, oak);
  }
  for (const v of [0.31, 1.42, 1.94]) link(A(-0.95, v, 0.218), A(0.95, v, 0.218), 0.092, iron);
  for (const s of sides) {
    link(A(s * 1.21, -0.05, 0.21), A(s * 1.21, 2.11, 0.21), 0.37, stone, 'ash');
    link(A(s * 1.21, 2.07, 0.21), A(0, 2.78, 0.21), 0.33, stone, 'ash');
    stem(A(s * 0.917, 2.03, 0.47), A(s * 0.916, -3.18, 4.27), 0.031, 0.031, iron);
    link(A(s * 0.91, -0.071, 1.13), A(s * 0.91, -3.71, 4.71), 0.243, oak);
  }
  for (let j = 0; j < 25; j++) {
    const v = -rise + (j * rise) / 25,
      y = 1.09 + (25 - j) * 0.234;
    const wood = j > 10;
    box(
      ...A(0, wood ? v - 0.077 : -rise, y),
      1.83,
      0.334,
      wood ? 0.117 : 0.233 + rise + v,
      wood ? timber : stone,
      wood ? 'wood' : 'ash',
      angle,
    );
  }
  const torch = A(-1.66, 1.6, 0.51);
  t.brazier(...A(-1.67, 0.04, 0.48), 0.82);
  glow(...torch, 3.54, 0.56);
  pool(...A(-1.72, 1.48, 1.36), 7.13, 0.77);
  // A sagging wattle stable, deliberately little enough to be out of
  // scale with the tower. Masses of purple moss break the eaves.
  const B = (u, v, z) => P(12.54 + u, -4.87 + v, z);
  for (const s of sides) {
    for (let j = 0; j <= 4; j++) {
      const v = -3.51 + 1.754 * j;
      link(B(s * 2.35, v, -0.71), B(s * 2.35, v, 2.86), 0.19, timber);
      link(B(s * 2.35, v, 2.41), B(0, v, 3.89), 0.16, oak);
      if (j < 4) link(B(s * 2.35, v, 0.39), B(s * 2.35, v + 1.754, 2.35), 0.126, oak);
    }
    const face = B(s * 2.35, 0, 0);
    box(...face, 0.125, 7.17, 2.346, rgb(0x584036), 'earth', angle);
    const roof = (u, v) => B(s * u * 2.83, v * 4, 4.21 - u * 1.86 - 0.21 * sin(v * PI));
    F([roof(0, -1), roof(0, 1), roof(1, 1), roof(1, -1)], rgb(0x3b2935), 'roof');
    for (let i = 0; i < 124; i++) {
      const u = rnd(0, 1),
        v = rnd(-1, 1);
      flint(
        ...roof(u, v),
        rnd(0.242, 0.62),
        rnd(0.156, 0.548),
        0.46,
        tint(rgb(0x473043), rnd(0.61, 1.26)),
        'leaf',
      );
    }
  }
  for (const s of sides)
    for (let i = 0; i < 10; i++) {
      const x = s * (0.88 + i * 0.176);
      link(B(x, -3.61, 0.12), B(x, -3.61, 2.39), 0.17, timber);
    }
  link(B(-2.51, -3.71, 2.34), B(2.51, -3.71, 2.34), 0.211, oak);
  for (let j = 0; j < 79; j++) {
    const a = (turn * j) / 79,
      d = rnd(31, 72);
    const [x, y] = point(X, Y, 0, d, a);
    if (abs(trailDist(x, y)) < 3.41 || (y < 40 && abs(x) < 26)) continue;
    tree(x, y, 0, rnd(4.6, 12.51), false, j % 3 === 0);
  }
  // The oaks and pines suggest the woodland in which the fireflies
  // rise. Individual near leaves thin out enough to keep the lamps legible.
  for (let i = 0; i < 312; i++) {
    const a = rnd(1.84, 5.01),
      d = rnd(42, 136),
      x = sin(a) * d,
      y = cos(a) * d;
    if (abs(trailDist(x, y)) < 6) continue;
    if (i % 3) require('../../trailer/details.cjs').needles(t, x, y, 0, rnd(6.6, 15.2), rgb(0x192028));
    else tree(x, y, 0, rnd(6.13, 13.2), false, false);
  }
  for (let j = 0; j < 28; j++) {
    const a = rnd(1.69, 4.67),
      d = rnd(12, 48),
      x = d * sin(a),
      y = d * cos(a);
    if (abs(trailDist(x, y)) < 5.4) continue;
    tree(x, y, 0, rnd(6.93, 13.8), true, false);
  }
  for (let i = 0; i < 412; i++) {
    const a = rnd(1.74, 4.72),
      d = rnd(8.15, 49);
    const p = [d * sin(a), d * cos(a), rnd(0.62, 5.53)];
    const r = rnd(0.039, 0.181);
    glow(...p, r, rnd(0.73, 1.79), [225, 233, 129]);
    if (i % 6 === 0) glow(...p, r * 3.1, 0.079, [151, 175, 53]);
  }
  // A length of dry boundary wall and woven hurdle, with one broken panel.
  for (const s of sides)
    for (let j = 0; j < 66; j++) {
      const d = j * 0.73 - 11.56;
      if (d > 22.5 || (s < 0 && d > 19) || (s > 0 && d > 10 && d < 13)) continue;
      const [x, y] = trail(d, s * (3.74 + 0.14 * sin(0.31 * d)), 0);
      for (let k = 0; k < 4; k++) {
        if (k === 3 && rnd() > 0.64) continue;
        const off = k % 2 ? 0.33 : 0;
        flint(
          x + rnd(-0.07, 0.087),
          y + off,
          0.112 + 0.24 * k,
          0.41 - 0.043 * k,
          0.224,
          0.486,
          tint(stone, rnd(0.83, 1.26)),
          'ash',
          6,
        );
      }
    }
  for (let i = 0; i < 23; i++) {
    const x = 18.41 + i * 2.32,
      y = 22 + 0.28 * i + 0.6 * sin(i * 0.69);
    stem([x, y, 0.04], [x + 0.11, y + 0.08, 1.21], 0.12, 0.101, timber);
    if (i > 0 && i !== 5)
      for (let j = 0; j < 2; j++)
        link(
          [x, y, 0.44 + j * 0.51],
          [x - 2.33, y - 0.28 - 0.6 * sin(i * 0.69) + 0.6 * sin((i - 1) * 0.69), 0.438 + j * 0.51],
          0.14,
          timber,
        );
  }
  for (let i = 0; i < 7; i++) {
    const x = 33 + 8.81 * i,
      y = 33 + rnd(-3, 19);
    t.house(x, y, 0.014, 5.8, 7.3, rnd(2.77, 3.27), rnd(-0.19, 0.57), rgb(0x403038), t.rock, {
      cols: 2,
      rows: 1,
      lit: 0.34,
      flue: false,
    });
  }
  // Rocks disturbed by the cut show along its downhill lip. Use breaks in
  // the exposed courses and let the stems project above the topmost stones.
  // This is the last planting pass so the castle and woods keep their seed.
  for (const [j, p] of ascent.chain.entries()) {
    if (p.d < 6 || p.d > ascent.length - 2.55) continue;
    const north = p.ny < 0 ? 1 : -1;
    const shelf = 0.45 + 0.3 * sin(p.d * 1.23) + 0.23 * sin(p.d * 0.47);
    for (const side of sides) {
      const offset = (v, k = 0) => [p.x + side * p.nx * v - p.ny * k, p.y + side * p.ny * v + p.nx * k];
      if (j % 2 === 0 && p.d > 10 && shelf > 0.24 && side === north) {
        const [deepX, deepY] = offset(p.width + 3.1);
        const fall = p.z - groundPoint(deepX, deepY).pos[2];
        if (fall > 0.27) {
          const n = 1 + Math.floor(min(fall * 1.67, 2.4));
          for (let k = 0; k < n; k++) {
            const [a, b] = offset(p.width + 0.18 + 0.56 * k, 0.21 * (k % 2));
            const z = groundPoint(a, b).pos[2] + 0.1 * shelf;
            flint(a, b, z, 0.32, 0.18 + rnd(0, 0.12), 0.34, tint(faced, rnd(0.67, 1.15)), 'ash', 7);
          }
        }
      }
      for (let k = 0; k < 8; k++) {
        const d = p.width + rnd(0.02, 5.9),
          [x, y] = offset(d, rnd(-0.24, 0.24));
        const sample = groundPoint(x, y),
          z = sample.pos[2];
        if (sample.d < p.width + 0.04 || z < 0.18) continue;
        if (k < 4) tuft(x, y, z - 0.058, rnd(0.18, 0.53), rgb(0x5d513e));
        else if (k < 7 || rnd() < 0.86) {
          const size = min((d - p.width) * 0.84, rnd(0.12, 0.57));
          flint(
            x,
            y,
            z - 0.06,
            size,
            rnd(0.22, 0.6) * size,
            0.85 * size,
            tint(stone, rnd(0.91, 1.86)),
            'ash',
            6,
          );
        } else if (d > 3.9 && sample.d >= 3.9) {
          const r = rnd(0.68, 1.68);
          flint(x, y, z - r * 0.18, r, r * rnd(0.49, 0.96), 0.87 * r, tint(stone, rnd(0.83, 1.5)), 'ash', 9);
        }
      }
    }
  }
  sight('Towerhouse', X, Y, 22, 32, 0.5);
  sight('Wat’s Wood', -207, 47, 10, 44, 9);
  sight('Lantern bugs', -6, -30, 3, 47, 7);
};

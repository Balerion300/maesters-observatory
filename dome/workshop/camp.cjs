'use strict';
// A single fire below the pine. A halted supply wagon, canvas, spare
// lances and field equipment are inferred, not a location claim.
const { sin, cos, hypot, sqrt, PI, abs, max, min } = Math;
const turn = 2 * PI,
  sides = [-1, 1];
module.exports = function camp(t) {
  const { F, link, drum, box, point, local, rgb, tint, rnd, glow, pool, sight } = t;
  const { ground, stem, loop, flint, tree, trailDist } = require('./journey.cjs')(t, false);
  const timber = rgb(0x46342d),
    oak = rgb(0x312622),
    rope = rgb(0x816249),
    iron = rgb(0x17202b);
  const pewter = rgb(0x596573),
    leather = rgb(0x462727),
    rag = rgb(0x54444a),
    black = rgb(0x11151e);
  const lamp = rgb(0xffcb70);
  ground();
  function lantern(p, x, y, z, size = 0.8) {
    box(...p(x, y, z), size * 0.214, size * 0.21, size * 0.377, lamp, 'fire');
    for (const a of sides)
      for (const b of sides) {
        const u = x + a * 0.134 * size,
          v = y + b * 0.135 * size;
        link(p(u, v, z), p(u, v, z + 0.391 * size), 0.023 * size, iron);
      }
    for (const h of [-0.013, 0.387]) box(...p(x, y, z + h * size), size * 0.356, size * 0.331, size * 0.04, iron);
    drum(...p(x, y, z + 0.421 * size), 0.241 * size, size * 0.154, iron, 0.043 * size, 'wood', 4, 0.75);
    glow(...p(x, y, z + 0.174 * size), 1.39 * size, 0.52);
    pool(...p(x, y, z + 0.21 * size), 3.88 * size, 0.69);
  }
  function barrel(p, x, y, z, h = 1.13) {
    const c = rgb(0x48342b);
    const pos = (u, k) => {
      const r = h * (0.293 + 0.063 * sin(k * PI));
      return p(x + cos(u) * r, y + sin(u) * r, z + h * k);
    };
    for (let i = 0; i < 17; i++) {
      const a = (i * turn) / 17,
        b = ((i + 0.95) * turn) / 17;
      for (let j = 0; j < 6; j++) {
        const d = j / 6,
          e = d + 1 / 6;
        F([pos(a, d), pos(b, d), pos(b, e), pos(a, e)], c, 'wood', 0.91 + 0.19 * sin(i * 7.61));
      }
      for (const d of [0.067, 0.26, 0.74, 0.934]) link(pos(a, d), pos(((i + 1) * turn) / 17, d), 0.047 * h, iron);
    }
    drum(...p(x, y, z + 0.856 * h), h * 0.26, 0.124 * h, oak, h * 0.303, 'wood', 17);
  }
  function wheel(p, x, y, z, r) {
    const at = (u, v) => p(x, y + u, z + v);
    loop(at, 0, 0, r, 0.119, timber, 'wood', 34);
    loop(at, 0, 0, r + 0.069, 0.042, iron, 'wood', 34);
    for (let i = 0; i < 14; i++) {
      const a = (turn * i) / 14;
      stem(at(0, 0), at(r * cos(a), r * sin(a)), 0.044, 0.027, timber);
    }
    stem(p(x - 0.146, y, z), p(x + 0.146, y, z), 0.16, 0.16, oak, 'wood', 12);
    stem(p(x - 0.163, y, z), p(x + 0.163, y, z), 0.113, 0.113, pewter, 'wood', 9);
  }
  function wagon(x, y, a) {
    const p = local(x, y, a);
    for (const s of sides) {
      link(p(-1.32, s * 1.53, 0.843), p(1.31, s * 1.53, 0.843), 0.19, timber);
      for (const b of sides) wheel(p, 1.18 * b, s * 1.53, 0.84, 0.766);
      link(p(s * 0.74, 1.73, 1), p(s * 0.57, -5.22, 0.164), 0.17, timber);
      for (let j = 0; j < 5; j++) {
        const d = -2.11 + j * 1.044;
        link(p(s * 0.941, d, 0.96), p(s * 1.131, d, 1.93), 0.114, timber);
      }
      for (let j = 0; j < 4; j++)
        link(
          p(s * (0.966 + 0.03 * j), -2.23, 1.073 + 0.165 * j),
          p(s * (0.966 + 0.03 * j), 2.23, 1.073 + 0.165 * j),
          0.153,
          tint(timber, 1.17 - 0.08 * j),
        );
      const y = s * 2.091;
      for (let j = 0; j < (s === 1 ? 4 : 2); j++)
        link(p(-1, y, 1.13 + j * 0.16), p(1, y, 1.13 + j * 0.16), 0.15, timber);
    }
    box(...p(0, 0, 0.901), 2, 4.27, 0.138, timber, 'wood', a);
    for (let j = 0; j < 5; j++) {
      const m = j * 1.024 - 2.048;
      for (let k = 0; k < 22; k++) {
        const q = (u) => p(1.078 * cos(u), m, 1.72 + 1.238 * sin(u));
        link(q((k * PI) / 22), q(((k + 1) * PI) / 22), 0.05, oak);
      }
    }
    const cloth = (u, v) =>
      p(
        (1.11 + 0.018 * sin(v * 15)) * cos(u),
        v,
        1.64 + (1.344 + 0.106 * cos(v * 6.14)) * sin(u) + 0.054 * sin(u * 9 + v * 4.21),
      );
    for (let j = 0; j < 30; j++)
      for (let m = 0; m < 36; m++) {
        const a = (j * PI) / 30,
          b = ((j + 1) * PI) / 30,
          d = 0.117 * m - 2.115,
          e = d + 0.117;
        if (j < 5 && m < 16) continue;
        F([cloth(a, d), cloth(a, e), cloth(b, e), cloth(b, d)], rgb(0x544949), 'cloth');
      }
    barrel(p, 0.426, -1.62, 1.063, 0.979);
    barrel(p, -0.411, -1.72, 1.074, 0.96);
    box(...p(-0.36, -0.52, 1.031), 0.65, 0.91, 0.76, leather, 'wood', a);
    lantern(p, 1.08, -2.16, 1.942);
    barrel(p, 1.84, -2.29, 0.061, 1.09);
  }
  function tent(x, y, a, h, w, d, c, open = false, lit = false) {
    const p = local(x, y, a);
    for (const k of sides) {
      const r = k * d;
      stem(p(0, r, 0), p(0, r, h + 0.213), 0.075, 0.049, oak);
      stem(p(0, r, h - 0.07), p(0.72 * k, r + k * 1.91, 0.068), 0.016, 0.016, rope, 'wood', 5);
      stem(p(0.72 * k, r + k * 1.91, 0), p(0.74 * k, r + k * 1.94, 0.26), 0.046, 0.026, timber);
    }
    link(p(0, -d, h - 0.06), p(0, d, h - 0.06), 0.093, timber);
    const warp = (u, v, s) => {
      const bow = (1 - u * u) * sin(v * PI),
        k = cos(17.67 * u + v);
      return p(
        s * (w * v - 0.162 * bow + 0.029 * k * v + 0.021 * cos(42 * u - 3.1 * v)),
        d * u * (1 + v * 0.108),
        0.058 + (h - 0.044) * (1 - v) - 0.208 * (1 - u * u) * (1 - v) + 0.036 * sin(16 * u) * v + 0.032 * k,
      );
    };
    for (const s of sides) {
      for (let j = 0; j < 39; j++) {
        const a = j / 19.5 - 1,
          b = (j + 1) / 19.5 - 1;
        for (let l = 0; l < 12; l++) {
          const u = l / 12,
            v = (l + 1) / 12;
          const gain = 1 + 0.101 * sin(1.59 * j) + 0.033 * cos(0.734 * j);
          F([warp(a, u, s), warp(b, u, s), warp(b, v, s), warp(a, v, s)], c, 'cloth', gain);
          if (j % 8 === 0) link(warp(a, u, s), warp(a, v, s), 0.017, oak, 'cloth');
        }
        link(warp(a, 1, s), warp(b, 1, s), 0.037, timber, 'wood');
      }
      for (const y of [-1, 1]) {
        const flap = (u, v) => {
          const r = warp(y, u, s);
          const l = open && y < 0 ? max(0, u - 0.21) * 0.74 * w : 0;
          const R = p(s * l, y * d * (1 + 0.11 * u + 0.088 * sin(u * PI)), h * (1 - u) + 0.073);
          return [
            R[0] * (1 - v) + v * r[0] + sin(7 * v) * 0.052,
            R[1] * (1 - v) + v * r[1] + 0.021 * cos(v * 12),
            R[2] * (1 - v) + v * r[2],
          ];
        };
        for (let k = 0; k < 9; k++)
          for (let j = 0; j < 16; j++) {
            const u = k / 9,
              v = (k + 1) / 9,
              i = j / 16,
              l = (j + 1) / 16;
            F([flap(u, i), flap(v, i), flap(v, l), flap(u, l)], c, 'cloth', 0.94 + 0.107 * cos(0.87 * j));
          }
      }
      for (let j = -1; j < 2; j++) {
        const peg = p(s * w * 1.19, d * j * 1.16, 0.05);
        link(warp(j, 0.91, s), peg, 0.017, rope);
        stem(peg, p(s * w * 1.23, d * j * 1.16, 0.21), 0.037, 0.031, timber);
      }
      stem(p(s * 0.49, -0.25, 0.182), p(s * 0.49, 1.27, 0.182), 0.212, 0.227, rag, 'cloth', 11);
    }
    if (lit) {
      const pole = -w * 1.07;
      stem(p(pole, -d, 0), p(pole, -d, 1.81), 0.054, 0.031, timber);
      link(p(pole - 0.15, -d, 1.72), p(pole + 0.411, -d, 1.73), 0.061, timber);
      lantern(p, pole + 0.31, -d, 1.25, 0.7);
    }
  }

  function hearth(x, y) {
    const p = local(x, y, 0.23);
    for (let i = 0; i < 34; i++) {
      const a = (turn * i) / 34,
        r = rnd(0.68, 0.87);
      flint(
        ...p(r * cos(a), r * sin(a), 0.11),
        rnd(0.113, 0.25),
        rnd(0.085, 0.18),
        rnd(0.113, 0.177),
        tint(t.stone, rnd(0.67, 1.42)),
      );
    }
    for (let i = 0; i < 16; i++) {
      const a = i * 2.39;
      stem(
        p(0.597 * cos(a), 0.57 * sin(a), 0.12),
        p(-0.36 * cos(a), -0.31 * sin(a), 0.26),
        0.079,
        0.089,
        oak,
        'wood',
        9,
      );
    }
    for (let j = 0; j < 122; j++) {
      const a = rnd(0, turn),
        r = rnd(0.06, 0.497),
        h = rnd(0.13, 0.96) * (1.36 - r * 1.93);
      const q = (u, d, z) => p(d * cos(u), d * sin(u), z);
      const A = q(a, r, 0.181),
        B = q(a + 0.437, r, 0.221),
        C = q(a + 0.14, r * 0.74, 0.21 + h * 0.52),
        D = q(a + 0.334, r * 0.59, 0.25 + h * 0.51);
      const tip = q(a - 0.29, r * 0.86, 0.26 + h);
      tip[0] += h * 0.112;
      const c = tint(rgb(0xffac49), rnd(0.73, 1.08));
      F([A, B, D, C], c, 'fire');
      F([C, D, tip], rgb(0xd7511b), 'fire');
    }
    glow(...p(0, -0.55, 0.59), 3.29, 0.89);
    t.keyPool(...p(0.26, -0.36, 0.651), 9.33, 0.56);
    t.keyPool(...p(-0.45, 0.327, 0.694), 9.14, 0.36);
    t.mist(x, y, 0.71, 6.34, 0.83, -3.04, 0.43, [143, 103, 71]);
    t.mist(x + 0.16, y, 0.77, 4.81, 0.49, -1.62, 0.45, [164, 126, 104]);
    for (let j = 0; j < 46; j++) {
      const d = rnd(0.47, 3.43),
        u = sin(j * 3.1) * 0.43;
      const A = p(-0.104 * d + u, rnd(-0.3, 0.3), d);
      F([A, [A[0] + 0.009, A[1] + 0.014, d + 0.013], [A[0] + 0.018, A[1], d + 0.041]], rgb(0xffaf55), 'fire');
    }
    // A black cooking pot and tripod catch the reflected glow.
    for (let i = 0; i < 3; i++) {
      const a = 0.27 + (i * turn) / 3;
      stem(p(1.11 * cos(a), 1.11 * sin(a), 0.013), p(-0.217 * cos(a), -0.217 * sin(a), 1.93), 0.068, 0.04, oak);
    }
    for (let i = 0; i < 5; i++)
      drum(...p(0, 0, 1.469 + i * 0.046), 0.131, 0.039, tint(rope, 0.76), 0.129, 'wood', 12);
    stem(p(0, 0, 1.61), p(0, 0, 1.267), 0.017, 0.017, iron);
    for (const s of sides) link(p(0, 0, 1.278), p(s * 0.31, 0, 1.064), 0.021, iron);
    for (const [z, r, d, k, c] of [
      [0.729, 0.147, 0.079, 0.26, iron],
      [0.805, 0.257, 0.107, 0.319, iron],
      [0.911, 0.32, 0.137, 0.291, black],
      [1.048, 0.302, 0.027, 0.338, pewter],
      [1.075, 0.291, 0.007, 0.28, black],
    ])
      drum(...p(0, 0, z), r, d, c, k, 'wood', 18);
    // Split firewood, half-filled pail, ragged bedroll and a stool.
    for (let i = 0; i < 13; i++) {
      const q = local(x - 1.42, y - 1.34 + 0.172 * ((i % 4) - 0.9), rnd(-0.07, 0.08)),
        h = 0.119 + 0.164 * Math.floor(i / 4);
      stem(q(-0.57, 0, h), q(0.51, 0, h), 0.097, 0.084, tint(oak, rnd(0.79, 1.14)), 'wood', 7);
    }
    barrel(p, 1.44, 0.63, 0.03, 0.69);
    drum(...p(1.44, 0.63, 0.706), 0.17, 0.011, black, 0.173, 'wood', 13);
    for (const s of sides)
      for (const d of sides)
        link(p(1.66 + s * 0.297, -0.67 + d * 0.269, 0), p(1.66 + s * 0.19, -0.67 + d * 0.19, 0.457), 0.083, oak);
    box(...p(1.66, -0.67, 0.446), 0.71, 0.56, 0.158, timber, 'wood', 0.23);
    for (let n = 0; n < 3; n++)
      stem(p(-2.51, 0.49 * n - 1.12, 0.132), p(-2.34, 0.49 * n + 0.44, 0.341), 0.158, 0.213, rag, 'cloth', 12);
  }
  function spears(x, y, a) {
    const p = local(x, y, a);
    for (const s of sides) {
      for (const b of sides) stem(p(s * 1.71, b * 0.61, 0.02), p(s * 1.71, -b * 0.127, 1.73), 0.061, 0.042, oak);
    }
    link(p(-1.92, 0, 1.43), p(1.92, 0, 1.43), 0.132, timber);
    for (let j = 0; j < 8; j++) {
      const u = j * 0.377 - 1.32,
        z = rnd(2.94, 3.79);
      const P = (d, b, r) => p(u + d + 0.13 * r, b + 0.46 * r - 0.79, r);
      stem(P(0, 0, 0), P(0, 0, z), 0.033, 0.021, timber);
      stem(P(0, 0, z - 0.21), P(0, 0, z), 0.048, 0.046, iron);
      for (const s of sides) {
        F(
          [P(0, 0, z - 0.06), P(0.077 * s, 0, z + 0.101), P(0, 0, z + 0.476), P(0, 0.039 * s, z + 0.107)],
          pewter,
          'gold',
        );
      }
    }
    const q = (u, v) => p(-1.56 + u, -0.43 + v * 0.176, 0.575 + v);
    const disk = Array.from({ length: 42 }, (_, j) =>
      q(0.52 * cos((j * turn) / 42), 0.52 * sin((j * turn) / 42)),
    );
    F(disk, leather, 'wood');
    loop(q, 0, 0, 0.53, 0.056, pewter, 'wood', 43);
    stem(p(-1.56, -0.44, 0.57), p(-1.56, -0.473, 0.575), 0.13, 0.112, pewter, 'wood', 16);
    stem(p(-1.56, -0.46, 0.57), p(-1.56, -0.552, 0.575), 0.091, 0.011, iron, 'wood', 16);
  }
  const { needles } = require('../../trailer/details.cjs');
  for (let i = 0; i < 690; i++) {
    const a = (turn * i) / 690,
      d = rnd(123, 216);
    t.pine(d * sin(a), d * cos(a), 0.03, rnd(9.7, 29), tint(rgb(0x121c24), rnd(0.68, 1.42)));
  }
  for (let i = 0; i < 118; i++) {
    const a = i * 2.39,
      d = rnd(29, 101),
      x = d * sin(a),
      y = d * cos(a);
    if (abs(trailDist(x, y)) < 6.1) continue;
    if (i % 4) needles(t, x, y, 0, rnd(8.7, 19), rgb(0x0d1d23));
    else tree(x, y, 0, rnd(6.7, 13), false, i % 3 === 0);
  }
  for (const [x, y, h] of [
    [-13, 6, 9.7],
    [-8, 11, 10.66],
    [-18, -2, 14.4],
    [8.9, -12, 8.4],
    [18, -9, 12.41],
    [13, 15, 7.1],
    [6, 18, 8.2],
    [15, 26, 10.7],
  ])
    needles(t, x, y, 0, h, rgb(0x121e22));
  for (const [x, y, h] of [
    [-11.71, 15.2, 12.34],
    [-19.33, 9.3, 9.4],
    [17.71, -2.14, 11.02],
    [2.46, 22.17, 8.7],
    [8, -13.1, 10.11],
  ])
    tree(x, y, 0, h, true, true);
  for (const a of [
    [-5.31, 10.63, -0.52, 2.38, 1.87, 2.01, rgb(0x604e40), true, true],
    [0.46, 11.83, 0.12, 2.97, 2.47, 2.84, rgb(0x46465a), true, false],
    [6.69, 12.8, -0.52, 2.22, 1.95, 2.13, rgb(0x68574b)],
    [-9.39, 3.02, 1.14, 2.26, 1.86, 2.14, rgb(0x393d4a)],
    [-7.87, 17.92, -0.62, 1.94, 1.64, 1.78, rag],
    [0.26, 19.37, 0.11, 2.72, 2.15, 2.44, rag],
  ])
    tent(...a);
  hearth(-2, 6);
  wagon(8.47, 1.66, -0.64);
  spears(-5.96, 5.67, -1.03);
  barrel(local(-7, 1.85), 0, 0, 0.015);
  barrel(local(-7.74, 0.93), 0, 0, 0.035, 0.94);
  // The approaches are open all the way to the distant treeline.
  sight('Camp', -2, 6, 0.83, 57, 11);
  sight('Eastward road', 84, 66, 2, 63, 12);
};

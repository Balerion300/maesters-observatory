'use strict';
// A lookout beneath the beacon and the same tower from the Honeywine.
// Battle Isle's plain black square, the stepped stone shaft and a fire
// visible out in the sound come first. The loggias, ribs and cupolas
// are an interpretation of how the successive terraces might be used.
const { PI, sin, cos, abs } = Math,
  turn = 2 * PI;
module.exports = function hightower(t, fromBridge) {
  const { F, drum, point, link, box, glow, pool, rgb, tint, eye, mist, local } = t;
  const limestone = rgb(0x687283),
    pale = rgb(0x849097),
    shadow = rgb(0x202838),
    soot = rgb(0x0d1523);
  const bronze = rgb(0x776044),
    patina = rgb(0x264955),
    iron = rgb(0x202330);
  // Survey from a northern corbel, so the top gallery does not obscure
  // the Honeywine. The bridge sees the whole stack at the island centre.
  const polar = (r, a, z) => point(0, 0, z, r, a);
  if (fromBridge) {
    // A low natural island, then a stark unarticulated black fortress.
    drum(0, 0, -1, 119, 4, soot, 108, 'ash', 31);
    drum(0, 0, 2.8, 106, 2.6, shadow, 102, 'stone', 32);
    box(0, 0, 4.7, 140, 140, 26, soot, 'matte', 0.102);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        const p = local(0, 0, 0.102 + (i * PI) / 2);
        for (let j = 0; j < 20; j++) {
          const x = 6.9 * j - 65.4;
          if (abs(x) < 9) continue;
          box(
            ...p(x, s * 70.01, 18.3),
            0.79,
            0.15,
            3.8,
            j % 5 === 1 ? rgb(0xba7040) : t.black,
            j % 5 === 1 ? 'fire' : 'matte',
            0.102 + (i * PI) / 2,
          );
        }
      }
    }
    const pier = local(0, 0, 0.102);
    for (let i = 0; i < 26; i++) {
      box(...pier(0, 72 + 0.85 * i, 4.5), 17 + i * 0.33, 1.3, 9 - 0.33 * i, shadow, 'stone', 0.102);
    }
    for (const s of [-1, 1]) {
      const pos = pier(11 * s, 78, 9.8);
      t.brazier(...pos, 2.22);
      glow(...pier(11 * s, 78, 12.4), 9.2, 1.1);
    }
    // The white stone rises in unequal steps. Loggias grow taller and
    // narrower as they climb. A shadow line separates each upper walk.
    const tiers = [
      [30.6, 62.4, 61, 24],
      [62.4, 96.2, 49, 22],
      [96.2, 122.4, 41, 20],
      [122.4, 153.3, 34, 16],
      [153.3, 176.8, 27, 14],
      [176.8, 200.8, 21, 12],
      [200.8, 227.7, 13.7, 10],
    ];
    function lanternTurret(r, a, b, h, w) {
      const [x, y] = polar(r, a, b);
      drum(x, y, b - w * 1.57, 0.14, w * 1.62, shadow, w * 1.1, 'stone', 12);
      drum(x, y, b, w * 1.08, h, limestone, w, 'stone', 12);
      drum(x, y, b + h - 1, w, 1.42, pale, w * 1.24, 'stone', 12);
      drum(x, y, b + h + 0.4, w * 1.27, w * 0.59, patina, w * 0.63, 'roof', 12);
      drum(x, y, b + h + w * 0.52, w * 0.7, w * 1.83, patina, 0.09, 'roof', 12);
      drum(x, y, b + h + w * 2.15, 0.18, w * 0.8, bronze, 0.09, 'gold', 7);
      t.ringLights(x, y, b + h - 6, w + 0.08, 7, 0.98, 3.9, 0.38, 0, true, false);
    }
    for (const [k, [base, cap, r, n]] of tiers.entries()) {
      const height = cap - base,
        step = turn / n,
        angle = k % 2 ? 0.13 : 0;
      const ring = (z, rad, h, c, rt = rad, m = 'stone') => drum(0, 0, z, rad, h, c, rt, m, n * 3, angle);
      ring(base - 0.3, r, height - 0.92, limestone, r - 1.6);
      ring(base, r + 0.91, 1.7, tint(pale, 0.69), r + 0.38);
      ring(base + 1.66, r + 0.45, 0.86, pale, r - 0.03);
      ring(cap - 4.9, r - 1.2, 0.72, shadow, r - 0.6);
      ring(cap - 4.13, r - 0.64, 2.8, limestone, r + 1.54);
      ring(cap - 2.21, r + 1.02, 0.37, shadow, r + 1.67);
      ring(cap - 1.37, r + 1.51, 0.41, pale, r + 1.87);
      ring(cap - 1.01, r + 1.62, 1.28, limestone);
      ring(cap + 0.16, r + 1.75, 0.41, pale);
      for (let i = 0; i < n; i++) {
        const a = i * step + angle,
          face = (d, u, z) => polar(r + d, a + u / r, z);
        if (fromBridge && sin(a) < -0.17) continue;
        const w = r * step;
        // Buttress foot tapers to a pilaster below the corbel course.
        const pilaster = a + step * 0.5;
        const A = polar(r + 0.43, pilaster, base + 0.5),
          B = polar(r - 1, pilaster, cap - 3.1);
        link(A, B, 0.19 * w, pale, 'stone', 2.57);
        link(
          polar(r + 0.8, pilaster, base),
          polar(r + 0.57, pilaster, base + 6.2),
          0.23 * w,
          limestone,
          'stone',
          2.93,
        );
        link(
          polar(r - 0.1, pilaster, cap - 7.5),
          polar(r + 1.42, pilaster, cap - 2.33),
          0.2 * w,
          pale,
          'stone',
          1.31,
        );
        const h = height - 9.73;
        const p = (u, v, d = 0) =>
          face((-1.6 * (3.25 + v * h)) / (height - 1) + d + 0.16, w * u, base + 3.25 + v * h);
        function shape(x, y, half, ht, d, c, m = 'stone') {
          const v = (u, z) => p(x + u * half, y + z * ht, d);
          F([v(-1, 0), v(1, 0), v(1, 0.74), v(0.76, 0.88), v(0, 1), v(-0.76, 0.88), v(-1, 0.74)], c, m);
        }
        shape(0, 0.01, 0.357, 0.99, 0.34, shadow);
        const lit = (i * 17 + k * 14) % 13;
        const floors = k === 6 ? 1 : k < 4 ? 3 : 2;
        for (const sign of [-1, 1]) {
          for (let level = 0; level < floors; level++) {
            const pick = (lit * 13 + 2 * level + (k + 1) * (i % 3) + sign * level + 5) % 11;
            const light = pick < 7 ? tint(rgb(0xfac56f), 0.68 + 0.043 * pick) : rgb(0x091326);
            shape(
              0.137 * sign,
              0.14 + (level * 0.668) / floors,
              0.088,
              0.578 / floors,
              0.54,
              light,
              pick < 7 ? 'fire' : 'matte',
            );
          }
          link(p(0.33 * sign, 0.01, 0.38), p(0.33 * sign, 0.73, 0.38), 0.052 * w, pale, 'stone');
          link(p(0.33 * sign, 0.73, 0.39), p(0.21 * sign, 0.89, 0.39), 0.057 * w, pale, 'stone');
          link(p(0.21 * sign, 0.89, 0.39), p(0, 1.01, 0.39), 0.065 * w, pale, 'stone');
        }
        for (let f = 1; f < floors; f++)
          link(
            p(-0.35, 0.116 + (0.668 * f) / floors, 0.79),
            p(0.35, 0.116 + (0.668 * f) / floors, 0.79),
            0.41,
            limestone,
            'stone',
          );
        link(p(-0.37, 0.11, 0.73), p(0.37, 0.11, 0.73), 0.58, pale, 'stone');
        if (lit < 9) glow(...p(0, 0.45, 1.18), w * 0.61, 0.32);
        if (i % 2 === 0 && k % 2 === 0) glow(...p(0, 0.12, 1), w * 0.79, 0.58);
        if (i % 2 === 0 && k !== 6) {
          box(...polar(r + 1.1, pilaster, cap - 0.1), 1.27, 1.74, 2.34, limestone, 'stone', pilaster);
          drum(...polar(r + 1.1, pilaster, cap + 1.64), 1.45, 3.12, pale, 0.023, 'stone', 7);
        }
      }
      if ([0, 2, 4, 5].includes(k)) {
        const radius = [6, 0, 4.7, 0, 3.36, 2.81][k];
        for (let i = 0; i < 6; i++)
          lanternTurret(r - 0.82, (turn * i) / 6 + k * 0.25, cap - 13, 19 + (i % 2) * 2, radius);
      }
    }
    // Weathered bronze basket. The tongues are bent in a common wind.
    drum(0, 0, 227.4, 11.43, 4.91, limestone, 14.47, 'stone', 32);
    drum(0, 0, 232.2, 14.58, 2.61, pale, 14.38, 'stone', 32);
    drum(0, 0, 234.7, 14.98, 0.83, limestone, 14.92, 'stone', 32);
    drum(0, 0, 235.33, 6.12, 3.63, iron, 9.53, 'wood', 24);
    for (let i = 0; i < 24; i++) {
      const a = (i * turn) / 24;
      link(polar(5.2, a, 235), polar(10.03, a, 240.37), 0.68, bronze, 'gold');
      for (const [h, r] of [
        [237.93, 8.5],
        [239.4, 9.48],
      ])
        link(polar(r, a, h), polar(r, a + turn / 24, h), 0.59, bronze, 'gold');
    }
    for (let j = 0; j < 77; j++) {
      const a = j * 2.39996,
        r = 8.98 * Math.sqrt((j + 0.4) / 77);
      const h = 6.73 + (1 - r / 9) * 8.64 + 2.92 * sin(j * 0.78);
      const p = (v, u) => [
        r * cos(a) + u * (1 - v) + v * v * 2.5 + sin(v * 9 + j) * 0.64,
        r * sin(a) + v * 0.72,
        238.8 + v * h,
      ];
      for (let k = 0; k < 8; k++) {
        const v = k / 8,
          w = (k + 1) / 8;
        F(
          [p(v, -2.62), p(v, 2.62), p(w, 2.62), p(w, -2.62)],
          [255 - 57 * v, 171 - 92 * v + 37 * cos(j), 66],
          'fire',
        );
      }
    }
    glow(0, 0, 243.9, 59, 2.21);
    glow(0, 0, 244.5, 23, 2.95, [255, 212, 125]);
    mist(0, 0, 246, 79, 20, -21, 0.33, [123, 87, 68]);
    return;
  }
  // A seat immediately below the beacon. An inset brass compass and a
  // stone coping trace the high ledge without closing the river view.
  const z = eye - 1.66;
  const rail = tint(limestone, 0.46),
    edge = tint(bronze, 0.56);
  // A low coping allows the observer to look straight down at the
  // anchorage. The posts carry a copper disk with a scored compass point.
  const ledge = (r, a, z) => polar(r * 0.844, a, z);
  drum(0, 0, z - 1.1, 1.15, 1.105, shadow, 1.18, 'wood', 64);
  drum(0, 0, z, 1.14, 0.019, iron, 1.14, 'marble', 64);
  for (let j = 0; j < 64; j++) {
    const a = (turn * j) / 64,
      b = a + turn / 64;
    const section = (r, h) => [ledge(r, a, z + h), ledge(r, b, z + h)];
    const wall = tint(rail, 0.88 + 0.13 * sin(42 * a));
    for (const [radius, height, depth, thick, c, mat] of [
      [1.341, 0.224, 0.141, 0.434, wall, 'slate'],
      [1.322, 0.14, 0.155, 0.12, rail, 'slate'],
      [1.327, 0.391, 0.17, 0.047, edge, 'wood'],
      [1.33, 0.464, 0.185, 0.102, wall, 'slate'],
      [1.326, 0.519, 0.202, 0.028, rail, 'marble'],
      [1.226, 0.541, 0.026, 0.023, edge, 'wood'],
      [1.435, 0.538, 0.027, 0.039, patina, 'matte'],
      [1.25, 0.031, 0.023, 0.02, bronze, 'gold'],
      [1.23, 0.031, 0.013, 0.02, bronze, 'gold'],
      [0.382, 0.031, 0.031, 0.02, bronze, 'gold'],
    ]) {
      link(...section(radius, height), depth, c, mat, thick);
    }
    link(
      ledge(1.235, a, z + 0.033),
      ledge(j % 4 ? 1.264 : 1.314, a, z + 0.033),
      j % 4 ? 0.009 : 0.017,
      bronze,
      'gold',
    );
    if (j % 8 === 0) {
      const p = ledge(1.335, a, z);
      drum(...p, 0.136, 0.51, rail, 0.113, 'matte', 8);
      drum(...ledge(1.335, a, z + 0.506), 0.124, 0.068, edge, 0.131, 'wood', 16);
      drum(...ledge(1.335, a, z + 0.574), 0.132, 0.034, tint(patina, 0.74), 0.119, 'matte', 24);
      drum(...ledge(1.335, a, z + 0.606), 0.107, 0.011, tint(iron, 0.74), 0.108, 'matte', 24);
      for (const s of [-1, 1])
        F(
          [ledge(1.439, a, z + 0.62), ledge(1.304, a + s * 0.043, z + 0.62), ledge(1.335, a, z + 0.62)],
          s > 0 ? bronze : edge,
          'gold',
        );
    }
    if (j % 4 === 0) {
      const r = j % 16 === 0 ? 1.181 : j % 8 === 0 ? 0.97 : 0.72;
      for (const s of [-1, 1]) {
        F(
          [ledge(0.11, a, z + 0.033), ledge(0.348, a + s * 0.306, z + 0.033), ledge(r, a, z + 0.033)],
          s < 0 ? bronze : patina,
          'gold',
        );
      }
    }
  }
  pool(-0.91, -0.76, eye + 0.4, 2.38, 0.57);
  pool(0.77, -0.21, eye + 0.43, 1.91, 0.3);
};

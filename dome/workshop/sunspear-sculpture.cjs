'use strict';
// Sunspear. World axes in metres, z measured from the sea. The moving eye
// and the lookout plates both use these buildings. See the Old Palace room
// studies in Blood of Dragons (#2911, #2975, #2987, #2996 and #3042).
const { PI, sin, cos, abs, min, max, atan2 } = Math;
const tau = 2 * PI,
  sides = [-1, 1];
const base = 4.18;
const circle = (n, fn) => {
  for (let j = 0; j < n; j++) fn((tau * j) / n, j, tau / n);
};
const shift =
  (p, u = 0, v = 0, z = 0) =>
  (x, y, d = 0) =>
    p(x + u, y + v, d + z);
// A patch on the building. u runs along the wall, v upward and d outward.
const face =
  (x, y, z, a) =>
  (u, v, d = 0) => [x - u * sin(a) + d * cos(a), y + u * cos(a) + d * sin(a), z + v];
const wallAt = (x, y, z, r, a) => face(x + r * cos(a), y + r * sin(a), z, a);

module.exports = function sculpt(t, [sunX, sunY]) {
  const { F, rgb, tint, point, link, drum, box, glow, pool, block, local } = t;
  const sand = rgb(0x584440),
    edge = rgb(0x836153),
    pale = rgb(0x92755f),
    shade = rgb(0x392d33);
  const gold = rgb(0xb77b39),
    high = rgb(0xf4ba67),
    bronze = rgb(0x62402f),
    brass = rgb(0x885634);
  const cedar = rgb(0x40252b),
    lead = rgb(0x151524),
    dark = rgb(0x080e1a),
    sea = rgb(0x213b50);
  const cream = rgb(0xc49353),
    red = rgb(0x993636);
  const jewels = [0x235285, 0x33557c, 0x387979, 0x9b4726, 0xc17b2c, 0x324482, 0x894148].map(rgb);
  // A local seed protects consistency between the two cameras. The generic
  // masonry generator can skip hidden windows and consume different randoms.
  let state = 64361;
  const rand = (a, b) => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return a + ((b - a) * state) / 4294967296;
  };
  const rect = (p, w, h, c, mat = 'matte', d = 0) =>
    F([p(-w * 0.5, 0, d), p(w * 0.5, 0, d), p(w * 0.5, h, d), p(-w * 0.5, h, d)], c, mat);
  const band = (p, u, v, w, h, d, c, mat = 'matte', depth = w) =>
    link(p(u - w * 0.5, v, d), p(u + w * 0.5, v, d), depth, c, mat, h);

  function rosette(p, r, fill, gilt, d = 0, detail = 8) {
    const P = (u, a, h = 0) => p(u * r * cos(a), u * r * sin(a), d + h * r);
    circle(detail, (a, i, k) => {
      const c = fill[i % fill.length];
      F([P(0, 0), P(0.55, a - k / 2), P(1, a), P(0.55, a + k / 2)], c, 'glass');
      link(P(0.55, a - k / 2, 0.017), P(1, a, 0.017), 0.051 * r, gilt, 'gold');
      link(P(0.55, a + k / 2, 0.017), P(1, a, 0.017), 0.051 * r, gilt, 'gold');
      F([P(0, 0, 0.027), P(0.26, a - k / 2, 0.027), P(0.26, a + k / 2, 0.027)], high, 'gold');
    });
    circle(detail * 2, (a, i, k) => link(P(1.05, a, 0.022), P(1.05, a + k, 0.022), 0.078 * r, gilt, 'gold'));
  }

  // Pointed two-centred window. Lay a narrow chamfer, alternating voussoirs
  // and a second fading edge around the actual arch profile. Bright panes
  // have their own bronze mullions, leads, rosettes and coloured borders.
  function window(p, w, h, c, ornate = false, glass = false) {
    const rise = min(h * 0.42, w * 0.83),
      shoulder = h - rise;
    const n = ornate ? 12 : 6,
      depth = min(0.45, 0.14 * w);
    const arch = (u, i, r = 0, d = 0) => {
      const a = i / n;
      return p(u * (0.5 * w + r) * (1 - a * a), shoulder + (rise + r) * (0.72 * a + 0.28 * a * a), d);
    };
    rect(p, w, shoulder, c, glass ? 'glass' : 'matte', 0.028);
    for (const s of sides) {
      for (let j = 0; j < n; j++) {
        F([p(0, shoulder, 0.028), arch(s, j, 0, 0.028), arch(s, j + 1, 0, 0.028)], c, glass ? 'glass' : 'matte');
      }
      const rim = (a, b, d, f, col, mat) => {
        for (let j = -1; j < n; j++) {
          const q = (i, r, x) => (i === -1 ? p(s * (w * 0.5 + r), -r, x) : arch(s, i, r, x));
          F([q(j, a, d), q(j, b, f), q(j + 1, b, f), q(j + 1, a, d)], col, mat, j < 0 ? 1 : j % 2 ? 0.94 : 1.04);
        }
      };
      rim(0, w * 0.08, 0.03, depth, shade, 'matte');
      rim(w * 0.08, w * 0.155, depth, depth + 0.025, edge, 'stone');
      rim(w * 0.155, w * 0.213, depth + 0.025, 0.016, sand, 'stone');
      if (ornate) {
        const trim = (z, r, col, mat) => {
          for (let j = 0; j < n; j++)
            link(arch(s, j, w * z, depth + 0.05), arch(s, j + 1, w * z, depth + 0.05), w * r, col, mat);
          link(p(s * w * (0.5 + z), 0, depth + 0.05), arch(s, 0, w * z, depth + 0.05), w * r, col, mat);
        };
        trim(0.071, 0.044, brass, 'gold');
        trim(0.172, 0.033, pale, 'matte');
      }
    }
    band(p, 0, -0.077 * w, 1.42 * w, 0.14 * w, 0.075, edge, 'stone', depth * 1.94);
    if (!glass) return;
    const mid = shoulder * 0.56;
    link(p(0, 0, 0.055), p(0, h, 0.055), w * 0.023, lead, 'wood');
    for (const s of sides) {
      const stem = s * w * 0.42;
      rect(shift(p, stem), 0.09 * w, shoulder, jewels[3], 'glass', 0.041);
      link(p(s * w * 0.36, 0, 0.049), p(s * w * 0.36, shoulder, 0.049), w * 0.026, lead, 'wood');
      for (let j = 0; j < 4; j++) {
        const cell = shoulder * 0.25,
          y = cell * j;
        F(
          [
            p(stem, y, 0.056),
            p(stem + w * 0.05, y + 0.5 * cell, 0.056),
            p(stem, y + cell, 0.056),
            p(stem - w * 0.05, y + 0.5 * cell, 0.056),
          ],
          j % 2 ? jewels[4] : jewels[2],
          'glass',
        );
        link(p(0, y, 0.057), p(s * w * 0.36, y + cell, 0.057), w * 0.012, lead, 'wood');
        link(p(0, y + cell, 0.057), p(s * w * 0.36, y, 0.057), w * 0.012, lead, 'wood');
      }
    }
    for (const y of [0, shoulder, mid])
      link(p(-w * 0.5, y, 0.068), p(w * 0.5, y, 0.068), w * 0.037, lead, 'wood');
    if (ornate) {
      rosette(shift(p, 0, shoulder + rise * 0.31), w * 0.266, [jewels[4], jewels[3]], brass, 0.086);
      rosette(shift(p, 0, mid), w * 0.321, [jewels[2], jewels[1]], gold, 0.082);
    }
  }

  // The split, sun-coloured banners hang vertically against the stone as
  // in the views from the Old Palace Square and the outer and inner yards.
  function hanging(p, w, h, phase = 0) {
    const cloth = (u, v, d = 0) =>
      p(u * w, -v * h, d + 0.078 * w * cos(4.6 * PI * u + v * 0.78 + phase) + 0.14 * w * v * v + 0.13 * w);
    // The Martell sun is red on orange. The yellow spear runs from the
    // lower fly to the upper hoist. Fold the embroidery with the field.
    const n = 36, field = rgb(0xe18228), sunRed = rgb(0xb82019);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 20; j++) {
        const a = i / n - 0.5,
          b = a + 1 / n;
        const at = (u, j) => cloth(u, j * 0.05 * (1 - 0.17 * (1 - 2 * abs(u))));
        F([at(a, j), at(b, j), at(b, j + 1), at(a, j + 1)], i === 0 || i === n - 1 ? brass : field, 'cloth');
      }
    link(p(-0.67 * w, 0, w * 0.14), p(0.67 * w, 0, w * 0.14), w * 0.049, bronze, 'gold');
    const on = (x, y, d) => cloth(x, 0.36 - y * w / h, w * d);
    const ray = (r, a) => on(cos(a) * r, sin(a) * r, 0.024);
    circle(24, (a, i, f) => {
      const col = i % 2 ? tint(sunRed,0.87) : sunRed;
      for (let k=0;k<4;k++) {
        const r = k * 0.052, s = r + 0.052;
        F([ray(r,a), ray(s,a), ray(s,a+f), ray(r,a+f)], sunRed, 'cloth');
      }
      const m = a + f/2, bend = i%2 ? 0.042 : 0;
      F([ray(0.207,a),ray(0.293,m-0.049+bend),ray(0.293,m+0.049+bend),ray(0.207,a+f)], col, 'cloth');
      F([ray(0.293,m-0.049+bend),ray(i%2 ? 0.355 : 0.4,m),ray(0.293,m+0.049+bend)], col, 'cloth');
    });
    const dart = (t,r) => on((r-t)*Math.SQRT1_2,(r+t)*Math.SQRT1_2,0.052);
    for (let i=-10;i<10;i++) {
      const a=i*0.047, b=a+0.047;
      F([dart(a,-0.019),dart(b,-0.019),dart(b,0.019),dart(a,0.019)], high, 'cloth');
    }
    for (const sign of sides) {
      F([dart(0.393,0),dart(0.458,sign*0.056),dart(0.582,0)], sign>0 ? high : cream, 'cloth');
      F([dart(-0.426,0),dart(-0.462,sign*0.034),dart(-0.522,0)], high, 'cloth');
    }
  }

  function spear() {
    // Chamfered shaft, west solar and shorter crown follow the game atlas.
    // 150 feet of stone and another 30 feet of gilded steel (AFFC, The
    // Captain of Guards). Four paired lancets occupy the top chamber.
    const prism = (r, a, b, c, mat = 'stone', chamfer = 0.28) => {
      const coords = [];
      circle(4, (angle) => {
        const p = local(0, 0, angle);
        coords.push(p(r, -r * (1 - chamfer)), p(r, r * (1 - chamfer)));
      });
      block(coords, base + a, b - a, c, mat);
    };
    const h = 45.72,
      z = base + h;
    for (const [w, a, b, c, kind] of [
      [5.15, -0.12, 1.05, shade],
      [4.91, 1, 2.24, edge],
      [4.55, 2.2, 29.88, sand],
      [4.71, 4.43, 4.8, edge],
      [4.68, 15.92, 16.22, edge],
      [4.67, 28.76, 29.27, shade],
      [4.93, 29.22, 30.09, edge],
      [4.99, 30.05, 30.23, bronze, 'gold'],
      [3.99, 30.17, 37.88, sand],
      [4.17, 36.67, 37.32, shade],
      [4.53, 37.3, 37.74, edge],
      [4.82, 37.72, 38.32, pale],
      [4.61, 38.28, 38.65, bronze, 'gold'],
      [3.21, 38.56, 44.38, sand],
      [3.38, 44.21, 44.76, edge],
      [3.62, 44.68, 44.92, pale],
      [3.54, 44.89, 45.22, brass, 'gold'],
      [3.26, 45.21, h, edge],
    ])
      prism(w, a, b, c, kind);

    circle(4, (a, j) => {
      const lower = wallAt(0, 0, base, 4.55, a),
        mid = wallAt(0, 0, base, 3.99, a),
        high = wallAt(0, 0, base, 3.21, a);
      for (const s of sides) {
        // Slim stone piers and a pair of tall lower recesses.
        const pier = (p, d, low, top, w, c, mat = 'stone') =>
          link(p(s * d, low, 0.11), p(s * d, top, 0.11), w, c, mat);
        pier(lower, 3.04, 2.12, 29.34, 0.54, edge);
        pier(lower, 2.61, 4.69, 28.97, 0.2, pale);
        pier(mid, 2.56, 30, 37.49, 0.51, edge);
        pier(high, 2.1, 38.66, 44.51, 0.44, pale);
        pier(high, 1.91, 38.77, 44.25, 0.126, brass, 'gold');
        window(shift(high, s * 0.93, 39.46), 1.08, 3.99, s > 0 && j === 2 ? cream : dark, true, s > 0 && j === 2);
        // Engaged corner shafts under the lantern's lower ledge.
        const q = local(0, 0, a);
        for (const [r, u, v] of [
          [4.5, 2.91, 29.1],
          [4.03, 2.51, 37.4],
          [3.26, 2.03, 44.32],
        ]) {
          const pt = q(r + 0.01, s * u, base + v);
          drum(...pt, 0.32, 0.54, pale, 0.37, 'stone', 10);
          drum(pt[0], pt[1], pt[2] - 0.16, 0.29, 0.21, brass, 0.31, 'gold', 10);
        }
      }
      for (const [i, y] of [6.82, 12.41, 18.19, 23.79].entries()) {
        const lit = (j * 3 + i * 2) % 7 === 3;
        window(shift(lower, 0, y), 1.07, 3.51, lit ? cream : dark, true, lit);
        if (lit) glow(...lower(0, y + 1.6, 0.41), 3.7, 0.26);
      }
      window(shift(mid, 0, 31.12), 1.47, 4.37, j === 2 ? cream : dark, true, j === 2);
      if (j === 2) glow(...mid(0, 33.11, 0.29), 4.56, 0.31);
      for (const [p, w, b] of [
        [mid, 3.83, 37.42],
        [high, 2.79, 44.52],
        [lower, 3.88, 29.23],
      ]) {
        for (let i = -5; i <= 5; i++) {
          const a = i * 0.147 * w;
          link(p(a, b - 1.11, 0), p(a, b + 0.13, 0.53), 0.23, edge, 'stone', 0.38);
          link(p(a, b - 0.51, 0.36), p(a, b + 0.14, 0.71), 0.22, pale, 'stone', 0.26);
        }
      }
      // A low parapet leaves the raised crown legible against open sky.
      for (let i = -2; i <= 2; i++) {
        const p = wallAt(0, 0, base, 4.42, a);
        const u = 1.28 * i;
        const b = p(u, 38.16);
        box(...b, 0.52, 0.66, 0.97, sand, 'stone', a);
        box(...p(u, 39.09), 0.59, 0.71, 0.12, pale, 'stone', a);
      }
    });
    // The solar projects on the west, under the central stages.
    box(-6.34, 0, base, 6.41, 8.29, 14.28, sand, 'stone');
    box(-6.34, 0, base + 14.21, 6.88, 8.78, 0.53, edge, 'stone');
    for (const [x, y, a, count] of [
      [-9.56, 0, PI, 3],
      [-6.74, 4.17, PI / 2, 2],
      [-6.74, -4.17, -PI / 2, 2],
    ]) {
      const p = face(x, y, base, a);
      for (let j = 0; j < count; j++) {
        const u = (j - (count - 1) * 0.5) * 2.12;
        window(shift(p, u, 8.21), 1.17, 4.41, j === 0 ? jewels[4] : dark, true, j === 0);
        link(p(u, 12.48, 0.04), p(u, 14.27, 0.64), 0.33, edge, 'stone');
      }
      band(p, 0, 15.01, 2.35 * count, 0.56, 0.11, sand, 'stone', 0.43);
    }
    // A forged leaf with a raised medial rib, rather than a cone.
    for (const [r, a, b, s, c] of [
      [1.94, 0, 0.23, 1.71, brass],
      [1.28, 0.21, 0.53, 0.73, gold],
      [0.54, 0.48, 0.93, 0.32, high],
      [0.25, 0.72, 5.63, 0.18, gold],
      [0.36, 5.18, 5.51, 0.34, high],
      [0.46, 5.51, 5.83, 0.24, gold],
    ]) {
      drum(0, 0, z + a, r, b - a, c, s, 'gold', 18);
    }
    const blade = local(0, 0, 1.064);
    const sections = [
      [5.72, 0.23, 0.22],
      [6.06, 0.79, 0.24],
      [6.46, 0.86, 0.27],
      [7.14, 0.68, 0.21],
      [8.02, 0.37, 0.136],
      [9.144, 0.009, 0.006],
    ];
    for (let j = 0; j < sections.length - 1; j++) {
      const B = (i, u, d) => {
        const [h, w, r] = sections[i];
        return blade(w * u, r * d, z + h);
      };
      for (const u of sides)
        for (const d of sides) {
          F([B(j, 0, d), B(j, u, 0), B(j + 1, u, 0), B(j + 1, 0, d)], u < 0 ? gold : high, 'gold');
          link(B(j, 0, d), B(j + 1, 0, d), 0.041, high, 'gold');
        }
    }
    // A ceremonial hanging on the north side and a tile band around the
    // top room. From the reverse lookout the west solar remains visible.
    hanging(wallAt(0, 0, base + 28.56, 4.93, PI / 2), 3.29, 11.34, 0.87);
    circle(4, (a, j) => {
      const p = wallAt(0, 0, base + 38.62, 3.28, a);
      band(p, 0, 0.37, 4.42, 0.61, 0.12, sea, 'matte', 0.078);
      for (let i = -4; i <= 4; i++) {
        const u = i * 0.46;
        F(
          [p(u - 0.217, 0.37, 0.163), p(u, 0.138, 0.163), p(u + 0.217, 0.37, 0.163), p(u, 0.602, 0.163)],
          i % 2 ? edge : brass,
          'gold',
        );
      }
      if (j === 2 || j === 1) {
        for (const s of sides) {
          const q = wallAt(0, 0, base + 29.85, 4.67, a);
          drum(...q(s * 2.52, 0), 0.33, 0.68, sand, 0.31, 'stone', 12);
          lamp(...q(s * 2.52, 0.68), 1.72);
        }
      }
    });
    glow(-0.47, 0.31, z + 6.54, 4.3, 0.51, [255, 189, 86]);
  }

  function sun() {
    // A round room enclosed by twelve deep bays. A band of many-coloured
    // windows runs under the gold and leaded glass dome. The narrow-blue
    // and amber details derive from the throne room and solar studies.
    const n = 12,
      off = PI / n;
    const ring = (r, z, h, c, r2 = r, m = 'stone', segments = n) =>
      drum(sunX, sunY, z, r, h, c, r2, m, segments, segments === n ? off : 0);
    for (const args of [
      [16.42, base - 0.12, 1.04, edge],
      [16.19, base + 0.87, 2.4, sand, 15.7],
      [15.84, 7.36, 0.71, edge],
      [15.16, 7.92, 12.77, sand],
      [15.52, 10.43, 0.22, edge],
      [15.77, 18.64, 0.36, edge],
      [15.98, 18.99, 0.27, bronze, 16.18, 'gold'],
      [16.2, 19.24, 0.61, pale, 16.46],
      [16.5, 19.83, 0.41, edge],
      [14.07, 20, 13.19, sand],
      [14.48, 20.23, 0.41, bronze, 14.26, 'gold'],
      [14.77, 32.62, 0.52, edge],
      [15.09, 33.08, 0.32, brass, 15.27, 'gold'],
      [15.51, 33.34, 0.66, pale],
      [15.72, 33.91, 0.54, gold, 15.74, 'gold'],
      [14.91, 34.4, 0.42, bronze, 14.74, 'gold', 72],
    ])
      ring(...args);
    circle(n, (a, j, k) => {
      const p = wallAt(sunX, sunY, 20.49, 14.07 * cos(off) + 0.021, a);
      const q = wallAt(sunX, sunY, base, 15.16 * cos(off) + 0.051, a);
      // A central lancet holds two layers of coloured lights.
      window(shift(p, 0, 0.98), 4.34, 10.11, jewels[[0, 5, 1, 5, 6, 0][j % 6]], true, true);
      // Narrow stone colonnettes throw sharp lines down the corners.
      const shaft = (a, r, h, w, z, c, mat = 'stone') => drum(...point(sunX, sunY, z, r, a), w, h, c, w, mat, 12);
      for (const [z, r, h, w, c, m] of [
        [7.92, 15.13, 11.31, 0.49, edge],
        [20.41, 14.08, 11.13, 0.53, pale],
        [30.74, 14.12, 1.25, 0.78, edge],
        [31.78, 14.36, 0.81, 0.94, pale],
        [31.5, 14.19, 0.25, 0.83, brass, 'gold'],
        [20.31, 14.11, 0.7, 0.84, edge],
        [20.99, 14.12, 0.28, 0.7, brass, 'gold'],
      ]) {
        shaft(a + off, r, h, w, z, c, m);
      }
      for (const side of sides) {
        const lit = (j * 2 + side + 13) % 5 === 0;
        window(shift(q, side * 1.41, 7.34), 1.18, 4.76, lit ? cream : dark, true, lit);
        link(p(side * 3.1, 0.64, 0.36), p(side * 3.1, 10.08, 0.36), 0.17, brass, 'gold');
        link(p(side * 3.04, 10.1, 0.36), p(side * 3.04, 11.89, 0.36), 0.21, brass, 'gold');
        // Spandrels edged in contrasting recessed stars.
        rosette(shift(p, side * 2.15, 10.57), 0.48, [jewels[5], jewels[3]], bronze, 0.14);
        if (lit) glow(...q(side * 1.41, 9.43, 0.67), 3.12, 0.27);
      }
      for (let f = -4; f <= 4; f++) {
        const d = f * 0.81;
        link(q(d, 13.15, 0.06), q(d, 15.1, 1.1), 0.47, edge, 'stone', 0.43);
        link(q(d, 14.11, 0.41), q(d, 15.3, 1.42), 0.36, pale, 'stone', 0.36);
        link(p(d * 0.87, 11.46, 0.14), p(d * 0.87, 12.6, 1.21), 0.34, edge, 'stone', 0.39);
      }
      glow(...p(0, 4.51, 0.91), 8.65, 0.23, [255, 146, 69]);
      glow(...p(0, 7.79, 0.65), 6.12, 0.23, [89, 148, 247]);
      // Narrow battlement wrapping the foot of the throne chamber.
      for (let m = -2; m <= 2; m++) {
        const u = m * 1.59,
          P = q(u, 15.92, 1.16);
        box(...P, 0.79, 0.87, 1.27, sand, 'stone', a);
        box(...q(u, 17.1, 1.16), 0.86, 0.94, 0.18, pale, 'stone', a);
      }
    });
    // The gilded shell is a continuous series of convex repoussé gores.
    // The glass petals widen then taper. Their lead seams actually stand
    // proud of the material, so they read against both moonlight and sky.
    const radius = 14.26,
      rise = 10.14,
      low = 34.81,
      count = 16;
    const domePoint = (a, u, v, d = 0) => {
      const t = PI * 0.5 * v;
      const r = radius * cos(t),
        fluting = 0.19 * cos(2 * PI * u) * sin(PI * v);
      return point(
        sunX,
        sunY,
        low + (rise + d + fluting) * sin(t),
        r + (d + fluting) * cos(t),
        a + (tau * u) / count,
      );
    };
    circle(count, (a, i, k) => {
      const P = (u, v, d = 0) => domePoint(a, u, v, d);
      const n = 24;
      for (let j = 0; j < n; j++) {
        const v = j / n,
          w = (j + 1) / n;
        for (let l = 0; l < 8; l++) {
          const r = l / 8 - 0.5,
            s = r + 0.125;
          F([P(r, v), P(s, v), P(s, w), P(r, w)], tint(gold, 0.84 + 0.072 * ((i + j + l) % 4)), 'gold');
          if (j === 3 || j === 16 || j === 19) {
            link(P(r, v, 0.06), P(s, v, 0.06), 0.124, bronze, 'gold');
          }
        }
        for (const [u, width, c] of [
          [-0.5, 0.29, bronze],
          [-0.5, 0.121, high],
          [-0.425, 0.082, brass],
          [0.425, 0.082, brass],
        ]) {
          const d = c === high ? 0.24 : 0.066;
          link(P(u, v, d), P(u, w, d), width * (1 - 0.79 * v), c, 'gold');
        }
      }
      const petal = (s, u, v, d = 0) => {
        const w = 0.277 * (0.48 + 0.65 * sin(PI * v) ** 0.84) * (1 - v ** 6);
        return P(s * u * w, 0.152 + v * 0.49, 0.125 + d);
      };
      for (let j = 0; j < 20; j++) {
        const v = j / 20,
          w = (j + 1) / 20;
        for (const s of sides) {
          const Q = (u, v, d) => petal(s, u, v, d);
          const g = j < 3 || j > 15 ? jewels[3] : jewels[i % 4 === 0 ? 2 : i % 2 ? 0 : 1];
          F([Q(0, v), Q(1, v), Q(1, w), Q(0, w)], g, 'glass');
          link(Q(1, v, 0.09), Q(1, w, 0.09), 0.17, bronze, 'gold');
          link(Q(0, v, 0.04), Q(0, w, 0.04), 0.084, lead, 'wood');
          if (j % 2 === 0) {
            link(Q(0, v, 0.068), Q(1, w, 0.068), 0.072, lead, 'wood');
            link(Q(1, v, 0.068), Q(0, w, 0.068), 0.072, lead, 'wood');
          }
        }
      }
      const disc = (u, v, d) => P(u * 0.23, 0.355 + v * 0.059, 0.21 + d);
      rosette(disc, 0.87, [jewels[4], jewels[3]], high, 0.06);
      // Repeated enamel stars below the dome's edge.
      for (let m = -2; m <= 2; m++) {
        const p = wallAt(sunX, sunY, 34.02, 14.95, a + m * k * 0.2);
        F([p(-0.34, 0.65), p(0, 0.27), p(0.34, 0.65), p(0, 1.03)], i % 2 ? sea : bronze, 'matte');
      }
    });
    const apex = low + rise;
    for (const [r, h, c, r2, z] of [
      [1.82, 0.33, bronze, 1.33, -0.04],
      [1.3, 0.57, gold, 0.44, 0.28],
      [0.18, 0.92, high, 0.13, 0.74],
      [0.27, 0.53, gold, 0.014, 1.58],
    ])
      ring(r, apex + z, h, c, r2, 'gold', 18);
    t.ball(sunX, sunY, apex + 1.18, 0.397, 0.38, high, 'gold', 16);
    glow(sunX, sunY, apex + 1.17, 4.41, 0.4, [255, 181, 96]);
  }

  // This is the old dun keep. The raising of the west end follows the game
  // atlas. The walls, scored by narrow gunwale bands, converge high on
  // the prow. Its corner towers, iron grille and oar ports are all masonry.
  function sandship() {
    const x = -48,
      y = -43,
      rotation = -0.108,
      at = local(x, y, rotation);
    const dun = rgb(0x463537),
      rim = rgb(0x635049),
      wear = rgb(0x503f3b);
    const fore = (u) => max(0, (0.306 - u) / 0.306),
      aft = (u) => max(0, (u - 0.848) / 0.152);
    const height = (u) => 19.42 + 10.97 * fore(u) ** 2.23 + 2.67 * aft(u) ** 1.37;
    const half = (u) => 13.37 - 12.47 * fore(u) ** 1.47 - 3.52 * aft(u) ** 1.68;
    const P = (s, u, d, h = height(u)) => {
      const v = (h - base) / (height(u) - base);
      return at(85.3 * (u - 0.5) + 3.79 * fore(u) * (1 - v), s * (half(u) * (1 + 0.083 * v) + d), h);
    };
    const n = 64;
    for (const s of sides) {
      for (let i = 0; i < n; i++) {
        const a = i / n,
          b = (i + 1) / n;
        const Q = (u, d, h = 0) => P(s, u, d, height(u) + h);
        const deck = (u, v) => at(85.3 * (u - 0.5), s * half(u) * v, height(u) + 0.03);
        F(
          [P(s, a, 0, base - 0.7), P(s, b, 0, base - 0.7), Q(b, 0), Q(a, 0)],
          tint(dun, rand(0.91, 1.06)),
          'stone',
        );
        F([deck(a, 0), deck(b, 0), deck(b, 1.07), deck(a, 1.07)], wear, 'tile');
        for (const [d, h, w, c] of [
          [0.06, -4.13, 0.51, wear],
          [0.1, -3.5, 0.24, rim],
          [0.22, -1.34, 0.35, rim],
          [0.32, -0.77, 0.6, wear],
          [0.06, -0.12, 0.68, rim],
          [-0.29, 0.58, 0.9, dun],
          [-0.29, 1.15, 0.29, rim],
        ])
          link(Q(a, d, h), Q(b, d, h), w, c, 'stone');
        if (i % 2 === 0) {
          link(Q(a, 0.05, -2.43), Q(a, 0.53, -0.42), 0.51, rim, 'stone');
          link(Q(a, -0.08, -7.21), Q(a, 0.42, -3.81), 0.6, wear, 'stone');
          link(Q(a, -0.29, 1.32), Q(b, -0.29, 1.32), 0.86, wear, 'stone', 0.94);
        }
        if (i % 3 === 0 && i > 1) {
          const p = (u, v, d = 0) => Q(a + u / 85.3, 0.16 + d, -7.23 + v);
          const lit = (i + s) % 5 === 0;
          window(p, 1.16, 2.61, lit ? cream : dark, false, lit);
          if (lit) glow(...p(0, 1.1, 0.36), 3.87, 0.31);
        }
        if (i % 5 === 1 && i > 6) {
          const d = -height(a) + base;
          link(Q(a, 1.31, d), Q(a, 0.17, -4.36), 1.16, wear, 'stone', 1.31);
        }
      }
    }
    for (const u of [0, 1]) {
      const P0 = (s) => P(s, u, 0, base - 0.3);
      F([P0(-1), P0(1), P(1, u, 0), P(-1, u, 0)], dun, 'stone');
      link(P(-1, u, 0, height(u) + 0.59), P(1, u, 0, height(u) + 0.59), 1.34, rim, 'stone');
      if (!u) continue;
      const p = face(...at(42.67, 0, base), rotation);
      window(shift(p, 0, 0.44), 4.7, 8.96, dark, true);
      for (const side of sides) {
        window(shift(p, side * 6.37, 5.48), 1.64, 4.41, cream, true, true);
        hanging(shift(p, side * 4.86, 16.58, 0.29), 2.27, 8.76, side);
        t.brazier(...p(side * 3.54, 0.22, 1.25), 1.42);
        glow(...p(side * 3.54, 2.38, 1.25), 5.87, 0.57);
      }
      for (let j = 0; j < 6; j++)
        box(...p(0, 0, 0.63 + j * 0.77), 1.32, 7.96 + j * 0.68, 0.57 - 0.089 * j, rim, 'stone', rotation);
    }
    // A long shallow inverted hull over the vaulted feasting hall.
    const cover = (a, b) =>
      at(-15.31 + 41.56 * a, 9.53 * sin(b), 20.03 + 4.14 * cos(b) + 1.08 * (2 * a - 1) ** 2);
    for (let i = 0; i < 22; i++)
      for (let j = 0; j < 16; j++) {
        const a = i / 22,
          b = (i + 1) / 22,
          r = PI * (j / 16 - 0.5),
          s = r + PI / 16;
        F([cover(a, r), cover(a, s), cover(b, s), cover(b, r)], dun, 'roof');
        if (i % 2 === 0) link(cover(a, r), cover(a, s), 0.42, rim, 'stone');
        if (j === 8) link(cover(a, r), cover(b, r), 0.65, rim, 'stone');
        if (i === 0 || i === 21) {
          const end = i === 0 ? 0 : 1;
          F([cover(end, r), cover(end, s), at(-15.31 + 41.56 * end, 0, 19)], dun, 'stone');
        }
      }
    for (const [u, w, d, h] of [
      [-21.28, 12, 17.3, 26.6],
      [30.98, 10.81, 17.17, 25.24],
    ]) {
      const p = (x, y, z) => at(u + x, y, z);
      box(...p(0, 0, 17), w, d, h - 17, dun, 'stone', rotation);
      box(...p(0, 0, h - 0.51), w + 0.79, d + 0.79, 0.66, rim, 'stone', rotation);
      for (const s of sides) {
        const q = (x, y, z = 0) => p(x, s * (d * 0.5 + z + 0.027), 20.43 + y);
        for (let j = -2; j <= 2; j++)
          window(shift(q, j * 1.82), 0.79, 2.36, j % 3 ? dark : cream, false, j % 3 === 0);
        for (let j = 0; j <= 5; j++) {
          const v = w * (j / 5 - 0.5);
          box(...p(v, s * d * 0.5, h + 0.13), 1.23, 0.79, 1.04, wear, 'stone', rotation);
          const b = d * (j / 5 - 0.5);
          box(...p(s * w * 0.5, b, h + 0.13), 0.79, 1.28, 1.04, wear, 'stone', rotation);
        }
        hanging(shift(q, s * 3.13, h - 20.38, 0.21), 2.14, 6.21, s);
      }
      t.flag(...p(0, 0, h), 6.59, red, 1.05);
    }
  }

  // Vertical oil lamp. The hanging ring and the lattice over the coloured
  // facets stay readable in silhouette near the edge of the viewing cone.
  function lamp(x, y, z, k = 1, glazed = false, near = false) {
    const P = (u, a, v) => point(x, y, z + v * k, k * u, a);
    for (const [w, h, b, s, c] of [
      [0.142, 0, 0.033, 0.115, bronze],
      [0.112, 0.03, 0.066, 0.059, brass],
      [0.07, 0.092, 0.063, 0.151, gold],
      [0.154, 0.154, 0.028, 0.158, bronze],
      [0.16, 0.445, 0.024, 0.153, brass],
      [0.172, 0.462, 0.027, 0.175, bronze],
      [0.167, 0.488, 0.087, 0.067, bronze],
      [0.075, 0.562, 0.028, 0.064, gold],
      [0.043, 0.59, 0.041, 0.018, brass],
    ]) {
      drum(
        x,
        y,
        z + h * k,
        w * k,
        b * k,
        near && c === bronze ? cedar : c,
        s * k,
        near && c === bronze ? 'wood' : 'gold',
        near ? 20 : 10,
      );
    }
    const hue = glazed ? rgb(0xd67a34) : rgb(0xf8a65d);
    const facing = atan2(t.north - y, t.east - x);
    const metal = near ? rgb(0x331e22) : bronze;
    circle(10, (a, i, q) => {
      const A = (u, v) => P(0.136, a + u * q, v);
      if (near) {
        // Vary the blown panes in two directions. Traceries sit just
        // clear of the glass so the lamp is still sharp close to the eye.
        const n = 18,
          m = 8;
        const W = (u, v) => A(u, 0.176 + v * 0.274);
        for (let l = 0; l < n; l++)
          for (let j = 0; j < m; j++) {
            const u = j / m,
              v = l / n;
            const c = cos(a + q * 0.5 - facing),
              tinting = 0.21 + 0.57 * max(0, c) + 0.17 * abs(sin(a * 7));
            const f = sin(PI * (v + 0.5 / n)) ** 1.25 * (0.84 + 0.16 * sin(PI * (u + 0.5 / m))) * tinting;
            const color = [90 + 195 * f, 24 + 197 * f ** 1.16, 22 + 125 * f * f];
            F([W(u, v), W(u + 1 / m, v), W(u + 1 / m, v + 1 / n), W(u, v + 1 / n)], color, 'glass');
          }
        const b = (u, v) => P(0.145, a + u * q, v);
        for (const v of [0.219, 0.396, 0.428]) link(b(0, v), b(1, v), 0.006, metal, 'wood');
        for (const v of [0.196, 0.416]) {
          F([b(0.31, v), b(0.5, v - 0.014), b(0.69, v), b(0.5, v + 0.014)], jewels[5], 'glass');
        }
        for (const s of sides) {
          const at = (u, v) => b(0.5 + s * 0.5 * u, v);
          for (let l = 0; l < 12; l++) {
            const arc = (u) => at(1 - u * u, 0.314 + 0.078 * u);
            link(arc(l / 12), arc((l + 1) / 12), 0.006, metal, 'wood');
          }
        }
      } else F([A(0, 0.176), A(1, 0.176), A(1, 0.45), A(0, 0.45)], hue, 'glass');
      link(P(0.148, a, 0.15), P(0.148, a, 0.49), k * 0.013, metal, 'wood');
      for (const s of sides) {
        const p = (u, v) => P(0.145, a + (0.5 + s * u) * q, v);
        link(p(0, 0.186), p(0.49, 0.26), 0.008 * k, bronze, 'gold');
        link(p(0.49, 0.38), p(0, 0.446), 0.008 * k, bronze, 'gold');
        link(p(0, 0.49), P(0.052, a, 0.582), 0.014 * k, brass, 'gold');
      }
    });
    if (near) {
      for (const [h, r, w, c] of [
        [0.056, 0.094, 0.007, metal],
        [0.132, 0.141, 0.007, metal],
        [0.169, 0.158, 0.008, metal],
        [0.456, 0.163, 0.006, metal],
        [0.491, 0.163, 0.004, metal],
        [0.509, 0.149, 0.007, brass],
        [0.537, 0.114, 0.006, metal],
      ]) {
        circle(30, (a, i, d) => link(P(r, a, h), P(r, a + d, h), w * k, c, 'wood'));
      }
      circle(20, (a, i, d) => {
        const diamond = (u, v) => P(0.137 - (v - 0.521) * 1.12, a + d * u, v);
        F(
          [diamond(0.16, 0.521), diamond(0.5, 0.502), diamond(0.84, 0.521), diamond(0.5, 0.54)],
          i % 2 ? dark : sea,
          'matte',
        );
      });
    }
    const ring = (a) => P(0.044 * cos(a), facing + 0.83, 0.669 + 0.052 * sin(a));
    circle(24, (a, j, k0) => link(ring(a), ring(a + k0), 0.009 * k, metal, 'gold'));
    glow(...P(near ? 0.198 : 0, facing, 0.324), (near ? 0.56 : 0.87) * k, near ? 0.34 : 0.52, [252, 143, 69]);
    pool(x, y, z + 0.285 * k, (near ? 0.51 : 2.14) * k, 0.23);
  }

  function balcony(x, y, eye, sunward) {
    // A cutaway at each viewpoint leaves the whole sky accessible. The
    // fluted sill and tiled floor are imagined. Colours come from the
    // solar at the Spear Tower and the throne room at the Tower of the Sun.
    const z = eye - 1.69,
      r = 1.36;
    const floor = sunward ? rgb(0x7f685c) : rgb(0x644539);
    const cover = sunward ? rgb(0x604c46) : rgb(0x553735);
    const tile = sunward ? rgb(0x193c57) : rgb(0x253450);
    const P = (a, r, h) => point(x, y, z + h, r, a);
    const ledge = (h, w, d, c, m = 'matte') => drum(x, y, z + h, w, d, c, w, m, 48);
    ledge(-0.51, 1.88, 0.5, floor, 'marble');
    // Stone mosaic inlaid with blue, gilt and burnished terracotta.
    circle(24, (a, j, k) => {
      const q = (u, v, h = 0) => P(a + u * k, v, 0.001 + h);
      F([q(0.5, 0.53), q(0, 0), q(1, 1.54)], j % 2 ? edge : tile, 'matte');
      F([q(0, 0), q(0.5, 0.53), q(0, 1.54)], j % 2 ? tile : brass, 'matte');
      F([q(0.5, 0.53), q(0, 1.54), q(1, 1.54)], j % 2 ? floor : edge, 'matte');
      F(
        [q(0.5, 0.69, 0.005), q(0.09, 0.98, 0.005), q(0.5, 1.3, 0.005), q(0.91, 0.98, 0.005)],
        j % 2 ? tile : cedar,
        'matte',
      );
      link(q(0, 1.38, 0.009), q(1, 1.38, 0.009), 0.021, brass, 'gold');
    });
    // Closed rings avoid gaps in the mitres near the observer's hand.
    const rim = (h, r1, r2, c, m = 'matte', z2 = h) => {
      circle(96, (a, j, d) => {
        F([P(a, r1, h), P(a + d, r1, h), P(a + d, r2, z2), P(a, r2, z2)], c, m);
      });
    };
    rim(0, r - 0.121, r - 0.121, cover, 'stone', 0.161);
    rim(0.161, r - 0.121, r + 0.123, cover, 'marble');
    rim(0.161, r - 0.122, r - 0.108, brass, 'gold', 0.192);
    rim(0.501, r - 0.078, r - 0.078, cedar, 'wood', 0.559);
    rim(0.501, r - 0.078, r + 0.078, cedar, 'wood');
    rim(0.559, r - 0.078, r - 0.119, bronze, 'gold', 0.579);
    rim(0.579, r - 0.119, r - 0.132, cover, 'wood', 0.641);
    rim(0.641, r - 0.132, r - 0.124, brass, 'gold', 0.655);
    rim(0.655, r - 0.124, r + 0.117, cover, sunward ? 'marble' : 'wood');
    rim(0.656, r - 0.095, r - 0.081, brass, 'gold');
    rim(0.656, r + 0.076, r + 0.084, brass, 'gold');
    circle(96, (a, j, k) => {
      const d = (u, v, h = 0) => P(a + u * k, r + v, 0.657 + h);
      F([d(0, 0), d(0.5, 0.061), d(1, 0), d(0.5, -0.061)], j % 2 ? cedar : tile, 'matte');
      F(
        [d(0.27, 0, 0.001), d(0.5, 0.031, 0.001), d(0.73, 0, 0.001), d(0.5, -0.031, 0.001)],
        j % 2 ? brass : edge,
        'gold',
      );
    });
    circle(24, (a, j, k) => {
      const p = (u, h, d = 0) => P(a + u * k, r + d, h);
      for (const s of sides) {
        const q = (u, h) => p(0.5 + u * 0.48 * s, h);
        link(q(0, 0.14), q(1, 0.35), 0.043, brass, 'wood');
        link(q(1, 0.35), q(0, 0.55), 0.043, brass, 'wood');
        link(q(0, 0.26), q(0.56, 0.35), 0.028, edge, 'wood');
        link(q(0.56, 0.35), q(0, 0.45), 0.028, edge, 'wood');
      }
      drum(...p(0, 0.14), 0.036, 0.436, cedar, 0.033, 'wood', 9);
      drum(...p(0, 0.46), 0.054, 0.058, bronze, 0.064, 'gold', 9);
    });
    const positions = sunward ? [69, -25] : [-35, 144];
    for (const az of positions) {
      const a = ((90 - az) * PI) / 180,
        size = 0.69;
      drum(...P(a, r, 0.619), 0.163, 0.086, cover, 0.134, 'stone', 18);
      drum(...P(a, r, 0.7), 0.125, 0.022, bronze, 0.117, 'gold', 18);
      lamp(...P(a, r, 0.72), size, sunward, true);
    }
  }

  // Dark cypresses against pale stone, interleaved with fruit trees and
  // palm fronds. Shape each crown from separate spiralling branch fans.
  function cypress(x, y, z, h) {
    const r = rand(0.075, 0.112) * h,
      a = rand(0.5, 6);
    drum(x, y, z, 0.22, h * 0.57, cedar, 0.09, 'wood', 8);
    const crown = rgb(0x12242a);
    const at = (u, v, d = 1) => {
      const w =
        r *
        (0.07 + max(0, sin(PI * v)) ** 0.52) *
        (1.2 - 0.69 * v) *
        d *
        (0.89 + 0.19 * cos(11 * u + 5 * v) + 0.072 * sin(4 * u - 18 * v));
      return point(x + 0.021 * h * v * cos(a), y + 0.027 * h * v * sin(a), z + h * (0.12 + 0.88 * v), w, u);
    };
    for (let i = 0; i < 16; i++) {
      const v = i / 16,
        w = (i + 1) / 16;
      circle(17, (u, k, f) => {
        const c = tint(crown, rand(0.63, 1.38));
        F([at(u, v), at(u + f, v), at(u + f, w), at(u, w)], c, 'leaf');
        if (i > 14) return;
        const tip = at(u + 0.4 * f, w + rand(0.01, 0.06), rand(1.09, 1.28));
        F([at(u, v, 0.92), at(u + f, v, 0.89), tip], tint(c, 1.27), 'leaf');
        F([at(u + f, v, 0.89), at(u + f, w), tip], tint(c, 0.87), 'leaf');
        if (i > 1) {
          const lift = at(u + 0.72 * f, w + rand(0.031, 0.083), rand(1.11, 1.35));
          F([tip, at(u + 0.7 * f, w, 0.93), lift], tint(c, 1.37), 'leaf');
        }
      });
    }
  }
  function orchard(x, y, z, k = 1) {
    const canopy = rgb(0x1d3430),
      leaf = rgb(0x304132);
    drum(x, y, z, 0.22 * k, 3.8 * k, cedar, 0.14 * k, 'wood', 8);
    circle(12, (a, j) => {
      const h = rand(2.94, 4.52) * k,
        r = rand(0.7, 1.84) * k;
      const p = point(x, y, z + h, r, a);
      link([x, y, z + 1.15 * k], p, 0.12 * k, cedar, 'wood');
      const c = tint(j % 2 ? canopy : leaf, rand(0.78, 1.13));
      t.ball(...p, 1.31 * k, 1.13 * k, c, 'leaf', 10);
      circle(6, (b) => {
        const q = point(p[0], p[1], p[2] + rand(-0.4, 0.61) * k, 1.04 * k, b);
        t.ball(...q, 0.68 * k, 0.61 * k, tint(c, rand(0.7, 1.21)), 'leaf', 7);
        // A broken silhouette of leaf sprays around the muted core.
        for (let l = 0; l < 24; l++) {
          const a = l * 2.39996,
            v = l / 12 - 0.97;
          const radius = 0.68 * k * Math.sqrt(1 - v * v);
          const edge = (u, w, d) => point(q[0], q[1], q[2] + (v + d) * k, radius * w, a + u);
          const root = edge(0, 0.71, -0.082),
            tip = edge(0.01, 1.22, 0.079);
          F([root, edge(0.26, 1.21, 0.013), tip], tint(c, 1.18 + 0.23 * sin(a)), 'leaf');
          F([root, edge(-0.23, 1.19, 0.01), tip], tint(c, 0.87 + 0.11 * cos(a)), 'leaf');
        }
        if (rand(0, 1) > 0.72)
          t.ball(...point(q[0], q[1], q[2], 0.72 * k, b), 0.082 * k, 0.09 * k, rgb(0xb24b25), 'matte', 5);
      });
    });
  }

  function gallery(x, y, a, count, width = 5, high = 8.1, d = 4) {
    const p = local(x, y, a),
      full = count * width,
      roof = base + high;
    for (let i = 0; i <= count; i++) {
      const u = i * width,
        P = (v, h) => p(u, v, h);
      for (const s of sides) {
        const at = (h, r, height, c, next = r) =>
          drum(...P(s * d * 0.5, base + h), r, height, c, next, 'stone', 10);
        at(0, 0.62, 0.44, edge);
        at(0.41, 0.44, high - 3.3, sand, 0.31);
        at(high - 3, 0.35, 0.37, pale, 0.61);
        if (i < count)
          t.arch(p(u, s * d * 0.5), p(u + width, s * d * 0.5), roof - 2.95, 2.67, 0.67, edge, {
            rise: 2.41,
            skip: true,
            n: 12,
            peak: true,
          });
      }
      if (i < count && i % 2 === 0) {
        lamp(...P(d * 0.5, 0.92 + base), 1.31);
        box(...P(d * 0.5, base), 0.97, 0.91, 0.93, sand, 'stone', a);
      }
    }
    box(...p(full / 2, 0, roof), full + 1.02, d + 0.99, 0.37, pale, 'stone', a);
    t.tileRoof(...p(full / 2, 0, roof + 0.31), full + 1.61, d + 1.71, 1.14, cedar, a, 0.88);
    if (count >= 5) {
      const q = p(full / 2, d * 0.5 + 0.24, roof - 1.3);
      hanging(face(...q, a + PI / 2), 1.71, 5.67, a);
    }
  }

  function fountain(x, y, r, z = base) {
    const pale = rgb(0x85705e),
      blue = rgb(0x276079);
    for (const [f, h, d, c, mat] of [
      [1.14, 0.11, 0.08, sea, 'tile'],
      [1, 0.16, 0.34, pale, 'marble'],
      [0.93, 0.48, 0.06, blue, 'matte'],
      [0.36, 0.5, 0.18, edge, 'marble'],
      [0.14, 0.61, 0.8, pale, 'marble'],
      [0.31, 1.36, 0.2, brass, 'gold'],
      [0.28, 1.54, 0.06, blue, 'matte'],
    ]) {
      drum(x, y, z + h, r * f, d, c, r * f, mat, 16);
    }
    circle(8, (a, i, k) => {
      const p = (u, h) => point(x, y, z + h, u * r, a);
      const q = (u) => p(0.21 + 0.48 * u, 1.58 + 0.33 * sin(PI * u) - 1.04 * u ** 2);
      for (let j = 0; j < 7; j++) link(q(j / 7), q((j + 1) / 7), 0.031, rgb(0x5b859e), 'matte');
      if (i % 2 !== 0) return;
      drum(...p(1.09, 0.11), 0.28, 0.51, pale, 0.27, 'marble', 8);
      lamp(...p(1.09, 0.62), 0.97);
    });
  }

  function gate(x, h, outside = 0) {
    // Leave the straight line through the three gates visibly open.
    const bottom = base - 0.18,
      top = h + bottom + 2.55,
      peak = h - 1.6;
    t.arch([x, -6], [x, 6], bottom, peak, 9.12, sand, { rise: 8.7, peak: true, n: 36, leg: 2.13, cap: 4.15 });
    const p = face(x + 4.57, 0, bottom, 0);
    for (const s of sides) {
      const mould = (u, e, d) => p(s * (1 - u * u) * (6 + e), peak - 8.7 + (8.7 + e) * u ** 0.899, d);
      for (const [w, d, r, c] of [
        [0.06, 0.023, 0.24, shade],
        [0.39, 0.14, 0.46, edge],
        [0.77, 0.22, 0.21, pale],
        [1.27, 0.1, 0.271, edge],
      ]) {
        link(p(s * (6 + w), 0, d), mould(0, w, d), r, c, 'stone');
        for (let j = 0; j < 20; j++) link(mould(j / 20, w, d), mould((j + 1) / 20, w, d), r, c, 'stone');
      }
      rosette(shift(p, s * 5.31, peak + 0.51), 1.31, [jewels[3], jewels[4]], brass, 0.276);
      const y = s * 11.87,
        z = bottom + h + 2.86;
      t.tower(x + 0.81, y, bottom, 5.51, h + 2.86, {
        n: 28,
        c: sand,
        foot: 6.32,
        lit: 0.44,
        rows: 2,
        cols: 10,
        size: 0.98,
        frieze: 0.81,
        teeth: 15,
      });
      circle(28, (a, i, k) => {
        const Q = (r, w) => point(x + 0.81, y, z + w, r, a);
        link(Q(5.43, -3.22), Q(6.39, -0.56), 0.48, edge, 'stone', 0.61);
        link(Q(5.76, -1.69), Q(6.67, -0.29), 0.43, pale, 'stone', 0.48);
      });
      const banner = wallAt(x + 0.81, y, z - 1.66, 6.42, s * 0.091);
      hanging(banner, 3.98, 12.41, s + outside * 0.3);
      if (!outside) t.flag(x + 0.91, y, z, 6.39, red, 1.31);
      const at = p(s * 6.66, 3.42, 2.38);
      link(p(s * 6.67, 1.86, 0.24), at, 0.39, bronze, 'wood');
      t.brazier(...at, 1.49);
      glow(...p(s * 6.65, 5.74, 2.48), 4.8, 0.72, [255, 146, 69]);
      glow(...p(s * 2.7, 8.78, 0.22), 13.58, 0.44, [238, 129, 57]);
    }
    t.wall([x, -7.41], [x, 7.41], top - 0.86, 1.24, 10.36, edge);
    for (let i = -6; i <= 6; i++) link(p(i, peak + 1.24), p(i, peak + 4.03, 1.26), 0.56, pale, 'stone', 0.75);
    glow(x + 6, 0, 10.22, 10.68, 0.54);
  }

  function keep(vessel, palm) {
    const road = rgb(0x483a39),
      clay = rgb(0x513237),
      roof = rgb(0x502e2e);
    const manor = (x, y, w, d, h, a = 0, c = sand, pitch = 2) => {
      t.house(x, y, base, w, d, h, a, c, roof, {
        pitch,
        rows: h > 10 ? 2 : 1,
        hip: min(d, w) * 0.16,
        flue: false,
        lit: 0.46,
        size: 0.75,
      });
      const p = local(x, y, a);
      for (const s of sides) {
        link(
          p(-w * 0.5, s * (d * 0.5 + 0.15), base + h - 0.83),
          p(w * 0.5, s * (d * 0.5 + 0.15), base + h - 0.83),
          0.31,
          edge,
          'stone',
        );
        if (!pitch) {
          box(...p(s * (w * 0.5 - 1.36), 0, base + h), 3.7, d + 1.37, 1.56, edge, 'stone', a);
          box(...p(s * (w * 0.5 - 1.36), 0, base + h + 1.52), 3.94, d + 1.61, 0.26, pale, 'stone', a);
        }
      }
    };
    const bastion = (x, y, h, r, cap = false) => {
      t.tower(x, y, base, r, h, { c: sand, lit: 0.53, rows: h > 13 ? 3 : 2, cols: 9, frieze: 0.68, bare: cap });
      if (cap) {
        drum(x, y, base + h, r + 0.58, 0.46, brass, r + 0.31, 'gold', 22);
        t.dome(x, y, base + h + 0.45, r + 0.28, r * 0.83, bronze, 20, 10);
      }
    };
    const alley = (p, q, w, c = road) => {
      link([...p, base + 0.058], [...q, base + 0.058], w, c, 'street', 0.105);
      for (const s of sides) {
        const a = atan2(q[1] - p[1], q[0] - p[0]),
          d = s * (w * 0.5 - 0.26);
        const point = (r) => [r[0] - sin(a) * d, r[1] + cos(a) * d, base + 0.11];
        link(point(p), point(q), 0.24, edge, 'marble', 0.046);
      }
    };
    // Two joined courts on the Threefold Gate axis. Barracks to the north,
    // stables to the south, with the narrower portcullis between the yards.
    alley([-117, 0], [-13, 0], 11.34, rgb(0x5d3633));
    alley([-54, -23], [-54, 11], 5.38);
    alley([-99, -61], [-99, 67], 4.74);
    for (const [x, y, w, d, h, a, c, z] of [
      [-90, 24, 27, 10.4, 8, -0.03, sand, 1.96],
      [-106, 38, 31, 9.41, 6.9, 1.59, edge, 2.12],
      [-98, -19, 23.72, 10.84, 7.45, 0.05, sand, 2.18],
      [-105, -40, 28, 8.45, 8.32, 1.58, clay, 2.19],
      [-89, 55, 14.68, 15.1, 14.21, 0.13, sand, 0],
      [-67, 63, 29.3, 9.84, 14.4, 0.08, edge, 2.63],
    ])
      manor(x, y, w, d, h, a, c, z);
    gallery(-109, 14.71, 0, 6, 5.26, 6.48);
    gallery(-85, -11.68, PI, 5, 4.82, 5.42);
    for (const s of sides) {
      t.wall([-73, s * 4.86], [-73, s * (s > 0 ? 49.7 : 23.36)], base, 9.71, 2.42, sand);
      bastion(-73, 6.41 * s, 12.64, 2.24);
      hanging(face(-70.21, s * 6.41, 15, 0), 1.49, 5.26, s);
      lamp(-69.51, s * 5.47, base + 0.42, 1.72);
    }
    t.arch([-73, -4.21], [-73, 4.21], base, 8.21, 3.78, sand, { rise: 5.63, peak: true, n: 24, cap: 2.91 });
    t.wall([-73, -5.19], [-73, 5.19], base + 10.84, 0.77, 4.04, edge);
    for (let j = -6; j <= 6; j++)
      link(
        [-72.2, j * 0.57, base + 8.41],
        [-72.2, j * 0.57, base + 7.13 - 0.73 * (j / 6) ** 2],
        0.109,
        lead,
        'wood',
      );
    // Arcade around the sun tower, then a smaller court facing the sea.
    for (const p of [
      [-22, 7, PI / 2, 9, 5.3, 11.63],
      [-70, 47, 0, 8, 5.71, 9.57],
      [-15, 15, 0, 7, 5.48, 7.56],
      [26, 12, PI / 2, 7, 5.43, 8.3],
      [-17, -15, 0, 6, 5.3, 7.58],
      [34, -20, -PI / 2, 6, 5.75, 7.87],
      [11, 61, 0, 8, 5.49, 7.31],
    ])
      gallery(...p);
    for (const p of [
      [-20.9, 19.34, 12.41, 2.94],
      [-22, 52, 16.51, 3.71, true],
      [-70, 47, 14.8, 3.48],
      [-4, 62, 18, 4.67],
      [32, 59, 15.71, 4.4, true],
      [33, -15, 12.51, 3.49],
      [58, -57, 16.1, 4.13],
      [19, -67, 16.24, 5.13, true],
      [-77, 86, 17.69, 5.9],
      [-58, 79, 20.86, 5.26, true],
      [-106, 62, 14.62, 4.46],
      [-105, -81, 14.56, 4.96],
      [-79, -91, 10.58, 5.12],
      [-2, -98, 16.42, 4.52],
      [45, 96, 11.2, 4.29],
      [-1, 104, 15.54, 5.11],
    ])
      bastion(...p);
    for (const p of [
      [-14, 79, 43, 11.45, 11.12, -0.16, sand, 2.91],
      [25, 78, 27, 16, 10.38, 0.03, shade, 1.87],
      [50, 65, 21.36, 11.9, 11.63, 1.51, edge, 2.05],
      [-40, 89, 21, 11.7, 16.2, 1.59, sand, 0],
      [-90, 79, 31, 8.1, 11.3, 0.96, edge, 2.52],
      [-72, -76, 34, 11.85, 9.7, 0.04, sand, 2.7],
      [-34, -80, 29.2, 14.2, 11.4, -0.14, clay, 0],
      [-1, -77, 28.7, 12.3, 13.4, -0.22, sand, 2.6],
      [43, -77, 33.2, 15.3, 10.8, 0.22, edge, 2.5],
      [53, -38, 24, 14.8, 11.5, 1.53, sand, 2.71],
      [10, -41, 21, 10.84, 9.86, 1.64, sand, 2.42],
      [33, 26, 34, 9.86, 8.24, 1.56, sand, 2.28],
    ])
      manor(...p);
    // The small godswood sits behind the inner keep. Above its fountain
    // are blood oranges, a spreading evergreen, palms and dark cypresses.
    alley([-4, 10], [-4, 55], 4.82);
    alley([-16, 34], [26, 34], 4.42);
    alley([18, -55], [18, 57], 4.7);
    alley([-17, -8], [58, -8], 6.21);
    alley([60, -44], [60, 47], 3.72);
    alley([24, 46], [60, 46], 4.41);
    for (const [x, y, r] of [
      [-4, 34, 5.1],
      [18, -29, 4.31],
      [-58, -12, 3.37],
      [-95, 4, 2.4],
    ]) {
      drum(x, y, base + 0.02, r * 1.72, 0.123, road, r * 1.72, 'tile', 16);
      fountain(x, y, r, base + 0.151);
    }
    for (const [x, y, h] of [
      [-11, 23, 17.3],
      [6, 42, 19.24],
      [46, -17, 13.8],
      [-86, -9, 12.4],
      [-31, -8, 14.11],
      [-28, 36, 17.42],
      [-14, -23, 14.67],
      [23, 1, 16.82],
      [19, -43, 18.86],
      [42, 37, 19.37],
      [52, 14, 13.44],
      [-62, 49, 17.26],
      [-91, 43, 13.3],
      [-103, -66, 18.6],
      [4, 89, 19.8],
      [34, -63, 14.83],
    ]) {
      palm(t, x, y, base, h, rand);
    }
    for (const [x, y, n, a, d, h] of [
      [-66, -10, 3, -PI / 2, 4.4, 11],
      [-44, 51, 5, 0, 4.07, 15],
      [-34, -9, 4, 0, 4.86, 11.7],
      [4, 9, 4, 0, 4.94, 15],
      [61, 25, 5, PI / 2, 4.53, 14.22],
      [3, -25, 4, -PI / 2, 5.71, 14.08],
      [-23, -73, 5, 0.06, 4.93, 15],
      [-86, 11, 3, PI / 2, 3.51, 12.4],
      [-101, 72, 5, 0.15, 4.38, 15.28],
      [-1, 52, 4, -0.22, 5.24, 15.1],
      [40, -29, 4, -PI / 2, 5.45, 14.2],
      [15, -21, 3, 0.18, 4.3, 12.1],
      [-29, 17, 3, PI / 2, 4.2, 16.3],
    ]) {
      const p = local(x, y, a);
      for (let j = 0; j < n; j++) cypress(...p(j * d, rand(-1, 1.4), base), h * rand(0.84, 1.24));
    }
    for (const [x, y, k] of [
      [7, 24, 1.1],
      [9, 32, 1.22],
      [-13, 44, 1.37],
      [8, 43, 1.2],
      [-16, 22, 1.23],
      [-47, -15, 1.49],
      [-63, -14, 1.41],
      [-87, -6, 1.13],
      [21, -47, 1.52],
      [45, 8, 1.54],
      [11, -24, 1.12],
      [-31, 48, 1.19],
      [27, -37, 1.42],
      [43, -7, 1.37],
      [6, -58, 1.17],
    ]) {
      orchard(x, y, base, k);
    }
    // A landing and a few sheltered boats beyond the forward sea wall.
    const pier = (x, y, w, d, z) => {
      box(x, y, z - 0.83, w, d, 0.83, cedar, 'wood');
      for (const s of sides)
        for (const e of sides) {
          const a = x + s * (w * 0.5 - 0.51),
            b = y + e * (d * 0.5 - 0.51);
          drum(a, b, -0.76, 0.29, z + 1.75, cedar, 0.275, 'wood', 9);
          if (e === 1) lamp(a, b, z + 1, 1.62);
        }
      for (let i = 0; i < d; i += 1.34)
        link([x - w * 0.5, y - d * 0.5 + i, z], [x + w * 0.5, y - d * 0.5 + i, z], 0.081, shade, 'wood');
    };
    pier(93, 1.7, 38, 5.57, 3.39);
    pier(111, 1.7, 6.7, 46.32, 3.39);
    for (const s of sides) {
      t.tower(74, s * 8.46, base, 3.75, 9.23, { c: sand, lit: 0.51, rows: 1 });
      t.brazier(74, s * 8.46, 13.74, 1.38);
      glow(74, s * 8.46, 15.74, 5.48, 0.67);
      for (let j = 0; j < 3; j++) {
        const y = s * (34 + j * 29.12);
        t.tower(72, y, base, 3.71, 8.96 + 1.16 * (j % 2), { c: edge, lit: 0.58, rows: 1 });
        palm(t, 65, y + 6.01, base, 14.69 + j * 0.86, rand);
      }
    }
    t.arch([74, -5.63], [74, 5.63], base, 7.52, 4.33, sand, { rise: 6.36, peak: true, n: 24, cap: 2.77 });
    for (const y of [-16, 21]) {
      vessel(t, 94, y, 0, 21, false);
      lamp(87, y, 3.83, 1.26);
    }
    // A bronze lantern and stays make the furled sails legible against water.
    vessel(t, 127, 7, -1.61, 35, false);
    const galley = local(127, 7, -1.61);
    for (const [x, h] of [
      [2.1, 23.34],
      [-8.51, 16.33],
    ]) {
      link(galley(x, 2, 2.1), galley(x, 0, h), 0.142, brass, 'wood');
      link(galley(x, 0, 2.1), galley(x, 0, h), 0.41, brass, 'wood');
      t.flag(...galley(x, 0, h - 0.23), 2.15, red, 0.72);
      lamp(...galley(x, 0, h - 0.74), 1.37);
    }
    for (let i = 0; i < 8; i++) {
      const anchor = galley(i * 2.1 - 7.5, -4.14, 3.54);
      link(anchor, galley(i * 2.1 - 5.01, -8.46, 0.04), 0.123, brass, 'wood');
    }
    vessel(t, 155, 38, 1.39, 29, true);
    for (let j = 0; j < 23; j++) {
      const a = j * 2.4,
        r = rand(210, 512);
      const x = 198 + abs(cos(a)) * r,
        y = sin(a) * r;
      vessel(t, x, y, rand(0.39, 2.8), rand(14, 32), j % 4 === 0);
    }
  }
  return { spear, sun, sandship, balcony, keep, gate, rand };
};

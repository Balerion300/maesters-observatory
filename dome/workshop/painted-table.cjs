// The quiet interior glimpsed when the observer turns away from the sky.
// Measurements in feet follow the dimension study for the Painted Table chamber in Blood of Dragons.
// Centre the 52-foot long slab between 10-foot end clearances in the
// 72-foot reconstruction. The room diameter and floor height are estimates.
'use strict';
const { PI, sin, cos, abs, max, min } = Math;
const foot = 0.3048,
  turn = PI * 2,
  sides = [-1, 1];
const mid = -16.6,
  floor = 62.81,
  top = floor + 24 * foot,
  inner = 36 * foot,
  outer = 13.82;

module.exports = function chamber(t, sculpt) {
  const { rgb, F, box, drum, point, link, pool, glow, tint, rnd } = t;
  const {
    loft,
    frame,
    axes: { Z },
    stone: { slate, core, skin, lip, shade, bone },
  } = sculpt;
  const straight = (x, y, z) => [x, y, z];
  const oak = rgb(0x5e3422),
    walnut = rgb(0x382025),
    brass = rgb(0xa87238),
    ink = rgb(0x34281a);
  const ember = rgb(0xffbf55);
  // A circular shell with four actual openings. The rolls on the nearer
  // one shade into the stone without interrupting the view of the water.
  const at = (a, z, r) => point(0, mid, z, r, a);
  drum(0, mid, 31, 18, 31.8, core, 16.9, 'fused', 176);
  drum(0, mid, floor - 0.1, 16.9, 0.1, slate, 16.84, 'fused', 192);
  drum(0, mid, floor + 0.002, inner, 0.01, rgb(0x292831), inner, 'polished', 160);
  drum(0, mid, top, outer, 0.64, skin, outer + 0.11, 'fused', 192);
  for (const [h, r, k, c] of [
    [-0.16, 0.07, 0.29, slate],
    [0.18, 0.19, 0.12, lip],
    [0.37, 0.36, 0.19, bone],
    [0.56, 0.39, 0.2, slate],
  ]) {
    // Leave the ceiling exposed and overlap the wall only above it.
    drum(0, mid, top + max(0, h), outer + r, k, c, outer + r + 0.05, 'fused', 160);
  }
  for (let j = 0; j < 52; j++) {
    const a = ((j + 0.5) * turn) / 52;
    box(...at(a, top + 0.73, outer - 0.33), 0.91, 0.893, 1.04, core, 'fused', a);
    box(...at(a, top + 1.75, outer - 0.33), 1.01, 1.003, 0.14, bone, 'fused', a);
  }
  // The north opening is splayed out to the balcony. The other three
  // windows retain their high sills.
  const balcony = require('./stone-drum-balcony.cjs');
  const landing = balcony.level, northAngle = 0.221;
  for (let i = 1; i < 4; i++) {
    const r = inner - 0.16 - (4 - i) * 0.37;
    const z = floor + ((landing - floor) * i) / 4;
    for (let j = -24; j < 24; j++) {
      const step = (k, dr, dz) => at(PI / 2 + k * northAngle / 24, z + dz, r + dr);
      F([step(j, 0, 0), step(j + 1, 0, 0), step(j + 1, 0.41, 0), step(j, 0.41, 0)], bone, 'fused');
      F([step(j, 0, 0), step(j + 1, 0, 0), step(j + 1, 0, -0.18), step(j, 0, -0.18)], core, 'fused');
      if (j === -24 || j === 23) {
        const k = j < 0 ? j : j + 1;
        F([step(k, 0, 0), step(k, 0.41, 0), step(k, 0.41, -0.51), step(k, 0, -0.51)], slate, 'fused');
      }
    }
  }
  for (let k = 0; k < 4; k++) {
    const normal = ((1 - k) * PI) / 2;
    const near = k === 0,
      sill = near ? landing : 63.87,
      spring = near ? 66.21 : 67.32;
    const rise = near ? 2.74 : 1.32;
    const w = near ? northAngle : 0.078;
    for (const side of sides) {
      const ray = (u) => normal + side * u;
      const arc = (u, r, h) => at(ray(u), h, r);
      const upper = (u, r, d = 0) =>
        arc((w + d / r) * (1 - u * u), r, spring + (rise + d) * (0.29 * u * u + 0.71 * u));
      for (const r of [inner, outer]) {
        const c = r === inner ? rgb(0x211e26) : skin;
        for (let j = 0; j < 32; j++) {
          const a = w + ((PI / 4 - w) * j) / 32,
            b = w + ((PI / 4 - w) * (j + 1)) / 32;
          F([arc(a, r, floor), arc(b, r, floor), arc(b, r, top), arc(a, r, top)], c, 'fused');
        }
        for (let j = 0; j < 22; j++) {
          const a = j / 22,
            b = (j + 1) / 22;
          F([upper(a, r), upper(b, r), arc(w * (1 - b * b), r, top), arc(w * (1 - a * a), r, top)], c, 'fused');
          const u = w * a,
            v = w * b;
          F([arc(u, r, floor), arc(v, r, floor), arc(v, r, sill), arc(u, r, sill)], slate, 'fused');
          if (r === inner) {
            const nosing = r - (near ? 0.16 : 0.055), depth = near ? 0.18 : 0.14;
            F(
              [
                arc(u, nosing, sill),
                arc(v, nosing, sill),
                arc(v, nosing, sill - depth),
                arc(u, nosing, sill - depth),
              ],
              lip,
              'fused',
            );
          }
        }
        for (const [d, z, col] of [
          [0.055, 0.084, slate],
          [0.201, 0.113, bone],
          [0.393, 0.046, lip],
          [0.474, 0.102, slate],
        ]) {
          const q = r === inner ? r - z * 0.43 : r + z * 0.43;
          const path = [
            [...arc(w + d / q, q, sill - 0.15), z],
            [...arc(w + d / q, q, spring), z],
          ];
          for (let j = 1; j <= 24; j++) path.push([...upper(j / 24, q, d), z]);
          loft(straight, path, col, 9, 1);
        }
      }
      F([arc(w, inner, sill), arc(w, outer, sill), arc(w, outer, spring), arc(w, inner, spring)], slate, 'fused');
      for (let j = 0; j < 24; j++) {
        const a = j / 24,
          b = (j + 1) / 24;
        F([upper(a, inner), upper(a, outer), upper(b, outer), upper(b, inner)], slate, 'fused');
        F(
          [
            arc(w * a, inner - 0.16, sill),
            arc(w * b, inner - 0.16, sill),
            arc(w * b, outer + 0.19, sill),
            arc(w * a, outer + 0.19, sill),
          ],
          bone,
          'fused',
        );
      }
      // Splayed jambs and free-standing rolls. Plain enough to read as the
      // interior of the Drum through the red glow of the torches.
      for (const [delta, c] of [
        [0.034, bone],
        [0.33, core],
        [0.36, bone],
      ]) {
        const a = ray(w + delta);
        const q = frame(at(a, floor, inner), a);
        const v = delta === 0.33 ? 0.24 : 0.126;
        loft(
          q,
          [
            [0, 0, 0, v * 1.6],
            [0, 0, 0.32, v * 1.63],
            [0, 0, 0.51, v],
            [0, 0, 6.6, v],
            [0, 0, 7.17, v * 1.95],
            [0, 0, 7.33, v * 2],
          ],
          c,
          9,
          3,
          Z,
        );
      }
      const a = ray(w + 0.137);
      const bracket = frame(at(a, floor + 2.35, inner), a + PI);
      loft(
        bracket,
        [
          [0, 0, -0.8, 0.063],
          [0.19, 0, -0.48, 0.065],
          [0.34, 0, -0.13, 0.052],
          [0.44, 0, 0, 0.057],
        ],
        shade,
        8,
        2,
      );
      drum(...bracket(0.42, 0, -0.141), 0.09, 0.212, shade, 0.272, 'wood', 9);
      drum(...bracket(0.42, 0, 0.056), 0.29, 0.033, brass, 0.306, 'gold', 14);
      for (let j = 0; j < 11; j++) {
        const d = (j * turn) / 11;
        const tip = bracket(0.42 + rnd(-0.07, 0.1), rnd(-0.06, 0.08), rnd(0.39, 0.91));
        F(
          [
            bracket(0.42 + 0.165 * cos(d), 0.165 * sin(d), 0.083),
            bracket(0.42 + 0.16 * cos(d + 0.89), 0.16 * sin(d + 0.89), 0.104),
            tip,
          ],
          j % 2 ? ember : rgb(0xff9a41),
          'fire',
        );
      }
      glow(...bracket(0.43, 0, 0.33), 1.93, 0.98);
      pool(...bracket(0.77, 0, 0.43), 7.04, 0.63);
    }
  }
  // The circular string course runs behind the projecting balcony.
  for (const [z, r, h, col] of [
    [62.7, 17.09, 0.46, core],
    [63.14, 17.22, 0.13, bone],
    [63.28, 17.18, 0.15, slate],
  ]) {
    for (let j = 0; j < 150; j++) {
      const a = (j * turn) / 150,
        b = ((j + 1) * turn) / 150;
      F([at(a, z, r), at(b, z, r), at(b, z + h, r), at(a, z + h, r)], col, 'fused');
      F([at(a, z + h, r), at(b, z + h, r), at(b, z + h, outer - 0.07), at(a, z + h, outer - 0.07)], col, 'fused');
    }
  }

  // Trace the two shores separately, so the top can be laid down in
  // short transverse sections without crossing any inlets at the Neck.
  const west = [
    [-4, 20],
    [-5.5, 18],
    [-7, 17],
    [-5.5, 15],
    [-8, 14],
    [-7, 12],
    [-8.5, 10],
    [-6, 8],
    [-5, 6],
    [-4, 4],
    [-2, 2],
    [-2, 0],
    [-3, -2],
    [-5, -4],
    [-6.5, -5],
    [-8, -7],
    [-7, -9],
    [-9, -11],
    [-10, -13],
    [-7, -15],
    [-5, -17],
    [-6, -19],
    [-3, -20],
  ];
  const east = [
    [4, 20],
    [5, 17],
    [7, 15],
    [6, 13],
    [7, 11],
    [8, 9],
    [7, 7],
    [5, 5],
    [3, 3],
    [1.5, 1],
    [1.5, -1],
    [2, -3],
    [4, -5],
    [5, -7],
    [3, -9],
    [4, -11],
    [5, -13],
    [6, -15],
    [10, -16],
    [9, -17],
    [7, -19],
    [3, -20],
  ];
  const table = floor + 3 * foot;
  const map = (x, y, z = table) => [x * foot, mid + y * foot, z];
  function width(shore, y) {
    const j = max(
      1,
      shore.findIndex((p) => p[1] <= y),
    );
    const [x0, y0] = shore[j - 1],
      [x1, y1] = shore[j];
    const x = x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
    return abs(y) < 1.07 ? 1.99 * Math.sign(x) : x * 1.25;
  }
  const mark = (x, y, k = 0) => map(x, y, table + 0.008 + k * 0.002);
  const edge = [];
  for (let j = 0; j <= 206; j++) {
    const y = 20 - (40 * j) / 206;
    const c = [];
    for (const rim of [west, east]) {
      const u = width(rim, y);
      const rough = abs(y) < 1.07 || j === 0 || j === 206 ? 0 : rnd(-0.19, 0.17);
      c.push(max(-12.5, min(12.5, u + rough)));
    }
    edge.push([1.3 * y, ...c]);
  }
  function edgeRow(A, B) {
    const r = (v, i) => [v[0], v[1], table - i];
    F([r(A, 0), r(B, 0), r(B, 0.1524), r(A, 0.1524)], tint(oak, rnd(0.67, 1.08)), 'wood');
    link(r(A, 0.021), r(B, 0.021), 0.017, brass, 'gold');
    link(r(A, 0.128), r(B, 0.128), 0.022, walnut, 'wood');
  }
  for (let j = 1; j < edge.length; j++) {
    const [u, a, b] = edge[j - 1],
      [v, c, d] = edge[j];
    const p0 = map(a, u),
      p1 = map(b, u),
      p2 = map(d, v),
      p3 = map(c, v);
    F([p0, p1, p2, p3], rgb(0x926339), 'painted');
    edgeRow(p0, p3);
    edgeRow(p2, p1);
    if (j === 1) edgeRow(p0, p1);
    if (j === edge.length - 1) edgeRow(p3, p2);
  }
  const road = (q, c, r = 0.029) => {
    for (let i = 1; i < q.length; i++) link(mark(...q[i - 1]), mark(...q[i]), r, c, 'wood');
  };
  road(
    [
      [-3, 18],
      [-0.65, 14],
      [1.33, 10],
      [-0.89, 6],
      [0.26, 1],
      [-0.07, -3],
      [-1.88, -9],
      [1.12, -17],
      [0.78, -22],
    ],
    brass,
  );
  road(
    [
      [1.33, 10],
      [3.73, 11.31],
      [5.53, 12.4],
      [7.54, 10],
    ],
    rgb(0x293d3c),
    0.051,
  );
  road(
    [
      [-2.81, -18],
      [-3.13, -13.6],
      [-5.06, -11.71],
      [-4.24, -10.51],
      [-7.44, -10.33],
    ],
    rgb(0x254058),
    0.064,
  );
  road(
    [
      [-5.12, 21],
      [4.32, 21],
    ],
    rgb(0xe4cc98),
    0.067,
  );
  for (const [x, y] of [
    [-0.58, 14],
    [5, 10],
    [-3, -6],
    [2, -10],
    [2, -16],
    [-6.5, -10],
    [-4.3, -20],
    [4, -23],
  ]) {
    drum(...mark(x, y, 1), 0.093, 0.009, ink, 0.093, 'wood', 12);
    drum(...mark(x, y, 2), 0.061, 0.014, brass, 0.061, 'gold', 12);
  }
  for (const v of [-21, -12, 0, 12, 21]) {
    for (const s of sides) {
      const x = abs(v) > 3 ? 4 : 1;
      const p = frame(map(s * x, v, floor));
      for (const [h, w, d, c] of [
        [0.013, 0.42, 0.099, oak],
        [0.11, 0.36, 0.065, walnut],
        [0.174, 0.289, 0.425, oak],
        [0.599, 0.36, 0.071, walnut],
        [0.67, 0.43, 0.105, oak],
      ])
        box(...p(0, 0, h), w, w, d, c, 'wood');
      for (const k of sides) box(...p(0.111 * k, 0.14, 0.19), 0.044, 0.032, 0.388, walnut, 'wood');
    }
  }
  // One chair, raised off the eastern shore at the position of Dragonstone.
  const seat = frame(map(7, -4, floor), 0, foot);
  const block = (x, y, z, w, d, h, c, m = 'wood') => box(...seat(x, y, z), w * foot, d * foot, h * foot, c, m);
  block(0, 0, 0, 4, 4, 1.2, slate, 'fused');
  block(0, 0, 1.03, 4.27, 4.27, 0.17, bone, 'fused');
  block(0, 0, 2.52, 2.08, 2.08, 0.33, oak);
  block(0, -0.8, 2.82, 1.92, 0.26, 2.77, oak);
  block(0, -0.634, 2.94, 1.47, 0.12, 2.47, walnut);
  block(0, -0.619, 5.3, 1.38, 0.13, 0.084, brass, 'gold');
  for (const s of sides) {
    for (const d of sides) block(0.862 * s, 0.84 * d, 1.2, 0.29, 0.29, d === 1 ? 1.69 : 4.65, walnut);
    drum(...seat(0.84 * s, -0.83, 5.88), 0.058, 0.16, brass, 0.013, 'gold', 12);
  }
  // Warm pools on the varnish and the bases of the legs.
  pool(0, mid + 4.4, table + 2.42, 8.82, 0.31);
  pool(0.67, mid - 3.52, table + 2.6, 8.2, 0.38);
};

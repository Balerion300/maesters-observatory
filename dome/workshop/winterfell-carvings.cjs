'use strict';
// A separate stream keeps decorative work independent of procedural forest placement.
module.exports = function winterCarvings(t) {
  const {
    F,
    eye,
    rgb,
    tint,
    point,
    link,
    drum,
    box,
    pool,
    glow,
    mist,
    brazier,
    tileRoof,
    flag,
    slate,
    stone,
    rock,
    black,
  } = t;
  const { PI, sin, cos, hypot, sqrt, min, max, floor, abs, atan2, round } = Math,
    turn = 2 * PI;
  const signs = [-1, 1];
  let seed = 574509;
  const random = (a = 0, b = 1) => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return a + (b - a) * ((seed >>> 0) / 4294967296);
  };
  const granite = rgb(0x29384a),
    ashlar = rgb(0x354457),
    dark = rgb(0x101a27),
    iron = rgb(0x191f2a),
    rim = rgb(0x536076);
  const pine = rgb(0x292831),
    oak = rgb(0x39343a),
    old = rgb(0x1d212b),
    gold = rgb(0x746347);
  const xy = (x, y, z) => [x, y, z];
  const wallPlane =
    (x, y, a, z = 0) =>
    (u, d, v) => [x - sin(a) * u + cos(a) * d, y + cos(a) * u + sin(a) * d, z + v];
  const P =
    (x, y, z, a = 0) =>
    (u, v, h) => [x + cos(a) * u - sin(a) * v, y + sin(a) * u + cos(a) * v, z + h];
  function join(points, w, c, m = 'wood', h = w) {
    for (let j = 1; j < points.length; j++) link(points[j - 1], points[j], w, c, m, h);
  }
  // Closed lofts of arbitrary oriented cross sections. Useful for lathed vessels,
  // tapered feathers, claw tips and carved brackets at different scales.
  function surface(at, rows, n, c, m = 'wood', close = true) {
    let prev = null;
    for (let i = 0; i < rows.length; i++) {
      const row = Array.from({ length: n }, (_, j) => at(rows[i], (j * turn) / n));
      if (close && (!i || i === rows.length - 1)) F(row, c, m);
      if (i)
        for (let j = 0; j < n; j++) {
          const k = (j + 1) % n;
          F([prev[j], prev[k], row[k], row[j]], c, m);
        }
      prev = row;
    }
  }
  function lengthwise(p, rows, n, c, m) {
    surface(([x, y, z, w, h], a) => p(x, y + w * cos(a), z + h * sin(a)), rows, n, c, m);
  }
  function lathe(p, rows, n, c, m, close = true) {
    surface(([z, r, k = r], a) => p(r * cos(a), k * sin(a), z), rows, n, c, m, close);
  }
  function ell(p, x, y, z, l, w, h, c, n = 12, m = 'wood') {
    lengthwise(
      p,
      Array.from({ length: n + 1 }, (_, j) => {
        const a = (PI * j) / n;
        return [x + l * cos(a), y, z, w * sin(a), h * sin(a)];
      }),
      n,
      c,
      m,
    );
  }
  // Round-headed arches with individual voussoirs, stepped reveals and sills.
  function archRing(p, x, d, z, r, y, depth, c, mat = 'stone', n = 17, rise = r) {
    if (mat === 'stone') mat = 'ash';
    for (let i = 0; i < n; i++) {
      const a0 = ((i + 0.018) * PI) / n,
        a1 = ((i + 0.982) * PI) / n;
      const k = i === floor(n / 2) ? 1.21 : 1;
      const top = (a, s, e) => p(x + (r + s) * cos(a), d + e, z + (rise + s) * sin(a));
      const a = top(a0, 0, 0),
        b = top(a1, 0, 0),
        c0 = top(a0, y * k, 0),
        c1 = top(a1, y * k, 0);
      const u = top(a0, 0, depth * k),
        v = top(a1, 0, depth * k),
        w = top(a0, y * k, depth * k),
        q = top(a1, y * k, depth * k);
      const color = tint(c, k * random(0.89, 1.08));
      F([a, b, v, u], color, mat, 0.63);
      F([u, v, q, w], color, mat);
      F([c0, c1, q, w], color, mat, 1.07);
      F([a, c0, w, u], color, mat, 0.87);
      F([b, c1, q, v], color, mat, 0.87);
      F([a, b, c1, c0], color, mat, 0.61);
    }
  }
  function casement(p, x, d, z, w, h, lit, heavy = true) {
    const r = w * 0.5,
      center = z + h - r,
      b = heavy ? w * 0.18 : w * 0.12;
    const Q = (u, v, y) => p(x + u, d + v, y);
    const arch = (radius, y, base, dep) => [
      Q(-radius, dep, base),
      Q(radius, dep, base),
      ...Array.from({ length: 15 }, (_, i) =>
        Q(cos((i * PI) / 14) * radius, dep, y + sin((i * PI) / 14) * radius),
      ),
    ];
    F(arch(r + b, center, z - b, 0.04), dark);
    F(arch(r, center, z, 0.062), lit ? tint(rgb(0xfdbe75), lit) : black, lit ? 'fire' : 'matte');
    if (lit) {
      glow(...Q(0, 0.15, z + h * 0.5), h * 1.65, 0.16 + lit * 0.23);
      if (heavy) pool(...Q(0, 0.67, z + h * 0.42), min(8.43, max(2.4, h * 2.37)), 0.23);
    }
    const c = heavy ? ashlar : granite;
    archRing(p, x, d + 0.04, center, r, b, 0.21, c, 'stone', heavy ? 15 : 9);
    for (const s of signs) {
      const u = s * (r + b * 0.5);
      link(Q(u, 0.126, z - 0.03), Q(u, 0.126, center), b, c, 'stone', 0.246);
      link(Q(u - 0.7 * b, 0.15, center), Q(u + 0.7 * b, 0.15, center), 0.33, rim, 'stone', 0.76 * b);
      if (heavy) {
        const angle = s < 0 ? 0.85 : -0.57;
        // Hinged plank shutters, folded back to different angles.
        const board = (u, y, v = 0.012) => Q(s * (r + b + u * cos(angle)), 0.15 + abs(sin(angle)) * u + v, y);
        for (let j = 0; j < 4; j++) {
          const l = j * r * 0.25,
            rr = l + r * 0.24;
          F(
            [board(l, z), board(rr, z), board(rr, center), board(l, center)],
            tint(pine, 0.72 + 0.06 * j),
            'wood',
          );
        }
        for (const y of [z + 0.19, center - 0.17]) link(board(0, y), board(r, y), 0.043, iron, 'wood', 0.066);
      }
    }
    link(Q(-r - b * 1.7, 0.148, z - 0.5 * b), Q(r + b * 1.7, 0.148, z - 0.5 * b), 0.52, c, 'stone', b);
    link(Q(0, 0.085, z), Q(0, 0.085, z + h), 0.081 * w, iron);
    link(Q(-r, 0.086, center), Q(r, 0.086, center), 0.067 * w, iron);
    if (w > 0.67) link(Q(-r, 0.085, z + 0.43 * h), Q(r, 0.085, z + 0.43 * h), 0.046 * w, iron);
  }
  function lamp(x, y, z, m = 1) {
    const p = (u, v, h) => [x + u * m, y + v * m, z + h * m];
    for (const [h, r, s, cap, c, mat] of [
      [-0.27, 0.16, 0.056, 0.22, iron, 'wood'],
      [-0.21, 0.17, 0.45, 0.17, rgb(0xffc475), 'fire'],
      [0.237, 0.264, 0.17, 0.059, iron, 'wood'],
    ])
      drum(...p(0, 0, h), m * r, m * s, c, m * cap, mat, 8);
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      link(p(0.176 * cos(a), 0.176 * sin(a), -0.21), p(0.176 * cos(a), 0.176 * sin(a), 0.25), 0.023 * m, iron);
    }
    for (const h of [-0.22, -0.16, 0.19, 0.246])
      drum(...p(0, 0, h), m * 0.194, 0.024 * m, iron, m * 0.194, 'wood', 8);
    link(p(0, 0, 0.4), p(0, 0, 0.68), 0.027 * m, iron);
    glow(x, y, z, 1.61 * m, 0.47);
    pool(x, y, z, 4.1 * m, 0.47);
  }
  function belfry(x, y) {
    const center = P(x, y, 0);
    // The stone shaft supports an octagonal bell chamber. Its nearest face
    // turns a little toward the rookery so the bell is visible through the bay.
    box(x, y, 0, 10.36, 10.36, 26.8, granite);
    for (const z of [1.32, 7.88, 14.01, 19.37, 25.19]) {
      box(x, y, z, 10.88, 10.88, 0.27, ashlar);
      box(x, y, z - 0.19, 10.63, 10.63, 0.19, rock);
    }
    for (let j = 0; j < 4; j++) {
      const a = j * PI * 0.5,
        p = wallPlane(x, y, a);
      for (const s of signs) {
        const q = s * 4.85;
        box(...p(q, 5.04, 0), 1.69, 1.69, 8.52, granite);
        box(...p(q, 5.04, 8.52), 1.37, 1.37, 11.31, granite);
        box(...p(q, 5.04, 19.83), 1.07, 1.07, 6.69, granite);
        for (const z of [8.52, 19.83, 25.21])
          box(...p(q, 5.04, z - 0.24), z < 9 ? 1.82 : 1.55, z < 9 ? 1.82 : 1.55, 0.28, ashlar);
      }
      for (let i = -3; i <= 3; i++) {
        const u = i * 1.32;
        link(p(u, 5.19, 24.33), p(u, 5.74, 25.37), 0.45, stone, 'stone');
        link(p(u, 5.46, 25.36), p(u, 5.49, 26.47), 0.51, granite, 'stone', 0.54);
        if (i < 3) archRing(p, u + 0.66, 5.16, 25.78, 0.44, 0.17, 0.44, ashlar, 'stone', 7, 0.48);
      }
      if (j < 2) continue;
      for (const [z, count, w, h, lit] of [
        [3.8, 2, 0.61, 2.39, 0.19],
        [10.23, 1, 0.91, 2.51, 0.64],
        [16.19, 2, 0.72, 2.33, 0.68],
        [21.21, 2, 1.03, 2.89, 0.84],
      ]) {
        for (let b = 0; b < count; b++) {
          const u = count === 1 ? 0 : (b - 0.5) * 1.58;
          if (z > 21 && j === 3) continue;
          casement(
            p,
            u,
            5.19,
            z,
            w,
            h,
            z > 21 && j === 2 ? (b ? 0.72 : 0.85) : random() < lit ? random(0.56, 0.94) : 0,
          );
        }
      }
    }
    // Projected course and framing beneath the timber belfry.
    for (const [z, w, h, c] of [
      [26.19, 11.64, 0.42, ashlar],
      [26.61, 11.96, 0.21, rim],
      [26.82, 11.67, 0.24, granite],
    ])
      box(x, y, z, w, w, h, c);

    // Cast bronze bell. Curved shoulder, waisted skirt, heavy lip with an
    // open mouth and a visible suspended clapper.
    const bell = P(x, y, 0.58);
    lathe(
      bell,
      [
        [31.99, 0.53],
        [31.81, 0.94],
        [31.61, 1.09],
        [31.11, 1.19],
        [30.21, 1.35],
        [29.58, 1.57],
        [29.24, 1.81],
        [29.09, 2.01],
        [28.99, 2.16],
        [28.85, 2.18],
        [28.77, 2.11],
        [28.83, 1.94],
        [29.1, 1.77],
        [29.43, 1.51],
        [30.02, 1.27],
        [30.62, 1.1],
        [31.63, 0.83],
      ],
      52,
      rgb(0x675945),
      'gold',
    );
    for (const [z, r] of [
      [28.81, 2.18],
      [28.96, 2.19],
      [29.34, 1.79],
      [29.51, 1.66],
      [31.09, 1.23],
      [31.27, 1.2],
      [31.57, 1.13],
    ]) {
      lathe(
        bell,
        [
          [z - 0.063, r - 0.05],
          [z - 0.027, r + 0.037],
          [z + 0.026, r + 0.036],
          [z + 0.065, r - 0.06],
        ],
        54,
        rgb(0x796947),
        'gold',
        false,
      );
    }
    drum(x, y, 28.93, 0.094, 3.57, iron, 0.12, 'wood', 10);
    ell(center, 0, 0, 29.03, 0.275, 0.275, 0.347, rim, 14);
    link([x + 0.01, y, 28.81], [x, y, 28.4], 0.116, iron);
    box(x, y, 32.82, 9.42, 0.84, 0.69, oak, 'wood', 2.35);
    const arm = P(x, y, 0, 2.35);
    for (const s of signs) box(...arm(s * 0.54, 0, 32.3), 0.16, 0.52, 0.86, rim, 'wood', 2.35);
    for (const s of signs) link(arm(s * 2.49, 0, 33.11), arm(s * 4.72, 0, 30.58), 0.31, oak);
    const pulley = (a, r) => arm(3.35, r * cos(a), 33.11 + r * sin(a));
    for (let k = 0; k < 36; k++) {
      link(pulley((k * turn) / 36, 1.22), pulley(((k + 1) * turn) / 36, 1.22), 0.116, oak);
      if (k % 6 === 0) link(pulley((k * turn) / 36, 1.21), arm(3.35, 0, 33.11), 0.074, iron);
    }
    link(pulley(PI, 1.22), arm(3.35, -1.23, 26.8), 0.065, ashlar);
    // A shadowed inner skirt, ornamented collar and dark pull below it.
    lathe(
      bell,
      [
        [28.775, 2.127],
        [28.727, 2.04],
        [28.79, 1.94],
        [29.24, 1.55],
        [30.13, 1.18],
        [31.26, 0.94],
      ],
      57,
      iron,
      'wood',
      false,
    );
    for (let i = 0; i < 28; i++) {
      const a = (i * turn) / 28;
      const mark = (u, z, r) => bell(r * cos(a + u), r * sin(a + u), z);
      join([mark(-0.088, 30.73, 1.28), mark(0, 30.41, 1.37), mark(0.088, 30.73, 1.28)], 0.027, rim, 'gold');
      join([mark(-0.088, 30.73, 1.28), mark(0, 30.98, 1.26), mark(0.088, 30.73, 1.28)], 0.027, rim, 'gold');
    }
    // Splayed posts, knee braces, arch head and stepped sill.
    const r = 5.29,
      bay = (2 * PI) / 8;
    for (let i = 0; i < 8; i++) {
      const a = i * bay,
        normal = a + PI / 8,
        cp = point(x, y, 27, r, normal);
      const p = wallPlane(x, y, a);
      const C = wallPlane(cp[0], cp[1], normal);
      for (const [z, v, h, u] of [
        [26.9, 0.76, 0.71, 0.67],
        [27.61, 0.62, 5.54, 0.55],
        [33.05, 0.64, 1.35, 0.96],
      ]) {
        drum(cp[0], cp[1], z, v, h, oak, u, 'wood', 8, normal);
      }
      for (const z of [27.61, 28.29, 32.19, 33.11, 33.77]) {
        drum(cp[0], cp[1], z, 0.73, 0.147, iron, 0.73, 'wood', 8, normal);
      }
      const d = r * cos(PI / 8),
        w = r * sin(PI / 8);
      for (const [z, depth, h, c] of [
        [27.12, 0.73, 0.33, oak],
        [27.64, 0.57, 0.16, rim],
        [33.89, 0.78, 0.62, pine],
        [34.42, 1.05, 0.32, oak],
      ]) {
        link(p(-w, d, z), p(w, d, z), depth, c, 'wood', h);
      }
      for (const s of signs) {
        link(p(s * w, d, 31.48), p(s * 0.24, d, 33.83), 0.29, oak);
        link(p(s * w, d, 32.4), p(s * 0.55, d, 33.86), 0.19, pine);
        link(C(0.07, 0, 30.47), C(0.07, 1.18, 33.96), 0.255, oak);
      }
      archRing(p, 0, d - 0.24, 31.76, 1.52, 0.243, 0.53, oak, 'wood', 15, 1.77);
      // Pine braces continue just beyond the eaves as carved rafter ends.
      link(C(0.07, 0, 33.93), C(0.07, 1.46, 34.21), 0.34, oak);
      box(...C(0.07, 1.36, 34.01), 0.31, 0.31, 0.33, rim, 'wood', normal);
      for (let j = -2; j <= 2; j++) {
        const u = j * 0.78;
        link(p(u, d, 27.14), p(u, d, 27.69), 0.096, pine);
      }
    }
    // Broken pitch at eaves, overlapping slate, lead flashings, weathered vane.
    const roof = [
      [34.37, 6.93],
      [34.58, 6.91],
      [34.98, 5.96],
      [35.6, 5.09],
      [36.32, 4.44],
      [37.16, 3.88],
      [43.86, 0.19],
    ];
    for (let k = 1; k < roof.length; k++) {
      const [z, r] = roof[k - 1],
        [u, q] = roof[k];
      drum(x, y, z, r, u - z, k === 1 ? oak : slate, q, k === 1 ? 'wood' : 'roof', 8, PI / 8);
      for (let j = 0; j < 8; j++) {
        const a = (j * PI) / 4 + PI / 8;
        link(point(x, y, z + 0.04, r, a), point(x, y, u + 0.04, q, a), 0.118, rim, 'slate');
      }
    }
    for (const [z, r, h] of [
      [34.26, 6.55, 0.17],
      [34.49, 6.99, 0.115],
      [36.24, 4.58, 0.11],
      [43.32, 0.56, 0.14],
    ])
      drum(x, y, z, r, h, granite, r - 0.07, 'slate', 8, PI / 8);
    lathe(
      center,
      [
        [43.68, 0.37],
        [44.02, 0.37],
        [44.32, 0.21],
        [44.57, 0.26],
        [44.87, 0.09],
      ],
      14,
      gold,
      'gold',
    );
    flag(x, y, 44.82, 3.46, rgb(0x8795a7), 0.99);
    for (const s of signs) {
      const p = P(x + s * 5.22, y - (s < 0 ? 0.93 : 5.22), 0);
      drum(...p(0, 0, 26.37), 0.69, 0.99, granite, 0.58, 'stone', 8);
      drum(...p(0, 0, 27.33), 0.65, 0.12, ashlar, 0.68, 'stone', 8);
      lamp(...p(0, 0, 27.89), 1.42);
      link(p(0.53 * s, 0, 27.28), p(0.53 * s, 0, 28.84), 0.086, iron);
      link(p(0.53 * s, 0, 28.84), p(0, 0, 28.84), 0.086, iron);
    }
    pool(x - 1.6, y - 2.2, 28.27, 9.34, 0.57);
  }
  // A planked enclosed gallery. A battlement below the roof provides
  // alternating bands of light through the high, deep window seats.
  function crossing(a, b, z, width, close = true) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      L = hypot(dx, dy),
      ang = atan2(dy, dx);
    const p = P(a[0], a[1], z, ang);
    const bays = round(L / 2.95),
      span = L / bays,
      r = width * 0.5;
    const B = (u, v, h, w, d, l, c = oak, m = 'wood') => box(...p(u, v, h), w, d, l, c, m, ang);
    B(L / 2, 0, -0.55, L, width + 0.24, 0.55, old);
    B(L / 2, 0, 2.77, L, width + 0.48, 0.19, old);
    B(L / 2, 0, 3.98, L + 0.36, 0.19, 0.32, ashlar, 'slate');
    for (let i = 0; i < round(L / 0.24); i++) B((i + 0.5) * 0.24, 0, -0.076, 0.224, width + 0.12, 0.094, pine);
    tileRoof(...p(L / 2, 0, 2.91), L + 0.48, width + 0.98, 1.31, slate, ang);
    for (const s of signs) {
      const v = s * r;
      const q = (u, d, h) => p(u, v + s * d, h);
      for (const [h, w, d, c] of [
        [-0.94, 0.27, 0.25, pine],
        [-0.44, 0.37, 0.31, oak],
        [0.06, 0.31, 0.25, pine],
        [0.84, 0.33, 0.15, oak],
        [2.52, 0.23, 0.22, pine],
        [2.84, 0.42, 0.13, oak],
      ]) {
        B(L / 2, v, h, L + 0.08, w, d, c);
      }
      B(L * 0.5, v + s * 0.39, 2.78, L + 0.67, 0.21, 0.23, pine);
      B(L * 0.5, v + s * 0.48, 2.96, L + 0.68, 0.073, 0.083, ashlar, 'slate');
      for (let j = 0; j <= bays; j++) {
        const x = j * span;
        B(x, v, -1.16, 0.283, 0.33, 4.27, oak);
        B(x, v, 2.62, 0.36, 0.418, 0.19, pine);
        for (const h of [-0.35, 0.17, 0.97, 2.72]) {
          B(x, v, h, 0.337, 0.39, 0.115, iron);
          if (close) drum(...q(x, 0.193, h), 0.061, 0.12, rim, 0.072, 'wood', 8);
        }
        link(q(x, -0.34, -1.51), q(x, 0.17, -0.37), 0.19, pine);
        if (j === bays) continue;
        const between = x + 0.5 * span;
        for (let k = 0; k < 11; k++)
          B(x + ((k + 0.5) * span) / 11, v, 0.02, span / 11 - 0.009, 0.144, 0.92, tint(pine, random(0.71, 1.15)));
        for (const d of signs) {
          const u = between + d * span * 0.5;
          link(q(u, -0.02, -1.85), q(between, -0.02, -0.46), 0.24, pine);
          link(q(u, 0, 1.54), q(between, 0, 2.79), 0.19, oak);
          link(q(u, 0.124, 1.78), q(between, 0.124, 2.87), 0.091, pine);
          link(q(u, 0.095, 1.24), q(u - d * 0.44, 0.095, 0.93), 0.115, oak);
          link(q(u, 0.04, -0.05), q(between, 0.04, 0.86), 0.114, oak);
        }
        B(between, v, -0.72, 0.21, 0.27, 0.62, pine);
        B(between, v, 1.18, 0.096, 0.18, 1.61, old);
        for (const d of signs) {
          link(q(between + d * 0.36, -0.043, 0.96), q(between + d * 0.36, -0.043, 2.86), 0.074, old);
        }
        for (let k = 0; k < 5; k++) {
          const u = x + ((k + 0.16) * span) / 5;
          if (close) {
            link(q(u, 0.52, 2.91), p(u, 0, 4.16), 0.082, oak);
            const len = random(0.042, 0.29);
            if (random() > 0.64) drum(...q(u, 0.51, 2.87 - len), 0.004, len, rim, 0.038, 'ice', 6);
          }
        }
        if (close && s > 0) {
          // Short slate courses overlap and cast a thin shadow on the one below.
          for (let a = 0; a < 8; a++)
            for (let b = 0; b < 14; b++) {
              const u = x + (b * span) / 14;
              const slateAt = (d, f, o) => {
                const k = (a + f) / 8;
                return p(u + (d * span) / 14, (r + 0.49) * (1 - k), 2.917 + 1.31 * k + o);
              };
              const d = 0.014 * sin(b * 14.43 + a * 3.47);
              F(
                [
                  slateAt(0.03, 0, 0.048 + d),
                  slateAt(0.97, 0, 0.049 + d),
                  slateAt(0.961, 1.028, 0.014),
                  slateAt(0.039, 1.021, 0.015),
                ],
                tint(slate, 0.94 + 0.15 * cos(b * 2.7 + j * 3.36 + a)),
                'ash',
              );
            }
        }
        if (s === 1 && j % 3 === 1) {
          link(q(x, 0.061, 2.46), q(x, 0.67, 2.46), 0.079, iron);
          link(q(x, 0.065, 2.02), q(x, 0.62, 2.46), 0.058, iron);
          lamp(...q(x, 0.58, 1.89), 0.85);
        }
        // Staggering the far wall of slats gives depth to each opening.
        if (s < 0) {
          F(
            [q(x + 0.06, 0, 0.91), q(x + span - 0.06, 0, 0.91), q(x + span - 0.06, 0, 2.7), q(x + 0.06, 0, 2.7)],
            j % 3 === 0 ? rgb(0x91623d) : dark,
            j % 3 === 0 ? 'fire' : 'wood',
          );
        }
      }
      for (let i = 0; i < bays; i++) link(q(i * span, 0, -1.84), q((i + 1) * span, 0, -1.84), 0.185, pine);
    }
    for (const sign of signs) {
      const x = sign > 0 ? L - 1 : 1;
      for (const s of signs) {
        const y = s * (r - 0.18);
        link(p(x, y, -6.64), p(x - sign * 6.28, y, -0.63), 0.395, oak);
        link(p(x, y, -4.73), p(x - sign * 3.13, y, -1.08), 0.249, pine);
      }
    }
  }

  // A projecting beast carved from a single block. It doubles as a rain
  // spout on the First Keep and as a finial on the hall's porch.
  function hound(p, c) {
    lengthwise(
      p,
      [
        [-1.93, 0, -1.47, 0.65, 0.79],
        [-0.9, 0, -0.8, 0.74, 0.92],
        [0, 0, -0.18, 0.81, 0.94],
        [0.6, 0, 0.03, 0.69, 0.66],
        [1.27, 0, -0.18, 0.42, 0.33],
        [1.51, 0, -0.15, 0.33, 0.23],
      ],
      13,
      c,
      'stone',
    );
    lengthwise(
      p,
      [
        [0.21, 0, -0.59, 0.48, 0.41],
        [0.75, 0, -0.92, 0.47, 0.16],
        [1.23, 0, -0.79, 0.31, 0.14],
        [1.32, 0, -0.69, 0.2, 0.08],
      ],
      9,
      c,
      'stone',
    );
    ell(p, 1.43, 0, -0.02, 0.16, 0.34, 0.21, rock, 8, 'stone');
    for (const s of signs) {
      const q = (u, v, h) => p(u, s * v, h);
      lathe(
        (x, y, z) => q(0.01 + x - 0.21 * z, y + 0.472 + x * 0.23, z),
        [
          [0.21, 0.43, 0.33],
          [0.74, 0.35, 0.21],
          [1.24, 0.088, 0.071],
          [1.32, 0.031, 0.026],
        ],
        9,
        c,
        'stone',
      );
      link(q(-0.17, 0.77, 0.41), q(0.82, 0.5, 0.22), 0.22, tint(c, 1.11), 'stone');
      ell(q, 0.56, 0.58, 0.096, 0.16, 0.146, 0.11, rock, 7, 'stone');
      for (let i = 0; i < 4; i++) {
        const u = i * 0.36;
        lengthwise(
          q,
          [
            [-u - 0.13, 0.56, -u * 0.72, 0.16, 0.45],
            [-u - 0.79, 0.74, -u * 0.68 - 0.54, 0.32, 0.54],
            [-u - 1.42, 0.96, -u * 0.68 - 1.03, 0.026, 0.097],
          ],
          6,
          c,
          'stone',
        );
      }
      link(q(-1.37, 0.82, -1.52), q(0.27, 0.75, -1.19), 0.38, c, 'stone');
      for (let i = 0; i < 3; i++) ell(q, 0.34, 0.59 + i * 0.16, -1.22, 0.28, 0.16, 0.17, c, 7, 'stone');
      lathe(
        (x, y, h) => q(x + 1.02, y + 0.247, h),
        [
          [-0.91, 0.013],
          [-0.43, 0.101],
        ],
        6,
        rim,
        'stone',
      );
    }
  }
  function oldWard() {
    const x = 8.5,
      y = 92,
      r = 6.45,
      z = 35.1;
    // The broken watchtower retains a section of wall behind the breach.
    // Courses step down towards the gaping wound in the southwest face.
    drum(x, y, -1, r + 0.91, z + 1, granite, r, 'stone', 62);
    for (const j of [27.8, 29.03, 34.41, 34.77]) drum(x, y, j, r + 0.22, 0.31, rock, r + 0.39, 'stone', 62);
    const count = 51,
      step = turn / count;
    const edge = (a, h, d = 0) => point(x, y, h, r + d, a);
    const height = (a) =>
      35.2 + 6 + 2.9 * cos(a * 3 - 0.07) + 1.4 * sin(a * 7 - 0.65) + 2.44 * sin(a + 0.88) + 0.71 * sin(a * 14.14);
    for (let i = 0; i < count; i++) {
      const a = i * step,
        b = (i + 1) * step,
        mid = a + step * 0.5;
      const crown = height(mid) + random(-0.43, 0.94);
      const broken = sin(mid) < -0.27;
      const peak = broken ? crown - 3.1 * max(0, sin(mid * 4.55)) : crown;
      if (peak <= z) continue;
      const n = 1 + floor((peak - z) / 0.51);
      for (let j = 0; j < n; j++) {
        const base = z + ((peak - z) * j) / n,
          u = z + ((peak - z) * (j + 1)) / n;
        const depth = j === n - 1 ? random(-0.37, 0.12) : random(-0.056, 0.08),
          d = random(0.94, 1.28);
        const A = edge(a, base, depth),
          B = edge(b, base, depth),
          C = edge(b, u, depth),
          D = edge(a, u, depth);
        const E = edge(a, base, -d),
          G = edge(b, base, -d),
          H = edge(b, u, -d),
          I = edge(a, u, -d);
        if ((i === 4 || i === 5 || i === 29 || i === 30 || i === 46) && j > 1 && j < 7) continue;
        const c = tint(granite, random(0.74, 1.21));
        F([A, B, C, D], c, 'stone');
        F([E, G, H, I], dark, 'stone');
        F([A, D, I, E], c, 'stone', 0.72);
        F([B, G, H, C], c, 'stone', 0.64);
        F([D, C, H, I], c, 'stone', 1.31);
        F([A, B, G, E], dark, 'stone');
      }
      if (i % 3 === 0) {
        const q = edge(mid, peak - 0.03, -0.52);
        box(...q, 0.55, 0.72, 0.44, granite, 'stone', mid + random(-0.57, 0.57));
      }
      // Charred ends of the collapsed roof and crow nests.
      if ((i + 1) % 11 === 0) {
        link(edge(mid, peak - 2.67, -1.82), edge(mid + 0.06, peak + 1.82, 0.38), 0.27, dark);
        link(edge(mid, peak - 0.26, -0.77), edge(mid - 0.119, peak + 0.78, 0.04), 0.19, dark);
        for (let l = 0; l < 12; l++)
          link(
            edge(mid + random(-0.16, 0.11), peak + random(0.1, 0.36), -0.52),
            edge(mid + random(-0.15, 0.15), peak + random(0.1, 0.34), -0.04),
            0.087,
            old,
          );
        for (let k = 0; k < 2; k++) {
          const perch = P(...edge(mid - 0.08 + k * 0.034, peak + 0.37, -0.34), k * PI);
          ell(perch, 0, 0, 0.22, 0.21, 0.096, 0.116, black, 7);
          ell(perch, 0.17, 0, 0.31, 0.088, 0.08, 0.08, black, 7);
          link(perch(-0.06, 0, 0.19), perch(-0.39, 0, 0.094), 0.07, black);
        }
      }
    }
    // Deep-set lancets and dry ribs stagger the two tower silhouettes.
    for (let i = 0; i < 12; i++) {
      const a = (i * turn) / 12;
      if (sin(a) > 0.53) continue;
      casement(wallPlane(x, y, a), 0, r + 0.12, 30.74, 0.91, 2.52, 0, false);
      link(edge(a + 0.28, 28.01, 0.31), edge(a + 0.28, 34.84, 0.39), 0.52, granite, 'stone');
    }
    const C = [9, 72];
    drum(...C, -1, 14.61, 29.5, granite, 13, 'stone', 84);
    for (const [h, rad, w, ink] of [
      [11, 14.36, 0.41, granite],
      [19.1, 13.91, 0.3, ashlar],
      [23.61, 13.5, 0.42, ashlar],
      [27.16, 14.05, 0.49, rock],
      [27.65, 14.27, 0.53, granite],
      [28.17, 14.36, 0.38, ashlar],
      [28.47, 14.67, 0.24, rim],
    ]) {
      drum(...C, h, rad, w, ink, rad + 0.1, 'stone', 84);
    }
    for (let j = 0; j < 28; j++) {
      const a = (j * turn) / 28,
        c = point(...C, 28.66, 13.84, a);
      box(...c, 1.45, 1.8, 1.63, granite, 'stone', a);
      box(c[0], c[1], 30.28, 1.61, 1.97, 0.24, ashlar, 'stone', a);
      if (sin(a) > 0.11) continue;
      const p = wallPlane(...C, a);
      if (j % 2 === 0) casement(p, 0, 13.42, 24.34, 0.81, 2.32, 0, false);
      casement(p, 0, 13.78, 19.84, 0.54, 2.51, 0, false);
      for (const s of signs) {
        const u = s * 0.98;
        link(p(u, 13.29, 25.64), p(u, 14.01, 27.56), 0.44, rock, 'stone');
        link(p(u, 14.04, 27.1), p(u, 14.22, 28.11), 0.495, granite, 'stone');
      }
      if (j % 3 === 1) {
        const origin = p(0, 15.16, 28.62);
        hound(P(...origin, a), ashlar);
      }
      if (j % 2 === 1) {
        const b = point(...C, 0, 13.89, a).slice(0, 2);
        drum(...b, 1.14, 1.16, 23.41, granite, 0.71, 'stone', 9);
        drum(...b, 23.91, 0.83, 0.49, ashlar, 1.05, 'stone', 9);
      }
    }
  }

  // A greyscale woven running wolf, set directly into a folded wool panel.
  // Each stripe follows the same curved cloth surface as the stitched beast.
  function standard(p, x, d, z, w, h) {
    const sheet = (u, v, o = 0) =>
      p(
        x + w * (u - 0.5),
        d + 0.049 * cos(u * 18 + v * 1.7) + 0.021 * sin(u * 33) + 0.09 * v + o,
        z - v * h - 0.077 * cos(u * 11) * v,
      );
    link(p(x - w * 0.67, d, z), p(x + w * 0.67, d, z), 0.084, iron);
    for (const s of signs) link(p(x + s * w * 0.56, 0, z), p(x + s * w * 0.56, d, z), 0.13, oak);
    for (let i = 0; i < 32; i++)
      for (let j = 0; j < 20; j++) {
        const a = i / 32,
          b = (i + 1) / 32,
          c = j / 20,
          e = (j + 1) / 20;
        const col = i < 2 || i > 29 || j === 19 ? ashlar : rgb(0x9ca5a6);
        F([sheet(a, c), sheet(b, c), sheet(b, e), sheet(a, e)], col, 'cloth');
      }
    // A direwolf at a run. Short sections follow the folded linen, so
    // the snout, paws and streaming brush remain clear on the folds.
    const ink = rgb(0x293340), grey = rgb(0x46525e);
    const stitch = (pts, c = ink, lift = 0.037) => {
      const hem = (u,v) => sheet(u, 0.19 + v*w/h, lift);
      const outline = pts.map(([u,v]) => hem(u,v));
      const mean = pts.reduce(([u,v],[x,y])=>[u+x/pts.length,v+y/pts.length],[0,0]);
      const center = hem(...mean);
      for (let j=0;j<outline.length;j++)
        F([center,outline[j],outline[(j+1)%outline.length]],c,'cloth');
    };
    // Two pairs of legs, one extended and one tucked beneath the chest.
    stitch([[0.29,0.39],[0.39,0.43],[0.23,0.55],[0.14,0.65],[0.09,0.65],[0.125,0.6]]);
    stitch([[0.39,0.4],[0.47,0.46],[0.35,0.56],[0.281,0.566],[0.32,0.515]],grey);
    stitch([[0.28,0.555],[0.37,0.544],[0.416,0.533],[0.40,0.58],[0.31,0.585]],grey);
    stitch([[0.52,0.415],[0.59,0.361],[0.68,0.47],[0.745,0.55],[0.61,0.498]],grey);
    stitch([[0.617,0.37],[0.69,0.364],[0.746,0.47],[0.814,0.534],[0.77,0.557],[0.673,0.496]]);
    stitch([[0.746,0.51],[0.811,0.534],[0.851,0.639],[0.828,0.675],[0.78,0.682],[0.803,0.622]]);
    // Brush, haunches, saddle and ruff.
    stitch([[0.63,0.322],[0.732,0.306],[0.81,0.278],[0.881,0.304],
      [0.925,0.337],[0.843,0.355],[0.78,0.334],[0.66,0.353]]);
    stitch([[0.47,0.254],[0.584,0.271],[0.659,0.308],[0.704,0.405],[0.65,0.46],[0.536,0.414],[0.47,0.409]]);
    stitch([[0.27,0.229],[0.39,0.223],[0.511,0.26],[0.53,0.398],[0.441,0.431],[0.354,0.476],[0.315,0.419]]);
    stitch([[0.154,0.23],[0.241,0.183],[0.332,0.217],[0.386,0.319],[0.331,0.303],
      [0.394,0.403],[0.259,0.389],[0.183,0.329]]);
    // Laid-back ears, open jaws and silver guard hairs.
    stitch([[0.18,0.232],[0.212,0.184],[0.302,0.164],[0.244,0.244]]);
    stitch([[0.075,0.228],[0.127,0.228],[0.19,0.199],[0.22,0.267],[0.17,0.298],[0.124,0.264],[0.084,0.264]]);
    stitch([[0.097,0.316],[0.153,0.311],[0.185,0.275],[0.239,0.336],[0.133,0.353]]);
    stitch([[0.188,0.295],[0.343,0.334],[0.31,0.374]],grey,0.06);
    stitch([[0.13,0.242],[0.176,0.229],[0.162,0.25]],ashlar,0.073);
  }
  // A shared stone porch links the Great Hall, armoury and main
  // keep. The hall alone has the wide paired oak doors facing the yard.
  function door(p, w, h, canopy = true) {
    const darkOak = rgb(0x342936),
      r = w / 2,
      z = h - r;
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * w - r,
        b = a + w * 0.048;
      const top = (x) => z + sqrt(max(0, r * r - x * x));
      F(
        [p(a, 0.05, 0.22), p(b, 0.05, 0.22), p(b, 0.05, top(b)), p(a, 0.05, top(a))],
        tint(darkOak, random(0.81, 1.21)),
        'wood',
      );
    }
    archRing(p, 0, 0.03, z, r, 0.57, 0.57, granite, 'stone', 21);
    for (const s of signs) {
      for (const y of [0.76, z * 0.56, z - 0.32, z + 0.67]) {
        const end = s * (w / 2 - 0.29);
        link(p(0.09 * s, 0.124, y), p(end, 0.124, y), 0.103, iron, 'wood', 0.219);
        for (let j = 0; j < 7; j++)
          ell(p, (0.09 + j * 0.14) * end, 0.188, y, 0.043, 0.039, 0.043, rim, 6, 'wood');
      }
      link(p(s * 0.064, 0.135, 0.18), p(s * 0.064, 0.135, h), 0.096, iron);
      link(p(s * (r + 0.267), 0.24, 0.12), p(s * (r + 0.267), 0.24, z), 0.64, ashlar, 'stone');
      link(p(s * (r + 0.311), 0.14, z), p(s * (r + 0.311), 0.72, z), 0.74, rim, 'stone', 0.24);
      const hook = p(s * (r + 1.01), 0.81, z + 0.28);
      lamp(...hook, 1.17);
      link(p(s * (r + 1.01), 0.11, z + 1.04), p(s * (r + 1.01), 0.84, z + 1.04), 0.079, iron);
    }
    for (let j = 0; j < 4; j++) {
      const v = 0.48 + j * 0.39,
        u = r + 1.1 + 0.36 * j;
      link(p(-u, v, 0.012), p(u, v, 0.012), 0.69, granite, 'stone', 1.11 - j * 0.27);
    }
    if (!canopy) return;
    const gable = h + 1.29;
    for (const s of signs) {
      const x = s * (r + 1.72);
      link(p(x, 0.28, 0.05), p(x, 0.28, gable), 0.74, ashlar, 'stone');
      link(p(x, 1.98, 0.02), p(x, 1.98, gable), 0.49, oak);
      link(p(x, 0.28, gable - 2.27), p(x, 2.4, gable), 0.27, oak);
      link(p(x, 2.04, gable - 1.42), p(x - s * 1.22, 2.04, gable), 0.23, oak);
      link(p(x, 0.13, gable), p(x, 2.96, gable), 0.39, oak);
      const pitch = 2.57;
      F(
        [
          p(x + s * 0.36, -0.14, gable),
          p(x + s * 0.36, 2.89, gable),
          p(0, 2.89, gable + pitch),
          p(0, -0.14, gable + pitch),
        ],
        slate,
        'roof',
      );
      link(p(x + s * 0.4, 2.89, gable - 0.09), p(-s * 0.36, 2.89, gable + pitch + 0.19), 0.29, oak);
      for (let j = 1; j <= 6; j++)
        link(p((x * j) / 7, 2.78, gable), p((x * j) / 7, 2.78, gable + pitch * (1 - j / 7)), 0.133, pine);
    }
    link(p(-r - 1.99, 2.68, gable), p(r + 1.99, 2.68, gable), 0.31, oak);
    link(p(0, 2.74, gable), p(0, 2.74, gable + 2.55), 0.3, oak);
    hound((x, y, z) => p(0.52 * y, 3.33 + 0.52 * x, gable + 1.24 + 0.52 * z), rim);
  }
  function dormer(p, u, v, z, w, rise, lit) {
    for (const s of signs) {
      const x = u + s * w * 0.5;
      F([p(x, v, z), p(x, v, z + rise), p(x, v - 3.41, z + rise), p(x, v - 3.41, z)], granite, 'stone');
      F(
        [
          p(x + s * 0.28, v + 0.25, z + rise),
          p(u, v + 0.25, z + rise + 0.63 * w),
          p(u, v - 3.87, z + rise + 0.63 * w),
          p(x + s * 0.28, v - 3.87, z + rise),
        ],
        slate,
        'roof',
      );
      link(p(x + s * 0.29, v + 0.23, z + rise), p(u, v + 0.23, z + rise + 0.63 * w), 0.16, ashlar, 'slate');
      link(p(x, v + 0.05, z + rise), p(x, v + 0.05, z), 0.18, oak);
    }
    F(
      [
        p(u - w * 0.5, v, z),
        p(u + w * 0.5, v, z),
        p(u + w * 0.5, v, z + rise),
        p(u, v, z + rise + 0.63 * w),
        p(u - w * 0.5, v, z + rise),
      ],
      pine,
      'wood',
    );
    casement(p, u, v, z + 0.32, w * 0.47, rise, lit, false);
  }
  function flue(p, u, v, z, w = 0.63, h = 2.38) {
    const q = (x, y, l) => p(u + x, v + y, z + l);
    const rect = (d, l) => [q(-d, -d, l), q(d, -d, l), q(d, d, l), q(-d, d, l)];
    const section = (b, a) => {
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        F([b[i], b[j], a[j], a[i]], granite, 'stone');
      }
    };
    section(rect(w, -3), rect(w, h));
    for (const a of [h - 0.57, h - 0.23]) section(rect(w + 0.16, a), rect(w + 0.16, a + 0.19));
    F(rect(w, h), dark);
    const a = q(0, 0, h + 0.33);
    if (u < 0 && w > 0.56)
      mist(...a, w * random(9, 15), w * random(3.2, 5.1), w * random(3.8, 7.88), 0.24, [100, 117, 131]);
  }
  function hall(x, y, w, d, h, a, type) {
    const keep = type === 'keep',
      great = type === 'great',
      guard = type === 'guard';
    const pitch = keep ? 8.1 : great ? 10.26 : d * 0.54,
      hip = keep ? 3 : great ? 4.7 : 1.04;
    const main = keep ? granite : great ? ashlar : granite;
    const wood = great ? oak : pine;
    box(x, y, 0, w, d, h, main, 'stone', a);
    // Rotated facade. Positive depth always faces the viewer.
    const orient = great ? a + PI * 0.5 : a - PI * 0.5;
    const local = wallPlane(x, y, orient);
    const p = (u, v, z) => local(u, v + d / 2, z);
    tileRoof(x, y, h, w + 1.61, d + 1.44, pitch, slate, a, hip);
    for (const [z, r, l, c] of [
      [0.22, 1, 0.72, granite],
      [1.04, 0.63, 0.24, ashlar],
      [h - 0.66, 0.71, 0.41, rock],
      [h - 0.27, 1.16, 0.33, ashlar],
    ])
      box(x, y, z, w + r, d + r, l, c, 'stone', a);
    const n = round(w / (great ? 5.4 : 4.69));
    const s = w / n;
    for (let i = 0; i <= n; i++) {
      const u = (i - n / 2) * s;
      if (abs(u) > w / 2 - 0.03) continue;
      link(p(u, 0.21, 0.81), p(u, 0.21, h - 0.24), keep ? 0.74 : 0.53, main, 'stone');
      link(p(u, 0.39, 1.14), p(u, 0.38, h * 0.46), keep ? 1.12 : 0.87, granite, 'stone');
      link(p(u, 0.31, h * 0.46), p(u, 0.58, h * 0.46), 1.01, ashlar, 'stone', 0.28);
      if (keep) {
        for (let k = 1; k <= 4; k++)
          link(
            p(u - 0.54, 0.26, k * 5.2 + 0.67),
            p(u + 0.54, 0.26, k * 5.2 + 0.67),
            0.58,
            granite,
            'stone',
            0.28,
          );
      }
      if (great && abs(u) < w * 0.36) {
        link(p(u, 0.37, 4.21), p(u, 1.45, 4.21), 0.151, iron);
        lamp(...p(u, 1.31, 3.52), 1.01);
      }
    }
    for (let j = 0; j < n; j++) {
      const u = (j + 0.5 - n / 2) * s;
      const pair = (z, w, h, c) => {
        for (const side of signs)
          casement(p, u + side * w * 0.879, 0.014, z, w, h, random() < c ? random(0.57, 0.98) : 0, true);
      };
      if (keep) {
        if (abs(u) > 9.87) continue;
        if (abs(u) > 1.77) pair(h - 5.3, 0.99, 3.36, 0.71);
        pair(h - 11.27, 0.85, 2.52, 0.46);
        if (abs(u) > 2.74) casement(p, u, 0, h - 16.69, 0.99, 2.74, j % 2 ? 0.54 : 0);
        if (abs(u) > 4.98) casement(p, u, 0, h - 22.11, 0.88, 2.34, j % 2 ? 0 : 0.73);
      } else if (great) {
        if (abs(u) > 5.19) {
          // Tall windows span the hall above a narrow row of cellar slits.
          pair(4.87, 1.23, 5.87, 0.86);
          for (const sign of signs)
            casement(p, u + sign * 1.42, 0, 1.59, 0.48, 1.34, random() < 0.58 ? 0.51 : 0, false);
        }
      } else {
        pair(h - 4.17, 0.77, 2.39, guard ? 0.81 : 0.38);
        if (abs(u) > 3.14) casement(p, u, 0, 2.26, 0.68, 1.84, j === 1 ? 0 : 0.47, false);
        link(p(u - s * 0.49, 0.04, h - 4.71), p(u + s * 0.49, 0.04, h - 4.71), 0.37, pine);
        link(p(u - s * 0.45, 0.09, h - 6.02), p(u - s * 0.21, 0.09, h - 4.73), 0.23, pine);
        link(p(u + s * 0.45, 0.09, h - 6.02), p(u + s * 0.21, 0.09, h - 4.73), 0.23, pine);
      }
    }
    if (keep || great || guard) door(p, great ? 5.73 : keep ? 4.79 : 3.34, great ? 6.78 : 5.22);
    if (keep) for (const sign of signs) standard(p, sign * 7.5, 0.84, 27.46, 1.57, 5.37);
    if (great) for (const sign of signs) standard(p, sign * 4.93, 0.88, 12.12, 1.49, 4.76);
    for (let j = 0; j < w - 0.42; j += 0.91) {
      const u = j - w / 2 + 0.24;
      link(p(u, 0.19, h - 1.19), p(u, 0.63, h - 0.31), 0.29, wood);
      if (random() > 0.39) {
        const l = random(0.11, 0.71);
        drum(...p(u, 0.67, h - 0.21 - l), 0.01, l, rim, random(0.056, 0.123), 'ice', 6);
      }
    }
    if (great || guard || keep) {
      const q = great ? 7 : keep ? 5 : 3;
      for (let j = 0; j < q; j++) {
        const u = (j - (q - 1) * 0.5) * ((w * 0.77) / q);
        if ((j + 0.38) % 2 < 1.38 || great)
          dormer(p, u, -1.49, h + 1.09, great ? 2.54 : 2.13, 1.95, j % 3 === 0 ? 0.81 : 0);
      }
    }
    for (const i of [-1, 1]) {
      const u = i * w * 0.241;
      flue(p, u, -d * 0.5, h + pitch, keep ? 0.82 : 0.61, great ? 2.56 : 2.24);
      if (keep || great) flue(p, u + i * 1.68, -d * 0.5, h + pitch, 0.47, 1.67);
    }
    link(local(-w / 2 + hip, 0, h + pitch), local(w / 2 - hip, 0, h + pitch), 0.43, ashlar, 'slate');
    if (keep) {
      // A broad projecting oriel across a junction in the wall.
      const z = h - 11.44;
      for (const side of signs)
        link(p(side * 1.57, 0.14, z - 2.67), p(side * 1.57, 1.62, z + 0.27), 0.53, granite, 'stone');
      for (const [v, r, c] of [
        [-0.31, 2.36, rock],
        [0.19, 2.64, ashlar],
        [5.49, 2.61, ashlar],
      ]) {
        drum(...p(0, 0.11, z + v), r, 0.45, c, r + 0.21, 'stone', 8, PI / 8);
      }
      drum(...p(0, 0.11, z + 0.49), 2.52, 5.24, granite, 2.54, 'stone', 8, PI / 8 + orient);
      for (const b of [-0.25 * PI, 0, 0.25 * PI]) {
        const [x0, y0] = p(0, 0.11, z);
        const panel = wallPlane(x0, y0, orient + b);
        casement(panel, 0, 2.36, z + 1.37, 0.96, 3.13, b < 0 ? 0.92 : b > 0 ? 0.66 : 0.83, true);
      }
      drum(...p(0, 0.11, z + 5.88), 2.98, 3.63, slate, 0.21, 'roof', 8, PI / 8 + orient);
    }
  }
  function turret(x, y, r, h, cap, lit = 0.46) {
    const c = granite,
      n = 48;
    drum(x, y, -1, r + 0.91, h + 1, c, r, 'stone', n);
    for (const z of [h - 24.54, h - 18.36, h - 12.47, h - 6.64]) {
      if (z < 0.13) continue;
      if (z > h - 3.54) continue;
      const rad = r + (0.91 * (h - z)) / (h + 1);
      drum(x, y, z, rad + 0.24, 0.244, ashlar, rad + 0.22, 'stone', n);
      drum(x, y, z + 0.25, rad + 0.22, 0.15, granite, rad + 0.07, 'stone', n);
    }
    const bays = round(1.62 * r);
    for (let i = 0; i < bays; i++) {
      const a = (i * turn) / bays,
        p = wallPlane(x, y, a);
      if (x * cos(a) + y * sin(a) > -r + 0.05) continue;
      for (let j = 0; j < 4; j++) {
        const z = h - 5.73 - 5.83 * j;
        if (z < 1.53) break;
        const depth = r + (0.91 * (h - z)) / (h + 1);
        casement(
          p,
          0,
          depth,
          z,
          j === 0 ? 0.97 : 0.58,
          j === 0 ? 2.54 : 2.08,
          random() < lit ? random(0.57, 0.93) : 0,
          j === 0,
        );
      }
      if (cap) {
        const q = wallPlane(x, y, a + PI / bays);
        link(q(0, r + 0.12, 2.1), q(0, r + 0.41, h - 2.67), 0.39, granite, 'stone');
      }
    }
    const teeth = round(r * 3.86);
    for (let j = 0; j < teeth; j++) {
      const a = (j * turn) / teeth,
        p = wallPlane(x, y, a);
      link(p(0, r, h - 2.65), p(0, r + 0.68, h - 0.51), 0.44, ashlar, 'stone');
      link(p(0, r + 0.24, h - 1.11), p(0, r + 0.93, h - 0.41), 0.32, granite, 'stone');
      if (!cap) {
        box(...p(0, r + 0.31, h), 1.2, 0.96, 1.56, granite, 'stone', a);
        box(...p(0, r + 0.31, h + 1.54), 1.33, 1.17, 0.23, ashlar, 'stone', a);
      }
    }
    for (const [d, z, b, u, c] of [
      [0.06, -2.14, 0.28, 0.31, rock],
      [0.42, -0.97, 0.41, 0.88, granite],
      [0.91, -0.56, 0.36, 0.91, ashlar],
      [0.97, -0.21, 0.26, 1.09, rim],
    ])
      drum(x, y, h + z, r + d, b, c, r + u, 'stone', n);
    if (cap) {
      const roof = [
        [0, r + 1.36],
        [0.18, r + 1.42],
        [0.92, r + 0.22],
        [cap * 0.29, r * 0.72],
        [cap * 0.78, r * 0.27],
        [cap, 0.063],
      ];
      for (let i = 1; i < roof.length; i++) {
        const [a, u] = roof[i - 1],
          [b, v] = roof[i];
        drum(x, y, h + a, u, b - a, i === 1 ? rock : slate, v, i === 1 ? 'wood' : 'roof', n);
        for (let j = 0; j < 12; j++) {
          const ang = (j * turn) / 12;
          link(point(x, y, h + a, u, ang), point(x, y, h + b, v, ang), 0.126, ashlar, 'slate');
        }
      }
      for (let j = 0; j < 4; j++) {
        const ang = j * PI * 0.5;
        if (x * cos(ang) + y * sin(ang) > -2) continue;
        dormer(wallPlane(x, y, ang), 0, r + 0.22, h + 0.78, 1.66, 1.49, j % 3 === 0 ? 0.76 : 0);
      }
      drum(x, y, h + cap - 0.52, 0.18, 1.76, ashlar, 0.04, 'slate', 10);
      ell(xy, x, y, h + cap + 0.33, 0.27, 0.27, 0.32, rim, 9, 'gold');
    } else flag(x, y, h, 5.64, rgb(0x8895a4), 1.76);
  }

  // A pair of roosting ravens, at roughly arm's reach. The wing of each
  // bird lies folded along its flank. The outlines of the long primaries,
  // throat hackles, hooked bill, feet and individual toes remain distinct
  // when the observer looks down at the coping stones.
  function raven(x, y, z, angle, size, twist, nod) {
    const orient = P(x, y, z, angle);
    const p = (u, v, h) => orient(u * size, v * size, h * size);
    const feather = rgb(0x172137),
      silver = rgb(0x314866),
      beak = rgb(0x262933),
      ink = rgb(0x070b12);
    const body = [
      [-0.157, 0, 0.137, 0.018, 0.024],
      [-0.103, 0, 0.151, 0.057, 0.061],
      [-0.047, 0, 0.179, 0.077, 0.085],
      [0.016, 0, 0.198, 0.087, 0.095],
      [0.068, 0, 0.211, 0.085, 0.092],
      [0.108, 0, 0.246, 0.072, 0.076],
      [0.134, 0, 0.271, 0.053, 0.058],
      [0.152, 0, 0.282, 0.043, 0.041],
    ];
    lengthwise(p, body, 23, feather);
    // Fanned wedge tail, the deeper centre rectrices extending furthest.
    for (let i = -5; i <= 5; i++) {
      const t = i * 0.2,
        L = 0.338 - 0.053 * abs(t);
      const q = (v, w, h) => p(v, t * (0.036 - 0.092 * v) + w, h + 0.009 * t * t);
      lengthwise(
        q,
        [
          [-0.079, 0, 0.169, 0.027, 0.014],
          [-0.19, 0, 0.129, 0.019, 0.009],
          [-L + 0.027, 0, 0.064, 0.017, 0.007],
          [-L, 0, 0.058, 0.008, 0.003],
          [-L - 0.0042, 0, 0.058, 0.001, 0.001],
        ],
        7,
        tint(feather, 0.84 + 0.11 * (i % 3)),
      );
      link(q(-0.17, 0, 0.145), q(-L + 0.011, 0, 0.066), 0.0014, silver);
    }
    for (const s of signs) {
      const mirrored = (u, w, h) => p(u, s * w, h);
      // Rounded shoulder, back feathers, two rows of coverts and primaries.
      lengthwise(
        mirrored,
        [
          [-0.207, 0.056, 0.127, 0.013, 0.012],
          [-0.145, 0.066, 0.155, 0.023, 0.027],
          [-0.087, 0.069, 0.187, 0.029, 0.056],
          [-0.007, 0.064, 0.213, 0.037, 0.063],
          [0.049, 0.057, 0.239, 0.028, 0.052],
          [0.086, 0.053, 0.243, 0.013, 0.019],
        ],
        16,
        feather,
      );
      for (let row = 0; row < 3; row++) {
        const n = row === 0 ? 10 : row === 1 ? 9 : 7;
        for (let i = 0; i < n; i++) {
          const u = i / (n - 1),
            start = 0.059 - row * 0.047 - 0.037 * u,
            end = start - 0.068 - 0.028 * row - 0.088 * (row === 2) * (1 - u);
          const h = 0.267 - 0.072 * u - 0.014 * row,
            fall = 0.046 + 0.017 * row + 0.018 * u;
          const v = 0.073 + 0.033 * sin(PI * (u * 0.81 + 0.02)) - 0.006 * row;
          const c = tint(silver, random(0.41, 0.69) - 0.037 * row);
          lengthwise(
            mirrored,
            [
              [start, v - 0.027, h, 0.007, 0.007],
              [start - 0.031, v, h - 0.017, 0.009, 0.017],
              [end + 0.026, v - 0.009, h - fall + 0.008, 0.008, 0.014],
              [end + 0.006, v - 0.013, h - fall, 0.006, 0.008],
              [end, v - 0.017, h - fall, 0.002, 0.001],
            ],
            8,
            c,
          );
          if (row === 2)
            link(
              mirrored(start - 0.04, v + 0.008, h - 0.02),
              mirrored(end + 0.008, v - 0.009, h - fall),
              0.0018,
              silver,
            );
        }
      }
      // Feet are planted on the stone. Three toes point forward and one back.
      const u = s > 0 ? 0.019 : -0.022;
      const ankle = mirrored(u, 0.043, 0.024),
        knee = mirrored(u - 0.016, 0.041, 0.087);
      link(knee, mirrored(u + 0.016, 0.041, 0.151), 0.021, ink);
      link(knee, ankle, 0.012, beak);
      ell(mirrored, u, 0.043, 0.022, 0.011, 0.011, 0.011, beak, 7);
      for (const digit of [-1, 0, 1, 2]) {
        const reach = digit === 2 ? -0.048 : digit === 0 ? 0.077 : 0.056;
        const out = digit === 2 ? 0.007 : digit * 0.027;
        const toe = (t, h) => mirrored(u + reach * t, 0.043 + out * t, h);
        join([ankle, toe(0.46, 0.018), toe(0.8, 0.011), toe(0.93, 0.014)], 0.0082, beak);
        join([toe(0.93, 0.014), toe(1.05, 0.011), toe(1.11, 0.002)], 0.0046, ink);
      }
    }
    // Overlapping scapular feathers run from the shoulders toward the tail.
    for (const s of signs)
      for (let k = 0; k < 10; k++) {
        const q = (x, y, z) => p(x, s * y, z),
          u = k / 9;
        const y = 0.011 + u * 0.066,
          x = 0.034 - u * 0.025,
          z = 0.29 - 0.025 * u;
        const c = tint(silver, random(0.45, 0.63));
        lengthwise(
          q,
          [
            [x, y * 0.42, z - 0.012, 0.009, 0.006],
            [x - 0.03, y, z, 0.015, 0.013],
            [x - 0.083, y + 0.006, z - 0.019, 0.013, 0.012],
            [x - 0.144, y + 0.013, z - 0.053, 0.012, 0.007],
            [x - 0.194, y + 0.011, z - 0.091, 0.009, 0.006],
            [x - 0.206, y + 0.008, z - 0.103, 0.001, 0.001],
          ],
          8,
          c,
        );
        join(
          [
            q(x - 0.039, y, z + 0.012),
            q(x - 0.084, y + 0.006, z - 0.006),
            q(x - 0.144, y + 0.013, z - 0.045),
            q(x - 0.194, y + 0.011, z - 0.084),
          ],
          0.0011,
          tint(rim, 0.71),
        );
      }
    // Raised neck and a separately turned head. Fine underfeathers make
    // a tufted, uneven throat around the lower mandible.
    const head = (u, v, h) => {
      const f = u * cos(nod) - h * sin(nod);
      return p(
        0.123 + f * cos(twist) - v * sin(twist),
        f * sin(twist) + v * cos(twist),
        0.302 + h * cos(nod) + u * sin(nod),
      );
    };
    ell(head, -0.022, 0, -0.041, 0.071, 0.069, 0.083, feather, 18);
    ell(head, 0.012, 0, 0.021, 0.078, 0.067, 0.067, tint(feather, 1.08), 21);
    for (let j = 0; j < 21; j++) {
      const a = j * 2.39,
        q = (x, y, z) =>
          head(0.051 * cos(a) + x * cos(a) - y * sin(a), 0.052 * sin(a) + x * sin(a) + y * cos(a), z);
      const L = random(0.054, 0.096);
      lathe(
        (x, y, z) => q(x + 0.011 * (-z / L) - 0.049 * (-z / L) * cos(a), y, z),
        [
          [-L, 0.002],
          [-L * 0.64, 0.012],
          [-L * 0.26, 0.016],
          [-0.006, 0.013],
        ],
        7,
        tint(silver, random(0.32, 0.54)),
      );
    }
    // Bill tapers in width and drops just past the lower mandible.
    lengthwise(
      head,
      [
        [0.048, 0, 0.015, 0.039, 0.023],
        [0.081, 0, 0.026, 0.031, 0.023],
        [0.117, 0, 0.024, 0.022, 0.019],
        [0.144, 0, 0.014, 0.014, 0.015],
        [0.16, 0, 0.002, 0.008, 0.011],
        [0.165, 0, -0.011, 0.002, 0.002],
      ],
      14,
      beak,
    );
    lengthwise(
      head,
      [
        [0.043, 0, -0.008, 0.034, 0.019],
        [0.091, 0, -0.004, 0.025, 0.013],
        [0.126, 0, -0.01, 0.018, 0.008],
        [0.16, 0, -0.007, 0.003, 0.003],
      ],
      12,
      ink,
    );
    for (const s of signs) {
      const q = (x, y, z) => head(x, s * y, z);
      ell(q, 0.042, 0.058, 0.033, 0.015, 0.007, 0.012, ink, 13);
      ell(q, 0.043, 0.062, 0.032, 0.009, 0.007, 0.009, black, 13, 'gold');
      ell(q, 0.047, 0.068, 0.036, 0.0025, 0.0018, 0.0023, rgb(0xb7cade), 7, 'matte');
      ell(q, 0.087, 0.026, 0.033, 0.008, 0.0029, 0.0034, ink, 8);
      for (let j = 0; j < 9; j++) {
        const h = 0.064 - 0.011 * j;
        lengthwise(
          q,
          [
            [0.056, 0.033, h - 0.002, 0.002, 0.005],
            [0.016, 0.057, h, 0.008, 0.011],
            [-0.028, 0.051, h - 0.009, 0.011, 0.011],
            [-0.067, 0.03, h - 0.03, 0.001, 0.002],
          ],
          9,
          tint(silver, random(0.32, 0.49)),
        );
      }
      link(q(0.062, 0.047, 0.041), q(0.011, 0.061, 0.055), 0.005, silver);
    }
  }
  function rookeryBalcony() {
    const n = 20,
      floor = eye - 1.68,
      cap = eye - 0.83,
      r = 1.63;
    drum(0, 0, -1, r + 0.46, floor + 0.89, granite, r + 0.24, 'stone', 60);
    drum(0, 0, floor - 0.13, r + 0.46, 0.17, granite, r + 0.41, 'stone', 60);
    const at = (a, d, z) => point(0, 0, z, d, a);
    for (let j = 0; j < n; j++) {
      const a = (j * turn) / n,
        b = ((j + 1) * turn) / n,
        mid = (a + b) * 0.5;
      if (j >= 16 && j <= 18) continue;
      const u = (a, d, z) => {
        const north = max(0, sin(a)) ** 4,
          south = max(0, -sin(a)) ** 6;
        return at(a, d + r - 0.374 * north - 0.29 * south, z + cap - 0.269 * north - 0.208 * south);
      };
      const slab = (lo, hi, w, v, c) => {
        const corners = (base, depth) => [
          u(a - 0.0002, -depth, base),
          u(b + 0.0002, -depth, base),
          u(b + 0.0002, depth, base),
          u(a - 0.0002, depth, base),
        ];
        const A = corners(lo, w),
          B = corners(hi, v);
        F(B, c, 'ash');
        for (let i = 0; i < 4; i++) {
          const k = (i + 1) % 4;
          F([A[i], A[k], B[k], B[i]], c, 'ash', i === 0 ? 0.68 : 0.96);
        }
      };
      slab(-0.97, -0.21, 0.221, 0.208, tint(granite, random(0.77, 1.15)));
      slab(-0.21, -0.184, 0.242, 0.252, iron);
      const c = tint(rgb(0x374555), random(0.77, 1.11));
      slab(-0.184, -0.14, 0.239, 0.293, c);
      slab(-0.14, -0.024, 0.293, 0.293, c);
      slab(-0.024, 0, 0.293, 0.273, tint(c, 1.16));
      // A light accumulation of frost collects against the outside edge.
      for (let k = 0; k < 38; k++) {
        const left = a + ((b - a) * k) / 38,
          right = a + ((b - a) * (k + 1)) / 38;
        const edge = (x) =>
          0.201 +
          0.032 * sin(x * 13) +
          0.041 * cos(x * 23) +
          0.015 * cos(x * 91) +
          0.018 * sin(x * 627) +
          0.023 * sin(x * 251);
        const z = (x) => 0.01 + 0.005 * sin(x * 25) + 0.003 * cos(x * 16) + 0.001 * cos(x * 755);
        F(
          [
            u(left, edge(left), 0.0042),
            u(left, 0.27, z(left)),
            u(right, 0.27, z(right)),
            u(right, edge(right), 0.0042),
          ],
          tint(rim, 0.91 + 0.059 * cos(left * 432)),
          'ash',
        );
        F(
          [u(left, 0.27, z(left)), u(left, 0.273, -0.004), u(right, 0.273, -0.004), u(right, 0.27, z(right))],
          ashlar,
          'ash',
        );
      }
      if (j % 3 === 0) {
        const q = u(mid, -0.24, -0.34);
        link(q, u(mid, -0.259, -0.77), 0.047, iron);
      }
    }
    // The ledge projects diagonally out from the rookery toward the yard.
    const facing = -PI / 4,
      p = P(0, 0, 0, facing);
    box(...p(3.43, 0, floor - 0.93), 4.62, 2.52, 0.98, granite, 'stone', facing);
    for (const s of signs) {
      link(p(1.43, s * 0.77, floor + 0.25), p(4.66, s * 1.14, floor + 0.25), 0.428, granite, 'stone', 0.66);
      link(p(1.43, s * 0.77, cap - 0.12), p(4.66, s * 1.14, cap - 0.12), 0.51, ashlar, 'ash', 0.228);
    }
    const tx = 4.62,
      ty = -4.47,
      R = 2.86,
      H = 23.79;
    drum(tx, ty, 0, R + 0.47, H, granite, R, 'stone', 38);
    for (const [z, d] of [
      [15.11, 0.14],
      [18.88, 0.37],
      [20.26, 0.21],
      [23.51, 0.34],
    ]) {
      drum(tx, ty, z, R + d, 0.19, ashlar, R + d + 0.05, 'stone', 38);
    }
    for (let i = 0; i < 19; i++) {
      const a = (i * turn) / 19;
      link(point(tx, ty, 22.94, R, a), point(tx, ty, 23.81, R + 0.47, a), 0.17, oak);
    }
    for (const a of [1.32, 1.74, 2.96, 3.56, 4.14]) {
      casement(wallPlane(tx, ty, a), 0, R + 0.03, 20.8, 0.72, 1.84, a === 2.96 ? 0.73 : 0, false);
    }
    const entry = wallPlane(tx, ty, (3 * PI) / 4);
    const outer = (u, d, z) => entry(u, R + d + 0.095, z + floor);
    // A round-headed door, iron straps and latch just off the bridge.
    for (let i = 0; i < 16; i++) {
      const a = i * 0.098 - 0.784,
        b = a + 0.096,
        h = (q) => 1.83 + sqrt(max(0, 0.784 * 0.784 - q * q));
      F(
        [outer(a, 0.037, 0), outer(b, 0.037, 0), outer(b, 0.037, h(b)), outer(a, 0.037, h(a))],
        tint(pine, random(0.76, 1.26)),
        'wood',
      );
    }
    archRing(outer, 0, 0.044, 1.83, 0.788, 0.23, 0.22, granite);
    for (const s of signs) {
      link(outer(s * 0.89, 0.116, 0), outer(s * 0.89, 0.116, 1.83), 0.211, ashlar, 'stone');
      for (const h of [0.31, 1.33, 1.91]) {
        link(outer(0.122 * s, 0.079, h), outer(s * 0.766, 0.079, h), 0.055, iron, 'wood', 0.093);
        for (let i = 0; i < 4; i++) ell(outer, s * (0.153 + 0.169 * i), 0.111, h, 0.017, 0.011, 0.017, rim, 7);
      }
    }
    // Iron circular pull, round backplate and a short latch on each leaf.
    for (const s of signs) {
      const x = 0.178 * s;
      ell(outer, x, 0.089, 1.034, 0.096, 0.043, 0.122, iron, 14);
      ell(outer, x, 0.14, 1.07, 0.041, 0.046, 0.039, rim, 9);
      const ring = (a) => outer(x + 0.076 * cos(a), 0.173 + 0.026 * sin(a), 0.994 + 0.076 * sin(a));
      for (let j = 0; j < 20; j++) link(ring((j * PI) / 10), ring(((j + 1) * PI) / 10), 0.019, ashlar);
    }
    lamp(...outer(1.08, 0.61, 1.74), 0.63);
    link(outer(1.08, 0, 2.17), outer(1.08, 0.64, 2.17), 0.042, iron);
    drum(tx, ty, H - 0.21, R + 0.49, 0.18, oak, R + 0.54, 'wood', 38);
    drum(tx, ty, H - 0.03, R + 0.54, 1.26, slate, R * 0.84, 'roof', 38);
    drum(tx, ty, H + 1.23, R * 0.84, 4.11, slate, 0.086, 'roof', 38);
    for (let i = 0; i < 19; i++) {
      const a = (i * turn) / 19;
      join(
        [point(tx, ty, H, R + 0.54, a), point(tx, ty, H + 1.24, R * 0.84, a), point(tx, ty, H + 5.33, 0.091, a)],
        0.074,
        rim,
        'slate',
      );
    }
    raven(...at(-2.47, r - 0.022, cap - 0.015), -0.14, 1.046, -0.39, 0.14);
    raven(...at(-2.14, r - 0.11, cap - 0.072), 2.57, 0.984, 0.47, -0.163);
  }

  // Ground broken by cart tracks, paths left clear of frost and individual
  // granite kerbs. All are on a common height field so the high angle reads.
  function yard() {
    box(0, 0, -1.02, 438, 427, 1.008, rgb(0x1d2633), 'earth');
    const height = (x, y) =>
      0.025 +
      0.021 * sin(x * 0.21) * sin(y * 0.17) +
      0.014 * cos(x * 0.74 + y * 0.24) +
      0.014 * cos(x * 2.83) * sin(y * 4.77);
    const ground = (x, y) => {
      const u = x + 0.154 * sin(13.71 * x + 17.27 * y),
        v = y + 0.149 * cos(12.53 * y - 15.31 * x);
      return [u, v, height(u, v)];
    };
    const lanes = (x, y) =>
      min(
        abs(x - 1.42 + 0.044 * y + 0.62 * sin(0.14 * y)),
        abs(y - 27.66 - 0.1 * x + 0.99 * sin(0.244 * x)),
        abs(y + 30.24 - 0.19 * x + 0.55 * sin(0.07 * x)),
      );
    const gravel = rgb(0x2d2b2e),
      frost = rgb(0x495767),
      earth = rgb(0x232a39);
    const s = 0.49;
    for (let i = -94; i < 86; i++) {
      for (let j = -87; j < 127; j++) {
        const x = i * s,
          y = j * s,
          w = lanes(x, y),
          patch = sin(0.22 * x + 0.13 * y) + cos(0.51 * x) * cos(y * 0.59) + 0.31 * sin(x * 2 - y * 3);
        const snowline = max(
          0,
          min(1, (patch - 0.17) * 0.34 + 0.31 * (w > 8.16) - 0.26 * (w < 1.6) + random(-0.068, 0.068)),
        );
        const wet = 1 - 0.26 * max(0, 1.0 - abs(w - 0.97) / 0.26);
        const c = tint(
          t.lerp(t.lerp(gravel, earth, max(0, min(1, w - 1.57))), frost, snowline),
          wet * random(0.94, 1.09),
        );
        F([ground(x, y), ground(x + s, y), ground(x + s, y + s), ground(x, y + s)], c, 'earth');
      }
    }
    for (let i = 0; i < 580; i++) {
      const x = random(-19, 18),
        y = random(24, 44),
        q = lanes(x, y);
      if (q < 1.7 && random() < 0.63) continue;
      const p = P(x, y, height(x, y) + 0.007, random(0, turn));
      const d = random(0.041, 0.15);
      F(
        [p(-d, -0.28 * d, 0), p(0.93 * d, -0.26 * d, 0.004), p(0.84 * d, 0.41 * d, 0.009), p(-d, 0.22 * d, 0)],
        tint(earth, random(0.48, 1.82)),
        'earth',
      );
    }
    // A quintain swings on an axle. A shield at one end and a hide bag
    // at the other give the training yard a recognisable scale.
    const post = P(5.43, 34.81, 0.1, -0.28);
    drum(...post(0, 0, 0), 0.21, 3.54, oak, 0.147, 'wood', 12);
    for (const z of [0.29, 1.02, 2.77, 3.19]) drum(...post(0, 0, z), 0.217, 0.15, iron, 0.217, 'wood', 10);
    link(post(-2.28, 0, 3.06), post(2.16, 0, 3.06), 0.25, oak);
    const circle = (a, r, k = 0) => post(-1.68 + cos(a) * r, -0.174 - k, 3.04 + sin(a) * r);
    const body = rgb(0x69432e),
      wash = rgb(0x807268);
    for (let i = 0; i < 30; i++) {
      const a = (i * turn) / 30,
        b = ((i + 1) * turn) / 30;
      F([circle(a, 0.86), circle(b, 0.86), circle(b, 0, 0.12)], i % 5 === 0 ? ashlar : wash, 'wood');
      link(circle(a, 0.86), circle(b, 0.86), 0.089, iron);
      F([circle(a, 0.36, 0.15), circle(b, 0.36, 0.15), circle(b, 0, 0.23)], body, 'wood');
    }
    for (const x of [1.71, 2.08]) link(post(x, 0, 3.21), post(1.94, 0, 2.22), 0.057, old);
    ell(post, 1.93, 0, 1.91, 0.37, 0.31, 0.52, body, 12);
    for (const d of signs) for (const e of signs) link(post(0.93 * d, e * 0.66, 0), post(0, 0, 0.95), 0.11, pine);
    // Straw archery butts placed against the wall of the old inner ward.
    for (let j = 0; j < 3; j++) {
      const p = P(10.03 + j * 2.66, 47.87 - j * 0.67, 0.084, -0.18);
      for (const d of signs) {
        link(p(0.57 * d, 0.43, 0), p(0, 0, 2.42), 0.096, pine);
        link(p(0.71 * d, -0.21, 0), p(0, 0, 2.42), 0.088, pine);
      }
      const edge = (a, r, k) => p(r * cos(a), -0.21 - k, 1.62 + r * sin(a));
      for (let i = 0; i < 28; i++) {
        const a = (i * turn) / 28,
          b = ((i + 1) * turn) / 28;
        for (let k = 0; k < 6; k++) {
          const r = k * 0.137,
            s = r + 0.137;
          F(
            [edge(a, r, 0.08), edge(a, s, 0.08), edge(b, s, 0.08), edge(b, r, 0.08)],
            tint(k % 2 === 0 ? body : wash, random(0.71, 1.1)),
            'wood',
          );
        }
        link(edge(a, 0.84, -0.028), edge(b, 0.84, -0.028), 0.145, pine);
      }
    }
    // A hitching rail beside the armoury. A few rounds of timber lie
    // stacked behind it instead of a line of identical training dummies.
    for (let i = 0; i < 5; i++) {
      const x = -19.73 + i * 2.31;
      box(x, 42.71, 0.034, 0.22, 0.21, 1.47, pine, 'wood');
      if (i !== 4) link([x, 42.71, 1.19], [x + 2.31, 42.71, 1.19], 0.22, oak);
    }
    for (let l = 0; l < 4; l++) {
      for (let j = 0; j < 6 - l; j++) {
        const x = -17.32 + l * 0.21 + j * 0.48;
        const p = (u, v, h) => [x + v, 45.69 + u, 0.29 + 0.39 * l + h];
        lengthwise(
          p,
          [
            [-1.96 + random(-0.16, 0.19), 0, 0, 0.21, 0.21],
            [1.97, 0, 0, 0.23, 0.23],
          ],
          9,
          tint(oak, random(0.71, 1.2)),
        );
      }
    }
    // Three courts have open steaming pools. The dark pool of the
    // godswood is separate. Its surface should remain glassy and cold.
    for (const [x, y, r, d] of [
      [-15.31, 7.23, 4.23, 3.18],
      [21.84, -11.21, 3.22, 1.94],
      [-14.16, 34.41, 3.81, 2.88],
    ]) {
      const p = P(x, y, 0, 0.21);
      const ellipse = (a, b, h) => p((r + b) * cos(a), (d + b) * sin(a), h);
      const n = 39;
      for (let k = 0; k < n; k++) {
        const a = (k * turn) / n,
          b = ((k + 1) * turn) / n;
        const c = tint(granite, random(0.84, 1.31));
        F([p(0, 0, 0.18), ellipse(a, 0.038, 0.18), ellipse(b, 0.038, 0.18)], rgb(0x33495b), 'matte');
        F(
          [ellipse(a, 0.52, 0.014), ellipse(a, 0.42, 0.34), ellipse(b, 0.42, 0.34), ellipse(b, 0.52, 0.014)],
          c,
          'ash',
        );
        F(
          [ellipse(a, 0.42, 0.34), ellipse(a, -0.08, 0.34), ellipse(b, -0.08, 0.34), ellipse(b, 0.42, 0.34)],
          c,
          'ash',
        );
        F(
          [ellipse(a, 0, 0.14), ellipse(a, -0.08, 0.34), ellipse(b, -0.08, 0.34), ellipse(b, 0, 0.14)],
          rock,
          'ash',
        );
        for (const d of [-0.61, -1.14, -1.37])
          if (random() < 0.38) link(ellipse(a, d, 0.19), ellipse(b, d, 0.19), 0.021, rim, 'matte');
      }
      mist(x, y, 0.53, r * 2.31, d * 1.14, r * 0.66, 0.62, [119, 135, 147]);
      mist(x + 0.97, y - 0.41, 0.91, r * 3.1, d * 0.73, r * 0.94, 0.39, [109, 124, 145]);
    }
    // Low torch pools cast across the worn tracks under the gate and
    // along the edge of the yard. Keep the weirwood clear of firelight.
    for (const [x, y] of [
      [-9.83, 33.84],
      [15.27, 43.04],
      [2.43, -31.37],
      [-20.44, 12.41],
      [13.88, 27.22],
    ]) {
      drum(x, y, -0.02, 0.64, 0.59, granite, 0.54, 'stone', 8);
      brazier(x, y, 0.55, 1.06);
      glow(x, y, 2.04, 2.69, 0.55);
      pool(x, y, 2.01, 12.84, 0.61);
    }
  }

  // The western tower carries an external spiral stair to the library.
  // Each stair is a real stone tread with a riser, bracket and parapet.
  function library() {
    const x = -69,
      y = -19,
      r = 7.34,
      h = 31;
    turret(x, y, r, h, 11, 0.48);
    const n = 176,
      turns = 1.27;
    const at = (i, d, k) => point(x, y, 0.067 + i * 0.154 + k, r + 1.12 + d, 0.66 + (turn * i * turns) / n);
    for (let i = 0; i < n; i++) {
      const A = at(i, -1.23, 0),
        B = at(i, 1.34, 0),
        C = at(i + 1, 1.34, -0.154),
        D = at(i + 1, -1.23, -0.154);
      const e = at(i, 1.34, -0.44),
        f = at(i + 1, 1.34, -0.59);
      F([A, B, C, D], ashlar, 'ash');
      F([C, D, at(i + 1, -1.23, 0), at(i + 1, 1.34, 0)], granite, 'ash');
      F([B, C, f, e], granite, 'ash');
      F([e, f, at(i + 1, -1.23, -0.59), at(i, -1.23, -0.44)], rock, 'ash');
      if (i % 5 === 0) {
        link(at(i, -1.05, -1.81), at(i, 1.13, -0.32), 0.34, granite, 'stone');
        link(at(i, 1.26, -0.04), at(i, 1.26, 1.12), 0.19, ashlar, 'stone');
      }
      for (const y of [0.5, 1.08]) link(at(i, 1.26, y), at(i + 1, 1.26, y), 0.16, ashlar, 'wood');
      if (i % 35 === 3) {
        lamp(...at(i, 1.16, 1.61), 0.94);
        link(at(i, 1.16, 1.16), at(i, 1.16, 1.44), 0.07, iron);
      }
    }
    const a = 0.66 + turn * turns;
    const pane = wallPlane(x, y, a);
    casement(pane, 0, r + 0.18, 27.23, 1.59, 2.7, 0.73);
  }
  function glass() {
    const yellow = rgb(0x80754e),
      green = rgb(0x405e56);
    for (let j = 0; j < 3; j++) {
      const p = P(50 + j * 9, -17, 0),
        w = 3.63;
      box(...p(0, 0, 0), 2 * w, 37.14, 1.16, granite);
      const glass = (u, v, s) => {
        if (u < 0) return p(s * w, v, 3.54 + u * 2.39);
        return p(s * w * (1 - u), v, 3.54 + u * 2.84);
      };
      for (const sign of signs)
        for (let k = 0; k < 23; k++) {
          const a = (k / 23 - 0.5) * 37,
            b = a + 37 / 23;
          for (let m = -3; m < 5; m++) {
            const u = m / (m < 0 ? 3 : 5),
              v = (m + 1) / (m < 0 ? 3 : 5);
            const col = tint(random() < 0.36 ? yellow : green, random(0.7, 1.16));
            const A = glass(u, a, sign),
              B = glass(u, b, sign),
              C = glass(v, b, sign),
              D = glass(v, a, sign);
            F([A, B, C, D], col, 'matte');
            link(A, B, 0.086, iron);
            link(A, D, 0.104, iron);
          }
        }
      link(p(0, -18.54, 6.42), p(0, 18.54, 6.42), 0.19, rgb(0x39464d), 'wood');
      mist(...p(0, -5, 6.45), 9.2, 2.7, 3.47, 0.38, [85, 117, 129]);
    }
  }
  function precinct() {
    // A gatehouse with two crenellated bulwarks. The upper course is
    // deliberately visible above the hall from the rookery.
    const p = wallPlane(0, -144, PI / 2);
    for (const s of signs) {
      turret(13 * s, -144, 7.51, 38.44, 0, 0.32);
      const q = wallPlane(13 * s, -144, PI / 2);
      for (let i = -1; i <= 1; i++) casement(q, i * 1.23, 7.63, 34.49, 0.62, 1.86, i === 0 ? 0.81 : 0, false);
    }
    t.wall([-16, -144], [16, -144], 0, 32.81, 8, granite);
    archRing(p, 0, 4.04, 13.2, 5.61, 1.15, 0.88, ashlar, 'stone', 27);
    for (const s of signs) link(p(6.11 * s, 4.44, 0), p(6.11 * s, 4.44, 13.2), 1.11, granite, 'stone');
    for (let j = -1; j <= 1; j++) casement(p, j * 2.44, 4.11, 27.41, 0.84, 3.19, j !== 0 ? 0.76 : 0, false);
    // A line of service buildings follows the western curve. The heights,
    // ridge axes and chimneys are staggered to break the repeating skyline.
    const wood = rgb(0x242a34);
    for (const [x, y, a, l, w, h] of [
      [-44, -55, 0.05, 30, 11, 12.33],
      [-49, -27, 1.36, 23, 11, 10.06],
      [-68, -54, 1.17, 34, 11, 12.19],
      [-46, -77, -0.32, 22, 10, 8.74],
      [-24, -78, 0.33, 19, 10, 10.51],
      [-72, -83, 0.03, 25, 10, 8.64],
      [-85, -29, 0.91, 18, 8, 7.51],
      [-38, 77, 1.34, 21, 11, 14.18],
      [-18, 93, 0.25, 17, 9, 10.83],
      [-51, 101, -0.46, 19, 11, 15.93],
      [-7, 107, -0.91, 23, 10, 8.72],
    ]) {
      t.house(x, y, 0, l, w, h, a, granite, slate, {
        lit: 0.17,
        hip: random(0.33, 1.27),
        timber: true,
        pitch: w * 0.67,
      });
      const p = P(x, y, h, a);
      for (let i = 0; i < l / 1.26; i++) {
        const u = i * 1.26 - l / 2;
        for (const s of signs)
          link(p(u, s * (w * 0.5 - 0.11), -0.73), p(u, s * (w * 0.5 + 0.35), -0.12), 0.21, wood);
      }
      flue(p, -l * 0.31, 0, w * 0.66, 0.53, 1.59);
    }
    // A small gate into the walled grove, with a brush of steam beyond.
    t.wall([25.1, 34.32], [26.54, 63.89], 0, 5.57, 1.29, granite, false);
    t.wall([25.1, 34.32], [91.02, 31.12], 0, 5.56, 1.29, rock, false);
    for (const y of [41.83, 47.42]) drum(25.11, y, 0.01, 1.14, 6.77, granite, 0.94, 'stone', 17);
    t.arch([25.02, 41.83], [25.18, 47.42], 0.03, 6.56, 1.42, ashlar, { rise: 2.41 });
    for (let j = 0; j < 14; j++) {
      const y = 42.42 + j * 0.34;
      link([24.11, y, 0.12], [24.11, y, 6.61 - 0.47 * (1 - cos(0.43 * j))], 0.096, iron);
    }
    for (const z of [1.01, 2.21, 4.22]) link([24.09, 42.23, z], [24.09, 47.14, z], 0.14, iron);
    lamp(23.94, 41.83, 5.84, 1.06);
    mist(31.13, 52, 2.07, 12.12, 8.8, 4.54, 0.46, [114, 131, 144]);
    // Similar timberwork caps the opposing stables. The gate avoids the
    // planks of the gallery and opens into the gap between hall and steps.
    for (const x of [-27, 30]) {
      const p = wallPlane(x, -21, x < 0 ? 0 : PI);
      t.house(x, -21, 0, 20, 11, 8.45, PI / 2, granite, wood, { timber: true, lit: 0.31 });
      for (let i = -2; i <= 2; i++) {
        dormer(p, i * 3.47, 4.26, 9.33, 1.55, 1.61, i === 1 ? 0.71 : 0);
        link(p(i * 3.47, 5.66, 0.08), p(i * 3.47, 5.66, 8.49), 0.25, pine);
      }
      flue(p, -4.75, 0, 14.37, 0.68, 2.19);
    }
  }

  // A single broad, white-barked weirwood spreading over a black pool.
  // The bole is seen between dark sentinels. An independent set of twisting
  // limbs grows underneath the fine terminal shoots of the common tree model.
  function heartTree(x, y) {
    const white = rgb(0x9ca5af),
      blood = rgb(0x722331),
      faded = rgb(0x945054);
    const base = P(x, y, 0.08, -2.083);
    const shape = (rows, c, n = 13) =>
      surface(([u, v, z, r], a) => base(u + r * cos(a), v + r * sin(a), z), rows, n, c, 'ash');
    const bole = [
      [0, 0, 0, 2.13],
      [0.23, -0.24, 2.52, 1.58],
      [0.07, -0.31, 5.21, 1.37],
      [-0.35, -0.18, 7.61, 1.46],
      [-0.57, 0.22, 9.76, 1.37],
      [0.13, 0, 11.61, 1.51],
      [0, 0, 15.2, 0.86],
      [0.48, 0.61, 20.43, 0.41],
      [0.76, 1.13, 24.49, 0.14],
    ];
    shape(bole, white, 21);
    for (let i = 0; i < 11; i++) {
      const a = (i * turn) / 11;
      shape(
        bole.map(([u, v, z, r]) => [
          u + 0.941 * r * cos(a + 0.074 * z),
          v + 0.941 * r * sin(a + 0.074 * z),
          z,
          0.147 * r,
        ]),
        tint(white, random(0.74, 1.13)),
        7,
      );
    }
    const add = (p, b, k) => p.map((u, j) => u + b[j] * k);
    const leaf = (tip, u, k) => {
      for (let j = 0; j < k; j++) {
        const a = j * 2.39,
          b = random(-1.72, 1.75);
        const r = u * random(0.51, 1.42),
          q = add(tip, [r * cos(a), r * sin(a), 0.69 * b * u], 1);
        const width = random(0.067, 0.37);
        const U = [cos(a), sin(a), 0.13 * sin(3 * b)],
          V = [-0.67 * sin(a), 0.67 * cos(a), 0.65 * cos(4 * b)];
        const c = tint(j % 9 === 1 ? faded : blood, random(0.62, 1.32));
        F(
          [
            base(...add(q, U, -width)),
            base(...add(q, V, -width)),
            base(...add(q, U, width)),
            base(...add(q, V, width)),
          ],
          c,
          'leaf',
        );
      }
    };
    function fork(origin, az, len, w, k) {
      const mid = add(origin, [cos(az), sin(az), random(0.61, 1.38)], len * 0.46);
      const b = az + random(-0.54, 0.59);
      const end = add(mid, [cos(b), sin(b), random(0.48, 1.3)], len * 0.54);
      shape(
        [
          [...origin, w],
          [...mid, w * 0.68],
          [...end, w * 0.33],
        ],
        tint(white, random(0.74, 1.01)),
        k > 1 ? 9 : 5,
      );
      if (k === 0) {
        leaf(end, len * 0.73, 37);
        return;
      }
      for (const s of signs) fork(end, b + s * random(0.24, 1.35), len * random(0.52, 0.79), w * 0.48, k - 1);
    }
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39,
        h = 10.72 + 0.93 * i;
      fork([0, 0, h], a, random(4.23, 7.84), random(0.38, 0.87), 4);
    }
    // A few of the low roots disappear into the water. Three diffuse
    // ellipses catch the sky along the far bank.
    for (let i = 0; i < 8; i++) {
      const a = (i * turn) / 8;
      shape(
        [
          [5.12 * cos(a), 4.63 * sin(a), 0.21, 0.26],
          [1.84 * cos(a), 2.29 * sin(a), 1.04, 0.73],
          [0.78 * cos(a), 1.04 * sin(a), 3.68, 0.7],
        ],
        white,
        7,
      );
    }
    for (const s of signs) {
      ell(base, 1.27, 0.41 * s, 4.91, 0.121, 0.19, 0.16, rock, 8, 'ash');
      link(base(1.37, 0.3 * s, 4.76), base(1.43, 0.37 * s, 4.02), 0.044, blood, 'wood');
      link(base(1.32, 0.08 * s, 5.05), base(1.24, 0.75 * s, 5.28), 0.188, white, 'ash');
    }
    ell(base, 1.46, 0, 3.8, 0.087, 0.33, 0.124, rock, 9, 'ash');
    mist(x, y - 4, 1.43, 11.97, 6.42, 3.55, 0.38, [97, 125, 146]);
  }

  return { belfry, heartTree, precinct, glass, library, yard, rookeryBalcony, turret, hall, oldWard, crossing };
};

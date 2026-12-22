// Dragonstone shares one set of buildings across the lookout panoramas
// and the film. The north rim of the Stone Drum is the origin. See README.
'use strict';
const { PI, sin, cos, hypot, atan2, abs, sqrt, max, min, floor, ceil } = Math;
const turn = 2 * PI;
const sides = [-1, 1];
const sea = [-29.5, 58.4, 66.1],
  wind = [34.1, 56.7, 66.65];
const ledge = [-33.3, 68.6],
  yard = [0, -74];
const looks = {
  dragonstone: { eye: 65, pose: [-4, 9, 65] },
  castleyard: { eye: 32.7, at: yard, pose: [-8, 20, 68] },
  cressen: { eye: 55.5, at: ledge, pose: [0, 9, 80] },
};
function fortress(t, view, vessel) {
  const { F, eye, rgb, tint, rnd, plane, box, drum, point, link, dome, glow, pool, sight, local, arch } = t;
  const carving = require('./carving.cjs')(t);
  const balcony = require('./stone-drum-balcony.cjs');
  const {
    frame,
    loft,
    ell,
    scale,
    path,
    serpent,
    grotesque,
    head,
    lancet,
    strip,
    mix,
    sum,
    delta,
    unit,
    axes: { X, Y, Z },
    stone: { core, bone, lip, slate, shade, shadow, skin, ivory, honed },
  } = carving;
  const filming = !!t.cinema;
  const near = view === 'dragonstone';
  const plinth = rgb(0x171d28),
    rock = rgb(0x141923);
  const flame = rgb(0xffb354);
  const straight = (x, y, z) => [x, y, z];
  // Heavy paired planks with straps, wrought hooks and separate ring pulls.
  // Coordinates run across the opening, up, and out from the wall.
  function doors(p, w, h, red = false, scale = 1) {
    const timber = red ? rgb(0x671e22) : rgb(0x241921),
      ring = rgb(0x594637),
      black = rgb(0x15151e);
    const tip = (x) => h * (1 - 0.37 * (abs(x) / w) ** 1.66);
    const line = (a, b, r, c, kind = 'wood') => link(p(...a), p(...b), r, c, kind);
    const panel = (a, b, d) =>
      F(
        [p(a, 0, d), p(b, 0, d), p(b, tip(b), d), p(a, tip(a), d)],
        tint(timber, 0.93 + 0.13 * cos(a * 8.7)),
        'wood',
      );
    const n = w > 2 ? 12 : 6;
    for (const s of sides) {
      for (let j = 0; j < n; j++) {
        const a = (s * w * (j + 0.023)) / n,
          b = (s * w * (j + 0.979)) / n;
        panel(a, b, 0.055 * scale);
        line([a, 0, 0.065 * scale], [a, tip(a), 0.065 * scale], w * 0.009, shade);
        if (j === 0 || j === n - 1) line([a, 0, 0.084 * scale], [a, tip(a), 0.084 * scale], w * 0.036, black);
      }
      for (const y of [0.084, 0.213, 0.594, 0.716]) {
        const v = y * h,
          start = y > 0.65 ? 0.74 : 0.977;
        const depth = 0.114 * scale;
        line([s * start * w, v, depth], [s * 0.121 * w, v, depth], w * 0.045, black, 'fused');
        for (const d of sides) {
          const bend = (k) => p(s * w * (0.096 + 0.42 * k * k), v + d * w * (0.132 * sin(k * PI * 0.72)), depth);
          loft(
            straight,
            Array.from({ length: 14 }, (_, j) => [...bend(j / 13), (0.035 - (0.028 * j) / 13) * w]),
            core,
            7,
            1,
          );
        }
        for (let j = 1; j <= 6; j++) {
          const u = 0.149 + j * 0.116;
          if (u > start) continue;
          ell(p, s * w * u, v, depth + w * 0.026, w * 0.015, w * 0.015, w * 0.01, ring, 6, 5);
        }
      }
      const u = s * 0.214 * w,
        v = 0.413 * h,
        depth = 0.123 * scale;
      const stud = (a, b, r, c) =>
        ell(p, u + a * w, v + b * w, depth, 0.073 * w * r, 0.09 * w * r, 0.034 * w * r, c, 11, 8);
      stud(0, 0, 1.3, black);
      stud(0, -0.061, 0.96, ring);
      const q = Array.from({ length: 27 }, (_, j) => [
        ...p(
          u + 0.107 * w * cos((j * turn) / 26),
          v - 0.155 * w + 0.119 * w * sin((j * turn) / 26),
          depth + 0.036 * w,
        ),
        0.018 * w,
      ]);
      loft(straight, q, ring, 8, 1);
    }
  }
  // The access door is set between the flanking openings on the inner
  // face of Sea Dragon Tower, tucked below the gular plates.
  function balconyDoor(x, top) {
    const p = (u, v, d) => [x + u, 63.26 - 0.16 * u + d, top + 0.035 + v];
    const q = (u, v, d) => p(u, v, d - 0.025);
    const grey = rgb(0x222432);
    for (const s of sides) {
      const shape = (d, u, r = 0) => {
        if (u <= 0) return p(s * (0.953 + r), 0, d);
        const t = (u - 0.046) / 0.954;
        return p(s * (0.953 + r) * (1 - t ** 1.63), 2.22 + 1.23 * t + r * 0.87, d);
      };
      for (let j = 0; j < 20; j++) {
        const u = j / 20,
          v = (j + 1) / 20;
        F(
          [shape(-3.78, u, 0.41), shape(-3.78, v, 0.41), shape(0.09, v, 0.41), shape(0.09, u, 0.41)],
          slate,
          'fused',
        );
        F([shape(-0.07, u), shape(-0.07, v), shape(0.08, v, 0.47), shape(0.08, u, 0.47)], grey, 'fused');
        F([shape(-0.064, u), shape(-0.064, v), p(0, 1.6, -0.064)], shade, 'fused');
      }
      for (const [d, r, k, c] of [
        [0.078, 0.04, 0.063, bone],
        [0.046, 0.134, 0.045, lip],
        [0.11, 0.29, 0.12, slate],
        [0.134, 0.41, 0.068, bone],
      ]) {
        const arr = Array.from({ length: 22 }, (_, j) => [...shape(d, j / 21, r), k]);
        loft(straight, arr, c, 12, 1);
      }
      const root = frame(p(1.37 * s, 0.33, -0.19), PI * 0.5);
      loft(
        root,
        [
          [-2.85, 0, 2.01, 0.31],
          [-1.28, 0, 1.61, 0.71],
          [-0.23, 0, 0.3, 0.49],
          [0.01, 0, -0.23, 0.69],
        ],
        slate,
        11,
        4,
      );
      const z = 2.28;
      ell(p, s * 1.35, z, -0.107, 0.194, 0.38, 0.27, core, 9, 7);
      const stay = s * 1.359;
      link(p(stay, z - 0.29, 0.12), p(stay, z, 0.38), 0.052, shade);
      const loc = p(stay, z - 0.14, 0.39);
      box(...loc, 0.213, 0.24, 0.347, rgb(0xffc071), 'fire', -0.16);
      for (const h of [-0.045, 0.33]) {
        box(...p(stay, z - 0.14 + h, 0.39), 0.304, 0.314, 0.043, shade, 'fused', -0.16);
      }
      for (const a of sides)
        for (const d of sides)
          link(
            p(stay + 0.102 * a, z - 0.14, 0.39 + 0.119 * d),
            p(stay + 0.102 * a, z + 0.21, 0.39 + 0.119 * d),
            0.026,
            shade,
          );
      glow(...p(stay, z, 0.45), 1.24, 0.42);
      pool(...p(stay, z, 0.73), 3.38, 0.22);
    }
    doors(q, 0.963, 3.37, false, 0.72);
    for (const s of sides) {
      const f = frame(p(1.37 * s, -0.04, 0.03), -0.16);
      for (const [z, r, h, k] of [
        [-0.31, 0.82, 0.39, 0.82],
        [0.08, 0.82, 0.07, 0.87],
        [0.15, 0.84, 0.15, 0.62],
        [0.3, 0.62, 0.066, 0.67],
        [0.35, 0.67, 0.18, 0.46],
      ])
        drum(...f(0, 0, z), r, h, slate, k, 'fused', 14);
    }
    for (let j = 0; j < 2; j++)
      box(
        ...p(0, -0.056 + 0.031 * j, 0.33 - 0.21 * j),
        2.85 - 0.24 * j,
        1.17 - 0.38 * j,
        0.07,
        core,
        'fused',
        -0.16,
      );
  }
  // Wing vanes and folded towers. Each lancet sits between a pair of arched ribs.
  // Both sides of the curving membrane have relief. The wing thickens toward the ground.
  function wing(a, b, sill, rise, curl = 1, base = 30, width = 4.4) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      L = hypot(dx, dy);
    const p = local(a[0], a[1], atan2(dy, dx));
    const top = (u) => sill + rise * (0.21 * u + 0.79 * u ** 3.8) - 0.14 * rise * sin(PI * u);
    const depth = (u, v) => width * (0.72 - 0.55 * v + 0.13 * cos(u * PI)) + 1.01 * (1 - v);
    const g = (u, v, side, off = 0) =>
      p(
        u * L + v ** 3 * curl * L * 0.12,
        side * (depth(u, v) + off) + sin(PI * u) * L * 0.077 * curl,
        base + (top(u) - base) * v,
      );
    const N = 48;
    for (let i = 0; i < N; i++) {
      const a = i / N,
        b = (i + 1) / N;
      for (const s of sides)
        for (let k = 0; k < 8; k++) {
          const j = k / 8,
            m = (k + 1) / 8;
          F([g(a, j, s), g(b, j, s), g(b, m, s), g(a, m, s)], core, 'fused');
        }
      F([g(a, 1, -1), g(b, 1, -1), g(b, 1, 1), g(a, 1, 1)], slate, 'fused');
    }
    for (const u of [0, 1])
      for (let i = 0; i < 8; i++) {
        const a = i / 8,
          b = (i + 1) / 8;
        F([g(u, a, -1), g(u, b, -1), g(u, b, 1), g(u, a, 1)], slate, 'fused');
      }
    const bays = max(2, roundSafe(L / 7.6));
    function roundSafe(v) {
      return floor(v + 0.5);
    }
    const pts = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
    for (const side of sides) {
      const rib = (list, c = slate) => loft((x, y, z) => [x, y, z], list, c, 7, 1);
      for (const h of [1, 0.963, 0.923])
        rib(
          pts(43, (u) => [...g(u, h, side, 0.029), h === 1 ? 0.39 : h === 0.963 ? 0.22 : 0.11]),
          h === 0.963 ? bone : slate,
        );
      for (let j = 0; j <= bays; j++) {
        const u = j / bays;
        const v = 1 - abs(sin(u * PI)) * 0.16;
        const arc = (f, off) => g(u + (1 - f) ** 3 * (j === 0 ? 0 : -0.126), f * v, side, off);
        rib(
          pts(17, (f) => [...arc(f, 0.19), 1.32 * (1 - f) ** 2 + 0.38]),
          slate,
        );
        rib(
          pts(17, (f) => [...arc(f, 1.34 * (1 - f) ** 2 + 0.51), 0.31 * (1 - f) + 0.097]),
          bone,
        );
        if (j === bays) continue;
        // A high, pointed recess in each web of the wing.
        const m = (j + 0.5) / bays,
          h = top(m) - base;
        const draw = (u, v, d) => g(m + u / L, v / h + 0.15, side, d + 0.13);
        lancet(draw, min(2.13, (L / bays) * 0.32), h * 0.52, (j + side * 2) % 4 === 0 ? 0.34 : 0);
        for (const sign of sides) {
          const z = 1 - 0.094 - 0.21 * sin(((j + 1) * PI) / (bays + 1)) ** 2;
          rib(
            pts(19, (f) => [
              ...g(m + sign * (0.44 / bays) * (1 - f ** 3.3), f * z, side, 0.19),
              0.54 - 0.337 * f,
            ]),
            slate,
          );
        }
      }
    }
    // The wrist is a solid spur. Flat crescent bands run down the long edge.
    const tip = frame(g(1, 1, 1, -depth(1, 1)), atan2(dy, dx), 1);
    loft(
      tip,
      [
        [0, 0, base - top(1), 3.7, 3.1],
        [-0.14 * curl * L, -0.08, -rise * 0.98, 3.8, 3.1],
        [-0.11 * curl * L, 0, -rise * 0.44, 2.1, 2.37],
        [0, 0, -rise * 0.13, 1.46, 1.21],
        [0.69 * curl, 0.04, 0.47, 0.86, 0.75],
        [2.19 * curl, 0.07, 3.75, 0.038, 0.019],
      ],
      bone,
      14,
      4,
      Z,
    );
    for (let j = 1; j <= 6; j++) {
      const q = frame(g(0.33 + 0.092 * j, 1, 1, 0.05), atan2(dy, dx), 1);
      loft(
        q,
        [
          [0, 0, -0.6, 0.6],
          [0.26, 0, 0.4, 0.32],
          [0.36 + j * 0.07, 0, 0.83 + j * 0.16, 0.01],
        ],
        slate,
        7,
        3,
      );
    }
  }
  // The wall walk is guarded by separate beasts in place of square merlons.
  function walk(a, b, height, w = 3.9, interval = 2.84, large = 1, ground = 29.8) {
    const ang = atan2(b[1] - a[1], b[0] - a[0]),
      p = local(a[0], a[1], ang);
    const length = hypot(b[1] - a[1], b[0] - a[0]),
      n = ceil(length / interval);
    box(...p(length * 0.5, 0, ground), length + 0.52, w, height - ground, core, 'fused', ang);
    for (const s of sides) {
      const edge = w * 0.5 * s;
      for (const [z, d, r, c] of [
        [-0.87, 0.04, 0.5, skin],
        [-0.49, 0.12, 0.19, bone],
        [0.07, -0.19, 0.43, slate],
      ]) {
        box(...p(length * 0.5, edge + d * s, height + z), length + 0.12, 0.63, r, c, 'fused', ang);
      }
    }
    for (let i = 0; i < n; i++) {
      const x = (length * (i + 0.54)) / n,
        type = (i + floor(length * 4)) % 11;
      const h = large * (1.9 + 0.38 * sin(i * 1.6) + 0.25 * cos(3.55 * i));
      grotesque(p(x, -w * 0.46, height + 0.34), ang - 1.6 + 0.49 * cos(i * 3), h, type, i % 9 === 4 ? 1 : 0);
      if (i % 3 === 0) {
        const q = frame(p(x, w * 0.51, height), ang, 1);
        loft(
          q,
          [
            [0, 2.4, ground - height, 1.16],
            [0, 0.52, -4.2, 0.72],
            [0, 0, -0.41, 0.4],
          ],
          bone,
          7,
          5,
        );
        if (i % 6 === 0) {
          const lamp = q(0, 0.82, -1.62);
          glow(...lamp, 2.47, 0.35);
          pool(...lamp, 7, 0.38);
          ell(q, 0, 0.77, -1.62, 0.12, 0.12, 0.28, flame, 5, 4);
        }
      }
    }
  }
  function crestBridge(A, B, z, n = 8) {
    const dx = B[0] - A[0],
      dy = B[1] - A[1],
      d = hypot(dx, dy),
      ang = atan2(dy, dx);
    const p = local(A[0], A[1], ang);
    arch(A, B, 31, z - 31, 5.6, core, { rise: z - 31.7, leg: 2.1, n: 54 });
    for (const s of sides) {
      const y = s * 2.35;
      box(...p(d / 2, y, z + 0.25), d, 0.55, 0.98, core, 'fused', ang);
      for (let j = 0; j <= n; j++) {
        const x = (d * j) / n,
          f = frame(p(x, y, z), ang);
        loft(
          f,
          [
            [0, 0, 0.58, 0.72],
            [0, 0, 1.42, 0.43],
            [0, 0, 4, 0.32],
            [0, 0, 5.23, 0.56],
          ],
          slate,
          10,
          3,
          Z,
        );
        if (j !== n)
          arch(p(x, y, 0), p(x + d / n, y, 0), z + 2.42, 3.79, 0.61, bone, {
            rise: 2.55,
            peak: true,
            n: 14,
            skip: true,
          });
        if (j > 0 && j < n) {
          grotesque(
            p(x, y + s * 0.09, z + 6.42),
            ang + (s * PI) / 2 - 0.37,
            2.38 + (j % 3) * 0.43,
            j + (s + 1),
            j < 4 ? 2 : 1,
          );
          if (j % 2 === 1) {
            t.brazier(...p(x, y + s * 0.62, z + 1.81), 0.84);
          }
        }
      }
      const v = Array.from({ length: 35 }, (_, i) => [...p((i * d) / 34, s * 2.72, z + 6.53), 0.24]);
      loft((...p) => p, v, lip, 8, 1);
    }
    for (const side of sides) {
      const q = side * 3.09;
      F([p(0, q, z + 6.15), p(d, q, z + 6.15), p(d, 0, z + 7.36), p(0, 0, z + 7.36)], skin, 'fused');
      for (let j = 0; j < 36; j++) {
        const x = (j * d) / 36;
        link(p(x, q, z + 6.14), p(x, 0, z + 7.38), 0.088, slate, 'fused');
      }
    }
  }
  // Sea Dragon Tower looks out over the bay. Its mate gives the Windwyrm
  // a very different outline. The two crowns leave open sky to due north.
  // Stretch carved surfaces between the high, swept wing tips and the
  // shoulders. The leading edge is one descending S curve. Deep-running
  // ribs divide the membrane into pointed bays like the game courtyard.
  function flight(s, start, shoulder, elbow, depth, count = 4) {
    const f = (...p) => p;
    function cubic(a, b, c, d, u) {
      return mix(mix(mix(a, b, u), mix(b, c, u), u), mix(mix(b, c, u), mix(c, d, u), u), u);
    }
    function at(u, v, d = 0) {
      const tip = mix(start, elbow, 0.53),
        centre = mix(start, shoulder, 0.62);
      const join = mix(shoulder, elbow, 0.12);
      const head = cubic(
        start,
        [tip[0] - s * 1.1, tip[1], tip[2] - 4.2],
        [centre[0] - s * 2.7, centre[1], elbow[2] - 1.22],
        shoulder,
        u,
      );
      const foot = mix(elbow, join, u);
      foot[2] = elbow[2] - depth - u * 3.1;
      const t = sin(PI * v);
      const A = mix(head, foot, v);
      A[0] += s * t * (1.71 + u * 0.36);
      A[1] -= t * 1.72 + d + sin(PI * u) * 0.85;
      return A;
    }
    const stripCount = 32;
    for (let j = 0; j < stripCount; j++)
      for (let i = 0; i < 16; i++) {
        const u = j / stripCount,
          h = (j + 1) / stripCount,
          v = i / 16,
          w = (i + 1) / 16;
        F([at(u, v), at(h, v), at(h, w), at(u, w)], skin, 'fused');
      }
    function mould(curve, ink, r, d) {
      const rows = Array.from({ length: 34 }, (_, n) => [...curve(n / 33, d), r * (1 - (n * 0.36) / 33)]);
      loft(f, rows, ink, 9, 1);
    }
    for (const [v, r, c] of [
      [0, 0.39, bone],
      [0.046, 0.23, slate],
      [0.083, 0.112, lip],
    ]) {
      mould((u, d) => at(u, v, d), c, r, 0.21);
    }
    for (let j = 0; j <= count; j++) {
      const u = j / count;
      const curve = (x, d) => at(u * (0.19 + 0.81 * x ** 0.62), x, d);
      mould(curve, bone, 0.38, 0.16);
      mould(curve, slate, 0.21, 0.48);
      for (const sign of sides) mould((v, d) => sum(curve(v, d), [0.47 * sign, 0, 0]), slate, 0.106, 0.23);
      if (j === 0) continue;
      for (const sign of sides) {
        const curve = (x, d) => at((j - 0.5 + sign * 0.41 * (1 - x ** 3.8)) / count, 0.94 - 0.49 * x, d);
        mould(curve, bone, 0.17, 0.13);
      }
    }
    for (let j = 0; j < 3; j++) {
      const p = at(0.075 + 0.071 * j, 0, 0);
      loft(
        f,
        [
          [...sum(p, [-0.04 * s, 0, -0.28]), 0.59],
          [...sum(p, [-0.53 * s, 0, 0.33]), 0.42],
          [...sum(p, [-1.24 * s, 0, 1.56 - 0.19 * j]), 0.025],
        ],
        slate,
        8,
        3,
      );
    }
  }
  function northernCourt() {
    if (filming) box(0, 30, 30, 193, 101, 1, rock, 'fused');
    serpent(sea, 0.443, 30, 1.98, { pitch: -0.073, open: 0.065, lights: true, crest: 0.68 });
    serpent(wind, PI - 0.53, 30, 2.1, { pitch: 0.49, open: 0.72, lights: true, crest: 0.89 });
    wing([-33, 53], [-46, 46], 51, 25, -0.6);
    wing([-31, 54], [-16, 64], 48, 11, 0.4, 30, 4.2);
    wing([40, 50], [51, 46], 53, 29, -0.5);
    wing([38, 53], [22, 65], 47, 12, 0.5, 30, 3.8);
    flight(-1, [-45.8, 46.6, 76.4], [-31.4, 51.8, 60.9], [-46.2, 45.4, 55.8], 22, 4);
    flight(1, [50.6, 46.4, 82.4], [36.77, 51.6, 59.86], [50.42, 46.31, 55.8], 23, 4);
    for (const [x, y, z, rot] of [
      [-45.93, 45.93, 71.8, -1.47],
      [51.57, 46.38, 76.7, -1.6],
      [-15.46, 63.5, 53.35, -1.78],
      [22.56, 65.27, 54.88, -1.31],
    ]) {
      const p = frame([x, y, z], rot);
      // Cluster of tapering stone ribs embedded in the tall, outer vanes.
      for (let j = -4; j <= 4; j++) {
        const a = j * 0.318;
        const line = [
          [3.72 * cos(a), 3.51 * sin(a), -27, 0.46],
          [3.02 * cos(a), 3.05 * sin(a), -18, 0.33],
          [2.25 * cos(a), 2.72 * sin(a), -9, 0.31],
          [1.32 * cos(a), 1.31 * sin(a), -0.4, 0.26],
          [-0.31, -0.17, 4.52, 0.012],
        ];
        loft(p, line, j % 2 ? slate : bone, 7, 5);
      }
    }
    crestBridge([-8, -1], [-33, 53], 46.7, 9);
    // The top gallery ends in a parapet just below the rookery windows.
    const [x, y] = ledge,
      top = 53.84;
    const ledgestone = frame([x, y, top]);
    if (!filming) balconyDoor(x, top);
    box(x, y - 5.22, top - 3.68, 8.24, 10.72, 3.68, skin, 'fused');
    for (const s of sides) {
      const rail = (a) => ledgestone(4.01 * s, -a, 0.37);
      link(rail(0), rail(8.63), 0.56, slate, 'fused', 0.84);
      link(rail(0), ledgestone(5.04 * s, 0, 0.37), 0.59, core, 'fused', 0.83);
      link(ledgestone(4.01 * s, -8.63, 0.82), ledgestone(4.01 * s, 0, 0.82), 0.74, bone, 'fused', 0.21);
      link(ledgestone(4.01 * s, 0, 0.82), ledgestone(5.04 * s, 0, 0.82), 0.74, bone, 'fused', 0.21);
      loft(
        ledgestone,
        [
          [4 * s, -12, -29, 1.56],
          [4 * s, -11, -17, 1.31],
          [4 * s, -9, -11, 0.92],
          [4 * s, -3.93, -3, 0.96],
          [4 * s, 0, -1.62, 0.92],
        ],
        bone,
        10,
        5,
      );
    }
    for (const [z, r, d] of [
      [-2.16, 4.26, 0.62],
      [-1.67, 4.78, 0.76],
      [-1.09, 4.97, 0.94],
      [-0.21, 5.17, 0.23],
    ])
      drum(x, y, z + top, r, d, slate, r + 0.38, 'fused', 40);
    // Sweep one coping around the balcony. The inner face rounds into
    // the floor, then swells beneath each guardian and opens into a
    // shoulder. There are no joints between sections of the curve.
    const coping = [
      [4.39, -0.07], [4.48, 0.034], [4.61, 0.083], [4.71, 0.19],
      [4.756, 0.33], [4.77, 0.59], [4.75, 0.68], [4.71, 0.73],
      [4.681, 0.755], [4.665, 0.816], [4.676, 0.87], [4.723, 0.905],
      [4.84, 0.919], [5.26, 0.919], [5.37, 0.893], [5.41, 0.835],
      [5.394, 0.748], [5.323, 0.67], [5.31, 0.11], [5.43, -0.07],
    ];
    const arc = (u) => {
      const a = u * PI;
      const rise = Math.exp(-(((min(a, PI - a) - 0.539) / 0.216) ** 2));
      return coping.map(([r, z]) => {
        const radius = r + (r - 5.04) * 0.71 * rise;
        return ledgestone(radius * cos(a), radius * sin(a), z * (1 + 0.32 * rise));
      });
    };
    let section = arc(0);
    for (let j = 1; j <= 126; j++) {
      const next = arc(j / 126);
      for (let i = 1; i < section.length; i++) {
        const stone = i < 5 ? skin : i < 9 ? core : i < 16 ? bone : slate;
        F([section[i - 1], section[i], next[i], next[i - 1]], stone, 'fused');
      }
      section = next;
    }
    for (const s of sides) {
      const u = x + s * 3.93;
      const haunch = frame([u, y + 2.35, top], PI / 2 + s * 1.14);
      loft(
        haunch,
        [
          [-0.08, 0, -0.11, 1.61, 1.45],
          [-0.07, 0, 0.048, 1.31, 1.19],
          [0.06, 0, 0.171, 1.19, 1.08],
          [0.17, 0, 0.242, 1.05, 0.95],
          [0.034, 0, 0.289, 0.96, 0.89],
          [-0.07, 0, 0.42, 0.81, 0.78],
          [-0.16, 0, 0.88, 0.64, 0.66],
        ],
        slate,
        46,
        4,
        Z,
      );
      // Hellhound to the west and wyvern to the east. Twelve feet apiece.
      grotesque(
        [u, y + 2.35, top + 0.26],
        PI / 2 + s * 1.14,
        (3.6576 * 4.5) / (s < 0 ? 5.74 : 6.14),
        s < 0 ? 1 : 0,
        2,
      );
      t.brazier(x + s * 4.47, y - 0.75, top, 0.97);
    }
    // Near the Stone Drum the projecting heads on the inner wall reach
    // almost to the sill. The camera rises past them into the open sky.
    const short = frame([-21, 6.14, 55.38], 0.34, 1);
    loft(
      short,
      [
        [-2, 0, -34, 5.31, 4.85],
        [-1, 0, -19, 4.77, 3.97],
        [-1, 0, -6, 3.68, 3.15],
        [-0.53, 0, -2.36, 2.87, 2.6],
        [0, 0, -0.38, 2.72, 2.36],
        [0, 0, 0.1, 2.69, 2.32],
      ],
      skin,
      24,
      3,
      Z,
    );
    for (let i = 0; i < 10; i++) {
      const a = (i * turn) / 10;
      loft(
        short,
        [
          [-1 + cos(a) * 4.91, sin(a) * 4.15, -19, 0.71],
          [-1 + cos(a) * 3.76, sin(a) * 3.21, -6, 0.43],
          [cos(a) * 2.65, sin(a) * 2.34, -0.16, 0.19],
        ],
        bone,
        8,
        4,
      );
    }
    for (const [h, r, c] of [
      [-1.89, 3, slate],
      [-1.73, 3.13, bone],
      [-0.79, 3.26, slate],
      [-0.41, 3.49, bone],
    ]) {
      drum(...short(0, 0, h), r, 0.22, c, r + 0.06, 'fused', 18);
    }
    grotesque(short(0.32, -0.34, 0), 0.38, 5.62, 3, 2);
    t.brazier(...short(2.69, -1.34, -3.38), 1.3);
    walk([-26, -13], [-12.6, 10], 58.86, 3.1, 3.3, 1.18);
    walk([14.91, 17], [31, -11], 53, 3.4, 3.4, 1.22);
    serpent([24.7, 13, 59.42], PI - 0.38, 32, 0.95, { open: 0.42, ram: true, crest: 0.31, detail: 1 });
    // The wall beyond the inner court carries sculpted guardians of
    // different sizes. The nightfire is directly below the open window.
    walk([-23, 65], [34, 65], 46.76, 3.82, 2.84, 1.17);
    for (let j = -4; j <= 4; j++) {
      const x = j * 4.33;
      lancet((u, v, d) => [x + u, 63.02 - d, 33 + v], 1.22, 8.94, j === -1 ? 0.34 : j === 3 ? 0.6 : 0);
      if (j % 2 === 1) {
        const brace = frame([x - 1.84, 63.26, 41.44], -PI / 2);
        loft(
          brace,
          [
            [-0.51, 0, -1.47, 0.65],
            [0.24, 0, -0.96, 0.52],
            [1.11, 0, -0.23, 0.37],
            [1.51, 0, 0.54, 0.24],
          ],
          bone,
          10,
          3,
        );
        for (const s of sides)
          loft(
            brace,
            [
              [0.68, 0, -0.42, 0.35],
              [1.53, 0.39 * s, 0.13, 0.21],
              [1.88, 0.5 * s, 0.61, 0.12],
              [1.62, 0.45 * s, 1.04, 0.02],
            ],
            lip,
            8,
            2,
          );
        t.brazier(x - 1.84, 61.89, 41.28, 1.15);
        glow(x - 1.84, 61.78, 42.85, 4.2, 0.53);
        t.mist(x - 1.84, 61.89, 43.04, 7.44, 1.86, 3.79, 0.32, [146, 101, 77]);
      }
    }
    walk([-29, 34], [32, 34], 42.21, 3.9, 3.38, 1.51);
    for (const s of sides) {
      const x = s * 18.6;
      grotesque([x, 32.8, 42.57], s < 0 ? -0.41 : PI + 0.72, 4.46, s === 1 ? 2 : 1, 1);
      t.brazier(x - s * 3.8, 31.4, 42.71, 1.77);
      t.mist(x - s * 3.8, 31.4, 44.82, 8.2, 1.54, 4.4, 0.28, [114, 88, 68]);
    }
    t.brazier(1, 20, 31, 4.79);
    t.mist(1, 20, 38, 24, 3.15, 8.24, 0.37, [141, 94, 63]);
    t.mist(-3, 24, 33, 27, 6.6, 12.53, 0.38, [106, 86, 76]);
    t.mist(-21, 32, 41, 22, 6.5, 9.23, 0.36, [119, 103, 92]);
    t.mist(19, 31, 40, 17, 5.6, 11.3, 0.46, [134, 93, 76]);
    // Only the quiet anchorage to the east has ships. The water directly
    // beneath the north star is empty in Davos VI.
    if (!filming) {
      // The ships lie off the eastern shore, beyond the wing and inside
      // the elbow of the mountain. A mast carries a single amber riding light.
      const boats = [
        [53, 442, 41],
        [58, 574, 32],
        [61, 392, 46],
        [65, 532, 24],
        [55, 330, 32],
        [60, 645, 43],
        [68, 398, 27],
        [63, 725, 36],
      ];
      for (const [a, d, n] of boats) {
        const x = d * sin((a * PI) / 180),
          y = d * cos((a * PI) / 180),
          r = rnd(1.71, 2.46),
          k = n / 30;
        vessel(t, x, y, r, n, false);
        const u = x + 1.8 * k * cos(r),
          v = y + 1.8 * k * sin(r);
        box(u, v, 19.7 * k, 0.55 * k, 0.55 * k, 0.81 * k, rgb(0xffc971), 'fire');
        glow(u, v, 20 * k, 5.6 * k, 1.66);
      }
    }
  }
  // Looking north through a splayed opening of the round Painted Table
  // chamber. The raised masonry rolls catch reflected light from the hearth.
  function northWindow() {
    const width = 3.12,
      sill = balcony.level - 0.12,
      spring = 66.11,
      peak = 69.02;
    const stone = rgb(0x282731);
    const p = (s, u, y, r = 0) => {
      const x = width + r + 0.16 * (y + 1.68);
      if (u < 0) return [s * x, y, spring + u * 5.2];
      return [s * x * (1 - u * u), y, spring + (peak - spring + r) * (0.27 * u * u + 0.73 * u)];
    };
    for (const s of sides) {
      const rows = [
        [-1.88, 0.89],
        [-1.74, 0.5],
        [-1.51, 0.49],
        [-1.41, 0.2],
        [-1.14, 0.11],
        [-0.83, 0.07],
        [-0.28, 0.036],
        [0.25, 0],
      ];
      for (let i = -1; i < 32; i++) {
        const a = i / 32,
          b = (i + 1) / 32;
        const u = i < 0 ? -1 : a;
        for (let j = 1; j < rows.length; j++) {
          const v = (k) => p(s, u, ...rows[k]),
            w = (k) => p(s, b, ...rows[k]);
          F([v(j - 1), v(j), w(j), w(j - 1)], j % 2 ? stone : core, 'fused');
        }
        const outer = (u, d, y) => [
          s * (width + d) * (1 - max(u, 0) ** 3),
          y,
          u < 0 ? spring + u * 5.2 : spring + u * 10,
        ];
        for (const y of [-1.88, 0.25]) {
          const r = y === 0.25 ? 0 : 0.89;
          F([p(s, u, y, r), p(s, b, y, r), outer(b, 8, y), outer(u, 8, y)], stone, 'fused');
        }
      }
      for (const [y, r, d] of [
        [-1.94, 0.76, 0.14],
        [-1.74, 0.65, 0.081],
        [-1.59, 0.41, 0.13],
        [-1.66, 0.35, 0.056],
        [-1.32, 0.19, 0.099],
        [-0.28, 0.09, 0.08],
      ]) {
        const line = Array.from({ length: 34 }, (_, i) => [...p(s, i === 0 ? -1 : (i - 1) / 32, y, r), d]);
        loft((x, y, z) => [x, y, z], line, bone, 12, 1);
      }
      for (let j = 0; j < 20; j++) {
        const u = j / 20;
        link(p(s, u, -1.89, 0.71), p(s, u, -1.91, 3.8), 0.044, shade, 'fused');
      }
      const drape = (i, j) => {
        const x = 3.91 + 0.14 * i - 0.47 * cos(j * PI) + 0.17 * sin(i * 1.14 + j * 3) + 0.036 * sin(j * 6);
        const y = -2.71 + 0.3 * cos(i * 1.14 + j * 2.7) + 0.043 * sin(j * 18 + i);
        return [s * x, y, 63 + 7.61 * j - 0.3 * cos(i * 0.1)];
      };
      for (let i = 0; i < 36; i++)
        for (let j = 0; j < 36; j++) {
          F(
            [drape(i, j / 36), drape(i + 1, j / 36), drape(i + 1, (j + 1) / 36), drape(i, (j + 1) / 36)],
            rgb(0x351b21),
            'cloth',
          );
        }
      pool(s * 4.15, -3.61, 64.12, 3.4, 0.74);
    }
    for (const [h, w, r, c] of [
      [-0.85, 2.1, 0.89, stone],
      [-0.16, 2.49, 0.18, slate],
      [0, 2.62, 0.12, core],
    ]) {
      box(0, -0.96, sill + h, 17, w, r, c, 'fused');
    }
    box(0, -0.6, 58.4, 18, 3.2, balcony.level - 58.44, core, 'fused');
  }
  function terrain() {
    const basalt = t.rgb(0x141923),
      obsidian = t.rgb(0x0d1523),
      ash = t.rgb(0x212635);
    plane(0, rgb(0x263e59), 'water');
    drum(0, 0, -1, 167, 28, obsidian, 118, 'ash', 31);
    drum(0, 0, 26, 118, 5, basalt, 107, 'stone', 17);
    t.mist(693, -302, 395, 179, 73, 137, 0.71, [77, 79, 95]);
    t.mist(648, -285, 387, 149, 43, 118, 0.57, [84, 86, 99]);
    for (let i = 0; i < 460; i++) {
      const a = rnd(0, turn),
        r = rnd(96, 182),
        h = rnd(3, 34) * Math.max(0.16, 1 - (r - 125) / 63);
      t.ball(...point(0, 0, h * 0.36, r, a), rnd(4, 17), h * 0.59, tint(basalt, rnd(0.82, 1.66)), 'ash', 5);
    }
    // A deeply eroded summit, with two shoulders and brittle gullies.
    // The azimuth of a ridge wanders as it falls, and broad bedding planes
    // cut across the slope. The sill never looks down into an open cone.
    const X = 693,
      Y = -302;
    function shoulder(a, u) {
      const g = a + 0.121 * sin(3 * a + 5 * u) + 0.033 * sin(6 * a - 13 * u);
      const core = 1 - u,
        width = (1 - u ** 0.78) * 611 + 49;
      const ribs =
        sin(9 * g) + 0.56 * sin(17 * g + 4 * u) + 0.42 * cos(31 * g + 7 * u) + 0.17 * sin(79 * g - 11 * u);
      const fall = abs(sin(g * 14 + cos(3 * g + 3 * u))) ** 0.68;
      const slope = Math.pow(max(0, sin(u * PI)), 0.56);
      const cracks = sin(62 * g - 8 * u) * sin(67 * g + 19 * u) + 0.45 * sin(g * 122 + 27 * u);
      const radius = width * (1 + 0.037 * ribs + 0.089 * sin(6 * a + u) + 0.007 * cracks);
      const ridge =
        41 * sin(3 * g + 3 * u) + 26 * cos(4 * g + 7 * u) + 21 * sin(9 * g - 4 * u) + 11 * sin(26 * g + 8 * u);
      const ruffle = (0.24 + 0.76 * slope) * (ridge - 16 + 31 * fall);
      const rim = 18 * sin(5 * a) + 12 * sin(13 * a) + 6 * sin(27 * a) + 9 * cos(47 * a) + 2 * cos(93 * a);
      const lip = u > 0.88 ? ((u - 0.88) / 0.12) ** 2 : 0;
      const terracing = 4.5 * sin(76 * u + 6 * sin(6 * a) + 0.01 * ridge) + 2 * cos(154 * u + 13 * a);
      return [
        X + radius * cos(a) + 114 * core * sin(2.1 * u),
        Y + 0.869 * radius * sin(a) + 31 * sin(3.2 * u),
        -22 + u ** 1.67 * 438 + ruffle + lip * rim + (6.2 * cracks + 22 * ribs) * slope + terracing,
      ];
    }
    const slices = 510,
      steps = 96;
    let prev = null;
    for (let i = 0; i <= steps; i++) {
      const row = Array.from({ length: slices }, (_, j) => {
        const u = (i + (i === 0 || i === steps ? 0 : 0.26 * sin(17 * i + j * 6.163))) / steps;
        return shoulder((turn * (j + (i % 2 ? 0.5 : 0))) / slices, u);
      });
      if (prev)
        for (let j = 0; j < slices; j++) {
          const k = (j + 1) % slices;
          const c = tint(ash, 0.91 + 0.11 * sin(7 * j + 2 * i));
          F([prev[j], prev[k], row[j]], c, 'ash');
          F([prev[k], row[k], row[j]], c, 'ash');
        }
      prev = row;
    }
    for (let j = 0; j < slices; j++) F([prev[j], prev[(j + 1) % slices], [X, Y, 342]], obsidian, 'ash');
    for (let j = 0; j < 7; j++) {
      const x = X + 24 * cos(1.4 * j),
        y = Y + 27 * sin(1.46 * j);
      t.mist(x, y, 388 + 6 * j, 108 + 18 * j, 29 + 6 * j, 161 + 11 * j, 0.44, [98, 86, 87]);
    }
  }
  // The reverse angle through the yard follows the Blood of Dragons
  // Castle Yard and Castle Gates studies, seen from just inside the south gate.
  function southernCourt() {
    const base = 31,
      top = 70.75;
    const dark = t.rgb(0x151e2c);
    const hard = t.rgb(0x252f3d),
      black = t.rgb(0x11151e),
      rim = t.rgb(0x3c4653);
    const globe = (x, y, z) => [x, y, z];
    const center = -16.6,
      radius = 16.48;
    function hearth(p, yaw, n = 1) {
      const f = frame(p, yaw, n);
      loft(
        f,
        [
          [-0.48, 0, -1.23, 0.26],
          [0.31, 0, -0.8, 0.4],
          [0.88, 0, -0.1, 0.19],
          [1, 0, 0.04, 0.18],
        ],
        slate,
        8,
        2,
      );
      for (const s of [-1, 0, 1]) {
        loft(
          f,
          [
            [0.68, 0, -0.24, 0.15],
            [1.38, s * 0.24, 0.12, 0.116],
            [1.56, s * 0.26, 0.48, 0.082],
            [1.47, s * 0.27, 0.73, 0.01],
          ],
          bone,
          6,
          3,
        );
      }
      t.brazier(...f(1.08, 0, -0.31), n * 0.9);
    }
    function stoneDrum() {
      // Round, compact and comparatively plain. Only the projecting hall
      // below takes the form of a dragon.
      if (near) {
        require('./painted-table.cjs')(t, carving);
        return;
      }
      drum(0, center, 30, radius + 1.64, top - 30, core, radius, 'fused', 128);
      for (const [z, r, h, s] of [
        [31, 18.42, 0.97, 18.06],
        [32, 18.23, 0.44, 18.08],
        [66.16, 16.81, 0.32, 16.99],
        [66.54, 16.94, 0.18, 16.81],
        [70.54, 16.7, 0.3, 16.71],
      ]) {
        drum(0, center, z, r, h, slate, s, 'fused', 128);
      }
      for (const [z, n, w, h] of [
        [45.74, 24, 0.98, 3.8],
        [58.97, 24, 1.32, 4.76],
        [67.42, 54, 0.43, 1.71],
      ]) {
        for (let j = 0; j < n; j++) {
          let a = (turn * j) / n;
          // Leave space on the north face for the high splayed opening,
          // its surround, and the supports under the balcony.
          if (view === 'cressen' && z > 58) {
            const offset = a - PI / 2;
            if (abs(offset) < 0.21) continue;
            if (abs(offset) < 0.31) a += Math.sign(offset) * (z < 63 ? 0.042 : 0.018);
          }
          const portal = (u, v, d) => {
            const r = radius + (1.64 * (top - z - v)) / (top - 30) + d + 0.046;
            return point(0, center, z + v, r, a + u / r);
          };
          const lit = (j * 31 + z * 2.7) % 7;
          lancet(
            portal,
            w,
            h,
            (lit > 5.72 && z !== 45.74) || (j === n * 0.75 && z === 58.97) ? 0.24 + 0.44 * (lit % 1) : 0,
            n === 24,
          );
        }
      }
      for (let j = 0; j < 54; j++) {
        const a = (turn * (j + 0.5)) / 54;
        box(...point(0, center, top - 0.24, 16.33, a), 0.86, 1.12, 1.38, core, 'fused', a);
        box(...point(0, center, top + 1.08, 16.33, a), 1.03, 1.18, 0.19, slate, 'fused', a);
      }
    }
    function hall() {
      // The entrance projects from the south face of the Drum. Red doors
      // between the teeth. Sculpted lower wings wrap round the hall roof.
      const front = (x, h, d) => [x, -36.74 - d, 32.21 + h];
      for (let j = 0; j < 8; j++) {
        box(0, -37.4 - j * 0.51, 30.96, 10.94 + j * 0.38, 1.89, 1.59 - 0.19 * j, core, 'stone');
      }
      box(0, -31.74, 31, 16.59, 9.73, 9.8, core, 'fused');
      for (const s of sides) {
        wing([s * 7.9, -34], [s * 14.75, -19], 42.1, 7.59, 0.18, 31, 3);
        serpent([s * 8.83, -35.16, 48.66], s === 1 ? -0.89 : PI + 0.89, 31, 0.94, {
          pitch: 0.37,
          open: 0.72,
          crest: 0.39,
          base: 3.34,
          detail: 2,
        });
        hearth([s * 5.91, -38.27, 34.41], -PI / 2, 1.4);
        if (view === 'castleyard') t.keyPool(s * 5.91, -40.42, 36.03, 12.41, 0.63);
        wing([s * 11.01, -32], [s * 29, -42], 42.6, 14.77, 0.41, 30, 4);
        for (let j = 0; j < 3; j++) {
          const d = s * (1 + j * 0.29);
          const q = [
            [11.2 * d, -46, 30.18, 0.7],
            [8.93 * d, -39, 33.05, 1.48],
            [7.09 * d, -35.44, 36.16, 0.94],
            [6.82 * d, -33.16, 41.45, 0.49],
            [7.27 * d, -34.09, 45.68, 0.083],
          ];
          loft(globe, q, j === 1 ? bone : slate, 10, 5);
        }
      }
      // A low stone dragon on its belly. Its flared jaws are the arch
      // itself. Narrow, slanting nares flank the high point of the arch.
      const snout = frame([0, -34.42, 41.28], -PI / 2, 1.05, -0.03);
      loft(
        snout,
        [
          [-4.12, 0, 1.67, 7.37, 3.8],
          [-1.28, 0, 1.72, 7.29, 2.77],
          [1.32, 0, 1.61, 6.53, 2.16],
          [3.58, 0, 0.98, 4.78, 1.84],
          [4.19, 0, 0.68, 3.52, 1.61],
          [4.97, 0, 0.16, 2.22, 1.33],
          [5.46, 0, -0.17, 0.77, 0.94],
          [5.86, 0, -0.9, 0.05, 0.18],
        ],
        core,
        31,
        5,
        X,
      );
      loft(
        snout,
        [
          [-4.74, 0, 4, 0.91],
          [-1.7, 0, 4.99, 0.84],
          [1.01, 0, 4.27, 0.77],
          [3.99, 0, 2.51, 0.49],
          [5.63, 0, 0.36, 0.19],
          [5.78, 0, -0.79, 0.019],
        ],
        bone,
        16,
        5,
      );
      for (const s of sides) {
        const q = (x, y, z) => snout(x, y * s, z);
        loft(
          q,
          [
            [5.14, 1.3, -0.24, 0.24],
            [3.46, 3.37, 1.04, 0.74],
            [1.07, 5.17, 2.44, 0.78],
            [-1.53, 6.12, 3.58, 0.81],
            [-3.61, 7.16, 6.57, 0.026],
          ],
          bone,
          14,
          4,
        );
        loft(
          q,
          [
            [4.81, 1.18, 0.41, 0.37],
            [4.38, 1.89, 1.54, 0.236],
            [4.72, 2.08, 2.43, 0.017],
          ],
          slate,
          12,
          4,
        );
        loft(
          q,
          [
            [5.12, 1.45, 0.25, 0.13],
            [4.73, 2.24, 0.64, 0.26],
            [4.27, 3.02, 1.04, 0.076],
          ],
          shade,
          12,
          4,
        );
        for (let i = 0; i < 4; i++) {
          const d = i * 0.56;
          loft(
            q,
            [
              [-2, 5.68 - d, 3.44 + 0.51 * d, 0.47],
              [0.81, 4.63 - d, 3.45 + 0.2 * d, 0.38],
              [3.41, 2.74 - d, 1.97 + 0.16 * d, 0.21],
              [5.41, 1.09 - 0.49 * d, 0.08, 0.019],
            ],
            slate,
            10,
            5,
          );
        }
        for (const v of [0, 0.83, 1.54]) {
          loft(
            q,
            [
              [4.86, 0.18, -0.21 + v, 0.38],
              [4.02, 2.71, -0.86 + v * 0.78, 0.58],
              [3.54, 4.41 + v * 0.46, -2.61 + v * 0.59, 0.87],
              [2.41, 4.74 + v * 0.71, -5.22, 0.69],
              [2.67, 4.87 + v * 0.82, -8.66, 0.97],
            ],
            v === 0.83 ? slate : bone,
            13,
            4,
          );
        }
      }

      // The entrance dragon's eyes are tucked beneath a flared, swept
      // eyebrow. The arch is the bite line, with fangs tapering inwards.
      for (const s of sides) {
        const q = (x, y, z) => snout(x, s * y, z);
        const line = (nodes, col = bone, n = 13) => loft(q, nodes, col, n, 4);
        line(
          [
            [5.07, 1.52, 1.18, 0.08],
            [4.12, 2.52, 2.2, 0.39],
            [3.56, 3.54, 2.65, 0.53],
            [3.08, 4.52, 2.97, 0.59],
            [2.46, 5.32, 3.11, 0.48],
            [1.26, 6.32, 3.59, 0.47],
            [-0.04, 7.23, 4.79, 0.04],
          ],
          slate,
        );
        line(
          [
            [4.96, 1.81, 1.29, 0.047],
            [4.32, 2.75, 2.08, 0.219],
            [3.8, 3.36, 2.36, 0.18],
            [3.21, 4.67, 2.87, 0.169],
            [2.45, 5.55, 3.02, 0.198],
            [0.48, 6.98, 4.22, 0.027],
          ],
          lip,
        );
        line(
          [
            [4.29, 2.81, 1.74, 0.026],
            [3.97, 3.42, 1.49, 0.195],
            [3.71, 4.26, 1.66, 0.28],
            [3.09, 5.26, 2.02, 0.32],
            [1.07, 6.89, 2.41, 0.03],
          ],
          bone,
        );
        const orb = (x, y, z) => q(4.09 + x - 0.428 * y, 3.99 + y, 2.14 + z + 0.331 * y);
        ell(orb, 0, 0, 0, 0.261, 1.102, 0.367, shadow, 24, 13);
        ell(orb, 0.151, -0.047, 0.042, 0.187, 0.401, 0.259, honed, 30, 18);
        ell(orb, 0.331, -0.138, 0.03, 0.046, 0.078, 0.221, shade, 13, 9);
        for (let j = 0; j < 4; j++) {
          const l = j * 0.42;
          line(
            [
              [4.77 - l * 0.16, 2.23 + l, 1.09 - 0.76 * l, 0.027],
              [4.24, 3.27 + l, 0.88 - 0.87 * l, 0.18],
              [3.55, 4.84 + l, 1.11 - 0.58 * l, 0.19],
              [2.96, 6.19 + l, 2.08 - 0.34 * l, 0.03],
            ],
            j % 2 ? bone : slate,
          );
        }
        line(
          [
            [4.97, 0.08, -0.28, 0.19],
            [4.63, 1.21, -0.74, 0.31],
            [4.41, 2.42, -1.34, 0.42],
            [4.08, 3.32, -2.14, 0.36],
            [3.83, 3.98, -3.65, 0.39],
            [4.36, 4.43, -6.27, 0.086],
          ],
          bone,
          16,
        );
        for (let j = 0; j < 7; j++) {
          const u = j / 6,
            y = 0.35 + 3.06 * u,
            z = -0.35 - 2.37 * u ** 1.49;
          const x = 4.88 - 0.94 * u;
          const len = j === 6 ? 3.29 : j === 2 ? 1.06 : 0.48 + 0.298 * cos(j * 2.15);
          const r = j === 6 ? 0.47 : 0.19 + 0.044 * sin(j * 2.72);
          line(
            [
              [x, y, z + 0.137, r],
              [x + 0.038, y, z - 0.013, r],
              [x - 0.083, y - 0.01, z - 0.47 * len, r * 0.612],
              [x - 0.39, y - 0.074, z - len, 0.011],
            ],
            ivory,
            11,
          );
        }
        // The last joints of each forefoot fold over the steps.
        for (let j = 0; j < 3; j++) {
          const x = s * (10.3 + 2.03 * j),
            y = -44.16 + 0.63 * j;
          const knuckle = frame([x, y, 31], -PI / 2 + s * (0.17 + 0.12 * j), 0.94);
          loft(
            knuckle,
            [
              [-8.37, -s * 1.14, 3.17, 0.54, 1.21],
              [-4.82, -s * 0.54, 1.48, 1.59, 1.44],
              [-1.22, 0, 0.73, 1.44, 0.95],
              [0.42, 0.03, 0.64, 1.23, 0.84],
              [1.29, -s * 0.14, 0.38, 0.91, 0.62],
            ],
            slate,
            16,
            5,
            X,
          );
          loft(
            knuckle,
            [
              [0.28, 0, 0.62, 0.68],
              [1.16, -s * 0.24, 0.65, 0.76],
              [1.88, -s * 0.42, 0.49, 0.59],
              [2.83, -s * 0.54, 0.11, 0.31],
              [3.23, -s * 0.69, 0.046, 0.018],
            ],
            bone,
            15,
            4,
            X,
          );
          for (let a = 0; a < 3; a++) {
            const d = a * 0.67;
            loft(
              knuckle,
              [
                [-1.42 - d, -1.22, 0.61, 0.094],
                [-0.68 - d, -0.69, 1.42 + 0.183 * d, 0.16],
                [-0.39 - d, 0, 1.56 + 0.31 * d, 0.151],
                [-0.68 - d, 0.69, 1.42 + 0.183 * d, 0.16],
                [-1.42 - d, 1.22, 0.61, 0.094],
              ],
              bone,
              7,
              3,
            );
          }
        }
      }
      const gate = (u, v, d) => front(u, v, d + 0.07);
      lancet(gate, 6.48, 7.91, 0, false, false, true);
      doors((x, h, d) => front(x, 0.14 + h, 0.58 + d), 3.12, 7.62, true, 1.18);
    }
    function sidewall(s) {
      const x = s * 28.3;
      const a = frame([x, -57, 0], s === -1 ? 0 : PI);
      const flank = (y, z, d = 0) => [x - s * d, y, z];
      const mouth = s < 0;
      for (let i = 0; i < 6; i++) {
        const y = -87 + 10.3 * i;
        if (mouth && (i === 2 || i === 3)) continue;
        box(...flank(y + 5.15, 30), 7.7, 10.36, 20.44, skin, 'fused');
        const pane = (u, v, d) => flank(y + u + 4.96, 34 + v, d + 3.99);
        lancet(pane, 1.63, 9.33, (i + 2 * s) % 3 === 0 ? 0.34 : 0);
        for (const side of sides) {
          const q = [
            [y + 5.15 + side * 4.44, 31, 4.41, 1.01],
            [y + 5.15 + side * 3.93, 38.55, 4.03, 0.86],
            [y + 5.15 + side * 2.88, 43, 4.22, 0.66],
            [y + 5.15 + side * 1.52, 45.21, 4.34, 0.51],
            [y + 5.15, 46.53, 4.42, 0.41],
          ];
          loft(flank, q, bone, 9, 4);
        }
        if (i % 2 === 0) hearth(flank(y + 1.04, 34.38, 4.62), s < 0 ? 0 : PI, 1.32);
        for (let j = 0; j < 3; j++) {
          grotesque(
            flank(y + 2.68 + 2.43 * j, 50.43, 3.54),
            s < 0 ? -0.3 : PI + 0.2,
            2.1 + (j % 2) * 0.65,
            i + j,
            i < 4 ? 1 : 0,
          );
        }
      }
      for (const i of [0, 1, 2, 4, 5, 6]) {
        const y = -87 + 10.3 * i;
        serpent([x - s * 4.03, y, 53.42 + 0.78 * (i % 3)], s < 0 ? 0.91 : PI - 0.91, 31, 0.73, {
          pitch: 0.12,
          open: 0.5,
          crest: 0.37,
          detail: 1,
          base: 4.7,
        });
        wing([x, y], [x + s * (5.13 + i * 0.5), y + 5.78], 48.4, 6.11 + 2 * i, 0.49, 30, 3.9);
      }
      // The walls climb into a broken forest of swept black fins.
      for (let j = 0; j < 6; j++) {
        const w = s * (35.3 + 4.1 * (j % 3)),
          y = -80 + 14.76 * j;
        const h = 57.2 + 6.84 * cos(j * 0.92) + 3.79 * j;
        const p = frame([w, y, h], s === -1 ? 0.47 : PI - 0.47);
        loft(
          p,
          [
            [0, 0, 30 - h, 6.77, 7.36],
            [0, 0.2, -12, 4.48, 4.57],
            [-0.46, 0, -4, 3.51, 3.42],
            [-1, 0, 1.67, 2.3, 1.72],
            [-2.2, -0.4, 5.97, 1.14, 0.91],
            [-4.5, -1.69, 8.35, 0.04, 0.05],
          ],
          core,
          23,
          4,
          Z,
        );
        for (let l = -3; l <= 3; l++) {
          loft(
            p,
            [
              [5.17, l * 1.34, -22, 0.64],
              [4.3, l, -12, 0.51],
              [3.1, l * 0.78, -4, 0.42],
              [0.91, l * 0.62, 1.67, 0.33],
              [-2.4, -0.17 + l * 0.32, 5.82, 0.16],
              [-4.24, -1.52, 8.2, 0.027],
            ],
            bone,
            7,
            3,
          );
        }
        lancet((u, v, d) => p(4.44 - 0.154 * v + d, u, v - 11), 1.26, 6.64, j === 4 ? 0.47 : 0);
      }
      if (mouth) {
        // A carved tail loops over the garden opening. The garden occupies
        // the space west of the portal, visible through the more northerly bay.
        const axis = (u, v, z) => [x + v, -56.13 + u, 31 + z];
        for (const s of sides) {
          for (let j = -2; j <= 2; j++) {
            const v = j * 1.06,
              r = abs(j) === 2 ? 0.33 : 0.92;
            const q = [
              [s * 10.08, v, 0, 1.86 * r],
              [s * 9.49, v, 4.86, 1.52 * r],
              [s * 8.01, v, 9.83, 1.35 * r],
              [s * 4.93, v, 14.31, 1.24 * r],
              [s * 2.1, v, 16.33, r],
              [0, v, 17.42, r],
            ];
            loft(axis, q, j % 2 ? core : bone, 12, 5);
          }
          loft(
            axis,
            [
              [s * 12.01, 2.7, 0.3, 1.44],
              [s * 9.7, 3.54, 10.2, 1.58],
              [s * 6.41, 3, 14.19, 1.24],
              [s * 1.86, 2.81, 17.77, 0.91],
              [s * 0.55, 2.82, 19.37, 0.37],
            ],
            slate,
            12,
            5,
          );
          for (let j = 0; j < 15; j++) {
            const angle = j * 0.098;
            const y = s * 9.46 * cos(angle),
              z = 5 + 11.64 * sin(angle);
            scale(
              axis,
              [y, 3.66, z],
              [y - s * sin(angle) * 1.24, 3.75, z + cos(angle) * 1.46],
              [s * cos(angle) * 0.71, 0, 0.62 * sin(angle)],
              [0, 0.33, 0],
              bone,
            );
          }
        }
        head(frame(axis(0, 2.61, 18.57), -0.23, 0.74, 0.12), { open: 0.61, detail: 2 });
        for (let j = 0; j < 7; j++)
          box(x - 3.23 - j * 0.89, -56.13, 30.96, 2, 14.36, 0.16 + j * 0.156, hard, 'stone');
        for (let i = 0; i < 24; i++) t.pine(rnd(-44, -36), rnd(-63, -34), 31, rnd(10, 21), rgb(0x0e1e21), true);
      }
    }
    function gate() {
      const g = (u, h, d) => [u, -91 + d, 31 + h];
      box(...g(0, -1, 0), 20, 6.4, 21.28, skin, 'fused');
      lancet((u, h, d) => g(u, h, d + 3.24), 8.56, 14.72, 0, false, false, true);
      doors((u, h, d) => g(u, h, d + 3.53), 4.19, 14.6, false, 1.6);
      for (const s of sides) {
        wing(g(s * 6, 0, 0), g(s * 25, 0, 3.8), 52, 11.38, 0.67, 30, 4.6);
        serpent(g(7.46 * s, 24.51, 3.02), s < 0 ? 0.19 : PI - 0.19, 31, 1.17, {
          open: 0.67,
          pitch: 0.16,
          crest: 0.6,
          base: 4.41,
        });
        hearth(g(s * 7.64, 4, 7.38), PI / 2, 1.62);
        for (let j = 0; j < 4; j++)
          grotesque(g(s * (0.87 + 2.67 * j), 20.31, 2.85), PI / 2 + s * 0.65, 2.84, j + 2, 1);
      }
    }
    stoneDrum();
    hall();
    sidewall(-1);
    sidewall(1);
    gate();
    for (let j = 0; j < 22; j++) {
      if (j === 15 || j === 16 || j === 17) continue;
      const a = (turn * j) / 22,
        b = (turn * (j + 1)) / 22;
      walk(point(0, 0, 0, 96, a), point(0, 0, 0, 96, b), 40 + 1.06 * cos(a * 3));
    }
    for (const s of sides) {
      for (let j = 0; j < 5; j++) {
        const y = -74 + 29 * j;
        wing([s * 67, y], [s * 73, y + 22], 47.2, 6.77 + 4.7 * sin(j * 1.73), 0.46);
        if (j % 2 === 1) serpent([s * 74, y, 57.4], s > 0 ? 1.26 : 2.51, 31, 1.27, { detail: 1, open: 0.49 });
      }
    }
    // Quintain and a few small pools of torch light establish the scale.
    const post = frame([-15.2, -61.1, 31], 0.23);
    drum(...post(0, 0, 0), 0.18, 3.16, hard, 0.128, 'wood', 9);
    link(post(-1.77, 0, 2.89), post(1.62, 0, 2.89), 0.17, hard, 'wood');
    loft(
      post,
      [
        [-1.41, -0.09, 2.89, 0.71, 0.71],
        [-1.41, 0.03, 2.89, 0.73, 0.73],
      ],
      dark,
      18,
      1,
      Y,
    );
    ell(post, 1.36, 0, 2.11, 0.29, 0.29, 0.46, hard);
    link(post(1.36, 0, 2.11), post(1.36, 0, 2.94), 0.07, black, 'wood');
    for (const s of sides)
      for (const d of sides) link(post(s * 0.64, d * 0.56, 0.08), post(0, 0, 1.2), 0.17, hard, 'wood');
    // A continuous black surface rises out of the island under the
    // dragon's forepaws. Subtle hollows mark the path to the red doors.
    const paving = (i, j) => {
      const x = (i - 64) * 0.46875, y = -92 + j * 0.5;
      const track = Math.exp(-(((abs(x) - 2.13) / 0.53) ** 2));
      const wear = 0.009 * sin(1.216 * x + 0.84 * y) + 0.006 * cos(y * 2.3 - x * 0.7);
      return [x, y, base + 0.042 + wear - 0.018 * track];
    };
    for (let j = 0; j < 111; j++)
      for (let i = 0; i < 128; i++) {
        F([paving(i, j), paving(i + 1, j), paving(i + 1, j + 1), paving(i, j + 1)], skin, 'fused');
      }
  }
  if (!filming) terrain();
  if (filming) northWindow();
  northernCourt();
  if (!filming) {
    southernCourt();
    if (view === 'castleyard') {
      sight('Stone Drum', 0, -16, 56, 66, 2);
      sight('Great Hall', 0, -38.22, 38.33, 46, 3);
      sight('Dragon’s Tail', -28.3, -56.13, 44, 56, 4);
      sight('Castle Gates', 0, -91, 43, 78, 0);
    } else if (view === 'cressen') {
      sight('Hellhound', ledge[0] - 3.03, ledge[1] + 2.6, 56.42, 68, 0);
      sight('Wyvern', ledge[0] + 3.03, ledge[1] + 2.6, 56.42, 68, 0);
      sight('Bay', -22, 438, 5, 67, 13);
      sight('Stone Drum', 0, -16, 66, 57, 3);
    } else {
      sight('Sea Dragon Tower', ...sea, 36, 2);
      sight('Windwyrm', ...wind, 36, 1);
      sight('Dragonmont', 693, -302, 381, 54, -8);
      sight('Painted Table', 0, -14, 64, 33, 3);
      sight('Gallery', -22, 27, 51, 48, 2);
      sight('Anchorage', 363, 222, 6, 36, 3);
    }
  }
  if (near || view === 'cressen') balcony(t, carving, view === 'cressen');
}
module.exports = (vessel) =>
  Object.fromEntries(
    Object.entries(looks).map(([key, v]) => [
      key,
      {
        ...v,
        seed: 722,
        colors: { distant: [38, 49, 66], near: [14, 24, 36] },
        light: 63,
        fog: 713,
        haze: [47, 61, 83],
        ridges: [(s) => 3.16 * max(0, s + 0.19), (s) => 1.5 * max(0, s + 0.06), 0.07],
        bare: true,
        ocean: [-11, 49, 150],
        build: (t) => fortress(t, key, vessel),
      },
    ]),
  );

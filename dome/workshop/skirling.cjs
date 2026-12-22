'use strict';
// A Clash of Kings, Jon VI. The line of sight from the approach is imagined.
// A distant broken crest, a second line of ribs and the nearer walls overlap
// around a ravine. Only the fire gives the watchers away. Distances in metres.
module.exports = function skirling(t) {
  const { F, rgb, rnd, tint, sight, link, glow, keyPool, mist } = t;
  const { sin, cos, tan, abs, sqrt, min, max, hypot, exp, floor, PI } = Math;
  const R = PI / 180,
    eye = 122;
  const cold = rgb(0x263344),
    face = rgb(0x18202d),
    ice = rgb(0x7d9bb8),
    pale = rgb(0xb9cbd5);
  const clamp = (f) => max(0, min(1, f));
  const polar = (a, r, h) => [r * sin(a * R), r * cos(a * R), h];
  const offset = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z];
  // Continuous noise so a cornice breaks into ever finer flakes across the seam.
  const hash = (i) => {
    i = Math.imul(i ^ (i >>> 16), 0x7feb352d);
    i = Math.imul(i ^ (i >>> 15), 0x846ca68b);
    return ((i ^ (i >>> 16)) >>> 0) / 2147483648 - 1;
  };
  const n = (a, freq, seed = 0) => {
    const x = (((a + 720) % 360) * freq) / 360,
      lo = floor(x);
    return hash(lo + seed) * (1 - (x - lo)) + hash(((lo + 1) % freq) + seed) * (x - lo);
  };
  const fBm = (a, seed, f = 32) =>
    n(a, f, seed) +
    0.5 * n(a, 2 * f, seed + 7) +
    0.33 * n(a, 4 * f, seed - 51) +
    0.21 * n(a, 8 * f, seed + 411) +
    0.12 * n(a, 16 * f, seed + 17) +
    0.058 * n(a, 32 * f, seed + 88) +
    0.027 * n(a, 64 * f, seed - 11);
  const profile = (keys) => (a) => {
    a = (a + 360) % 360;
    let j = 1;
    while (keys[j][0] < a) j++;
    const [start, u] = keys[j - 1],
      [end, v] = keys[j];
    return u + ((v - u) * (a - start)) / (end - start);
  };
  // The saddle in the south opens down the length of the pass.
  const crest = profile([
    [0, 17],
    [12, 21],
    [15, 26],
    [28, 14],
    [42, 22],
    [63, 7],
    [82, 24],
    [90, 19],
    [96, 25],
    [108, 11],
    [117, 18],
    [126, 14],
    [135, 23],
    [141, 15],
    [145, 17],
    [150, 10],
    [154.5, 9],
    [157, 4.7],
    [162, 1.05],
    [165, 0.6],
    [170, 2.4],
    [175, 6.6],
    [176, 5.6],
    [179, 6.9],
    [182, 9.1],
    [185, 6],
    [192, 9.3],
    [199, 16],
    [205, 24],
    [213, 15],
    [219, 20],
    [238, 30],
    [251, 11],
    [266, 16],
    [273, 11],
    [298, 20],
    [317, 12],
    [329, 21],
    [345, 12],
    [360, 17],
  ]);
  const inner = profile([
    [0, 11],
    [24, 3],
    [28, 8],
    [37, 1],
    [58, 19],
    [70, 5],
    [90, 9],
    [115, 23],
    [122, 24],
    [134, 13],
    [141, 10],
    [145, 13],
    [153, 4.5],
    [158, 1],
    [164, -2],
    [168, -1],
    [177, 2.1],
    [184, 5.5],
    [188, 4.3],
    [198, 9.8],
    [207, 17],
    [212, 24],
    [228, 10],
    [250, 6],
    [270, 4],
    [288, 10],
    [302, 24],
    [315, 8],
    [340, 2],
    [346, 6],
    [360, 11],
  ]);
  function range(profile, radius, seed, count, rows, rock, light) {
    const col = (a) => {
      const relief = clamp((profile(a) + 1) / 12);
      const h = profile(a) + (0.36 + 2.55 * relief) * fBm(a, seed, 65);
      const d = radius * (1 + 0.075 * fBm(a, seed + 5, 18) + 0.035 * fBm(a, seed + 593, 72));
      const cut = fBm(a, seed + 9, 122);
      const vein = 0.9 * n(a, 81, seed - 13) + 0.67 * n(a, 350, seed + 83);
      const top = eye + tan(R * h) * d;
      const slope = 0.1 * n(a, 27, seed + 32) + 0.06 * cut;
      const points = [];
      for (let j = 0; j <= rows; j++) {
        const v = (j === 0 || j === rows ? j : j + rnd(-0.3, 0.3)) / rows;
        const k = v * v * 0.58 + v * 0.42,
          fall = k * min(top - 0.5, d * 0.78);
        const crag = (1 - exp(-v * 15)) * (1 - v);
        const b = a + k * (4 * n(a, 17, seed + 11) + 4) + crag * 0.091 * cut;
        const z = top - fall;
        const ledge = 0.78 * sin(z * 0.49 + 0.2 * a) + 0.3 * sin(z * 1.3 - 0.52 * a) + 0.5 * vein;
        const fluting = n(b + v, 231, seed + 53) * 0.024 + cut * 0.037 + vein * 0.008;
        const r =
          d - fall * (0.56 + slope + 0.24 * v) + d * crag * (fluting + 0.005 * ledge + rnd(-0.003, 0.003));
        const snow =
          0.26 +
          0.32 * vein +
          0.17 * ledge +
          0.25 * cut +
          0.08 * n(b, 941, seed + 17) +
          0.58 * (1 - clamp(v * 6));
        points.push({ p: polar(b, r, z), snow, light: 0.8 + 0.16 * vein + 0.09 * cut + 0.09 * ledge });
      }
      return points;
    };
    function triangle(a, b, c, j) {
      const v = a.p,
        u = b.p,
        w = c.p;
      const dx = u[0] - v[0],
        dy = u[1] - v[1],
        dz = u[2] - v[2];
      const ex = w[0] - v[0],
        ey = w[1] - v[1],
        ez = w[2] - v[2];
      const z = abs(dx * ey - dy * ex),
        up = z / (hypot(dy * ez - dz * ey, dz * ex - dx * ez, z) || 1);
      const s = (a.snow + b.snow + c.snow) / 3 + 0.58 * up - (0.7 * j) / rows;
      const frost = s > 0.81 && up > 0.22;
      F(
        [v, u, w],
        frost ? light : rock,
        frost ? 'snow' : 'matte',
        max(0.34, (a.light + b.light + c.light) / 3) * rnd(0.92, 1.055),
      );
    }
    const start = col(0);
    let last = start;
    for (let i = 1; i <= count; i++) {
      const next = i === count ? start : col((360 * i) / count);
      for (let j = 0; j < rows; j++) {
        triangle(last[j], next[j], last[j + 1], j);
        triangle(last[j + 1], next[j], next[j + 1], j);
      }
      last = next;
    }
  }
  range(crest, 493, 3009, 3120, 37, rgb(0x3e516b), pale);
  range(inner, 224, 9113, 2400, 40, cold, ice);
  // Long blades breaking out of the faces. Each one has its own joints,
  // slanted upper surface and occasional sliver of wind-packed snow.
  function shard(x, y, z, w, d, h, angle, colour, frost = 0) {
    const c = cos(angle),
      s = sin(angle),
      count = 6,
      top = [],
      foot = [];
    const slope = rnd(-0.35, 0.35),
      lean = rnd(-0.23, 0.23),
      off = rnd(-0.18, 0.18),
      cut = rnd(0.26, 0.87);
    for (let k = 0; k < count; k++) {
      const a = (PI * 2 * k) / count + rnd(-0.26, 0.26),
        u = cos(a) * rnd(0.79, 1.17),
        v = sin(a) * rnd(0.72, 1.2);
      const p = [x + c * w * u - s * d * v, y + s * w * u + c * d * v, z];
      foot.push(p);
      top.push([
        x + c * w * (u * cut + lean) - s * d * (v * cut + off),
        y + s * w * (u * cut + lean) + c * d * (v * cut + off),
        z + h * (1 + 0.1 * u + v * slope + rnd(-0.085, 0.085)),
      ]);
    }
    if (w > 0.26 && hypot(x, y) < 98) {
      // Ragged bedding planes continue through the lip. A common horizontal
      // shear makes this read as a split mass rather than detached columns.
      const steps = 9;
      let lower = foot;
      for (let j = 1; j <= steps; j++) {
        const f = j / steps;
        const upper =
          j === steps
            ? top
            : foot.map((p, i) => {
                const u = top[i],
                  b = f + rnd(-0.032, 0.032),
                  r = 0.14 * sin(16 * b + x) + rnd(-0.11, 0.1);
                const bulge = sin(b * PI) * r;
                return [
                  p[0] + (u[0] - p[0]) * b + (p[0] - x) * bulge + 0.043 * w * sin(24 * f + y),
                  p[1] + (u[1] - p[1]) * b + (p[1] - y) * bulge + 0.035 * w * sin(20 * f + y),
                  p[2] + (u[2] - p[2]) * b,
                ];
              });
        const shade = rnd(0.8, 1.04);
        for (let k = 0; k < count; k++) {
          const i = (k + 1) % count;
          F([lower[k], lower[i], upper[i], upper[k]], colour, 'matte', shade * rnd(0.81, 1.18));
        }
        lower = upper;
      }
    } else
      for (let k = 0; k < count; k++) {
        const j = (k + 1) % count;
        F([foot[k], foot[j], top[j], top[k]], colour, 'matte', rnd(0.73, 1.12));
      }
    F(top, colour, 'matte', 1.14);
    if (frost > 0) {
      const cover = top.map((p) => [p[0], p[1], p[2] + frost * rnd(0.54, 1.2)]);
      F(cover, ice, 'snow', 0.84);
      for (let k = 0; k < count; k++) {
        const j = (k + 1) % count;
        F([top[k], top[j], cover[j], cover[k]], ice, 'ice', 0.72);
      }
    }
  }
  const bluff = profile([
    [0, -16],
    [11, -8],
    [27, 11],
    [45, 29],
    [50, 19],
    [56, 36],
    [63, 19],
    [84, 29],
    [96, 53],
    [113, 36],
    [126, 27],
    [135, 13],
    [141, 7],
    [148, 0],
    [159, -12],
    [166, -19],
    [178, -11],
    [186, -5],
    [190, 1],
    [196, 4],
    [207, 10],
    [222, 29],
    [236, 26],
    [251, 38],
    [258, 21],
    [274, 32],
    [291, 18],
    [314, 4],
    [327, -2],
    [341, -11],
    [352, -15],
    [360, -16],
  ]);
  range(bluff, 87, 1361, 1500, 41, rgb(0x161e2d), rgb(0x475a72));
  for (let i = 0; i < 620; i++) {
    const a = rnd(0, 360),
      r = rnd(53, 78);
    const height = eye + r * tan(R * (bluff(a) + rnd(-17, -2)));
    shard(
      ...polar(a, r, height - 14),
      rnd(0.8, 2.53),
      rnd(1.42, 3.8),
      rnd(6, 15),
      a * R,
      face,
      rnd() > 0.58 ? 0.11 : 0,
    );
  }
  // The watchfire is on the lip of a crag, above a sheer drop. The notch
  // on the near side and the ridge behind it form the windbreak.
  const A = 191.5 * R,
    U = [cos(A), -sin(A)],
    V = [sin(A), cos(A)];
  const P = (u, v, h) => [u * U[0] + (v + 46) * V[0], u * U[1] + (v + 46) * V[1], eye + 3.45 + h];
  function shelf(u, v) {
    return (
      0.025 * u +
      0.072 * v +
      0.104 * sin(u * 1.6) +
      0.047 * cos(v * 3.1) +
      0.22 * (1 - exp(-0.94 * (u * u + v * v))) +
      max(0, v - 1.6) * 0.78 +
      max(0, u - 1.8) * 0.21
    );
  }
  let prev;
  for (let i = 0; i <= 168; i++) {
    const a = (2 * PI * i) / 168,
      sn = sin(a),
      cs = cos(a),
      row = [];
    const radius = 1 + 0.088 * sin(9 * a) + 0.041 * sin(13 * a) + 0.05 * sin(17 * a);
    for (let j = 0; j <= 36; j++) {
      const r = radius * min(1, j / 14),
        f = max(0, (j - 14) / 22);
      const edge = r + f * (0.65 + 0.21 * cs) + 0.03 * sin(f * 16 + cs) * f;
      const u = 2.9 + 7.13 * cs * edge,
        v = 1.38 + 4.96 * sn * edge;
      row.push(P(u, v, shelf(u, v) - 66 * f));
      if (prev && j > 0)
        F([row[j], row[j - 1], prev[j - 1], prev[j]], j < 15 ? cold : face, 'matte', rnd(0.84, 1.08));
    }
    prev = row;
  }
  for (let i = 0; i < 234; i++) {
    const u = rnd(-3.4, 8.7),
      v = rnd(-2, 4.6);
    if (hypot(u, v) < 1) continue;
    const s = rnd(0.13, 0.74),
      rise = v > 1.3 || u > 2.66 ? rnd(0.45, 3.1) : 0.09;
    shard(
      ...P(u, v, shelf(u, v) - 0.83),
      s,
      s * 0.8,
      0.78 + rise,
      -A + rnd(-0.5, 0.5),
      face,
      rnd() < 0.42 ? s * 0.11 : 0,
    );
  }
  for (let i = 0; i < 180; i++) {
    const u = rnd(-4, 8),
      v = rnd(-3.6, -1.7),
      drop = rnd(2, 54);
    const s = rnd(0.25, 1.7);
    shard(...P(u, v - 0.07 * drop, -drop - 8), s, s * 0.8, rnd(4, 9), -A, face, rnd() > 0.75 ? 0.077 : 0);
  }
  for (let k = 0; k < 15; k++) {
    const a = (PI * k) / 7.5;
    shard(...P(0.71 * cos(a), 0.71 * sin(a), -0.19), 0.19, 0.137, 0.41, a, face);
    const u = rnd(-0.4, 0.4),
      v = rnd(-0.28, 0.22);
    link(P(u, v, 0.17), P(-u, -v, rnd(0.28, 0.64)), 0.12, rgb(0x472221), 'wood');
    F(
      [P(u - 0.11, v, 0.15), P(u + 0.085, v, 0.14), P(u - 0.23, v + 0.035, rnd(0.29, 0.83))],
      k % 3 === 0 ? rgb(0xff9a38) : rgb(0xf54b18),
      'fire',
    );
  }
  glow(...P(0, -0.05, 0.43), 3.14, 1.06, [255, 94, 32]);
  keyPool(...P(-0.12, -0.11, 0.54), 8.7, 0.67);
  mist(...P(0, 0.15, 0.45), 4.3, 0.91, 3.1, 0.38, [126, 114, 105]);
  sight('The watchfire', ...P(0, 0, 0.52), 26, 1);
  sight('The lower pass', ...polar(164, 104, 97), 54, 5);
  sight('Wind-carved peaks', ...polar(205, 395, 291), 54, -4);
  sight('The narrow way', ...polar(345, 70, 95), 65, 8);
  // Valley bottom and the small perch underfoot. A gap to the left of the
  // watchfire opens into a long view down the ice-scoured channel.
  function bed(x, y) {
    const bend = x + 0.185 * y + 6.5 * sin(y * 0.039);
    return (
      17 +
      0.03 * y +
      min(43, 0.18 * abs(bend) ** 1.17) +
      2.4 * sin(y * 0.11) * sin(x * 0.07) +
      1.4 * cos(0.09 * y)
    );
  }
  for (let i = -62; i < 62; i++)
    for (let j = -102; j < 102; j++) {
      const x = i * 2.7,
        y = j * 2.24,
        P = (u, v) => [u, v, bed(u, v)];
      const seam = abs(x + 0.185 * y + 6.5 * sin(y * 0.039));
      const snow = seam < 3.6 || rnd() > 0.53;
      F(
        [P(x, y), P(x + 2.7, y), P(x + 2.7, y + 2.24), P(x, y + 2.24)],
        snow ? ice : cold,
        snow ? 'snow' : 'matte',
        seam < 3.6 ? 0.7 : 0.4,
      );
    }
  const edge = (a) =>
    6.5 + 2.6 * cos(a * R) + 0.93 * sin(3 * a * R) + 0.31 * cos(9 * a * R) + 0.14 * sin(23 * a * R);
  const ledge = (x, y) =>
    eye -
    1.6 +
    0.044 * x -
    0.03 * y +
    0.094 * sin(1.42 * x + y * 0.65) +
    0.076 * sin(3.47 * y - 0.33 * x) +
    0.023 * sin(6.11 * y - x * 4.2);
  prev = null;
  for (let i = 0; i <= 230; i++) {
    const a = (360 * i) / 230,
      row = [];
    for (let k = 0; k <= 92; k++) {
      const b = min(k / 70, 1),
        fall = max(0, (k - 70) / 22);
      const [x, y] = polar(a, edge(a) * b + fall * (11 + 2 * sin(9 * a * R)) + 0.2 * fall * sin(2 * k), 0);
      row.push([x, y, ledge(x, y) - 110 * fall]);
      const snow = k < 71 && cos(x * 0.71 + y * 1.52) + sin(x * 1.1 - y * 0.407) + rnd(-0.19, 0.19) > 0.61;
      if (prev && k > 0)
        F(
          [row[k], row[k - 1], prev[k - 1], prev[k]],
          snow ? ice : face,
          snow ? 'snow' : 'matte',
          snow ? 0.57 : rnd(0.76, 1.08),
        );
    }
    prev = row;
  }
  for (let k = 0; k < 1960; k++) {
    const a = rnd(0, 360),
      r = edge(a) * rnd(0.17, 1),
      [x, y] = polar(a, r, 0);
    const s = rnd(0.019, 0.22) ** 1.4,
      h = s * rnd(0.47, 1.29);
    shard(x, y, ledge(x, y) - h * 0.41, s, 0.76 * s, h, rnd(0, PI), tint(cold, rnd(0.48, 1.07)));
  }
  for (let k = 0; k < 176; k++) {
    const a = rnd(0, 360),
      [x, y] = polar(a, edge(a) - rnd(-1.6, 0.6), 0);
    const buttress = max(0, cos((a - 71) * R)) ** 3 + max(0, cos((a - 267) * R)) ** 5;
    const s = rnd(0.19, 0.89),
      h = s * rnd(0.24, 1.36) + rnd(2, 7) * buttress;
    shard(x, y, ledge(x, y) - 0.86, s, s * 0.81, h + 0.54, 0.24 - a * R, face, rnd() > 0.38 ? 0.067 : 0);
    for (let j = 0; j < 7; j++) {
      const u = x + rnd(-0.61, 0.64) * s,
        v = y + rnd(-0.65, 0.61) * s,
        w = s * rnd(0.11, 0.47);
      shard(
        u,
        v,
        ledge(x, y) - 0.55,
        w,
        1.44 * w,
        0.44 + min(2.1, h) * rnd(0.4, 0.99),
        -0.41 - a * R,
        tint(cold, rnd(0.67, 0.94)),
        rnd() > 0.42 ? 0.042 : 0,
      );
    }
  }
};

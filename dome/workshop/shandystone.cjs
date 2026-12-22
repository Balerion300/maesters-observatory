'use strict';
// A modest holdfast whose water failed. The Queenmaker describes the
// flutes, triple arches, worn sculpture and half-buried mosaic court.
// The choice of water leaves and rippling bands is an interpretation.
const { sin, cos, hypot, sqrt, max, min, abs, round, PI } = Math;
const turn = 2 * PI,
  sides = [-1, 1];
const circle = (n, fn) => {
  for (let i = 0; i < n; i++) fn((i * turn) / n, i, turn / n);
};
const shift =
  (p, u, v, h = 0) =>
  (x, y, z) =>
    p(x + u, y + v, z + h);
const axial = (p, a) => (x, y, z) => p(x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z);
function field(t) {
  const { F, link, tint, rgb, local, plane, oak, sight } = t;
  const rose = rgb(0x876f7a),
    sand = rgb(0x41343e),
    cut = rgb(0xae8a8b);
  const chalk = rgb(0xb79a92),
    shade = rgb(0x59464d),
    dark = rgb(0x221f2b);
  const drift = rgb(0x52414a),
    dust = rgb(0x8b7170),
    pale = rgb(0xa68e86);
  const portico = local(-14, 15, 0.66);
  plane(0, sand, 'sand');

  // Retain every original dead tree and the branch silhouettes in the
  // tracking shot. The first draw used to occur at 651 + 3696. The rest
  // of the geometry now has its own independent sequence.
  for (let i = 0; i < 50; i++) {
    const a = t.rnd(2.6, 6.9),
      r = t.rnd(19, 80);
    oak(sin(a) * r, cos(a) * r, 0, t.rnd(3, 8.5), dark, false, true);
  }
  let seed = 0x1870a23;
  function noise(x) {
    x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
    x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  }
  const rand = (a, b) => a + (b - a) * noise(seed++);
  const ring = (p, r, z, n, off = 0) =>
    Array.from({ length: n }, (_, i) => p(r * cos(off + (i * turn) / n), r * sin(off + (i * turn) / n), z));
  function belt(a, b, c, material = 'ash', rough = 0) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      F([a[i], a[j], b[j], b[i]], c, material, rough ? rand(1 - rough, 1 + rough) : 1);
    }
  }
  function lathe(p, profile, c, n = 48, rough = 0.018, material = 'ash') {
    let previous;
    for (const [z, r, dye] of profile) {
      const section = ring(p, r, z, n);
      if (previous) belt(previous, section, dye || c, material, rough);
      previous = section;
    }
  }

  // Every block has broken corners and a worn arris. The coordinates live
  // on the parent surface, so this also builds tapered rings and arches.
  function block(p, w, d, h, c, chip = 0.12, m = 'ash') {
    const a = w * 0.5,
      b = d * 0.5,
      r = min(w, d, h) * chip;
    const k = Array.from({ length: 8 }, () => rand(0.48, 1.56) * r);
    const loop = (t, off) => [
      p(-a + off + k[0], -b + off, t),
      p(a - off - k[1], -b + off, t),
      p(a - off, -b + off + k[2], t),
      p(a - off, b - off - k[3], t),
      p(a - off - k[4], b - off, t),
      p(-a + off + k[5], b - off, t),
      p(-a + off, b - off - k[6], t),
      p(-a + off, -b + off + k[7], t),
    ];
    const a0 = loop(0, 0.61 * r),
      a1 = loop(r * 0.68, 0),
      b1 = loop(h - 0.81 * r, 0),
      b0 = loop(h, 0.75 * r);
    F(a0, c, m, 0.75);
    belt(a0, a1, c, m, 0.09);
    belt(a1, b1, c, m, 0.037);
    belt(b1, b0, c, m, 0.075);
    F(b0, c, m, 1.045);
  }
  function rubble(p, w, d, h, c) {
    const n = 7;
    const wind = rand(-0.14, 0.14),
      phase = rand(0, turn);
    const a = [],
      b = [],
      z = [];
    circle(n, (v) => {
      const u = v + phase + rand(-0.21, 0.2);
      const x = w * cos(u),
        y = d * sin(u),
        r = rand(0.77, 1.13),
        s = rand(0.48, 0.98);
      a.push(p(x * r, y * r, -0.23 * h));
      b.push(p(x * (r + 0.09), y * r, rand(0.16, 0.71) * h));
      z.push(p(x * s * 0.75 + w * wind, y * s * 0.75, h * rand(0.73, 1.06)));
    });
    belt(a, b, c, 'ash', 0.13);
    belt(b, z, c, 'ash', 0.094);
    F(z, c, 'ash', 1.08);
    F(a, c, 'ash', 0.76);
  }
  // The channels are carved into the shaft. Scour the exposed flanks
  // more deeply, carrying each break across adjacent drum courses.
  function shaft(p, low, top, r0, r1, broken = false, n = 16) {
    const phase = rand(-0.17, 0.17),
      count = max(1, round((top - low) / 0.877));
    const breakAt = (a) =>
      broken ? 0.23 * sin(a + phase) + 0.132 * cos(3 * a) + 0.091 * cos(a * 7) + 0.041 * sin(a * 13) : 0;
    for (let j = 0; j < count; j++) {
      const a = low + ((top - low) * j) / count,
        b = low + ((top - low) * (j + 1)) / count;
      const last = j === count - 1,
        dye = tint(rose, rand(0.92, 1.17));
      const layer = (u, bevel, scour = 1) => {
        const list = [];
        circle(n * 8, (t, i) => {
          const v = t + phase;
          const gouge = 0.083 * abs(sin(t * n * 0.5)) ** 0.739;
          const pop = b + (last ? breakAt(v) : 0);
          const z = a + 0.003 + u * (pop - a - 0.006);
          const erode =
            0.008 * cos(4 * v + z * 2.7) + 0.013 * sin(9 * v + z * 1.78) + 0.004 * cos(v * 27 + 0.59 * z);
          const dust = max(0, cos(14 * v + 3 * z) + 0.61 * sin(z * 9 + v * 6) - 1.16);
          const r = r0 + ((r1 - r0) * (z - low)) / (top - low) - gouge * scour - bevel + erode - 0.113 * dust;
          list.push(p(r * cos(v), r * sin(v), z));
        });
        return list;
      };
      let prev,
        lower = 0;
      for (const [u, q, s] of [
        [0, 0.042, 0.8],
        [0.043, 0.005, 1],
        [0.21, 0, 1],
        [0.56, 0, 1],
        [0.85, 0.004, 1],
        [0.954, 0.004, 0.983],
        [1, 0.036, last && broken ? 0.49 : 0.9],
      ]) {
        const row = layer(u, q, s);
        if (prev) {
          for (let k = 0; k < row.length; k++) {
            const l = (k + 1) % row.length;
            const edge = k % 8 === 0 || k % 8 === 7;
            F([prev[k], prev[l], row[l], row[k]], dye, 'ash', rand(0.93, 1.024) * (edge ? 1.147 : 0.96));
          }
          // Cracks and spalled edges cross the cylindrical surface.
          for (const pos of [8, 42, 79]) {
            const idx = (pos + j * 37) % row.length;
            const highlight = idx % 3 === 0;
            if (highlight || noise(idx + 103 * j) < 0.42) {
              const step = (z) => round(2.24 * sin(5.2 * z + 0.33 * pos) + 1.08 * z);
              const at = (z) => (idx + step(z) + row.length) % row.length;
              link(prev[at(lower)], row[at(u)], highlight ? 0.009 : 0.016, highlight ? chalk : shade, 'ash');
            }
          }
        } else F(row, shade, 'ash');
        prev = row;
        lower = u;
      }
      if (last && broken) {
        const center = p(0.03, -0.05, b - 0.112);
        for (let i = 0; i < prev.length; i++)
          F([prev[i], prev[(i + 1) % prev.length], center], cut, 'ash', rand(0.87, 1.13));
      } else F(prev, dye, 'ash');
    }
  }

  function capital(p, scour) {
    lathe(
      p,
      [
        [4.16, 0.65],
        [4.18, 0.79],
        [4.214, 0.846],
        [4.258, 0.886],
        [4.31, 0.887],
        [4.36, 0.826],
        [4.391, 0.8],
        [4.464, 0.82],
        [4.65, 0.85],
        [4.844, 0.94],
        [5.01, 1.094],
        [5.06, 1.19],
        [5.17, 1.19],
        [5.21, 1.13],
      ],
      cut,
    );
    // A row of overlapping, ribbed leaves, lower tips worn by the wind.
    for (let layer = 0; layer < 2; layer++)
      circle(16, (a, j, k) => {
        if (rand(0, 1) < scour) return;
        const q = axial(p, a + k * 0.5 * layer),
          size = rand(0.82, 1.02);
        const leaf = (u, v) => {
          const length = (layer ? 0.36 : 0.589) * size;
          const w = 0.179 * (0.26 + 0.79 * sin(v * PI) ** 0.63) * (1 - v ** 7);
          const ridge = 0.044 * (1 - abs(u)) - 0.039 * u * u;
          const d = 0.832 + 0.203 * v * v + 0.072 * layer + 0.023 * sin(PI * v) + ridge;
          return q(d, u * w, 4.427 + v * length);
        };
        for (let i = 0; i < 8; i++) {
          const w = i / 8,
            v = (i + 1) / 8;
          for (const s of sides)
            for (const u of [0, 0.5]) {
              F(
                [leaf(s * u, w), leaf(s * (u + 0.5), w), leaf(s * (u + 0.5), v), leaf(s * u, v)],
                u ? rose : chalk,
                'ash',
              );
            }
          link(leaf(0, w), leaf(0, v), 0.026, cut, 'ash');
        }
      });
    block(shift(p, 0, 0, 5.17), 2.29, 1.89, 0.224, cut, 0.16);
    block(shift(p, 0, 0, 5.375), 2.41, 1.97, 0.168, rose, 0.17);
  }
  function column(p, high = 5.56, scour = 0.1) {
    block(shift(p, 0, 0, -0.17), 2.37, 2.14, 0.77, rose, 0.13);
    block(shift(p, 0, 0, 0.549), 2.27, 2.08, 0.184, cut, 0.11);
    lathe(
      p,
      [
        [0.715, 0.99],
        [0.763, 1.085],
        [0.822, 1.089],
        [0.871, 1.057],
        [0.918, 0.942],
        [0.972, 0.915],
        [1, 0.994],
        [1.047, 0.995],
        [1.074, 0.89],
        [1.155, 0.87],
      ],
      cut,
    );
    const broken = high < 5.5;
    shaft(p, 1.125, broken ? max(1.76, high) : 4.24, 0.878, 0.762, broken);
    if (!broken) capital(p, scour);
  }

  // The inside edge of each opening is the original semicircle. Its
  // tangent to the moon at 23 seconds is deliberately left unobstructed.
  function arch(p, index) {
    const spring = 4.34;
    const P = (u, r, y) => p((3.5 + r) * cos(u), y, spring + (3.47 + r) * sin(u));
    const stones = 21;
    for (let i = 0; i < stones; i++) {
      const key = i === (stones - 1) * 0.5;
      const a = (PI * (i + 0.5)) / stones,
        w = PI / stones - 0.0016;
      const Q = (u, v, h) => P(a + u * w, h, v);
      const c = tint(i % 2 ? rose : cut, rand(0.92, 1.1));
      block(Q, 1, 1.48, key ? 1.06 : 0.86, c, 0.092);
      for (const s of sides) {
        // Three raised courses of rounded moulding run along the rim.
        for (const [r, d, h, z, col] of [
          [0.031, 0.752, 0.141, 0.112, cut],
          [0.211, 0.785, 0.066, 0.148, chalk],
          [0.707, 0.808, 0.127, 0.121, cut],
        ]) {
          const edge = (u, v, t) => P(a + u * w, r + t, s * (d + v));
          block(edge, 1, z, h, col, 0.093);
        }
        const boss = (u, r, d) => P(a + u * w, 0.447 + r, s * (0.751 + d));
        const count = key ? 8 : 4;
        if (rand(0, 1) > 0.201 || key) {
          circle(count, (b, j, k) => {
            const q = (t, v, d) => boss(t * cos(v) * 0.33, 0.183 * t * sin(v), d);
            F(
              [q(0.43, b - k / 2, 0), q(1, b, 0.048), q(0.43, b + k / 2, 0), q(0, 0, 0.113)],
              j % 2 ? cut : chalk,
              'ash',
            );
          });
        }
        if (key) {
          const v = (u, d, r) => P(a + u * w, r, s * (0.785 + d));
          block(v, 0.71, 0.24, 0.89, cut, 0.081);
          const o = shift(v, 0, 0.119, 0.44);
          circle(12, (b, j, k) => {
            const q = (u, a) => o(0.316 * u * cos(a), 0.146 - 0.084 * u, 0.237 * u * sin(a));
            F([q(0.33, b - k / 2), q(1, b), q(0.33, b + k / 2), q(0, b)], j % 2 ? chalk : rose, 'ash');
          });
        }
      }
    }
    for (let i = 0; i < 48; i++) {
      const x = (7 * i) / 48 - 3.5,
        y = x + 7 / 48;
      const Q = (u, d, h) => p(u, d, h);
      const Z = (u) => spring + sqrt(max(0, 1 - (u / 4.29) ** 2)) * 4.26;
      for (const s of sides) {
        const d = s * 0.661;
        F([Q(x, d, Z(x)), Q(y, d, Z(y)), Q(y, d, 8.846), Q(x, d, 8.846)], rose, 'stone');
      }
      F([Q(x, -0.661, 8.846), Q(y, -0.661, 8.846), Q(y, 0.661, 8.846), Q(x, 0.661, 8.846)], cut, 'ash');
    }
    // Remaining spandrels wear ghostly roundels carved as ripples.
    for (const u of sides)
      for (const v of sides) {
        const x = u * 3.06,
          z = 8.003;
        for (const r of [0.49, 0.358, 0.18]) {
          if (rand(0, 1) < 0.19) continue;
          circle(24, (a, j, k) => {
            if (rand(0, 1) < 0.09) return;
            const pt = (b) => p(x + r * cos(b), v * 0.696, z + r * sin(b));
            link(pt(a), pt(a + k), 0.076, cut, 'ash');
          });
        }
      }
    for (let j = 0; j < 9; j++) {
      const u = (j - 4) * 0.778;
      const missing = j === 1 && index === 2;
      if (!missing) block(shift(p, u, 0, 8.806), 0.772, 1.526, 0.213, tint(cut, rand(0.89, 1.05)), 0.166);
      const n = max(
        0,
        round(0.86 + 1.35 * cos(0.677 * u + index * 1.41) + rand(0.09, 2.13) + 0.58 * (index - 1)),
      );
      for (let i = 0; i < n; i++) {
        const q = axial(
          shift(p, u + rand(-0.044, 0.044), rand(-0.102, 0.08), 8.992 + 0.328 * i - (missing ? 0.172 : 0)),
          rand(-0.05, 0.05),
        );
        block(q, 0.773, rand(1.14, 1.38), 0.344, tint(rose, rand(0.81, 1.18)), 0.18);
      }
      if (n && rand(0, 1) < 0.69) {
        rubble(
          shift(p, u, rand(-0.33, 0.31), 8.968 + n * 0.328 - (missing ? 0.172 : 0)),
          rand(0.18, 0.37),
          0.31,
          rand(0.142, 0.38),
          rose,
        );
      }
    }
  }

  function fallen(x, y, a, length, diameter = 0.81) {
    const p = local(x, y, a);
    const body = (u, v, z) => p(z, u, diameter * 0.74 + v - 0.094 * z);
    shaft(body, 0, length, diameter, diameter * 0.88, true, 16);
    const col = shift(body, 0, 0, -0.197);
    lathe(
      col,
      [
        [0, diameter],
        [0.031, diameter * 1.11],
        [0.127, diameter * 1.11],
        [0.2, diameter * 0.97],
      ],
      cut,
    );
    // A solid sheared face. The split runs through the edge of the
    // collar, chips catching the moon on its projecting side.
    const facet = (k, r, d) => {
      const u = (turn * k) / 48;
      const split = 0.108 * abs(sin(u * 1.5 - 0.46)) + 0.035 * cos(u * 5) + 0.011 * sin(u * 13);
      return col(r * diameter * cos(u), r * diameter * sin(u), d + split * (r - 1));
    };
    const center = col(0.034, 0.12, -0.097);
    for (let i = 0; i < 48; i++) {
      const j = i + 1;
      const a = facet(i, 1, 0),
        b = facet(j, 1, 0);
      const c = facet(j, 0.79, -0.014),
        d = facet(i, 0.79, -0.014);
      const l = facet(i, 0.48, -0.064),
        r = facet(j, 0.48, -0.064);
      F([a, b, c, d], chalk, 'ash', 0.93 + 0.1 * sin(0.58 * i));
      F([d, c, r, l], cut, 'ash', 0.87 + 0.132 * cos(2.71 * i));
      F([l, r, center], pale, 'ash', 0.91 + 0.14 * cos(0.44 * i));
      if (i === 5 || i === 19 || i === 43) {
        link(a, d, 0.049, shade, 'ash');
        link(d, l, 0.037, shade, 'ash');
        link(l, center, 0.028, shade, 'ash');
      }
    }
  }

  // A return of the courtyard, never as high as the surviving arcade.
  function remnant(x, y, a, length, height, depth = 0.88) {
    const p = local(x, y, a),
      count = max(1, round(length / 0.91)),
      w = length / count;
    for (let j = 0; j < count; j++) {
      const u = (j + 0.5) / count;
      const n = max(
        0,
        round((height / 0.393) * (0.29 + 0.58 * cos(PI * u) ** 2 + 0.138 * sin(j * 2.2)) + rand(-1.06, 1)),
      );
      for (let i = 0; i < n; i++) {
        const q = shift(p, (j + 0.44 + 0.15 * (i % 2)) * w, rand(-0.051, 0.051), -0.16 + i * 0.384);
        block(q, w - 0.016, depth, 0.387, tint(rose, rand(0.67, 1.08)), 0.18);
      }
      if (n > 0 && rand(0, 1) < 0.63)
        rubble(shift(p, j * w + 0.35, 0, -0.174 + n * 0.384), 0.38, 0.29, rand(0.13, 0.41), cut);
    }
  }

  for (let j = 0; j < 3; j++) arch(shift(portico, (j - 1) * 7, 0), j);
  for (let j = 0; j < 4; j++) {
    const a = -10.5 + 7 * j;
    column(shift(portico, a, 0), 5.56, 0.055 + 0.047 * j);
    // Broad broken stones flank the supports and leave the central
    // opening free for the travelling camera.
    for (let i = 0; i < 47; i++) {
      const u = rand(-1.64, 1.64),
        v = rand(-3.52, 2.93);
      if (i < 11 && j === 2 && v > 0) continue;
      const w = rand(0.106, i < 11 ? 0.53 : 0.29);
      rubble(
        shift(portico, a + u, v, 0.133),
        w,
        w * rand(0.5, 1.34),
        w * rand(0.56, 1.72),
        tint(rose, rand(0.66, 1.21)),
      );
    }
  }
  const edge = portico(-10.56, 0),
    far = portico(10.47, 0);
  remnant(...edge.slice(0, 2), 0.66 - PI / 2, 12.41, 3.8, 1.21);
  remnant(...far.slice(0, 2), 0.66 - PI / 2, 8.93, 2.86, 1.16);
  remnant(-19.1, -13.7, 0.66, 5.41, 1.24);
  remnant(-12.2, -7.12, 0.66, 5.92, 1.41);
  remnant(3.21, 12.38, 0.66 - PI / 2, 8.33, 0.794);
  for (const [i, h] of [2.26, 3.67, 5.03, 1.88].entries()) {
    const x = 5.1 + i * 4.92,
      y = -11 - 1.42 * i;
    column(local(x, y, -0.28), h);
    for (let j = 0; j < 22; j++) {
      const a = rand(0, turn),
        r = rand(0.91, 2.58),
        d = rand(0.094, 0.441);
      rubble(local(x + r * cos(a), y + r * sin(a), rand(0, turn)), d, d * 0.8, d * rand(0.6, 1.41), dust);
    }
  }
  fallen(5.82, -9.62, 0.65, 6.3);
  fallen(17.39, -12.05, 0.44, 3.47, 0.72);
  fallen(-7.12, 8.52, 1.08, 5.92, 0.767);
  fallen(-16.24, 2.76, 0.49, 4.31, 0.664);
  fallen(-14.11, -8.32, -1.92, 2.98, 0.653);

  // The travelling shot starts close to these stones. Keep the footprints
  // of individual sand drifts continuous as they cross the paving and
  // loose tesserae. An abrupt lee slope broadens into distant dunes.
  const smooth = (a, b, x) => {
    const u = min(1, max(0, (x - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  const wedges = [
    [-1.46, 7.89, 4.51, 1.24, 0.284],
    [-4.83, 6.11, 1.85, 3.96, 0.29],
    [0.63, 3.29, 1.52, 1.63, 0.24],
    [-2.46, 1.76, 3.76, 1.38, 0.156],
    [-7.26, -5.24, 4.31, 1.91, 0.54],
    [-5.48, -1.12, 3.74, 1.77, 0.228],
    [-13.84, 15.46, 2.31, 3.94, 0.274],
    [-18.16, 12.1, 3.76, 2.27, 0.343],
    [-10.6, 20.86, 3.81, 1.28, 0.462],
    [6, -6.69, 5.81, 2.42, 0.512],
    [15.48, -12.78, 4.91, 2.26, 0.621],
    [3.64, -11.63, 3.91, 1.88, 0.386],
    [-9, 12.63, 3.79, 1.93, 0.36],
    [-15, 5.17, 6.37, 2.78, 0.53],
    [-5.92, 16.12, 4.82, 1.68, 0.74],
    [-26.53, 7.34, 6.13, 2.86, 0.49],
    [-23.11, 23.96, 6.13, 6.54, 0.72],
    [11.52, 5.94, 3.77, 3.1, 0.49],
  ];
  function ground(x, y) {
    const u = 0.802 * x - 0.598 * y,
      v = 0.598 * x + 0.802 * y;
    const d = hypot(x, y);
    const line = v + 0.18 * sin(u * 1.72) + 0.16 * cos(v * 0.83 + u * 0.44) + 0.084 * cos(u * 3.1 + v * 1.2);
    const wave =
      sin(line * 4.52 + sin(u * 1.31 + v * 0.296)) * 0.014 +
      0.024 * cos(line * 1.19) +
      0.023 * sin(0.624 * u + 3.1 * v);
    let z = 0.047 + wave * (1 - 0.63 * smooth(22, 39, d));
    if (d < 41)
      for (const [a, b, w, h, r] of wedges) {
        const U = u - (a * 0.802 - b * 0.598),
          V = v - (a * 0.598 + b * 0.802);
        if (abs(U) > w * 1.84 || abs(V) > h * 2.7) continue;
        const n = (U / w) ** 2 + (V / h) ** 2;
        z += r * max(0, 1.12 - n * 0.53) ** 2 * (0.68 + 0.21 * cos(u + v * 0.31));
      }
    const ripple =
      0.61 * sin(0.114 * v + 0.61 * cos(0.094 * u) + 0.96 * sin(0.156 * v + 0.081 * u)) +
      0.28 * cos(0.228 * v + 0.127 * u) +
      0.15 * sin(0.114 * u);
    const dune = smooth(14, 86, d) * (1.47 + 2.72 * ripple + 0.7 * sin(0.118 * u + 0.121 * v));
    return max(0.002, z + max(0, dune));
  }
  let previous;
  for (let j = 0; j <= 274; j++) {
    const r =
      j < 176 ? 0.021 + 0.058 * j + 0.00056 * j * j : 27.436 + 0.264 * (j - 175) + 0.0138 * (j - 175) ** 2;
    const n = 626;
    const pts = [];
    circle(n, (a) => {
      const x = r * cos(a),
        y = r * sin(a);
      pts.push([x, y, ground(x, y)]);
    });
    if (previous) belt(previous, pts, drift, 'sand');
    previous = pts;
  }

  // The camp is breaking up. The last light in a bed of embers catches
  // the edge of a column and falls away as the camera passes the arch.
  function emberBed() {
    const P = shift(portico, 0.722, 3.29),
      [x, y] = P(0, 0, 0),
      h = ground(x, y);
    const q = shift(P, 0, 0, h);
    const coal = rgb(0x231a20),
      fire = rgb(0xc45621);
    t.drum(...q(0, 0, -0.071), 0.824, 0.14, coal, 0.711, 'earth', 23);
    circle(22, (u, i, k) => {
      const p = shift(q, cos(u) * 0.766, sin(u) * 0.766);
      rubble(p, rand(0.084, 0.185), rand(0.097, 0.167), rand(0.104, 0.216), shade);
    });
    for (let i = 0; i < 48; i++) {
      const a = rand(0, turn),
        r = rand(0.07, 0.571),
        w = rand(0.044, 0.109);
      const p = axial(shift(q, r * cos(a), r * sin(a), 0.059), a);
      const mat = i % 3 ? 'ash' : 'fire';
      block(p, w * 1.67, w, rand(0.046, 0.124), i % 3 ? coal : tint(fire, rand(0.61, 1.08)), 0.221, mat);
    }
    for (let i = 0; i < 8; i++) {
      const p = axial(q, i * 0.7292);
      link(
        p(-0.38, 0.11, 0.14),
        p(0.55, 0.14, rand(0.16, 0.29)),
        rand(0.043, 0.112),
        i % 2 ? coal : dust,
        'wood',
      );
      if (i % 3 === 0)
        F([p(-0.118, 0, 0.134), p(0.087, 0.057, 0.128), p(0.036, 0.038, rand(0.31, 0.47))], fire, 'fire');
    }
    (t.keyPool || t.pool)(...q(0, 0, 0.61), 6.543, 0.49);
    t.glow(...q(0, 0, 0.32), 2.37, 0.38, [255, 125, 48]);
    t.mist(...q(0.29, 0.27, 0.87), 2.91, 1.23, 1.69, 0.097, [119, 81, 73]);
  }
  emberBed();

  // A cool stone lip, shallow rope scars, a broken upright and the empty
  // cylinder below. The sand must not appear through the back of the well.
  function well() {
    const p = local(-6, -4, 0.59);
    const P = (u, r, h) => p(r * cos(u), r * sin(u), h);
    t.drum(...p(0, 0, 0.29), 1.179, 0.092, rgb(0x070b15), 1.179, 'matte', 56);
    lathe(
      p,
      [
        [0.349, 1.13],
        [0.511, 1.12],
        [0.721, 1.133],
      ],
      dark,
      44,
      0.071,
    );
    for (let layer = 0; layer < 3; layer++) {
      const count = [17, 22, 18][layer];
      circle(count, (a, i, k) => {
        const angle = a + 0.157 * layer;
        const width = layer === 2 ? 0.616 : 0.484;
        const h = layer === 2 ? rand(0.196, 0.239) : 0.285;
        if (layer === 2 && [2, 13, 14].includes(i)) return;
        const stone = (u, v, z) =>
          P(angle + u * k, 1.368 + v, 0.052 + layer * 0.286 + z + 0.019 * sin(angle * 4 + v));
        block(stone, 0.978, width, h, tint(layer === 2 ? cut : rose, rand(0.72, 1.13)), 0.144);
        if (layer === 2 && i % 3 === 0) {
          for (let j = 0; j < 3; j++) {
            const t = rand(-0.31, 0.31);
            link(
              stone(t, -0.263, h - 0.003),
              stone(t + 0.022, 0.27, h - 0.012),
              rand(0.015, 0.033),
              shade,
              'ash',
            );
          }
        }
      });
    }
    for (const s of sides) {
      const h = s > 0 ? 1.52 : 0.82;
      const q = shift(p, 0.16, s * 1.52, 0.68);
      block(q, 0.48, 0.56, h, cut, 0.144);
      if (s > 0) {
        block(shift(q, 0, 0, h - 0.039), 0.56, 0.68, 0.193, rose, 0.146);
        lathe(
          shift(q, 0, 0, h + 0.153),
          [
            [0, 0.289],
            [0.051, 0.275],
            [0.099, 0.192],
            [0.115, 0],
          ],
          cut,
        );
      }
      const foot = (x, y, z) => q(x + z * 0.46 * s, y + s * (0.64 - 0.19 * z), z - 0.53);
      block(foot, 0.373, 0.419, 0.631, dust, 0.127);
    }
    // A surviving iron spindle and the end of the broken windlass.
    const tip = (u, d) => p(0.16 + 0.174 * cos(u), 1.52 + d, 1.859 + 0.174 * sin(u));
    circle(24, (u, i, k) => {
      link(tip(u, -0.28), tip(u + k, -0.28), 0.046, dark, 'wood');
      link(tip(u, 0.28), tip(u + k, 0.28), 0.046, dark, 'wood');
    });
    const spindle = (u, v, z) => p(0.16 + u, z, 1.86 + v);
    lathe(
      spindle,
      [
        [0.68, 0],
        [0.716, 0.086],
        [0.77, 0.118],
        [1.14, 0.11],
        [1.166, 0.164],
        [1.217, 0.164],
        [1.232, 0.101],
        [1.774, 0.101],
        [1.816, 0.153],
        [1.879, 0.153],
        [1.902, 0.108],
        [2.127, 0.108],
        [2.162, 0.081],
        [2.164, 0],
      ],
      shade,
      16,
      0,
      'wood',
    );
    link(p(0.16, 2.06, 1.895), p(0.549, 2.28, 1.437), 0.105, pale, 'wood');
    const grip = (u, v, z) => p(0.549 + u, z, 1.437 + v);
    lathe(
      grip,
      [
        [2.17, 0],
        [2.19, 0.079],
        [2.292, 0.081],
        [2.345, 0.061],
        [2.548, 0.061],
        [2.56, 0.082],
        [2.601, 0.069],
        [2.624, 0],
      ],
      rose,
      10,
      0,
      'wood',
    );
    link(p(0.11, -1.56, 1.57), p(0.94, -2.53, 0.39), 0.25, shade, 'wood');
    for (let j = 0; j < 31; j++) {
      const a = rand(0, turn),
        r = rand(1.63, 2.67),
        w = rand(0.089, 0.236);
      rubble(
        shift(p, r * cos(a), r * sin(a), 0.07),
        w,
        w * rand(0.52, 1.16),
        w * rand(0.51, 1.47),
        tint(rose, rand(0.69, 1.2)),
      );
    }
  }
  well();

  // The Queenmaker leaves the identity of this fallen statue uncertain.
  // Empty worn planes replace the features. Only the veil's fluting and
  // a chipped fillet remain to suggest what the fragment once was.
  function wornHead() {
    const at = local(-3.42, -5.28, 0.34);
    const P = (x, y, z) =>
      at(0.86 * x + 0.5 * z + 0.21 * y, y * 0.954 - 0.251 * x, 0.525 + 0.45 * x - 0.82 * z + 0.119 * y);
    const surface = (a, r, h) => {
      const u = cos(a),
        v = sin(a);
      const x = r * (u > 0.31 ? 0.31 + 0.37 * (u - 0.31) : u) * 1.13;
      const wind = 0.013 * sin(a * 7 + h * 16) + 0.009 * cos(a * 3.1 - h * 19);
      return P(x + wind, r * v, h);
    };
    let prev;
    for (const [h, r] of [
      [-0.503, 0.036],
      [-0.426, 0.193],
      [-0.342, 0.296],
      [-0.216, 0.369],
      [0.019, 0.389],
      [0.217, 0.341],
      [0.386, 0.291],
      [0.439, 0.218],
      [0.48, 0.065],
    ]) {
      const loop = [];
      circle(36, (a) => loop.push(surface(a, r, h)));
      if (prev) belt(prev, loop, pale, 'ash', 0.071);
      prev = loop;
    }
    for (let j = 0; j < 24; j++) {
      const a = 0.74 + (j * (turn - 1.48)) / 23;
      const path = (u, w = 0) => {
        const b = a + 0.12 * sin(2 * PI * u + a * 2.91) + w;
        return surface(b, 0.029 + 0.399 * sin(min(0.58, u) * 2.71) ** 0.79 + 0.045 * u, 0.528 - 1.126 * u);
      };
      for (let i = 0; i < 18; i++) {
        const u = i / 18,
          v = (i + 1) / 18;
        F([path(u, -0.145), path(u, 0.145), path(v, 0.145), path(v, -0.145)], rose, 'ash');
        link(path(u), path(v), 0.059, cut, 'ash');
      }
    }
    for (let i = 0; i < 21; i++) {
      const a = 0.62 + i * 0.239;
      link(surface(a, 0.436, 0.243), surface(a + 0.236, 0.436, 0.243), 0.057, chalk, 'ash');
    }
    rubble(shift(at, -0.42, -0.347, 0.151), 0.411, 0.271, 0.283, rose);
    block(axial(shift(at, -0.483, 0.327, 0.072), 0.43), 0.47, 0.73, 0.331, rose, 0.234);
  }
  wornHead();

  // A floor of glazed and unglazed tesserae. Scatter losses along two
  // fractures, then let the physical dune surface bury the windward half.
  const ochre = rgb(0x926046),
    lapis = rgb(0x203f5b),
    malachite = rgb(0x3e6c6d);
  function mosaic() {
    const x = -1.87,
      y = 5.81;
    const P = local(x, y, 0.213);
    const top = (u, v) => 0.137 + 0.014 * cos(1.34 * u) * sin(2.42 * v) - 0.006 * u;
    const edge = (u, v) => abs(v * 0.42 + u + 0.137 * sin(6.41 * v) - 0.34);
    const cracks = (u, v) => edge(u, v) < 0.071 || abs(v - 1.42 - 0.34 * sin(u * 1.73)) < rand(0.01, 0.122);
    // Opposed scrolls and a wave band connect the old well to the court.
    for (let i = 0; i < 35; i++) {
      const r = 0.045 + i * 0.1015,
        w = 0.0953,
        n = max(4, round((turn * r) / 0.097));
      circle(n, (a, j, k) => {
        const u = r * cos(a),
          v = r * sin(a),
          h = top(u, v);
        const pt = P(u, v, h);
        if (ground(pt[0], pt[1]) > h + 0.083 || cracks(u, v) || rand(0, 1) < 0.037) return;
        let c;
        if (i < 3) c = i === 1 ? ochre : chalk;
        else if (i < 17) {
          const rim = 9.38 + 5.33 * cos(8 * a + 0.109 * i);
          c = abs(i - rim) < 1.07 ? chalk : i > rim ? lapis : i < rim - 3 ? malachite : ochre;
        } else if (i < 20) c = [cut, chalk, shade][i - 17];
        else if (i < 28) {
          const wave = 23.68 + 2.34 * sin(11 * a + i * 0.264);
          c = abs(i - wave) < 1.12 ? chalk : i > wave ? lapis : malachite;
        } else if (i < 30) c = i === 28 ? ochre : pale;
        else if (i < 34) c = (round((32 * a) / PI) + i) % 4 < 2 ? rose : shade;
        else c = chalk;
        const height = rand(0.037, 0.061);
        const q = (d, rise, z) => P((r + rise) * cos(a + d * k), (r + rise) * sin(a + d * k), h - height + z);
        const list = (s, z) => [
          q(-0.466 * s, -w * s * 0.5, z),
          q(0.466 * s, -w * s * 0.5, z),
          q(0.466 * s, w * s * 0.5, z),
          q(-0.466 * s, w * s * 0.5, z),
        ];
        const a0 = list(1, 0),
          b = list(0.979, height);
        belt(a0, b, shade, 'ash');
        F(b, tint(c, rand(0.81, 1.22)), 'ash');
      });
    }
    for (let i = 0; i < 94; i++) {
      const angle = rand(0, turn),
        r = rand(3.47, 4.27),
        [x, y] = P(r * cos(angle), r * sin(angle));
      const z = ground(x, y);
      block(local(x, y, rand(0, turn)), 0.11, 0.1, z + 0.031, [lapis, rose, ochre, malachite][i % 4], 0.138);
    }
    // A surviving strip of the same colour scheme under the gallery.
    for (let j = 0; j < 175; j++) {
      const u = (j - 87) * 0.125;
      for (let i = 0; i < 7; i++) {
        const v = 1.86 + i * 0.114,
          [x, y] = portico(u, v);
        if (ground(x, y) > 0.174 || rand(0, 1) < 0.081) continue;
        const tile = i === 3 ? ochre : i === 1 || i === 5 ? chalk : j % 6 < 3 ? malachite : lapis;
        const q = (a, b) => portico(u + a, v + b, 0.144);
        F(
          [q(-0.06, 0.054), q(0.06, 0.054), q(0.06, -0.054), q(-0.06, -0.054)],
          tint(tile, rand(0.78, 1.07)),
          'ash',
        );
      }
    }
  }

  // Irregular paving with cracks that occasionally carry into the next
  // course. An uneven mortar bed under the mosaic peeks through the sand.
  function paving() {
    const p = local(-1.87, 5.81, 0.213);
    for (let i = -13; i <= 12; i++)
      for (let j = -13; j <= 12; j++) {
        const u = (i + (j % 2) * 0.49) * 1.22,
          v = j * 0.943;
        if (u * u + v * v > 221 || rand(0, 1) < 0.117) continue;
        const [x, y] = p(u, v);
        const h = rand(0.061, 0.087);
        if (ground(x, y) > h + 0.135) continue;
        const r = shift(p, u, v, -0.027);
        block(r, 1.204, 0.927, h + 0.027, tint(dust, rand(0.64, 0.878)), 0.22);
        if (rand(0, 1) > 0.179) continue;
        let a = -0.509;
        for (let i = 0; i < 7; i++) {
          const b = a + rand(0.116, 0.18);
          const tip = (q) => r(q, 0.21 * sin(4 * q) + 0.028 * sin(q * 37), h + 0.024);
          link(tip(a), tip(b), rand(0.011, 0.026), shade, 'ash', 0.008);
          a = b;
        }
      }
    t.drum(...p(0, 0, 0.032), 3.564, 0.051, shade, 3.54, 'ash', 68);
    mosaic();
  }
  paving();

  // Broken, bleached wood, never a living garden. Small pale twigs at the
  // dry well and scattered spalls carry scale all the way to the camera.
  function driftwood(x, y, a, k) {
    const p = local(x, y, a);
    const twig = (A, B, w, r) => {
      const previous = [],
        next = [];
      const angle = Math.atan2(B[1] - A[1], B[0] - A[0]);
      const normal = (p, t, v) => [
        p[0] - sin(angle) * v * cos(t),
        p[1] + cos(angle) * v * cos(t),
        p[2] + v * sin(t),
      ];
      circle(7, (t) => {
        previous.push(normal(A, t, k * w));
        next.push(normal(B, t, k * r));
      });
      belt(previous, next, pale, 'wood');
      F(next, shade, 'wood');
    };
    const q = (u, v, h = 0) => {
      const [x, y] = p(k * u, k * v);
      return [x, y, ground(x, y) + (0.044 + h) * k];
    };
    let last = q(0, 0);
    for (let j = 1; j <= 7; j++) {
      const b = j * 0.291,
        p1 = q(b, 0.174 * sin(j * 0.91), 0.046 * sin(j * 0.59));
      twig(last, p1, 0.056 - 0.006 * j, 0.052 - 0.006 * j);
      if (j % 2 === 0) {
        const s = j === 2 ? 1 : -1;
        const spur = q(b + 0.318, 0.37 * s, 0.28);
        twig(p1, spur, 0.028, 0.018);
        const first = q(b + 0.69, 0.44 * s, 0.32),
          second = q(b + 0.47, 0.56 * s, 0.55);
        twig(spur, first, 0.017, 0.007);
        twig(spur, second, 0.013, 0.005);
        twig(first, q(b + 0.86, 0.57 * s, 0.35), 0.009, 0.003);
        twig(second, q(b + 0.61, 0.79 * s, 0.57), 0.006, 0.0021);
      }
      last = p1;
    }
  }
  for (const p of [
    [-5.3, -1.68, -2.62, 0.92],
    [-8.26, -6.47, 0.014, 1.05],
    [1.23, -4.47, 0.37, 1.45],
    [-12.44, 17.09, -2.42, 0.74],
    [-16.65, 14.61, -2.2, 0.64],
    [5, 4.1, 0.128, 1.41],
    [13.2, -11.72, 0.47, 1.26],
    [2.77, -9.41, -2.34, 0.77],
    [-3.4, 11.06, -0.412, 0.93],
  ])
    driftwood(...p);
  for (let i = 0; i < 1239; i++) {
    const [x, y] =
      i < 460
        ? [rand(-18, 10), rand(-11, 11)]
        : i < 852
          ? portico(rand(-14, 14), rand(-5.3, 4.2))
          : [rand(-25, 25), rand(-22, 23)];
    if (hypot(x + 6, y + 4) < 1.24) continue;
    const r = rand(0.027, 0.151) * (i % 37 === 1 ? 1.87 : 1),
      z = ground(x, y);
    rubble(
      shift(local(x, y, rand(0, turn)), 0, 0, z),
      r,
      r * rand(0.39, 1.2),
      r * rand(0.32, 0.84),
      tint(i % 3 ? dust : rose, rand(0.57, 1.18)),
    );
  }

  sight('Triple arch', -14, 15, 6.42, 57, 4);
  sight('Dry well', -6, -4, 0.53, 54, 7);
  sight('Broken columns', 12, -13, 2.1, 55, 7);
}
module.exports = ({ dorne }) => ({
  shandystone: {
    seed: 4347,
    eye: 1.71,
    colors: dorne,
    haze: [69, 61, 72],
    fog: 285,
    bare: true,
    light: 138,
    pose: [-41, 15, 73],
    ridges: [4.2, 2.19, 1.26, 0.56],
    build: field,
  },
});

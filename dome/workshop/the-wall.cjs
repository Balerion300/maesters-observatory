'use strict';
// A single survey in metres. Four cameras share the ice, winding-house,
// switchback and castle. The old south lip station is the film origin.
// AGoT Jon III and Tyrion III, ASoS Jon VI–IX. The 700-foot height and
// half-mile cutback are textual. The ground plan is interpretive.
const { max, min, sin, cos, PI, exp, abs, hypot, floor, sqrt } = Math,
  turn = PI * 2,
  top = 213.37,
  sides = [-1, 1];
const clamp = (v) => min(1, max(v, 0));
const mix = (a, b, k) => a + (b - a) * k;
function stream(seed) {
  return (a = 0, b = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return mix(a, b, seed / 4294967296);
  };
}
module.exports = ({ palette, north }) => {
  function build(t) {
    const {
      F,
      eye,
      east,
      north: n,
      plane,
      box,
      rgb,
      tint,
      link,
      tower,
      house,
      drum,
      stone,
      beam,
      pale,
      glow,
      pool,
      brazier,
      sight,
      local,
      point,
      lerp,
      mist,
      windowAt,
      tileRoof,
    } = t;
    const ice = rgb(0x364e6c),
      rime = rgb(0x526989),
      snow = rgb(0x465b75),
      blue = rgb(0x263e5b),
      dark = rgb(0x0e1622),
      iron = rgb(0x101928),
      steel = rgb(0x293345),
      oak = rgb(0x30292b),
      fir = rgb(0x0b1720),
      wood = rgb(0x231e21),
      hemp = rgb(0x3b342e),
      coal = rgb(0x0a0f18);
    const onWall = eye > 200,
      wild = eye < 2,
      castle = !onWall && !wild;
    const b = (x, y, z, w, d, h, c = wood, m = 'wood', a = 0) => box(x, y, z, w, d, h, c, m, a);
    const beamAt = (a, b, w = 0.24, c = wood, d = w, m = 'wood') => link(a, b, w, c, m, d);
    function rope(a, c, r = 0.054, sag = 0, col = hemp, length = 12) {
      let A = a;
      for (let i = 1; i <= length; i++) {
        const f = i / length,
          B = lerp(a, c, f);
        B[2] -= 4 * sag * f * (1 - f);
        beamAt(A, B, r, col);
        A = B;
      }
    }
    // Individually drifted lips. Warped rings roll over on the windward
    // side and taper into the underlying snow on the lee side.
    const wind = stream(19072);
    function drift(x, y, z, w, d, h, c = snow, m = 'snow', angle = 0, k = 9) {
      const L = local(x, y, angle);
      const low = [],
        shoulder = [],
        high = [];
      for (let j = 0; j < k; j++) {
        const a = (turn * (j + wind(-0.22, 0.22))) / k,
          u = cos(a) * w,
          v = sin(a) * d,
          f = wind(0.84, 1.08);
        low.push(L(u * f, v * f, z - h * 0.21));
        shoulder.push(L(u * 0.65 - w * 0.19, v * 0.67, z + h * wind(0.44, 0.67)));
        high.push(L(u * 0.23 - w * 0.32, v * 0.34, z + h * wind(0.85, 1.03)));
      }
      for (let i = 0; i < k; i++) {
        const j = (i + 1) % k;
        F([low[i], low[j], shoulder[j], shoulder[i]], tint(c, 0.87), m);
        F([shoulder[i], shoulder[j], high[j], high[i]], c, m);
      }
      F(high, tint(c, 1.08), m);
    }
    function icicle(x, y, z, length, r) {
      const p = [x + wind(-0.095, 0.095) * length, y + wind(-0.04, 0.04) * length, z - length];
      for (let k = 0; k < 5; k++) {
        const q = (j) => point(x, y, z, r, (turn * j) / 5);
        F([q(k), q(k + 1), p], tint(rime, wind(0.83, 1.21)), 'ice');
      }
    }
    // Gravel laid for boots separates the two patrolled paths from the
    // blue ice. Only the west end follows the contours of the hills.
    const west = (x) => max(0, -x - 123);
    const height = (x) =>
      top +
      0.041 * sin(x * 0.36) +
      0.047 * cos(x * 0.97) +
      min(1.2, abs(x) * 0.003) * (0.28 * sin(0.058 * x) + 0.51 * sin(0.022 * x)) +
      west(x) * (0.036 + 0.011 * sin(x * 0.003) + 0.009 * cos(x * 0.006));
    const edge = (x, s = -1) =>
      (s === 1 ? 20.34 : -0.69) +
      s *
        (0.214 * sin(x * 0.28) +
          0.11 * sin(x * 2.9) +
          clamp((x * x) / 1600) * (0.38 * sin(x * 0.112) + 0.24 * sin(x * 0.15)) +
          min(18, west(x) * 0.024) * sin(x * 0.004)) +
      (s < 0 ? 0.39 * exp((-x * x) / 3) : 0);
    const bend = (x, s) => (edge(x, s) + edge(x, -s)) * 0.5 + 7.13 * s + 0.18 * sin(x * 0.34 + s);
    const court = stream(79214);
    plane(0, rgb(0x28384e), 'land');

    function curtain() {
      const rnd = stream(4923);
      const dist = (i) => 0.39 * i + 0.000022 * i ** 3;
      // The hoist is clear of the ice. Rough buttresses spread at the foot.
      const rib = (x, s, f) => {
        const h = height(x),
          z = h * (1 - f);
        if (!f) return [x, edge(x, s), h];
        const chute = s < 0 ? clamp((abs(x + 17) - 2.5) * 0.084) : 1;
        const v = clamp(f * 2.35 + 0.59 * sin(0.031 * x + f * 2) * f),
          t = v * v * (3 - 2 * v),
          fold = x + 5 * sin(x * 0.017 + f * 2.7) + 3.6 * sin(0.049 * x - f);
        const shift = chute * t * (2.8 * sin(0.047 * x + f * 4.8) + 0.94 * cos(f * 12 - 0.093 * x));
        const cut =
          1.1 * sin(0.217 * fold + f * 6.11) + 0.453 * cos(0.44 * fold - 6 * f) + 0.047 * cos(0.68 * x - f * 9);
        const bevel = 0.53 * sin(f * PI) + 0.37;
        const staunch =
          chute *
          (f * (s === 1 ? 24 : 11) +
            t *
              bevel *
              (2.7 * sin(0.053 * fold) +
                0.81 * cut +
                (s === 1 ? 8.21 : 1.43) * (1 + cos(0.091 * fold + 2 * f)) +
                0.32 * cos(0.33 * x - 0.186 * z)));
        const lip = clamp(f * 115) * 0.42 + 0.063 * sin(2.46 * x + f * 6);
        const wear = sin(PI * f);
        const lead = 0.115 * sin(x * 2.9) + 0.198 * sin(x * 0.28);
        return [
          x + shift,
          edge(x, s) + s * (lip + staunch + f * 0.79 - clamp(f * 29) * lead),
          z + wear * (6.33 * sin(0.042 * x + f * 4.2) + 1.34 * sin(0.25 * x - f * 5)),
        ];
      };
      const bands = [
        0, 0.0013, 0.0045, 0.011, 0.024, 0.041, 0.067, 0.095, 0.134, 0.18, 0.233, 0.3, 0.38, 0.45, 0.528, 0.61,
        0.695, 0.74, 0.791, 0.837, 0.872, 0.9, 0.93, 0.95, 0.965, 0.977, 0.986, 0.995, 1.016,
      ];
      for (const s of sides) {
        let last;
        for (let j = -695; j <= 695; j++) {
          const x = dist(j),
            pts = bands.map((f) => rib(x, s, f));
          if (last) {
            if (onWall) {
              const A = last[0],
                B = pts[0];
              F([A, B, [x, 10.05, B[2]], [A[0], 10.05, A[2]]], ice, 'ice');
            }
            if (!onWall && wild != (s === 1)) {
              last = pts;
              continue;
            }
            for (let k = 1; k < bands.length; k++) {
              let f = bands[k],
                a = last[k - 1],
                bb = pts[k - 1],
                c = pts[k],
                d = last[k];
              const streak = 0.029 * sin(x * 0.31 + f * 6) + 0.037 * sin(0.111 * x) + 0.017 * cos(x * 0.81 - f);
              const col = tint(
                k < 3 ? rime : ice,
                rnd(0.969, 1.033) + streak + 0.17 * cos(3 * f) + 0.061 * cos(0.04 * x + 0.12 * c[2]),
              );
              F([a, bb, c, d], col, 'ice');
              // Frost tears along irregular, stepped fracture lines.
              if (k > 3 && k < bands.length - 2 && rnd() < 0.052) {
                let g = lerp(a, bb, rnd(0.06, 0.68)),
                  q = lerp(c, d, rnd(0.12, 0.95));
                g[1] += s * rnd(0.028, 0.37);
                F([a, g, q], tint(blue, rnd(0.65, 0.94)), 'ice');
                F([g, bb, q], tint(rime, rnd(0.64, 1.08)), 'ice');
              }
            }
          }
          last = pts;
        }
        if (!onWall) continue;
        let previous;
        for (let j = -695; j <= 695; j++) {
          const x = dist(j),
            h = height(x),
            y = edge(x, s),
            a = bend(x, s);
          const width = (s === 1 ? 1.12 : 0.94) + 0.067 * cos(0.69 * x) + 0.07 * sin(2.1 * x);
          const p = (u, v) => [x, a + width * u + rnd(-0.07, 0.07), h + v];
          const path = [p(-1.06, 0.009), p(-0.71, 0.042), p(0.21, 0.045), p(0.78, 0.038), p(1.09, 0.009)];
          if (previous)
            for (let k = 1; k < path.length; k++) {
              const col = tint(k === 1 || k === 4 ? blue : rgb(s > 0 ? 0x232e3b : 0x2d3e50), rnd(0.929, 1.06));
              F([previous[k - 1], previous[k], path[k], path[k - 1]], col, 'earth');
            }
          previous = path;
          if (abs(x) > 177) continue;
          if (rnd() < 0.42) {
            drift(
              x,
              y - s * rnd(0.025, 0.25),
              h - 0.004,
              rnd(0.22, 1.09),
              rnd(0.15, 0.43),
              rnd(0.044, 0.27) * (0.23 + 0.77 * clamp(abs(x - (s === 1 ? 5.81 : 12.5)) * 0.29)),
              rime,
              'snow',
              0.031,
              6,
            );
          }
          if (rnd() < 0.38)
            for (let k = 0; k < 4; k++) {
              icicle(
                x + rnd(-0.19, 0.19),
                y + s * rnd(-0.07, 0.086),
                h - 0.18,
                rnd(0.23, 2.61),
                rnd(0.045, 0.15),
              );
            }
          // Break the ribbons up into crushed black rock, snow and bare ice.
          for (let k = 0; k < (abs(x) < 56 ? 55 : 9); k++) {
            const u = rnd(-1.36, 1.36),
              r = rnd(0.016, 0.107),
              t = rnd(-0.22, 0.22),
              xx = x + t,
              yy = a + u * width;
            const z = height(xx) + 0.05 - 0.032 * clamp((abs(u) - 0.63) * 2.65);
            const c = tint(rnd() < (s === 1 ? 0.71 : 0.48) ? iron : ice, rnd(0.67, 1.57));
            const l = [xx - r, yy, z],
              m = [xx + r, yy + 0.31 * r, z],
              n = [xx + r * 0.3, yy + r, z],
              p = [xx, yy + 0.4 * r, z + r * 0.39];
            F([l, p, m], c, 'ash');
            F([m, p, n, l], tint(c, 0.87), 'ash');
          }
        }
        for (let i = 0; i < 196; i++) {
          const x = rnd(-93, 109),
            y = bend(x, s) + s * (rnd() > 0.28 ? -1 : 1) * rnd(0.79, 1.6);
          drift(
            x,
            y,
            height(x) - 0.02,
            rnd(0.34, 2.91),
            rnd(0.15, 0.94),
            rnd(0.07, 0.22),
            snow,
            'snow',
            rnd(-0.17, 0.23),
            7,
          );
        }
      }
      if (!onWall) return;
      for (let i = 0; i < 155; i++) {
        const x = rnd(-76, 144),
          y = rnd(5.1, 14.61);
        drift(
          x,
          y,
          height(x) - 0.088,
          rnd(1.09, 3.07),
          rnd(0.69, 2.36),
          rnd(0.09, 0.45),
          rime,
          'snow',
          rnd(-0.3, 0.12),
          8,
        );
      }
      // A crooked pair of fresh boot trails between the shack and the fire.
      for (let j = 0; j < 93; j++) {
        const f = j / 92,
          dx = 0.43 * sin(8 * f),
          x = -25 + f * 48,
          y = 16.95 + dx + 0.14 * (j % 2 ? 1 : -1);
        const z = height(x) + 0.055;
        if (rnd() < 0.16) continue;
        const pos = local(x, y, 0.23 * cos(8 * f) + rnd(-0.12, 0.12));
        const print = (s, v, w, h) =>
          F(
            [
              pos(s - w, v - h, z),
              pos(s + w, v - h, z),
              pos(s + w + h * 0.24, v, z),
              pos(s + w, v + h, z),
              pos(s - w, v + h, z),
            ],
            tint(iron, rnd(0.69, 1.13)),
            'earth',
          );
        print(0.049, 0, 0.071, 0.061);
        print(-0.113, 0, 0.036, 0.049);
      }
    }
    curtain();

    function lamp(x, y, z, s = 1) {
      const P = (u, v, h) => [x + u * s, y + v * s, z + h * s];
      drum(x, y, z, 0.191 * s, 0.07 * s, iron, 0.224 * s, 'ash', 8);
      drum(x, y, z + 0.065 * s, 0.165 * s, 0.31 * s, [230, 127, 45], 0.165 * s, 'fire', 8);
      drum(x, y, z + 0.371 * s, 0.227 * s, 0.17 * s, steel, 0.071 * s, 'ash', 8);
      drum(x, y, z + 0.541 * s, 0.057 * s, 0.106 * s, iron, 0.057 * s, 'ash', 8);
      for (const i of sides)
        for (const j of sides)
          beamAt(P(i * 0.132, j * 0.132, 0.018), P(i * 0.132, j * 0.132, 0.39), s * 0.034, iron);
      glow(x, y, z + 0.22 * s, 2.38 * s, 0.48);
      pool(x, y, z + 0.29 * s, 3.8 * s, 0.38);
    }
    function cask(x, y, z, h, open = false) {
      const staves = 13,
        w = h * 0.337;
      const P = (j, zf, r) => point(x, y, z + zf * h, w * r, (j * turn) / staves);
      for (let i = 0; i < staves; i++) {
        const c = tint(oak, court(0.61, 1.28));
        const p = (u, v, r) => P(i + u, v, r);
        for (const [a, b, r, s] of [
          [0, 0.5, 0.89, 1],
          [0.5, 1, 1, 0.89],
        ]) {
          F([p(0.03, a, r), p(0.97, a, r), p(0.97, b, s), p(0.03, b, s)], c, 'wood');
        }
        F(
          [p(0.03, 0.986, 0.902), p(0.97, 0.986, 0.902), p(0.97, 1, 0.779), p(0.03, 1, 0.779)],
          tint(c, 1.43),
          'wood',
        );
        F([p(0, 1, 0.779), p(1, 1, 0.779), p(1, 0.72, 0.792), p(0, 0.72, 0.792)], wood, 'wood');
        if (i % 3 === 0) icicle(...p(0.04, 0.93, 0.921), h * court(0.07, 0.22), w * 0.054);
      }
      drum(x, y, z, w * 0.86, h * 0.975, coal, w * 0.87, 'wood', staves);
      for (const f of [0.049, 0.241, 0.719, 0.901]) {
        const r = w * (1.021 - abs(f - 0.5) * 0.212);
        // Open hoops don't cap the contents.
        for (let j = 0; j < staves; j++)
          F(
            [P(j, f, r / w), P(j + 1, f, r / w), P(j + 1, f + 0.049, r / w), P(j, f + 0.049, r / w)],
            steel,
            'ash',
          );
      }
      if (open) {
        for (let j = 0; j < 29; j++) {
          const q = P(j * 0.581, 0.98 + court(-0.029, 0.073), sqrt(court()) * 0.68);
          drum(
            ...q,
            w * court(0.11, 0.23),
            w * court(0.044, 0.12),
            tint(steel, court(0.57, 1.24)),
            0.01,
            'ash',
            5,
          );
        }
      } else {
        drum(x, y, z + 0.971 * h, w * 0.774, 0.029 * h, oak, w * 0.774, 'wood', 13);
        drift(x + 0.095 * w, y, z + h, w * 0.771, w * 0.64, w * 0.146, snow, 'snow', 0.36, 6);
      }
    }
    // Polygonal cylinder whose axle runs east–west. Wrought bands, wheel
    // spokes and a pair of flanges retain the winding lines under load.
    function axle(x, y, z, len, r, col = wood, m = 'wood', k = 18) {
      const p = (j, s) => [x + s * len * 0.5, y + r * cos((j * turn) / k), z + r * sin((j * turn) / k)];
      const a = [],
        d = [];
      for (let j = 0; j < k; j++) {
        F([p(j, -1), p(j, 1), p(j + 1, 1), p(j + 1, -1)], col, m);
        a.push(p(j, -1));
        d.push(p(j, 1));
      }
      F(a, col, m);
      F(d, col, m);
    }
    function wheel(x, y, z, r, w, k = 24, count = 8, spurs = false) {
      const p = (j, a = 1) => [x, y + r * a * cos((j * turn) / k), z + r * a * sin((j * turn) / k)];
      for (let j = 0; j < k; j++) {
        beamAt(p(j), p(j + 1), w, oak, w * 0.65);
        beamAt(p(j, 1.073), p(j + 1, 1.073), w + 0.025, steel, 0.032, 'ash');
        if (j % (k / count) === 0) {
          beamAt(p(j, 0), p(j, spurs ? 1.31 : 1), w * 0.54, wood);
          axle(...p(j), w * 1.14, w * 0.187, steel, 'ash', 6);
        }
      }
      axle(x, y, z, w * 1.41, 0.22 * r, wood);
      axle(x, y, z, w * 1.94, 0.127 * r, steel, 'ash', 9);
    }
    function warmingHouse() {
      const x = -22.34,
        y = 2.61,
        z = top + 0.19,
        L = local(x, y);
      b(x, y, z - 0.32, 4.81, 5.51, 0.49, wood);
      b(x, y, z, 4.48, 5.31, 3.29, wood);
      // Pitch runs north-south. Each course laps the butt ends below.
      for (const side of sides) {
        F(
          [
            L(side * 2.71, -3.11, z + 3.146),
            L(0, -3.11, z + 5.084),
            L(0, 3.11, z + 5.084),
            L(side * 2.71, 3.11, z + 3.146),
          ],
          wood,
          'wood',
        );
        for (let j = 0; j < 14; j++) {
          const f = j / 14,
            t = (j + 1.23) / 14;
          const p = (a, y) => L(side * (1 - a) * 2.71, y, z + 3.19 + 1.94 * a);
          for (let l = 0; l < 14; l++) {
            const a = -3.11 + l * 0.449,
              d = a + 0.432 - court(0, 0.012),
              u = f + court(-0.009, 0.012);
            const A = p(u, a),
              B = p(u, d);
            F([A, B, p(t, d), p(t, a)], tint(blue, court(0.55, 1.12)), 'wood');
            beamAt(A, B, 0.048, wood);
            if ((j === 0 || court() < 0.13) && f < 0.85)
              F([A, B, p(f + court(0.04, 0.21), d - 0.23)], snow, 'snow');
          }
        }
        const Y = 2.686 * side,
          X = 2.282 * side;
        F([L(-2.51, Y, z + 3.21), L(2.51, Y, z + 3.21), L(0, Y, z + 5.06)], wood, 'wood');
        for (let j = 0; j < 24; j++) {
          const v = (j - 11.5) * 0.19;
          b(...L(v, Y, z + 0.13), 0.181, 0.097, 3.36 + 1.59 * (1 - abs(v) / 2.321), tint(oak, court(0.71, 1.23)));
          b(...L(X, (j - 11.5) * 0.224, z + 0.11), 0.116, 0.214, 3.13, tint(oak, court(0.68, 1.14)));
        }
        for (const h of [0.31, 2.75, 3.18]) {
          b(...L(0, Y, z + h), 5.08, 0.24, 0.21, beam);
          b(...L(X, 0, z + h), 0.21, 5.83, 0.21, beam);
        }
        for (const s of sides) {
          b(...L(s * 2.18, Y, z), 0.32, 0.37, 3.49, wood);
          beamAt(L(s * 2.07, Y * 1.046, z + 1.86), L(s * 1.16, Y * 1.046, z + 2.88), 0.17, wood);
          beamAt(L(s * 2.58, Y * 1.117, z + 3.24), L(0, Y * 1.117, z + 5.17), 0.23, wood);
          beamAt(L(s * 1.09, Y * 1.054, z + 3.29), L(0, Y * 1.054, z + 4.81), 0.14, beam);
          for (const h of [0.41, 2.84, 3.28])
            b(...L(s * 2.16, Y * 1.081, z + h), 0.104, 0.097, 0.097, steel, 'ash');
          for (let j = 0; j < 4; j++)
            icicle(...L(s * court(2.61, 2.72), Y * 1.116, z + 3.19), court(0.09, 0.39), court(0.016, 0.06));
        }
        for (let j = 0; j < 9; j++) {
          const u = (j - 4) * 0.69;
          beamAt(L(0, u, z + 5.01), L(side * 2.79, u, z + 3.04), 0.16, wood);
          icicle(...L(side * 2.71, u, z + 3.11), court(0.1, 0.79), court(0.028, 0.071));
        }
        b(...L(0, Y, z + 3.31), 0.19, 0.25, 1.741, wood);
        b(...L(X, 0, z), 0.218, 0.218, 3.22, wood);
        windowAt(...L(X * 1.032, -1.23, z + 1.31), 0, side, 1.07, 1.01, 1, false);
        windowAt(...L(0.895, Y * 1.037, z + 1.33), -side, 0, 0.98, 1.04, 1, false);
        for (const d of sides) {
          b(...L(0.895 + 0.561 * d, Y * 1.048, z + 1.21), 0.132, 0.134, 1.37, wood);
          b(...L(0.895, Y * 1.042, z + 1.81 + d * 0.619), 1.31, 0.184, 0.146, wood);
        }
        for (let j = 0; j < 4; j++) b(...L(0.895, Y * 1.057, z + 1.81 + j * 0.172), 1.13, 0.061, 0.048, wood);
        b(...L(-0.68, Y * 1.035, z + 0.174), 1.39, 0.143, 2.43, dark);
        for (let j = 0; j < 6; j++)
          b(...L(-1.165 + j * 0.193, Y * 1.072, z + 0.19), 0.184, 0.086, 2.32, tint(wood, court(0.79, 1.18)));
        for (const h of [0.39, 1.38, 2.23]) b(...L(-0.68, Y * 1.096, z + h), 1.12, 0.071, 0.082, iron, 'ash');
        b(...L(-0.68, Y * 1.071, z - 0.089), 1.76, 0.86, 0.27, beam);
        b(...L(-0.68, Y * 1.056, z + 2.54), 1.73, 0.65, 0.14, wood);
        beamAt(L(-1.19, Y * 1.091, z + 0.41), L(-0.18, Y * 1.091, z + 2.24), 0.108, oak);
      }
      b(...L(0, 0, z + 5.063), 0.24, 6.45, 0.21, beam);
      b(...L(-0.71, -1.38, z + 4.15), 0.53, 0.61, 1.48, steel, 'stone');
      b(...L(-0.71, -1.38, z + 5.51), 0.61, 0.71, 0.18, stone, 'ash');
      mist(...L(-0.71, -1.38, z + 5.71), 3.7, 1.2, 2.2, 0.23, [87, 98, 118]);
      for (let j = 0; j < 12; j++) {
        const row = floor(j / 6);
        cask(x - 2.85 - row * 0.91, 0.72 + (j % 6) * 0.971, top + 0.036, court(0.93, 1.17), j % 3 === 0);
      }
      for (let j = 0; j < 3; j++) cask(-23.51 + j * 0.76, 5.79, top + 0.044, court(0.91, 1.15), j === 1);
      lamp(-20.94, 5.87, top + 1.47, 0.84);
      b(-20.94, 5.813, top + 1.33, 0.68, 1.127, 0.154, wood);
      beamAt([-20.94, 5.38, top + 0.75], [-20.94, 6.09, top + 1.36], 0.148, oak);
      for (let j = 0; j < 9; j++)
        drift(-24.57, court(-0.11, 5.28), top + 0.09, court(0.49, 1.43), court(0.38, 1.43), court(0.19, 0.62));
    }

    function windlass() {
      const x = -17,
        y = -6.28,
        z = top + 0.34,
        L = local(x, 0);
      // Sleeper ends, pegged decking, and the fenders of the landing.
      for (const d of sides) {
        b(x + d * 2.39, 0.24, z - 0.65, 0.55, 9.81, 0.49, wood);
        beamAt(L(d * 2.39, 0.54, z - 5.51), L(d * 2.39, -4.18, z - 0.34), 0.47, wood);
        b(x + d * 2.39, -4.38, z - 0.83, 0.65, 0.38, 1.05, wood);
        b(x + d * 2.39, -4.38, z - 0.01, 0.74, 0.46, 0.12, iron, 'ash');
        for (const h of [0.11, 0.24, 0.31, 0.55])
          b(x + d * 2.39, -4.38, z - 0.84 + h, 0.681, 0.41, 0.054, steel, 'ash');
      }
      for (let i = 0; i < 31; i++) {
        const v = i * 0.299 - 4.251;
        b(x, v, z - 0.221, 6.42 + court(-0.071, 0.074), 0.291, 0.221, tint(oak, court(0.63, 1.08)));
        for (const d of sides) {
          drum(x + d * 2.39, v, z, 0.041, 0.016, steel, 0.039, 'ash', 6);
          if (court() < 0.74) icicle(x + d * 3.16, v, z - 0.16, court(0.18, 1.41), court(0.026, 0.106));
          if (court() < 0.29) drift(x + d * 3.01, v, z, 0.37, 0.31, 0.089);
        }
      }
      for (const d of sides) {
        const U = x + d * 2.34;
        const p = (v, h, a = 0) => [U + d * a, v, z + h];
        for (const [v, h, a, l, w] of [
          [3.31, 0, 1.03, 10.5, 0.65],
          [-1.49, 0.02, 1.03, 10.5, 0.51],
          [4.51, 6.21, -6.91, 9.56, 0.63],
          [0.02, 2.31, -5.27, 8.94, 0.511],
          [-0.77, 1.21, -4.26, 0.11, 0.39],
          [4.47, 6.25, 2.61, 3.54, 0.41],
          [-3.61, 7.01, -1.62, 8.11, 0.26],
        ]) {
          const A = p(v, h),
            B = p(a, l);
          beamAt(A, B, w, oak); // dressed face
          for (const k of [0.055, 0.145, 0.791, 0.939]) {
            const u = lerp(A, B, k),
              q = lerp(A, B, k + 0.021);
            beamAt(u, q, w + 0.074, iron, w + 0.067, 'ash');
            axle(...lerp(u, q, 0.5), w + 0.159, 0.071, steel, 'ash', 7);
          }
        }
        beamAt(p(2.84, 2), p(-1.07, 2), 0.38, wood);
        for (const h of [2.91, 6.95, 9.68]) {
          const v = 1 - 0.244 * (10.49 - h),
            a = 1 + 0.22 * (10.49 - h);
          beamAt(p(v, h, 0.306), p(a, h, 0.306), 0.24, wood);
          for (const y of [v, a]) axle(...p(y, h), 0.97, 0.112, steel, 'ash', 7);
        }
        const topCap = p(1.05, 10.42);
        b(...topCap, 0.83, 0.88, 0.14, steel, 'ash');
        drift(...p(1, 10.56), 0.48, 0.57, 0.17);
        for (const a of [-0.21, 0.21]) {
          rope(p(0.87, 10.41, a), p(y - 0.11, 9.69, a), 0.077, 0.13);
          rope(p(1.28, 10.37, a), p(5.58, 0.23, a), 0.077, 0.14);
          rope(p(1.17, 10.45, a), p(2.36, 0.41, a + 0.66), 0.044, 0.18);
        }
        b(...p(5.59, -0.41), 0.53, 0.61, 1.29, wood);
        b(...p(5.59, 0.41), 0.63, 0.69, 0.14, iron, 'ash');
        for (let j = 0; j < 12; j++) {
          const v = 0.076 * j - 1.11;
          b(...p(v, 0.31), 0.64, 0.073, 0.056, hemp);
        }
        // Pulley blocks on the inside of the frame. The fall comes down
        // onto the yoke over the cage, the other end onto the drum.
        const W = x + d * 1.602;
        wheel(W, y, z + 9.39, 0.673, 0.196, 24, 8);
        for (const s of sides) {
          axle(W + s * 0.143, y, z + 9.39, 0.043, 0.742, wood);
          axle(W + s * 0.18, y, z + 9.39, 0.048, 0.36, steel, 'ash');
        }
        rope([W, y - 0.68, z + 9.41], [W, y - 0.68, z + 4.3], 0.103, 0.01, hemp, 1);
        rope([W, y + 0.66, z + 9.59], [W, 2.65, z + 1.86], 0.101, 0.043, hemp);
        rope([W, y - 0.68, z + 4.42], [W, y + 1.45, z + 3.1], 0.083, 0.089);
        rope([W, y - 0.68, z + 4.42], [W, y - 1.45, z + 3.1], 0.083, 0.069);
        b(W, y - 0.68, z + 4.076, 0.343, 0.412, 0.441, steel, 'ash');
        b(W, 2.79, z, 0.48, 0.54, 1.924, wood);
        b(W, 2.79, z + 1.74, 0.61, 0.64, 0.162, iron, 'ash');
        wheel(x + d * 2.139, 2.79, z + 1.62, 1.14, 0.176, 32, 8, true);
        // A low rail beside the projecting deck.
        for (let j = 0; j < 3; j++) b(x + d * 3.09, -4.17 + j * 1.48, z, 0.171, 0.171, 1.13, wood);
        for (const h of [0.46, 1.06]) beamAt(p(-4.33, h, 0.75), p(-1.11, h, 0.75), 0.131, oak);
      }
      for (const [v, h, w] of [
        [1.02, 9.37, 0.46],
        [4.05, 6.43, 0.41],
        [1.04, 10.41, 0.33],
      ]) {
        b(x, v, z + h, 5.75, w, w, oak);
        for (const d of sides)
          beamAt(L(2.37 * d, v - 0.24, z + h - 0.831), L(1.39 * d, v, z + h + 0.04), 0.253, wood);
      }
      axle(x, y, z + 9.39, 5.77, 0.223, iron, 'ash');
      axle(x, 2.79, z + 1.62, 5.81, 0.322, wood);
      axle(x, 2.79, z + 1.62, 3.11, 0.55, wood);
      for (let i = 0; i < 35; i++)
        axle(x - 1.51 + i * 0.089, 2.79, z + 1.62, 0.084, 0.591, tint(hemp, court(0.61, 1.09)), 'wood', 16);
      const C = local(x, y);
      b(x, -4.5, z - 0.054, 2.86, 0.467, 0.093, steel, 'ash');
      b(...C(0, -0.68, z + 4.18), 3.53, 0.218, 0.221, steel, 'ash');
      for (let j = 0; j < 18; j++) {
        b(...C(0, (j - 8.5) * 0.191, z - 0.219), 3.81, 0.183, 0.21, tint(wood, court(0.64, 1.12)));
      }
      for (const d of sides) {
        for (const h of [-0.27, 0.18, 0.89, 2.72, 3.08]) {
          const w = h === 0.89 ? 0.084 : 0.143;
          b(...C(d * 1.847, 0, z + h), 0.167, 3.47, w, steel, 'ash');
          b(...C(0, d * 1.663, z + h), 3.81, 0.173, w, steel, 'ash');
        }
        for (let j = 0; j < 14; j++) {
          const f = j / 13 - 0.5;
          const w = j === 0 || j === 13 ? 0.144 : 0.061;
          for (const [a, v] of [
            [d * 1.838, f * 3.312],
            [f * 3.661, d * 1.651],
          ]) {
            b(...C(a, v, z - 0.22), w, w, 3.41, iron, 'ash');
            b(...C(a, v, z + 2.68), w + 0.029, w + 0.029, 0.22, steel, 'ash');
            if (court() < 0.61) icicle(...C(a, v, z - 0.21), court(0.076, 0.631), court(0.017, 0.046));
          }
        }
        beamAt(C(d * 1.81, -1.61, z + 0.22), C(d * 1.81, -0.96, z + 0.88), 0.083, iron);
        for (const h of [1.01, 2.44]) b(...C(d * 1.846, -0.88, z + h), 0.236, 0.476, 0.096, steel, 'ash');
        beamAt(C(d * 1.76, -1.51, z + 3.11), C(-d * 1.76, 1.51, z + 3.11), 0.093, iron);
      }
      // A small bell beside the cage. A separate line leads to the well.
      b(x + 3.09, -3.22, z, 0.151, 0.22, 2.064, oak);
      b(x + 3.09, -3.39, z + 1.93, 0.178, 0.69, 0.112, oak);
      for (const [a, r, r2, d] of [
        [1.53, 0.264, 0.17, 0.086],
        [1.615, 0.17, 0.134, 0.18],
        [1.792, 0.134, 0.028, 0.112],
      ])
        drum(x + 3.09, -3.621, z + a, r, d, rgb(0x5c4c36), r2, 'gold', 14);
      drum(x + 3.09, -3.621, z + 1.44, 0.047, 0.21, iron, 0.047, 'ash', 7);
      rope([x + 3.09, -3.62, z + 1.51], [x + 3.41, -5.09, 2.1], 0.044, 0, hemp, 1);
      lamp(x + 3.09, -4.17, z + 1.13, 0.77);
    }
    warmingHouse();
    windlass();
    // A reserve of chopped billets and tinder next to the watch fire.
    for (const [x, y, z] of [
      [-5.17, 18.79, top + 0.029],
      [33.1, 19.04, top + 0.032],
    ]) {
      const L = local(x, y, 0.19);
      for (const d of sides) b(...L(0.61 * d, 0, z), 0.119, 1.39, 0.161, wood, 'wood', 0.19);
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 6 - i; j++) {
          const p = (h) => L(h, (j - (5 - i) / 2) * 0.173, z + 0.207 + 0.147 * i);
          beamAt(p(court(-1, -0.77)), p(court(0.71, 1)), 0.163, tint(oak, court(0.75, 1.14)), 0.176);
        }
      for (const s of sides) b(...L(0.48 * s, 0.564, z + 0.01), 0.132, 0.126, 0.774, oak);
      drift(x, y, z + 0.787, 0.86, 0.27, 0.15);
      cask(x - 1.42, y - 0.24, z, 1.14);
      cask(x - 2.27, y - 0.68, z, 0.962, true);
    }
    // Fires are deliberately aligned between the film and panorama.
    for (const [x, y, s] of [
      [-1.6, 18.28, 1.24],
      [-11, 0.33, 1.17],
      [-31, 18, 0.97],
      [-54, 1, 0.97],
      [35, 18.3, 0.96],
      [112, 1, 1.2],
    ]) {
      const z = x === -1.6 ? 213.515 : height(x) + 0.083;
      drum(x, y, z - 0.237, 0.772 * s, 0.24, iron, 0.701 * s, 'ash', 11);
      brazier(x, y, z, s);
      for (let j = 0; j < 19; j++) {
        const p = point(x, y, z - 0.061, court(0.61, 1.08) * s, court(0, turn));
        b(
          ...p,
          court(0.052, 0.15),
          court(0.04, 0.31),
          court(0.045, 0.15),
          court() < 0.5 ? iron : coal,
          'ash',
          court(0, turn),
        );
      }
    }
    mist(-1.6, 18.28, 215.16, 4.8, 1.16, 1.9, 0.26, [75, 86, 117]);
    mist(35, 18.3, 214.48, 6.6, 1.85, 2.4, 0.2, [73, 84, 108]);
    mist(112, 1, 214.86, 7.3, 2.9, 1.69, 0.2, [72, 86, 105]);

    // The old engine has stood here so long that ice has swallowed
    // its runners and half the severed throwing arm (Tyrion III).
    function engine() {
      const x = -68,
        y = 8,
        z = height(x) - 0.27,
        L = local(x, y, -0.591);
      for (const d of sides) {
        const v = d * 2.32;
        b(...L(0, v, z), 10.85, 1.161, 1.17, wood, 'wood', -0.591);
        for (const s of sides) {
          const A = L(s * 4.05, v, z + 0.49),
            B = L(0, v, z + 10.81);
          beamAt(A, B, 0.816, oak);
          for (const t of [0.089, 0.418, 0.747, 0.939]) {
            beamAt(lerp(A, B, t), lerp(A, B, t + 0.043), 0.891, iron, 0.94, 'ash');
            const p = lerp(A, B, t + 0.027);
            b(...p, 0.231, 1.079, 0.224, steel, 'ash', -0.591);
          }
          beamAt(L(s * 4.37, v, z + 0.76), L(s * 0.01, v, z + 4.53), 0.53, wood);
          beamAt(L(s * 4.91, v, z + 0.91), L(s * 4.91, -v, z + 0.91), 0.49, oak);
          b(...L(s * 4.87, v, z), 0.278, 1.29, 1.39, steel, 'ash', -0.591);
          b(...L(s * 4.87, v, z + 1.23), 0.53, 1.35, 0.14, wood, 'wood', -0.591);
          drift(...L(s * 4.44, v, z + 1.17), 1.27, 0.53, 0.27);
          drift(...L(s * 4.23, v, z + 0.29), 3.49, 1.61, 0.91);
        }
        beamAt(L(0, v, z + 0.62), L(0.03, v, z + 11.18), 0.97, wood);
        for (const [w, h] of [
          [2.97, 3.54],
          [0.98, 8.94],
        ])
          beamAt(L(-w, v, z + h), L(w, v, z + h), 0.49, oak);
        drift(...L(0, v, z + 11.18), 0.62, 0.65, 0.23);
        rope(L(0, v, z + 10.16), L(-4.77, v, z + 0.84), 0.122, 0.45);
        rope(L(0, v, z + 8.66), L(4.71, v, z + 1.04), 0.101, 0.76);
        for (let j = 0; j < 20; j++)
          icicle(...L(court(-0.36, 0.41), court(-2.51, 2.52), z + 8.91), court(0.22, 1.53), court(0.041, 0.177));
      }
      for (const h of [3.69, 9.37]) {
        beamAt(L(0, -3.14, z + h), L(0, 3.14, z + h), 0.966, oak);
        for (let j = 0; j < 21; j++)
          b(
            ...L(0, (j - 10) * 0.13, z + h - 0.522),
            1.054,
            0.097,
            1.05,
            tint(hemp, court(0.46, 1.11)),
            'wood',
            -0.591,
          );
        for (const d of sides) {
          b(...L(0, d * 2.91, z + h - 0.63), 1.321, 0.336, 1.27, steel, 'ash', -0.591);
          beamAt(L(0, d * 2.54, z + h - 1.621), L(0, d * 0.63, z + h), 0.437, wood);
        }
      }
      // A seized counterpoise hub and the remnant of the sling.
      rope(L(0.34, -2.36, z + 8.81), L(0.37, 2.39, z + 8.94), 0.128, 2.97, hemp, 18);
      rope(L(0.35, -2.26, z + 8.81), L(0.39, 2.32, z + 8.94), 0.08, 3.31, dark, 18);
      for (const d of sides) {
        beamAt(L(0.11, d * 2.39, z + 8.92), L(0.21, d * 1.07, z + 7.61), 0.38, wood);
        rope(L(0, d * 2.61, z + 10.16), L(4.41, -d * 2.41, z + 1.12), 0.11, 0.34, hemp, 16);
        b(...L(0, d * 2.34, z + 10.64), 1.29, 1.29, 0.34, iron, 'ash', -0.591);
      }
      const A = L(-1, 4.2, z + 0.49),
        B = L(16.73, 2.33, z + 0.66);
      beamAt(A, B, 1.07, oak);
      for (const f of [0.09, 0.34, 0.78, 0.85, 0.904, 0.973])
        beamAt(lerp(A, B, f), lerp(A, B, f + 0.018), 1.156, steel, 1.142, 'ash');
      for (let i = 0; i < 17; i++)
        drift(...lerp(A, B, court()), court(0.69, 2.58), court(0.47, 2.17), court(0.28, 1.19));
      wheel(...L(4.67, -1.35, z + 1.28), 1.55, 0.231, 24, 8, true);
      axle(...L(4.29, -1.35, z + 1.28), 3.49, 0.191, steel, 'ash', 8);
    }
    engine();

    // Twelve parallel returns, with each alternate run clear of the
    // other in plan. A rested tread is longer, never taller. Oak struts
    // socket into the ice beneath each rest and turning platform.
    function stairs() {
      const floors = 12,
        groups = 6,
        count = 18,
        span = 49.6,
        run = span / groups,
        landing = 1.36,
        length = (run - landing) / count,
        rise = (top + 0.21) / (floors * groups * count),
        rail = 1.12;
      const axis = (j) => -8.1 - 15.5 * sqrt(1 - j / floors);
      const X = (j) => (j % 2 ? -86.3 : -36.7);
      const deck = (j) => 0.11 + (j * (top + 0.21)) / floors;
      const brace = (x, y, z, thick) => {
        beamAt([x, y - 0.51, z - 0.57], [x, 1.46, z - 0.57], thick, oak);
        beamAt([x, y - 0.39, z - 0.62], [x, 2.21, z - 8.91], thick * 0.88, wood);
        beamAt([x, y + 0.196, z - 0.57], [x, y + 0.196, z - 2.21], thick, oak);
        b(x, y - 0.451, z - 0.92, thick * 1.14, 0.239, 0.671, iron, 'ash');
        icicle(x, y - 0.47, z - 0.67, court(0.91, 4.38), court(0.17, 0.48));
      };
      for (let j = 0; j <= floors; j++) {
        const sign = j % 2 ? -1 : 1,
          x = X(j) + sign * 2.39,
          y = axis(j),
          h = deck(j);
        b(x, y, h - 0.474, 4.82, 7.53, 0.496, wood);
        for (const d of sides) {
          if (j) brace(x + d * 2.066, y - 3.59, h, 0.79);
          if ((j === 0 && d < 0) || (j === floors && d > 0)) continue;
          const Y = y + d * 3.75;
          for (const u of [-2.21, 0, 2.21]) b(x + u, Y, h - 0.18, 0.17, 0.17, 1.339, oak);
          for (const z of [0.54, rail]) b(x, Y, h + z, 4.87, 0.179, 0.176, oak);
        }
        for (let i = 0; i < 5; i++) {
          const Y = y + (i - 2) * 1.74,
            X = x + sign * 2.336;
          b(X, Y, h - 0.33, 0.196, 0.181, 1.62, oak);
          drift(X, Y, h, 0.41, 0.81, 0.26);
        }
        for (const z of [0.59, rail]) b(x + sign * 2.332, y, h + z, 0.188, 7.49, 0.18, oak);
        if (!(j % 2) || j === 5) lamp(x + sign * 2.221, y - 3.72, h + 1.29, 0.97);
        if (j === floors) {
          for (const d of sides) {
            beamAt([x + d * 1.9, y + 3.46, h - 0.324], [x + d * 1.9, 1.09, h - 0.324], 0.427, oak);
            beamAt([x + d * 1.91, y + 3.34, h + rail], [x + d * 1.91, 1.04, h + rail], 0.194, oak);
            for (let k = 0; k < 4; k++)
              b(x + d * 1.91, y + 3.48 + 1.83 * k, h - 0.29, 0.162, 0.169, rail + 0.43, oak);
          }
          for (let k = 0; k < 16; k++)
            b(x, y + 3.86 + k * 0.353, h - 0.231, 4.021, 0.336, 0.231, tint(oak, court(0.68, 1.17)));
          continue;
        }
        const P = (u, v, l) => [X(j) - sign * u, mix(y, axis(j + 1), u / span) + sign * 1.68 + v, h + l];
        for (let g = 0; g < groups; g++) {
          const u = g * run,
            v = (g + 1) * run - landing,
            w = g * count * rise;
          if (g) brace(...P(u - 0.524, -1.591, w), 0.56);
          for (let k = 0; k < count; k++) {
            const A = P(u + (k + 0.5) * length, 0, w + rise * (k + 1));
            b(A[0], A[1], A[2] - 0.147, length + 0.033, 3.107, 0.159, tint(oak, court(0.72, 1.09)));
            if (court() < 0.31)
              b(A[0], A[1] - 1.29, A[2], length + 0.071, court(0.31, 0.67), court(0.02, 0.107), snow, 'snow');
          }
          const level = w + count * rise;
          b(...P(v + landing * 0.5, 0, level - 0.241), landing + 0.063, 3.181, 0.248, wood);
          for (const side of sides) {
            const a = side * 1.48;
            for (const [z, d] of [
              [-0.286, 0.394],
              [rail, 0.153],
              [0.561, 0.103],
            ]) {
              beamAt(P(u, a, w + z), P(v, a, level + z), d, wood);
              beamAt(P(v, a, level + z), P(v + landing, a, level + z), d, wood);
            }
            for (let k = 0; k <= 3; k++)
              b(...P(mix(u, v, k / 3), a, w + (k * count * rise) / 3 - 0.281), 0.157, 0.159, 1.57, oak);
            for (let k = 0; k < 3; k++) {
              const l = court();
              icicle(...P(mix(u, v, l), a, w + count * rise * l - 0.279), court(0.41, 2.21), court(0.093, 0.214));
            }
          }
        }
      }
    }
    if (!wild) stairs();

    // The King's Tower is seen both from its own north battlements
    // (Jon VII) and from the Wall. Leave the gap toward the stair open.
    function kingsRoof() {
      const x = 7,
        y = -266.16,
        z = 26.38,
        r = 7.21,
        rough = stream(84721);
      tower(x, y, 0, r - 0.49, z, { bare: true, rows: 4, lit: 0.16, frieze: 0.61, n: 36 });
      drum(x, y, z - 0.16, r + 0.316, 0.15, dark, r + 0.316, 'ash', 36);
      function blockAt(u, v, h, w, d, f, c, a = 0) {
        const L = local(u, v, a);
        const cut = rough(0.035, 0.106);
        const ring = (q, t) =>
          [
            [-d + q, -w + cut],
            [-d + cut, -w + q],
            [d - cut, -w + q],
            [d - q, -w + cut],
            [d - q, w - cut],
            [d - cut, w - q],
            [-d + cut, w - q],
            [-d + q, w - cut],
          ].map(([x, y]) => L(x, y, t));
        const A = ring(0.004, h),
          B = ring(0.004, h + f - 0.041),
          C = ring(0.041, h + f);
        F(C, tint(c, 1.12), 'ash');
        for (let j = 0; j < 8; j++) {
          const k = (j + 1) % 8;
          F([A[j], A[k], B[k], B[j]], c, 'ash');
          F([B[j], B[k], C[k], C[j]], tint(c, 1.21), 'ash');
        }
      }
      const N = 36;
      for (let i = 0; i < N; i++) {
        const a = (turn * i) / N,
          L = local(x, y, PI / 2 + a);
        for (let j = 0; j < 3; j++) {
          const A = local(x, y, PI / 2 + a + ((j % 2) * PI) / N);
          blockAt(
            ...A(r - 0.114, 0, z + j * 0.243),
            0.626,
            0.37,
            0.242,
            tint(pale, rough(0.62, 1.14)),
            PI / 2 + a + ((j % 2) * PI) / N,
          );
        }
        blockAt(...L(r - 0.135, 0, z + 0.719), 0.638, 0.437, 0.193, tint(pale, rough(0.84, 1.17)), PI / 2 + a);
        if (!(i % 2)) {
          if (rough() < 0.71) drift(...L(r - 0.161, 0.155, z + 0.907), 0.517, 0.36, 0.078);
          continue;
        }
        for (let j = 0; j < 3; j++)
          blockAt(
            ...L(r - 0.139, 0.01, z + 0.91 + j * 0.244),
            0.487,
            0.369,
            0.239,
            tint(pale, rough(0.67, 1.13)),
            PI / 2 + a,
          );
        blockAt(...L(r - 0.132, 0, z + 1.642), 0.549, 0.434, 0.158, tint(pale, rough(0.87, 1.17)), PI / 2 + a);
        if (rough() < 0.94)
          drift(...L(r - 0.051, 0.095, z + 1.796), 0.57, 0.412, rough(0.039, 0.147), snow, 'snow', a);
        drift(...L(r - 0.741, 0.18, z - 0.011), 0.981, 0.711, rough(0.15, 0.43));
        for (let j = 0; j < 3; j++)
          icicle(...L(r + 0.304, rough(-0.42, 0.42), z + 1.712), rough(0.111, 0.508), rough(0.016, 0.038));
      }
      // Offset paving, soot-dark mortar and the iron-bound oak hatch.
      for (let j = -9; j <= 9; j++)
        for (let i = -6; i <= 6; i++) {
          const u = (i + (j % 2) * 0.5) * 1.13,
            v = j * 0.729;
          if (hypot(u, v) > r - 0.22) continue;
          blockAt(x + u, y + v, z - 0.091, 0.359, 0.553, 0.107 + rough(0, 0.026), tint(steel, rough(0.74, 1.11)));
        }
      const q = local(x - 1.42, y - 3.68, 0.22);
      b(...q(0, 0, z + 0.029), 2.52, 2.38, 0.201, coal, 'ash', 0.22);
      for (let j = 0; j < 9; j++)
        b(...q(0.261 * (j - 4), 0, z + 0.211), 0.246, 2.22, 0.094, tint(oak, rough(0.75, 1.17)), 'wood', 0.22);
      for (const d of sides) {
        b(...q(0, d * 0.836, z + 0.281), 2.29, 0.132, 0.093, iron, 'ash', 0.22);
        for (let j = 0; j < 9; j++)
          drum(...q(0.26 * (j - 4), d * 0.836, z + 0.373), 0.049, 0.039, steel, 0.033, 'ash', 7);
      }
      for (const [u, v] of [
        [4.39, 2.1],
        [4.86, 1.07],
        [-5.21, 1.87],
      ])
        cask(x + u, y + v, z + 0.042, 1.181, v > 2);
      brazier(x - 4.62, y - 0.61, z + 0.051, 0.91);
      lamp(x + 4.39, y + 2.1, z + 1.224, 0.81);
      const rack = local(x + 4.37, y - 3.09, 0.22);
      for (const d of sides) {
        b(...rack(d * 0.68, 0, z), 0.132, 0.16, 1.63, wood, 'wood', 0.22);
        b(...rack(d * 0.68, 0, z + 0.061), 0.177, 0.91, 0.168, oak, 'wood', 0.22);
      }
      for (const h of [0.31, 1.37]) b(...rack(0, 0, z + h), 1.51, 0.123, 0.143, oak, 'wood', 0.22);
      for (let j = 0; j < 6; j++) {
        const u = (j - 2.5) * 0.213,
          h = rough(1.9, 2.17);
        const A = rack(u, 0.291, z + 0.053),
          B = rack(u + 0.016, -0.01, z + h);
        beamAt(A, B, 0.048, oak);
        drum(...B, 0.074, 0.226, steel, 0.016, 'ash', 5);
      }
      // A sheltered light toward the stair, and a coil of frozen rope.
      lamp(...local(x, y, (PI * 5) / 18)(r - 0.19, 0, z + 0.91), 0.81);
      const Q = local(x - 3.37, y + 3.26);
      for (let i = 0; i < 112; i++) {
        const q = (j) =>
          point(...Q(0, 0, z + 0.081 + (0.061 * j) / 24), 0.536 + 0.05 * cos(j * 0.41), (turn * j) / 24);
        beamAt(q(i), q(i + 1), 0.064, hemp);
      }
    }
    // Slim crumbling Lance and listing Hardin's Tower, made as courses
    // around a tapering, displaced axis. These are older than the keeps.
    function brokenTower(x, y, r, h, lean = 0) {
      const R = stream(9163 + floor(x)),
        n = 32;
      const P = (a, z, u = 0) => point(x + z * lean, y + z * lean * 0.29, z, r * (1.12 - (0.12 * z) / h) + u, a);
      for (let l = 0; l < 12; l++) {
        const z = (l * h) / 12,
          w = z + h / 12;
        for (let j = 0; j < n; j++) {
          const a = (turn * j) / n,
            t = a + turn / n;
          F([P(a, z), P(t, z), P(t, w), P(a, w)], tint(stone, R(0.89, 1.11)), 'stone');
          if (l === 1 || l === 8 || l === 11) {
            F([P(a, w - 0.71), P(t, w - 0.71), P(t, w - 0.31, 0.36), P(a, w - 0.31, 0.36)], steel, 'ash');
            F([P(a, w - 0.31, 0.36), P(t, w - 0.31, 0.36), P(t, w, 0.36), P(a, w, 0.36)], pale, 'ash');
            F([P(a, w, 0.36), P(t, w, 0.36), P(t, w), P(a, w)], steel, 'ash');
          }
          if (l > 2 && (j + 2 * l) % 5 === 0 && R() > 0.49) {
            const c = (a + t) * 0.5;
            windowAt(
              ...P(c, z + 1.16, 0.19),
              -sin(c),
              cos(c),
              l === 11 ? 0.581 : 0.341,
              1.58,
              lean ? 0 : 0.139,
              true,
            );
          }
        }
      }
      drum(x + lean * h, y + lean * h * 0.29, h - 0.33, r, 0.36, steel, r, 'ash', 32);
      for (let j = 0; j < n; j++) {
        const a = (turn * j) / n;
        for (let i = 0; i < max(0, floor(1.06 + 1.47 * cos(2 * a) + R(0.09, 3.8))); i++) {
          const A = P(a, h + i * 0.41, -0.36);
          b(...A, 1.12, r * 0.197, 0.389, tint(stone, R(0.72, 1.31)), 'ash', a);
          if (i === 2) drift(...P(a, h + 1.21, -0.19), 0.54, 0.79, 0.162);
        }
        b(...P(a, h - 2.37, 0.08), 0.69, 0.55, 2.09, steel, 'ash', a);
        for (let i = 0; i < 3; i++) {
          const s = R(0.13, 0.74);
          b(
            ...P(a, 0, R(r * 0.14, r * 0.66)),
            s * 1.46,
            s * 1.18,
            s,
            tint(steel, R(0.66, 1.26)),
            'ash',
            R(0, turn),
          );
        }
      }
    }
    function village() {
      const rand = stream(51094);
      kingsRoof();
      brokenTower(37, -107, 9.42, 69);
      brokenTower(-103, -123, 10.36, 36, -0.17);
      tower(-63, -118, 0, 12.34, 39, { c: stone, roof: 14, lit: 0.116, rows: 5 });
      tower(-41, -66, 0, 10.63, 22, { c: stone, roof: 8, lit: 0.149, rows: 4 });
      tower(83, -54, 0, 15.1, 24, { lit: 0.101, teeth: 25 });
      tower(-37, -223, 0, 14.55, 32, { foot: 16.61, c: stone, lit: 0.271, teeth: 21 });
      tower(128, -139, 0, 9.54, 34, { roof: 15, lit: 0.059, rows: 4 });
      // Smoke from the common hall and smithy, plainer outlying stores.
      function keep(x, y, w, d, h, a, chance = 0.09, style = 'frame') {
        const L = local(x, y, a),
          timber = style === 'frame' || style === 'hall',
          pitch = d * rand(0.39, 0.58);
        const c = tint(timber ? oak : stone, rand(0.88, 1.23));
        house(x, y, 0, w, d, h, a, c, tint(blue, rand(0.66, 1.24)), {
          mat: timber ? 'wood' : 'stone',
          timber,
          pitch,
          lit: chance,
          hip: style === 'store' ? d * 0.31 : 0,
          rows: style === 'hall' ? 1 : max(1, floor(h / 5)),
          arch: style === 'hall',
          tall: style === 'hall' ? 2.43 : 1.76,
          size: style === 'hall' ? 1.09 : 0.651,
          flue: false,
        });
        const flue = chance > 0.169;
        if (flue)
          for (const e of style === 'hall' ? sides : [1]) {
            const P = (u, v, z) => L(u + w * 0.321 * e, v, z);
            const t = h + pitch + 2.09;
            b(...P(0, 0, h), 1.69, 1.73, pitch + 2.02, steel, 'stone', a);
            b(...P(0, 0, t - 0.86), 1.93, 2.01, 0.57, stone, 'ash', a);
            b(...P(0, 0, t - 0.14), 1.441, 1.561, 0.11, coal, 'ash', a);
            mist(...P(0, 0, t), rand(9, 24), rand(2, 5.1), rand(5, 11), 0.182, [74, 85, 104]);
          }
        for (const s of sides) {
          // Snow ridges lap over the eaves. Wooden end frames and braces.
          const end = (v, z) => L(s * (w * 0.5 + 0.32), v, z);
          for (const d1 of sides) {
            beamAt(end(0, h + pitch + 0.19), end((d * 0.5 + 0.61) * d1, h - 0.14), 0.295, wood);
            if (timber) beamAt(end(0, h + pitch * 0.85), end(d * 0.34 * d1, h - 0.07), 0.19, oak);
          }
          if (timber) beamAt(end(0, h - 0.31), end(0, h + pitch), 0.298, wood);
          for (let i = 0; i < w / 1.76; i++) {
            const u = rand(-w * 0.479, w * 0.479);
            const A = L(u, s * (d * 0.5 + 0.23), h + 0.04);
            const v = rand(0.04, 0.77),
              tri = L(u, s * (d * 0.5 + 0.3) * (1 - v), h + pitch * v + 0.081);
            F(
              [A, L(u + rand(0.23, 1.49), s * (d * 0.5 + 0.23), h + 0.04), tri],
              tint(snow, rand(0.67, 0.92)),
              'snow',
            );
            drift(...A, rand(0.36, 1.71), 0.37, rand(0.13, 0.421), snow, 'snow', a, 6);
          }
          if (style === 'hall' || (style === 'frame' && h > 8)) {
            const len = style === 'hall' ? w * 0.79 : w * 0.31,
              dv = s * (d * 0.5 + 1.61),
              base = h * 0.467;
            b(...L(0, dv, base), len, 3.52, 0.47, wood, 'wood', a);
            const cnt = floor(len / 3.03);
            for (let j = 0; j <= cnt; j++) {
              const u = len * (j / cnt - 0.5),
                v = s * (d * 0.5 + 3.06);
              b(...L(u, v, 0), 0.32, 0.32, base + 1.31, wood, 'wood', a);
              beamAt(L(u, v, base - 1.47), L(u, s * (d * 0.5 + 0.57), base), 0.218, oak);
            }
            b(...L(0, s * (d * 0.5 + 3.06), base + 1.28), len + 0.21, 0.146, 0.183, oak, 'wood', a);
          }
        }
        for (const s of sides) {
          const end = L((w * 0.5 + 0.41) * s, 0, 0.02);
          b(...end, 0.19, 2.27, 3.52, coal, 'wood', a);
          b(...L((w * 0.5 + 0.65) * s, 0, 3.46), 1.471, 3.18, 0.37, oak, 'wood', a);
          if (chance > 0.2 && rand() < 0.631) lamp(...L((w * 0.5 + 0.65) * s, 1.61, 2.16), 1.01);
        }
        if (chance > 0.21)
          for (const s of sides)
            for (let j = 0; j < 3; j++) {
              const q = L(w * 0.43 * s + rand(-2, 2), s * (d * 0.5 + 1.17), 0);
              b(...q, 1.161, 1.17, rand(0.87, 1.61), oak, 'wood', a + rand(-0.18, 0.18));
            }
      }
      keep(65, -164, 46, 19, 17, 0.268, 0.61, 'hall');
      keep(103, -102, 43, 17, 14, -0.33, 0.24, 'stone');
      keep(126, -211, 31, 14, 9, 0.21, 0.128);
      keep(78, -225, 36, 14, 11, -0.29, 0.341);
      keep(39, -219, 21, 15, 17, -0.18, 0.43);
      keep(142, -76, 24, 17, 21, 0.11, 0.08);
      keep(146, -41, 18, 14, 9, 0.18, 0.05, 'store');
      keep(-77, -178, 44, 16, 14, -0.11, 0.34);
      keep(-124, -196, 26, 17, 12, 0.66, 0.058, 'stone');
      keep(-76, -232, 29, 14, 9, 0.17, 0.176);
      keep(-31, -158, 20, 13, 9, 0.37, 0.27);
      keep(-114, -74, 36, 17, 13, 0.18, 0.276);
      keep(-149, -117, 21, 13, 8, -0.52, 0.067, 'store');
      keep(-156, -154, 22, 13, 8, -0.52, 0.021, 'store');
      keep(-85, -46, 17, 13, 9, -0.31, 0.153);
      keep(49, -59, 18, 12, 8, 0.13, 0.36);
      keep(20, -53, 18, 14, 11, 0.12, 0.19, 'stone');
      keep(17, -179, 17, 15, 8, 0.27, 0.11);
      keep(96, -184, 18, 14, 8, -0.28, 0.071, 'store');
      keep(-85, -276, 35, 15, 8, -0.21, 0.113, 'store');
      keep(62, -282, 24, 14, 9, 0.32, 0.073, 'stone');
      keep(-31, -286, 27, 17, 12, 0.17, 0.25);
      for (let i = 0; i < 8; i++) {
        const y = -89 - i * 3.37;
        for (let j = 0; j < 13; j++) {
          const x = 177 + j * 2.61;
          drift(x, y, 0.031, 0.89, 1.42, 0.51, steel, 'ash', 0, 6);
          b(x, y + 0.91, 0, 0.87, 0.316, rand(0.71, 1.61), pale, 'ash', rand(-0.14, 0.14));
        }
      }
      for (const [x, y] of [
        [-96, -157],
        [-107, -94],
        [85, -141],
        [-15, -239],
        [43, -139],
        [37, -83],
        [-12, -56],
        [-48, -193],
        [-5, -193],
        [-11, -122],
        [-27, -31],
        [17, -26],
        [31, -208],
        [64, -203],
        [-138, -174],
        [-146, -57],
      ]) {
        const k = rand(0.94, 1.281);
        brazier(x, y, 0.021, k);
        glow(x, y, 1.21 * k, 9.43, 0.471);
        pool(x, y, 1.67 * k, 11.31, 0.31);
      }
      // Bell pull, well, hinge posts and the dark entrance to the tunnel.
      b(-13.59, -5.09, 0, 0.259, 0.26, 2.46, oak);
      drum(-20, -14, 0, 1.92, 1.19, stone, 1.91);
      drum(-20, -14, 1.19, 1.41, 0.039, coal, 1.41, 'ash', 16);
      for (const s of sides) b(-20 + 1.62 * s, -14, 0.34, 0.31, 0.31, 3.78, oak);
      axle(-20, -14, 3.1, 3.76, 0.21, wood);
      tileRoof(-20, -14, 3.89, 5.41, 3.67, 1.46, blue);
      b(4, -11.72, 0.05, 6.32, 7.39, 6.1, stone);
      b(4, -15.521, 0, 3.18, 0.41, 4.76, coal, 'wood');
      for (let j = 0; j < 11; j++) b(2.58 + j * 0.28, -15.86, 0.02, 0.094, 0.084, 4.76, steel, 'ash');
      for (const d of sides) lamp(4 + d * 2.51, -15.92, 3.81, 1.301);
    }
    if (!wild) village();

    const distance = (x, y) => hypot(x - east, y - n);
    const road = (y) =>
      -10.1 + 2.3 * sin(y * 0.021) + clamp((-y - 264) / 316) * (51 * sin(y * 0.0061) + 24 * sin(y * 0.0034));
    const streamY = (x) => -1107 - 43 * sin(x * 0.016) + 101 * cos(x * 0.007) + x * 0.19;
    const foothills = (x, y) => {
      const ax = abs(x),
        far = clamp((hypot(ax * 1.38, (y + 131) * 1.5) - 291) / 611);
      const hills =
        11 * (1 + sin(0.019 * x + 0.008 * y) * cos(0.013 * y - 0.007 * x)) +
        26 * (1 + sin(0.0051 * x + 0.0007 * y) * cos(0.003 * y + 0.0019 * x)) +
        3.13 * (1 + sin(0.043 * x + 0.031 * y) * cos(0.083 * y - 0.021 * x));
      const rift = clamp(abs(y - streamY(x)) * 0.012),
        roadbed = clamp(abs(x - road(y)) * 0.011);
      return 0.031 + hills * far * (0.28 + 0.72 * rift) * (0.59 + 0.41 * roadbed);
    };
    const clearing = (x) => 819 + 33 * sin(0.031 * x) + 18 * cos(0.089 * x) - 21 * sin(0.007 * x);
    const northGround = (x, y) => {
      const r = hypot(x, y - 884);
      const high = clamp((y - 919) / 561),
        bank = clamp(abs(x) * 0.006) * clamp((y - 689) / 117);
      const s =
        0.45 +
        0.21 * cos(y * 0.24 + x * 0.061) +
        0.16 * cos(x * 0.122 - y * 0.026) +
        0.14 * sin(x * 0.074 + y * 0.037);
      const terrain =
        high *
        (53 +
          31 * cos(0.0043 * x - 0.0025 * y) +
          17 * sin(0.009 * x + 0.01 * y) +
          6 * cos(0.046 * y + 0.027 * x));
      const slope = clamp((852 - y) / 283);
      const gust = 0.072 + 0.043 * sin(y * 1.021 + x * 0.481) + 0.037 * sin(y * 0.923 - x * 0.713);
      return (
        0.029 +
        clamp(r * 0.13) *
          (s +
            0.12 +
            bank * 4.3 +
            terrain +
            slope * (1.8 + 1.6 * cos(0.031 * x + 0.003 * y) * sin(0.037 * y) + 2.4 * clamp(abs(x) * 0.0021)) +
            gust)
      );
    };
    // Two discontinuous meshes stop under the Wall. Refine them around
    // the settlement and forest observer rather than drawing a flat plate.
    function terrain(northSide) {
      const sample = northSide ? northGround : foothills,
        sz = northSide ? 239 : 169;
      const mesh = stream(northSide ? 921136 : 6129),
        size = northSide ? 1.6 : 4.7;
      const f = (i) => size * i + (northSide ? 0.000296 : 0.000719) * i ** 3;
      let last;
      for (let i = northSide ? -131 : 0; i <= sz; i++) {
        const row = [];
        for (let j = -sz; j <= sz; j++) {
          const x = f(j + mesh(-0.179, 0.179)),
            y = (northSide ? 884 : 2) + (northSide ? 1 : -1) * f(i + mesh(-0.181, 0.181)),
            z = sample(x, y);
          const P = [x, y, z];
          row.push(P);
          if (!last || j === -sz) continue;
          const k = j + sz,
            A = last[k - 1],
            B = last[k],
            C = row[k - 1];
          const dy = clearing(x) - y;

          if (northSide) {
            const pal = lerp(
              rgb(0x28364c),
              rgb(0x4c6077),
              clamp((dy + 101 + 13 * sin(0.063 * x) + 19 * cos(0.049 * y)) * 0.0073),
            );
            F(
              [A, B, P, C],
              tint(pal, mesh(0.961, 1.043) + 0.047 * cos(x * 0.047 - y * 0.039) + 0.061 * sin(y * 0.048)),
              'earth',
            );
          } else {
            const r = hypot(x * 0.97, (y + 137) * 1.04);
            const onset = clamp(
              (r - 107 + 37 * sin(0.026 * x + y * 0.011) + 12 * cos(0.041 * y - 0.069 * x)) * 0.0076,
            );
            const cells =
              0.056 * sin(0.049 * x + 0.042 * y) + 0.069 * cos(0.031 * y) + 0.073 * cos(x * 0.05 - 0.016 * y);
            F([A, B, P, C], tint(lerp(rgb(0x353c47), rgb(0x435773), onset), mesh(0.96, 1.04) + cells), 'earth');
          }
        }
        last = row;
      }
    }
    // Narrow, partially snowed-in tracks to the gate and the outbuildings.
    function path(points, w, h = 0.065, col = rgb(0x465269)) {
      let last;
      for (let j = 0; j < points.length; j++) {
        const [x, y] = points[j],
          A = points[max(0, j - 1)],
          B = points[min(points.length - 1, j + 1)];
        const a = Math.atan2(B[1] - A[1], B[0] - A[0]);
        const row = [-1, -0.72, 0.72, 1].map((s) => point(x, y, h, w * s, a + PI * 0.5));
        if (last)
          for (let k = 1; k < row.length; k++)
            F([last[k - 1], last[k], row[k], row[k - 1]], tint(col, k === 2 ? 1 : 0.8), 'earth');
        last = row;
      }
    }
    function distantFir(x, y, z, h, c, rnd, thin = false) {
      // Torn edges in silhouette avoid a row of perfect cones at distance.
      const facing = Math.atan2(y - n, x - east) + PI * 0.5,
        L = local(x, y, facing),
        w = h * rnd(0.114, 0.23);
      const d = distance(x, y);
      const steps = d < 690 ? 9 : thin ? 3 : 6;
      F([L(-h * 0.027, 0, z), L(h * 0.027, 0, z), L(0, 0, z + h)], dark, 'wood');
      for (let i = 0; i < steps; i++) {
        const f = i / steps,
          t = (i + 1) / steps,
          u = w * (1 - 0.79 * f);
        const H = z + h * (0.12 + f * 0.79),
          k = rnd(0.82, 1.11);
        F(
          [L(-u * k, 0, H), L(u * 0.81, 0, H + 0.051 * h), L(0.021 * h, 0, z + h * min(1, 0.31 + t * 0.81))],
          tint(c, 0.73 + 0.36 * f),
          'leaf',
        );
        if (d < 645)
          for (const e of sides)
            for (let j = 0; j < 2; j++) {
              const v = H + h * j * 0.026;
              F(
                [
                  L(0, 0, v + h * 0.071),
                  L(e * u * (0.66 + 0.44 * cos(H + j)), 0, v - h * 0.031),
                  L(0.21 * u * e, 0, v + h * 0.011),
                ],
                c,
                'leaf',
              );
            }
      }
    }
    function gift() {
      terrain(false);
      const rng = stream(912671);
      let old, river;
      for (let i = 0; i < 625; i++) {
        const y = -18 - i * 7.54,
          x = road(y),
          h = foothills(x, y);
        const P = [-1, -0.69, -0.29, -0.18, 0.18, 0.29, 0.69, 1].map((u) => [
          x + u * 5.61,
          y,
          h + 0.12 + clamp((-y - 304) * 0.0031) * 0.92,
        ]);
        if (old)
          for (let j = 1; j < P.length; j++) {
            const c = j === 3 || j === 5 ? steel : j === 1 || j === 7 ? rgb(0x394659) : rgb(0x566175);
            F([old[j - 1], old[j], P[j], P[j - 1]], c, 'earth');
          }
        old = P;
        const u = -2443 + i * 8.01,
          v = streamY(u),
          z = foothills(u, v) + 0.77;
        const Q = [
          [u, v - 4.1, z],
          [u, v + 4.1, z],
        ];
        if (river) F([river[0], river[1], Q[1], Q[0]], blue, 'ice');
        river = Q;
        if (i < 21 && i % 3 === 0)
          for (const d of sides) {
            const a = x + d * 5.86;
            b(a, y, 0, 0.191, 0.19, 1.63, wood);
            lamp(a, y, 1.64, 0.91);
          }
      }
      for (const [w, ...p] of [
        [
          2.4,
          [-159, -62],
          [-103, -69],
          [-58, -91],
          [-11, -79],
          [34, -75],
          [64, -89],
          [117, -61],
          [163, -67],
          [222, -74],
        ],
        [2.8, [-114, -92], [-78, -138], [-27, -132], [-9, -122], [13, -143], [77, -141], [143, -155]],
        [2.1, [-10, -187], [22, -192], [69, -199], [103, -213], [144, -229]],
        [2.4, [-17, -207], [-67, -207], [-136, -177], [-156, -94], [-131, -47]],
        [1.71, [16, -21], [4, -33], [-21, -42], [-41, -25], [-52, -51], [-94, -69]],
        [1.4, [11, -253], [55, -248], [80, -198], [89, -146], [67, -116], [55, -78]],
        [1.2, [-103, -69], [-81, -94], [-94, -138], [-102, -188], [-114, -254]],
        [1.7, [-11, -251], [-42, -252], [-87, -254], [-141, -225]],
        [1.61, [4, -16], [-11, -53], [-8, -138], [-8, -266]],
      ])
        path(p, w, rng(0.084, 0.137));
      for (let i = 0; i < 821; i++) {
        const x = rng(-293, 293),
          y = rng(-361, -19);
        if (abs(x - road(y)) < 6) continue;
        const a = rng(-0.57, 0.96);
        drift(
          x,
          y,
          0.031,
          rng(1.52, 7.88),
          rng(0.37, 2.77),
          rng(0.12, 0.57),
          rng() < 0.31 ? rgb(0x343b47) : snow,
          'snow',
          a,
          6,
        );
        if (rng() < 0.17) {
          const rocks = rng(4, 13);
          for (let j = 0; j < rocks; j++) {
            const w = rng(0.11, 0.62);
            b(
              x + rng(-1.3, 1.3),
              y + rng(-1, 1),
              0.012,
              w * 1.47,
              w,
              w,
              tint(steel, rng(0.81, 1.36)),
              'ash',
              rng(0, PI),
            );
          }
        }
      }
      // Exercise rails, pens, plank sheds and laid-up hay sledges.
      for (const [x, y, w, d] of [
        [-114, -249, 26, 34],
        [125, -259, 37, 35],
        [35, -260, 32, 14],
        [-168, -229, 27, 42],
        [-142, -29, 41, 20],
        [60, -121, 17, 26],
        [18, -88, 15, 37],
      ]) {
        for (const s of sides) {
          for (const [u, v] of [
            [w, 0],
            [0, d],
          ]) {
            const m = Math.ceil((u + v) / 3.17);
            const at = (i, h) => [
              x + u * (i / m - 0.5) + s * (w - u) * 0.5,
              y + v * (i / m - 0.5) + s * (d - v) * 0.5,
              h,
            ];
            for (let j = 0; j <= m; j++) b(...at(j, 0), 0.21, 0.21, rng(1.58, 2.04), oak);
            for (const h of [0.46, 1.42]) beamAt(at(0, h), at(s === 1 ? m : m - 1, h), 0.141, wood);
          }
        }
        if (w > 22) {
          const L = local(x, y, 0.13);
          b(...L(0, 0, 0.48), 12, 3, 0.43, wood, 'wood', 0.13);
          for (const s of sides) b(...L(0, s * 1.47, 0), 13, 0.21, 0.53, oak, 'wood', 0.13);
          for (let j = 0; j < 8; j++) {
            const u = (j - 3.5) * 1.48;
            drift(...L(u, 0, 0.77), 1.16, 2.14, rng(1.41, 2.4), rgb(0x715946), 'earth', 0.13, 8);
          }
        }
      }
      // Patchy snow on the open rocky ground outside the yards.
      for (let i = 0; i < 1117; i++) {
        const x = rng(-1361, 1346),
          y = rng(-1248, -37);
        if (hypot(x, y + 128) < 209 || abs(x - road(y)) < 14) continue;
        drift(
          x,
          y,
          foothills(x, y) - 0.39,
          rng(3, 27),
          rng(1, 11),
          rng(0.67, 2.4),
          tint(snow, rng(0.64, 1.01)),
          'snow',
          rng(-0.45, 0.17),
          7,
        );
      }
      // Sparse straggling copses in the Gift, and tiny distant cookfires
      // of Mole's Town half a league down the kingsroad.
      for (let i = 0; i < 168; i++) {
        const x = rng(-3690, 3690),
          y = rng(-2860, -117),
          r = rng(47, 186);
        if (hypot(x, y) < 422) continue;
        for (let j = 0; j < 47; j++) {
          const a = x + r * rng(-1, 1),
            v = y + r * rng(-1, 1);
          if (abs(a - road(v)) < 31 || abs(v - streamY(a)) < 18 || v > -51) continue;
          distantFir(a, v, foothills(a, v) - 0.96, rng(9.61, 33.42), tint(fir, rng(0.66, 1.41)), rng, true);
        }
      }
      for (let i = 0; i < 27; i++) {
        const y = -2413 + rng(-116, 121),
          x = road(y) + rng(-58, 61),
          z = foothills(x, y);
        b(x, y, z - 1.11, 9, 7, 5.51, stone, 'ash');
        tileRoof(x, y, z + 4.34, 10, 8, 2.16, blue);
        if (i % 3 === 0) glow(x, y + 3.62, z + 3.31, 9.21, 1.11);
      }
    }
    if (!wild) gift();

    // A ragged fringe beyond a half-mile strip of felled timber. The
    // southern opening also preserves the two dawn bearings for Jon.
    function haunted() {
      terrain(true);
      const rng = stream(61583);
      function sentinel(x, y, h, full = true, dead = false) {
        const R = stream(73928 + floor(x * 517 + y * 811));
        const z = northGround(x, y) - 0.17,
          scale = h / 18,
          r = 0.294 * scale;
        const col = tint(fir, R(0.73, 1.33)),
          trunk = tint(wood, R(0.56, 0.94));
        const dx = R(-0.047, 0.063),
          dy = R(-0.051, 0.045);
        const P = (f) => [x + dx * h * f, y + dy * h * f, z + h * f];
        const n = full ? 10 : 5,
          tiers = dead ? 8 : full ? 21 : 13;
        // Bark panels and a root collar flared into the snow.
        const trunkRing = (u, a) => point(...P(u), r * (1 - u * 0.96) * (u === 0 ? 2.16 : 1), a);
        const levels = [0, 0.036, 0.241, 0.624, 1];
        for (let j = 0; j < n; j++) {
          const a = (turn * j) / n,
            b = (turn * (j + 1)) / n;
          for (let i = 1; i < levels.length; i++) {
            const u = levels[i - 1],
              v = levels[i];
            F(
              [trunkRing(u, a), trunkRing(u, b), trunkRing(v, b), trunkRing(v, a)],
              tint(trunk, R(0.74, 1.17)),
              'wood',
            );
          }
          if (full) beamAt(trunkRing(0.051, a), point(...P(0.004), r * R(2.84, 5.86), a + 0.27), r * 0.49, trunk);
        }
        drift(x, y, z + 0.23, 1.66 * scale, 1.28 * scale, 0.41 * scale);
        for (let j = 0; j < tiers; j++) {
          const f = 0.081 + 0.911 * (1 - (1 - (j + R(0.039, 0.904)) / tiers) ** 1.39);
          const origin = P(f),
            radius = h * (0.211 - 0.2 * f) * R(0.81, 1.27),
            boughs = dead ? 4 : full ? 9 : 7;
          for (let k = 0; k < boughs; k++) {
            const a = (turn * (k + R(-0.21, 0.21))) / boughs + 2.42 * j;
            const L = local(origin[0], origin[1], a);
            const len = radius * R(0.55, 1.26),
              droop = len * R(0.11, 0.47),
              w = len * R(0.126, 0.249);
            const p = (u, v = 0, l = 0) => L(len * u, w * v, origin[2] - droop * u + len * l);
            if (dead || full) {
              const elbow = p(0.676, 0.11, 0.027),
                tip = p(dead ? R(0.43, 0.88) : 1, 0, 0.097);
              beamAt(origin, elbow, scale * 0.066 * (1.17 - f), trunk);
              beamAt(elbow, tip, scale * 0.041 * (1.13 - f), trunk);
              if (dead) {
                for (const d of sides)
                  beamAt(elbow, p(0.87, d * R(0.21, 0.57), R(0.06, 0.21)), scale * 0.026, trunk);
                continue;
              }
            }
            // Independent forked hanging fronds. Offset snow pads pick
            // out the upper edges, but leave dark holes into the wood.
            const c = tint(col, R(0.82, 1.49));
            const spine = p(0.36, 0, 0.173),
              tip = p(1.09, 0, 0.093);
            for (const d of sides) {
              const tail = p(0.52, 0.81 * d, -0.06);
              F([P(f + 0.038), spine, tail, origin], c, 'leaf');
              F([tail, tip, spine], tint(c, 0.87), 'leaf');
              if (full)
                for (let l = 0; l < 4; l++) {
                  const u = 0.18 + l * 0.177,
                    g = 1.09 - 0.56 * u,
                    v = g * d;
                  const A = p(u, 0, 0.134),
                    B = p(u + 0.31, 0.63 * v, -0.056),
                    C = p(u + 0.47, R(0.56, 0.94) * v, R(-0.273, -0.086));
                  F([A, B, C], tint(c, R(0.68, 1.14)), 'leaf');
                  F([A, p(u + 0.24, -0.121 * d, 0.064), C], tint(c, R(0.82, 1.28)), 'leaf');
                  if (f < 0.51)
                    for (let m = 0; m < 3; m++) {
                      const w = (m + 0.61) / 4;
                      F(
                        [
                          lerp(A, C, w),
                          lerp(A, C, w + 0.24),
                          p(u + 0.39 + 0.16 * w, R(0.64, 1.09) * v, R(-0.43, -0.21)),
                        ],
                        tint(c, R(0.97, 1.43)),
                        'leaf',
                      );
                    }
                  if (R() > 0.691)
                    F(
                      [A, p(u + 0.19, 0.42 * v, 0.06), p(u + 0.36, 0.26 * v, 0.016)],
                      tint(snow, R(0.46, 0.79)),
                      'snow',
                    );
                }
              if (R() > 0.69)
                F([spine, p(0.51, 0.57 * d, 0.059), p(0.99, 0, 0.097)], tint(snow, R(0.51, 1.01)), 'snow');
            }
          }
        }
      }
      function open(x, y) {
        if (y >= 884) return false;
        const gap = (884 - y) * (x < 0 ? 1.41 : 0.83);
        return abs(x) < gap + 8;
      }
      // Deep, uneven tree masses, then taller individual sentinels.
      for (let i = 0; i < 32341; i++) {
        const x = rng(-4261, 4261),
          f = rng(),
          y = clearing(x) + f * f * 3181;
        const d = hypot(x, y - 884);
        if (d < (wild ? 163 : 73) || open(x, y)) continue;
        const z = northGround(x, y),
          size = rng(14, 32) * (1 + 0.31 * sin(0.043 * x + 0.019 * y) + 0.13 * sin(0.012 * x - 0.041 * y));
        distantFir(x, y, z - 0.841, size, tint(fir, rng(0.64, 1.58)), rng, true);
      }
      for (let i = 0; i < 1759; i++) {
        const x = rng(-312, 312),
          y = clearing(x) + rng(0, 502);
        if (open(x, y) || hypot(x, y - 884) < (wild ? 121 : 23)) continue;
        distantFir(x, y, northGround(x, y) - 0.4, rng(13, 28), tint(fir, rng(0.81, 1.49)), rng);
      }
      // A broad, wind-combed apron, with exposed stumps and shallow
      // hummocks. No standing trees between the Wall and the cut line.
      for (let j = 0; j < 1476; j++) {
        const x = rng(-1860, 1860),
          y = rng(41, 821),
          z = northGround(x, y);
        const w = rng(4.41, 39.42);
        drift(
          x,
          y,
          z - 0.131,
          w,
          w * rng(0.16, 0.67),
          rng(0.39, 2.61),
          tint(snow, rng(0.81, 1.12)),
          'snow',
          rng(-0.31, 0.16),
          7,
        );
        if (y > 641 && rng() > 0.68) {
          const h = rng(0.42, 1.7);
          drum(x, y, z - 0.33, h * 0.47, h, wood, h * 0.284, 'wood', 6);
          drift(x, y, z + h - 0.33, h * 0.31, h * 0.32, h * 0.096);
        }
      }
      for (let j = 0; j < 339; j++) {
        const x = rng(-1448, 1448),
          w = rng(2, 34),
          y = rng(39, 66);
        drift(x, y, 0.031, w, w * 0.81, rng(3.14, 25), tint(rime, rng(0.66, 1.12)), 'ice', 0.26, 7);
      }
      // Drift tongues, ice runnels, and an irregular wind-hollow in
      // front of the north door interrupt the unbroken snow apron.
      for (let i = 0; i < 42; i++) {
        const origin = rng(-1934, 1914),
          a = rng(-0.27, 0.28),
          length = rng(118, 419),
          y = rng(79, 684);
        for (let k = 0; k < 12; k++) {
          const X = origin + (length * k) / 12,
            Y = y + a * (X - origin) + 4.13 * sin(X * 0.038);
          drift(
            X,
            Y,
            northGround(X, Y) - 0.21,
            length * 0.11,
            rng(3.2, 12.41),
            rng(0.84, 2.61),
            tint(snow, rng(0.69, 1.12)),
            'snow',
            a,
            7,
          );
        }
      }
      const ir = stream(9171);
      for (let j = 0; j < 426; j++) {
        const x = ir(-112, 112),
          y = 884 + ir(-71, 123),
          r = hypot(x, y - 884);
        if (open(x, y) || r < 16 || y < clearing(x)) continue;
        if (j < 156 || (wild && hypot(x, y - 884) < 115)) sentinel(x, y, ir(9.4, 29.3), false, j % 19 === 1);
        else distantFir(x, y, northGround(x, y) - 0.127, ir(8.7, 23), tint(fir, ir(0.71, 1.19)), ir);
      }
      for (const [x, y, h, d] of [
        [-21, -16, 18],
        [-18, -9, 22],
        [-13, -7, 11, 1],
        [-14, -3, 25],
        [-7, 3, 13],
        [-12, 14, 24],
        [-18, 17, 16],
        [-6, 21, 11],
        [3, 23, 21],
        [14, 14, 18],
        [13, 7, 23],
        [9, 1, 7, 1],
        [8, -6, 16],
        [11, -11, 19],
        [19, -24, 24],
        [25, -22, 14],
        [26, -26, 21],
        [-39, -31, 17],
      ]) {
        sentinel(x, y + 884, h, wild, !!d);
      }
      if (!wild) return;
      const brush = stream(94271);
      for (let j = 0; j < 896; j++) {
        const a = brush(0, turn),
          r = brush(1.12, 35.63),
          x = r * cos(a),
          y = 884 + r * sin(a),
          z = northGround(x, y);
        const size = brush(0.091, 1.451) * clamp(r / 6.62);
        if (j % 17 === 1) {
          const s = size * brush(0.44, 0.94);
          drift(x, y, z - 0.14, s, s * 1.17, s * 0.71, steel, 'ash', a, 7);
          drift(x - s * 0.19, y, z - 0.047, s * 1.16, s * 1.21, s * 0.67, snow, 'snow', a, 8);
        } else if (j % 3 === 0)
          drift(x, y, z - 0.042, size * 2.15, size * 1.56, size * brush(0.12, 0.34), snow, 'snow', a, 9);
        else {
          const shrub = brush(0.23, 0.94);
          for (let k = 0; k < 6; k++) {
            const u = brush(0, turn);
            const start = point(x, y, z - 0.19, 0.06, u),
              tip = point(x, y, z + size * shrub * brush(0.54, 1.19), size * brush(0.16, 0.51), u + 0.11);
            const side = point(x, y, z - 0.11, 0.166, u + 0.16);
            F([start, side, tip], tint(hemp, brush(0.41, 1.04)), 'wood');
            if (k % 2 === 1) {
              const A = lerp(start, tip, 0.61),
                B = point(...tip, size * 0.26, u + 0.98);
              F([A, B, lerp(start, tip, 0.66)], wood, 'wood');
            }
          }
        }
      }
      // Shattered deadwood, eroded stumps, and a slight hollow underfoot.
      for (const [x, y, h] of [
        [-4, -6, 1.11],
        [3.46, -5.27, 0.72],
        [-3.4, 2.4, 0.51],
        [6.71, 7.36, 1.38],
        [-10, 9, 0.72],
        [6.8, -13.7, 0.64],
      ]) {
        const z = northGround(x, y + 884);
        drum(x, y + 884, z - 0.051, 0.416 * h, h, wood, 0.268 * h, 'wood', 11);
        drum(x, y + 884, z + h - 0.059, 0.254 * h, 0.018, hemp, 0.246 * h, 'wood', 11);
        drift(x, y + 884, z + 0.026, h * 0.92, h * 0.79, h * 0.329);
        drift(x, y + 884, z + h - 0.04, h * 0.289, h * 0.221, h * 0.117);
        for (let j = 0; j < 20; j++) {
          const a = (turn * j) / 20,
            M = (r, t) => point(x, y + 884, z + h * t, h * r, a);
          beamAt(M(0.439, 0.021), M(0.273, brush(0.81, 1.03)), 0.059 * h, tint(wood, brush(0.61, 1.39)));
          if (j % 4 === 0) beamAt(M(0.267, 0.93), M(0.267, brush(1.02, 1.13)), 0.031 * h, hemp);
        }
        for (let j = 0; j < 8; j++) {
          const a = (turn * j) / 8 + brush(-0.2, 0.2),
            end = brush(0.71, 1.14) * h;
          const axis = (f, u) => point(x, y + 884, z + u * h, end * f, a + 0.34 * f);
          const A = axis(0.29, 0.357),
            B = axis(0.61, 0.054),
            C = axis(1, -0.161);
          beamAt(A, B, 0.117 * h, wood);
          beamAt(B, C, 0.076 * h, wood);
          drift(...axis(0.61, -0.02), 0.39 * h, 0.36 * h, 0.21 * h);
        }
      }
      for (const [x, y, a, l] of [
        [-7, -3, 0.51, 4.2],
        [3.2, 6, 0.41, 5.21],
        [-4, 11, -0.11, 4.5],
        [14, -3, 1.27, 8.17],
      ]) {
        const Y = y + 884,
          L = local(x, Y, a),
          z = northGround(x, Y);
        const slice = (j, s, r) =>
          L(l * 0.5 * s, r * cos((j * turn) / 11), z + 0.21 - s * 0.162 + r * sin((j * turn) / 11));
        for (let j = 0; j < 11; j++) {
          F(
            [slice(j, 1, 0.173), slice(j, -1, 0.27), slice(j + 1, -1, 0.27), slice(j + 1, 1, 0.173)],
            tint(wood, brush(0.61, 1.29)),
            'wood',
          );
          for (const d of sides)
            F(
              [slice(j, d, d > 0 ? 0.173 : 0.27), slice(j + 1, d, d > 0 ? 0.173 : 0.27), slice(j, d, 0)],
              hemp,
              'wood',
            );
        }
        for (let j = 0; j < 11; j++) {
          const u = brush(-0.49, 0.49) * l;
          beamAt(L(u, 0, z + 0.11), L(u + 0.27, brush(-0.81, 0.81), z + brush(0.11, 1.166)), 0.093, wood);
          drift(...L(u, 0, z + 0.273 - u * 0.073), 0.681, 0.27, 0.189, snow, 'snow', a, 6);
        }
      }
    }
    if (!castle) haunted();

    if (onWall) {
      // Frame the cage and the wheel in the same portrait field.
      sight('Winch cage', -17, -4.58, top + 4.4, 51, 1);
      if (n < 1) sight('Castle Black', 0, -142, 14, 57, 1);
      else {
        sight('Haunted forest', 0, 1070, 23, 51, 5);
        sight('Catapult', -68, 8, top + 4, 33, 1);
      }
      sight('East along the Wall', 820, 5, 220, 64, 1);
    } else if (wild) {
      sight('Face of the Wall', 0, 19, 214, 50, 5);
      sight('Pines', 0, 926, 6, 56, 4);
    } else {
      sight('Winch', -17, -6.26, top + 4, 48, -7);
      sight('The Lance', 37, -107, 62, 49, 6);
    }
  }
  // A longer view lets the default Stallion clear the rig as the night opens.
  const walltop = {
    build,
    seed: 932,
    at: [12.5, -0.221],
    cineAt: [0, 0],
    eye: 215,
    colors: palette([42, 61, 83], [26, 47, 63]),
    fog: 1850,
    light: 138,
    haze: [54, 75, 97],
    pose: [-87.4, 11.5, 70],
    ridges: [(s, c) => 4.9 + 3.1 * max(0, -s), 3.7, 1.58, 0.85],
  };
  const northwatch = { ...walltop, cineAt: undefined, at: [5.81, 18.16], pose: [-70, 10, 75] };
  const kingsTower = {
    build,
    seed: 932,
    eye: 28,
    at: [7, -263],
    colors: north,
    light: -115,
    haze: [47, 66, 85],
    fog: 1360,
    pose: [2, 19, 79],
    ridges: [4.86, 3.8, 1.67, 0.53],
  };
  const wildwood = { ...kingsTower, wild: true, at: [0, 884], eye: 1.72, pose: [168, 17, 72] };
  return { walltop, northwatch, kingsTower, wildwood };
};

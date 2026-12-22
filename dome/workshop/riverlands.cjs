'use strict';
// A lookout at the height of the lord's solar. The books give the
// three-sided plan, the masonry and relative positions of the rivers.
// The profiles, ornament, populated banks and bearings are a conjecture.
const { sin, cos, hypot, sqrt, max, min, abs, atan2, round, PI } = Math,
  turn = PI * 2;
module.exports = ({ river, vessel }) => {
  const riverrun = {
    seed: 901,
    eye: 28,
    ridges: [4.35, 2.4, 1.15, 0.66],
    colors: river,
    pose: [89, -0.62, 74],
    fog: 630,
    light: 35,
    ocean: [96, 69, 157],
    build(t) {
      const {
        F,
        eye,
        rgb,
        tint,
        rnd,
        plane,
        box,
        drum,
        point,
        link,
        dome,
        tower,
        house,
        oak,
        pine,
        glow,
        pool,
        sight,
        local,
        windowAt,
        arch,
        tileRoof,
        ball,
        brazier,
      } = t;
      const red = rgb(0x653a35),
        sand = rgb(0x8b5645),
        ash = rgb(0x462e33),
        cedar = rgb(0x3e2427),
        wood = rgb(0x291e23);
      const azure = rgb(0x21384e),
        slate = rgb(0x253343),
        green = rgb(0x152d2d),
        moss = rgb(0x1c342c);
      const bronze = rgb(0x735035),
        iron = rgb(0x161b29),
        silver = rgb(0xdadae0),
        foam = rgb(0x526372);
      const blue = rgb(0x255790),
        mud = rgb(0x89332c),
        honey = rgb(0xffbf73);
      const signs = [-1, 1];
      plane(0, rgb(0x284159), 'water');
      // North is the fast, deep Tumblestone. South is the broader placid
      // Red Fork. The steeper bank bends towards the point of the castle.
      function bank(x, s) {
        const upstream = max(0, 82 - x);
        const eddy = 5.1 * sin(x * 0.049 + 1.53 * s) + 1.16 * sin(x * 0.18);
        const north = 96 + 0.491 * upstream + 31 * sin(x * 0.0051) + 16 * cos(x * 0.0115);
        const south = -141 - 0.491 * upstream + 46 * sin(0.0056 * x) - 24 * cos(0.012 * x);
        return (s > 0 ? north : south) + eddy;
      }
      function ground(x, d, s) {
        return (
          0.11 +
          min(1, d / 18) * (2.87 + 0.71 * sin(x * 0.056) + 0.34 * sin(x * 0.34)) +
          min(1, d / 122) * (6.6 + 3.4 * sin(x * 0.023 + d * 0.039) + 2.2 * sin(x * 0.037)) +
          min(1, d / 590) ** 2 *
            (23 + 11 * sin(x * 0.009 + s * 0.7) + 7 * sin(x * 0.019 - d * 0.011) + 8 * cos(d * 0.019))
        );
      }
      const shore = (u, d, s) => [u, bank(u, s) + d * s, ground(u, d, s)];
      // Dense, irregular boughs and old pollards along the waterline.
      function grove(pos, h, tone, fine = false) {
        const [x, y, z] = pos;
        const c = tint(tone, rnd(0.79, 1.47)),
          trunk = tint(wood, rnd(0.74, 1.13));
        const stem = [x + h * 0.031, y + h * 0.016, z + h * 0.43];
        link(pos, stem, 0.047 * h, trunk);
        const count = fine ? 9 : 5;
        for (let i = 0; i < count; i++) {
          const a = i * 2.3999 + x * 0.09,
            r = h * rnd(0.078, 0.26);
          const u = x + r * cos(a),
            v = y + r * sin(a),
            b = z + rnd(0.51, 0.89) * h;
          link(stem, [u, v, b], 0.025 * h, trunk);
          if (fine) {
            for (let j = 0; j < 4; j++) {
              const d = a + j * 1.67;
              ball(
                u + 0.118 * h * cos(d),
                v + 0.118 * h * sin(d),
                b + sin(d * 3.4) * 0.085 * h,
                h * rnd(0.097, 0.154),
                h * rnd(0.11, 0.183),
                tint(c, rnd(0.65, 0.97)),
                'bough',
                6,
              );
            }
          } else ball(u, v, b, h * rnd(0.13, 0.25), h * rnd(0.21, 0.32), tint(c, 0.79), 'bough', 7);
          // Fringes of perforated foliage break up the edge of the crown.
          if (fine || abs(x) < 326) {
            const n = fine ? 14 : 7;
            for (let j = 0; j < n; j++) {
              const phi = j * 2.3999 + u;
              const X = u + h * (0.081 + 0.151 * cos(j * 0.881)) * cos(phi);
              const Y = v + h * (0.081 + 0.151 * cos(j * 0.881)) * sin(phi);
              const Z = b + h * 0.15 * sin(j * 0.91 + v);
              const cluster = (k, w) => [X + sin(phi) * w * h, Y + cos(phi) * w * h, Z + k * h];
              const c2 = tint(c, 0.81 + 0.32 * sin(j * 3.58 + u));
              F(
                [cluster(0.06, -0.12), cluster(0.16, 0.01), cluster(-0.043, 0.11), cluster(-0.17, 0.027)],
                c2,
                'bough',
              );
            }
          }
        }
      }
      for (const s of signs) {
        for (let j = -211; j < 247; j++) {
          const x = j * 9,
            b = x + 9;
          const strips = [0, 2.5, 6, 12, 23, 41, 67, 93, 131, 185, 246, 318, 419, 603, 780, 1160, 4500];
          for (let k = 1; k < strips.length; k++) {
            const d = strips[k - 1],
              e = strips[k];
            const tinting = 0.84 + 0.06 * sin(j * 0.391 + k) + 0.077 * cos(k * 8.46);
            const L = shore(x, d, s),
              R = shore(b, d, s),
              U = shore(b, e, s),
              V = shore(x, e, s);
            const color = tint(k < 3 ? rgb(0x35312d) : k < 8 ? rgb(0x1d302d) : rgb(0x24352d), tinting);
            F([L, R, U], color, 'earth');
            F([L, U, V], color, 'earth');
          }
          if (x < -880 || x > 1188) continue;
          // Leave space for the crofts and their landings.
          const clear = (x > 84 && x < 154) || (x > 255 && x < 339) || (x > 421 && x < 549);
          const n = clear ? 1 : 3;
          for (let i = 0; i < n; i++) {
            const u = rnd(x, b),
              d = rnd(clear ? 68 : 13, 172),
              h = rnd(7, 22);
            if (rnd() < 0.42) pine(...shore(u, d, s), h, rgb(0x14252a), abs(u) < 295);
            else grove(shore(u, d, s), h, green);
          }
          if (!clear && abs(x) < 558 && rnd() < 0.7)
            grove(shore(rnd(x, b), rnd(3, 14), s), rnd(9, 17), moss, true);
          if (abs(x) < 717) {
            // Hedges break up the fields downhill from the farms. A low
            // counterpart follows the landing path behind the reed banks.
            const stations = [122 + 23 * sin(x * 0.016), 251 + 17 * cos(x * 0.021), 362 + 23 * sin(x * 0.031)];
            if (!clear && cos(x * 0.085) > 0.03) stations.push(6 + 3 * sin(x * 0.09));
            for (const offset of stations) {
              if (cos(offset * 0.11 + x * 0.033) < -0.54) continue;
              for (let j = 0; j < 4; j++) {
                const loc = shore(x + 2.25 * j, offset + sin(x * 0.38 + j * 0.37), s);
                loc[2] += 0.77;
                ball(...loc, 1.83, 1.42 + 0.41 * sin(j * 0.9 + x), tint(green, 0.74 + 0.11 * j), 'bough', 5);
              }
            }
            // Branching alders are dark and uneven against the open plains.
            if (abs(x) % 36 === 9) {
              for (let j = 0; j < 5; j++)
                grove(
                  shore(x + j * 5.79, 211 + 83 * sin(x * 0.151 + j * 0.11), s),
                  11 + 6 * sin(3.21 * j + x * 0.41),
                  moss,
                );
            }
          }
          if (abs(x) < 493) {
            for (let i = 0; i < 6; i++)
              ball(
                ...shore(rnd(x, b), rnd(-0.61, 4.1), s),
                rnd(0.61, 1.92),
                rnd(0.5, 1.4),
                tint(ash, rnd(0.61, 0.93)),
                'ash',
                7,
              );
            for (let i = 0; i < 21; i++) {
              const u = rnd(x, b),
                d = rnd(0.9, 4.1),
                h = rnd(0.51, 1.89);
              const [x1, y1, z1] = shore(u, d, s);
              F(
                [
                  [x1 - 0.18, y1, z1],
                  [x1 + 0.18, y1 + 0.13, z1],
                  [x1 + 0.43, y1 + 0.08, z1 + h],
                ],
                green,
                'leaf',
              );
            }
          }
        }
        for (const [x, w, count] of [
          [121, 52, 4],
          [296, 73, 6],
          [489, 108, 8],
        ]) {
          const y = bank(x, s);
          for (let j = 0; j < count; j++) {
            const X = x + (j / (count - 1) - 0.5) * w,
              d = j % 2 ? 34 : 16;
            const pos = shore(X, d, s),
              h = rnd(4.21, 8.52);
            house(...pos, 10.36, 8.77, h, rnd(-0.19, 0.23), tint(j % 2 ? red : sand, 0.71), wood, {
              timber: true,
              arch: false,
              rows: j % 2 ? 1 : 2,
              cols: 3,
              size: 0.69,
              lit: 0.56,
              pitch: rnd(3.35, 6.1),
            });
            if (j % 3 === 0) {
              t.mist(X, pos[1], pos[2] + h + 5.33, 9, 2.61, -6.11, 0.28, [72, 77, 91]);
              glow(X, pos[1] - s * 4.51, pos[2] + 2.16, 6.28, 1.03);
            }
          }
          const dock = (u, v, h) => [x + u, y - s * v, h];
          box(...dock(0, 5.2, 0.83), 4.32, 22.17, 0.49, wood, 'wood');
          for (let j = 0; j < 5; j++)
            for (const a of signs) drum(...dock(a * 2.04, j * 4, -0.64), 0.25, 2.54, wood, 0.21, 'wood', 9);
          brazier(...dock(1.73, 15.48, 1.33), 0.82);
          glow(...dock(1.77, 15.48, 2.44), 5.41, 0.84);
          vessel(t, x + 5.64, y - 11 * s, s * 1.44, 11.62);
        }
        for (let i = 0; i < 46; i++) {
          const x = rnd(-210, 571);
          t.mist(
            x,
            bank(x, s) - s * rnd(2, 26),
            1.81,
            rnd(24, 56),
            rnd(1.37, 3.8),
            rnd(-12, 11),
            0.126,
            [86, 105, 124],
          );
        }
      }
      // The third landward side is separated from the castle by a wet ditch.
      F(
        [
          [-166, 183, 0.2],
          [-166, -201, 0.21],
          [-3841, -1525, 0.21],
          [-3841, 1590, 0.21],
        ],
        green,
        'earth',
      );
      for (let i = 0; i < 308; i++) {
        const x = rnd(-608, -178),
          y = rnd(-199, 199);
        if (abs(y) < 14) continue;
        if (i % 3) grove([x, y, 0.11], rnd(7, 22), green);
        else pine(x, y, 0.13, rnd(12, 28), green);
      }
      for (let j = 0; j < 29; j++) {
        const at = (i, s) => [-166 - i * 15, 4.71 * s + 19 * sin(0.107 * i), 0.31];
        F([at(j, -1), at(j, 1), at(j + 1, 1), at(j + 1, -1)], rgb(0x43312e), 'earth');
        if (j % 4 === 0) glow(...at(j, 1).slice(0, 2), 2.21, 5.8, 1.36);
      }
      // Surface streaks, separated into short tapered runs. The currents
      // themselves are shaded on the water plane; don't draw a hard dividing line.
      function wake(x, y, length, angle, width, light, h = 0.039) {
        const p = local(x, y, angle);
        const at = (u, s) =>
          p(length * u, 0.39 * width * sin(7.31 * u) + s * width * sqrt(max(0, u * (1 - u))), h);
        for (let i = 0; i < 7; i++) {
          const a = i / 7,
            b = (i + 1) / 7;
          F(
            [at(a, -1), at(a, 1), at(b, 1), at(b, -1)],
            tint(foam, light * (0.74 + 0.13 * sin(i * 1.44 + x))),
            'matte',
          );
        }
      }
      for (let j = 0; j < 830; j++) {
        const x = rnd(69, 299),
          k = (x - 69) / 230;
        const y = -0.36 * min(107, x - 63) + sin(0.118 * x) * 2.1 + rnd(-11, 21) * (0.39 + 1.4 * k);
        wake(
          x,
          y,
          rnd(0.61, 9.3),
          (x < 170 ? -0.34 : 0) + rnd(-0.19, 0.19),
          rnd(0.056, 0.64),
          rnd(0.42, 0.93) * (1 - 0.68 * k),
        );
      }
      for (let i = 0; i < 600; i++) {
        const x = rnd(-140, 80),
          y = rnd(max(4, (62 - x) * 0.552 + 4.8), bank(x, 1) - 5);
        wake(x, y, rnd(0.88, 6.33), rnd(-0.53, -0.11), rnd(0.081, 0.36), rnd(0.42, 0.71));
      }
      // Tully paly wavy, with an embowed trout. One profile serves both
      // the stitched standards and the hammered silver on the solar.
      function trout(draw, medium = 'matte', metal = silver) {
        const face = (points, c = metal) =>
          F(
            points.map(([u, v, h = 0.02]) => draw(u, v, h)),
            c,
            medium,
          );
        const accent = tint(metal, 0.55),
          flake = tint(metal, 1.21);
        // Paired upper and lower outline stations from the snout to the root of
        // the tail. Three rows of offset scales across the silvered shoulder.
        const spine = [
          [0.07, 0.449, 0.114, 0.409],
          [0.071, 0.526, 0.16, 0.414],
          [0.104, 0.63, 0.221, 0.481],
          [0.194, 0.722, 0.261, 0.537],
          [0.31, 0.774, 0.301, 0.558],
          [0.431, 0.768, 0.337, 0.547],
          [0.518, 0.699, 0.371, 0.48],
          [0.561, 0.599, 0.386, 0.402],
          [0.59, 0.48, 0.422, 0.284],
          [0.604, 0.384, 0.482, 0.191],
          [0.655, 0.307, 0.576, 0.143],
          [0.722, 0.29, 0.694, 0.143],
          [0.783, 0.314, 0.803, 0.19],
          [0.835, 0.392, 0.873, 0.281],
          [0.836, 0.452, 0.904, 0.397],
          [0.813, 0.508, 0.885, 0.491],
        ];
        const section = (t, s, h = 0.045) => {
          const i = min(spine.length - 2, Math.floor(t)),
            f = t - i;
          const [x, y, a, b] = spine[i].map((x, j) => x * (1 - f) + spine[i + 1][j] * f);
          return [x + (a - x) * s, y + (b - y) * s, h + 0.019 * sin(s * PI)];
        };
        const stitch = (points, c = accent, w = 0.009, h = 0.095) => {
          for (let j = 0; j < points.length - 1; j++) {
            const [x, y] = points[j],
              [a, b] = points[j + 1],
              d = hypot(a - x, b - y);
            const dx = ((b - y) * w) / d,
              dy = (-(a - x) * w) / d;
            face(
              [
                [x + dx, y + dy, h],
                [x - dx, y - dy, h],
                [a - dx, b - dy, h],
                [a + dx, b + dy, h],
              ],
              c,
            );
          }
        };
        const fan = (x, y, pts, c) => {
          for (let i = 0; i < pts.length - 1; i++)
            face(
              [
                [x, y, 0.028],
                [...pts[i], 0.023],
                [...pts[i + 1], 0.023],
              ],
              tint(c, i % 2 ? 1 : 0.86),
            );
        };
        fan(
          0.423,
          0.693,
          [
            [0.339, 0.728],
            [0.39, 0.852],
            [0.446, 0.868],
            [0.486, 0.857],
            [0.52, 0.829],
            [0.555, 0.787],
            [0.583, 0.681],
            [0.502, 0.695],
          ],
          metal,
        );
        fan(
          0.497,
          0.318,
          [
            [0.427, 0.389],
            [0.321, 0.303],
            [0.291, 0.234],
            [0.358, 0.204],
            [0.449, 0.178],
            [0.501, 0.191],
          ],
          metal,
        );
        fan(
          0.65,
          0.213,
          [
            [0.566, 0.185],
            [0.558, 0.102],
            [0.584, 0.083],
            [0.64, 0.092],
            [0.703, 0.133],
            [0.706, 0.165],
          ],
          metal,
        );
        fan(
          0.845,
          0.433,
          [
            [0.799, 0.55],
            [0.717, 0.625],
            [0.641, 0.657],
            [0.731, 0.667],
            [0.812, 0.626],
            [0.843, 0.612],
            [0.87, 0.692],
            [0.917, 0.764],
            [0.936, 0.714],
            [0.932, 0.619],
            [0.91, 0.558],
            [0.88, 0.492],
          ],
          metal,
        );
        for (let j = 0; j < spine.length - 1; j++) {
          for (let k = 0; k < 4; k++) {
            const a = k / 4,
              b = (k + 1) / 4;
            face(
              [section(j, a), section(j + 1, a), section(j + 1, b), section(j, b)],
              tint(metal, [0.83, 0.99, 1.12, 1][k]),
            );
          }
          if (j < 4) continue;
          for (let k = 0; k < 3; k++) {
            const s = (1 + k) / 4,
              t = j + 0.25 + 0.25 * (k % 2);
            stitch(
              [section(t, s - 0.11), section(t + 0.31, s), section(t, s + 0.11)],
              tint(metal, 0.69),
              0.003,
              0.082,
            );
          }
        }
        face(
          [
            [0.257, 0.567, 0.082],
            [0.192, 0.367, 0.082],
            [0.153, 0.333, 0.082],
            [0.129, 0.326, 0.082],
            [0.147, 0.403, 0.082],
            [0.206, 0.512, 0.082],
          ],
          metal,
        );
        face(
          [
            [0.259, 0.53, 0.088],
            [0.29, 0.403, 0.088],
            [0.329, 0.378, 0.088],
            [0.354, 0.44, 0.088],
            [0.329, 0.548, 0.088],
          ],
          flake,
        );
        stitch(
          [
            [0.122, 0.392],
            [0.131, 0.43],
            [0.225, 0.507],
          ],
          iron,
          0.011,
        );
        stitch(
          [
            [0.25, 0.693],
            [0.209, 0.613],
            [0.213, 0.562],
            [0.245, 0.505],
          ],
          accent,
          0.009,
        );
        stitch(
          [
            [0.128, 0.587],
            [0.154, 0.601],
            [0.19, 0.593],
          ],
          flake,
          0.014,
        );
        for (const [r, c, h] of [
          [0.031, iron, 0.107],
          [0.008, flake, 0.119],
        ]) {
          face(
            Array.from({ length: 11 }, (_, i) => [
              0.148 + r * cos((turn * i) / 11),
              0.555 + r * sin((turn * i) / 11),
              h,
            ]),
            c,
          );
        }
      }
      function standard(x, y, z, height, width, a, drop = width * 1.43) {
        const p = local(x, y, a);
        const top = z + height;
        drum(x, y, z, 0.135, height, wood, 0.091, 'wood', 11);
        drum(x, y, top - 0.24, 0.182, 0.71, bronze, 0.031, 'gold', 11);
        link(p(-0.52, 0, top - 0.42), p(width + 0.24, 0, top - 0.42), 0.173, bronze, 'wood');
        const at = (u, v, h = 0) =>
          p(
            width * (u + 0.062) - 0.32 * (1 - v),
            0.21 * sin(5.42 * u + v * 2.83) + 0.22 * (v - 1) + h,
            top - 0.48 - drop * (1 - v) + 0.18 * sin(4.4 * u) * (1 - v),
          );
        const row = (u, v) => at(u + 0.041 * sin(14.11 * v), v);
        for (let j = 0; j < 28; j++) {
          for (let i = 0; i < 56; i++) {
            const c = i / 56,
              d = (i + 1) / 56,
              l = j / 28,
              r = (j + 1) / 28;
            F([row(l, c), row(l, d), row(r, d), row(r, c)], Math.floor(j / 4) % 2 ? mud : blue, 'cloth');
          }
        }
        // The fish faces onto a shallow embroidered panel on each side.
        for (const s of signs) trout((u, v, h) => at(u, 0.144 + v * 0.78, s * (h + 0.039)), 'cloth');
        for (const v of [0.046, 0.949]) {
          for (const s of signs) {
            const edge = (i) => at(i / 32 + 0.041 * sin(14.11 * v), v, s * 0.04);
            for (let j = 0; j < 32; j++) link(edge(j), edge(j + 1), 0.044, bronze, 'cloth');
          }
        }
      }

      // The upstream side has a real opening through both wall and quay.
      // Stepped returns enclose a sheltered basin inside the Water Gate.
      const east = [62, 0],
        NW = [-118, 100],
        SW = [-118, -100];
      const northY = (x) => ((62 - x) * 100) / 180;
      const cuts = [
        [-118, -55],
        [-55, -39],
        [-39, 62],
      ];
      for (const [l, r] of cuts) {
        const b = l === -55 ? 44 : northY(l),
          c = l === -55 ? 44 : northY(r);
        t.block(
          [
            [l, b],
            [r, c],
            [r, -northY(r)],
            [l, -northY(l)],
          ],
          0.05,
          3.55,
          cedar,
          'street',
        );
      }
      // The wall walk. Raised stone joints, narrow loops, weathered
      // capstones and continuous rain mouldings replace the plain battlements.
      function curtain(A, B, h, exterior) {
        const dx = B[0] - A[0],
          dy = B[1] - A[1],
          length = hypot(dx, dy),
          a = atan2(dy, dx);
        const p = local(A[0], A[1], a);
        box(...p(length / 2, 0, -0.17), length + 0.057, 4.27, h + 0.17, red, 'stone', a);
        for (const [z, d, w, c] of [
          [4.41, 0.4, 4.49, ash],
          [h - 3.59, 0.48, 4.51, sand],
          [h - 1.11, 0.36, 4.73, ash],
          [h - 0.74, 0.49, 4.87, sand],
          [h - 0.32, 0.38, 4.98, red],
        ]) {
          box(...p(length / 2, 0, z), length + 0.11, w, d, c, 'stone', a);
        }
        for (const s of signs) {
          box(
            ...p(length / 2, s * 1.873, h),
            length + 0.049,
            0.84,
            s === exterior ? 0.59 : 0.77,
            red,
            'stone',
            a,
          );
          box(...p(length / 2, s * 1.873, h + 0.55), length + 0.049, 0.94, 0.18, sand, 'marble', a);
        }
        const n = round(length / 2.87);
        for (let j = 0; j < n; j++) {
          const x = (length * (j + 0.5)) / n,
            u = exterior * 1.88,
            w = (length / n) * 0.584;
          for (const s of signs) {
            box(...p(x + s * w * 0.277, u, h + 0.61), 0.451 * w, 0.84, 0.83, red, 'stone', a);
            const at = p(x + s * 0.43, -2.36 * exterior, h - 2.37);
            box(...at, 0.38, 0.56, 1.52, red, 'stone', a);
            link(
              p(x + s * 0.43, -2.03 * exterior, h - 2.44),
              p(x + s * 0.43, -2.64 * exterior, h - 0.71),
              0.37,
              sand,
              'stone',
            );
          }
          box(...p(x, u, h + 1.41), w, 0.86, 0.27, red, 'stone', a);
          box(...p(x, u, h + 1.67), w + 0.08, 0.981, 0.18, tint(sand, rnd(0.85, 1.15)), 'marble', a);
          if (j % 4 === 0) {
            windowAt(
              ...p(x, -2.179 * exterior, 7.56),
              cos(a) * exterior,
              sin(a) * exterior,
              0.37,
              1.47,
              0.34,
              true,
              false,
            );
            link(p(x, -2.87 * exterior, 3.6), p(x, -2.27 * exterior, h - 3.43), 0.91, ash, 'stone');
          }
          if (j % 8 === 3) {
            const g = p(x, -2.58 * exterior, h - 2.71);
            drum(...g, 0.18, 0.61, iron, 0.171, 'wood', 9);
            const fire = p(x, -2.61 * exterior, h - 2.18);
            drum(...fire, 0.124, 0.449, honey, 0.15, 'fire', 8);
            drum(...p(x, -2.61 * exterior, h - 1.74), 0.19, 0.137, bronze, 0.063, 'wood', 8);
            glow(...fire, 3.58, 0.81);
            pool(...g, 7.9, 0.45);
          }
        }
      }
      curtain(east, [-39, northY(-39)], 13.32, -1);
      curtain([-55, northY(-55)], NW, 13.32, -1);
      curtain(SW, east, 13.32, -1);
      curtain(NW, [-118, 7.2], 17.33, -1);
      curtain([-118, -7.2], SW, 17.33, -1);
      function turret(x, y, h, r, roof = 0, base = 0) {
        const z = h + base;
        const radial = (a, d, v) => point(x, y, v, r + d, a);
        const n = round(r * 2.9);
        tower(x, y, base, r, h, {
          n: 36,
          c: red,
          bare: true,
          rows: Math.floor(h / 5),
          size: 1.04,
          slit: 0.56,
          lit: 0.56,
        });
        for (const [v, a, b, c] of [
          [z - 7.49, 0.37, 0.31, sand],
          [z - 5.01, 0.26, 0.23, ash],
          [z - 1.82, 0.33, 0.41, sand],
          [z - 0.85, 0.79, 0.13, ash],
          [z - 0.52, 0.81, 0.21, sand],
          [z + 0.12, 1.08, 0.14, sand],
        ]) {
          drum(x, y, v, r + a, b, c, r + a + 0.043, 'stone', 36);
        }
        for (let i = 0; i < n; i++) {
          const a = (i * turn) / n,
            b = ((i + 0.5) * turn) / n;
          link(radial(a, -0.187, z - 3.62), radial(a, 0.82, z - 0.53), 0.53, ash, 'stone');
          box(...radial(a, 0.4, z - 1.61), 1.26, 0.5, 0.92, red, 'stone', a);
          if (!roof) {
            const w = ((r + 0.47) * turn) / n;
            link(radial(a, 0.54, z + 0.43), radial(a + turn / n, 0.54, z + 0.43), 0.89, red, 'stone', 0.59);
            for (const s of signs)
              box(...radial(b + (s * turn * 0.16) / n, 0.52, z + 0.68), 0.94, w * 0.254, 0.97, red, 'stone', b);
            box(...radial(b, 0.53, z + 1.62), 1.17, w * 0.648, 0.21, sand, 'marble', b);
          }
        }
        if (!roof) return;
        // Slate courses flare above the brackets. Each roof has a dormer
        // ring or a raised ventilator with a bronze point and little finial.
        const profile = [
          [0, r + 1.33],
          [0.093, r + 1.01],
          [0.171, r * 0.893],
          [0.619, r * 0.39],
          [0.85, r * 0.178],
          [1, 0.104],
        ];
        for (let j = 0; j < profile.length - 1; j++) {
          const [u, a] = profile[j],
            [v, b] = profile[j + 1];
          drum(x, y, z + 0.23 + u * roof, a, roof * (v - u), j % 2 ? azure : slate, b, 'roof', 32);
          drum(x, y, z + 0.24 + u * roof, a + 0.116, 0.136, iron, a + 0.116, 'wood', 32);
          for (let i = 0; i < 16; i++) {
            const angle = (i * turn) / 16;
            link(
              point(x, y, z + 0.23 + u * roof, a, angle),
              point(x, y, z + 0.23 + v * roof, b, angle),
              0.087,
              bronze,
            );
          }
        }
        for (let i = 0; i < 6; i++) {
          const a = (i * turn) / 6,
            P = local(x, y, a);
          const H = roof * 0.24;
          box(...P(r * 0.72, 0, z + 0.41), r * 0.57, 2.24, H, red, 'stone', a);
          tileRoof(...P(r * 0.72, 0, z + H + 0.37), r * 0.65, 2.69, 1.52, slate, a);
          windowAt(...P(r * 1.013, 0, z + 0.68), -sin(a), cos(a), 0.84, H * 0.69, 0.61, true, true);
        }
        drum(x, y, z + roof, 0.259, 1.12, bronze, 0.13, 'gold', 11);
        drum(x, y, z + roof + 1.12, 0.286, 0.33, bronze, 0.25, 'gold', 11);
        drum(x, y, z + roof + 1.44, 0.201, 1.29, bronze, 0.026, 'gold', 11);
      }
      // The low eastern roundel leaves the two currents visible on either
      // side. Its stair turns back into the courtyard, past the watch fire.
      turret(...east, 18.48, 7);
      turret(...NW, 22, 7, 9.82);
      turret(...SW, 21.82, 7, 8.48);
      turret(-14, 42.22, 19.36, 7.63, 9.02);
      turret(-21, -46, 22.43, 8.21, 11.24);
      turret(-71, -74, 24.51, 7.17);
      for (const s of signs) {
        const p = local(20, s * northY(20), -s * atan2(100, 180));
        const a = 20,
          b = s * northY(20);
        turret(a, b, 17.3, 4.08);
        standard(a, b, 17.31, 11.67, 4.01, -s * 0.491);
        brazier(...p(1.46, -1.62 * s, 17.37), 1.16);
        glow(...p(1.46, -1.62 * s, 19.31), 6.31, 1.28);
        pool(...p(1.46, -1.62 * s, 19.31), 12.71, 0.7);
        const railP = (j) => p(2.84 + 0.56 * j, -5.06 * s, 17.92 - 0.461 * j);
        for (let i = 0; i < 29; i++) {
          if (i % 4 === 0) {
            link(railP(i), p(2.84 + 0.56 * i, -5.06 * s, 16.28 - i * 0.461), 0.195, wood);
            drum(...railP(i), 0.156, 0.128, bronze, 0.092, 'wood', 8);
          }
          if (i > 0) link(railP(i - 1), railP(i), 0.176, wood);
          box(
            ...p(2.84 + 0.56 * i, -3.66 * s, 3.48),
            0.65,
            2.99,
            13.77 - i * 0.461,
            red,
            'stone',
            -s * atan2(100, 180),
          );
        }
      }
      for (const s of signs) {
        brazier(58, s * 3.1, 18.76, 1.38);
        glow(58, s * 3.1, 20.61, 8.1, 1.07);
        pool(58, s * 3.1, 20.61, 14.2, 0.72);
      }
      for (let i = 0; i < 33; i++) box(53 - 0.62 * i, 0, 3.58, 0.68, 4.02, 10.18 - i * 0.304, red, 'stone');
      box(54, 0, 3.51, 2.91, 6.14, 10.47, ash, 'stone');
      // A pair of plank doors hangs just ajar beneath a three-course
      // sandstone head. Light touches the sill and the first few treads.
      function postern() {
        const p = (u, v, d = 0) => [52.38 - d, u, 13.97 + v];
        const edge = (u) => 2.16 + 1.11 * sqrt(max(0, 1 - (u / 1.05) ** 2));
        for (let i = 0; i < 32; i++) {
          const u = (i / 16 - 1) * 1.06,
            v = ((i + 1) / 16 - 1) * 1.06;
          F([p(u, 0), p(v, 0), p(v, edge(v)), p(u, edge(u))], rgb(0xd89655), 'fire');
        }
        for (const [d, r, w, c] of [
          [0.06, 1.44, 0.27, red],
          [0.12, 1.246, 0.138, sand],
          [0.1, 1.094, 0.13, cedar],
        ]) {
          const curve = (a) => p(r * cos(a), 2.16 + 1.04 * r * sin(a), d);
          for (const s of signs) link(p(r * s, 0, d), p(r * s, 2.18, d), w, c, 'stone');
          for (let i = 0; i < 25; i++) {
            const a = (i / 25) * PI,
              b = ((i + 1) / 25) * PI;
            link(curve(a - 0.003), curve(b + 0.003), w, tint(c, i % 2 ? 1 : 0.86), 'stone');
          }
        }
        box(...p(0, 3.54, 0.18), 0.45, 0.34, 0.31, sand, 'stone');
        const hinge = 1.073;
        for (const s of signs) {
          const a = s === 1 ? 0.93 : 0.25;
          const frame = (u, v, d = 0) =>
            p(s * (hinge - u * cos(a) + d * sin(a)), v, 0.104 + u * sin(a) + d * cos(a));
          for (let i = 0; i < 8; i++) {
            const u = i * 0.134,
              v = u + 0.132;
            const top = (x) => edge(hinge - x);
            F(
              [frame(u, 0), frame(v, 0), frame(v, top(v)), frame(u, top(u))],
              tint(cedar, rnd(0.79, 1.4)),
              'wood',
            );
            link(frame(u, 0.03, 0.004), frame(u, top(u), 0.004), 0.015, wood);
          }
          for (const v of [0.34, 1.12, 1.88]) {
            link(frame(-0.023, v, 0.04), frame(0.92, v, 0.04), 0.084, iron);
            for (let j = 0; j < 4; j++)
              drum(...frame(0.063 + j * 0.26, v - 0.024, 0.09), 0.026, 0.05, bronze, 0.019, 'wood', 6);
          }
          link(frame(0.74, 1.03, 0.095), frame(0.74, 1.21, 0.095), 0.072, bronze);
          const rail = (u) => [52.74 - u * 0.62, s * 2.08, 14.31 - u * 0.304];
          link(rail(0), rail(32), 0.253, sand, 'stone');
          for (let j = 0; j <= 32; j += 4) {
            const [x, y, z] = rail(j);
            box(x, y, z - 1.42, 0.51, 0.51, 1.62, red, 'stone');
            box(x, y, z + 0.21, 0.58, 0.58, 0.141, sand, 'stone');
            if (j === 0 || j === 16) {
              drum(x, y, z + 0.37, 0.11, 0.68, wood, 0.129, 'wood', 8);
              drum(x, y, z + 1, 0.184, 0.546, honey, 0.179, 'fire', 8);
              drum(x, y, z + 1.543, 0.236, 0.214, bronze, 0.024, 'wood', 8);
              glow(x, y, z + 1.231, 2.93, 0.77);
              pool(x, y, z + 1.231, 5.6, 0.47);
            }
          }
        }
        pool(...p(-0.36, 1.1, 0.71), 6.2, 0.51);
        glow(...p(-0.31, 1.4, 0.33), 2.5, 0.51);
      }
      postern();
      // The west drawbridge, lantern gate and redwood leaves.
      t.bridge([-118, 0], [-172, 0], 4.6, 7.34, wood);
      for (const s of signs) {
        turret(-117, s * 11, 25.86, 6.17, 10.7);
        link([-119, s * 4.4, 16.3], [-145, s * 3.35, 5.09], 0.23, iron);
        standard(-116, s * 11.57, 37.31, 4.61, 3.46, s * 1.12);
      }
      arch([-117, -7.2], [-117, 7.2], 3.54, 16.97, 8.29, red, { rise: 10.91, leg: 2.6, n: 34, peak: true });
      house(-117, 0, 20.59, 14.63, 8.29, 4.17, PI / 2, sand, slate, {
        lit: 0.86,
        arch: true,
        cols: 5,
        pitch: 4.29,
      });
      for (let j = -5; j <= 5; j++) {
        const y = 0.86 * j;
        const h = 13.92,
          tip = 20.51 - 5.8 * (1 - (1 - abs(y / 7.2)) ** 0.45);
        link([-114.18, y, h], [-114.18, y, tip + 0.71], 0.21, wood);
        link([-114.18, y, h - 0.52], [-114.18, y, h + 0.12], 0.14, iron);
      }
      for (const v of [13.99, 15.48, 16.58]) link([-114.16, -5.24, v], [-114.16, 5.24, v], 0.19, wood);
      for (const s of signs) {
        const p = local(-115, s * 5.31, -s * 0.92);
        box(...p(3.2, 0, 4.45), 6.42, 0.51, 8.46, cedar, 'wood', -s * 0.92);
        for (const z of [5.62, 8.89, 11.8]) link(p(0, -s * 0.31, z), p(6.43, -s * 0.31, z), 0.28, iron, 'wood');
        brazier(-110.9, s * 5.76, 4.04, 1.79);
        glow(-110.9, s * 5.76, 6.91, 8.7, 1.17);
      }
      // Wheel Tower and the Water Gate, on the northern curtain.
      turret(-73, 72, 29.3, 10, 11.81);
      const gateA = [-55, northY(-55)],
        gateB = [-39, northY(-39)];
      const gateLen = hypot(gateB[0] - gateA[0], gateB[1] - gateA[1]);
      const gate = local(gateA[0], gateA[1], atan2(-100, 180));
      arch(gateA, gateB, 0, 10.82, 7.72, red, { rise: 7.3, leg: 2.81, cap: 1.1, n: 29 });
      for (let j = 0; j <= 32; j++) {
        const u = j / 32,
          v = (j + 1) / 32;
        const px = (x) => gate(gateLen * x, -3.98, 3.52 + 7.29 * sqrt(max(0, 1 - (2 * x - 1) ** 2)));
        if (j < 32) link(px(u), px(v), 0.77, sand, 'marble');
        if (j % 2 !== 0) continue;
        const x = gateLen * u;
        link(gate(x, 0, -0.3), gate(x, 0, 6.71), 0.177, rgb(0x532c1d), 'wood');
        link(gate(x, 0, 6.71), gate(x, 0, 11.08), 0.177, iron, 'wood');
      }
      for (let j = 0; j < 8; j++) link(gate(0, 0, 1.38 * j), gate(gateLen, 0, 1.38 * j), 0.21, iron);
      for (let j = 0; j < 9; j++) {
        const x = ((j + 0.5) * gateLen) / 9;
        box(...gate(x, 2.99, 11.86), 1.25, 1.09, 1.64, red, 'stone', atan2(-100, 180));
      }
      // Two rims, tapered oak spokes, iron hoops, cross-paddles and a wet
      // wake. The axle travels back into the tower through a stone bearing.
      const center = [-64, 84, 9.55],
        u = [0.993, -0.118],
        v = [0.118, 0.993];
      const wheel = (a, r, s) => [
        center[0] + u[0] * cos(a) * r + v[0] * s,
        center[1] + u[1] * cos(a) * r + v[1] * s,
        center[2] + r * sin(a),
      ];
      for (let i = 0; i < 32; i++) {
        const a = (i * turn) / 32,
          b = ((i + 1) * turn) / 32;
        for (const s of signs) {
          for (const [r, w, c] of [
            [8.36, 0.41, cedar],
            [8.95, 0.524, wood],
            [9.24, 0.125, iron],
            [2.07, 0.26, wood],
          ]) {
            link(wheel(a, r, s * 1.72), wheel(b, r, s * 1.72), w, c);
          }
          if (i % 2 === 0) link(wheel(a, 0.2, s * 1.69), wheel(a, 8.98, s * 1.69), 0.38, bronze);
        }
        const c = tint(sand, rnd(0.54, 0.91));
        for (const s of signs) {
          F(
            [
              wheel(a - 0.014 * s, 8.66, -2.16),
              wheel(a - 0.014 * s, 8.66, 2.16),
              wheel(a - 0.014 * s, 9.94, 2.16),
              wheel(a - 0.014 * s, 9.94, -2.16),
            ],
            c,
            'wood',
          );
          F(
            [
              wheel(a - 0.014, 8.66, 2.16 * s),
              wheel(a + 0.014, 8.66, 2.16 * s),
              wheel(a + 0.014, 9.94, 2.16 * s),
              wheel(a - 0.014, 9.94, 2.16 * s),
            ],
            c,
            'wood',
          );
        }
        link(wheel(a, 9.94, -2.16), wheel(a, 9.94, 2.16), 0.26, tint(c, 1.2), 'wood', 0.16);
      }
      link(wheel(0, 0, -15), wheel(0, 0, 3.1), 1.32, wood);
      for (const d of [-3.02, 2.22]) link(wheel(0, 0, d - 0.47), wheel(0, 0, d + 0.47), 1.69, bronze);
      // Stone steps bridge the change in height from the curtain to the
      // lower crown of the water gate. Hang the inspection lamp over its end.
      for (const s of signs) {
        for (let i = 0; i < 6; i++)
          box(
            ...gate(gateLen * (0.5 + s * 0.5) - s * (0.34 + 0.67 * i), 0, 11.86),
            0.72,
            4.07,
            1.46 - i * 0.238,
            red,
            'stone',
            atan2(-100, 180),
          );
        const x = gateLen * (0.5 + s * 0.427);
        link(gate(x, 1.93, 12.97), gate(x, 1.93, 15.8), 0.22, wood);
        link(gate(x, 1.93, 15.65), gate(x, 3.43, 15.65), 0.23, wood);
        link(gate(x, 1.93, 14.64), gate(x, 3.07, 15.65), 0.18, wood);
        drum(...gate(x, 3.12, 14.41), 0.23, 0.85, honey, 0.23, 'fire', 8);
        drum(...gate(x, 3.12, 15.23), 0.34, 0.4, bronze, 0.09, 'wood', 8);
        glow(...gate(x, 3.12, 14.84), 3.1, 0.94);
        pool(...gate(x, 3.12, 14.84), 7.3, 0.57);
      }
      for (let i = 0; i < 120; i++)
        wake(
          rnd(-69, -42),
          rnd(72, 88),
          rnd(0.38, 3.86),
          -0.43,
          rnd(0.1, 0.42),
          rnd(0.53, 1.26),
          rnd(0.04, 0.31),
        );
      for (const side of signs) {
        for (let i = 0; i < 7; i++) {
          const a = -0.7 + side * 0.51 + i * 0.041;
          for (let j = 0; j < 54; j++) {
            const z = j * 0.368 + 2.6 + 1.1 * sin(i);
            const [x, y] = point(-73, 72, z, 11.13 - z * 0.034, a + 0.079 * sin(j * 0.27));
            ball(x, y, z, rnd(0.36, 0.88), rnd(0.26, 0.65), moss, 'bough', 6);
          }
        }
      }
      for (let i = 0; i < 4; i++) {
        vessel(t, -53 + i * 3.63, 51 + 0.68 * i, -1.35, 6.91);
      }
      for (let i = 0; i < 4; i++) {
        const x = -29 + 7.13 * i;
        vessel(t, x, northY(x) + 7.33, -0.55, 7.37);
      }

      // Hall roof lantern, clustered chimney stacks and an open colonnade.
      // Keep the north wing low on the sightline to the waterwheel.
      function range(side) {
        const south = side < 0,
          x = south ? -49 : -52,
          y = south ? -22 : 23.36;
        const width = south ? 46 : 37,
          d = south ? 17.77 : 14.42,
          h = south ? 14.31 : 10.1,
          rise = south ? 8.21 : 5.72;
        const a = side * 0.067,
          P = local(x, y, a);
        house(x, y, 3.54, width, d, h, a, red, azure, {
          lit: 0.52,
          arch: true,
          rows: south ? 3 : 2,
          cols: 9,
          size: 1.04,
          pitch: rise,
          hip: 2.4,
        });
        const z = h + 3.54;
        for (const sign of signs) {
          for (let j = 0; j <= 7; j++) {
            const u = (j / 7 - 0.5) * width,
              v = sign * d * 0.51;
            box(...P(u, v, 3.61), 0.83, 1.33, h + 0.07, sand, 'stone', a);
            if (j < 7 && sign === -side) {
              const c = P(u, v + sign * 2.88, 3.6),
                b = P(u + width / 7, v + sign * 2.88, 3.6);
              arch(c, b, 3.6, 6.21, 0.62, red, { rise: 4.19, n: 14, leg: 0.72, peak: true });
              if (j % 2 === 0) glow(...P(u + 1.23, v + sign * 2.1, 8.94), 4.51, 0.64);
            }
            if (j === 0 || j === 7) continue;
            const pos = P(u, v * 0.61, z + rise * 0.19);
            house(...pos, 4.76, 3.52, 2.77, a + PI / 2, sand, slate, {
              lit: 0.74,
              rows: 1,
              cols: 1,
              size: 0.92,
              arch: true,
              pitch: 2.34,
              flue: false,
            });
            link(P(u, v, z + 0.13), P(u, 0, z + rise + 0.12), 0.153, tint(azure, 1.84), 'tile');
          }
          if (sign === -side) {
            const v = sign * (d * 0.5 + 3.33);
            const e = (u, w, r) => P(u, v - sign * w, z + r);
            F(
              [
                e(-width * 0.5, 0, 10.43 - z),
                e(width * 0.5, 0, 10.43 - z),
                e(width * 0.5, 3.5, 12.34 - z),
                e(-width * 0.5, 3.5, 12.34 - z),
              ],
              slate,
              'roof',
            );
          }
        }
        for (const s of signs) {
          const u = s * width * 0.34,
            v = side * 1.41;
          box(...P(u, v, z), 1.68, 1.68, rise + 2.48, red, 'stone', a);
          box(...P(u, v, z + rise + 2.32), 2, 2, 0.61, sand, 'marble', a);
          for (const sx of signs)
            drum(...P(u + sx * 0.41, v, z + rise + 2.94), 0.41, 1.21, ash, 0.36, 'stone', 9);
          t.mist(...P(u, v, z + rise + 4.18), 7, 1.62, -3.94, 0.27, [83, 85, 101]);
        }
        if (south) {
          box(...P(0, 0, z + rise - 2), 9.62, 4.52, 4.91, red, 'stone', a);
          tileRoof(...P(0, 0, z + rise + 2.9), 10.53, 5.38, 4.21, slate, a, 1.94);
          for (let j = -2; j <= 2; j++) {
            windowAt(...P(j * 1.77, 2.31, z + rise + 0.03), -cos(a), -sin(a), 0.92, 2.13, 0.91);
          }
        }
      }
      range(-1);
      range(1);
      // The seven-sided garden sept and a grove of firs, elms and one
      // pale heart tree, the dark inner ward beyond the two flanking halls.
      const sx = -82,
        sy = -43;
      drum(sx, sy, 3.51, 13, 16, sand, 12, 'stone', 7);
      drum(sx, sy, 19.5, 12.46, 1.41, ash, 13.21, 'stone', 7);
      dome(sx, sy, 20.87, 13.36, 12.5, azure, 28, 7);
      drum(sx, sy, 33.23, 1.73, 2.23, bronze, 0.33, 'gold', 11);
      for (let i = 0; i < 7; i++) {
        const a = (turn * i) / 7,
          b = ((i + 0.5) * turn) / 7,
          v = point(sx, sy, 3.51, 12.37, a);
        turret(v[0], v[1], 17.42, 2.33, 6.61, 3.51);
        windowAt(...point(sx, sy, 7.88, 11.44, b), -sin(b), cos(b), 3.42, 9.23, 0.83, true, true);
        const p = (j, r) => [
          sx + 0.51 * r * sin((turn * j) / 7),
          sy + 0.86 * r * sin((turn * j) / 7),
          38.33 + r * cos((turn * j) / 7),
        ];
        link(p(i, 3.6), p(i + 0.5, 1.43), 0.31, bronze, 'gold');
        link(p(i + 0.5, 1.43), p(i + 1, 3.6), 0.31, bronze, 'gold');
      }
      for (let i = 0; i < 19; i++) {
        const a = (turn * i) / 19;
        grove([-83 + 22 * cos(a), -43 + 19 * sin(a), 3.7], rnd(7, 16), moss, true);
      }
      oak(-78.4, 16.9, 3.66, 18.43, rgb(0x671f29), true);
      for (let i = 0; i < 23; i++) {
        const x = rnd(-101, -84),
          y = rnd(15, 54);
        if (i % 3) pine(x, y, 3.64, rnd(10, 24), green, true);
        else grove([x, y, 3.64], rnd(9, 18), moss, true);
      }
      for (let i = 0; i < 18; i++) {
        for (const s of signs) {
          const x = -107 + 5.17 * i,
            y = s * (4.61 + 1.16 * sin(i * 0.57));
          box(x, y, 3.61, 5.23, 0.46, 0.18, sand, 'stone');
          if (i % 4 === 0) {
            brazier(x, y, 3.79, 0.93);
            glow(x, y, 5.11, 4.61, 0.71);
          }
        }
      }
      for (const s of signs) {
        for (let j = 0; j < 4; j++) {
          const x = 5.13 + j * 3.21,
            y = s * (17.34 - j * 1.11);
          const rise = 2.2 + 0.49 * sin(j * 2.15);
          const p = local(x, y, -s * 0.47);
          for (const f of signs) {
            link(p(f * 1.1, -0.82, 3.62), p(f * 1.1, -0.82, 3.62 + rise), 0.19, wood);
            link(p(f * 1.1, 0.82, 3.62), p(f * 1.1, 0.82, 3.62 + rise), 0.19, wood);
            link(p(f * 1.1, -0.82, 3.62 + rise), p(f * 1.1, 0.82, 3.62 + rise), 0.17, wood);
          }
          tileRoof(...p(0, 0, 3.62 + rise), 2.79, 2.56, 1.24, wood, -s * 0.47);
          drum(...p(0, 0, 3.62), 0.65, 0.91, wood, 0.63, 'wood', 9);
        }
      }
      // A dray loaded with casks by the hall and the tying rail along the
      // opposite wall break up the centre of the yard below the drawbridge.
      function dray(x, y, a) {
        const p = local(x, y, a);
        for (const s of signs) {
          const circle = (i, r, u = 0) => p(r * cos(i), s * (1.12 + u), 4.47 + r * sin(i));
          for (let i = 0; i < 20; i++) {
            const a = (i * turn) / 20,
              b = ((i + 1) * turn) / 20;
            link(circle(a, 0.8), circle(b, 0.8), 0.129, bronze);
            link(circle(a, 0.867), circle(b, 0.867), 0.072, iron);
            if (i % 2 === 0) link(circle(a, 0.08), circle(a, 0.8), 0.07, bronze);
          }
          link(p(4.02, s * 0.67, 3.75), p(-1.6, s * 0.78, 4.76), 0.18, wood);
          link(p(-1.59, s * 0.94, 5.36), p(1.59, s * 0.94, 5.36), 0.12, bronze);
          for (let i = -1; i <= 1; i++)
            link(p(1.46 * i, s * 0.92, 4.5), p(1.46 * i, s * 0.92, 5.48), 0.13, cedar);
        }
        link(p(0, -1.32, 4.47), p(0, 1.32, 4.47), 0.31, cedar);
        box(...p(0, 0, 4.56), 3.12, 1.86, 0.24, sand, 'wood', a);
        for (let i = 0; i < 5; i++) {
          const x = ((i % 3) - 1) * 0.92,
            y = i < 3 ? 0.47 : -0.44;
          drum(...p(x, y, 4.81), 0.359, 0.57, bronze, 0.444, 'wood', 12);
          drum(...p(x, y, 5.38), 0.444, 0.57, bronze, 0.359, 'wood', 12);
          for (const z of [4.966, 5.81]) drum(...p(x, y, z), 0.405, 0.084, iron, 0.405, 'wood', 12);
        }
      }
      dray(-74, -6.57, -0.19);
      dray(-53, -6.31, 0.38);
      for (let i = 0; i < 8; i++) {
        const x = -68 + 4.4 * i;
        drum(x, 7.23, 3.67, 0.192, 1.54, wood, 0.168, 'wood', 10);
        if (i > 0) link([x - 4.4, 7.23, 4.88], [x + 0.07, 7.23, 4.88], 0.15, cedar);
      }
      // The solar ledge points straight east. Vary the sandstone blocks and
      // run two narrow wave courses along the coping, meeting at the prow.
      const pts = [
          [1.52, 0],
          [-1.92, -2.63],
          [-1.92, 2.63],
        ],
        base = eye - 1.67;
      t.block(pts, base - 0.59, 0.58, ash, 'marble');
      // Fourteen alternating petals and three bands of wet tile. The
      // seven-pointed star of the sept is echoed under the observer's feet.
      const rose = (a, r, h = 0.002) => point(-0.48, 0, base + h, r, a);
      for (let j = 0; j < 112; j++) {
        const a = (turn * j) / 112,
          b = (turn * (j + 1)) / 112;
        for (const [r, s, c] of [
          [0.13, 0.176, bronze],
          [0.176, 0.732, azure],
          [0.737, 0.812, cedar],
          [0.815, 0.932, blue],
          [0.937, 0.976, bronze],
        ]) {
          F([rose(a, r), rose(b, r), rose(b, s), rose(a, s)], tint(c, 0.94 + 0.051 * sin(2.42 * j)), 'matte');
        }
        const w = (a) => 0.878 + 0.031 * cos(14 * a);
        link(rose(a, w(a), 0.007), rose(b, w(b), 0.007), 0.021, bronze, 'matte', 0.007);
      }
      for (let j = 0; j < 14; j++) {
        const a = (turn * j) / 14;
        const c = j % 2 ? red : sand;
        for (const s of signs) {
          F(
            [rose(a, 0.161, 0.006), rose(a + s * 0.156, 0.437, 0.006), rose(a, 0.691, 0.006)],
            tint(c, s > 0 ? 0.96 : 0.81),
            'matte',
          );
          link(rose(a, 0.691, 0.007), rose(a + s * 0.156, 0.437, 0.007), 0.013, bronze, 'matte', 0.007);
        }
        if (j % 2 === 0) link(rose(a, 0.72, 0.006), rose(a, 0.827, 0.006), 0.039, bronze, 'matte', 0.007);
      }
      drum(-0.48, 0, base - 0.009, 0.138, 0.016, bronze, 0.135, 'matte', 32);
      drum(-0.48, 0, base + 0.005, 0.101, 0.006, azure, 0.101, 'matte', 32);
      for (let i = 0; i < 3; i++) {
        const start = pts[i],
          end = pts[(i + 1) % 3];
        const diff = end.map((x, j) => x - start[j]),
          d = hypot(...diff),
          a = atan2(diff[1], diff[0]);
        const p = local(...start, a);
        const v = (u, off, h) => p(u * d, off, base + h);
        const n = round(d / 0.48);
        for (let j = 0; j < n; j++) {
          const u = (j + 0.5) / n;
          box(...v(u, 0, -0.06), d / n + 0.008, 0.291, 0.731, tint(red, rnd(0.86, 1.14)), 'stone', a);
          box(...v(u, 0, 0.686), d / n - 0.009, 0.357, 0.101, tint(sand, rnd(0.81, 1.09)), 'ash', a);
          box(...v(u, 0, 0.774), d / n - 0.008, 0.321, 0.031, tint(sand, rnd(0.69, 1.07)), 'ash', a);
          const m = (du, off, z = 0.806) => v(u + du / d, off, z);
          const edge = (0.5 * d) / n - 0.004;
          for (const s of signs) {
            F(
              [m(-edge, 0.162 * s), m(edge, 0.162 * s), m(edge, 0.177 * s, 0.779), m(-edge, 0.177 * s, 0.779)],
              sand,
              'ash',
            );
            link(m(-edge, 0.136 * s), m(edge, 0.136 * s), 0.007, bronze, 'wood', 0.007);
          }
          const f = sin(14 * PI * u) * 0.033;
          const diamond = (h, r, c) =>
            F([m(-2.31 * r, f, h), m(0, f - r, h), m(2.31 * r, f, h), m(0, f + r, h)], c, 'matte');
          diamond(0.81, 0.021, bronze);
          diamond(0.812, 0.015, azure);
          drum(...m(0, f, 0.812), 0.008, 0.005, bronze, 0.004, 'matte', 7);
        }
        link(v(0, -0.03, 0.674), v(1, -0.03, 0.674), 0.351, ash, 'matte', 0.047);
        link(v(0, -0.151, 0.544), v(1, -0.151, 0.544), 0.036, bronze, 'wood');
        link(v(0, -0.157, 0.266), v(1, -0.157, 0.266), 0.061, ash, 'stone');
        for (const s of signs) {
          const inlay = (u) => v(u, s * 0.059 + 0.033 * sin(14 * PI * u), 0.81);
          for (let j = 0; j < 124; j++) {
            link(inlay(j / 124), inlay((j + 1) / 124), 0.014, s > 0 ? bronze : azure, 'matte', 0.008);
          }
        }
        const [x, y] = start;
        drum(x, y, base, 0.226, 0.734, red, 0.202, 'stone', 8, a);
        drum(x, y, base + 0.734, 0.227, 0.098, ash, 0.232, 'matte', 8, a);
        drum(x, y, base + 0.83, 0.213, 0.018, bronze, 0.212, 'matte', 8, a);
        drum(x, y, base + 0.848, 0.191, 0.011, iron, 0.186, 'matte', 32);
        drum(x, y, base + 0.859, 0.173, 0.005, bronze, 0.173, 'matte', 32);
        drum(x, y, base + 0.864, 0.16, 0.007, azure, 0.158, 'matte', 32);
        const at = (u, v, h) => [x + 0.289 * (v - 0.5), y - 0.289 * (u - 0.5), base + 0.873 + h * 0.079];
        for (let j = 0; j < 32; j++) {
          const a = (j * turn) / 32;
          drum(...point(x, y, base + 0.86, 0.18, a), 0.006, 0.005, j % 4 ? bronze : silver, 0.003, 'matte', 6);
        }
        trout(at);
      }
      function watchLamp(x, y, h, s) {
        const k = 0.565,
          p = (r, a, d) => point(x, y, h + d * k, r * k, a);
        const parts = [
          [0, 0.152, 0.052, 0.147, iron],
          [0.05, 0.121, 0.067, 0.077, bronze],
          [0.116, 0.092, 0.057, 0.137, iron],
          [0.171, 0.148, 0.019, 0.148, bronze],
          [0.19, 0.105, 0.242, 0.112, honey, 'fire'],
          [0.431, 0.138, 0.027, 0.161, bronze],
          [0.458, 0.172, 0.12, 0.072, azure],
          [0.576, 0.067, 0.073, 0.043, bronze],
        ];
        for (const [z, r, d, b, c, m = 'wood'] of parts) drum(x, y, h + z * k, r * k, d * k, c, b * k, m, 10);
        for (let i = 0; i < 10; i++) {
          const a = (i * turn) / 10,
            b = ((i + 1) * turn) / 10;
          link(p(0.118, a, 0.19), p(0.128, a, 0.441), 0.017 * k, iron);
          link(p(0.162, a, 0.461), p(0.063, a, 0.581), 0.012 * k, bronze);
          link(p(0.13, a, 0.273), p(0.13, b, 0.273), 0.009 * k, bronze);
          link(p(0.13, a, 0.273), p(0.13, b, 0.415), 0.006 * k, bronze);
          link(p(0.13, b, 0.273), p(0.13, a, 0.415), 0.006 * k, bronze);
        }
        const ring = (u) => [
          x + 0.071 * k * cos(u),
          y + s * 0.021 * k * cos(u),
          h + 0.696 * k + 0.071 * k * sin(u),
        ];
        for (let i = 0; i < 19; i++) link(ring((turn * i) / 19), ring((turn * (i + 1)) / 19), 0.012 * k, bronze);
        glow(x, y, h + 0.32 * k, 0.57, 0.6);
        pool(x, y, h + 0.34 * k, 1.58, 0.32);
      }
      for (const s of signs) {
        const x = -0.53,
          y = (s * (1.52 - x) * 2.63) / 3.44;
        watchLamp(x, y, base + 0.81, s);
      }
      // A river lighter keeps to the Red Fork. A single
      // lantern hangs under a hood above the steering sweep. A tarred
      // awning and a few uncovered casks give the boat its own silhouette.
      function lighter(x, y, a, k = 1) {
        const deck = local(x, y, a),
          at = (u, v, z) => deck(u * k, v * k, z * k);
        const hull = (u, s, j) =>
          at(9.4 * u, s * (0.42 + 1.66 * (1 - u ** 4)) * (0.67 + 0.33 * j), -0.072 + j * (1.37 + 0.84 * u ** 4));
        for (let i = 0; i < 24; i++) {
          const u = i / 12 - 1,
            v = (i + 1) / 12 - 1;
          F([hull(u, 1, 1), hull(v, 1, 1), hull(v, -1, 1), hull(u, -1, 1)], bronze, 'wood');
          for (const s of signs) {
            F([hull(u, s, 0), hull(v, s, 0), hull(v, s, 1), hull(u, s, 1)], cedar, 'wood');
            link(hull(u, s, 1), hull(v, s, 1), 0.18 * k, wood);
            link(hull(u, s, 0.69), hull(v, s, 0.69), 0.087 * k, bronze);
          }
        }
        for (const s of signs) {
          F([hull(s, -1, 0), hull(s, 1, 0), hull(s, 1, 1), hull(s, -1, 1)], wood, 'wood');
          for (const u of [-5.7, -3.6, -1.37]) link(at(u, s * 1.6, 1.3), at(u, s * 1.6, 3.54), 0.12 * k, wood);
          link(at(-5.84, s * 1.6, 3.58), at(-1.14, s * 1.6, 3.58), 0.16 * k, wood);
          for (let i = 0; i < 11; i++) {
            const roof = (u, d) => at(u, s * d * 1.86, 3.51 + 0.82 * cos(d * 1.57));
            F(
              [roof(-5.94, i / 11), roof(-0.96, i / 11), roof(-0.96, (i + 1) / 11), roof(-5.94, (i + 1) / 11)],
              tint(sand, 0.68 + 0.27 * sin(i * 1.25)),
              'wood',
            );
          }
          for (let i = 0; i < 4; i++) {
            const p = (z) => at(0.26 + 1.33 * i, s * 0.72, z);
            drum(...p(1.33), 0.51 * k, 0.68 * k, cedar, 0.61 * k, 'wood', 9);
            drum(...p(2.01), 0.61 * k, 0.61 * k, bronze, 0.51 * k, 'wood', 9);
            drum(...p(1.98), 0.65 * k, 0.083 * k, iron, 0.65 * k, 'wood', 9);
          }
        }
        link(at(5.43, 0, 1.35), at(5.43, 0, 6.14), 0.21 * k, wood);
        link(at(6.39, 0, 2.1), at(7.11, 0, 2.88), 0.27 * k, wood);
        for (const s of signs) link(at(5.43, 0, 6.09), at(s * 8.46, 0, 2.29), 0.058 * k, wood);
        link(at(-6.14, 0, 3.24), at(-12.4, 1.87, -0.06), 0.17 * k, wood);
        link(at(-5.31, 1.51, 3.49), at(-6.93, 1.51, 3.49), 0.138 * k, wood);
        drum(...at(-6.57, 1.51, 2.63), 0.18 * k, 0.65 * k, honey, 0.18 * k, 'fire', 8);
        drum(...at(-6.57, 1.51, 3.24), 0.26 * k, 0.22 * k, bronze, 0.092 * k, 'wood', 8);
        glow(...at(-6.57, 1.51, 2.98), 4.13 * k, 0.84);
        pool(...at(-6.57, 1.51, 2.98), 7.72 * k, 0.55);
      }
      lighter(16, -94, 0.31);
      lighter(185, -73, 0.045, 0.84);
      sight('Tumblestone', 39, 87, 1.5, 57, 6);
      sight('Red Fork', 32, -94, 1.5, 54, 9);
      sight('Confluence', 186, 0, 0, 43, 6);
      sight('Wheel Tower', -73, 72, 24, 37, -0.7);
      sight('West gate', -117, 0, 18, 44, 7);
    },
  };
  return { riverrun };
};

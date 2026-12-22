'use strict';
// A river sequence. Leave a long arch for the lightermen downstream,
// a footbridge at the observer and two well-inhabited crossings upriver.
const { PI, sin, cos, ceil, abs } = Math,
  turn = 2 * PI;
module.exports = function bridges(t, shore, light) {
  const { F, drum, box, arch, point, link, glow, pool, rgb, tint, local, house, tower, flag } = t;
  const rock = rgb(0x303847),
    dark = rgb(0x161e2e),
    honey = rgb(0x605850);
  const chalk = rgb(0x606372),
    marble = rgb(0x485261),
    ochre = rgb(0x896e45),
    iron = rgb(0x1e222c);
  const bronze = rgb(0x594135),
    copper = rgb(0x21404a),
    blue = rgb(0x20344b);
  const observer = Boolean(t.north),
    south = 538.1,
    deck = 17.61;
  // A pierced copper lantern, its hood held off the chimney by a gallery.
  function watchLight(x, y, z, scale = 1) {
    const p = (r, a, h) => point(x, y, z + scale * h, scale * r, a);
    const turnings = [
      [0, 0.29, 0.12, 0.29, bronze],
      [0.12, 0.28, 0.19, 0.16, iron],
      [0.31, 0.17, 0.07, 0.17, ochre],
      [0.38, 0.123, 0.23, 0.073, bronze],
      [0.61, 0.086, 0.76, 0.072, iron],
      [1.37, 0.092, 0.09, 0.13, ochre],
      [1.46, 0.13, 0.27, 0.39, bronze],
      [1.73, 0.45, 0.061, 0.46, ochre],
      [1.79, 0.402, 0.067, 0.41, iron],
      [1.86, 0.328, 0.68, 0.365, rgb(0xffc478), 'fire'],
      [2.54, 0.41, 0.13, 0.43, iron],
      [2.67, 0.51, 0.07, 0.53, ochre],
      [2.74, 0.51, 0.25, 0.23, copper],
      [2.99, 0.23, 0.18, 0.13, bronze],
      [3.17, 0.142, 0.08, 0.112, ochre],
      [3.25, 0.134, 0.22, 0.031, iron],
    ];
    for (const [h, r, d, rt, c, m = 'wood'] of turnings)
      drum(x, y, z + scale * h, r * scale, d * scale, c, rt * scale, m, 8, 0.27);
    for (let i = 0; i < 8; i++) {
      const a = (i * turn) / 8 + 0.27,
        b = a + turn / 8;
      link(p(0.376, a, 1.83), p(0.407, a, 2.61), 0.051 * scale, iron);
      link(p(0.54, a, 2.73), p(0.23, a, 3), 0.038 * scale, bronze);
      link(p(0.39, a, 1.87), p(0.417, b, 2.13), 0.017 * scale, bronze);
      link(p(0.4, a, 2.13), p(0.395, b, 1.87), 0.017 * scale, bronze);
      link(p(0.398, a, 2.39), p(0.403, b, 2.39), 0.035 * scale, iron);
      if (i % 2 !== 0) continue;
      link(p(0.092, a, 0.91), p(0.414, a, 1.71), 0.038 * scale, bronze);
      link(p(0.316, a, 1.3), p(0.132, a, 1.39), 0.041 * scale, bronze);
    }
    glow(x, y, z + scale * 2.15, 3.8 * scale, 1.1, [255, 146, 69]);
    pool(x, y, z + scale * 2.15, 7.44 * scale, 0.72);
  }
  function sill(x1, x2, y, front) {
    const z = deck,
      span = x2 - x1;
    const sides = ceil(span / 1.49);
    for (const [a, w, d, c, m] of [
      [0.06, 0.53, 0.12, rock, 'marble'],
      [0.18, 0.44, 0.14, marble, 'marble'],
      [0.765, 0.33, 0.083, rock, 'slate'],
      [0.81, 0.393, 0.065, honey, 'matte'],
      [0.865, 0.414, 0.106, marble, 'matte'],
    ]) {
      box((x1 + x2) / 2, y, z + a - 0.01, span, w, d, c, m);
    }
    for (let j = 0; j <= sides; j++) {
      const w = span / sides,
        x = x1 + j * w;
      const close = front && observer && abs(x - 53) < 27;
      if (close) {
        for (const [h, s, d, r, c] of [
          [0.227, 0.202, 0.083, 0.194, marble],
          [0.31, 0.174, 0.091, 0.11, honey],
          [0.4, 0.11, 0.258, 0.107, marble],
          [0.658, 0.098, 0.086, 0.182, marble],
          [0.744, 0.222, 0.08, 0.222, rock],
        ]) {
          drum(x, y, z + h, s, d, c, r, 'matte', 8, 0.392);
        }
        // Open quatrefoil roundels on the water side.
        if (j === sides) continue;
        const v = (u, h) => [x + w * u, y, z + h];
        const radius = 0.286;
        for (let l = 0; l < 20; l++) {
          const a = (turn * l) / 20,
            b = (turn * (l + 1)) / 20;
          const ring = (r, k) => v(0.5 + r * cos(k) * 0.89, 0.489 + r * sin(k));
          link(ring(radius, a), ring(radius, b), 0.079, tint(rock, 1.16), 'matte', 0.092);
          if (l % 5 === 0) link(ring(0.283, a), ring(0.366, a), 0.077, bronze);
        }
        for (const sign of [-1, 1]) {
          const u = sign > 0 ? 0.121 : 0.879;
          link(v(u, 0.41), v(0.5 - sign * 0.153, 0.761), 0.118, marble, 'matte');
          link(v(u, 0.31), v(0.5 - sign * 0.193, 0.205), 0.118, marble, 'matte');
        }
      } else box(x, y, z + 0.23, 0.27, 0.27, 0.58, marble, 'stone');
      if (j % 4 === 0) {
        box(x, y, z + 0.1, 0.51, 0.51, 0.875, rock, 'matte');
        box(x, y, z + 0.88, 0.577, 0.577, 0.085, honey, 'matte');
        box(x, y, z + 0.964, 0.536, 0.546, 0.082, marble, 'matte');
      }
    }
  }
  function footpath(l, r) {
    sill(l, r, south, true);
    sill(l, r, 551.87, false);
    // Differently tinted, worn wheel tracks with a narrow ochre edge inlay.
    for (const sign of [-1, 1]) {
      const mid = (r + l) / 2;
      for (const [y, w, c] of [
        [1.82, 0.33, dark],
        [4.58, 0.36, marble],
        [4.92, 0.1, dark],
        [5.16, 0.22, rock],
        [6.46, 0.19, rock],
      ]) {
        box(mid, 545 + y * sign, deck - 0.012, r - l, w, 0.024, c, 'matte');
      }
    }
    for (let j = 0; j < 20; j++) {
      for (const sign of [-1, 1]) {
        const x = 53 + (j - 10) * 1.6,
          y = 545 + 4.58 * sign,
          h = deck + 0.018;
        F(
          [
            [x - 0.51, y, h],
            [x, y + 0.16, h],
            [x + 0.51, y, h],
            [x, y - 0.16, h],
          ],
          honey,
          'matte',
        );
      }
      const c = 53 + (j - 10) * 1.6;
      for (let k = 0; k < 12; k++) {
        const d = 537.81 + 1.12 * (k + 0.5);
        box(
          c + 0.8 * (k % 2),
          d,
          deck - 0.024,
          1.57,
          1.089,
          0.031,
          tint(rock, 0.81 + 0.21 * sin(j * 9 + k * 31)),
          'slate',
        );
      }
    }
    // A clear transverse opening by the observer between the lamp piers.
    for (const y of [south, 551.87]) {
      for (let j = -4; j <= 5; j++) {
        const x = 53 + j * 22 + (y === south ? -9.2 : 10.17);
        if (x < l + 5 || x > r - 5) continue;
        box(x, y, deck, 0.83, 0.8, 1.04, marble, 'matte');
        box(x, y, deck + 1.04, 0.91, 0.86, 0.095, chalk, 'marble');
        watchLight(x, y, deck + 1.13, 0.91 + 0.08 * (j % 3));
      }
    }
    // Canvas booths several bays away, a few left packed for the night.
    for (const x of [3, 20, 84, 94, 123, 136, 149]) {
      const y = x === 94 || x === 136 ? 540 : 549.1;
      const p = local(x, y, 0.045 * sin(x));
      const canopy = x % 2 ? rgb(0x572a2e) : copper;
      const angle = 0.045 * sin(x);
      for (const u of [-3.6, 3.6])
        for (const v of [-1.76, 1.76]) {
          link(p(u, v, deck), p(u, v, deck + 3.43), 0.14, bronze);
        }
      for (let i = 0; i < 11; i++) {
        const u = (i / 11 - 0.5) * 8,
          v = u + 8 / 11;
        for (const s of [-1, 1]) {
          const high = (u, j) =>
            p(u, j * s * 2.21, deck + 4.38 - 1.11 * j - 0.19 * sin(PI * j) - 0.004 * (16 - u * u));
          const c = i % 2 ? tint(chalk, 0.89) : canopy;
          for (let k = 0; k < 5; k++)
            F([high(u, k / 5), high(v, k / 5), high(v, (k + 1) / 5), high(u, (k + 1) / 5)], c, 'cloth');
          F([high(u, 1), high(v, 1), p((u + v) / 2, 2.23 * s, deck + 2.9)], c, 'cloth');
          if (i === 0) box(...p(0, s * 1.56, deck), 7.2, 0.69, 1.08, bronze, 'wood', angle);
          if (i === 0 && x % 2) link(p(-3.6, s * 1.84, deck + 2.68), p(3.6, s * 1.84, deck + 2.68), 0.16, bronze);
        }
      }
      for (const u of [-2.4, -1.38, 0.75, 1.94]) {
        drum(...p(u, 0.31, deck), 0.412, 0.93, bronze, 0.434, 'wood', 9);
        if (x % 2 !== 0) drum(...p(u, 0.31, deck + 0.48), 0.43, 0.089, dark, 0.433, 'wood', 9);
      }
      if (x % 2 === 0) glow(...p(2.2, -1.8, deck + 2.34), 4.6, 0.59);
    }
  }
  // The river sits well below the stone spans. Carry each bridge down
  // to the street with paired flights, a narrow cart ramp and arches
  // over the continuous quayside footway on both banks.
  function landing(x, y, s, academy) {
    const p = (u, v, h) => [x + s * u, y + v, h];
    const gate = y === 232 || y === 545;
    if (academy) {
      house(x + s * 9, y, 4.58, 28, 21, 24, 0, marble, copper, {
        lit: 0.66,
        arch: true,
        cols: 5,
        size: 1.04,
        pitch: 9.33,
      });
      return;
    }
    const length = gate ? 81 : 62;
    for (let i = 0; i < 4; i++) {
      const u = (i * length) / 4,
        d = ((i + 1) * length) / 4;
      const top = (k) => deck + ((4.65 - deck) * k) / length;
      const a = top(u),
        b = top(d);
      if (i < 3)
        arch(p(u, 0, 0), p(d, 0, 0), 4.61, b - 5.22, 15.2, rock, {
          rise: (b - 5.22) * 0.86,
          leg: 2.55,
          cap: 0.73,
          n: 13,
        });
      for (const sign of [-1, 1]) {
        const v = sign * 7.42;
        F(
          [p(u, v, a), p(d, v, b), p(d, v, i < 3 ? b - 0.73 : 4.57), p(u, v, i < 3 ? b - 0.73 : 4.57)],
          rock,
          'stone',
        );
        link(p(u, v, a), p(d, v, b), 0.76, marble, 'stone', 0.38);
        link(p(u, v, a + 0.78), p(d, v, b + 0.78), 0.54, chalk, 'stone', 0.84);
        if (i > 0 && i % 2 === 0) watchLight(...p(u, v, a + 1.26), 0.8);
      }
      F([p(u, -7.47, a), p(d, -7.47, b), p(d, 7.47, b), p(u, 7.47, a)], rock, 'stone');
    }
    for (const sign of [-1, 1]) {
      const v = sign * 9.93;
      tower(...p(0.32, v, 4.56), 4.91, 23.37, {
        c: rock,
        lit: 0.52,
        slit: 0.92,
        rows: 4,
        roof: 9.36,
        cap: copper,
      });
      flag(...p(0.32, v, 37.34), 6.81, ochre, 1.42, 0.37);
      for (let j = 0; j < 37; j++) {
        const u = (j + 0.5) * 0.81;
        box(...p(u, v + sign * 7, 4.55), 0.83, 6.43, (13.07 * (37 - j)) / 37, marble, 'stone');
      }
      for (let j = 0; j < 5; j++) {
        const vx = sign * (13.5 + 3 * j);
        if (j === 0 || j === 4) watchLight(...p(0.42, vx, deck), 0.76);
        box(...p(0.47, vx, 4.56), 2.88, 3.01, deck - 4.56, rock, 'stone');
      }
    }
    // A slim covered chamber joins the end turrets. It frames the
    // causeway in the reverse view without crossing the river vista.
    arch(p(0, -8.6, 0), p(0, 8.6, 0), deck, 8.9, 5.9, marble, { n: 18, rise: 6.14, peak: true, cap: 0.79 });
    t.tileRoof(x, y, deck + 9.59, 20.11, 7.41, 3.12, copper, PI * 0.5);
    for (let i = 1; i < 5; i++) {
      const u = 82 + i * 6.53;
      for (const sign of [-1, 1]) watchLight(...p(u, sign * 10, 4.69), 0.76);
    }
  }
  for (const y of [232, 545, 724, 931, 1299]) {
    const l = shore(y, -1) - 12,
      r = shore(y, 1) + 12,
      n = y === 232 ? 5 : y === 931 ? 6 : 7,
      u = (r - l) / n;
    const academy = y === 724 || y === 931;
    const h = 15.6;
    for (let i = 0; i < n; i++) {
      const a = l + i * u,
        b = a + u,
        c = (a + b) / 2;
      arch([a, y], [b, y], -0.4, h + 0.4, 15, rock, { leg: 4.7, n: 20, cap: 2, rise: 11, peak: academy });
      // Secondary archivolts and projecting upstream cutwaters.
      for (const sign of [-1, 1]) {
        const v = y + sign * 7.58;
        arch([a + 1.24, v], [b - 1.24, v], 1.22, 14.18, 0.48, marble, {
          n: 22,
          cap: 0.89,
          rise: 10.06,
          peak: academy,
          skip: true,
        });
        box(c, v, h + 0.953, u + 0.05, 0.673, 0.34, marble);
        box(c, v, h + 1.64, u + 0.07, 0.81, 0.39, chalk);
        drum(a, v, -1, 4.87, 14.3, rock, 3.92, 'stone', 7, 0.23);
        drum(a, v, 13.2, 4.19, 1.27, marble, 4.42, 'stone', 7, 0.23);
        drum(a, v, 14.41, 4.38, 3.25, rock, 0.44, 'stone', 7, 0.23);
      }
      if (academy) {
        if (i === 3 && y === 724) {
          const root = deck + 0.06;
          arch([a, y], [b, y], root, 11, 8, marble, { n: 18, rise: 8, cap: 1.16, leg: 2.7, peak: true });
          house(c, y, root + 12.02, u + 1.1, 10.22, 6.45, 0, marble, copper, {
            lit: 0.64,
            arch: true,
            cols: 5,
            size: 1.27,
            pitch: 6.42,
          });
          for (const j of [a, b]) {
            tower(j, y - 1.9, deck, 3.51, 25.9, {
              c: chalk,
              roof: 12.48,
              cap: copper,
              bare: true,
              lit: 0.52,
              rows: 4,
              size: 1.19,
              slit: 0.73,
            });
            flag(j, y - 1.9, deck + 38.62, 5.23, ochre, 1.39);
          }
        } else {
          const high = 11 + 4.7 * sin(i * 1.56 + y) + 3.6 * (i % 3);
          const roof = i % 3 ? blue : copper;
          const colour = i % 2 ? marble : rock;
          house(c, y, deck - 0.02, u + 0.22, 12.76, high, 0, colour, roof, {
            arch: true,
            lit: 0.48,
            cols: 5,
            size: 0.98,
            pitch: 6.62,
          });
          const g = deck + high;
          box(c, y - 6.46, g - 1.94, u, 0.47, 0.59, marble);
          for (let j = -2; j < 3; j++) {
            const x = c + (u * j) / 5;
            box(x, y - 6.54, deck, 0.81, 1.1, high - 0.09, rock);
            if (j % 2 === 0) {
              house(x, y - 4.01, g - 0.14, 3.66, 4.88, 2.46, PI * 0.5, colour, roof, {
                arch: true,
                lit: 0.57,
                size: 0.71,
                cols: 1,
                pitch: 2.41,
                flue: false,
              });
            }
          }
        }
      }
      if (y !== 545 && i > 0) {
        if (y === 232 || i % 2 === 0) {
          watchLight(a, y - 6.82, deck + 1.08, y === 232 ? 1.39 : 1.06);
          glow(a, y - 7.33, deck + 3.82, 9, 0.88);
        }
        if (y !== 232) light(t, c, y - 7.97, deck - 0.11, 0.8);
      }
    }
    landing(l, y, -1, academy);
    landing(r, y, 1, academy);
    if (y === 232) {
      for (let i = 0; i < n; i++) {
        const center = l + u * (i + 0.5);
        for (const v of [-1, 1]) {
          for (let j = 0; j < 7; j++) {
            const x = center + u * (j / 7 - 0.42857);
            box(x, y + v * 6.97, deck - 0.11, 1.16, 1.26, 1.7, marble);
            box(x, y + v * 6.97, deck + 1.56, 1.43, 1.36, 0.33, honey);
          }
          if (i === 1 || i === 3) {
            watchLight(center, y + v * 6.97, deck + 1.87, 1.06);
            glow(center, y + v * 6.97, deck + 3.89, 8.5, 0.87);
          }
        }
        // Wall-side porters' rests under a slate canopy. The arch
        // above the broadest channel remains completely open.
        if (i === 0 || i === 4) {
          const side = i === 0 ? -1 : 1;
          const c = center + side * 2;
          for (let j = 0; j < 4; j++)
            for (const v of [-1, 1]) {
              const x = c - 13.2 + j * 8.8;
              drum(x, y + v * 5.2, deck, 0.45, 4.82, marble, 0.33, 'stone', 8);
              link([x, y + v * 5.2, deck + 4.63], [x, y, deck + 7.82], 0.29, bronze);
            }
          t.tileRoof(c, y, deck + 4.79, 31, 13.4, 4.46, copper, 0, 4.9);
        }
      }
    }
    if (y === 545) footpath(l, r);
    else
      for (const sign of [-1, 1]) {
        box((l + r) * 0.5, y + sign * 7, deck, r - l, 0.72, 1.08, marble);
        box((l + r) * 0.5, y + sign * 7, deck + 1.04, r - l, 0.89, 0.24, chalk);
        for (let i = 0; i < n; i++) box(l + u * i, y + sign * 7, deck, 1.11, 1.12, 1.66, marble);
      }
  }
};

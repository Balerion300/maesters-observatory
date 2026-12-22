'use strict';
// A street plan expressed as rows of deep, narrow stone plots. Layout
// randomness is independent of window culling in each of the two views.
const { PI, sin, cos, abs, atan2, min, max, floor } = Math;
module.exports = function wards(t, { shore, rnd, domedHall }) {
  const { link, tower, drum, windowAt, house, box, tint, rgb, local, glow } = t;
  const rock = rgb(0x263344),
    iron = rgb(0x161b29),
    lime = rgb(0x676875),
    bronze = rgb(0x694e37);
  const cypress = rgb(0x162d2c),
    slate = rgb(0x1d3244),
    wood = rgb(0x352c34);
  const tiles = [slate, wood, rgb(0x353140), rgb(0x263e48), rgb(0x3e3132), rgb(0x30374b), rgb(0x352731)];
  const fronts = [rock, rgb(0x484455), rgb(0x3e3a45), rgb(0x493d41), rgb(0x4b5560)];
  function court(x, y, width, d, angle) {
    const L = local(x, y, angle);
    box(x, y, 4.59, width, d, 0.087, rgb(0x102124), 'earth', angle);
    for (const s of [-1, 1]) {
      box(...L(s * width * 0.49, 0, 4.61), 0.81, d, 2.77, rock, 'stone', angle);
      box(...L(0, s * d * 0.49, 4.61), width, 0.77, 2.77, rock, 'stone', angle);
    }
    const trees = floor(rnd(2, 6));
    for (let i = 0; i < trees; i++) {
      const p = L(rnd(-width * 0.33, width * 0.35), rnd(-d * 0.34, d * 0.32), 4.56),
        h = rnd(7.5, 15);
      drum(...p, 0.77, 3.8, wood, 0.396, 'wood', 6);
      if (i % 2 === 0) {
        p[2] += 2.66;
        drum(...p, 0.74, h * 0.28, cypress, 2.32, 'leaf', 6);
        p[2] += 0.28 * h;
        drum(...p, 2.31, h * 0.72, cypress, 0.18, 'leaf', 6);
      } else t.ball(p[0], p[1], p[2] + h * 0.74, h * 0.39, h * 0.49, cypress, 'leaf', 7);
    }
    glow(...L(-width * 0.4, d * 0.37, 7.6), 6.2, 0.72);
  }
  function chimney(P, w, d, top, pitch, angle, c) {
    const u = w * rnd(-0.41, 0.4),
      h = top + pitch + rnd(1.34, 3.89);
    const v = rnd(-0.16, 0.16) * d;
    box(...P(u, v, top - 0.24), 1.17, 1.34, h - top + 0.21, c, 'stone', angle);
    box(...P(u, v, h - 0.44), 1.59, 1.66, 0.47, iron, 'stone', angle);
    if (rnd() < 0.16) t.mist(...P(u, v, h + 0.06), 7.51, 8.52, -10.7, 0.18, [59, 66, 79]);
  }
  function tenement(x, y, w, d, h, a, c, roof, detailed) {
    const P = local(x, y, a);
    const pitch = d * rnd(0.29, 0.64),
      top = h + 4.57,
      hip = rnd() > 0.49 ? 0 : min(w * 0.27, d * rnd(0.14, 0.41));
    const many = rnd() > 0.65;
    house(x, y, 4.57, w, d, h, a, c, roof, {
      detail: false,
      rows: many ? 3 : 2,
      cols: many ? 4 : 3,
      size: rnd(0.76, 1.21),
      lit: rnd(0.24, 0.62),
      hip,
      pitch,
      arch: many,
    });
    if (!detailed) return;
    const corner = rnd();
    if (corner < 0.078) {
      tower(...P(-w * 0.39, d * 0.39, 4.56), rnd(3.14, 5.17), h + rnd(6.4, 19.1), {
        detail: false,
        n: 12,
        rows: 3,
        lit: 0.52,
        slit: 0.63,
        roof: rnd(8, 19),
        cap: roof,
      });
    } else if (corner < 0.71) {
      chimney(P, w, d, top, pitch, a, c);
      if (corner < 0.28) chimney(P, w, d, top, pitch, a, c);
    }
    if (!hip && w > 13) {
      // Narrow attic windows on projecting gables catch a little light.
      for (const s of [-1, 1]) {
        const v = d * 0.388 * s;
        const h1 = top + pitch * 0.41;
        const wx = rnd(0.85, 1.53);
        box(...P(0, v, top - 0.02), 3.41, 3.79, h1 - top + 0.38, c, 'stone', a);
        t.tileRoof(...P(0, v, h1 + 0.35), 4.1, 3.76, 1.56, roof, a + PI / 2, 0, false);
        windowAt(...P(0, s * 1.93 + v, h1 - 0.99), -s * cos(a), -s * sin(a), wx, 1.33, 0.63, false, false);
      }
    }
    for (const s of [-1, 1]) {
      link(P((s * w) / 2, -d * 0.5, top), P((s * w) / 2, d * 0.5, top), 0.29, iron, 'wood');
      box(...P(0, s * d * 0.5, top - 0.21), w + 0.44, 0.66, 0.68, iron, 'wood', a);
    }
    if (rnd() < 0.56) glow(...P(w * 0.37, -d * 0.58, 8.2), rnd(6.7, 11.8), rnd(0.47, 1.46));
  }
  function row(side, y, river, outer) {
    const length = (outer - river) * side;
    const urban = y > -530 && y < 1450;
    const phases = 0.013 * y + 0.04 * side;
    const alignment = -atan2(shore(y + 17.5, side) - shore(y - 17.5, side), 35);
    const bar = (h, u, d) => [shore(u, side) + side * (d + 0.31 * sin(0.14 * u)), u, h];
    // A continuous river road follows both banks.
    for (const d of [5.82, 13.69]) {
      link(bar(4.648, y, d), bar(4.648, y + 35, d), d < 10 ? 1.38 : 0.44, d < 10 ? rock : lime, 'stone', 0.038);
    }
    for (let i = 0, d = 17 + rnd(-3, 6); d < length - 15; i++) {
      const near = urban && d < 567;
      const w = near ? rnd(13.71, 21.5) : rnd(17.83, 32.13);
      const mid = d + w * 0.5;
      const gate = abs(y - 232) < 24 || abs(y - 545) < 24 || abs(y - 1299) < 24;
      const path = (i + 1) % 6 === 0;
      const gap = path ? rnd(6.97, 13.82) : rnd(0.76, 3.41);
      d += w + gap;
      const v = y + 4.41 * sin(0.013 * mid + phases) + 2.13 * sin(mid * 0.038 - y * 0.014) + rnd(-1.3, 1.3);
      const x = shore(v, side) + side * mid;
      if (gate && mid < 121) continue;
      if (side === -1 && v > 322 && v < 657 && mid < 55) continue;
      if (v > 660 && v < 1043 && mid < 308) continue;
      if (side === 1 && abs(v - 386) < 141 && mid < 223) continue;
      const a = alignment * max(0, 1 - mid / 165) + 0.11 * sin(mid * 0.021 + phases) + rnd(-0.078, 0.078);
      const choice = rnd();
      if (near && (choice < 0.054 || (path && choice < 0.129))) {
        court(x, v, w * 0.9, 26.8, a);
        continue;
      }
      if (mid > 292 && mid < 810 && choice > 0.985) {
        if (choice > 0.996) domedHall(x, v, min(w * 0.48, 13), rnd(35.68, 54.29), tiles[3]);
        else
          tower(x, v, 4.44, rnd(5.5, 8.7), rnd(32, 61), {
            detail: false,
            n: 16,
            rows: 4,
            size: 1.04,
            slit: 0.68,
            lit: 0.55,
            roof: rnd(11, 24),
            cap: tiles[0],
          });
        continue;
      }
      const c = tint(fronts[floor(rnd(0, fronts.length))], rnd(0.68, 1.16));
      const roof = tint(tiles[floor(rnd(0, tiles.length))], rnd(0.65, 1.19));
      const h = rnd(9.23, 23.91) + (near ? 1.68 * sin(mid * 0.069 + y * 0.0094) : 0);
      if (near) {
        const span = rnd(12.23, 20.06),
          extra = 29.2 - span;
        // A lower rear wing in each long plot connects the street roof
        // to the garden wall. Build as an L or split the plot crosswise.
        const end = rnd() > 0.5 ? 1 : -1;
        const P = local(x, v, a);
        const front = P(0, -end * extra * 0.49, 4.57);
        tenement(front[0], front[1], w, span, h, a, c, roof, mid < 326 || rnd() < 0.51);
        if (rnd() < 0.74) {
          const width = w * rnd(0.44, 0.94),
            pos = P(side * (w - width) * 0.5, end * span * 0.48, 4.57);
          house(...pos, extra + 0.42, width, h * rnd(0.37, 0.86), a + PI / 2, tint(c, 0.86), tint(roof, 0.81), {
            detail: false,
            rows: 1,
            cols: 3,
            size: 0.93,
            pitch: width * 0.42,
            lit: 0.48,
          });
        }
        box(...P(0, end * 14.23, 4.57), w, 0.49, 2.68, rock, 'stone', a);
        if (path) {
          glow(...P(side * (w * 0.5 + 1.6), 12.54, 8.23), 8.43, 1.11);
          box(...P(side * (w * 0.5 + 1.64), 12.54, 4.59), 0.31, 0.31, 3.72, bronze, 'wood', a);
        }
      } else {
        const depth = rnd(19, 30.18);
        house(x, v, 4.57, w, depth, h, a, c, roof, {
          detail: false,
          rows: 1,
          cols: 4,
          size: 1.06,
          lit: 0.57,
          hip: rnd(0, 6),
          pitch: depth * 0.34,
        });
        if (choice < 0.084)
          tower(x + side * 7, v, 4.39, 4.11, h + rnd(6, 16), {
            detail: false,
            n: 9,
            rows: 2,
            roof: 9.11,
            cap: roof,
            lit: 0.48,
          });
      }
    }
  }
  return row;
};

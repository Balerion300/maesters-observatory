'use strict';
const { sin, cos, min, max, PI } = Math,
  turn = PI * 2;
module.exports = ({ dorne, vessel }) => {
  function palm(t, x, y, z, h, rnd) {
    const { link, rgb, tint, F, point } = t;
    const c = rgb(0x302937),
      g = rgb(0x172b2d),
      lean = rnd(-0.3, 0.28);
    let p = [x, y, z];
    for (let j = 1; j <= 7; j++) {
      const q = [x + h * lean * (j / 7) ** 0.8, y + h * 0.06 * sin(j * 0.45), z + (h * j) / 7];
      link(p, q, h * (0.041 - 0.0016 * j), tint(c, rnd(0.85, 1.35)));
      p = q;
    }
    for (let j = 0; j < 17; j++) {
      const angle = (j * turn) / 17,
        sz = rnd(0.26, 0.46) * h,
        up = rnd(0.24, 0.91);
      const a = (s, d = 0) =>
        point(
          p[0] - sin(angle) * d,
          p[1] + cos(angle) * d,
          p[2] + sz * (1.79 * up * s - 1.23 * s * s),
          s * sz,
          angle,
        );
      const leaf = tint(g, rnd(0.64, 1.48));
      for (let k = 0; k < 28; k++) {
        const s = k / 28,
          r = (k + 1) / 28,
          b = 0.105 * sz * sin(PI * s) ** 0.68;
        link(a(s), a(r), sz * 0.014, leaf, 'leaf');
        for (const f of [-1, 1]) {
          const q = a(r + rnd(0.032, 0.068), f * b);
          q[2] -= rnd(0.66, 1.32) * b;
          const tip = [(q[0] + a(r)[0]) / 2, (q[1] + a(r)[1]) / 2, (q[2] + a(r)[2]) / 2 + 0.13 * b];
          F([a(s), q, tip], tint(leaf, 0.81), 'leaf');
          F([a(r), q, tip], tint(leaf, 1.26), 'leaf');
          F([a(s), tip, a(r)], leaf, 'leaf');
        }
      }
    }
  }
  const sunPosition = [-50, 27];
  const sunspear = {
    seed: 890,
    eye: 43.44,
    colors: dorne,
    haze: [67, 63, 78],
    fog: 568,
    light: -126,
    ocean: [91, 194, -21],
    ridges: [
      (s) => 5.3 * max(0, -s + 0.12),
      (s) => 2.79 * max(0, -s + 0.2),
      (s) => 0.86 * max(0, -s + 0.28),
      0.04,
    ],
    bare: true,
    pose: [-86, 1.5, 73],
    build(t) {
      const { eye, F, dome, box, rgb, tint, wall, house, tower, pool, glow, plane, sight } = t;
      const art = require('./sunspear-sculpture.cjs')(t, sunPosition);
      const { rand } = art;
      const ochre = rgb(0x56443e),
        dun = rgb(0x362b2f),
        clay = rgb(0x533937),
        gold = rgb(0x986039),
        terra = rgb(0x3d2c30),
        bronze = rgb(0x614038),
        mahogany = rgb(0x231e28);
      plane(0, rgb(0x223653), 'water');
      // Narrow headland with the sea on three sides and the shadow city west.
      const coast = (x, side) =>
        side * (97 + min(850, 0.39 * (79 - x)) + 13 * sin(x * 0.016) + 6 * cos(x * 0.021)) + 13 * sin(-x * 0.008);
      const u = (x, side, floor = 4.18) => [x, coast(x, side), floor];
      for (let i = 0; i < 164; i++) {
        const x = 74 - i * 13,
          b = x - 13;
        F([u(x, -1), u(x, 1), u(b, 1), u(b, -1)], dun, 'earth');
        for (let j of [-1, 1]) {
          F([u(x, j, 0), u(b, j, 0), u(b, j), u(x, j)], mahogany, 'stone');
          if (i < 82) wall(u(x, j), u(b, j), 3.6, i < 16 ? 8.23 : 6.1, 2.4, ochre, i < 28);
          if (i < 14 && i % 3 === 0) t.tower(x, coast(x, j), 3.7, 3.98, 12.9, { c: ochre, lit: 0.52, rows: 1 });
        }
      }
      F([u(74, 1), u(74, -1), u(74, -1, 0), u(74, 1, 0)], dun, 'stone');
      for (const s of [-1, 1]) wall([74, s * 5.63], u(74, s), 4.13, 6.31, 2, ochre);
      // Mud-brick courtyards, flat roofs, covered alleys, market awnings.
      const rings = [119, 235, 386],
        winding = (i, y) => {
          const transition = min(1, max(0, (Math.abs(y) - 21) / 22));
          const offset = -0.033 * y + 16 * sin(y / 31 + i * 0.25) + 9 * sin(y * 0.02);
          return -rings[i] + offset * transition;
        };
      for (let r = 0; r < 58; r++) {
        const x = -132 - 15.31 * r;
        for (let j = -38; j <= 38; j++) {
          const y = j * 13.47 + rand(-2, 2);
          if (
            y < coast(x, -1) + 11 ||
            y > coast(x, 1) - 11 ||
            Math.abs(y) < 11 ||
            rings.some((_, i) => Math.abs(winding(i, y) - x) < 9.8) ||
            rand() < 0.17
          )
            continue;
          const c = tint(clay, rand(0.66, 1.42)),
            h = rand(3.21, 14.67);
          house(x, y, 4.14, rand(9.7, 14), rand(9, 14), h, rand(-0.27, 0.27), c, c, {
            lit: 0.19,
            detail: x > -286,
            rows: 1,
            pitch: 0,
          });
          if (rand() < 0.071) dome(x, y, 4.38 + h, 3.8, 2.93, bronze, 10);
          if (rand() < 0.045 && x < -161) {
            const top = 5 + h + rand(4.1, 10.49);
            tower(x, y, 4.14 + h, 3.6, top - h - 4.14, {
              n: 12,
              c: ochre,
              bare: true,
              cols: 5,
              rows: 1,
              lit: 0.6,
            });
            dome(x, y, top, 3.82, 3.62, tint(gold, 0.82), 16);
            glow(x + 3.99, y, top - 2.27, 8.6, 0.59);
          }
          if (x > -566 && rand() < 0.11) glow(x + 4, y, 5.29 + h, rand(6, 12), rand(0.29, 0.73), [252, 152, 77]);
          if (rand() < 0.36) {
            glow(x + 7, y, 5.95, 4.68, 0.74);
            pool(x + 7, y, 6, 9, 0.5);
          }
          if (rand() < 0.043) box(x + 8, y, 9, 7.2, 6, 0.16, rand() > 0.5 ? gold : rgb(0x66323c), 'cloth');
        }
      }
      box(-322, 0, 4.22, 523, 13.4, 0.15, terra, 'tile');
      for (let i = 0; i < 3; i++) {
        const h = 21 - i * 1.78;
        for (const d of [-1, 1]) {
          for (let j = 0; j < 22; j++) {
            const y = d * (6 + j * 15),
              b = y + d * 15,
              x = winding(i, y);
            if (Math.abs(y) + 9 > Math.abs(coast(x, d))) continue;
            wall([x, y], [winding(i, b), b], 4, h, 4.4, ochre);
            if (j > 0 && j % 3 === 0)
              tower(x, y, 4.16, 4.3, h + 3.46, { c: clay, lit: 0.6, rows: 2, cols: 5, roof: 0 });
          }
        }
        const x = winding(i, 0);
        art.gate(x, h, i);
      }
      for (let j = 0; j < 49; j++)
        for (let d of [-1, 1]) {
          const x = -110 - j * 8.34;
          glow(x, d * 6, 7, 3.4, 0.68);
          pool(x, d * 6, 5.3, 7, 0.64);
        }
      // Old Palace. The Tower of the Sun stands west of the Spear Tower.
      if (!this.at) art.sun();
      else art.spear();
      art.sandship();
      art.keep(vessel, palm);
      const [ox, oy] = this.at || [0, 0];
      art.balcony(ox, oy, eye, !!this.at);
      if (!this.at) sight('Tower of the Sun', ...sunPosition, 35, 58, 4);
      else sight('Spear Tower', 0, 0, 43.5, 61, -4);
      sight('Threefold Gate', -119, 0, 22.5, this.at ? 43 : 36, this.at ? -2 : 3);
      sight('Sandship', -48, -43, 18.3, 61, this.at ? 5 : 9);
      sight('Seaward', 381, -25, 0, 70, 12);
    },
  };
  const sunterrace = { ...sunspear, at: sunPosition, eye: 31.32, pose: [118, 10, 75] };
  return { sunspear, sunterrace };
};

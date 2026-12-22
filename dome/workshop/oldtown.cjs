'use strict';
// Reconstructed lookouts. All bearings between buildings, elevations and
// architectural details beyond the cited descriptions are illustrative.
const { sin, cos, PI, hypot, max, min, exp } = Math,
  turn = PI * 2;
module.exports = ({ coast, vessel, harbourLight }) => {
  const oldtown = {
    seed: 772,
    eye: 237,
    fog: 2350,
    haze: [47, 62, 81],
    colors: coast,
    ocean: [-2, 146, 224],
    light: 28,
    pose: [5, -2.3, 73],
    ridges: [
      (s, c) => 3.26 * min(1, max(0, 3.8 * (c + 0.68))),
      (s, c) => 1.75 * min(1, max(0, 4.2 * (c + 0.56))),
      (s, c) => 1.09 * min(1, max(0, 3.8 * (c + 0.46))),
      0.04,
    ],
    build(t) {
      const { box, drum, point, dome, wall, tower, pale, stone, glow, rgb, tint, F, plane, sight } = t;
      // Do not let a change of observing position reshuffle buildings. The
      // renderer rejects hidden windows, so its detail stream is view-specific.
      let seed = this.seed;
      const rnd = (a = 0, b = 1) => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return a + ((b - a) * seed) / 4294967296;
      };
      const quay = rgb(0x202534),
        city = rgb(0x161b24);
      plane(0, rgb(0x2d4863), 'water');
      // From Battle Isle the Honeywine winds between the two banks of the
      // city. Uphill houses grow fainter with distance. Leave real lanes.
      const bend = (y) => 0.081 * y + 58 * sin(0.0068 * y - 0.4) + 53 * sin(0.0027 * y);
      const shore = (y, d) =>
        bend(y) + d * (106 + 358 / (1 + exp((y - 34) * 0.0106)) + 0.00048 * max(0, -y) ** 2);
      const span = (y) => 1510 * Math.sqrt(max(0.0, 1 - ((y - 312) / 1840) ** 2));
      const streetRow = require('./oldtown-wards.cjs')(t, { shore, rnd, domedHall });
      for (let i = 0; i < 17; i++) {
        const a = (i / 17) * turn,
          d = 530 + 370 * sin(i * 1.564);
        const p = point(0, 0, 1.3, d + 641, a);
        t.mist(...p, 106, 291.33, 91, 0.34, [54, 72, 93]);
      }
      // The shore continues beyond the city. Both arms of the sound
      // disappear into foothills. The river narrows upriver.
      for (const side of [-1, 1]) {
        const edge = (y) => (y > 2150 ? bend(y) + side * 97 : shore(y, side));
        for (let y = -8000; y < 18000; y += 100) {
          const l = edge(y),
            r = edge(y + 100),
            out = side * 21500;
          if (l * side > 21000) continue;
          F(
            [
              [l, y, 0.023],
              [r, y + 100, 0.023],
              [out, y + 100, 0.023],
              [out, y, 0.023],
            ],
            tint(rgb(0x101f2a), 0.83 + 0.2 * sin(y * 0.02)),
            'land',
          );
        }
        // Beyond the walls the fields of the Reach rise in broad, low
        // folds. Break their silhouettes with hedgerows. Keep the coastal
        // mouth clear and carry the river channel between the far banks.
        const ridge = (d, y) => {
          const x = Math.max(edge(y) * side, side * bend(y) + span(y) + 74);
          const roll = d * 0.0014 + y * 0.0021;
          const h =
            Math.min(d / 1340, 1.0) *
            Math.max(3, 93 + 37 * sin(roll) + 28 * sin(y * 0.006 + d * 0.004) + 13 * cos(d * 0.019 - y * 0.0131));
          return [(x + d) * side, y, h];
        };
        for (let j = -15; j < 60; j++) {
          const y = j * 103;
          for (let i = 0; i < 38; i++) {
            const d = i * 106;
            const a = ridge(d, y),
              b = ridge(d + 106, y),
              c = ridge(d + 106, y + 103),
              e = ridge(d, y + 103);
            const tone = tint(rgb(0x121e2c), 0.76 + 0.19 * sin(i * j + 1));
            F([a, b, c], tone, 'earth');
            F([c, e, a], tone, 'earth');
          }
        }
        for (let j = 0; j < 3200; j++) {
          const y = rnd(-1700, 4250),
            x = bend(y) + side * (span(y) + rnd(34, 1500));
          if (side * (x - edge(y)) < 0) continue;
          const depth = x * side - Math.max(edge(y) * side, side * bend(y) + span(y) + 74);
          const h = depth < 0 ? 0 : ridge(depth, y)[2];
          t.pine(x, y, h - 2, rnd(12, 44), rgb(0x0d1d24));
          if (rnd() < 0.086) {
            box(x, y, h - 1.6, 21, 14, 11, stone);
            glow(x, y, h + 10, rnd(4, 9), rnd(0.38, 1.35));
          }
        }
        for (let y = -1210; y < 2160; y += 35) {
          const l = shore(y, side),
            r = shore(y + 35, side);
          const u = bend(y) + side * span(y),
            v = bend(y + 35) + side * span(y + 35);
          if ((u - l) * side < 0) continue;
          F(
            [
              [l, y, 0.04],
              [r, y + 35, 0.04],
              [v, y + 35, 0.04],
              [u, y, 0.04],
            ],
            quay,
            'street',
          );
          F(
            [
              [l, y, 4.6],
              [r, y + 35, 4.6],
              [v, y + 35, 4.6],
              [u, y, 4.6],
            ],
            city,
            'street',
          );
          F(
            [
              [l, y, -1],
              [r, y + 35, -1],
              [r, y + 35, 4.6],
              [l, y, 4.6],
            ],
            quay,
            'stone',
          );
          wall([u, y], [v, y + 35], 3.7, 28, 5, stone, false);
          if (y % 105 === -55 || rnd() > 0.76) tower(u, y, 1, 7.23, 39, { rows: 1, detail: false, lit: 0.2 });
          streetRow(side, y, l, u);
          if (y > -580 && y < 1151) harbourLight(t, (l + r) * 0.5 + side * 4, y + 18, 4, 1.86);
        }
      }
      require('./oldtown-quays.cjs')(t, { shore, vessel, harbourLight });
      require('./oldtown-bridges.cjs')(t, shore, harbourLight);
      function domedHall(x, y, r, h, roof) {
        drum(x, y, 4.3, r * 1.09, h, stone, r, 'stone', 14);
        drum(x, y, h + 4, r + 1.8, 3.1, pale, r + 1.8, 'stone', 14);
        t.ringLights(x, y, h - 12, r + 0.8, 28, 2.77, 11, 0.86);
        t.ringLights(x, y, h - 27, r + 1.1, 28, 1.39, 4, 0.65);
        dome(x, y, h + 7, r + 1.7, r * 0.83, roof, 28, 14);
        const pz = h + r * 0.83 + 12;
        glow(x, y, pz + 2, 11, 0.61);
      }
      const septX = shore(386, 1) + 107;
      require('./oldtown-monuments.cjs')(t, shore, septX);
      // Harbour traffic, the sound beyond it and reflected running lights.
      const moorings = [];
      for (let j = 0; j < 117; j++) {
        const y = rnd(-1600, -163),
          length = rnd(15, 54);
        const x = bend(y) + rnd(-1, 1) * (shore(y, 1) - bend(y) - 117);
        if (moorings.some(([u, v, h]) => hypot((u - x) * 2.2, v - y) < (h + length) * 0.69)) continue;
        moorings.push([x, y, length]);
        const heading = rnd(-1.85, -1.24);
        vessel(t, x, y, heading, length, j % 7 === 0);
        if (j % 5 === 0)
          t.flag(
            x + length * 0.06 * cos(heading),
            y + length * 0.06 * sin(heading),
            length * 0.664,
            2.43,
            rgb(0x653329),
            1.74,
            heading,
          );
        if (length > 28) glow(x, y, length * 0.122, length * 0.21, 0.98);
      }
      for (const [x, y, n] of [
        [-43, 133, 19],
        [15, 153, 24],
        [92, 146, 36],
        [136, 177, 28],
        [186, 135, 18],
      ]) {
        vessel(t, x, y, 1.26, n);
      }
      require('./oldtown-hightower.cjs')(t, !!this.at);
      if (this.at) {
        sight('Hightower', 0, 0, 182, 43, -5);
        sight('Starry Sept', septX, 386, 84, 46, -2);
        sight('Guildhalls', shore(475, -1) - 21, 475, 32, 53, -2);
        sight('Citadel', bend(816) + 6, 816, 34, 61, 6);
        return;
      }
      sight('Honeywine', bend(489), 489, 19, 52, 11);
      sight('Starry Sept', septX, 386, 84, 38, 3);
      sight('Citadel', bend(816), 816, 46, 46, 5);
      sight('Whispering Sound', -96, -715, 0, 68, 12);
      sight('West wharves', -418, -192, 6, 44, 4);
    },
  };
  const oldbridge = { ...oldtown, at: [53, 540], eye: 19.58, pose: [-175, 9.5, 60] };
  return { oldtown, oldbridge };
};

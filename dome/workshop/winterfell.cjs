'use strict';
const { sin, cos, hypot, PI } = Math,
  turn = PI * 2;
module.exports = ({ north }) => {
  // Relative placements follow Bran II and Bran VII in A Game of Thrones
  // and Bran IV in A Clash of Kings. The precise bearings and the heights
  // of buildings inside the two documented walls are a reconstruction.
  const winterfell = {
    seed: 341,
    eye: 22,
    fog: 224,
    colors: north,
    ridges: [4.6, 2.4, 1.3, 0.52],
    pose: [1, 26, 90],
    build(t) {
      const { rnd, eye, mist, rgb, tint, drum, house, tower, wall, pine, oak, rock, slate, plane, sight } = t;
      const sculpt = require('./winterfell-carvings.cjs')(t);
      plane(0, rgb(0x233141), 'street');
      const granite = rgb(0x1b2939),
        pines = rgb(0x0d1d29);
      // Vapour rises from the warm courts. Keep the highest plume below
      // the guide stars and leave the north meridian open.
      mist(-17.4, 6, 2.1, 14.4, 5.13, 3.8, 0.56, [103, 127, 144]);
      mist(-16.9, 5, 4, 12.7, 3.94, 4.59, 0.48, [108, 132, 147]);
      mist(22, -12, 1.8, 14.7, 5.44, 6.6, 0.59);

      // Double curtain of Winterfell, northern inner ward and broken tower.
      for (let j = 0; j < 20; j++) {
        const a = (j * turn) / 20,
          b = ((j + 1) * turn) / 20;
        const at = (a, k = 1) => [163 * k * cos(a) - 4, 159 * k * sin(a) + 7];
        wall(at(a, 1.24), at(b, 1.24), 0, 24.38, 3.8, rock);
        wall(at(a), at(b), 0, 30.48, 3.25, granite);
        const v = at(a);
        tower(...v, 0, rnd(4, 6), rnd(33.9, 39), {
          c: granite,
          detail: false,
          roof: j % 4 ? 0 : 9,
          lit: 0.16,
          rows: 2,
        });
        // More than thirty watch turrets mark the high inner curtain.
        if (j % 4 !== 1)
          tower(...at((a + b) * 0.5), 0, 3.41, 33.7 + 1.74 * sin(a * 7), {
            c: granite,
            detail: false,
            roof: j % 3 === 0 ? 6.14 : 0,
            lit: 0.22,
            rows: 1,
          });
        if (j % 2 === 0)
          tower(...at(a, 1.24), 0, 4.29, 28.46 + 2.17 * cos(a * 3), {
            c: rock,
            detail: false,
            lit: 0.11,
            rows: 1,
          });
        for (let i = 0; i < 50; i++) {
          const [x, y] = at(a + rnd(0, 0.35), rnd(1.38, 1.88));
          pine(x, y, 0, rnd(10, 38), pines);
        }
      }
      // Old watchtower, its broken third open to roosting crows.
      sculpt.oldWard();
      wall([-8, 59], [29, 65], 0, 9, 2, granite);
      // The godswood wraps around the old buildings. A white trunk and red
      // canopy rise amongst sentinels. The black pool lies beneath the branches.
      for (let i = 0; i < 165; i++) {
        const x = rnd(28, 114),
          y = rnd(32, 107);
        if (hypot(x - 35, y - 60) < 12) continue;
        const underBranch = y < 61 && Math.abs(x - 0.566 * y) < 7;
        pine(x, y, 0, rnd(9, underBranch ? 14 : 33), tint(pines, rnd(0.61, 1.4)), i % 6 === 0);
      }
      for (let i = 0; i < 21; i++) oak(rnd(30, 74), rnd(36, 76), 0, rnd(8, 21), pines, false, true);
      drum(42, 64, 0.1, 10.5, 0.18, rgb(0x354c63), 10.75, 'water');
      oak(34.42, 60, 0, 34.34, rgb(0x672031), true);
      sculpt.heartTree(34.42, 60);
      // Great Keep, armoury, guards hall and their covered passage.
      sculpt.hall(-36, 17, 35, 23, 29, 1.49, 'keep');
      for (const [x, y, r, h, cap] of [
        [-25, 30, 5, 31, 9.5],
        [-45, 36, 5.5, 34, 0],
        [-25, 3, 4.2, 30, 0],
        [-46, -1, 5.3, 31, 10],
      ]) {
        sculpt.turret(x, y, r, h, cap, 0.46);
      }
      sculpt.hall(-21, 57, 30, 12, 11, 0.05, 'armoury');
      sculpt.hall(-1, 53, 17, 13, 12.4, -0.23, 'guard');
      sculpt.crossing([-27, 31], [-21, 52], 10.6, 3.1, false);
      // Belfry and the enclosed crossing to the rookery. A real hanging bell.
      const X = 23,
        Y = 21;
      sculpt.belfry(X, Y);
      sculpt.crossing([4.62, -4.47], [20.82, 19.11], 19.14, 2.81);
      // Great Hall, glass gardens, guest quarters, stables, south gate.
      sculpt.glass();
      sculpt.hall(-1, -47, 45, 19, 13.4, 0.155, 'great');
      for (const x of [-23, 21]) sculpt.turret(x, -48 + 0.115 * x, 4.15, 19, 7, 0.41);
      sculpt.precinct();
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * turn;
        if (sin(a) > 0.26) continue;
        const x = 102 * cos(a),
          y = 100 * sin(a);
        house(x, y, 0, 22, 12, rnd(5, 13), a + 1.65, granite, slate, { lit: 0.21, hip: 1 });
      }
      sculpt.library();
      sculpt.turret(78, -2, 8.42, 29, 9, 0.29);
      sculpt.yard();
      sculpt.rookeryBalcony();
      sight('Bell tower', X, Y, 30, 62, -4);
      sight('Broken tower', 8.5, 92, 40, 35, -3);
      sight('Great Keep', -36, 17, 31, 68, -7);
      sight('Covered bridge', 13, 8, 22, 55, -3);
      sight('Training yard', 0, 37, 1, 54, 7);
      sight('Godswood', 34.42, 60, 24, 32, -3);
      sight('Great Hall', -2, -47, 16, 44, -2);
      sight('Ravens', -1.04, -1.17, eye - 0.63, 39, -1);
    },
  };
  return { winterfell };
};

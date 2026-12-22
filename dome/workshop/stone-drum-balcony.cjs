// The Stone Drum's north balcony. Davos VI places the window here. The bow,
// tracery and floor mark are a reconstruction for the observer outside it.
'use strict';
const { PI, sin, cos, abs, sign, min } = Math;
const level = 63.46;
const sides = [-1, 1];
const straight = (x, y, z) => [x, y, z];

function balcony(t, sculpt, distant) {
  const { F } = t;
  const {
    frame,
    loft,
    head,
    axes: { Z },
    stone: { slate, core, skin, lip, bone, shade, honed },
  } = sculpt;
  // Measure along the coping in whole openings. Both straight returns are
  // tangent to the half ellipse. The last half-piers disappear into the wall.
  const bow = 8.5,
    end = bow + (t.cinema ? 2 : 6),
    segments = distant ? 2 : 6;
  function p(u, d, h) {
    const a = (min(abs(u), bow) * PI) / (2 * bow);
    const y = abs(u) > bow ? -(abs(u) - bow) * 0.53 : 0;
    // The central bays dip very slightly, opening the line to the sea.
    const fall = h > 0.23 ? 0.054 * (h - 0.23) * cos(a) ** 2 : 0;
    // The movie has a shorter, splayed reveal. Seat the rail in its jambs.
    const flare = t.cinema && abs(u) > bow ? 0.17 * (abs(u) - bow) ** 2 : 0;
    return [sign(u) * (3.4 + d + flare) * sin(a), -0.39 + (2.62 + d) * cos(a) + y, level + h - fall];
  }
  // Section swept from the inner face to the sea face. Small bevels on both
  // sides catch daylight as the view turns. The coping has no exposed ends.
  function mould(section) {
    for (let k = 1; k < section.length; k++) {
      const [x, z] = section[k - 1],
        [y, w, c] = section[k];
      for (let i = 0; i < 2 * end * segments; i++) {
        const a = -end + i / segments,
          b = a + 1 / segments;
        F([p(a, x, z), p(b, x, z), p(b, y, w), p(a, y, w)], c, 'fused');
      }
    }
  }
  // A fan of stone gathered back into the Drum underneath the projection.
  for (let i = 0; i < 2 * end * segments; i++) {
    const a = -end + i / segments,
      b = a + 1 / segments;
    F([[0, -3.57, level + 0.002], p(a, 0.19, 0.002), p(b, 0.19, 0.002)], slate, 'fused');
    F([[0, -3.57, level - 2.85], p(a, -0.64, -0.83), p(b, -0.64, -0.83)], skin, 'fused');
  }
  mould([
    [0.19, 0.002],
    [0.23, -0.058, lip],
    [0.23, -0.14, bone],
    [0.16, -0.21, core],
    [0.15, -0.34, skin],
    [0.19, -0.39, bone],
    [0.165, -0.46, slate],
    [-0.08, -0.58, core],
    [-0.64, -0.83, slate],
  ]);
  // The cut-water foot, shallow cove and the palm-wide top moulding.
  mould([
    [-0.22, -0.02],
    [-0.22, 0.055, skin],
    [-0.18, 0.081, bone],
    [-0.16, 0.156, core],
    [-0.13, 0.19, slate],
    [-0.13, 0.207, bone],
    [-0.095, 0.233, lip],
    [0.095, 0.233, bone],
    [0.16, 0.188, lip],
    [0.18, 0.072, core],
    [0.22, 0.033, bone],
    [0.22, -0.06, skin],
  ]);
  mould([
    [-0.105, 0.858],
    [-0.13, 0.891, slate],
    [-0.13, 0.925, core],
    [-0.106, 0.947, shade],
    [-0.106, 0.967, core],
    [-0.158, 0.993, bone],
    [-0.174, 1.032, slate],
    [-0.143, 1.07, lip],
    [-0.088, 1.084, bone],
    [0.064, 1.084, slate],
    [0.143, 1.068, bone],
    [0.17, 1.032, lip],
    [0.159, 0.98, slate],
    [0.13, 0.951, skin],
    [0.13, 0.9, bone],
    [0.105, 0.858, core],
    [-0.105, 0.858, shade],
  ]);
  // Deep, pointed openings, with a second, narrower rib curling up out of
  // the stem of each arch. Leave real gaps to see the lamps in the yard.
  for (let bay = -end + 0.5; bay < end; bay++) {
    for (const s of sides) {
      const edge = (u, depth, h) => p(bay + s * u, depth, h);
      const outline = [
        [0.295, 0.19],
        [0.361, 0.294],
        [0.395, 0.386],
        [0.39, 0.49],
        [0.344, 0.583],
        [0.262, 0.665],
        [0.15, 0.735],
        [0, 0.815],
      ];
      const fill = (i, face, back) => {
        const [u, h] = outline[i];
        return edge(back ? 0.5 : u, face * 0.084, back && i === outline.length - 1 ? 0.88 : h);
      };
      for (let j = 1; j < outline.length; j++) {
        for (const face of sides)
          F([fill(j - 1, face), fill(j, face), fill(j, face, true), fill(j - 1, face, true)], core, 'fused');
        F([fill(j - 1, 1), fill(j, 1), fill(j, -1), fill(j - 1, -1)], slate, 'fused');
      }
      for (const face of sides) {
        F(
          [edge(0, face * 0.084, 0.815), edge(0.5, face * 0.084, 0.88), edge(0, face * 0.084, 0.88)],
          core,
          'fused',
        );
        if (distant || (t.cinema && face > 0)) continue;
        loft(
          straight,
          outline.map(([u, h]) => [...edge(u, face * 0.084, h), 0.022]),
          bone,
          8,
          2,
        );
        loft(
          straight,
          [
            [0.49, 0.22, 0.038],
            [0.49, 0.51, 0.025],
            [0.42, 0.635, 0.02],
            [0.322, 0.737, 0.016],
            [0.129, 0.862, 0.004],
          ].map(([u, h, r]) => [...edge(u, face * 0.082, h), r]),
          lip,
          7,
          2,
        );
      }
    }
  }
  // The supports coincide with the heavy piers. The centre rib is carried
  // lower into the tower and the outer pair follow the curve of its flanks.
  for (const i of [-6.5, -2.5, 0, 2.5, 6.5]) {
    const [x, y] = p(i, 0.16, 0);
    const scale = 1 - abs(i) / 17;
    const rib = frame([x, y, level], PI / 2 - x * 0.082, scale);
    loft(
      rib,
      [
        [-3.54, 0, -4.6, 0.37, 0.13],
        [-2.64, 0, -3.35, 0.51, 0.23],
        [-2.25, 0, -2.71, 0.59, 0.29],
        [-1.77, 0, -1.88, 0.86, 0.35],
        [-1.21, 0, -1.04, 1.18, 0.44],
        [-0.91, 0, -0.63, 1.18, 0.52],
        [-1.08, 0, -0.27, 1.15, 0.59],
      ],
      slate,
      16,
      2,
      Z,
      0.085,
      6,
    );
  }
  for (const s of sides) {
    for (const pos of [6.5, 8.5, 11.5, 14.5]) {
      if (pos > end) continue;
      const plinth = frame(p(s * pos, 0, 0));
      loft(
        plinth,
        [
          [0, 0, 0, 0.251],
          [0, 0, 0.159, 0.241],
          [0, 0, 0.216, 0.223],
          [0, 0, 0.31, 0.162],
          [0, 0, 0.55, 0.128],
          [0, 0, 0.86, 0.153],
          [0, 0, 0.965, 0.195],
          [0, 0, 1.065, 0.195],
          [0, 0, 1.106, 0.139],
          [0, 0, 1.12, 0.015],
        ],
        slate,
        24,
        2,
        Z,
        0.079,
        8,
      );
    }
    // A small head grows out of each shoulder. The higher carvings stay
    // well to the sides, leaving the view of the Galley entirely open.
    const neck = frame(p(s * 6.5, 0, 0), PI / 2 + s * 0.67);
    loft(
      neck,
      [
        [-0.64, 0, 1.054, 0.102, 0.024],
        [-0.43, 0, 1.087, 0.15, 0.08],
        [-0.201, 0, 1.111, 0.17, 0.13],
        [-0.046, 0, 1.16, 0.153, 0.191],
        [0.009, 0, 1.28, 0.145, 0.17],
        [-0.008, 0, 1.424, 0.123, 0.14],
      ],
      slate,
      24,
      3,
      null,
      0.085,
    );
    for (const side of sides) {
      // Swept gill ridges soften the transition from the head to the rail.
      for (let j = 0; j < 3; j++) {
        const z = 1.33 - 0.061 * j;
        loft(
          neck,
          [
            [0.071, side * 0.11, z, 0.021],
            [-0.031, side * 0.144, z + 0.025, 0.025],
            [-0.155, side * 0.13, z - 0.022, 0.019],
            [-0.325 - j * 0.079, side * 0.076, z - 0.114, 0.002],
          ],
          bone,
          8,
          2,
        );
      }
    }
    head(frame([0.127, 0, 1.435], 0, 0.081, -0.124, neck), {
      open: 0.075,
      crest: 0.34,
      detail: distant ? 0 : 2,
    });
  }
  if (distant) {
    // At the scale of the Sea Dragon lookout a recessed arch and reflected
    // firelight stand in for the full Painted Table chamber.
    const arch = (x, z, d) => {
      const a = x / 17,
        r = 17.36 + d;
      return [r * sin(a), r * cos(a) - 16.6, level + z];
    };
    sculpt.lancet((x, z, d) => arch(x, z, d * 0.225), 5.67, 5.44, 0, false, false, true);
    for (const s of sides) {
      const torch = arch(1.65 * s, 1.67, 0.115);
      t.drum(...torch, 0.092, 0.33, t.rgb(0xc87d30), 0.016, 'fire', 9);
      t.glow(...torch, 2.45, 0.31);
    }
    t.pool(...arch(0, 1.2, 0.91), 5.9, 0.45);
  } else {
    // Reflected light from the chamber falls on the inner mouldings.
    t.pool(-0.74, -1.11, level + 2.07, 6.27, 0.38);
    // A sixteen-point wind rose cut into the same slab as the balcony.
    // The long point faces north. No labels to compete with the sky.
    const bronze = t.rgb(0x533d24);
    const mark = (a, r, h = 0.006) => [r * sin(a), r * cos(a), level + h];
    for (const [r, w, c] of [
      [0.139, 0.022, bronze],
      [0.38, 0.022, shade],
      [1.01, 0.014, honed],
      [1.49, 0.04, shade],
      [1.565, 0.016, bronze],
    ]) {
      for (let j = 0; j < 144; j++) {
        const a = (j * PI) / 72,
          b = ((j + 1) * PI) / 72;
        F([mark(a, r), mark(b, r), mark(b, r + w), mark(a, r + w)], c, c === bronze ? 'gold' : 'fused');
      }
    }
    t.drum(0, 0, level + 0.003, 0.128, 0.011, skin, 0.115, 'fused', 48);
    t.drum(0, 0, level + 0.014, 0.058, 0.004, bronze, 0.05, 'gold', 24);
    for (let j = 0; j < 64; j++) {
      const a = (PI * j) / 32,
        w = j % 4 === 0 ? 0.012 : 0.006;
      F(
        [mark(a - w, 1.51, 0.009), mark(a, j % 4 === 0 ? 1.39 : 1.447, 0.009), mark(a + w, 1.51, 0.009)],
        bronze,
        'gold',
      );
    }
    for (let i = 0; i < 16; i++) {
      const a = (PI * i) / 8,
        r = i % 2 ? 0.69 : i % 4 ? 1.09 : i ? 1.31 : 1.46;
      for (const s of sides)
        F(
          [mark(a, 0.124, 0.01), mark(a + (s * PI) / 16, 0.42, 0.011), mark(a, r, 0.01)],
          s < 0 ? (i % 4 ? honed : bronze) : shade,
          s < 0 && !(i % 4) ? 'gold' : 'fused',
        );
    }
  }
}

balcony.level = level;
module.exports = balcony;

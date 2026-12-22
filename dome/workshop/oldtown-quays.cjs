'use strict';
// On the river road the guilds carry their own colours. A few market
// awnings hang over the walk. The bells, rigging and lit upper rooms
// give the two high banks of houses a smaller scale up close.
const { PI, sin, cos, atan2, floor } = Math,
  turn = 2 * PI;
module.exports = function waterfront(t, { shore, vessel, harbourLight }) {
  const {
    F,
    link,
    drum,
    box,
    arch,
    local,
    dome,
    house,
    point,
    tower,
    glow,
    pool,
    tileRoof,
    flag,
    windowAt,
    rgb,
    tint,
  } = t;
  const rock = rgb(0x252f41),
    gutter = rgb(0x171e2b),
    limestone = rgb(0x616273),
    ochre = rgb(0x886445);
  const wood = rgb(0x442d28),
    bronze = rgb(0x594634),
    green = rgb(0x295160),
    slate = rgb(0x25394f);
  const cream = rgb(0x978779),
    shades = [green, rgb(0x60262c), rgb(0x694928), slate, rgb(0x4f2d45)];
  const z = 4.62;
  function sunshade(p, u, v, h, len, c, span = 3.4) {
    const count = Math.ceil(len / 1.49);
    for (let i = 0; i < count; i++) {
      const left = u + (i / count - 0.5) * len,
        right = left + len / count;
      const at = (x, d) =>
        p(x, v - d * span, h - 1.07 * d - 0.57 * sin(PI * d) - 0.24 * cos(((x - u) * PI) / len));
      for (let j = 0; j < 7; j++) {
        F(
          [at(left, j / 7), at(right, j / 7), at(right, (j + 1) / 7), at(left, (j + 1) / 7)],
          i % 2 ? c : tint(cream, 0.71),
          'cloth',
        );
      }
      F(
        [at(left, 1), at(right, 1), p((left + right) * 0.5, v - span - 0.17, h - 2.12)],
        i % 2 ? c : tint(cream, 0.81),
        'cloth',
      );
    }
    for (const s of [-1, 1]) {
      const x = u + s * len * 0.49;
      link(p(x, v - span, h - 1.17), p(x, v - span, 0.09), 0.133, wood);
      link(p(x, v - span, h - 1.19), p(x, v - 0.32, h + 0.88), 0.044, gutter);
    }
  }
  function fleetHall(y, w, high, n) {
    const origin = shore(y, -1);
    const ang = -atan2(shore(y + 12, -1) - shore(y - 12, -1), 24);
    const L = local(origin, y, ang);
    const p = (u, v, h) => L(-v, u, h + z);
    const color = tint(n % 2 ? rgb(0x554750) : rgb(0x4a5364), 1 - 0.071 * (n % 3));
    const enamel = shades[n % 5],
      roof = [green, slate, rgb(0x39303a)][n % 3];
    const front = 14.3,
      back = 39.68;
    const mould = (v, h, size, deep, m, c, width = w + 0.77) => box(...p(0, v, h), deep, width, size, c, m, ang);
    box(...p(0, (front + back) / 2, 0.01), back - front, w, high, color, 'stone', ang);
    // Arcade at street level. A darker second wall behind the vaults.
    mould(front - 0.12, 0.06, 7.18, 0.34, 'wood', gutter, w - 0.15);
    const nBay = w < 31 ? 3 : 4;
    for (let i = 0; i < nBay; i++) {
      const a = w * (i / nBay - 0.5),
        b = a + w / nBay;
      arch(p(a, front - 3.68, 1.55), p(b, front - 3.68, 1.55), z + 0.34, 6.37, 1.27, color, {
        peak: n % 3 === 0,
        cap: 0.73,
        leg: 1.28,
        n: 18,
        rise: 3.72,
      });
      box(...p(a, front - 3.72, 0.09), 1.69, 1.61, 0.91, limestone, 'marble', ang);
      box(...p(a, front - 3.74, 2.77), 1.68, 1.69, 0.64, limestone, 'marble', ang);
      windowAt(...p((a + b) * 0.5, front - 0.36, 0.72), -sin(ang), cos(ang), 3.12, 4.52, 0.68, true, true);
    }
    mould(front - 2, 7.37, 0.68, 5.16, 'stone', rock);
    mould(front - 2, 8.05, 0.26, 5.72, 'marble', limestone);
    for (let j = 0; j < 6; j++) {
      const u = w * ((j + 0.5) / 6 - 0.5);
      const h = 7.04 + (n % 3) * 1.12;
      windowAt(...p(u, front - 0.35, 9.2), -sin(ang), cos(ang), 1.86, h, 0.76, true, true);
      if (high > 21.5)
        windowAt(...p(u, front - 0.35, high - 3.97), -sin(ang), cos(ang), 1.22, 2.5, 0.41, true, true);
      if (n % 2 === 0 && j % 2 === 1) {
        const x = u - w / 12;
        link(p(x, front - 0.43, high - 1.8), p(x, front - 1.57, high - 1.8), 0.142, bronze);
        F(
          [
            p(x - 1.01, front - 1.51, high - 1.8),
            p(x + 1.01, front - 1.51, high - 1.8),
            p(x + 1.12, front - 2.22, 14.2),
            p(x, front - 2.24, 12.58),
            p(x - 1.07, front - 2.11, 14.2),
          ],
          enamel,
          'cloth',
        );
        link(p(x - 0.81, front - 2.34, 14.74), p(x, front - 2.36, 13.43), 0.16, ochre, 'gold');
        link(p(x + 0.81, front - 2.34, 14.74), p(x, front - 2.36, 13.43), 0.16, ochre, 'gold');
      }
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const d = front + 3.86 + 5.73 * i;
        for (const h of [2.26, 9.6, 16.9]) {
          if (h + 4.14 > high) continue;
          windowAt(...p(s * (w / 2 + 0.11), d, h), cos(ang) * -s, sin(ang) * -s, 1.84, 4.09, 0.34, true, false);
        }
      }
      box(...p(s * (w / 2 - 0.15), front - 0.29, 7.9), 2.3, 1.43, high - 7.71, rock, 'stone', ang);
    }
    for (const h of [high - 0.92, high - 0.16])
      mould(front - 0.57, h, 0.49, 1.74, 'stone', h === high - 0.16 ? limestone : gutter);
    if (n % 2 === 0) {
      // A stepped gable, seams of brass and a round opening above the hall.
      const rise = 10.16 + 1.33 * (n % 3),
        mid = (back + front) / 2;
      tileRoof(...p(0, mid, high), back - front + 0.61, w + 0.42, rise, roof, ang);
      const g = (u, h) => p(u, front - 0.7, high + h);
      F([g(-w / 2, 0), g(w / 2, 0), g(0, rise)], color, 'stone');
      for (const s of [-1, 1])
        for (let i = 0; i < 6; i++) {
          const d = w / 12,
            u = s * (w / 2 - (i + 0.5) * d);
          box(...g(u, (rise * i) / 6 - 0.06), 1.16, d + 0.05, rise / 6 + 0.93, color, 'stone', ang);
          box(...g(u, (rise * (i + 1)) / 6 + 0.88), 1.49, d + 0.41, 0.29, limestone, 'marble', ang);
        }
      const arr = [];
      for (let i = 0; i < 18; i++) {
        const a = (i * turn) / 18,
          b = ((i + 1) * turn) / 18;
        const W = (angle, r) => p(r * cos(angle), front - 1.37, high + 4.2 + r * sin(angle));
        link(W(a, 2.43), W(b, 2.43), 0.41, limestone, 'marble');
        if (i % 3 === 0) link(W(a, 0), W(a, 2.4), 0.21, bronze, 'wood');
        arr.push(p(2.33 * cos(a), front - 1.19, high + 4.2 + 2.33 * sin(a)));
      }
      F(arr, rgb(0xd49d62), 'fire');
      glow(...p(0, front - 2.11, high + 4.2), 5.24, 0.71);
      flag(...p(0, front - 0.72, high + rise + 0.9), 6.36, enamel, 1.72, -0.17);
    } else {
      tileRoof(...p(0, (front + back) / 2, high), w + 1.49, back - front + 1.86, 8.55, roof, ang + PI / 2, 2.5);
      for (const u of [-0.31 * w, 0.02 * w, 0.33 * w]) {
        house(...p(u, front + 4.1, high + 0.11), 6.81, 5.41, 4.77, ang, color, slate, {
          lit: 0.49,
          arch: true,
          cols: 1,
          pitch: 2.86,
          flue: false,
        });
      }
      tower(...p(w * 0.28, 28.9, high - 1), 3.98, 15.9, { c: color, rows: 2, slit: 0.86, lit: 0.52, bare: true });
      dome(...p(w * 0.28, 28.9, high + 15.11), 5.2, 6.74, green, 28, 8);
    }
    if (n % 3 !== 0) sunshade(p, -0.14 * w, front - 4.01, 5.67, w * 0.53, enamel, 3.8);
    if (n % 2) {
      const lantern = p(0.36 * w, 8.22, 3.52);
      glow(...lantern, 5.51, 0.83);
      pool(...lantern, 8.4, 0.74);
    }
  }
  // An unbroken river road in front of the halls, broken at the bridge.
  const halls = [
    [349, 26, 18.3],
    [381, 31.9, 23],
    [416, 31.36, 27.88],
    [449, 29.3, 18.37],
    [482, 32, 21.55],
    [514, 27.11, 25.79],
    [577, 29.3, 25.1],
    [608, 29, 18.97],
    [639, 27, 24.3],
  ];
  halls.forEach(([y, w, h], j) => fleetHall(y, w, h, j));
  for (const side of [-1, 1]) {
    for (let i = 0; i < 65; i++) {
      const y = 246 + 6.85 * i;
      if (y > 534 && y < 555) continue;
      const d = side === 1 ? 10 : 4.7;
      const p = (u, h) => [shore(u, side) + side * d, u, z + h];
      for (const v of [0, 0.69]) link(p(y, v), p(y + 6.85, v), 0.71, rock, 'stone', 0.38);
      link(p(y, 0), p(y, 1.04), 0.64, limestone, 'stone');
    }
  }
  // The Quill and Tankard. Three projecting timber storeys in a slight
  // southerly lean, an old plank bridge and the apple tree on the bank.
  function quill(x, y) {
    const theta = 0.19,
      p = local(x, y, theta);
    drum(x, y, -1, 26, 3.8, rock, 23.14, 'stone', 19);
    drum(x, y, 2.7, 23.35, 0.76, wood, 23.51, 'earth', 23);
    for (let i = 0; i < 3; i++) {
      const h = 3.38 + 4.94 * i,
        depth = 11.2 + i * 0.69;
      const width = 17.36 + i * 0.51;
      const L = local(...p(0, -0.59 * i, h).slice(0, 2), theta);
      house(...L(0, 0, h), width, depth, 4.94, theta, i ? rgb(0x76614c) : rock, rgb(0x593331), {
        timber: true,
        arch: false,
        rows: 1,
        cols: 5,
        size: 1.22,
        lit: 0.73,
        pitch: i === 2 ? 8.37 : 0,
      });
      for (let j = 0; j < 6; j++) {
        const u = (j / 6 - 0.5) * width;
        for (const s of [-1, 1]) {
          const v = s * (depth * 0.5 + 0.07);
          link(L(u, v, h + 0.12), L(u + width / 6, v, h + 4.78), 0.2, wood);
          box(...L(u, v, h + 4.71), width / 6 + 0.15, 0.15, 0.23, wood, 'wood', theta);
        }
      }
    }
    box(...p(-1.6, 11.67, 3.37), 27.31, 7.96, 0.29, bronze, 'wood', theta);
    for (const u of [-14, -6, 4, 11]) {
      t.brazier(...p(u, 15.41, 3.61), 0.94);
      glow(...p(u, 15.42, 5.09), 5.2, 0.89);
    }
    t.oak(...p(-15.27, 1.89, 3.42), 7.92, rgb(0x1d3d31));
    for (let j = 0; j < 54; j++) {
      const a = j * 2.39996,
        r = 1.6 + 3.26 * Math.sqrt(j / 54),
        h = 1.72 * sin(16.54 * j) + 0.87 * cos(j * 0.39);
      t.ball(
        ...p(-15.27 + r * cos(a), 1.89 + r * sin(a), 10.75 + h),
        1.61 + h * 0.28,
        1.63 + 0.14 * h,
        tint(rgb(0x224536), 0.83 + 0.28 * sin(6.7 * j)),
        'leaf',
        7,
      );
    }
    for (let j = 0; j < 40; j++) {
      const a = (j * turn) / 40,
        b = ((j + 1) * turn) / 40;
      const at = (a, h) => p(22.27 * cos(a), 22.27 * sin(a), h);
      if (j === 0 || j === 39 || j === 5 || j === 6) continue;
      link(at(a, 3.54), at(a, 4.76), 0.183, wood);
      link(at(a, 4.45), at(b, 4.45), 0.164, wood);
      if (j % 7 === 0) t.brazier(...at(a, 3.48), 0.82);
    }
    // A projecting hoist, dormers and a pair of flues in the roof.
    for (const s of [-1, 1]) {
      const P = p(4.63 * s, 3.37, 18.16);
      house(...P, 3.81, 4.04, 3.36, theta + PI / 2, rgb(0x786057), wood, {
        lit: 0.66,
        cols: 1,
        size: 0.97,
        pitch: 1.9,
        flue: false,
      });
      box(...p(6.23 * s, -1.34, 18.28), 0.92, 1.19, 10.36, rock, 'stone', theta);
      box(...p(6.23 * s, -1.34, 28.38), 1.34, 1.57, 0.79, rock, 'stone', theta);
    }
    link(p(-5.41, 3.34, 15.46), p(-5.41, 9.66, 15.46), 0.23, wood);
    F(
      [p(-5.45, 7.61, 15.43), p(-5.45, 9.21, 15.43), p(-5.45, 9.21, 12.77), p(-5.45, 7.61, 12.77)],
      bronze,
      'wood',
    );
    const a = [x + 20, y + 3],
      b = [shore(y + 11, 1) + 0.52, y + 11];
    t.bridge(a, b, 4.01, 3.71, wood);
    for (let i = 0; i < 8; i++) {
      const x = a[0] + ((b[0] - a[0]) * i) / 8,
        y = a[1] + ((b[1] - a[1]) * i) / 8;
      for (const sign of [-1, 1]) drum(x, y + 1.54 * sign, -1, 0.27, 5.72, wood, 0.21, 'wood', 8);
    }
  }
  quill(173, 393);
  // Isle of Ravens, upriver of the first inhabited bridge. The drawbridge
  // is down against the east bank. The west and north towers differ.
  function ravenry(x, y) {
    const moss = rgb(0x293d39);
    drum(x, y, -1, 32, 4.7, rock, 30.82, 'stone', 21);
    drum(x, y, 3.7, 31.1, 0.94, moss, 31.03, 'earth', 21);
    for (let i = 0; i < 4; i++) {
      const a = (turn * i) / 4;
      const p = point(x, y, 4.44, 20, a),
        b = point(x, y, 4.44, 20, a + PI / 2);
      t.wall(p, b, 4.31, 12.42, 2.4, moss);
      tower(...p, 6.21, [19, 36, 31, 20][i], {
        c: moss,
        lit: 0.3,
        slit: 0.82,
        roof: [0, 12, 8, 0][i],
        cap: slate,
      });
    }
    t.oak(x, y, 4.63, 24.69, rgb(0x4c2633), true);
    t.bridge([x + 24, y + 3], [shore(y + 11, 1), y + 11], 4.64, 6.2, wood);
  }
  ravenry(117, 805);
  // Working wharves on the two arms of the sound. Timber decks ride
  // on cross-braced piles. Swinging wooden booms stand above the cargo.
  function workingQuay(y, side, index) {
    const ang = -atan2(shore(y + 12, side) - shore(y - 12, side), 24);
    const L = local(shore(y, side), y, ang);
    const p = (u, v, h) => L(-side * u, v, h);
    const size = index % 3 === 0 ? 62 : index % 3 === 1 ? 49 : 37;
    const even = index % 2 === 0;
    const stage = 3.88,
      width = 8.24;
    box(...p(size * 0.5 - 2.44, 0, stage - 0.82), size + 5.33, width, 0.83, wood, 'wood', ang);
    for (let j = 0; j < 8; j++) {
      const d = ((size - 0.8) * j) / 7;
      for (const s of [-1, 1]) {
        const v = width * s * 0.46;
        drum(...p(d, v, -0.71), 0.58, 5.51, wood, 0.52, 'wood', 9);
        if (j < 7) link(p(d, v, 0.43), p(d + (size - 0.8) / 7, v, 3.62), 0.46, bronze);
      }
      box(...p(d, 0, stage + 0.01), 0.31, width + 0.66, 0.12, bronze, 'wood', ang);
    }
    for (let j = 0; j < 9; j++) {
      const x = 5.21 + (j % 3) * 2.46 + (j > 5 ? 9.8 : 0),
        v = floor(j / 3) * 1.87 - 2.83;
      box(
        ...p(x, v, stage + 0.01),
        2.23,
        1.76,
        1.66 + 0.78 * sin(j * 0.81),
        tint(wood, 1.13 + 0.14 * j),
        'wood',
        ang + 0.02 * j,
      );
    }
    if (even) {
      const h = size * 0.53;
      drum(...p(h, 0, stage), 1.3, 14.23, wood, 0.79, 'wood', 10);
      for (const m of [-1, 1]) {
        link(p(h + m * 3.72, 3, stage), p(h, 0, 13.43), 0.64, bronze);
        link(p(h - 0.21, 0.47 * m, 9.44), p(h + 3, -8 + 0.47 * m, 16.51), 0.52, wood);
      }
      link(p(h, 0, 17.89), p(h + 3, -8, 16.52), 0.14, bronze);
      link(p(h + 3, -8, 16.49), p(h + 3, -8, 8.94), 0.085, bronze);
      box(...p(h + 3, -8, 7.38), 1.65, 1.72, 1.71, bronze, 'wood', ang);
      t.flag(...p(h, 0, 17.89), 2.68, green, 1.36, -0.31);
    }
    const a = ang + (side === 1 ? PI : 0);
    const len = size * 0.83,
      mid = size * 0.626;
    const [X, Y] = p(mid, -12, 0);
    vessel(t, X, Y, a, len);
    const q = local(X, Y, a);
    const beam = len / 30;
    for (const s of [-1, 1]) {
      link(q(s * len * 0.31, 0, len * 0.11), p(mid + s * len * 0.32, -3, stage + 0.17), 0.1, wood);
      const lamp = q(s * len * 0.32, 0, len * 0.152);
      glow(...lamp, 5.76, 0.91);
      box(...lamp, 0.47, 0.47, 0.65, rgb(0xffcc79), 'fire', ang);
    }
    const mast = q(beam * 1.8, 0, beam * 20);
    t.flag(...mast, 2.1, shades[index % 5], 1.8, 0.4);
    harbourLight(t, ...p(size - 0.83, 1.12, stage), 1.24);
    if (!even) {
      const [x, y] = p(size * 0.41, 10, 0);
      vessel(t, x, y, a, 14.43);
    }
  }
  for (const s of [-1, 1]) {
    let index = s === 1 ? 0 : 1;
    for (let y = -587; y < 190; y += 53.2) {
      if (s === -1 && y > 111) continue;
      if (s === 1 && y < 0 && y > -46) continue;
      workingQuay(y, s, index++);
    }
  }
  // A few cargo lighters can pass the main spans. Leave a clear sightline
  // to Battle Isle. The taller rigging belongs downriver of the bridges.
  for (const [x, y, a, size] of [
    [17, 458, 1.89, 18],
    [29, 481, 2.1, 12],
    [72, 324, 0.8, 17],
    [118, 415, 2.48, 15],
    [155, 464, 1.71, 19],
    [15, 621, 0.34, 18],
    [113, 683, 2, 12],
    [119, 586, -1.76, 14],
    [149, 583, -1.61, 19],
  ]) {
    vessel(t, x, y, a, size);
    const p = local(x, y, a);
    const tip = p(size * 0.22, 0, size * 0.21);
    link(p(size * 0.22, 0, size * 0.066), tip, 0.078, wood);
    box(...tip, 0.37, 0.31, 0.54, rgb(0xffc073), 'fire', a);
    glow(...tip, 3.78, 1.09);
  }
};

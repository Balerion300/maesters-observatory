'use strict';
// A separate language for the two great institutions. Seven bays of
// midnight marble face the river. Schools and cloisters occupy the
// upstream banks, with a much more irregular architectural profile.
const { sin, cos, hypot, PI, abs } = Math,
  turn = PI * 2;
module.exports = function monuments(t, shore, septX) {
  const { F, link, tower, arch, drum, windowAt, house, dome, box, point, tint, rgb, local, glow } = t;
  const black = rgb(0x171b2b),
    ash = rgb(0x292c3d),
    ivory = rgb(0x77777c),
    lead = rgb(0x33394d);
  const chalk = rgb(0x5d6576),
    slate = rgb(0x1d3145),
    copper = rgb(0x1b4151);
  const patina = rgb(0x254557),
    gold = rgb(0xb9925d),
    light = rgb(0xdbc38a);
  function cypress(x, y, h) {
    const c = rgb(0x112627);
    drum(x, y, 4.52, 0.38, 3.8, ash, 0.26, 'wood', 9);
    drum(x, y, 6.32, h * 0.074, h * 0.22, c, h * 0.171, 'leaf', 9);
    drum(x, y, 6.32 + h * 0.22, h * 0.171, h * 0.43, c, h * 0.111, 'leaf', 9);
    drum(x, y, 6.32 + h * 0.65, h * 0.111, h * 0.35, c, 0.05, 'leaf', 9);
  }
  function star(p, r, line, metal) {
    const v = (j) => p(sin((j * turn) / 7) * r, cos((j * turn) / 7) * r);
    const u = (j) => p(sin(((j + 0.5) * turn) / 7) * r * 0.428, cos(((j + 0.5) * turn) / 7) * r * 0.428);
    for (let i = 0; i < 7; i++) {
      link(v(i), u(i), line, metal, 'gold');
      link(v(i), u(i - 1), line, metal, 'gold');
      link(u(i), u(i + 1), line * 0.54, metal, 'gold');
    }
  }
  function ribs(x, y, z, r, h, n, c) {
    for (let j = 0; j < n; j++) {
      const a = (j * turn) / n;
      for (let i = 0; i < 18; i++) {
        const p = (k) => point(x, y, z + sin((k * PI) / 36) * h, r * cos((k * PI) / 36), a);
        link(p(i), p(i + 1), r * 0.021, c, 'gold');
      }
    }
  }
  function sept(x, y) {
    // The motherhouse adjoins the eastern ambulatory. A broad marble
    // forecourt, empty enough to read as stone from the top of the tower.
    const facing = PI - 0.156;
    const ring = (r, z, w, h, c, mat = 'marble') => drum(x, y, z, r, h, c, r + w, mat, 56, facing);
    const radial = (r, a, z) => point(x, y, z, r, a);
    box(x - 51.2, y, 4.59, 78, 112, 0.16, tint(chalk, 0.67), 'marble', -0.11);
    for (let j = 0; j < 19; j++)
      box(x - 75 - j * 0.62, y + 2, 4.57, 0.96, 31, 0.56 - 0.018 * j, ivory, 'marble', -0.11);
    const at = (a, k, h) => point(x - 70, y + 3, h, k, a);
    for (let j = 0; j < 56; j++) {
      const a = (turn * j) / 56,
        b = a + turn / 56;
      for (const r of [16.4, 18.3]) link(at(a, r, 4.79), at(b, r, 4.79), 0.76, black, 'matte', 0.07);
    }
    star((u, v) => [x - 70 + u, y + 3 + v, 4.81], 15.7, 1.08, lead);
    for (const s of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const X = x - 81 + j * 8.6;
        cypress(X, y + 34 * s, 10 + 4.41 * sin(j * 1.94));
        if (j % 2 === 0) {
          drum(X, y + 28 * s, 4.74, 0.94, 1.66, ash, 0.79, 'marble', 11);
          t.brazier(X, y + 28 * s, 6.39, 1.43);
          glow(X, y + 28 * s, 8.35, 8.3, 0.77);
        }
      }
    }
    // A shadowed ambulatory, high windows and seven articulated chapels.
    for (const [r, z, w, h, c, mat] of [
      [60, 4.74, -2.36, 2.4, lead],
      [57.71, 7.11, -0.94, 1.74, ash],
      [54.79, 8.78, -0.31, 13.43, black],
      [55.83, 21.63, 0.19, 1.02, lead],
      [56.17, 22.64, -11.33, 9.12, slate, 'roof'],
      [44.8, 8.21, 0, 50.69, black],
      [45.44, 31.54, 0.41, 1.76, lead],
      [45.44, 34.87, 0.12, 0.58, gold, 'gold'],
      [45.27, 57.8, 1.9, 1.47, lead],
      [47.17, 59.18, -0.21, 1.44, ash],
      [47.08, 60.57, 0.32, 0.78, gold, 'gold'],
    ]) {
      ring(r, z, w, h, c, mat);
    }
    for (let j = 0; j < 7; j++) {
      const a = facing + (j * turn) / 7;
      const span = turn / 7;
      for (let i = -2; i <= 2; i++) {
        const ang = a + i * span * 0.153;
        windowAt(
          ...radial(45.09, ang, 37.31),
          -sin(ang),
          cos(ang),
          i ? 2.54 : 3.37,
          i ? 12.31 : 16.87,
          0.87,
          true,
          true,
        );
        const outer = ang + 0.0813;
        link(radial(45.32, outer, 34.08), radial(45.32, outer, 55.8), 0.64, lead, 'marble');
        if (abs(i) === 1) glow(...radial(45.83, ang, 41.76), 9, 0.68);
      }
      for (const u of [-12.44, -6.22, 0, 6.22, 12.44]) {
        const ang = a + u / 54.81;
        windowAt(...radial(54.97, ang, 10.48), -sin(ang), cos(ang), 2.82, 7.93, 0.62, true, true);
      }
      // A low pointed porch projects beyond the lower ring. The gilt
      // star over the western doors sits against a recessed stone screen.
      const offset = local(x, y, a);
      const P = (u, v, d) => offset(55 + d, u, v);
      const h = j === 0 ? 29.1 : 22.45;
      box(...P(0, 7.32, 1.62), 11.94, 18.86, h - 7.32, ash, 'marble', a);
      const A = (u, v) => P(u, v, 7.61);
      F([A(-9.43, h), A(9.43, h), A(0, h + 8.41)], lead, 'marble');
      t.tileRoof(...P(0, h, 1.62), 12.71, 20.01, 8.77, slate, a);
      arch(P(-7, 0, 8.32), P(7, 0, 8.32), 7.32, h - 8.16, 2.78, lead, {
        leg: 2.8,
        n: 24,
        peak: true,
        rise: 7.96,
      });
      windowAt(...P(0, 8.08, 7.83), -sin(a), cos(a), 9.38, h - 10.61, 0.62, true, true);
      star((u, v) => P(u, h + 2.17 + v, 8.03), 3.7, 0.49, gold);
      const angle = a + span / 2;
      const [m, n] = radial(49.8, angle, 0);
      tower(m, n, 7.1, 5.46, 58.4, {
        c: ash,
        slit: 0.86,
        lit: 0.56,
        size: 1.32,
        rows: 8,
        cap: slate,
        roof: 20.61,
      });
      drum(m, n, 61.03, 6.91, 0.73, gold, 6.97, 'gold', 18);
      drum(m, n, 84, 0.41, 6.21, light, 0.04, 'gold', 9);
      for (const sign of [-1, 1]) {
        const v = angle + sign * 0.116;
        link(radial(52.53, v, 24), radial(45.91, v, 55), 1.81, lead, 'marble', 3.09);
        link(radial(55.16, v, 22), radial(45.12, v, 53), 0.76, ash, 'marble');
      }
      const tip = radial(61.57, angle, 4.83);
      tower(...tip, 3.74, 26.8, { c: lead, roof: 10.4, cap: slate, lit: 0.48, rows: 3 });
    }
    dome(x, y, 61.2, 47.41, 37.43, rgb(0x403f48), 56, 14);
    ribs(x, y, 61.3, 47.71, 37.67, 14, gold);
    ring(8.57, 98.01, -0.74, 1.94, lead);
    ring(6.11, 99.93, 0, 6.2, ash);
    t.ringLights(x, y, 100.63, 6.21, 11, 1.57, 4.33, 0.81, 0.21, true, false);
    dome(x, y, 106.07, 6.81, 4.44, patina, 28, 7);
    drum(x, y, 109.96, 0.79, 4.67, gold, 0.46, 'gold', 11);
    star((u, v) => [x + 0.12 * u, y + u, 118.26 + v], 9.18, 1.03, light);
    glow(x, y, 118.11, 13.22, 0.71, [240, 177, 106]);
    for (const s of [-1, 1]) {
      house(x + 59, y + s * 41, 4.61, 81, 18, 23, 0, ash, slate, { lit: 0.37, arch: true, cols: 13, rows: 3 });
      house(x + 8, y + s * 86, 4.61, 69, 21, 16, 0, lead, slate, { lit: 0.43, arch: true, cols: 11, rows: 3 });
      for (let j = 0; j < 4; j++) {
        const X = x - 69 + 44 * j,
          Y = y + s * (105 + j * 3);
        house(X, Y, 4.61, 32, 21, 16 + 3 * sin(j), j * 0.13, rockTone(j), j % 2 ? copper : slate, {
          lit: 0.61,
          arch: true,
          cols: 6,
          rows: 3,
        });
        cypress(X - 11, Y - s * 16, 13);
      }
    }
    house(x + 91, y, 4.6, 94, 18, 31, PI * 0.5, ash, slate, { lit: 0.44, arch: true, cols: 16, rows: 4 });
    function rockTone(j) {
      return tint(chalk, 0.53 + 0.11 * j);
    }
  }
  sept(septX, 386);
  function college(side) {
    const x = shore(817, side) + side * 98,
      y = 826;
    const roof = side === 1 ? patina : slate;
    const size = side === 1 ? 34 : 27,
      z = side === 1 ? 52 : 46;
    drum(x, y, 4.32, size + 5.73, z - 1.6, lead, size + 0.54, 'stone', 28);
    drum(x, y, z + 1.94, size + 0.5, 4.66, chalk, size + 3.46, 'stone', 28);
    t.ringLights(x, y, z - 15, size + 2.64, 31, 2.14, 12, 0.81, 0.36, true, true);
    dome(x, y, z + 6.6, size + 3.52, size * 0.871, roof, 42, 14);
    ribs(x, y, z + 6.72, size + 3.76, size * 0.879, 14, lead);
    const top = z + size * 0.87 + 6.37;
    drum(x, y, top, 5.84, 5.63, chalk, 5.41, 'stone', 17);
    t.ringLights(x, y, top + 0.73, 5.94, 7, 2.83, 4.41, 0.7, 0.5, true, false);
    dome(x, y, top + 5.63, 5.92, 5.61, copper, 16, 8);
    // Cloister yards link the former isolated towers into a college.
    const pylons = [];
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.41 * side) * turn) / 8;
      const X = x + side * (91 * cos(a) + 32),
        Y = y + 125 * sin(a);
      pylons.push([X, Y]);
      const h = 48 + 18 * sin(i * 1.721 + side * 2) + 11 * cos(i * 2.7 + side);
      const cap = i % 3 === 0 ? 0 : 15 + (i % 2) * 6;
      tower(X, Y, 4.61, 10.29, h, {
        c: chalk,
        lit: 0.58,
        rows: 6,
        roof: cap,
        cap: roof,
        size: 1.83,
        slit: 0.88,
        bare: !cap,
      });
      if (!cap) dome(X, Y, h + 5.28, 11.67, 13.36, copper, 28, 7);
      if (i % 2 !== 0) flagPole(X, Y, 4.61 + h + cap);
      if (i === 2 || i === 6) {
        const d = Y > y ? 1 : -1;
        house(x, Y + d * 31, 4.6, 113, 24, 17, 0, lead, slate, { lit: 0.42, cols: 11, rows: 3, arch: true });
      }
    }
    function flagPole(X, Y, h) {
      t.flag(X, Y, h, 8.21, tint(ochre, 0.82), 1.74, 0.34);
    }
    for (let i = 0; i < 8; i++) {
      const [l, v] = pylons[i],
        [r, w] = pylons[(i + 1) % 8];
      const width = hypot(r - l, w - v),
        angle = Math.atan2(w - v, r - l);
      const P = local(l, v, angle);
      const rise = 17.4 + 4.04 * sin(i * 2.63 + side);
      house(...P(width / 2, 0, 4.6), width - 4, 17, rise, angle, lead, roof, {
        lit: 0.48,
        arch: true,
        cols: 12,
        size: 0.98,
        hip: 4,
      });
      for (const sign of [-1, 1]) {
        const u = sign * 9.73;
        for (let j = 0; j < 6; j++) {
          const a = P((width * j) / 6, u, 4.61),
            b = P((width * (j + 1)) / 6, u, 4.61);
          arch(a, b, 4.61, 8.42, 1.87, chalk, { leg: 1.1, n: 9, rise: 5, cap: 1.4 });
        }
      }
      if (i !== 3 && i !== 5) cypress(...P(width * 0.5, -16, 0).slice(0, 2), 18.3);
    }
    const D = side === 1 ? 1 : -1;
    for (let j = 0; j < 6; j++) {
      const X = x + (168 + j * 3) * D,
        Y = 691 + 45 * j;
      const h = 17 + (j % 3) * 7;
      house(X, Y, 4.61, 52, 29, h, -0.16 * sin(j), lead, j % 2 ? slate : roof, {
        lit: 0.44,
        rows: 4,
        cols: 7,
        size: 1.28,
        arch: true,
      });
      for (let k = 0; k < 4; k++) cypress(X + 15 * D, Y - 22 + k * 11, 14 + 2.1 * sin(k));
    }
  }
  const ochre = rgb(0x674228);
  college(-1);
  college(1);
};

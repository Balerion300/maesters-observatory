'use strict';
// A small vocabulary of masonry, timber, plants and light sources.
// The placements, silhouettes and palettes are specific to each site.
module.exports = function make(scene) {
  const { face: F, glow, pool, rnd, eye } = scene;
  const { PI, sin, cos, hypot, floor, max, min, ceil } = Math,
    turn = PI * 2,
    rad = PI / 180;
  const rgb = (h) => [(h >>> 16) & 255, (h >>> 8) & 255, h & 255];
  const tint = (a, k) => a.map((i) => i * k);
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const point = (x, y, z, r, a) => [x + r * cos(a), y + r * sin(a), z];
  const offset = (p, d, s = 1) => [p[0] + s * d[0], p[1] + s * d[1], p[2] + s * d[2]];
  const stone = rgb(0x152338),
    rock = rgb(0x0d1828),
    slate = rgb(0x213048),
    beam = rgb(0x131a25),
    copper = rgb(0x423930),
    pale = rgb(0x304156),
    black = rgb(0x091321);
  function block(points, z, height, c = stone, m = 'stone', slope = 0) {
    const n = points.length;
    const lower = points.map(([x, y]) => [x, y, z]);
    const upper = points.map(([x, y], j) => [x, y, z + height + (slope ? slope[j] : 0)]);
    for (let j = 0; j < n; j++) {
      let k = (j + 1) % n;
      F([lower[j], lower[k], upper[k], upper[j]], c, m);
    }
    F(upper, c, m, 1.08);
    if (z > eye) F(lower, c, m, 0.55);
  }
  function local(x, y, angle = 0) {
    const s = sin(angle),
      c = cos(angle);
    return (a, b, z) => [x + a * c - b * s, y + b * c + a * s, z];
  }
  function box(x, y, z, w, d, h, c = stone, m = 'stone', a = 0) {
    const p = local(x, y, a);
    block([p(-w / 2, -d / 2), p(w / 2, -d / 2), p(w / 2, d / 2), p(-w / 2, d / 2)], z, h, c, m);
  }
  function link(a, b, w, c = beam, m = 'wood', v = w) {
    const x = b[0] - a[0],
      y = b[1] - a[1],
      z = b[2] - a[2],
      d = hypot(x, y),
      l = hypot(d, z);
    if (!l) return;
    const sx = d ? x / d : 1,
      sy = d ? y / d : 0,
      u = [-sy * w * 0.5, sx * w * 0.5, 0],
      h = [(-sx * v * 0.5 * z) / l, (-sy * v * 0.5 * z) / l, (d * v * 0.5) / l];
    const corner = (p, f, g) => offset(offset(p, u, f), h, g);
    const x1 = corner(a, 1, 1),
      x2 = corner(a, -1, 1),
      x3 = corner(a, -1, -1),
      x4 = corner(a, 1, -1);
    const y1 = corner(b, 1, 1),
      y2 = corner(b, -1, 1),
      y3 = corner(b, -1, -1),
      y4 = corner(b, 1, -1);
    F([x1, x2, y2, y1], c, m);
    F([x2, x3, y3, y2], c, m);
    F([x3, x4, y4, y3], c, m);
    F([x4, x1, y1, y4], c, m);
    F([x1, x2, x3, x4], c, m);
    F([y1, y2, y3, y4], c, m);
  }
  function drum(x, y, z, r, h, c = stone, rt = r, m = 'stone', n = 24, off = 0) {
    let a = point(x, y, z, r, off),
      b = point(x, y, z + h, rt, off);
    let top = [],
      base = [];
    for (let j = 1; j <= n; j++) {
      const k = (turn * j) / n + off,
        p = point(x, y, z, r, k),
        q = point(x, y, z + h, rt, k);
      F(rt ? [a, b, q, p] : [a, b, p], c, m);
      base.push(a);
      top.push(b);
      a = p;
      b = q;
    }
    if (rt && z + h < eye) F(top, tint(c, 1.04), m);
    if (z > eye) F(base, tint(c, 0.67), m);
  }
  function dome(x, y, z, r, h, c = copper, n = 24, ribs = 0) {
    const bands = n < 15 ? 4 : 9;
    for (let j = 0; j < bands; j++) {
      const a = (j * PI) / (2 * bands),
        b = ((j + 1) * PI) / (2 * bands);
      drum(x, y, z + h * sin(a), r * cos(a), h * (sin(b) - sin(a)), c, r * cos(b), 'gold', n);
      for (let k = 0; k < ribs; k++) {
        const m = (turn * k) / ribs;
        link(
          point(x, y, z + h * sin(a), r * cos(a) * 1.01, m),
          point(x, y, z + h * sin(b), r * cos(b) * 1.01, m),
          r * 0.018,
          tint(c, 1.5),
          'gold',
        );
      }
    }
    drum(x, y, z + h - 0.02, r * 0.057, h * 0.18, tint(c, 1.34), 0.005, 'gold', 8);
  }
  function ball(x, y, z, r, h, c, m = 'leaf', n = 6) {
    const a = rnd(0, 6);
    drum(x, y, z - h, r * 0.24, h * 0.78, c, r, m, n, a);
    drum(x, y, z - h * 0.22, r, h * 0.86, tint(c, 1.13), r * 0.72, m, n, a);
    drum(x, y, z + h * 0.64, r * 0.72, h * 0.36, tint(c, 1.19), r * 0.14, m, n, a);
  }
  function tileRoof(x, y, z, w, d, h, c = slate, angle = 0, hip = 0, cap = true) {
    const L = local(x, y, angle),
      a = L(-w / 2, -d / 2, z),
      b = L(w / 2, -d / 2, z),
      d1 = L(w / 2, d / 2, z),
      e = L(-w / 2, d / 2, z);
    const l = L(-w / 2 + hip, 0, z + h),
      r = L(w / 2 - hip, 0, z + h);
    F([a, b, r, l], c, 'roof');
    F([d1, e, l, r], c, 'roof');
    F([a, l, e], hip ? c : tint(c, 0.68), 'roof');
    F([b, r, d1], hip ? c : tint(c, 0.68), 'roof');
    if (cap) {
      link(l, r, 0.13, tint(c, 1.23), 'slate');
      link(a, b, 0.19, tint(c, 0.51), 'wood');
      link(e, d1, 0.19, tint(c, 0.51), 'wood');
    }
    if (z > eye) F([a, b, d1, e], tint(c, 0.47), 'wood');
  }
  function lightColor(t) {
    return lerp([222, 111, 42], [255, 226, 151], t);
  }
  function windowAt(x, y, z, ux, uy, w, h, chance = 0.42, arch = true, frame = true) {
    const lit = rnd() < chance,
      light = lightColor(rnd(0.08, 0.98)),
      color = lit ? light : rgb(0x070f19);
    const p = (u, v) => [x + ux * w * u, y + uy * w * u, z + v * h];
    const outline = (f, b = 0) =>
      arch
        ? [
            p(-0.5 * f, -b),
            p(0.5 * f, -b),
            p(0.5 * f, 0.72),
            p(0.34 * f, 0.9 + b),
            p(0, 1 + b),
            p(-0.34 * f, 0.9 + b),
            p(-0.5 * f, 0.72),
          ]
        : [p(-0.5 * f, -b), p(0.5 * f, -b), p(0.5 * f, 1 + b), p(-0.5 * f, 1 + b)];
    if (frame) F(outline(1.38, 0.098), black);
    const shift = [uy * 0.03, -ux * 0.03, 0];
    F(
      outline(1).map((v) => offset(v, shift)),
      color,
      'fire',
      lit ? rnd(0.78, 1) : 1,
    );
    if (w > 0.36 && frame) {
      const mull = (a, b) => link(offset(a, shift, 2), offset(b, shift, 2), w * 0.09, black, 'wood');
      mull(p(0, 0), p(0, 0.94));
      mull(p(-0.52, 0.62), p(0.52, 0.62));
      mull(p(-0.68, -0.06), p(0.68, -0.06));
      if (lit && w > 0.55) {
        for (let i = 0; i < 4; i++) {
          const a = i * 0.155;
          for (const side of [-1, 1]) {
            const lead = (u, v) => offset(p(side * u, v), shift, 1.58);
            link(lead(0.03, a), lead(0.46, a + 0.16), w * 0.024, beam, 'wood');
            link(lead(0.03, a + 0.16), lead(0.46, a), w * 0.024, beam, 'wood');
          }
        }
      }
    }
    if (lit) {
      glow(x, y, z + h * 0.51, max(0.85, h * 2.35), frame ? 0.24 : 0.31);
      if (frame && w > 0.36) pool(x, y, z + h * 0.32, h * 1.6, 0.33);
    }
  }
  function ringLights(x, y, z, r, n, w, h, chance = 0.45, start = 0.5, arched = true, detail = true) {
    for (let i = 0; i < n; i++) {
      const a = ((i + start) * turn) / n,
        c = cos(a),
        s = sin(a);
      if ((x - scene.east) * c + (y - scene.north) * s > -r + 0.1) continue;
      windowAt(x + c * r, y + s * r, z, -s, c, w, h, chance, arched, detail);
    }
  }
  function row(x, y, z, ux, uy, len, w, h, n, chance = 0.43, arch = true, detail = true) {
    for (let k = 0; k < n; k++) {
      const d = ((k - (n - 1) * 0.5) * len) / n;
      windowAt(x + d * ux, y + d * uy, z, ux, uy, w, h, chance, arch, detail);
    }
  }
  function house(x, y, z, w, d, h, a = 0, c = stone, r = slate, options = {}) {
    const L = local(x, y, a),
      t = z + h,
      b = options.detail ?? true;
    const mat = options.mat || 'stone',
      pitch = options.pitch ?? d * 0.54;
    box(x, y, z, w, d, h, c, mat, a);
    if (pitch > 0) tileRoof(x, y, t, w + 0.52, d + 0.6, pitch, r, a, options.hip || 0, b);
    else {
      box(x, y, t - 0.1, w + 0.36, d + 0.36, 0.37, tint(c, 1.13), mat, a);
      if (b) {
        const c1 = tint(c, 1.36);
        for (const side of [-1, 1]) {
          box(...L(0, (side * (d - 0.18)) / 2, t + 0.18), w, 0.28, 0.61, c1, mat, a);
          box(...L((side * (w - 0.18)) / 2, 0, t + 0.18), 0.28, d, 0.61, c1, mat, a);
        }
      }
    }
    if (b && pitch > 0) {
      box(x, y, t - 0.36, w + 0.32, d + 0.3, 0.31, tint(c, 0.62), 'wood', a);
      if (options.flue !== false) box(...L(w * 0.29, 0, t), 0.57, 0.82, pitch + 1.6, tint(c, 1.1), 'stone', a);
      if (options.timber) {
        const tim = tint(c, 0.61);
        for (let i = 0; i <= 6; i++)
          for (let f of [-1, 1]) box(...L((i / 6 - 0.5) * w, (f * d) / 2, z), 0.17, 0.23, h, tim, 'wood', a);
        box(x, y, z + h * 0.54, w + 0.26, d + 0.27, 0.22, tim, 'wood', a);
      }
    }
    const levels = options.rows ?? (b ? max(1, floor(h / 4.2)) : 1),
      size = options.size || 0.56;
    for (let k = 0; k < 4; k++) {
      const ang = a + PI * k * 0.5,
        ux = cos(ang),
        uy = sin(ang),
        width = k % 2 ? d : w,
        depth = k % 2 ? w : d;
      if ((x - scene.east) * uy - (y - scene.north) * ux > -0.5 * depth) continue;
      const cnt = options.cols || max(1, floor(width / (size * (b ? 4.8 : 5.7))));
      for (let l = 0; l < levels; l++)
        row(
          x + uy * (depth * 0.5 + 0.053),
          y - ux * (depth * 0.5 + 0.053),
          t - 2.55 - l * 3.65,
          ux,
          uy,
          width * 0.93,
          size,
          size * (options.tall || 1.94),
          cnt,
          options.lit ?? 0.36,
          options.arch ?? false,
          b,
        );
    }
  }
  function flag(x, y, z, h = 5, color = rgb(0x435369), s = 1, direction = 0.12) {
    const L = local(x, y, direction);
    link([x, y, z], [x, y, z + h], 0.096 * s, beam);
    const top = z + h - 0.15;
    for (let j = 0; j < 14; j++) {
      const at = (k, lower) =>
        L(
          k * s * 0.245,
          s * (0.36 * sin(0.64 * k) + k * 0.018),
          top - 0.036 * s * k - (lower ? 1.36 * s * (1 - (k / 14) ** 3) : 0) + 0.105 * s * sin(k * 0.65),
        );
      F([at(j, 0), at(j + 1, 0), at(j + 1, 1), at(j, 1)], color, 'cloth');
    }
  }
  function crown(x, y, z, r, c, count, ht = 1.05) {
    const n = count || max(9, Math.round(r * 2.8));
    drum(x, y, z - 0.32, r, 0.24, tint(c, 0.74), r + 0.29);
    drum(x, y, z - 0.08, r + 0.29, 0.35, tint(c, 1.04));
    for (let i = 0; i < n; i++) {
      const a = (i * turn) / n;
      box(...point(x, y, z + 0.25, r - 0.12, a), 0.78, (turn * r * 0.55) / n, ht, c, 'stone', a);
    }
  }
  function tower(x, y, z, r, h, opt = {}) {
    const c = opt.c || stone,
      n = opt.n || 24,
      t = z + h,
      b = opt.detail ?? true,
      k = opt.roof ?? 0;
    const base = opt.foot || r * 1.1,
      f = opt.frieze ?? 0.78;
    drum(x, y, z, base, h, c, r, 'stone', n);
    if (b) {
      drum(x, y, t - 1.42, r + 0.081, 0.25, tint(c, 0.75), r + f * 0.42, 'stone', n);
      drum(x, y, t - 1.17, r + f * 0.42, 0.92, tint(c, 1.14), r + f * 0.72, 'stone', n);
      if (h > 14) drum(x, y, z + 5.1, base + 0.14, 0.45, tint(c, 1.22), base + 0.035, 'stone', n);
      for (let i = 0; i < n && r > 2.2; i++) {
        const a = (turn * i) / n;
        box(...point(x, y, t - 2.1, r + 0.04, a), f * 0.71, 0.33, 1.25, tint(c, 0.77), 'stone', a);
      }
    }
    if (!opt.broken) {
      drum(x, y, t - 0.26, r + f * 0.75, 0.34, c, r + f, 'stone', n);
      if (k > 0) {
        const m = opt.cap || slate;
        drum(x, y, t, r + f + 0.39, k * 0.175, tint(m, 0.94), r * 0.86, 'roof', n);
        drum(x, y, t + k * 0.175, r * 0.86, k * 0.825, m, 0.087, 'roof', n);
        if (b) drum(x, y, t - 0.24, r + f + 0.29, 0.26, tint(c, 0.6), r + f + 0.44, 'wood', n);
      } else if (!opt.bare) crown(x, y, t, r + f, c, opt.teeth);
    } else {
      for (let i = 0; i < n; i++) {
        const a = (turn * i) / n;
        const hgt = max(0.25, opt.broken * (0.24 + 0.32 * sin(a * 3 + 2) + 0.55 * rnd()));
        box(
          ...point(x, y, t - 0.08, r - 0.33, a),
          0.81,
          (turn * r) / n,
          hgt,
          tint(c, rnd(0.8, 1.05)),
          'stone',
          a,
        );
      }
    }
    for (let l = 0; l < (opt.rows ?? max(1, floor(h / 5))); l++) {
      const a = t - 4.1 - 4.63 * l;
      if (a < z + 0.24) continue;
      const span = l ? (opt.slit ?? 0.32) : (opt.size ?? 0.59);
      ringLights(
        x,
        y,
        a,
        r + ((base - r) * (t - a)) / h + 0.07,
        opt.cols || max(7, Math.round(r * 2.25)),
        span,
        span * 1.27 + 0.79,
        opt.lit ?? 0.37,
        l * 0.41,
        true,
        b,
      );
    }
    if (opt.flag) flag(x, y, t + k, 5.1, opt.flag, r * 0.24 + 0.38);
  }
  function wall(a, b, z, height, thick, c = stone, merlons = true) {
    const [x, y] = a,
      dx = b[0] - x,
      dy = b[1] - y,
      len = hypot(dx, dy),
      ang = Math.atan2(dy, dx);
    const mid = (h, w = thick) =>
      box(x + dx * 0.5, y + dy * 0.5, z + h[0], len, w, h[1], h[2] || c, 'stone', ang);
    mid([0, height]);
    mid([height - 0.55, 0.5, tint(c, 0.73)], thick + 0.32);
    mid([height - 0.12, 0.36, tint(c, 1.14)], thick + 0.44);
    const n = ceil(len / 2.5);
    if (merlons)
      for (let i = 0; i < n; i++)
        box(
          x + ((i + 0.5) * dx) / n,
          y + ((i + 0.5) * dy) / n,
          z + height + 0.18,
          (len * 0.54) / n,
          thick + 0.12,
          1.03,
          c,
          'stone',
          ang,
        );
  }
  function arch(a, b, z, h, thick, c = stone, opt = {}) {
    const [x, y] = a,
      dx = b[0] - x,
      dy = b[1] - y,
      len = hypot(dx, dy),
      ang = Math.atan2(dy, dx);
    const n = opt.n || 16,
      p = local(x, y, ang),
      rise = opt.rise ?? len * 0.37;
    const bottom = (i) =>
      h - (opt.peak ? rise * (1 - (1 - Math.abs((2 * i) / n - 1)) ** 0.45) : rise * (1 - sqrtSafe(i)));
    function sqrtSafe(i) {
      return Math.sqrt(max(0, 1 - ((2 * i) / n - 1) ** 2));
    }
    const u = (i, direction, top = false) =>
      p((len * i) / n, (direction * thick) / 2, z + (top ? h + (opt.cap ?? 0.62) : bottom(i)));
    for (let i = 0; i < n; i++) {
      const k = i === n / 2 || i === n / 2 - 1 ? 1.18 : 0.91 + 0.08 * (i % 2);
      for (const side of [-1, 1])
        F([u(i, side), u(i + 1, side), u(i + 1, side, true), u(i, side, true)], c, 'stone', k);
      F([u(i, -1), u(i, 1), u(i + 1, 1), u(i + 1, -1)], c, 'stone', 0.54);
      F([u(i, -1, true), u(i, 1, true), u(i + 1, 1, true), u(i + 1, -1, true)], c, 'stone');
    }
    if (!opt.skip) for (const d of [0, len]) box(...p(d, 0, z), opt.leg ?? 1.1, thick, h + 0.55, c, 'stone', ang);
  }
  function bridge(a, b, z, width, c = stone, pitched = false) {
    const [x, y] = a,
      dx = b[0] - x,
      dy = b[1] - y,
      len = hypot(dx, dy),
      ang = Math.atan2(dy, dx);
    const P = local(x, y, ang),
      n = max(2, Math.round(len / 2.87));
    box(...P(len * 0.5, 0, z - 0.72), len, width + 0.26, 0.74, c, 'wood', ang);
    for (let sign of [-1, 1]) {
      const w = width * 0.5 * sign;
      for (let t = 0; t < n; t++) {
        const u = (t * len) / n,
          v = ((t + 1) * len) / n;
        link(P(u, w, z - 0.25), P(u, w, z + (pitched ? 2.8 : 1.04)), 0.18, beam);
        link(P(u, w, z - 1.6), P(v, w, z - 0.28), 0.19, beam);
        if (pitched) {
          link(P(u, w, z + 0.28), P(v, w, z + 2.49), 0.124, beam);
          link(P(u, w, z + 2.49), P(v, w, z + 0.28), 0.112, beam);
        }
      }
      link(P(0, w, z + 0.94), P(len, w, z + 0.94), 0.25, beam);
      link(P(0, w, z - 0.38), P(len, w, z - 0.38), 0.32, beam);
      link(P(0, w, z - 1.58), P(len, w, z - 1.58), 0.16, beam);
    }
    if (pitched) tileRoof(...P(len / 2, 0, z + 2.71), len + 0.21, width + 0.8, 1.49, tint(slate, 0.91), ang);
  }
  function pine(x, y, z, h, c = rgb(0x0b1622), fine = false) {
    const wide = rnd(0.103, 0.203),
      angle = Math.atan2(y, x);
    const px = -sin(angle),
      py = cos(angle),
      dx = rnd(-0.07, 0.07) * h;
    const v = (u, s) => [x + px * u + dx * s, y + py * u, z + h * s];
    const n = fine ? 28 : 6;
    let pts = [v(0, 1)],
      rt = [],
      lt = [];
    for (let i = 0; i < n; i++) {
      const t = i / n,
        l = h * wide * (0.13 + 0.98 * t ** 0.74),
        a = (0.8 + rnd() * 0.4) * l;
      const q = l * rnd(0.68, 1.24);
      rt.push(v(a * 0.34, 1 - t * 0.84), v(a, 1 - (t + 0.94 / n) * 0.87));
      lt.push(v(-q * 0.35, 1 - t * 0.84), v(-q, 1 - (t + 0.78 / n) * 0.87));
    }
    for (let j = 0; j < rt.length - 1; j++) {
      F([rt[j], lt[j], lt[j + 1], rt[j + 1]], c, 'leaf', rnd(0.92, 1.17));
    }
    if (fine) {
      for (let j = 0; j < 12; j++) {
        const s = rnd(0.22, 0.91);
        F(
          [v(0, s + 0.09), v(h * wide * (1 - s), s - 0.05), v(-h * wide * (1 - s), s - 0.08)],
          tint(c, rnd(0.85, 1.15)),
          'leaf',
        );
      }
    }
    F([v(-h * 0.018, 0), v(h * 0.018, 0), v(0, 1)], tint(c, 0.6), 'wood');
  }
  function oak(x, y, z, h, c = rgb(0x142229), white = false, bare = false) {
    const trunk = white ? rgb(0x4e5662) : rgb(0x171c23);
    const branch = (a, angle, scale, d) => {
      const u = scale * rnd(0.61, 0.96);
      const p = [a[0] + u * cos(angle), a[1] + u * sin(angle), a[2] + scale * rnd(0.48, 0.91)];
      link(a, p, 0.16 * scale, trunk);
      if (d > 0) {
        for (let i = 0; i < 3; i++) branch(p, angle + (i - 1) * 1.12 + rnd(-0.49, 0.49), scale * 0.59, d - 1);
      } else if (!bare) {
        ball(...p, scale * rnd(0.8, 2.1), scale * rnd(0.73, 1.44), tint(c, rnd(0.67, 1.42)), 'leaf', 5);
        if (white)
          for (let k = 0; k < 8; k++) {
            const a = point(...p, rnd(0.8, 2.4) * scale, rnd(0, turn));
            a[2] += rnd(-0.88, 1.3) * scale;
            ball(...a, scale * 0.46, scale * 0.55, tint(c, rnd(0.62, 1.3)), 'leaf', 5);
          }
      }
    };
    drum(x, y, z, h * 0.076, 0.45 * h, trunk, h * 0.041, 'wood', 9);
    for (let j = 0; j < 7; j++)
      branch([x, y, z + h * rnd(0.29, 0.446)], j * 0.9, h * rnd(0.19, 0.317), bare ? 2 : white ? 3 : 1);
  }
  function brazier(x, y, z, m = 1) {
    const iron = rgb(0x0f1723);
    const P = (r, a, h) => point(x, y, z + m * h, m * r, a);
    for (let j = 0; j < 9; j++) {
      const a = (j * turn) / 9,
        b = ((j + 1) * turn) / 9;
      if (j % 3 === 0) link(P(0.38, a, 0), P(0.18, a, 0.9), m * 0.073, iron);
      link(P(0.2, a, 0.8), P(0.42, a, 1.28), m * 0.062, iron);
      link(P(0.42, a, 1.24), P(0.42, b, 1.24), m * 0.083, iron);
      link(P(0.32, a, 1.08), P(0.32, b, 1.08), m * 0.057, iron);
    }
    drum(x, y, z + 0.77 * m, 0.165 * m, m * 0.22, iron, 0.32 * m, 'wood', 9);
    for (let j = 0; j < 23; j++) {
      const r = rnd(0.06, 0.27) * m;
      const a = rnd(0, turn),
        p = P(r / m, a, 1.03);
      const t = lightColor(rnd(0.14, 1)),
        v = P((r / m) * 0.62, a, rnd(1.37, 1.93));
      F([p, P(r / m, a + 0.88, 1.2), [v[0] + 0.12 * m, v[1], v[2]]], t, 'fire');
    }
    glow(x, y, z + 1.23 * m, m * 2.35, 0.78);
    pool(x, y, z + 1.32 * m, 7.4 * m, 0.47);
  }
  function parapet(z, c, h = 0.76, r = 2.1, n = 36) {
    // Low lip of the imagined observation terrace.
    drum(0, 0, z - 0.77, r + 0.33, 0.74, c, r + 0.33, 'stone', n);
    for (let j = 0; j < n; j++) {
      const a = (turn * j) / n;
      const p = point(0, 0, z - 0.08, r, a);
      box(...p, 0.46, ((turn * (r + 0.3)) / n) * 1.02, h, tint(c, rnd(0.84, 1.15)), 'stone', a);
      p[2] += h;
      box(...p, 0.62, ((turn * (r + 0.35)) / n) * 1.02, 0.135, tint(c, rnd(0.96, 1.27)), 'stone', a);
    }
  }
  return {
    ...scene,
    keyPool: scene.keyPool || pool,
    rad,
    rgb,
    tint,
    lerp,
    point,
    offset,
    local,
    F,
    block,
    box,
    link,
    drum,
    dome,
    ball,
    tileRoof,
    flag,
    windowAt,
    ringLights,
    row,
    house,
    crown,
    tower,
    wall,
    arch,
    bridge,
    pine,
    oak,
    brazier,
    parapet,
    stone,
    rock,
    slate,
    beam,
    copper,
    pale,
    black,
  };
};

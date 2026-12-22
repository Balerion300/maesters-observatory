// Tapered, asymmetric forks for the two locations where the camera passes
// close enough to resolve branch tips. This uses a separate random stream.
module.exports = function grow(t, x, y, z, height, color, white, bare) {
  let state = 0x9e3779b9 ^ Math.round(x * 193 + y * 1063);
  const u = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
  const { sin, cos, hypot } = Math;
  const bark = white ? [70, 72, 81] : [13, 14, 18];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (v) => v.map((k) => k / Math.max(0.0000001, hypot(...v)));
  const plus = (p, v, w) => p.map((k, i) => k + v[i] * w);
  const tube = (p, q, r, s) => {
    const a = unit(q.map((v, i) => v - p[i])),
      b = unit(cross(a, [1, 0, 0])),
      c = cross(a, b);
    const count = r < height * 0.009 ? 4 : 7;
    let A = plus(p, b, r),
      B = plus(q, b, s);
    for (let j = 1; j <= count; j++) {
      const an = (6.28318530718 * j) / count,
        v = b.map((k, i) => cos(an) * k + sin(an) * c[i]);
      const C = plus(p, v, r),
        D = plus(q, v, s);
      t.F([A, B, D, C], bark, 'wood');
      A = C;
      B = D;
    }
  };
  const leaf = (p, q, r) => {
    for (let j = 0; j < 20; j++) {
      const k = u() * 0.9 + 0.15;
      let mid = p.map((v, i) => v + (q[i] - v) * k + (u() - 0.5) * r * 0.9);
      const w = (0.14 + u() * 0.26) * r,
        an = 6.28 * u(),
        scale = w * (1 + u() * 0.63);
      const n = [sin(an), cos(an), 0.8 * (u() - 0.5)],
        b = [cos(an) * 0.63, -sin(an) * 0.63, 1.52 * (u() - 0.52)];
      t.F(
        [plus(mid, n, scale), plus(mid, b, w), plus(mid, n, -scale), plus(mid, b, -w)],
        t.tint(color, 0.6 + u() * 1.08),
        'leaf',
      );
    }
  };
  function branch(p, az, el, len, r, steps) {
    let a = p;
    const n = steps >= 3 ? 4 : 2;
    for (let j = 0; j < n; j++) {
      const d = az + (u() - 0.5) * 0.8,
        v = el + 0.56 * (u() - 0.44);
      const b = plus(a, [sin(d) * cos(v), cos(d) * cos(v), sin(v)], len / n);
      tube(a, b, r * (1 - (0.49 * j) / n), r * (1 - (0.49 * (j + 1)) / n));
      if (!steps && !bare) leaf(a, b, len);
      if (steps > 1 && j === n - 2)
        branch(
          b,
          az - 0.72 - u() * 0.59,
          el + 0.51 * (u() - 0.2),
          len * (0.49 + u() * 0.24),
          r * 0.39,
          steps - 2,
        );
      a = b;
    }
    if (!steps) return;
    for (let j = 0; j < 2; j++)
      branch(
        a,
        az + (j ? 0.87 : -0.75) * (0.37 + u()),
        Math.min(1.56, el * 0.82 + (u() - 0.293) * 0.97),
        len * (0.58 + u() * 0.285),
        r * (0.43 + 0.195 * u()),
        steps - 1,
      );
  }
  const top = [x + 0.066 * height, y - 0.018 * height, z + 0.34 * height];
  t.drum(x, y, z, height * 0.038, height * 0.169, bark, height * 0.028, 'wood', 9);
  tube([x, y, z + 0.142 * height], top, height * 0.029, height * 0.017);
  for (let j = 0; j < 8; j++) {
    const start = j === 0 ? [x + 0.007 * height, y, z + 0.154 * height] : top;
    branch(
      start,
      j * 2.39 + u() * 0.62,
      0.2 + j * 0.158 + 0.28 * (u() - 0.5),
      height * (0.135 + 0.094 * u()),
      height * (0.012 + 0.006 * u()),
      white ? 5 : 3,
    );
  }
};

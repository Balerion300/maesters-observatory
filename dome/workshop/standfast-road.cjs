'use strict';
// A single approach from the dry lane to the lowest stone step.
// Position and tangent at the top are tied to the tower's local axes.
// Heights follow distance travelled, so the outside of a bend never turns
// into a stripe climbing straight up the face of the crag.
const { hypot, min, max, sin, cos } = Math;
const bend = (d) => {
  const t = d / 24,
    s = 1 - t;
  return 3 * s * t * (s * 2.35 + t * 2) - 6.6 * t * t * t;
};
const blend = (a) => {
  const t = min(1, max(0, a));
  return t * t * (3 - 2 * t);
};
function climb(landing, before) {
  const chain = [];
  const point = (x, y) => {
    const end = chain.at(-1),
      start = end ? end.d + hypot(x - end.x, y - end.y) : 0;
    chain.push({ x, y, d: start });
  };
  const arc = (b, c, d, count) => {
    const a = chain.at(-1);
    for (let i = 1; i <= count; i++) {
      const t = i / count,
        s = 1 - t;
      const at = (v, j) => s ** 3 * v + 3 * s * t * (s * b[j] + t * c[j]) + t ** 3 * d[j];
      point(at(a.x, 0), at(a.y, 1));
    }
  };
  for (let i = 0; i <= 24; i++) point(bend(18 + i / 4), 18 + i / 4);
  arc([-11.33, 28.4], [-20.66, 31.12], [-19.28, 35.9], 82);
  arc([-17.9, 40.68], [2.65, 40.64], [6.88, 47.78], 120);
  arc([9.84, 52.78], before, landing, 69);
  const length = chain.at(-1).d,
    foot = chain[24].d - 2;
  const ramp = (x, r) => (x <= 0 ? 0 : x < r ? (x * x) / (2 * r) : x - r / 2);
  const z = (d) =>
    0.095 + ((landing[2] - 0.095) * (ramp(d - foot, 5) - ramp(d - length + 4, 4))) / (length - foot - 4.5);
  for (const [i, p] of chain.entries()) {
    p.z = z(p.d);
    const a = chain[max(0, i - 1)],
      b = chain[min(chain.length - 1, i + 1)];
    const along = hypot(b.x - a.x, b.y - a.y);
    p.nx = (b.y - a.y) / along;
    p.ny = (a.x - b.x) / along;
    p.width = 1.42 - 0.35 * blend(p.d / length) + 0.05 * sin(0.78 * p.d) + 0.043 * cos(1.65 * p.d);
  }
  // Rasterise the continuous sweep onto the hill mesh. Narrow, worn
  // wheel ruts come from the same signed distances as the banks and grass.
  const segments = chain.slice(1).map((b, j) => {
    const a = chain[j];
    return { a, b, x: b.x - a.x, y: b.y - a.y, d: b.d - a.d };
  });
  const locate = (x, y) => {
    let best = 1e5,
      mark,
      along;
    for (const s of segments) {
      const u = x - s.a.x,
        v = y - s.a.y;
      if (u * u + v * v > best + 2 * Math.sqrt(best) + 1) continue;
      const r = min(1, max(0, (u * s.x + v * s.y) / (s.d * s.d)));
      const dist = (u - r * s.x) ** 2 + (v - r * s.y) ** 2;
      if (dist < best) {
        best = dist;
        mark = s;
        along = r;
      }
    }
    const a = mark.a,
      b = mark.b;
    return {
      dist: Math.sqrt(best),
      d: a.d + along * mark.d,
      z: a.z + (b.z - a.z) * along,
      width: a.width + (b.width - a.width) * along,
    };
  };
  return { chain, locate, length };
}
module.exports = { bend, climb, blend };

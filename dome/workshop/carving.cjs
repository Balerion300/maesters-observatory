// The same carvings are used in the panoramic bakes and the moving shot.
// Coordinates in the carving frame are forward, left, up. A crest, snout,
// eyelid or column is a succession of sections, never a camera-facing cutout.
'use strict';
const { PI, sin, cos, sqrt, hypot, max, min, abs, floor, round, atan2 } = Math;
const tau = 2 * PI;
const sum = (a, b, k = 1) => a.map((v, j) => v + k * b[j]);
const delta = (a, b) => a.map((v, j) => v - b[j]);
const mix = (a, b, k) => a.map((v, j) => v + (b[j] - v) * k);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => {
  const r = hypot(...a) || 1;
  return a.map((v) => v / r);
};
const xyz = (a) => a.slice(0, 3);
const id = (x, y, z) => [x, y, z];
const frame = (origin, yaw = 0, scale = 1, pitch = 0, f = id) => {
  const c = cos(yaw),
    s = sin(yaw),
    a = cos(pitch),
    b = sin(pitch);
  return (x, y, z) => {
    const u = a * x - b * z;
    return f(
      origin[0] + scale * (u * c - y * s),
      origin[1] + scale * (u * s + y * c),
      origin[2] + scale * (x * b + z * a),
    );
  };
};
const sides = [-1, 1];
const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1];
// Uniform Catmull-Rom with clamped end tangents, also interpolates radii.
function path(points, n) {
  if (n <= 1) return points;
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[max(0, i - 1)],
      b = points[i],
      c = points[i + 1],
      d = points[min(points.length - 1, i + 2)];
    for (let j = 0; j < n; j++) {
      const u = j / n;
      out.push(
        b.map(
          (v, k) =>
            v +
            0.5 *
              u *
              (c[k] - a[k] + u * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + u * (-a[k] + 3 * v - 3 * c[k] + d[k]))),
        ),
      );
    }
  }
  out.push(points.at(-1));
  return out;
}
module.exports = function carving(t) {
  const { rgb, tint, F } = t;
  const core = rgb(0x1e2835),
    bone = rgb(0x303c4b),
    lip = rgb(0x3a4653),
    shade = rgb(0x0c101a),
    shadow = rgb(0x080c14),
    ivory = rgb(0x525458),
    // A honed surface catches the sky in the deep eye sockets.
    honed = rgb(0x747a80),
    slate = rgb(0x263344),
    skin = rgb(0x1a212d);
  function strip(f, a, b, c, k = 1) {
    const l = a.length;
    for (let i = 0; i < l; i++) {
      const j = (i + 1) % l;
      F([a[i], a[j], b[j], b[i]], c, 'fused', k);
    }
  }
  // Fixed section planes on the heads and towers. Parallel transport on
  // horns and ribs preserves orientation as the spine turns through vertical.
  function loft(f, points, col, n = 10, steps = 2, axis = null, flutes = 0, octaves = 6) {
    const p = path(points, steps);
    let guide;
    const rings = [];
    for (let k = 0; k < p.length; k++) {
      const q = p[k],
        mid = xyz(q),
        ra = max(0.0006, q[3]),
        rb = max(0.0006, q[4] ?? q[3]);
      let u, v;
      if (axis === X) {
        u = Y;
        v = Z;
      } else if (axis === Z) {
        u = X;
        v = Y;
      } else if (axis === Y) {
        u = X;
        v = Z;
      } else {
        const tangent = unit(delta(xyz(p[min(p.length - 1, k + 1)]), xyz(p[max(k - 1, 0)])));
        const seed = guide || (abs(tangent[1]) < 0.9 ? Y : X);
        v = unit(cross(tangent, seed));
        u = unit(cross(v, tangent));
        guide = u;
      }
      const ring = [];
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n,
          r = flutes ? 1 + flutes * cos(a * octaves) : 1;
        const x = cos(a) * r * ra,
          y = sin(a) * r * rb;
        ring.push(f(mid[0] + x * u[0] + y * v[0], mid[1] + x * u[1] + y * v[1], mid[2] + x * u[2] + y * v[2]));
      }
      if (k === 0 || k === p.length - 1) F(ring, col, 'fused', 0.82);
      rings.push(ring);
    }
    // Smooth only *within* a turning. Keep the boundaries between ribs,
    // faces and the lip of an arch sharp. We retain some cutting facets.
    const normals = rings.map((row, i) =>
      row.map((v, j) => {
        const around = delta(row[(j + 1) % n], row[(j + n - 1) % n]);
        const along = delta(rings[min(rings.length - 1, i + 1)][j], rings[max(0, i - 1)][j]);
        return unit(cross(around, along));
      }),
    );
    for (let i = 1; i < rings.length; i++)
      for (let j = 0; j < n; j++) {
        const l = (j + 1) % n,
          a = rings[i - 1],
          b = rings[i],
          u = normals[i - 1],
          v = normals[i];
        F([a[j], a[l], b[l], b[j]], col, 'fused', 1, [u[j], u[l], v[l], v[j]]);
      }
  }
  function ell(f, x, y, z, a, b, c, col, n = 10, m = 6) {
    const q = [];
    for (let i = 0; i <= m; i++) {
      const h = PI * (i / m - 0.5);
      q.push([x, y, z + c * sin(h), a * cos(h), b * cos(h)]);
    }
    loft(f, q, col, n, 1, Z);
  }
  function scale(f, p, q, w, depth, col) {
    // A convex shield with a raised keel, pointed tip and a shadow at its root.
    const a = xyz(p),
      b = xyz(q),
      c = sum(mix(a, b, 0.41), depth);
    const l = sum(mix(a, b, 0.21), w),
      r = sum(mix(a, b, 0.21), w, -1);
    const i = sum(mix(a, b, 0.72), w, 0.53),
      j = sum(mix(a, b, 0.72), w, -0.53);
    const rim = [a, l, i, b, j, r].map((u) => f(...u)),
      tip = f(...c);
    for (let k = 0; k < 6; k++)
      F([rim[k], rim[(k + 1) % 6], tip], col, 'fused', k === 0 || k === 5 ? 0.55 : k < 3 ? 1.12 : 0.9);
  }
  function head(f, opts = {}) {
    const { open = 0.32, crest = 1, hound = false, detail = 2, ram = false, beak = false, tower = false } = opts;
    const fine = detail > 1,
      mid = detail > 0,
      N = fine ? 16 : mid ? 9 : 6,
      steps = fine ? 3 : mid ? 2 : 1;
    const rib = (pts, c = bone, count = N, st = steps, g = f) => loft(g, pts, c, count, st);
    const muzzle = hound ? 0.73 : beak ? 0.8 : 1;
    const snout = (x, y, z) => f(x > 1.8 ? 1.8 + (x - 1.8) * muzzle : x, y, z);
    const chin = frame([-0.79, 0, -0.56], 0, 1, -open, snout);
    // Continuous skull and brow, ending in a recurved nasal hook.
    loft(
      snout,
      [
        [-2.85, 0, 0.03, 0.69, 0.66],
        [-2.13, 0, 0.23, 1.56, 1.43],
        [-1.28, 0, 0.52, 1.77, 1.8],
        [-0.23, 0, 0.68, 1.75, 1.73],
        [0.83, 0, 0.65, 1.53, 1.49],
        [1.78, 0, 0.5, 1.2, 1.13],
        [3, 0, 0.38, 1.07, 0.88],
        [3.77, 0, 0.54, 1.15, 0.88],
        [4.23, 0, 0.56, 0.99, 0.93],
        [4.66, 0, 0.26, 0.7, 0.76],
        [4.99, 0, -0.16, 0.41, 0.58],
        [5.16, 0, -0.84, 0.018, 0.018],
      ],
      core,
      N,
      steps,
      X,
    );
    loft(
      chin,
      [
        [-0.55, 0, 0.01, 0.64, 0.65],
        [0.27, 0, -0.14, 1.32, 0.83],
        [1.11, 0, -0.37, 1.25, 0.84],
        [2.09, 0, -0.48, 0.99, 0.61],
        [3.98, 0, -0.34, 0.83, 0.44],
        [4.97, 0, -0.25, 0.72, 0.44],
        [5.28, 0, 0.05, 0.51, 0.51],
        [5.46, 0, 0.53, 0.06, 0.03],
      ],
      slate,
      N,
      steps,
      X,
    );
    // Recesses in the mouth remain in shadow even in the upward firelight.
    if (mid) {
      loft(
        snout,
        [
          [-0.2, 0, -0.34, 1.01, 0.32],
          [0.96, 0, -0.68, 1.19, 0.25],
          [2.81, 0, -0.5, 0.87, 0.13],
          [4.52, 0, -0.28, 0.6, 0.18],
        ],
        shadow,
        9,
        2,
        X,
      );
      loft(
        chin,
        [
          [0.5, 0, 0.1, 1.09, 0.17],
          [2.2, 0, -0.15, 0.87, 0.16],
          [4.4, 0, -0.14, 0.65, 0.16],
          [5.29, 0, 0.14, 0.29, 0.12],
        ],
        shadow,
        9,
        2,
        X,
      );
    }
    for (const s of sides) {
      const g = (x, y, z) => snout(x, y * s, z),
        h = (x, y, z) => chin(x, y * s, z);
      const line = (pts, c = bone, n = fine ? 9 : mid ? 6 : 4, coords = g) => loft(coords, pts, c, n, steps);
      // Cheek arch and two ridges taper into the neck.
      line(
        [
          [-3.61, 1.67, -0.56, 0.017],
          [-1.65, 1.47, 0.38, 0.48],
          [-0.29, 1.52, 0.23, 0.47],
          [1.27, 1.17, 0.23, 0.27],
          [3.42, 0.97, 0.15, 0.13],
          [4.52, 0.6, 0.09, 0.028],
        ],
        slate,
      );
      line(
        [
          [-3.87, 1.97, 2.77, 0.018],
          [-2.22, 1.54, 2.07, 0.28],
          [-0.68, 1.51, 1.92, 0.51],
          [0.48, 1.42, 1.77, 0.44],
          [1.61, 1.08, 1.16, 0.13],
          [2.41, 0.84, 0.83, 0.02],
        ],
        bone,
      );
      if (mid) {
        line(
          [
            [-1.11, 1.33, -0.74, 0.22],
            [0.16, 1.29, -0.65, 0.24],
            [1.31, 1.12, -0.49, 0.18],
            [2.91, 0.88, -0.36, 0.13],
            [4.38, 0.66, -0.16, 0.21],
            [4.98, 0.32, -0.63, 0.02],
          ],
          bone,
        );
        line(
          [
            [-0.17, 0.84, -0.3, 0.16],
            [0.73, 1.19, -0.46, 0.22],
            [2.34, 0.91, -0.71, 0.13],
            [4.65, 0.72, -0.45, 0.16],
            [5.33, 0.23, 0.04, 0.05],
          ],
          bone,
          7,
          h,
        );
        const fins = [];
        for (let j = 0; j < (fine ? 4 : 2); j++) {
          const u = j * (fine ? 0.68 : 1.04);
          const fin = [
            [-0.56 - u * 0.6, 1.71 - 0.1 * u, 1.48 - 0.68 * u, 0.074],
            [-1.37 - u * 0.6, 1.84 - 0.04 * u, 1.01 - 0.7 * u, 0.31],
            [-2.22 - u * 0.65, 2.04, 0.97 - 0.73 * u, 0.21],
            [-3.4 - 0.92 * u, 2.11 + 0.12 * u, 1.36 - u * 0.93, 0.009],
          ];
          line(fin, j % 2 ? slate : bone);
          fins.push(fin);
        }
        if (tower && fine) {
          // The Sea Dragon's gills form one scalloped fan. On the
          // Windwyrm the spurs are forked and cut free of the throat.
          for (let j = 1; j < fins.length; j++) {
            if (open < 0.2) {
              const lo = fins[j - 1],
                hi = fins[j],
                gill = (u, v) => {
                  const root = mix(lo[1], hi[1], u),
                    tip = mix(lo[3], hi[3], u);
                  const r = mix(root, tip, v * (1 - 0.23 * sin(PI * u)));
                  return [r[0], r[1] + 0.045 + 0.108 * sin(v * PI) - 0.12 * sin(PI * u), r[2]];
                };
              for (let i = 0; i < 9; i++) {
                const a = i / 9,
                  b = (i + 1) / 9;
                for (let k = 0; k < 4; k++) {
                  const v = k / 4,
                    w = (k + 1) / 4;
                  F(
                    [gill(a, v), gill(b, v), gill(b, w), gill(a, w)].map((a) => g(...a)),
                    k === 3 ? bone : slate,
                    'fused',
                    0.87,
                  );
                }
              }
              line(
                Array.from({ length: 10 }, (_, i) => [...gill(i / 9, 1), 0.019 + 0.026 * sin((PI * i) / 9)]),
                lip,
                6,
              );
            } else {
              const [x, y, z] = mix(fins[j][2], fins[j][3], 0.47);
              line(
                [
                  [x + 0.32, y, z - 0.11, 0.118],
                  [x - 0.03, y + 0.12, z + 0.03, 0.146],
                  [x - 0.51, y + 0.33, z + 0.42, 0.013],
                ],
                lip,
                8,
              );
            }
          }
          for (let j = 0; j < 4; j++) {
            const u = j / 4;
            line(
              [
                [0.58 - u * 1.72, 1.56, 1.76 + 0.22 * u, 0.111],
                [0.13 - u * 1.74, 1.7, 1.94 + 0.23 * u, 0.167],
                [-0.43 - u * 1.81, 1.86, 2.36 + 0.44 * u, 0.013],
              ],
              j % 2 ? slate : lip,
              7,
            );
          }
        }
        ell(g, 0.32, 1.57, 1.06, 0.87, 0.19, 0.54, shadow, N);
        ell(g, 0.46, 1.722, 1.09, 0.331, 0.13, 0.186, fine ? honed : slate, fine ? 24 : N, fine ? 14 : 6);
        if (fine) {
          ell(g, 0.56, 1.849, 1.09, 0.053, 0.019, 0.16, shadow, 9);
          if (tower) {
            // A small polished bevel under the heavier outer brow.
            line(
              [
                [-0.38, 1.748, 1.09, 0.012],
                [0.07, 1.831, 1.29, 0.061],
                [0.49, 1.848, 1.31, 0.06],
                [0.94, 1.767, 1.13, 0.062],
                [1.16, 1.59, 1.1, 0.014],
              ],
              lip,
              8,
            );
            line(
              [
                [-0.18, 1.72, 0.922, 0.018],
                [0.37, 1.787, 0.812, 0.067],
                [0.76, 1.752, 0.87, 0.084],
                [1.03, 1.57, 1.11, 0.019],
              ],
              bone,
              8,
            );
            for (let i = 0; i < 4; i++) {
              const u = i * 0.36;
              scale(
                g,
                [2.65 - u, 1.08 + 0.14 * u, 0.81 + 0.13 * u],
                [2.12 - u, 1.16 + 0.2 * u, 0.56 + 0.064 * u],
                [0.1, 0.022, -0.138],
                [0.015, 0.14, 0.08],
                i % 2 ? bone : slate,
              );
            }
          }
          line(
            [
              [-0.82, 1.63, 0.89, 0.014],
              [-0.32, 1.79, 0.61, 0.094],
              [0.44, 1.77, 0.62, 0.129],
              [1.36, 1.35, 1.12, 0.066],
            ],
            bone,
          );
          line(
            [
              [-1.96, 1.51, 2.37, 0.01],
              [-0.58, 1.91, 1.89, 0.141],
              [0.66, 1.78, 1.47, 0.16],
              [1.3, 1.36, 1.16, 0.028],
            ],
            lip,
          );
          for (let k = 0; k < 5; k++)
            scale(
              g,
              [2.42 - 0.71 * k, 1.16 + 0.2 * k, 0.54],
              [1.52 - 0.82 * k, 1.16 + 0.26 * k, 0.22],
              [0, 0, 0.28],
              [0, 0.17, 0.04],
              bone,
            );
        }
        ell(g, 3.98, 1.02, 0.76, 0.383, 0.18, 0.27, shade, N);
        line(
          [
            [3.28, 1.04, 0.97, 0.02],
            [3.85, 1.17, 1.03, 0.13],
            [4.16, 1.16, 0.98, 0.14],
            [4.35, 0.93, 0.62, 0.09],
          ],
          lip,
        );
        if (!hound)
          line(
            [
              [3.84, 0.26, 1.03, 0.38],
              [4.23, 0.29, 1.46, 0.21],
              [4.43, 0.28, 1.89, 0.009],
            ],
            bone,
          );
      }
      // Upper and lower fangs alternate. The hooks at the end turn back in.
      const m = fine ? 9 : mid ? 6 : 4;
      for (let j = 0; j < m; j++) {
        const u = j / (m - 1),
          a = 0.69 + u * 3.48,
          b = 1.84 + u * 3.17;
        const L = (0.32 + (j % 2 ? 0.13 : 0) + 0.16 * u + (j === m - 2 ? 0.41 : 0)) * (open < 0.21 ? 0.64 : 1);
        const A = -0.55 + 0.33 * u,
          B = -0.27 + 0.29 * u;
        const w = (fine ? 0.139 : mid ? 0.185 : 0.23) * (j === m - 2 ? 1.22 : 1);
        const v = 0.93 - 0.275 * u;
        loft(
          g,
          [
            [a, v, A, w],
            [a - 0.02, v + 0.02, A - L * 0.58, w * 0.58],
            [a - 0.12, v, A - L, 0.006],
          ],
          ivory,
          fine ? 7 : 4,
          1,
          Z,
        );
        if (mid || j % 2 === 1)
          loft(
            h,
            [
              [b, v - 0.13, B, w * 0.79],
              [b - 0.11, v - 0.136, B + L * 0.71, 0.006],
            ],
            lip,
            fine ? 7 : 4,
            1,
            Z,
          );
      }
      if (hound) {
        loft(
          g,
          [
            [-1.42, 1.08, 1, 0.62],
            [-1.85, 1.36, 2.19, 0.63],
            [-2.83, 1.72, 3.24, 0.05],
          ],
          bone,
          N,
          steps,
        );
      } else if (ram) {
        line(
          [
            [-0.82, 1.21, 1.78, 0.53],
            [-1.72, 2.31, 2.43, 0.57],
            [-2.44, 3.13, 1.98, 0.43],
            [-2.21, 3.46, 0.47, 0.32],
            [-0.94, 3.43, 0.24, 0.14],
            [-0.66, 3.22, 0.95, 0.012],
          ],
          lip,
        );
      } else {
        const horn = [
          [-0.62, 0.97, 1.64, 0.62],
          [-1.58, 1.34, 2.24, 0.52],
          [-2.62, 1.68, 2.57, 0.356],
          [-3.88, 2.04, 2.88 + 0.56 * crest, 0.213],
          [-4.67, 2.24, 2.89 + 1.36 * crest, 0.112],
          [-5.12, 2.34, 2.87 + 2.35 * crest, 0.002],
        ];
        line(horn, lip);
        if (fine) {
          const arc = path(horn, 6);
          for (let j = 2; j < 21; j += 2) {
            const m = arc[j];
            loft(g, [arc[j - 1], [...xyz(m), m[3] * 1.17], mix(m, arc[j + 1], 0.35)], bone, 9, 1);
          }
        }
      }
    }
    if (!hound) {
      for (let j = 0; j < (mid ? 5 : 3); j++) {
        const a = 1.1 - 0.91 * j,
          h = 1.82 + 0.36 * sin(j * 0.95) - max(0, j - 2) * 0.35;
        rib(
          [
            [a, 0, h - 0.4, 0.46],
            [a - 0.49, 0, h + 0.37, 0.24],
            [a - 1.48, 0, h + 0.87 - 0.04 * j, 0.004],
          ],
          bone,
          7,
        );
      }
    }
    if (mid)
      rib(
        [
          [0.37, 0, -0.61, 0.38],
          [0.13, 0, -1.23, 0.28],
          [-0.06, 0, -1.95, 0.016],
        ],
        slate,
        8,
        2,
        chin,
      );
  }
  // A lancet with a deep reveal. The mapper follows the tilt and curvature
  // of the surface as the wall narrows into a throat.
  function lancet(p, w, h, lit = 0, detail = true, gate = false, flushSill = false) {
    const outline = (k, d) => {
      const x = w * k * 0.5,
        l = flushSill ? 1 : 1 - (k - 1) * 0.21;
      return [
        [-x, h * (1 - l)],
        [x, h * (1 - l)],
        [x, h * 0.62],
        [x * 0.86, h * (0.78 + (k - 1) * 0.06)],
        [x * 0.48, h * (0.91 + (k - 1) * 0.14)],
        [0, h * (1 + (k - 1) * 0.21)],
        [-x * 0.48, h * (0.91 + (k - 1) * 0.14)],
        [-x * 0.86, h * (0.78 + (k - 1) * 0.06)],
        [-x, h * 0.62],
      ].map(([u, v]) => p(u, v, d));
    };
    const heat = lit > 0 ? mix([193, 71, 24], [255, 205, 127], lit) : shadow;
    F(outline(1, 0.045), heat, lit ? 'fire' : 'fused', lit ? 0.88 : 1);
    strip(p, outline(1, 0.043), outline(1.13, 0.29 * w), skin, 0.81);
    strip(p, outline(1.13, 0.29 * w), outline(1.22, 0.31 * w), bone);
    strip(p, outline(1.22, 0.31 * w), outline(1.39, 0.18 * w), slate);
    strip(p, outline(1.39, 0.18 * w), outline(1.52, -0.09), core);
    if (detail) {
      const rail = (u, v, a, b, r = 0.04, d = 0.108) =>
        t.link(p(w * u, h * v, w * d), p(w * a, h * b, w * d), w * r, shade, 'fused');
      rail(0, 0, 0, 0.96, 0.095);
      if (gate) {
        for (let j = 1; j <= 6; j++) {
          const u = j / 14;
          for (const s of sides) rail(u * s, 0.01, u * s, 0.93 - u * 0.52, 0.028);
        }
        for (let i = 0; i < 5; i++) rail(-0.46, i * 0.14 + 0.06, 0.46, i * 0.14 + 0.06, 0.04, 0.16);
      } else {
        rail(-0.49, 0.62, 0.49, 0.62, 0.066);
        for (const s of sides) {
          rail(0, 0.66, s * 0.26, 0.81, 0.053);
          rail(s * 0.26, 0.81, s * 0.46, 0.64, 0.053);
        }
      }
    }
    if (lit) {
      const m = p(0, h * 0.45, 0.37 * w);
      t.glow(...m, h * 1.12, 0.088 + 0.23 * lit);
      t.pool(...m, h * 1.25, lit * 0.26);
    }
  }
  function serpent(origin, yaw, level, k, opts = {}) {
    // Raised tower or projecting buttress. The lit chambers are cut into
    // the same tapering sections as the throat and the flared foundation.
    const { open = 0.32, pitch = 0, crest = 1, hound = false, ram = false, detail = 2, lights = false } = opts;
    const f = frame(origin, yaw, k);
    const length = (origin[2] - level) / k,
      tall = length > 12,
      big = !!lights;
    const size = opts.base ?? (big ? 6.2 : 3.37),
      c = big ? size * 0.72 : 2.31;
    const N = detail > 1 ? 48 : 24;
    const rack = [
      [-3.8, 0, -length - 1.6, size * 1.24, size * 1.12],
      [-3.72, 0, -length * 0.77, size * 0.91, size * 0.86],
      [-3.43, 0, -length * 0.55, c, c * 0.91],
      [-3.14, 0, -length * 0.37, c * 0.91, c * 0.86],
      [-2.65, 0, -length * 0.23, 2.1, 1.96],
      [-1.87, 0, -length * 0.108, 1.83, 1.76],
      [-1.42, 0, -0.55, 1.64, 1.53],
      [-1.23, 0, 0.66, 1.48, 1.33],
    ];
    const rings = path(rack, 6);
    loft(f, rings, core, N, 1, Z);
    function surface(a, u, d = 0) {
      const j = max(0, min(rings.length - 1.001, u));
      const [x, y, z, rx, ry] = mix(rings[floor(j)], rings[floor(j) + 1], j % 1);
      return [x + cos(a) * (rx + d), y + sin(a) * (ry + d), z];
    }
    const ribs = big ? 14 : 10;
    for (let i = 0; i < ribs; i++) {
      const a = (tau * (i + 0.5)) / ribs;
      const sample = (j, offset = 0) => {
        const u = j / 35;
        const radius = (0.071 + 0.12 * (1 - u)) * (i % 2 ? 0.83 : 1);
        return [...surface(a + offset + 0.22 * sin(u * PI) * sin(a), j, 0.018), radius];
      };
      const curve = (d, m) =>
        Array.from({ length: 13 }, (_, j) => {
          const line = sample(j * 2.96, d);
          line[3] *= m;
          return line;
        });
      if (big) {
        // The narrow ridges of the throat grow into the buttresses
        // between the lancets. Roll off the raised section toward both
        // ends so it enters the wall without an applied band or collar.
        const root = (sweep, thickness) =>
          Array.from({ length: 28 }, (_, k) => {
            const j = 3 + 1.08 * k, u = k / 27;
            const fall = sin(PI * u) ** 1.35;
            const angle = a + 0.22 * sin((j * PI) / 35) * sin(a) + 0.055 * sweep * fall;
            const spread = 0.087 + 0.18 * fall;
            return [
              ...surface(angle, j, -0.07 + (sweep ? 0.117 : 0.075) * fall),
              0.008 + spread * thickness * fall,
            ];
          });
        loft(f, root(0, 1.19), slate, 12, 2);
        for (const side of sides) loft(f, root(side, 0.42), bone, 8, 2);
      }
      loft(f, curve(0, 1.2), bone, 8, 2);
      if (detail === 2) for (const d of sides) loft(f, curve(d * 0.067, 0.44), slate, 6, 2);
      if (lights) {
        for (const j of [7, 14, 20]) {
          const p = (u, v, d) => {
            const t = j + (v * (j === 20 ? 1.55 : 1.04)) / k;
            const angle = a - PI / ribs + u / (k * (j === 20 ? 3.7 : 4.34));
            return f(
              ...surface(angle + 0.22 * sin((t * PI) / 35) * sin(angle), t, (d + (j === 20 ? 0.49 : 0.19)) / k),
            );
          };
          const on = (i * 17 + j * 11 + (yaw > 1 ? 1 : 3)) % 11;
          const show = yaw > 1 ? i === 5 || i === 3 : i === 12 || i === 10;
          lancet(
            p,
            j === 20 ? 1.09 : 1.17,
            j === 20 ? 3.5 : 4.85,
            j === 14 && show ? 0.75 : j === 7 && on < 4 ? 0.27 + on * 0.16 : 0,
          );
        }
      }
    }
    // Raised gular plates and leaf-like overlapping scales down the flanks.
    if (detail > 0) {
      for (let j = 0; j < 10; j++) {
        const v = 32 - j * 1.51;
        const band = [];
        for (let i = 0; i <= 12; i++) {
          const u = i / 6 - 1;
          band.push([...surface(u * 1.04, v + abs(u) * 1.24, 0.088), 0.099 - 0.033 * abs(u)]);
        }
        loft(f, band, j % 2 ? bone : slate, 6, 1);
        for (const side of sides)
          for (let h = 0; h < 4; h++) {
            const a = (1.03 + h * 0.39) * side;
            const aa = surface(a, v + 0.31 * (h % 2), 0.11),
              bb = surface(a + 0.2 * side, v - 1.86, 0.13);
            scale(
              f,
              aa,
              bb,
              [-0.39 * sin(a), 0.39 * cos(a), 0.03],
              [0.17 * cos(a), 0.17 * sin(a), 0],
              (h + j) % 2 ? slate : bone,
            );
          }
      }
    }
    for (let j = 0; j < 10; j++) {
      const u = 32 - 2.37 * j,
        m = 1.42 - 0.062 * j;
      const [x, y, z] = surface(PI, u);
      loft(
        f,
        [
          [x + 0.18, y, z - 0.32, 0.38],
          [x - 0.41, y, z, 0.35],
          [x - m * 0.77, y, z + 0.12, 0.14],
          [x - m, y, z + 0.51, 0.01],
        ],
        slate,
        7,
        2,
      );
    }
    head(frame([0, 0, 0], 0, 1, pitch, f), { open, crest, hound, ram, detail, tower: big });
  }
  // A hound has a short broad muzzle, stop, raised chops and pinned ears.
  // This profile is deliberately separate from the long beak of the wyvern.
  function hellhound(f) {
    const line = (q, c = slate) => loft(f, q, c, 15, 4);
    const hump = [
      [-3.61, 0, -0.64, 1.66, 2.1],
      [-2.26, 0, 0.62, 2.36, 2.72],
      [-0.81, 0, 0.68, 2.59, 2.74],
      [0.52, 0, 0.46, 2.06, 2.42],
      [1.49, 0, 0.47, 1.54, 1.17],
      [2.65, 0, 0.5, 1.67, 1.05],
      [3.62, 0, 0.48, 1.33, 0.81],
      [3.91, 0, 0.58, 0.67, 0.46],
    ];
    loft(f, hump, slate, 28, 5, X);
    const jaw = frame([-0.78, 0, -1.34], 0, 1, -0.28, f);
    loft(
      jaw,
      [
        [-0.87, 0, 0.31, 1.42, 1.25],
        [0.47, 0, 0.15, 1.67, 1.24],
        [1.47, 0, 0.27, 1.52, 0.83],
        [3.36, 0, 0.13, 1.1, 0.69],
        [4.13, 0, 0.38, 0.91, 0.68],
        [4.54, 0, 0.73, 0.02, 0.034],
      ],
      core,
      23,
      5,
      X,
    );
    ell(f, 3.54, 0, 1.04, 0.83, 1.39, 0.89, shade, 24, 14);
    loft(
      f,
      [
        [0.85, 0, -0.63, 1.52, 0.48],
        [1.35, 0, -0.43, 1.31, 0.28],
        [2.68, 0, -0.52, 1.32, 0.37],
        [3.78, 0, -0.43, 0.67, 0.11],
      ],
      shadow,
      19,
      3,
      X,
    );
    for (const s of sides) {
      const p = (x, y, z) => f(x, s * y, z),
        jawP = (x, y, z) => jaw(x, s * y, z);
      const rib = (q, c = slate) => loft(p, q, c, 12, 4);
      ell(p, 4.14, 0.63, 1.07, 0.227, 0.374, 0.27, shadow, 13, 9);
      rib([
        [3.47, 1.25, 1.34, 0.097],
        [3.97, 0.91, 1.54, 0.135],
        [4.24, 0.6, 1.22, 0.14],
        [4.11, 0.26, 0.88, 0.13],
      ]);
      // Broad paired upper lips with a deep fold below the muzzle.
      loft(
        p,
        [
          [0.61, 1.25, 0.04, 0.62, 0.92],
          [1.21, 1.25, 0.13, 0.69, 0.86],
          [2.63, 1.16, 0.19, 0.81, 0.76],
          [3.66, 0.77, 0.32, 0.73, 0.64],
          [4.21, 0.26, 0.23, 0.17, 0.22],
        ],
        bone,
        18,
        3,
        X,
      );
      rib(
        [
          [-0.17, 1.34, -1.41, 0.84],
          [0.46, 1.66, -1.07, 0.49],
          [0.99, 1.82, -0.36, 0.29],
          [2.86, 1.75, -0.21, 0.16],
          [3.77, 1.18, 0.062, 0.1],
        ],
        bone,
      );
      // Wrinkled bridge of the nose, shadowed stone eye and sharp rider over it.
      for (let j = 0; j < 3; j++) {
        const x = 1.14 + 0.48 * j;
        rib(
          [
            [x - 0.23, 1.68, 0.22, 0.031],
            [x + 0.09, 1.62, 1.02, 0.16],
            [x + 0.17, 0.96, 1.51, 0.19],
            [x + 0.26, 0, 1.72, 0.143],
          ],
          j % 2 ? bone : slate,
        );
      }
      ell(p, 0.56, 1.85, 1.32, 0.79, 0.37, 0.58, shade, 18, 9);
      ell(p, 0.78, 2.09, 1.28, 0.43, 0.22, 0.34, honed, 24, 16);
      ell(p, 0.92, 2.255, 1.27, 0.193, 0.054, 0.21, skin, 11, 7);
      rib(
        [
          [-1.42, 2.19, 2.42, 0.064],
          [-0.43, 2.24, 2.14, 0.51],
          [0.37, 2.17, 1.85, 0.44],
          [1.16, 1.95, 1.51, 0.24],
          [1.37, 1.69, 1.28, 0.058],
        ],
        bone,
      );
      rib(
        [
          [-1.04, 2.38, 1.11, 0.048],
          [0.04, 2.35, 0.88, 0.29],
          [0.71, 2.19, 0.79, 0.18],
          [1.26, 1.78, 1.19, 0.051],
        ],
        slate,
      );
      // Pinna and carved inner fold.
      loft(
        p,
        [
          [-1.58, 1.64, 1.61, 1.74, 1.05],
          [-1.54, 1.81, 2.92, 1.14, 0.92],
          [-1.86, 2.18, 4.16, 0.72, 0.48],
          [-2.27, 2.56, 5.83, 0.051, 0.035],
        ],
        slate,
        14,
        4,
        Z,
      );
      rib(
        [
          [-0.53, 1.91, 2.68, 0.17],
          [-1.28, 2.42, 3.64, 0.34],
          [-2.23, 2.58, 5.62, 0.023],
        ],
        shade,
      );
      rib(
        [
          [-0.47, 1.74, 2.64, 0.16],
          [-1.26, 2.09, 3.96, 0.21],
          [-2.23, 2.41, 5.68, 0.037],
        ],
        bone,
      );
      for (let j = 0; j < 7; j++) {
        const z = 2.61 - j * 0.696;
        const x = -1.24 - 0.6 * cos(0.67 * j);
        for (let u = 0; u < 2; u++) {
          const l = u * 1.52;
          const fall = sin(0.86 * j) * 0.6 - 0.99 - j * 0.14;
          const lip = [x + 1.79 - l, 1.9, z],
            tip = [x - 1.6 - l + 0.33 * cos(j * 2.7), 2.52 + 0.64 * u, z + fall];
          const h = mix(lip, tip, 0.43);
          h[1] += 1.03 + 0.34 * u;
          const k = mix(h, tip, 0.46);
          k[1] += 0.22;
          const lipColour = bone;
          loft(
            p,
            [
              [...tip, 0.011, 0.021],
              [...k, 0.32, 0.49],
              [...h, 0.43, 0.52],
              [...lip, 0.31, 0.16],
            ],
            j % 2 ? bone : slate,
            12,
            4,
            X,
          );
          for (const sign of [-1, 0, 1]) {
            rib(
              [
                [...tip, 0.006],
                [k[0], k[1] + 0.28, k[2] + sign * 0.24, 0.046],
                [h[0], h[1] + 0.356, h[2] + 0.26 * sign, 0.072],
                [...lip, 0.046],
              ],
              sign ? slate : lipColour,
            );
          }
        }
      }
      // Individual canines at different positions in the upper and lower arcades.
      for (let j = 0; j < 8; j++) {
        const big = j === 5;
        let x = 1.22 + j * 0.347,
          y = 1.51 - 0.73 * (j / 7) ** 3,
          w = big ? 0.27 : 0.154,
          h = big ? 1.57 : j === 4 ? 0.72 : 0.49;
        loft(
          p,
          [
            [x, y, -0.17, w],
            [x + 0.06, y, -0.39, w],
            [x + 0.032, y, -0.46 - h * 0.51, w * 0.61],
            [x - 0.15, y, -0.37 - h, 0.016],
          ],
          ivory,
          11,
          3,
        );
        x += 0.82;
        y -= 0.27;
        w = j === 6 ? 0.21 : 0.137;
        h = j === 6 ? 1.32 : 0.55;
        loft(
          jawP,
          [
            [x, y, 0.41, w],
            [x, y, 0.85, w * 0.83],
            [x - 0.31, y, 0.7 + h, 0.016],
          ],
          lip,
          11,
          3,
        );
      }
    }
    for (let j = 0; j < 4; j++)
      line(
        [
          [2.79, 0.48 - j * 0.31, -0.34, 0.23],
          [3.59, 0.48 - j * 0.31, -0.72, 0.14],
          [3.57, 0.48 - j * 0.31, -0.99, 0.034],
        ],
        lip,
      );
  }
  function grotesque(p, yaw, height, type = 0, detail = 0) {
    // Projecting crouched corbels, alternating beasts and silhouettes.
    const f = frame(p, yaw, height / 4.5);
    const wyvern = type % 3 === 0,
      hound = type % 3 === 1;
    const n = detail ? 13 : 7;
    const limb = (q, c = slate) => loft(f, q, c, detail ? 9 : 5, detail ? 3 : 1);
    loft(
      f,
      [
        [-0.2, 0, -1.34, 0.95, 0.82],
        [-0.12, 0, 0.24, 1.13, 1.23],
        [-0.41, 0, 1.46, 1.23, 1.02],
        [-0.03, 0, 2.37, 0.91, 0.72],
        [0.58, 0, 3.04, 0.82, 0.69],
      ],
      core,
      n,
      2,
      Z,
    );
    for (const s of sides) {
      const side = (x, y, z) => f(x, s * y, z);
      limb(
        [
          [-0.21, 0.69 * s, 2.13, 0.49],
          [0.14, 1.24 * s, 1.65, 0.43],
          [1.16, 1.16 * s, 0.65, 0.27],
          [1.53, 0.91 * s, 0.24, 0.31],
        ],
        bone,
      );
      ell(side, -0.18, 0.88, 1.08, 0.94, 0.67, 0.95, slate, n, 4);
      for (let k = 0; k < 3; k++) {
        const y = 0.66 + 0.25 * k;
        const x = 1.5 - (k === 1 ? 0 : 0.19);
        loft(
          side,
          [
            [x - 0.24, y, 0.46, 0.21],
            [x + 0.26, y, 0.19, 0.19],
            [x + 0.33, y, -0.04, 0.13],
            [x + 0.18, y, -0.4, 0.009],
          ],
          lip,
          6,
          detail ? 3 : 1,
        );
      }
      if (!hound) {
        // Crouched folding wings. Their wrists curl above the shoulders.
        const root = [0.44, 0.95, 1.86];
        if (detail === 2) {
          const elbow = [-0.33, 1.28, 3.38],
            peak = [-1.67, 1.75, 4.24];
          const hand = (x, y, z) => side(x, y, z);
          const rays = [
            [-2.35, 1.93, 4.93],
            [-2.93, 2.06, 3.17],
            [-2.78, 1.67, 1.36],
            [-2.19, 1.42, 0.026],
            [-1.42, 1.09, -0.46],
          ];
          const path2 = (a, b, c, u) => mix(mix(a, b, u), mix(b, c, u), u);
          const sweep = (a, b, c, r, q, col) =>
            loft(
              hand,
              Array.from({ length: 14 }, (_, j) => {
                const u = j / 13;
                return [...path2(a, b, c, u), r * (1 - u) + q * u];
              }),
              col,
              11,
              1,
            );
          const finger = (j, u) => {
            const pre = mix(elbow, rays[j], 0.46);
            pre[1] += 0.17;
            pre[2] += 0.31;
            return path2(elbow, pre, rays[j], u);
          };
          for (let j = 0; j < 4; j++) {
            const web = (u, v) => {
              const q = mix(finger(j, u), finger(j + 1, u), v);
              q[0] += 0.44 * sin(v * PI) * u * u;
              q[1] -= 0.147 * sin(v * PI) * sin(u * PI);
              return hand(...q);
            };
            for (let i = 0; i < 12; i++)
              for (let m = 0; m < 8; m++) {
                const a = i / 12,
                  b = m / 8,
                  c = (i + 1) / 12,
                  d = (m + 1) / 8;
                F([web(a, b), web(c, b), web(c, d), web(a, d)], core, 'fused');
              }
            for (let i = 0; i < 3; i++) {
              const v = (i + 1) / 4;
              loft(
                id,
                Array.from({ length: 12 }, (_, i) => [...web(i / 11, v), 0.031 - (0.021 * i) / 11]),
                slate,
                6,
                1,
              );
            }
          }
          sweep(root, [-0.29, 1.3, 2.71], elbow, 0.37, 0.22, bone);
          sweep(elbow, peak, rays[0], 0.22, 0.005, bone);
          for (let i = 0; i <= 4; i++)
            loft(
              hand,
              Array.from({ length: 15 }, (_, j) => [...finger(i, j / 14), 0.211 - (0.205 * j) / 14]),
              bone,
              10,
              1,
            );
          sweep(elbow, [0.19, 1.08, 3.74], [0.11, 1.15, 4.07], 0.18, 0.007, lip);
          for (let j = 0; j < 9; j++) {
            const a = j * 0.115;
            const point = path2(root, [-0.29, 1.3, 2.71], elbow, a);
            scale(
              hand,
              sum(point, [0.19, 0.18, 0.082]),
              sum(point, [-0.36, 0.41, -0.38]),
              [0.158, 0.02, -0.16],
              [0.09, 0.22, 0.036],
              bone,
            );
          }
        } else {
          const outer = [
            [-0.78, 0.41, 2.11],
            [-1.05, 1.02, 3.33],
            [-1.55, 1.58, 4.23],
            [-2.22, 1.82, 4.68],
            [-1.99, 1.74, 3.41],
            [-2.54, 1.27, 1.75],
            [-2.16, 1.04, 0.86],
            [-2.29, 0.87, -0.11],
          ];
          const hinge = side(0.51, 0.91, 1.82);
          const edge = outer.map((v, k) => [...v, k === 3 ? 0.016 : 0.142]);
          loft(side, edge, bone, 6, detail ? 3 : 1);
          for (let j = 1; j < outer.length; j++) {
            F([hinge, side(...outer[j]), side(...outer[j - 1])], j % 2 ? core : slate, 'fused');
            if (j % 2 === 1) t.link(hinge, side(...outer[j]), 0.15, bone, 'fused');
          }
        }
      }
    }
    const k = detail ? 0.498 : 0.47;
    const g = frame([1.13, 0, 2.99], 0, k, 0.098 * ((type % 5) - 2), f);
    if (hound && detail === 2) {
      hellhound(frame([1.13, 0, 2.99], 0, 0.446, 0.14, f));
    } else if (detail) {
      head(g, {
        open: 0.18 + 0.174 * (type % 4),
        hound,
        ram: type % 3 === 2,
        beak: type % 4 === 0,
        crest: 1.15,
        detail: detail === 2 ? 2 : 1,
      });
    } else {
      // A reduced section count keeps the hundreds of small merlons economical.
      const z = 0.31 * (type % 4);
      loft(
        g,
        [
          [-2, 0, 0, 1.1, 1.2],
          [0, 0, 0.63, 2.08, 1.86],
          [2.5, 0, 0.21, 1.45, 0.82],
          [4.3, 0, 0.25, 1.07, 1.04],
          [5, 0, -0.88, 0.16, 0.11],
        ],
        bone,
        6,
        1,
        X,
      );
      loft(
        g,
        [
          [-1.76, 0, -0.47, 1.24, 1.13],
          [1.14, 0, -1.56, 1.12, 0.64],
          [4.38, 0, -1.39 - z, 0.49, 0.42],
        ],
        core,
        5,
        1,
        X,
      );
      for (const s of sides) {
        loft(
          g,
          [
            [1.31, 1.04 * s, 1.14, 0.42],
            [-0.57, 1.54 * s, 2.01, 0.71],
            [-2.7, 2.42 * s, 2.76, 0.49],
            [-3.2, 3.04 * s, hound ? 3.12 : 4.49, 0.012],
          ],
          lip,
          5,
          1,
        );
        loft(
          g,
          [
            [3, 0.8 * s, 0.2, 0.29],
            [2.7, 0.7 * s, -1.36, 0.018],
          ],
          ivory,
          4,
          1,
        );
      }
    }
  }
  return {
    frame,
    loft,
    ell,
    scale,
    path,
    serpent,
    grotesque,
    head,
    lancet,
    strip,
    mix,
    sum,
    delta,
    unit,
    axes: { X, Y, Z },
    stone: { core, bone, lip, slate, shade, shadow, skin, ivory, honed },
  };
};

// Fast software proofs and metadata for the full GPU bake in trailer/panorama.py.
// Metres, x east, y north, z up. The observer stands at (0, 0, eye).
// Each output column is a vertical plane through the eye. Intersect that
// plane with a triangle, then sweep the resulting segment in elevation.
// This covers 360° including north and the nadir with no straight-line
// approximation to a projected edge and no joins between cubemap faces.
'use strict';
const fs = require('node:fs'),
  path = require('node:path');
const sharp = require('sharp');
const { abs, cos, sin, PI, floor, min, max, sqrt, pow, atan2, hypot, ceil, exp } = Math;
const TAU = 2 * PI,
  R = PI / 180,
  clamp = (x) => max(0, min(1, x)),
  lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const tint = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
function hash(x) {
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
}
function noise(x, y) {
  let a = floor(x),
    b = floor(y);
  x -= a;
  y -= b;
  const p = a + b * 52849,
    t = x * x * (3 - 2 * x);
  return lerp(lerp(hash(p), hash(p + 1), t), lerp(hash(p + 52849), hash(p + 52850), t), y * y * (3 - 2 * y));
}
function fb(x, y) {
  return (
    0.5 * noise(x, y) +
    0.26 * noise(2.07 * x, 2.1 * y + 49) +
    0.15 * noise(x * 4.4 - 200, y * 4.35) +
    0.09 * noise(x * 9, y * 8.92)
  );
}
const materials = [
  'matte',
  'stone',
  'roof',
  'gold',
  'ice',
  'snow',
  'land',
  'water',
  'wood',
  'leaf',
  'sand',
  'earth',
  'street',
  'fire',
  'cloth',
  'slate',
  'tile',
  'marble',
  'ash',
  'fused',
  'glass',
  'polished',
  'painted',
  'bough',
];
const mat = Object.fromEntries(materials.map((key, i) => [key, i + 1]));
function painter(opt, width) {
  const W = width,
    H = (W * 3) / 8,
    sky = H / 3,
    S = W / TAU,
    N = W * H,
    eye = opt.eye;
  let salt = opt.seed;
  const rnd = (a = 0, b = 1) => a + (b - a) * hash(salt++);
  const rad = Array.from({ length: W }, (_, i) => (i + 0.5) / S),
    sn = rad.map(sin),
    cs = rad.map(cos);
  const t = new Float64Array(H),
    sy = new Float64Array(H),
    cy = new Float64Array(H);
  for (let y = 0; y < H; y++) {
    const a = (sky - y - 0.5) / S;
    t[y] = Math.tan(a);
    sy[y] = sin(a);
    cy[y] = cos(a);
  }
  const depth = new Float32Array(N),
    ink = new Uint32Array(N),
    lights = [],
    flashes = [],
    wisps = [];
  const haze = opt.haze || [47, 62, 81],
    colors = opt.colors;
  const sun = opt.light ?? -52,
    dx = 0.88 * sin(sun * R),
    dy = 0.88 * cos(sun * R);
  let tris = 0;
  function material(c, type = 'matte', strength = 1) {
    return (
      min(255, Math.round(c[0] * strength)) |
      (min(255, Math.round(c[1] * strength)) << 8) |
      (min(255, Math.round(c[2] * strength)) << 16) |
      (mat[type] << 24)
    );
  }
  function tri(a, b, c, packed) {
    tris++;
    // Recenter each span about one vertex. A triangle containing the
    // vertical axis requires every column, even directly below the eye.
    const ax = a[0],
      ay = a[1],
      az = a[2] - eye,
      bx = b[0],
      by = b[1],
      bz = b[2] - eye,
      cx = c[0],
      cy0 = c[1],
      cz = c[2] - eye;
    const aa = atan2(ax, ay) * S,
      bb = atan2(bx, by) * S,
      cc = atan2(cx, cy0) * S;
    const bs = bb - aa > W / 2 ? bb - W : bb - aa < -W / 2 ? bb + W : bb;
    const ct = cc - aa > W / 2 ? cc - W : cc - aa < -W / 2 ? cc + W : cc;
    let l = ceil(min(aa, bs, ct) - 0.500001),
      r = floor(max(aa, bs, ct) - 0.499999);
    if (abs(bs - ct) > W * 0.5 || (!ax && !ay) || (!bx && !by) || (!cx && !cy0)) {
      l = 0;
      r = W - 1;
    }
    if (l > r) return;
    for (let col = l; col <= r; col++) {
      const j = col < 0 ? col + W : col >= W ? col - W : col,
        u = sn[j],
        v = cs[j];
      const p = ax * v - ay * u,
        q = bx * v - by * u,
        s = cx * v - cy0 * u;
      const ab = p < 0 !== q < 0,
        bc = q < 0 !== s < 0;
      if (!ab && !bc) continue;
      const da = ax * u + ay * v,
        db = bx * u + by * v,
        dc = cx * u + cy0 * v;
      const m = ab ? p / (p - q) : p / (p - s),
        n = bc ? q / (q - s) : p / (p - s);
      let d0 = da + m * ((ab ? db : dc) - da),
        h0 = az + m * ((ab ? bz : cz) - az);
      let d1 = bc ? db + n * (dc - db) : da + n * (dc - da),
        h1 = bc ? bz + n * (cz - bz) : az + n * (cz - az);
      if (d0 <= 0.001 && d1 <= 0.001) continue;
      if (d0 <= 0.001) {
        h0 += ((h1 - h0) * (0.001 - d0)) / (d1 - d0);
        d0 = 0.001;
      }
      if (d1 <= 0.001) {
        h1 += ((h0 - h1) * (0.001 - d1)) / (d0 - d1);
        d1 = 0.001;
      }
      const den = d0 * h1 - d1 * h0;
      if (abs(den) < 1e-12) continue;
      const y0 = sky - atan2(h0, d0) * S,
        y1 = sky - atan2(h1, d1) * S;
      const from = max(0, ceil(min(y0, y1) - 0.500001)),
        to = min(H - 1, floor(max(y0, y1) - 0.499999));
      const inv = (h1 - h0) / den,
        slope = (d0 - d1) / den;
      for (let y = from, i = from * W + j; y <= to; y++, i += W) {
        const z = inv + slope * t[y];
        if (z > depth[i]) {
          depth[i] = z;
          ink[i] = packed;
        }
      }
    }
  }
  // Flat faces, a cool high key, and a narrow rim for dressed edges.
  function face(pts, c, type = 'matte', gain = 1) {
    const a = pts[0],
      b = pts[1],
      d = pts.at(-1);
    let k = gain;
    if (type !== 'fire') {
      const x = b[0] - a[0],
        y = b[1] - a[1],
        z = b[2] - a[2],
        u = d[0] - a[0],
        v = d[1] - a[1],
        w = d[2] - a[2];
      let nx = y * w - z * v,
        ny = z * u - x * w,
        nz = x * v - y * u;
      const len = sqrt(nx * nx + ny * ny + nz * nz) || 1;
      let m = nx * a[0] + ny * a[1] + nz * (a[2] - eye) > 0 ? -1 / len : 1 / len;
      nx *= m;
      ny *= m;
      nz *= m;
      const dot = nx * dx + ny * dy + nz * 0.78;
      k *= 0.61 + 0.62 * max(0, dot) + 0.21 * max(0, nz) + 0.12 * max(0, -dot);
    }
    const packed = material(c, type, k);
    for (let i = 2; i < pts.length; i++) tri(a, pts[i - 1], pts[i], packed);
  }
  const glow = (x, y, z, size, power = 1, col = [255, 159, 70]) => lights.push({ x, y, z, size, power, col });
  const pool = (x, y, z, r, power = 1, col = [255, 141, 54]) => flashes.push({ x, y, z, r, power, col });
  function plane(z, color, type, limit = 1e6) {
    const col = material(color, type);
    for (let y = sky; y < H; y++) {
      const inv = t[y] / (z - eye);
      if (inv > 1 / limit) {
        depth.fill(inv, y * W, (y + 1) * W);
        ink.fill(col, y * W, (y + 1) * W);
      }
    }
  }
  const names = [];
  // Store directed targets as well as their bearings so they keep
  // pointing to the geometry when the eye height changes.
  function sight(name, x, y, z, fov = 66, lift = 0) {
    const n = (v) => Math.round(v * 100) / 100;
    names.push([name, n(atan2(x, y) / R), n(atan2(z - eye, hypot(x, y)) / R), fov, lift]);
  }
  // Terrain behind the architecture. Four bands with varying tree lines,
  // mountain profiles and bays. Domain and seed are periodic at north.
  function ridges() {
    const cfg = opt.ridges || [5, 3, 1, 0.4];
    for (let j = 0; j < W; j++) {
      const s = sn[j],
        c = cs[j],
        x = s * 4,
        y = c * 4;
      for (let b = 0; b < cfg.length; b++) {
        let amp = cfg[b];
        if (typeof amp === 'function') amp = amp(s, c, rad[j]);
        if (amp <= 0) continue;
        const k = opt.seed * 0.1 + b * 4,
          u = x + b * 33,
          v = y + k;
        let height = amp * (0.16 + 1.18 * fb(u, v) + 0.15 * fb(11 * u, 11 * v) + 0.06 * fb(39 * u, 39 * v));
        const tree =
          b > 0 && !opt.bare ? (0.6 + 0.4 * noise(u * 14, v * 14)) * pow(noise(u * 145, v * 145), 2) * 0.34 : 0;
        height += tree;
        const y0 = max(0, Math.round(sky - S * height * R)),
          len = ceil(S * R * 2);
        const col = mix(colors.distant, colors.near, b / (cfg.length - 1 || 1));
        for (let i = y0; i < sky; i++) {
          if (depth[i * W + j] > 0 && depth[i * W + j] > 1 / 18000) break;
          const m =
            1 +
            0.09 * sin(s * 11 + c * 29 + b) +
            0.08 * (noise(u * 13 + i * 0.04, v * 14) - 0.5) +
            0.095 * clamp((i - y0) / len);
          ink[i * W + j] = material(col, 'matte', m);
          depth[i * W + j] = 0.00004 + b * 0.000002;
        }
      }
    }
  }
  // Painterly detail at the size of the underlying material, atmospheric
  // perspective and soft dark seams where roofs, towers and land intersect.
  // Pale grey smoke and steam from hot springs, flues or volcanic vents.
  // Keep the entire plume in local coordinates and let nearer stone occlude it.
  function mist(x, y, z, height, width, wind, alpha, tone = [89, 101, 121]) {
    const d = hypot(x - east, y - north);
    wisps.push({ x: x - east, y: y - north, z, d, height, width, wind, alpha, tone });
  }
  function plume(o, data) {
    const { x, y, z, d, height, width, wind, alpha, tone } = o;
    const px = atan2(x, y) * S,
      py = sky - atan2(z - eye, d) * S;
    const end = sky - atan2(z + height - eye, d) * S;
    const start = floor(px - (S * (width * 3 + abs(wind))) / d);
    const stop = ceil(px + (S * (width * 3 + abs(wind))) / d);
    for (let i = max(0, floor(end)); i < min(H, ceil(py)); i++) {
      const h = clamp((t[i] * d + eye - z) / height);
      const shift = wind * (0.26 * h + 0.74 * h * h);
      const size = width * (0.32 + 0.94 * h);
      const a = alpha * (1 - h * h) * (0.36 + 0.67 * sin(h * PI));
      for (let j = start; j < stop; j++) {
        const ix = i * W + ((j + 2 * W) % W);
        if (depth[ix] * d > 1.06) continue;
        const u = (((j - px) / S) * d - shift) / size;
        const v = (h * height) / width,
          dist = u + 0.84 * (noise(u * 0.36 + 12, v * 0.85) - 0.5);
        const f = fb(u * 1.93 + 4, v * 1.53);
        const weight = clamp(a * (f + 0.075) * exp(-1.68 * dist * dist));
        if (weight < 0.003) continue;
        const p = 4 * ix,
          old = data[p + 3] / 255,
          out = old + weight * (1 - old);
        const m = weight / out;
        for (let n = 0; n < 3; n++) data[p + n] = lerp(data[p + n], tone[n], m);
        data[p + 3] = 255 * out;
      }
    }
  }
  function finish() {
    ridges();
    const data = Buffer.alloc(N * 4);
    const range = opt.fog || 260,
      night = opt.ocean || [-65, 115];
    const glints = sn.map((x, j) =>
      night.reduce((k, a) => k + pow(max(0, x * sin(a * R) + cs[j] * cos(a * R)), 36), 0),
    );
    const pad = ceil(S * 0.0028);
    const ao = (idx, d) => {
      const a = depth[idx] / d - 1;
      return a < 0.006 ? 0 : min(1, 10 * a);
    };
    for (let i = 0, k = 0; i < H; i++) {
      const height = sy[i],
        flat = cy[i];
      for (let j = 0; j < W; j++, k++) {
        const p = k * 4;
        let col = ink[k],
          inv = depth[k];
        if (!col) {
          if (i < sky) continue;
          col = material(haze);
          inv = 0.00001;
        }
        const a = col >>> 24,
          d = 1 / inv;
        let r = col & 255,
          g = (col >> 8) & 255,
          b = (col >> 16) & 255;
        const x = sn[j] * d,
          y = cs[j] * d,
          z = t[i] * d + eye;
        const edge = clamp(1.2 - d / 1800);
        const speckle = hash(k ^ 7120405) - 0.5;
        let lum = 1,
          grain = 3.0 * speckle,
          top = 0;
        const u = d / (S * flat),
          far = a === mat.matte && d > 17000;
        if (!far && a !== mat.fire) {
          if (i > pad && i < H - pad) {
            const le = k + (j < pad ? W : 0) - pad,
              ri = k + (j + pad >= W ? -W : 0) + pad,
              prev = k - pad * W,
              next = k + pad * W;
            const shade = ao(le, inv) + ao(ri, inv) + ao(prev, inv) + ao(next, inv);
            lum -= 0.102 * shade;
            // Light breaks along the upper edge of a crisp silhouette.
            if (depth[k - W] < inv * 0.93) top = 8;
            if (depth[k + W] < inv * 0.83 || depth[j === 0 ? k + W - 1 : k - 1] < inv * 0.82) lum *= 0.85;
          }
          if (a === mat.stone || a === mat.marble || a === mat.wood || a === mat.tile) {
            const stone = a === mat.stone,
              wood = a === mat.wood,
              tile = a === mat.tile;
            const h = wood ? 0.13 : tile ? 0.18 : stone ? 0.41 : 0.75;
            const level = (z + 0.025) / h;
            const q = floor(level);
            const along = (x * 0.93 + y * 0.62 + q * 0.17) / (h * (tile ? 1 : 1.75));
            const block = hash(floor(along) + 84671 * q) - 0.5;
            const sep = level - q;
            lum +=
              clamp(1.55 - (u / h) * 2.7) *
              (0.19 * block - (sep < 0.085 || along - floor(along) < 0.04 ? 0.175 : 0));
            lum += 0.22 * (noise(x * 0.6 + y * 0.51, z * 0.29) - 0.5) + 0.2 * (noise(x * 5 + y * 4, z * 3) - 0.5);
            if (wood) lum += 0.35 * (noise(x * 39 + y * 30, z * 0.5) - 0.5);
            if (a === mat.marble) lum = 1 + (lum - 1) * 0.52;
          } else if (a === mat.roof || a === mat.slate) {
            const shingle = z * 6.2,
              q = floor(shingle);
            const row = shingle - q;
            lum +=
              clamp(1.4 - u * 6) *
              (0.25 * (hash(floor((x + y * 1.1) * 4.6 + 0.5 * q) + q * 9851) - 0.5) - (row < 0.14 ? 0.28 : 0));
            lum += 0.24 * (noise(x * 1.4, y * 1.4) - 0.5) + 0.13 * (noise(x * 22, y * 22) - 0.5);
          } else if (a === mat.ash) {
            lum +=
              0.43 * (fb(x * 0.12 + y * 0.067, z * 0.036) - 0.5) +
              0.27 * (noise(x * 0.66 + z * 0.13, y * 0.61 + z * 0.12) - 0.5) +
              0.12 * speckle;
          } else if (a === mat.water) {
            const wa = glints[j],
              qx = sn[j] * 24,
              qy = cs[j] * 24;
            const swell = noise(qx + t[i] * 6, qy + t[i] * 9);
            const waves = noise(qx * 2 + height * 330, qy * 2 + height * 55);
            const flick = noise(qx * 4 + height * 1400, qy * 4 + height * 95);
            const refl = pow(clamp(waves * 0.32 + flick * 0.4 + swell * 0.24 + 0.19 - 0.18), 3) * wa;
            lum += 0.32 * waves + 0.17 * flick + 0.13 * speckle - 0.28 + 0.15 * swell - 0.35 * abs(height);
            r += 36 * refl;
            g += 55 * refl;
            b += 71 * refl;
          } else if (a === mat.ice || a === mat.snow) {
            const m = noise(x * 0.21 + z * 0.8, y * 0.35 + 0.27 * noise(x * 4, y * 3));
            const f = fb(x * 0.55, y * 0.54);
            lum += 0.47 * (f - 0.5) + 0.26 * (m - 0.5) + 0.12 * speckle;
            if (a === mat.ice)
              lum +=
                0.32 * (noise(x * 1.14 + z * 0.2, y * 4 + 0.55 * f) - 0.5) +
                0.23 * (noise(x * 3 + z * 0.1, y * 13) - 0.5);
          } else if (a === mat.land || a === mat.earth || a === mat.sand || a === mat.street) {
            const m = fb(x * 0.041 + 77, y * 0.041 + 72);
            lum +=
              0.58 * (m - 0.5) + 0.28 * (noise(x * 0.34, y * 0.34) - 0.5) + 0.28 * (noise(x * 4, y * 4) - 0.5);
            if (a === mat.street)
              lum += 0.23 * speckle + 0.18 * (hash(floor(x * 3) + 13290 * floor(y * 3)) - 0.5);
            if (a === mat.sand) lum += 0.062 * sin(18 * m + y * 2.38 + 2 * fb(x * 0.13, y * 0.13));
          } else if (a === mat.leaf) lum += 0.89 * (noise(x * 3 + z, y * 3 - z) - 0.5) + 0.48 * speckle;
          else if (a === mat.gold) {
            lum += 0.17 * (noise(x * 7 + y * 13, z) - 0.5);
            top *= 2;
          }
        }
        const fog = far
          ? 0
          : clamp((1 - exp(-d / (flat * range))) * (0.74 + 0.25 * pow(flat, 10))) * (a === mat.fire ? 0.35 : 1);
        const fall = clamp(((-height * range) / max(1, eye)) * 0.54);
        const rim = opt.colors.near;
        // At great heights the valleys merge into the foot of the distant
        // hills. Slope this transition with the skyline, not a flat water line.
        const blend = clamp((1 - fall) ** 3 * (0.82 + 0.37 * noise(sn[j] * 8, cs[j] * 8)));
        const skyLight = (1 - 0.36 * clamp(-height * 1.3)) * (1 - 0.34 * clamp(d / range - 1));
        const rimWeight = clamp(blend) * 0.98;
        if (a === mat.land && d > range) {
          lum *= 0.93 + 0.26 * noise(x * 0.004, y * 0.005);
        }
        const light = grain * (0.58 + 0.42 * edge);
        data[p] = max(
          2,
          min(255, lerp(r * lum + top * 0.73, lerp(haze[0] * skyLight, rim[0] * 1.17, rimWeight), fog) + light),
        );
        data[p + 1] = max(
          3,
          min(255, lerp(g * lum + top * 0.82, lerp(haze[1] * skyLight, rim[1] * 1.17, rimWeight), fog) + light),
        );
        data[p + 2] = max(
          4,
          min(255, lerp(b * lum + top, lerp(haze[2] * skyLight, rim[2] * 1.17, rimWeight), fog) + light),
        );
        data[p + 3] = 255;
      }
    }
    function bloom(o, pool) {
      const { x, y, z, col, power } = o,
        d = hypot(x, y),
        size = pool ? o.r : o.size;
      const ex = atan2(x, y) * S,
        ey = sky - atan2(z - eye, d) * S;
      const w = max(2, (size * S) / d),
        h = max(2, (w * d) / hypot(d, z - eye));
      const lim = min(0.28, (size * 0.21) / d);
      const from = ceil(ex - w),
        to = floor(ex + w),
        top = max(0, ceil(ey - h)),
        bottom = min(H - 1, floor(ey + h));
      for (let i = top; i <= bottom; i++) {
        const my = (i + 0.5 - ey) / h;
        for (let j = from; j <= to; j++) {
          const ix = i * W + ((j + 2 * W) % W);
          const sceneZ = depth[ix];
          if (!sceneZ) continue;
          const mx = (j + 0.5 - ex) / w;
          let f;
          if (pool) {
            const dist = 1 / sceneZ;
            const dx = sn[(j + 2 * W) % W] * dist - x,
              dy = cs[(j + 2 * W) % W] * dist - y,
              dz = t[i] * dist + eye - z;
            const dd = (dx * dx + dy * dy + dz * dz) / (size * size);
            if (dd >= 1) continue;
            f = power * (1 - sqrt(dd)) ** 2;
          } else {
            const k = mx * mx + my * my;
            if (k >= 1 || d * sceneZ > 1.024 + lim) continue;
            f = power * (0.57 * exp(-k * 47) + 0.35 * exp(-k * 6) + 0.08 * (1 - sqrt(k)));
          }
          const p = 4 * ix;
          for (let q = 0; q < 3; q++) data[p + q] = min(255, data[p + q] + f * col[q]);
        }
      }
    }
    for (const entry of flashes) bloom(entry, true);
    for (const entry of lights) bloom(entry, false);
    for (const entry of wisps) plume(entry, data);
    return sharp(data, { raw: { width: W, height: H, channels: 4 } });
  }
  const [east, north] = opt.at || [0, 0];
  const translated =
    (fn) =>
    (x, y, ...rest) =>
      fn(x - east, y - north, ...rest);
  const surface = opt.at
    ? (pts, ...rest) =>
        face(
          pts.map(([x, y, z]) => [x - east, y - north, z]),
          ...rest,
        )
    : face;
  return {
    east,
    north,
    rnd,
    face: surface,
    plane,
    glow: translated(glow),
    pool: translated(pool),
    mist,
    sight: (name, x, y, ...rest) => sight(name, x - east, y - north, ...rest),
    names,
    finish,
    eye,
    get tris() {
      return tris;
    },
  };
}

async function render(key, W, folder) {
  const places = require('./places.cjs'),
    opt = places[key];
  if (!opt) throw new Error('Unknown location ' + key);
  const scene = painter(opt, W);
  const tools = require('./masonry.cjs')(scene);
  opt.build(tools);
  const img = scene.finish().resize(W / 2);
  const webp = await img.webp({ quality: 91, alphaQuality: 96, effort: 4, smartSubsample: true }).toBuffer();
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, key + '.webp'), webp);
  console.log(key, scene.tris, 'triangles,', webp.length, 'bytes,', scene.names.length, 'landmarks');
}
async function main() {
  const args = process.argv.slice(2),
    test = args[0] === '--preview';
  const dir = test ? path.resolve(args[1]) : path.resolve(__dirname, '../horizons');
  const ids = args.slice(test ? 2 : 0);
  if (!test && (ids.length !== 1 || ids[0] !== '--index')) {
    throw Error(
      'Use trailer/panorama.py --install for final horizons. Use --preview DIR [lookout ...] for software proofs, or --index to rebuild metadata.',
    );
  }
  if (test) {
    if (dir === path.resolve(__dirname, '../horizons')) throw Error('Use a scratch directory for proofs.');
    for (const key of ids.length ? ids : Object.keys(require('./places.cjs'))) {
      await render(key, 6144, dir);
    }
  }
  if (!test) {
    const metadata = {};
    for (const key of Object.keys(require('./places.cjs'))) {
      const file = path.join(dir, key + '.js');
      if (!fs.existsSync(file)) throw Error('Missing panorama for ' + key);
      const source = fs.readFileSync(file, 'utf8');
      metadata[key] = JSON.parse(
        source.slice(source.indexOf('observatoryHorizon(') + 19, source.indexOf(',\n"data:')),
      );
      const { key: name, spots, highest, ceiling } = metadata[key];
      if (
        name !== key ||
        !spots.length ||
        !(highest <= ceiling && ceiling === 90) ||
        spots.some(([label, ...v]) => !label || v.length !== 4 || !v.every(Number.isFinite))
      ) {
        throw Error('Invalid full-sphere lookout or landmark at ' + key);
      }
    }
    fs.writeFileSync(
      path.join(dir, 'index.js'),
      '// Generated by workshop/render.cjs\nconst horizonIndex=' + JSON.stringify(metadata, null, 1) + ';\n',
    );
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

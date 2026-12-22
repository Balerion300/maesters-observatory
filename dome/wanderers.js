// Seven Wanderers, the Sun and the Moon. This is an imagined year, not a calendar
// date. t = 0 puts the Sun at 280° and the red wanderer in the Moonmaid.
// The starting longitudes are staging choices. No Faith names are implied.
// Lengths in AU, angles in degrees, periods in mean solar days.
// a, e, i, node, perihelion longitude and mean motions adapted from JPL's
// approximate elements (Table 1): https://ssd.jpl.nasa.gov/planets/approx_pos.html
const wanderingSky = (() => {
  'use strict';
  const { PI, sin, cos, sqrt, hypot, max, min, asin } = Math,
    R = PI / 180;
  const year = 365.25,
    month = 27.32166,
    tilt = 23.44 * R;
  const at = (lambda) => ((lambda - 280) * year) / 360;
  const sky = ([x, y, z]) => [x, y * cos(tilt) - z * sin(tilt), y * sin(tilt) + z * cos(tilt)];
  function plane(phase, node, inc) {
    const b = phase - node,
      x = cos(b),
      y = sin(b) * cos(inc);
    return [cos(node) * x - sin(node) * y, sin(node) * x + cos(node) * y, sin(b) * sin(inc)];
  }
  const orbit = (a, e, inc, node, peri, initial, speed) => {
    const w = (peri - node) * R;
    const c = cos(w),
      s = sin(w),
      i = inc * R,
      n = node * R;
    const u = [c * cos(n) - s * sin(n) * cos(i), c * sin(n) + s * cos(n) * cos(i), s * sin(i)];
    const v = [-s * cos(n) - c * sin(n) * cos(i), -s * sin(n) + c * cos(n) * cos(i), c * sin(i)];
    return (t) => {
      const anomaly = (initial - peri + (t * speed) / 36525) * R;
      let E = anomaly;
      for (let j = 0; j < 5; j++) E -= (E - e * sin(E) - anomaly) / (1 - e * cos(E));
      const x = a * (cos(E) - e),
        y = a * sqrt(1 - e * e) * sin(E);
      return [u[0] * x + v[0] * y, u[1] * x + v[1] * y, u[2] * x + v[2] * y];
    };
  };
  const tracks = {
    w1: orbit(0.38709927, 0.20563593, 7.00497902, 48.33076593, 77.45779628, 180, 149472.67411175),
    w2: orbit(0.72333566, 0.00677672, 3.39467605, 76.67984255, 131.60246718, 181.98, 58517.81538729),
    // Keep the original inclined circle for the Thief, including the passage
    // drawn in the guide. All the inner and outer planets share one Sun.
    red: (t) => plane((160.89 + (t * 360) / 686.98) * R, 49.56 * R, 1.85 * R).map((x) => x * 1.5237),
    w4: orbit(5.202887, 0.04838624, 1.30439695, 100.47390909, 14.72847983, 212, 3034.74612775),
    w5: orbit(9.53667594, 0.05386179, 2.48599187, 113.66242448, 92.59887831, 350, 1222.49362201),
    // Use the table's J2000 mean longitude for Uranus.
    w6: orbit(19.18916464, 0.04725744, 0.77263783, 74.01692503, 170.95427630, 313.23810451, 428.48202785),
    // JPL Horizons, 4 Vesta (#36), Sun-centred J2000 ecliptic, 2035-10-12 00 TDB.
    w7: orbit(2.361113144241816, .0906992141924087, 7.139676838155897,
      103.6016956724077, 254.6598052962233, 543.0757345172715, .2716619886421782 * 36525),
  };
  const planets = [
    { id: 'w1', earth: 'Mercury', tone: '#b8d2eb', power: 0.15 },
    { id: 'w2', earth: 'Venus', tone: '#fff5da', power: 1.55 },
    { id: 'red', earth: 'Mars', tone: '#ff865d', power: 1.5 },
    { id: 'w4', earth: 'Jupiter', tone: '#ffddac', power: 1470 },
    { id: 'w5', earth: 'Saturn', tone: '#ead88d', power: 2500 },
    { id: 'w6', earth: 'Uranus', tone: '#ade5e3', power: 311, faint: true },
    { id: 'w7', earth: 'Vesta', tone: '#f0dbc2', power: 0.065, faint: true },
  ];
  const lights = [
    { id: 'sol', earth: 'Sun', tone: '#ffd28b' },
    { id: 'luna', earth: 'Moon', tone: '#ffeac5' },
    ...planets,
  ];
  const byId = Object.fromEntries(lights.map((l) => [l.id, l]));
  const sun = (t) => {
    const a = (280 + (t * 360) / year) * R;
    return [cos(a), sin(a), 0];
  };
  function measure(id, t) {
    const s = sun(t);
    if (id === 'sol') return { v: sky(s) };
    if (id === 'luna') return { v: sky(plane((295 + (t * 360) / month) * R, 300 * R, 5.145 * R)) };
    const p = tracks[id](t),
      d = p.map((x, j) => x + s[j]);
    const r = hypot(...p),
      distance = hypot(...d),
      direction = d.map((x) => x / distance);
    const cosPhase = max(-1, min(1, (p[0] * direction[0] + p[1] * direction[1] + p[2] * direction[2]) / r));
    // Reflected light, ideal diffuse sphere. This sets relative painted
    // brightness only. We do not report the result as an apparent magnitude.
    const diffuse = (sqrt(max(0, 1 - cosPhase * cosPhase)) + (PI / 2 + asin(cosPhase)) * cosPhase) / PI;
    const light = (byId[id].power * max(0, diffuse)) / (r * distance) ** 2;
    return { v: sky(direction), lit: (1 + cosPhase) / 2, distance, r, light };
  }
  // Approximate asteroid H-G visual magnitude, using JPL H=3.25 and G=0.32.
  function vestaMagnitude({r, distance, lit}) {
    const t = sqrt((1 - lit) / max(lit, 1e-12));
    const phase = .68 * Math.exp(-3.33 * t**.63) + .32 * Math.exp(-1.87 * t**1.22);
    return 3.25 + 5 * Math.log10(r * distance) - 2.5 * Math.log10(phase);
  }
  return { vesta: tracks.w7, vestaMagnitude, planets, lights, byId, measure, at, month, year };
})();

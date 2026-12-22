// The working stellar chronology. Use Astronomy Engine's J2000 geocentric
// coordinates directly. The same turn about the north pole applies to all
// nine bodies. The catalogue, drawings and observer's latitude never turn
// with them. Day 0 is the night STARTING on 11 September in the trial labels.
const stellarSky = (() => {
  'use strict';
  const R = Math.PI / 180, turn = modelClock.rotation * R;
  const c = Math.cos(turn), s = Math.sin(turn);
  const reference = Astronomy.MakeTime(new Date(modelClock.reference+'T00:00:00.000Z')).ut;
  // Astronomy Engine has no asteroid ephemeris. Use a fixed osculating
  // ellipse near the reference year and subtract Earth's EQJ vector.
  function vestaVector(ut) {
    const time = Astronomy.MakeTime(ut);
    const [x,y,z] = wanderingSky.vesta(time.tt - (Date.UTC(2035,9,12)-Date.UTC(2000,0,1,12))/86400000);
    const earth = Astronomy.HelioVector('Earth',time);
    return {x:x-earth.x, y:y*Math.cos(eps)-z*Math.sin(eps)-earth.y,
      z:y*Math.sin(eps)+z*Math.cos(eps)-earth.z};
  }
  const origin = Date.UTC(299, 8, 11);
  const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  // The pole of the reference ecliptic in the rotated J2000 frame. Used only
  // for the sign of the Moon's elongation. Its lit fraction uses actual vectors.
  const eps = 23.43929111 * R;
  const pole = [s * Math.sin(eps), -c * Math.sin(eps), Math.cos(eps)];
  const offsets = Object.freeze({...modelClock.offsets});
  function date(day, full = false) {
    const d = new Date(origin + Math.round(day) * 86400000);
    return d.getUTCDate() + ' ' + months[d.getUTCMonth()] + (full ? ' ' + d.getUTCFullYear() : '');
  }

  // Cache only identical instants. In particular there is no daily quantisation
  // of the lunar position, even while playing a night or changing longitude.
  const caches = new Map(wanderingSky.lights.map(({ id }) => [id, new Map()]));
  function measure(id, day) {
    const cache = caches.get(id);
    if (!cache || !Number.isFinite(day)) throw Error('Invalid stellar clock input');
    if (cache.has(day)) return cache.get(day);
    const body = wanderingSky.byId[id];
    const { x, y, z } = id === 'w7' ? vestaVector(reference + day) : Astronomy.GeoVector(body.earth, reference + day, true);
    const dx = c * x - s * y, dy = s * x + c * y;
    const distance = Math.hypot(dx, dy, z);
    const v = [dx / distance, dy / distance, z / distance];
    const result = { v, distance };
    if (id !== 'sol') {
      const sun = measure('sol', day);
      const px = dx - sun.v[0] * sun.distance;
      const py = dy - sun.v[1] * sun.distance;
      const pz = z - sun.v[2] * sun.distance;
      const r = Math.hypot(px, py, pz);
      const phase = Math.max(-1, Math.min(1, (px*v[0] + py*v[1] + pz*v[2]) / r));
      result.r = r;
      result.lit = (1 + phase) / 2;
      if (id !== 'luna') {
        // Preserve the painter's relative intensities of the earlier model.
        const lambert = (Math.sqrt(Math.max(0, 1 - phase*phase)) +
          (Math.PI/2 + Math.asin(phase)) * phase) / Math.PI;
        result.light = body.power * Math.max(0, lambert) / (r * distance) ** 2;
      }
    }
    if (cache.size >= 640) cache.delete(cache.keys().next().value);
    cache.set(day, result);
    return result;
  }

  // Midnight fixes the approximate local solar clock used by the paper.
  // Planetary positions are evaluated at the actual fractional UT day.
  function midnight(day) {
    const { v } = measure('sol', day);
    return { ra: Math.atan2(v[1], v[0]), dec: Math.asin(v[2]) };
  }
  return { measure, midnight, date, offsets, pole, reference, turn };
})();

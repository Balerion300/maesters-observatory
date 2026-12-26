(() => {
  'use strict';
  const host = document.getElementById('wsky-night-view'),
    visitor = host.hasAttribute('data-visitor'),
    q = (s) => host.querySelector(s),
    canvas = q('canvas'),
    g = canvas.getContext('2d', { alpha: false });
  const slider = q('#wn-clock'),
    output = q('output'),
    play = q('[data-action="play"]'),
    site = q('[data-choice="site"]'),
    culture = q('[data-choice="culture"]'),
    face = q('[data-choice="face"]'),
    compareFigure = q('[data-compare-figure]'),
    compareAll = q('[data-compare-all]'),
    readout = q('[data-readout]');
  const opacity = q('#wn-art'),
    show = q('#wn-pins'),
    fadeValue = q('[data-fade]');
  const { sin, cos, atan2, asin, acos, abs, sqrt, hypot, PI, tan, round, min, max, exp } = Math,
    R = PI / 180,
    clamp = (n, a, b) => max(a, min(b, n)),
    mod = (a, b) => ((a % b) + b) % b;
  const decode = (data) => Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
  const source = new DataView(decode(skyCatalogue.stars).buffer),
    milky = decode(skyCatalogue.cloud);
  const stars = [],
    count = source.getUint32(8, true);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const add = (a, b, r = 1) => [a[0] + r * b[0], a[1] + r * b[1], a[2] + r * b[2]];
  const mul = (a, r) => a.map((k) => k * r),
    unit = (a) => mul(a, 1 / hypot(...a));
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const eq = (a, b) => [cos(a) * cos(b), sin(a) * cos(b), sin(b)];
  for (let i = 0; i < count; i++) {
    const j = 12 + i * 8,
      a = (source.getUint16(j, true) / 65535) * 2 * PI,
      b = ((source.getInt16(j + 2, true) / 32767) * PI) / 2;
    stars.push({
      v: eq(a, b),
      mag: source.getInt16(j + 4, true) * 0.01,
      bv: source.getInt16(j + 6, true) * 0.001,
    });
  }
  const V = (i) => stars[i].v;
  const atmos = document.createElement('canvas'),
    bg = atmos.getContext('2d', { alpha: false });
  let originX = 0;
  let w = 0,
    h = 0,
    usableHeight = 0,
    ratio = 1,
    texture,
    lastSky = '',
    fov = 75,
    az = -27,
    el = 30.78,
    clock = visitor ? 360 : 270,
    prev = 0,
    playing = false,
    anim = null,
    frame = 0,
    hover = '';
  let right,
    up,
    forward,
    east,
    north,
    vert,
    scale,
    night,
    twi,
    hit = [],
    oldTime = -1;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)'),
    dark = matchMedia('(prefers-color-scheme: dark)');
  const trialPanel = q('[data-trial-panel]'),
    sunPath = q('[data-study="day"]'),
    orbit = q('[data-study="orbit"]'),
    observerLat = q('[data-study="lat"]');
  const higher = q('[data-study="high"]'),
    returnToTop = q('[data-study="return"]'),
    studyResult = q('[data-study="result"]'),
    sceneFields = q('[data-scene-only]');
  // Story controls keep the visitor's location and can return to it exactly.
  // Jaime and Davos now borrow the dated skies rather than their old studies.
  let story = '', beforeStory = null;
  const sceneKey = () => story || site.value;
  const isHigh = () => story === 'jaime' || !!higher?.checked,
    jaime = () => sceneKey() === 'jaime';
  const topJewel = 1913; // HIP 76307 · μ Coronae Borealis
  const rigel = 6; // HIP 24436 · the white star in the Sword’s pommel
  const rate = (0.25 + 360 / 365.25 / 1440) * R;
  const stellarDay = (2 * PI) / rate;
  const duration = (m) =>
    round(m) < 60
      ? round(m) + 'm'
      : Math.floor(round(m) / 60) + 'h ' + String(round(m) % 60).padStart(2, '0') + 'm';
  // Earlier long-night calculation, retained for comparison. The 16 revolutions
  // select a recurrence of the existing orbits, not an interval in the books.
  // A day's zero is the Oldtown midnight inside that observing night.
  const recurrence = 16,
    captureDay = 63,
    climbDay = captureDay + 61;
  const dated = () => observer.trial?.day != null;
  const withThief = () => ['thief', 'passage', 'sam'].includes(sceneKey());
  const onRoad = () => jaime() || site.value === 'crown';
  const atWindow = () => sceneKey() === 'davos' || sceneKey() === 'smuggler';
  // The two-week stepping study in the guide retains its original passage.
  const passage = q('[data-passage]');
  const freeBand = q('[data-free]'),
    year = q('[data-year]'),
    daylight = q('[data-length]');
  // The visitor edition uses the same catalogue, camera and terrain without the study panels.
  const nightLongitude = () => (year ? +year.value : 0);
  let elapsedYears = 0, firstYear = recurrence, freeClock = 'stellar';
  const solarLongitude = () => elapsedYears * 360 + nightLongitude();
  const freeDay = () => {
    const d = solarLongitude() * wanderingSky.year / 360;
    return abs(d - round(d)) < 0.00001 ? round(d) : d;
  };
  if (year) year.value = '0';
  const dayOffset = () => (site.value === 'passage' ? +(passage?.value || 0) : 0);
  const earlierTrials = {
    jaime: { lat: 39, longitude: 330, view: 'zenith', focus: ['crown', 'horse', 'swan', 'maid'] },
    jon: { lat: 62, longitude: 36, minutes: 85, view: 'east', focus: ['horse'] },
    dunk: {
      lat: 34,
      longitude: 156,
      minutes: 74,
      view: 'outlook',
      focus: ['crown', 'horse', 'lantern', 'ship', 'sow', 'ghost', 'maid'],
    },
    davos: { lat: 37, longitude: 150, minutes: 96, view: 'sky', focus: ['ship', 'ice', 'lantern'] },
    thief: { day: captureDay, minutes: 426, view: 'maid', focus: ['maid'] },
    morning: { day: climbDay, beforeDawn: 28, view: 'south', focus: ['sword'] },
    crown: { day: climbDay + 2, view: 'zenith', focus: ['crown', 'horse', 'swan', 'maid'] },
    // Two illustrative nights inside bounds, never assigned dates in the source.
    stallion: { day: 142, minutes: 67, view: 'east', focus: ['horse'], example: true },
    smuggler: { day: 206, minutes: 96, view: 'sky', focus: ['ship', 'ice', 'lantern'], example: true },
    sam: { day: 256, minutes: 60, view: 'outlook', focus: [] },
    queenmaker: { day: 284, minutes: 755, view: 'south', focus: ['maid'] },
    arianne: { lat: 24, longitude: 257.43, minutes: 555, view: 'maid', focus: ['maid'] },
    passage: { lat: 62, longitude: 280, beforeDawn: 180, view: 'maid', focus: ['maid'] },
  };
  // Night numbers count from the evening of 11 September 299. The
  // corresponding reference midnight is 12 October 2035, 00 UT.
  const stellarTrials = { ...earlierTrials };
  for (const [key,day] of Object.entries(stellarSky.offsets)) {
    stellarTrials[key] = { ...earlierTrials[key], day, example: key === 'sam', stellar: true };
  }
  for (const key of ['morning','stallion','smuggler','sam']) stellarTrials[key].hour = modelHour(key);
  stellarTrials.thief.hour = modelHour('second');
  stellarTrials.queenmaker.beforeDawn = 180;
  let trials = stellarTrials;
  const minuteAt = (hour) => (hour >= 12 ? hour-24 : hour) * 60 - solarMinutes(0);
  const openingMinute = () =>
    onRoad()
      ? observer.best
      : observer.trial?.hour != null
        ? minuteAt(observer.trial.hour)
      : observer.trial?.beforeDawn
        ? observer.length - observer.trial.beforeDawn
        : (observer.trial?.minutes ?? 270);
  // Profile keys are stable UI identifiers, independent of coordinates.
  // The estimated Oldtown meridian and map scale are documented in README.
  const stations = {
    66: {
      lat: 66,
      lon: 12,
      views: { skirling: 'Skirling Pass' },
      note: 'Jon and Stonesnake climb towards a watchfire in A Clash of Kings, Jon VI. The chapter gives us ice, wind-carved peaks, a sheer drop and a sheltering rock. We imagined the approach and the view through the southern saddle.',
    },
    55: {
      lat: 55,
      lon: 23,
      views: { blackbird: 'Aboard the Blackbird' },
      note: 'In A Feast for Crows, Samwell II, the Blackbird has passed Skagos on the voyage to Braavos. We chose a point at sea for this view. The ship’s position and its heading are uncertain.',
    },
    62: {
      lat: 62,
      lon: 12,
      views: {
        walltop: 'South edge of the Wall',
        northwatch: 'North edge of the Wall',
        kingsTower: 'King’s Tower',
        wildwood: 'Haunted forest',
      },
      note: 'At Castle Black the southern lip looks down on the unwalled keeps. Cross to the northern edge to see the forest beyond the clearing. The high ice and the watchmen’s crane follow Tyrion III in A Game of Thrones.',
    },
    54: {
      lat: 54,
      lon: 8,
      views: { winterfell: 'Winterfell rookery' },
      note: 'Look across the yard from a ledge at Luwin’s rookery. Bran describes the covered bridge to the bell tower and watches the yard from the balcony below. The exact height and bearings are imagined.',
    },
    40: {
      lat: 40,
      lon: 6,
      views: { riverrun: 'The solar balcony' },
      note: 'The triangular balcony faces east over the confluence. The Tumblestone flows by the northern wall and the Red Fork by the southern one.',
    },
    39: {
      lat: 39,
      lon: 9,
      views: { road: 'Roadside camp' },
      note: 'The party is bound for Harrenhal. The exact stretch of the road where Jaime looks up remains uncertain.',
    },
    35: {
      lat: 37,
      lon: 18,
      views: { dragonstone: 'The Stone Drum', castleyard: 'Castle yard', cressen: 'Cressen’s balcony' },
      note: 'From the Stone Drum, look north between Sea Dragon Tower and the Windwyrm. In the yard, look up at the Drum or turn west to the Dragon’s Tail. Cressen’s balcony lies between the hellhound and the wyvern. The layout is a reconstruction.',
    },
    34: {
      lat: 34,
      lon: 3,
      views: { standfast: 'The road to Standfast' },
      note: 'An isolated towerhouse stands above the road. Its north and west walls have been patched with pale stone. The position in the Northmarch is especially uncertain.',
    },
    26: {
      lat: 26,
      lon: 0,
      views: { oldtown: 'The Hightower', oldbridge: 'Honeywine bridge' },
      note: 'The Hightower stands on a square fortress of fused black stone. Follow the Honeywine past the black marble walls of the Starry Sept, the Guildhalls on the west bank and the inhabited bridges of the Citadel upriver. This reconstruction takes Oldtown as its zero meridian.',
    },
    sunspear: {
      lat: 23.5,
      lon: 19,
      views: { sunspear: 'Spear Tower', sunterrace: 'Tower of the Sun' },
      note: 'High in the Spear Tower, Arianne can look east over the sea and down towards the dome, the Winding Walls and the Threefold Gate. The second lookout gives a reverse view from the Tower of the Sun.',
    },
    23: {
      lat: 24,
      lon: 17,
      views: { shandystone: 'The ruined holdfast' },
      note: 'The old well has run dry and sand covers the mosaics. Look towards the triple arch, then the open eastern sky where the moon rises.',
    },
  };
  for (const [id, location] of Object.entries(skyModel.locations)) {
    const {lat,lon,name} = location;
    Object.assign(stations[id],{lat,lon});
    const option = Array.from(site.options).find(o=>o.value===id);
    if (option) option.textContent = name;
  }
  const chapters = {
    jaime: '39',
    jon: '62',
    dunk: '34',
    davos: '35',
    morning: '62',
    arianne: '23',
    thief: '66',
    passage: '62',
    crown: '39',
    stallion: '62',
    smuggler: '35',
    sam: '55',
    queenmaker: '23',
  };
  const staging = { jon: 'kingsTower', stallion: 'kingsTower', morning: 'wildwood', passage: 'wildwood' };
  const coordButton = q('[data-geography]'),
    coordLabel = q('[data-coordinates]'),
    linkTime = q('[data-link-time]'),
    perch = q('[data-perch]');
  const nameButton = q('[data-action="landmarks"]'),
    landButton = q('[data-action="terrain"]'),
    loading = q('[data-loading]');
  const terrainOn = () => visitor || landButton.getAttribute('aria-pressed') === 'true';
  const namesOn = () => nameButton.getAttribute('aria-pressed') === 'true';
  const stationKey = () => chapters[site.value] || site.value;
  const edits = new Map(),
    posts = new Map();
  const station = () => stations[stationKey()];
  const stationId = () =>
    staging[sceneKey()] ||
    (!chapters[sceneKey()] && posts.get(stationKey())) ||
    Object.keys(station().views)[0];
  const viewpoint = () => horizonIndex[stationId()];
  const spot = (k = face.value) => (k.startsWith('land-') ? viewpoint().spots[Number(k.slice(5))] : null);
  const geoLabel = (n, letters) => Math.abs(n) + '°' + (n < 0 ? letters[1] : n > 0 ? letters[0] : '');
  const timeString = (m) => {
    const v = mod(round(m), 1440);
    return String(floorMinutes(v)).padStart(2, '0') + ':' + String(v % 60).padStart(2, '0');
  };
  const floorMinutes = (m) => Math.floor(m / 60);
  let reference = null;
  const solarRate = 0.25 * R;
  function nightAt(lat, dec) {
    const sunset = acos(clamp(-tan(lat * R) * tan(dec), -1, 1));
    const minutes = (2 * PI - 2 * sunset) / solarRate;
    return { sunset, length: round(minutes), half: minutes / 2 };
  }
  let observer, sunDirection;
  const latitude = () => observer.lat;
  function setObserver() {
    const trial = trials[story === 'jaime' ? 'crown' : story === 'davos' ? 'smuggler' : sceneKey()],
      base = station(),
      adjusted = trial ? null : edits.get(site.value);
    const lat = jaime() && observerLat ? +observerLat.value : (trial?.lat ?? adjusted?.lat ?? base.lat);
    const lon = adjusted?.lon ?? base.lon;
    const day = trial?.day;
    const stellar = trial ? !!trial.stellar : freeClock === 'stellar';
    const offset = stellar ? (day ?? freeDay()) : null;
    const physical = stellar && stellarSky.midnight(offset);
    const degrees =
      day != null
        ? (day * 360) / wanderingSky.year
        : jaime() && orbit
          ? +orbit.value
          : (trial?.longitude ?? nightLongitude()) + (dayOffset() * 360) / wanderingSky.year;
    const lambda = degrees * R,
      tilt = 23.44 * R;
    const sunRA = stellar ? physical.ra : atan2(cos(tilt) * sin(lambda), cos(lambda));
    const experiment = stellar ? 'base' : day != null ? '-20' : jaime() ? (sunPath?.value || '-20') : trial ? 'base' : (daylight?.value || 'base');
    const dec = stellar ? physical.dec : experiment !== 'base' ? +experiment * R : asin(sin(tilt) * sin(lambda));
    const local = nightAt(lat, dec),
      linked = !trial && !!linkTime?.checked;
    if (linked && !reference) reference = { lat, lon, name: site.selectedOptions[0].text };
    if (!linked) reference = null;
    const ref = linked ? reference : { lat, lon },
      interval = nightAt(ref.lat, dec);
    const length = interval.length;
    // In shared mode the slider belongs to the first lookout. Its instant
    // is common and the local meridian advances exactly by Δlongitude. At
    // local dusk the solar hour instead comes from this site's latitude.
    const zero = -interval.half - 4 * ref.lon;
    const lst = trial === trials.arianne ? 137.30334891336 * R - 645 * rate : trial && day == null ? sunRA + local.sunset : sunRA + PI + zero * rate + lon * R;
    const mu = V(topJewel),
      transit = mod(atan2(mu[1], mu[0]) - lst, 2 * PI) / rate;
    const best = transit <= length ? transit : transit - length < stellarDay - transit ? length : 0;
    observer = {
      lat,
      lon,
      trial,
      stellar,
      offset,
      experiment,
      linked,
      local,
      sunset: local.sunset,
      dec,
      lst,
      length,
      transit,
      best,
      lambda,
      zero,
    };
    slider.max = length;
    if (visitor) {
      const hours = 'Sunset ' + timeString(solarMinutes(0)) + ' · Sunrise ' + timeString(solarMinutes(length));
      q('[data-night-hours]').textContent = hours;
      slider.setAttribute('aria-description', hours + ', local time.');
      slider.title = hours;
    }
  }
  setObserver();
  if (visitor) clock = observer.local.half;
  const meridian = (m) => observer.lst + m * rate;
  function solarMinutes(m) { return observer.trial === trials.arianne ? m - 405 : m + observer.zero + 4 * observer.lon; }
  const solarHour = (m) =>
    observer.trial && !dated()
      ? observer.sunset + ((2 * PI - 2 * observer.sunset) * m) / observer.length
      : PI + solarMinutes(m) * solarRate;
  function solarAltitude(m) {
    if (observer.stellar) {
      const up = eq(meridian(m),observer.lat*R);
      return asin(clamp(dot(up, lightAt('sol', m).v),-1,1))/R;
    }
    const p = observer.lat * R,
      d = observer.dec;
    return asin(sin(p) * sin(d) + cos(p) * cos(d) * cos(solarHour(m))) / R;
  }

  function basis() {
    // Offset the overhead study slightly on broad screens so the neighbouring
    // Stallion remains in frame. Inverse projection, terrain and atmosphere
    // share the same origin. On a handset the Crown fills the frame.
    const shifted = face.value === 'zenith' || (face.value === 'free' && overview === 'zenith');
    originX =
      w * 0.5 + (shifted ? min(w * 0.276, (0.104 * usableHeight) / (2 * tan((overheadFov() * R) / 4))) *
        (story === 'jaime' ? 0.57 : 1) : 0);
    const p = latitude() * R,
      s = meridian(clock),
      a = az * R,
      e = el * R;
    east = [-sin(s), cos(s), 0];
    north = [-sin(p) * cos(s), -sin(p) * sin(s), cos(p)];
    vert = [cos(p) * cos(s), cos(p) * sin(s), sin(p)];
    const forward0 = add(mul(north, cos(a)), east, sin(a));
    right = add(mul(east, cos(a)), north, -sin(a));
    forward = add(mul(forward0, cos(e)), vert, sin(e));
    up = cross(right, forward);
    scale = usableHeight / (2 * tan((fov * R) / 4));
    const sunAlt = solarAltitude(clock);
    sunDirection = observer.trial === trials.arianne ? decemberSky('Sun',clock) : observer.stellar ? lightAt('sol').v : eq(s - solarHour(clock), observer.dec);
    twi = clamp(1 + sunAlt / 16, 0, 1);
    twi = twi * twi * (3 - 2 * twi);
    night = 1 - twi;
  }
  function proj(v) {
    const k = scale / (1 + dot(v, forward));
    return [originX + k * dot(v, right), usableHeight / 2 - k * dot(v, up)];
  }
  function horiz(a, b) {
    return add(add(mul(north, cos(a) * cos(b)), east, sin(a) * cos(b)), vert, sin(b));
  }
  function bearing(v) {
    return [atan2(dot(v, east), dot(v, north)) / R, asin(clamp(dot(v, vert), -1, 1)) / R];
  }
  function inv(x, y) {
    const a = (x - originX) / scale,
      b = (usableHeight / 2 - y) / scale,
      t = a * a + b * b;
    return mul(add(add(mul(forward, 1 - t), right, 2 * a), up, 2 * b), 1 / (1 + t));
  }
  function background() {
    const key = [
      w,
      h,
      originX,
      az,
      el,
      site.value,
      observer.lat,
      observer.lst,
      observer.dec,
      fov,
      clock,
      dark.matches,
    ].join('_');
    if (lastSky === key) {
      g.drawImage(atmos, 0, 0, w, h);
      return;
    }
    lastSky = key;
    const W = atmos.width,
      H = atmos.height,
      buf = texture.data;
    const light = dark.matches ? 0 : 1.75,
      day = clamp(solarAltitude(clock) / 10, 0, 1);
    for (let j = 0, idx = 0; j < H; j++) {
      const y = (usableHeight * 0.5 - (h * (j + 0.5)) / H) / scale;
      for (let i = 0; i < W; i++, idx += 4) {
        const x = (((i + 0.5) / W) * w - originX) / scale,
          t = x * x + y * y,
          z = 1 - t,
          k = 1 / (1 + t);
        const X = k * (z * forward[0] + 2 * (x * right[0] + y * up[0])),
          Y = k * (z * forward[1] + 2 * (x * right[1] + y * up[1])),
          Z = k * (z * forward[2] + 2 * (x * right[2] + y * up[2]));
        const s = max(0, X * vert[0] + Y * vert[1] + Z * vert[2]),
          agl = 1 - s,
          haze = agl ** 5,
          sun = max(0, X * sunDirection[0] + Y * sunDirection[1] + Z * sunDirection[2]);
        let dust = 0;
        const B = -0.8676661 * X - 0.1980764 * Y + 0.4559838 * Z;
        if (abs(B) < 0.705) {
          const L = atan2(
              0.4941094 * X - 0.4448296 * Y + 0.7469822 * Z,
              -0.0548756 * X - 0.8734371 * Y - 0.483835 * Z,
            ),
            u = L * 81.48733086 + 255.5,
            v = clamp(asin(B) * 81.48733086 + 63.5, 0, 126.99),
            ix = Math.floor(u),
            iy = Math.floor(v),
            t1 = u - ix,
            t2 = v - iy,
            b = (ix & 511) + iy * 512,
            c = ((ix + 1) & 511) + iy * 512;
          dust =
            ((1 - t2) * ((1 - t1) * milky[b] + t1 * milky[c]) +
              t2 * ((1 - t1) * milky[b + 512] + t1 * milky[c + 512])) *
            0.246 *
            night *
            (1 - 0.83 * haze);
        }
        const burn = twi * (0.32 + 0.68 * sun ** 4),
          mist = (0.18 + 0.82 * sun ** 3) * twi * agl ** 2;
        const grain = (((i * 1619 + j * 9973 + i * j * 173) | 0) % 109) / 109 - 0.5;
        buf[idx] =
          5 + light + 8 * agl + 21 * haze + 18 * haze ** 3 + 1.01 * dust + 38 * burn + 156 * mist + grain * 3;
        buf[idx + 1] =
          12 +
          light +
          17 * agl +
          27 * haze +
          12 * haze ** 3 +
          1.01 * dust +
          63 * burn +
          64 * mist +
          grain * 3;
        buf[idx + 2] =
          29 +
          light +
          25 * agl +
          21 * haze +
          3 * haze ** 3 +
          1.18 * dust +
          108 * burn -
          22 * mist +
          grain * 3;
        if (day > 0) {
          const d = day * (2 - day);
          buf[idx] += (53 + 89 * agl + 68 * sun ** 9 - buf[idx]) * d;
          buf[idx + 1] += (119 + 62 * agl + 44 * sun ** 9 - buf[idx + 1]) * d;
          buf[idx + 2] += (183 + 21 * agl + 18 * sun ** 9 - buf[idx + 2]) * d;
        }
        buf[idx + 3] = 255;
      }
    }
    bg.putImageData(texture, 0, 0);
    g.drawImage(atmos, 0, 0, w, h);
  }
  function halo(x, y, r, c, a, ctx = g) {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, c);
    grad.addColorStop(0.24, c + '69');
    grad.addColorStop(1, c + '00');
    ctx.globalAlpha = a;
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    ctx.globalAlpha = 1;
  }
  const inks = ['#bedaff', '#e9f2ff', '#fff8e4', '#ffdaa6', '#ffb68a'];
  // The text constrains which figures somebody sees. Restricting the
  // illustrations here leaves all catalogue stars at the same positions.
  const chapter = q('[data-book]'),
    scenery = q('[data-scenery]'),
    scenes = q('[data-scenes]');
  const chapterOnly = () => !!observer.trial && !!chapter?.checked;
  const currentTarget = () => (face.value === 'eye' ? 'ice' : face.value === 'zenith' ? 'crown' : face.value);
  function includeFigure(key) {
    if (chapterOnly() && face.value === 'fire') return key === 'crown';
    return !chapterOnly() || observer.trial.focus.includes(key) || currentTarget() === key;
  }
  const matters = () => new Set(maps()
    .filter(f => !chapterOnly() || includeFigure(f.key))
    .flatMap(f => +culture.value === 2 ? groups[f.key].ids : f.ids));
  const firstScenes = {
    davos: {
      chapter: 'Dragonstone · Davos VI',
      weather: 'Clouds',
      stops: [
        ['North window', 'sky', 96],
        ['Lantern', 'lantern', 96],
        ['Half moon', 'luna', 96],
      ],
    },
    dunk: {
      chapter: 'The Sworn Sword',
      weather: 'Weather',
      stops: [
        ['On the road', 'outlook', 74],
        ['Moonrise', 'luna', 120],
        ['Wat’s Wood', 'fire', 239],
      ],
    },
    jon: {
      chapter: 'Castle Black · Jon VII',
      stops: [
        ['Twilight', 'east', 85],
        ['Climbing', 'horse', 175],
      ],
    },
    morning: {
      chapter: 'The Wall · Jon IV',
      stops: [
        ['Nightfall', 'outlook', 85],
        ['First light', 'south', 'start'],
        ['The hilt', 'sword', 'start'],
      ],
    },
    arianne: {
      chapter: 'The Queenmaker',
      stops: [
        ['Moonrise', 'luna', 494],
        ['Crowned', 'maid', 555],
        ['All seven stars', 'maid', 630],
      ],
    },
    passage: { chapter: 'The Thief · Orbit study', stops: [] },
    thief: {
      chapter: 'Skirling Pass · Jon VI',
      stops: [
        ['Watchfire', 'land-0', 426],
        ['The Thief', 'maid', 426],
      ],
    },
    crown: {
      chapter: 'Harrenhal road · Jaime IV',
      weather: 'Pine tree',
      stops: [
        ['Overhead', 'zenith', 'start'],
        ['All four', 'dome', 'start'],
        ['Moon', 'luna', 265],
      ],
    },
    stallion: {
      chapter: 'Castle Black · Jon VII',
      stops: [
        ['Twilight', 'east', 67],
        ['An hour later', 'east', 127],
      ],
    },
    smuggler: {
      chapter: 'Dragonstone · Davos VI',
      weather: 'Clouds',
      stops: [
        ['North', 'sky', 96],
        ['Galley', 'ship', 96],
        ['Moon', 'luna', 96],
      ],
    },
    sam: {
      chapter: 'Blackbird · Samwell II',
      stops: [
        ['The Thief', 'outlook', 60],
        ['North', 'sky', 60],
      ],
    },
    queenmaker: {
      chapter: 'Shandystone · The Queenmaker',
      stops: [
        ['Both', 'south', 755],
        ['Moonmaid', 'maid', 755],
        ['Moon', 'luna', 755],
      ],
    },
    jaime: { chapter: 'Jaime IV', weather: 'Pine tree', stops: [] },
  };
  // Archive the earlier presets as a group. No per-chapter orbital edits
  // are made on the working clock. All hours below are local solar time.
  const datedScenes = { ...firstScenes };
  const atHour = hour => () => minuteAt(hour);
  const moment = mark => mark === 'start' ? openingMinute() : typeof mark === 'function' ? mark() : mark;
  const setStops = (k, stops) => datedScenes[k] = { ...firstScenes[k], stops };
  setStops('thief', [
    ['Rising Moon','luna',atHour(modelHour('thief'))], ['Watchfire','land-0','start'], ['The Thief','maid','start']
  ]);
  setStops('crown', [
    ['Overhead','zenith','start'], ['All four','dome','start'], ['Moon','luna','start']
  ]);
  setStops('stallion', [
    ['Twilight','east','start'], ['An hour later','east',()=>openingMinute()+60]
  ]);
  setStops('smuggler', [
    ['North','sky','start'], ['Galley','ship','start'], ['Moon at '+modelClock.hours.moon,'luna',atHour(modelHour('moon'))]
  ]);
  setStops('sam', [
    ['The Thief','outlook','start'], ['North','sky','start']
  ]);
  setStops('queenmaker', [
    ['The sky','south','start'], ['Moonmaid','maid','start'], ['Moon','luna','start']
  ]);
  let bookScenes = datedScenes;
  const storyViews = {
    thief: {
      name: 'Jon', caption: 'The Thief', title: 'The Thief in the Moonmaid',
      source: 'A Clash of Kings, Jon VI · A Storm of Swords, Jon III',
      openingStep: 1,
      moments: [['Rising Moon', 'luna', modelHour('thief')], ['The Thief', 'maid', modelHour('second')]],
      note: 'Jon sees the Moon climbing over the pass. The red light on the mountainside is a watchfire. Look for the Thief near Spica in the Moonmaid. Choose Rising Moon to see the pass earlier that evening.',
      why: 'Why half past nine?',
      timing: 'At seven the Moon is up. All seven stars of the Moonmaid clear the peaks by nine. Half an hour later the lowest two stand farther above the ridge. Our Thief is Mars. Only later does Ygritte tell Jon what it meant to see him there. It was a good night to steal a woman.',
      reading: 'jon', link: 'From the pass to the Wall',
    },
    morning: {
      name: 'Jon', caption: 'The Sword', title: 'The Sword of the Morning',
      openingStep: 1,
      moments: [-60, 0, 30].map(delta => {
        const hour = stellarTrials.morning.hour + delta / 60;
        return [timeString(hour * 60), 'south', hour];
      }),
      source: 'A Storm of Swords, Jon IV', when: 'Haunted forest at dawn',
      note: 'Before the climb, Jon looks south over the Wall. Find the bright white star in the Sword’s hilt, just above the ice. We chose Rigel.',
      why: 'Why this hour?',
      timing: 'Jon says south. We’ve allowed anything from south-southeast to south-southwest. Try the earlier view to see Rigel east of south, then the later one to see it west of south. We’ve allowed an hour either way, provided it still looks like dawn.',
      reading: 'jon', link: 'From the pass to the Wall',
    },
    stallion: {
      name: 'Jon', caption: 'The Stallion', title: 'The Stallion',
      openingStep: 1,
      moments: [-20, 0, 30].map(delta => {
        const hour = stellarTrials.stallion.hour + delta / 60;
        return [timeString(hour * 60), 'east', hour];
      }),
      source: 'A Storm of Swords, Jon VII', when: 'King’s Tower at dusk',
      note: 'Look southeast from the King’s Tower. Jon watches the Stallion climb. Under Sky, choose Free folk to see the Horned Lord in the same seven stars.',
      why: 'Why so early?',
      timing: 'We’ve allowed an hour either way for dusk. On this short winter day the Sun sets at 14:58. Much earlier than 16:07 it’s still rather light for the fainter stars. Watch how the seven stars climb above the roofs.',
      reading: 'nights', link: 'How the length of a night changes',
    },
    jaime: {
      name: 'Jaime', caption: 'The Crown', title: 'The King’s Crown',
      source: 'A Storm of Swords, Jaime IV',
      note: 'Jaime looks straight up at the King’s Crown. The Stallion rears beside it. Turn to find the Swan and the Moonmaid.',
      why: 'Why this hour?',
      timing: 'The seven stars in the band never pass directly overhead on this road. We added a faint eighth star as the highest jewel. It passes almost overhead at 20:29. Our Moon is a broad crescent. Jaime’s sounds thinner.',
      reading: 'high-crown', link: 'See the eighth star',
    },
    davos: {
      name: 'Davos', caption: 'The Galley', title: 'A smuggler’s sky',
      source: 'A Storm of Swords, Davos VI',
      moments: [['The Galley', 'sky', modelHour('smuggler')], ['The Moon', 'luna', modelHour('moon')]],
      note: 'Face north. The Galley sails west on your left. The Crone’s Lantern glows on your right. Between them the blue eye of the Ice Dragon gives Davos his bearings.',
      why: 'Why show the Moon later?',
      timing: 'At 18:44 all three figures are clear, but stonework hides the Moon. Choose The Moon to see it at eight. Davos sees half a moon. Ours is only a third lit.',
      reading: 'moon', link: 'Where the Moon gives us trouble',
    },
    sam: {
      name: 'Sam', caption: 'The Thief', title: 'The Thief at sea',
      source: 'A Feast for Crows, Samwell II',
      note: 'From the Blackbird, Sam picks out the Thief. Look beside the sail. The red wanderer hangs a little north of west.',
      why: 'How far north?',
      timing: 'Sam mentions stars to the north. At 21:15 our Thief lies only twelve degrees north of west. Later it moves farther north, behind the sail. We imagined the ship’s heading. If Sam means the Thief itself lies due north, we’ve missed it.',
      reading: 'wanderers', link: 'The seven wanderers',
    },
    arianne: {
      name: 'Arianne', caption: 'The Moonmaid', title: 'The Moonmaid crowned',
      source: 'A Feast for Crows, The Queenmaker',
      note: 'When Arianne leaves Shandystone, the Moon has crowned the Moonmaid. At 03:45 all seven stars are in view. Choose Departure to see the crescent above her head at 02:30, as the party sets out.',
      why: 'Why a separate sky?',
      timing: 'We allowed three hours to ride before dawn. On our proposed date, the Moonmaid’s head was still below the horizon then. George gives no phase. We chose the crescent visible from Santa Fe at 2:30 a.m. on 9 December 2001 and show it from Shandystone’s latitude. We have no idea whether George saw it.',
      openingStep: 2,
      moments: [['Departure','maid',2.5], ['On the road','maid',3.25], ['All seven stars','maid',3.75]],
      reading: 'arianne', link: 'The crown at Shandystone',
    },
    dunk: {
      name: 'Dunk', caption: 'The Crown', title: 'The Crown in the west',
      source: 'The Sworn Sword', minute: 239, face: 'west',
      note: 'Smoke from the fire at Wat’s Wood swallows half the King’s Crown. We’ve left the sky clear so you can trace the whole band beneath the Stallion.',
      why: 'Why is the Crown so low?',
      timing: 'Dunk rides in summer, generations before Jaime. We chose a short night and let nearly four hours pass after sunset. By then the Crown has swung down to the west, where Dunk sees the glow of the fire.',
      reading: 'two-crowns', link: 'Two views of the Crown',
    },
  };
  const storyLookout = (key) => staging[key] || Object.keys(stations[chapters[key]].views)[0];
  const storyPath = (key) => storyLookout(key) + '/' + storyViews[key].name.toLowerCase();
  const storiesHere = () => Object.keys(storyViews).filter((key) => chapters[key] === site.value);
  const storyButton = q('[data-story-button]'), storyDialog = q('[data-story-dialog]');
  function storyStep(n,instant=false) {
    const [,view,hour] = storyViews[story].moments[n];
    stop();
    clock = clamp(minuteAt(hour),0,observer.length);
    overview = 'sky';
    look(view,instant || story === 'morning' || story === 'stallion');
  }
  function storyTimes() {
    const bar = q('[data-story-times]');
    const moments = storyViews[story]?.moments;
    bar.hidden = !moments;
    if (!moments) return;
    if (bar.dataset.scene !== story) {
      bar.dataset.scene = story;
      bar.replaceChildren(...moments.map(([title,,hour], n) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = title;
        b.title = title === timeString(hour*60) ? title : timeString(hour*60) + ' · ' + title;
        b.setAttribute('aria-label', title === timeString(hour*60) ? title : title + ' at ' + timeString(hour*60));
        b.onclick = () => storyStep(n);
        return b;
      }));
    }
    for (let i=0;i<moments.length;i++) {
      const [,view,hour] = moments[i];
      const active = face.value===view && abs(clock-minuteAt(hour))<0.51;
      bar.children[i].setAttribute('aria-pressed',String(active));
    }
  }
  function storyControls(note) {
    const choices = storiesHere(), info = storyViews[story] || storyViews[choices[0]];
    const compass = q('[data-return-site]');
    compass.setAttribute('aria-label', story ? 'Return to the story moment' : 'Return to the lookout');
    const explain = q('[data-story-info]');
    explain.hidden = !story;
    if (story) {
      host.dataset.story = info.name.toLowerCase();
      note.hidden = true;
      q('[data-story-caption]').textContent = info.name + ' · ' + info.caption;
      explain.title = 'Read about this view';
      explain.setAttribute('aria-label', 'Read about ' + info.name + ' · ' + info.title);
      q('[data-story-place]').textContent = site.selectedOptions[0].text + ' · ' + info.name;
      q('#story-heading').textContent = info.title;
      q('#story-text').textContent = info.note;
      q('[data-story-source]').textContent = info.source.replace(' · ', '\n');
      const reason = q('[data-reason]');
      reason.open = false;
      reason.querySelector('summary').textContent = info.why;
      q('[data-timing]').textContent = info.timing;
      const essay = q('[data-essay]');
      essay.hash = info.reading;
      essay.textContent = info.link;
      compass.title = 'Revisit ' + info.title + ' (V)';
    } else delete host.dataset.story;
    storyButton.hidden = false;
    storyButton.toggleAttribute('data-library', !info);
    const many = !story && choices.length !== 1;
    const name = info ? info.name + '’s view' + (many ? 's' : '') : 'Stories';
    const label = story ? 'Back to my view' : name;
    q('[data-story-name]').textContent = label;
    storyButton.title = story ? 'Restore my view (Esc)' : !info ? 'Choose a story' : many ? 'Choose a night at the Wall' : info.title + ' · ' + info.source;
    storyButton.setAttribute('aria-label', label + (story || many ? '' : ', ' + info.title));
    if (many) storyButton.setAttribute('aria-haspopup', 'dialog');
    else storyButton.removeAttribute('aria-haspopup');
  }
  function frameStory() {
    stop();
    const scene = storyViews[story];
    if (scene.moments) return storyStep(scene.openingStep ?? 0, true);
    clock = clamp(scene.minute ?? openingMinute(),0,observer.length);
    overview = 'sky';
    look(scene.face || observer.trial.view, true);
  }
  function enterStory(key) {
    if (!Object.hasOwn(storyViews, key)) return;
    // Keep the original lookout and clock even when the reader crosses the map.
    const origin = beforeStory;
    if (story) leaveStory(false);
    beforeStory = origin || {
      place: site.value, face: face.value, clock, az, el, fov, overview, manualZoom,
      tradition: culture.value, ink: opacity.value, lines: show.checked, names: namesOn(), playing,
    };
    story = key;
    site.value = chapters[key];
    culture.value = withThief() ? '1' : '0';
    if (+opacity.value === 0) show.checked = true;
    nameButton.setAttribute('aria-pressed', 'false');
    setObserver();
    stationControls();
    frameStory();
  }
  function leaveStory(restore = true) {
    const saved = beforeStory;
    if (!saved) return;
    if (q('#story-note').open) q('#story-note').close();
    stop();
    anim = null;
    hover = '';
    story = '';
    beforeStory = null;
    site.value = saved.place;
    culture.value = saved.tradition;
    opacity.value = saved.ink;
    show.checked = saved.lines;
    nameButton.setAttribute('aria-pressed', String(saved.names));
    setObserver();
    ({ clock, az, el, fov, overview, manualZoom } = saved);
    if (!restore) return;
    stationControls();
    face.value = saved.face;
    render();
    details(true);
    if (saved.playing) play.click();
  }
  if (visitor) {
    const annotation = q('#story-note');
    q('[data-story-info]').onclick = () => {
      stop();
      q('[data-reason]').open = false;
      annotation.showModal();
      annotation.scrollTop = 0;
    };
    q('[data-story-reset]').onclick = () => {
      annotation.close();
      frameStory();
    };
    function offerStories(all) {
      const entries = all ? Object.keys(storyViews) : storiesHere();
      storyDialog.toggleAttribute('data-library', all);
      q('#story-title').textContent = all ? 'Stories' : 'At the Wall';
      q('[data-story-choices]').replaceChildren(...entries.map((key) => {
        const { name, title, source, when } = storyViews[key];
        const button = document.createElement('button'), caption = document.createElement('small');
        button.type = 'button';
        button.dataset.scene = key;
        button.textContent = title;
        button.title = source;
        const place = site.querySelector('option[value="' + chapters[key] + '"]').text;
        caption.textContent = all ? name + ' · ' + (when || place) : when;
        button.append(caption);
        button.onclick = () => {
          storyDialog.close();
          enterStory(key);
          q('[data-story-info]').focus({ preventScroll: true });
        };
        return button;
      }));
      storyDialog.showModal();
      storyDialog.scrollTop = 0;
    }
    storyButton.onclick = () => {
      if (story) return leaveStory();
      const choices = storiesHere();
      if (choices.length === 1) return enterStory(choices[0]);
      offerStories(!choices.length);
    };
    q('[data-browse-stories]').onclick = () => {
      q('[data-places-dialog]').close();
      offerStories(true);
    };
  }
  function setPlace(key, instant = false) {
    if (story) leaveStory(false);
    if (Object.hasOwn(trials, key)) showWatch(false);
    const wasTrial = observer.trial,
      oldLength = observer.length,
      old = face.value;
    site.value = key;
    if (onRoad()) {
      higher.checked = true;
      closestTonight();
      return;
    }
    setObserver();
    detailExperiment();
    if (observer.trial) {
      stop();
      clock = openingMinute();
      overview = 'sky';
      look(observer.trial.view, instant || key === 'dunk' || dated());
    } else {
      stop();
      if (wasTrial) clock = min(270, observer.length * 0.5);
      else if (!observer.linked) clock = (clock / oldLength) * observer.length;
      // A tracked subject survives travel. Other views open on the local
      // skyline, so a change of place is immediately visible.
      const follow =
        !visitor && !wasTrial &&
        (old === 'eye' ||
          old === 'dome' ||
          old === 'zenith' ||
          old === 'sky' ||
          !!groups[old] ||
          old === 'wandering' ||
          isLight(old));
      overview = 'outlook';
      look(follow ? old : 'outlook', true);
    }
  }
  function stationControls() {
    const k = stationId(),
      base = station(),
      values = Object.entries(base.views),
      book = !!observer.trial;
    const stamp = k + ':' + sceneKey();
    if (perch.dataset.site !== stamp) {
      perch.dataset.site = stamp;
      const place = q('[data-station]'),
        more = values.length > 1;
      place.hidden = !book && more;
      place.textContent = base.views[k];
      q('[data-return-site]').title = 'Return to ' + base.views[k] + ' (V)';
      if (visitor) {
        q('[data-place-name]').textContent = site.selectedOptions[0].text;
        host.dataset.lookout = k;
        storyControls(place);
      }
      q('[data-perch-box]').hidden = !more || book;
      perch.replaceChildren(...values.map(([id, n]) => new Option(n, id)));
      perch.value = k;
      const region = q('[data-land-options]');
      region.label = base.views[k];
      region.replaceChildren(...viewpoint().spots.map(([label], i) => new Option(label, 'land-' + i)));
      face.querySelector('[value="outlook"]').textContent = 'Lookout';
      if (!face.value) face.value = 'outlook';
    }
    if (visitor) return; // A named lookout sets both coordinates.
    const str = geoLabel(observer.lat, 'NS') + ' · ' + geoLabel(observer.lon, 'EW');
    if (coordLabel.textContent !== str) coordLabel.textContent = str;
    coordButton.setAttribute('aria-label', 'Adjust position, ' + str);
  }
  const geo = q('[data-geo-dialog]'),
    geoLat = q('[data-geo-lat]'),
    geoLon = q('[data-geo-lon]');
  if (geo) {
    coordButton.onclick = () => {
      stop();
      const s = station();
      q('[data-geo-heading]').textContent = site.selectedOptions[0].text + ' · ' + s.views[stationId()];
      q('[data-geo-description]').textContent = s.note;
      geoLat.value = observer.lat;
      geoLon.value = observer.lon;
      geo.showModal();
      geo.scrollTop = 0;
      geoLat.focus({ preventScroll: true });
    };
    q('[data-geo-dismiss]').onclick = () => geo.close();
    q('[data-geo-reset]').onclick = () => {
      geoLat.value = station().lat;
      geoLon.value = station().lon;
    };
    geo.querySelector('form').onsubmit = (e) => {
      e.preventDefault();
      const lat = geoLat.valueAsNumber,
        lon = geoLon.valueAsNumber;
      if (lon !== observer.lon && !observer.linked) {
        linkTime.checked = true;
        setObserver();
      }
      const m = clock / observer.length;
      if (lat === station().lat && lon === station().lon) edits.delete(site.value);
      else edits.set(site.value, { lat, lon });
      geo.close();
      setObserver();
      if (!observer.linked) clock = m * observer.length;
      basis();
      track();
      details();
      request();
    };
  }
  perch.onchange = () => {
    posts.set(stationKey(), perch.value);
    stationControls();
    stop();
    look('outlook', true);
  };
  if (linkTime) {
    linkTime.onchange = () => {
      stop();
      const elapsed = mod(solarMinutes(clock) + 720, 1440) - 720 + observer.local.half;
      setObserver();
      clock = clamp(elapsed, 0, observer.length);
      basis();
      track();
      details();
      request();
    };
  }
  const turn = () => story ? frameStory() : look('outlook');
  q('[data-return-site]').onclick = turn;
  if (landButton) {
    landButton.onclick = () => {
      landButton.setAttribute('aria-pressed', String(!terrainOn()));
      nameButton.disabled = !terrainOn();
      details();
      request();
    };
  }
  nameButton.onclick = () => {
    nameButton.setAttribute('aria-pressed', String(!namesOn()));
    request();
  };
  function visitStop(n) {
    const event = bookScenes[site.value]?.stops[n];
    if (!event) return;
    const [, view, mark] = event;
    const m = moment(mark);
    stop();
    clock = m;
    if (view === 'fire' && scenery) scenery.checked = true;
    overview = site.value === 'dunk' ? 'outlook' : 'sky';
    look(view, view === 'outlook');
  }
  const guidePage = q('[data-date]')?.getAttribute('href').split('#')[0];
  const comparison = q('[data-clock-choice]');
  const datedKeys = () => Object.keys(trials).filter(k=>trials[k].day!=null).sort((a,b)=>trials[a].day-trials[b].day);
  function selectSeries(first) {
    trials = first ? earlierTrials : stellarTrials;
    bookScenes = first ? firstScenes : datedScenes;
    if (!comparison) return;
    comparison.value = first ? 'first' : 'stellar';
    const group = q('[data-linked-chapters]');
    group.label = first ? 'First model · Long night' : 'Working stellar chronology';
    // Moving an option can disturb a selected chapter on Safari.
    const save = site.value;
    for (const k of datedKeys()) group.append(site.querySelector('option[value="'+k+'"]'));
    site.value = save;
  }
  if (comparison) {
    selectSeries(false);
    comparison.onchange = () => {
      const first = comparison.value === 'first';
      const target = '#' + (first ? 'first-' : '') + site.value;
      if (location.hash === target) visitLink();
      else location.hash = target;
    };
  }
  function showDates(k) {
    const strip = q('[data-dates]');
    strip.hidden = !dated();
    trialPanel.classList.toggle('dated', !strip.hidden);
    if (strip.hidden) return;
    const entries = datedKeys();
    const i = entries.indexOf(k),
      at = trials[k];
    const label = strip.querySelector('[data-date]');
    const first = trials === earlierTrials;
    const prefix = first ? 'first-' : '';
    label.textContent = first ? (at.example ? 'Try day ' : 'Day ') + at.day :
      (at.example ? 'Try ' : '') + stellarSky.date(at.day) + ' · ' + (at.day ? '+' : '') + at.day;
    label.href = guidePage + (first ? '#first-clock' : '#timeline');
    label.title = (at.example ? 'Illustrative date' : 'Proposed night') +
      (first ? ' · Long night' : ' · Evening of ' + stellarSky.date(at.day,true)) + ' · Read the evidence';
    label.setAttribute('aria-label', label.textContent + '. ' + label.title);
    for (const dir of [-1, 1]) {
      const target = entries[i + dir],
        link = strip.querySelector(dir < 0 ? '[data-earlier]' : '[data-later]');
      link.hidden = !target;
      if (!target) continue;
      const diff = abs(trials[target].day - at.day);
      const text = diff + ' days';
      link.href = '#' + prefix + target;
      link.textContent = (dir < 0 ? '−' : '+') + text;
      link.title =
        text +
        (dir < 0 ? ' earlier · ' : ' later · ') +
        bookScenes[target].chapter +
        (trials[target].example ? ' (example)' : '');
      link.setAttribute('aria-label', link.title);
      link.onclick = (event) => {
        if (
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          location.hash !== '#' + prefix + target
        )
          return;
        event.preventDefault();
        visitLink();
      };
    }
  }
  function setScenePanel() {
    const k = site.value,
      config = bookScenes[k];
    const relevant = face.value === 'crown' || face.value === 'zenith' || k === 'dunk' || onRoad();
    if (!chapter) return false;
    q('[data-eighth]').hidden = !(relevant || (!config && isHigh()));
    q('[data-chapter-box]').hidden = !config;
    q('[data-scenery-box]').hidden = !config?.weather;
    if (config?.weather) {
      const node = q('[data-scene-kind]');
      const word = k === 'dunk' ? (clock < 183 ? 'Clouds' : 'Smoke') : config.weather;
      if (node.textContent !== word) node.textContent = word;
    }
    const state = (trials === earlierTrials ? 'first-' : '') + k;
    if (trialPanel.dataset.mode !== state) {
      trialPanel.dataset.mode = state;
      scenes.hidden = !config || jaime();
      q('[data-chapter]').textContent = config?.chapter || '';
      q('[data-wanderer]').hidden = k !== 'passage';
      showDates(k);
      face.querySelector('[value="east"]').textContent = k === 'stallion' ? (observer.stellar ? 'Southeast' : 'East-southeast') : 'Eastern sky';
      face.querySelector('[value="south"]').textContent = k === 'queenmaker' ? (observer.stellar ? 'Predawn sky' : 'South-east') : 'Southern sky';
      const wrap = q('[data-places]');
      wrap.replaceChildren();
      wrap.hidden = !config?.stops.length;
      for (const [i, [title]] of (config?.stops || []).entries()) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = title;
        b.onclick = () => visitStop(i);
        wrap.append(b);
      }
    }
    if (config)
      for (const [i, b] of [...q('[data-places]').children].entries()) {
        const [, view, mark] = config.stops[i];
        const m = moment(mark);
        const checked = face.value === view && abs(clock - m) < 0.5 && !manualZoom;
        if (b.getAttribute('aria-pressed') !== String(checked))
          b.setAttribute('aria-pressed', String(checked));
      }
    return !!config;
  }
  if (chapter)
    chapter.onchange = () => {
      hover = '';
      details(true);
      request();
    };
  if (scenery)
    scenery.onchange = () => {
      groundKey = '';
      details(true);
      request();
    };
  if (passage)
    passage.onchange = () => {
      stop();
      setObserver();
      clock = openingMinute();
      overview = 'dome';
      look('maid', true);
      details(true);
    };

  function points() {
    const anchors = matters();
    const s = clamp((scale / 620) ** 0.26, 0.82, 1.52),
      earth = +culture.value === 3;
    for (let i = count - 1; i >= 0; i--) {
      const a = stars[i],
        v = a.v,
        m = a.mag,
        z = dot(v, vert);
      if (z <= 0 || dot(v, forward) < -0.65) continue;
      const [x, y] = proj(v);
      if (x < -12 || y < -12 || x > w + 12 || y > h + 12) continue;
      const isEye = i === 46 && !earth,
        isHilt = i === rigel && !earth && groups.sword.ids[0] === rigel,
        hot = culture.value !== '2' && anchors.has(i) && (i !== topJewel || isHigh()),
        fade = clamp((z + 0.01) * 9, 0.03, 1) * clamp((7.35 - m - 4.9 * twi) / 1.8, 0.025, 1);
      if (fade < 0.035 && !hot) continue;
      const col = isEye
        ? '#83dfff'
        : inks[a.bv < 0 ? 0 : a.bv < 0.32 ? 1 : a.bv < 0.75 ? 2 : a.bv < 1.32 ? 3 : 4];
      const r =
        s * (0.39 + 3.1 * exp(-0.51 * (m + 0.2))) +
        (hot ? 0.54 : 0) +
        (isEye ? 0.42 : i === topJewel && hot ? 0.38 : 0);
      const a1 = clamp(0.19 + (6.6 - m) * 0.148, 0.12, 1) * (dark.matches ? 0.95 : 1);
      const alpha = hot ? max(0.87, 0.75 + a1 * 0.25) * max(0.53, fade) : a1 * fade;
      if (alpha > .04) {
        starHits[i*3]=x;
        starHits[i*3+1]=y;
        starHits[i*3+2]=r;
      }
      if (m < 2.8 || hot) {
        halo(x, y, r * (isEye ? 8 : 5.7), col, alpha * (isEye ? 0.77 : hot ? 0.55 : 0.38));
        if (isEye || m < 0.7 || (hot && m < 2.6)) {
          g.fillStyle = col;
          g.globalAlpha = alpha * 0.72;
          g.beginPath();
          const k = r * (isEye ? 4.1 : 2.7);
          g.moveTo(x - k, y);
          g.lineTo(x - r * 0.43, y - r * 0.38);
          g.lineTo(x, y - k * 1.28);
          g.lineTo(x + r * 0.36, y - r * 0.38);
          g.lineTo(x + k, y);
          g.lineTo(x + r * 0.35, y + r * 0.38);
          g.lineTo(x, y + k * 1.28);
          g.lineTo(x - r * 0.43, y + r * 0.38);
          g.closePath();
          g.fill();
        }
      }
      g.globalAlpha = alpha;
      g.fillStyle = col;
      if (r < 0.71) g.fillRect(x - r, y - r, 2 * r, 2 * r);
      else {
        g.beginPath();
        g.arc(x, y, r, 0, 2 * PI);
        g.fill();
      }
      if (isEye || isHilt) {
        g.globalAlpha = alpha;
        g.fillStyle = isHilt ? '#ffffff' : '#e7fcff';
        g.beginPath();
        g.arc(x, y, r * (isHilt ? 0.84 : 0.54), 0, 2 * PI);
        g.fill();
      }
    }
    g.globalAlpha = 1;
  }
  function hash(n) {
    let a = Math.imul(n + 7223, 0x45d9f3b);
    a = Math.imul(a ^ (a >>> 16), 0x45d9f3b);
    return ((a ^ (a >>> 16)) >>> 0) / 4294967296;
  }
  // Cache a mathematical horizon for the unobstructed view.
  const terrain = document.createElement('canvas'),
    land = terrain.getContext('2d');
  let groundKey = '';
  // Foreground phenomena live on the observer's sky. The catalogue keeps
  // rotating behind them. They are illustrative and can be removed entirely.
  const weather = document.createElement('canvas'),
    air = weather.getContext('2d');
  const weatherOn = () => !!scenery?.checked && culture.value !== '2';
  const pineOn = () => weatherOn() && onRoad();
  let airKey = '';
  function billow(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y),
      a = x - i,
      b = y - j;
    const t = a * a * (3 - 2 * a),
      s = b * b * (3 - 2 * b),
      k = i + j * 4027;
    return (
      (hash(k) * (1 - t) + hash(k + 1) * t) * (1 - s) + (hash(k + 4027) * (1 - t) + hash(k + 4028) * t) * s
    );
  }
  function vapour(x, y) {
    return (
      0.52 * billow(x, y) +
      0.26 * billow(x * 2.15 + 5, y * 2.19) +
      0.135 * billow(x * 4.4, y * 4.63 - 5) +
      0.085 * billow(x * 9.2, y * 9.71)
    );
  }
  function obscuration() {
    const davos = atWindow();
    if (!weatherOn() || (!davos && site.value !== 'dunk')) return;
    const rising = clamp((clock - 183) / 56, 0, 1.3);
    const key = [w, h, az, el, site.value, scale, originX, round(clock), night.toFixed(2)].join('_');
    if (airKey !== key) {
      airKey = key;
      const W = atmos.width,
        H = atmos.height;
      weather.width = W;
      weather.height = H;
      const buf = air.createImageData(W, H),
        pix = buf.data;
      const A = az * R,
        sa = sin(A),
        ca = cos(A),
        se = sin(el * R),
        ce = cos(el * R);
      for (let j = 0, k = 0; j < H; j++) {
        const y = (usableHeight / 2 - ((j + 0.5) / H) * h) / scale;
        for (let i = 0; i < W; i++, k += 4) {
          const x = (((i + 0.5) / W) * w - originX) / scale,
            t = x * x + y * y,
            z = 1 - t,
            d = 1 / (1 + t);
          const altitude = (z * se + y * 2 * ce) * d;
          if (altitude < -0.015) continue;
          const radial = z * ce - y * 2 * se,
            N = ca * radial - 2 * x * sa,
            E = sa * radial + 2 * x * ca;
          const a = atan2(E, N) / R,
            b = asin(clamp(altitude, -1, 1)) / R;
          let r = 0,
            g0 = 0,
            bl = 0,
            o = 0;
          if (davos || clock < 224) {
            const u = a + (davos ? 10 : 4);
            const v = b - (davos ? 44.7 : 34) + u * 0.12 + sin(u * 0.22);
            if (abs(u) < 62 && abs(v) < 24) {
              const f =
                vapour((u + clock * 0.055) * 0.099 + 5, v * 0.32) +
                0.28 * vapour(u * 0.17 + clock * 0.016, v * 0.41 - 3) -
                0.14;
              const weight = exp(-((u / 31) ** 2 + (v / 9.3) ** 2));
              const northEye = davos ? clamp((b - 35.3) * 0.28 + abs(a) * 0.044, 0.01, 1) : 1;
              o =
                clamp(weight * (f + 0.34) * 1.75 - 0.13, 0, 0.98) *
                northEye *
                (davos ? 1 : clamp((224 - clock) / 52, 0, 1));
              const shade = clamp(f - 0.25, 0, 0.85) * 47 + 16 * (1 - night);
              r = 23 + shade;
              g0 = 37 + shade;
              bl = 57 + shade;
            }
          }
          if (!davos && rising > 0 && a < 0 && a > -135 && a < -28 && b < 58) {
            const u = a + 84 - b * 0.49;
            const f = vapour((u + 0.3 * b) / 7 + 4, (b - clock * 0.08) / 4.3);
            const field = exp(-((u / (21 - 0.25 * b)) ** 2)),
              fire = exp(-((u / 24) ** 2) - b * 0.16);
            const limit = 25.3 * rising + 7.5 * (f - 0.5) + 1.4 * sin(u * 0.4);
            const density = clamp((limit - b) * 0.47 + 0.45, 0, 1) * clamp(field * (f + 0.44) * 1.38, 0, 1);
            const glow = fire * clamp(rising * 3, 0, 1) * (0.73 + 0.45 * f);
            const rim = b < 6 ? clamp(2 + 2.7 * f - b, 0, 1) * field : 0;
            const soot = clamp(density + glow * 1.3, 0, 0.996) * clamp((57 - b) / 6, 0, 1);
            if (soot > o) {
              o = soot;
              r = 19 + f * 20 + 208 * glow + 67 * rim;
              g0 = 19 + f * 16 + 55 * glow + 72 * rim;
              bl = 29 + f * 11 - 10 * glow;
            }
          }
          pix[k] = r;
          pix[k + 1] = g0;
          pix[k + 2] = bl;
          pix[k + 3] = 255 * o;
        }
      }
      air.putImageData(buf, 0, 0);
    }
    g.drawImage(weather, 0, 0, w, h);
  }
  // A nearby pine in Jaime IV. The boughs and their tips have fixed local
  // bearings. Like the horizon, they belong to the land, never to the plate.
  function pine(xy, g) {
    const x = 220,
      hgt = 52;
    const center = horiz(x * R, 30 * R);
    if (dot(center, forward) < -0.48) return;
    const at = (d, b) => xy(x + d + 0.53 * sin(b * 0.055), b);
    const trace = (pts, c) => {
      g.fillStyle = c;
      g.beginPath();
      for (const [a, b] of pts) g.lineTo(...at(a, b));
      g.closePath();
      g.fill();
    };
    trace(
      [
        [-1, -5],
        [-0.47, 30],
        [-0.13, 50],
        [0, hgt],
        [0.22, 47],
        [0.74, 22],
        [1.24, -5],
      ],
      '#060d15',
    );
    for (let i = 0; i < 80; i++) {
      const y = 2.3 + i * 0.624,
        side = i % 2 ? 1 : -1,
        z = (hgt - y) / hgt;
      const n = () => hash(i * 39 + 4),
        length = side * (0.21 + z ** 0.82 * 15.3) * (0.57 + 0.59 * n());
      const span = abs(length),
        fall = (0.085 + 0.4 * hash(i + 55)) * span;
      const lower = [],
        upper = [];
      for (let k = 0; k <= 66; k++) {
        const u = k / 66,
          d = length * u,
          b = y - fall * u + 0.18 * span * u ** 3;
        const a = hash(135 * i + k),
          b2 = hash(135 * i + k + 68),
          body = (1 - u) ** 0.56 * (0.3 + span * 0.19);
        upper.push([d, b + body * (0.2 + 0.65 * a) + 0.16 * sin(u * 13)]);
        lower.push([d - side * 0.08, b - body * (0.28 + 1.36 * b2 ** 2)]);
      }
      trace([...upper, ...lower.reverse()], i % 4 ? '#060f19' : '#0a1420');
      for (let tip = 0; tip < 9; tip++) {
        const u = 0.12 + tip * 0.093,
          d = length * u,
          b = y - fall * u + 0.18 * span * u ** 3;
        const m = span * 0.11 * (1 - u) * (0.5 + hash(i * 9 + tip));
        trace(
          [
            [d - side * 0.19, b - 0.04],
            [d + side * m, b + m],
            [d + side * 0.21, b - 0.3],
          ],
          '#07101b',
        );
      }
    }
  }

  let loadingTimer = 0;
  function ground() {
    const key = stationId();
    // The highest opaque edge varies from open fields to overhanging arches.
    const peak = max(pineOn() ? 55 : 0, viewpoint().highest ?? viewpoint().ceiling ?? 45);
    const high =
      el > peak &&
      min(dot(inv(0, h), vert), dot(inv(w, h), vert), dot(inv(originX, h), vert)) > sin(peak * R);
    const drawn =
      high ||
      (terrainOn() &&
        observatoryHorizon.paint(
          g,
          key,
          {
            w,
            h,
            x: originX,
            y: usableHeight / 2,
            az,
            el,
            scale,
            twi,
            ratio,
            fast: anim || fingers.size || playing || runningYear,
          },
          request,
        ));
    if (drawn || !terrainOn()) {
      clearTimeout(loadingTimer);
      loadingTimer = 0;
      loading.hidden = true;
    } else if (!loadingTimer) {
      loadingTimer = setTimeout(() => {
        loading.hidden = false;
        loading.textContent = observatoryHorizon.failed.has(stationId())
          ? 'Landscape unavailable'
          : 'Looking from ' + station().views[stationId()] + '…';
      }, 290);
    }
    if (high) return;
    if (!drawn) {
      // The unbroken mathematical horizon is also an observing mode.
      const key = [w, h, originX, az, el, scale].join();
      if (groundKey !== key) {
        groundKey = key;
        terrain.width = round(w);
        terrain.height = round(h);
        const img = land.createImageData(terrain.width, terrain.height),
          pixels = img.data;
        const se = sin(el * R),
          ce = cos(el * R);
        for (let j = 0, k = 0; j < terrain.height; j++) {
          const y = (usableHeight / 2 - j - 0.5) / scale;
          for (let i = 0; i < terrain.width; i++, k += 4) {
            const x = (i + 0.5 - originX) / scale;
            if ((1 - x * x - y * y) * se + 2 * y * ce >= 0) continue;
            pixels[k] = 6;
            pixels[k + 1] = 14;
            pixels[k + 2] = 25;
            pixels[k + 3] = 255;
          }
        }
        land.putImageData(img, 0, 0);
      }
      g.drawImage(terrain, 0, 0, w, h);
    }
    if (terrainOn() && pineOn()) pine((a, b) => proj(horiz(a * R, b * R)), g);
  }
  function behind(v) {
    if (!terrainOn() || !observatoryHorizon.ready(stationId())) return false;
    return observatoryHorizon.occulted(...bearing(v));
  }
  const openLabel = (x, y, r = 0) =>
    !behind(inv(x, y)) && (!r || (!behind(inv(x - r, y)) && !behind(inv(x + r, y))));
  let placeHits = [];
  function locationNames(used) {
    placeHits = [];
    if (
      !terrainOn() ||
      !namesOn() ||
      face.value === 'dome' ||
      el > 69 ||
      !observatoryHorizon.ready(stationId())
    )
      return;
    const fs = clamp(w / 87, 12, 16);
    g.save();
    g.font = fs + 'px Georgia, serif';
    g.fillStyle = '#ffe2ad';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = '#020816';
    g.shadowBlur = 5;
    g.strokeStyle = '#e7c999';
    g.lineWidth = 0.85;
    for (const [i, [name, a, b]] of viewpoint().spots.entries()) {
      const v = horiz(a * R, b * R);
      if (dot(v, forward) < -0.35) continue;
      const [x, y] = proj(v),
        r = g.measureText(name).width * 0.5 + 7;
      if (x < 8 || x > w - 8 || y < 6 || y > usableHeight - 3) continue;
      const spot = [
        [0, 27],
        [0, -30],
        [-r - 8, 20],
        [r + 8, 20],
        [0, -49],
        [0, 51],
      ].find(([dx, dy]) => {
        const l = x + dx,
          t = y + dy;
        return (
          l > r &&
          l < w - r &&
          t > 13 &&
          t < usableHeight - 15 &&
          !used.some(([u, v, sw, dh]) => abs(u - l) < r + sw && abs(v - t) < (dh ?? fs + 9))
        );
      });
      if (!spot) continue;
      const u = x + spot[0],
        v0 = y + spot[1];
      used.push([u, v0, r, fs + 7]);
      placeHits.push([u, v0, r, 'land-' + i]);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(u, v0 - Math.sign(spot[1]) * (fs * 0.6 + 3));
      g.stroke();
      g.beginPath();
      g.arc(x, y, 2, 0, PI * 2);
      g.fill();
      g.lineWidth = 3.5;
      g.strokeStyle = '#060e19b8';
      g.strokeText(name, u, v0);
      g.lineWidth = 0.85;
      g.strokeStyle = '#e7c999';
      g.fillText(name, u, v0);
    }
    g.restore();
  }
  // Silhouette extrema measured on each plate, used only to frame a view.
  // prettier-ignore
  const outline={lantern:[[318,376],[496,78],[504,70],[508,68],[512,68],[518,70],[524,76],[706,378],[668,1250],[664,1258],[510,1432],[354,1254],[336,858]],swan:[[104,614],[222,242],[226,230],[260,182],[266,176],[298,146],[310,136],[328,124],[342,116],[356,110],[372,104],[378,102],[386,100],[392,100],[1084,270],[1090,272],[1102,278],[1116,286],[1158,314],[1164,320],[622,1178],[616,1174],[608,1168],[558,1126],[552,1120]],maid:[[941,707],[929,728],[494,1158],[490,1158],[342,1097],[205,977],[190,955],[170,898],[143,795],[155,468],[249,278],[264,260],[277,251],[391,188],[417,178],[632,182],[685,201],[699,217],[937,663],[943,684]],sword:[[284,1072],[510,92],[512,86],[738,1244],[738,1250],[736,1254],[734,1256],[536,1432],[530,1436],[524,1438],[516,1440],[506,1440],[498,1438],[490,1434],[484,1430],[480,1426],[476,1420],[286,1078],[284,1074]],cat:[[110,642],[120,574],[166,474],[168,472],[472,336],[482,332],[1136,164],[1152,160],[1172,156],[1184,154],[1204,152],[1238,152],[1260,154],[1280,158],[1296,162],[1314,168],[1324,172],[1340,180],[1350,186],[1364,196],[1374,204],[1386,216],[1394,226],[1402,238],[1412,258],[1418,276],[1420,288],[1420,310],[1380,766],[1378,782],[1376,786],[1374,788],[1370,790],[1364,792],[1352,794],[266,842],[220,842],[192,838],[184,836],[182,832],[110,654]],sow:[[118,526],[120,522],[370,216],[732,136],[804,134],[1124,138],[1172,156],[1176,158],[1206,180],[1310,262],[1394,330],[1422,356],[1424,358],[1434,392],[1436,402],[1436,412],[1394,758],[1392,762],[1372,792],[1370,794],[1366,796],[1358,798],[1340,800],[446,810],[406,810],[134,560],[126,552],[122,546],[120,542],[118,536]],ghost:[[88,480],[94,468],[102,456],[110,446],[126,430],[136,422],[142,418],[152,412],[758,82],[762,80],[774,76],[790,72],[800,72],[806,74],[812,78],[828,92],[836,100],[842,108],[846,114],[910,218],[1134,614],[1138,626],[1140,636],[1140,664],[1066,728],[986,792],[526,1142],[296,1042],[204,970],[202,964]],"high-crown":[[46,968],[48,960],[72,866],[422,222],[510,122],[512,122],[596,216],[600,222],[950,866],[976,966],[976,974],[974,980],[874,1210],[870,1216],[856,1230],[848,1236],[836,1244],[826,1250],[790,1268],[776,1274],[754,1282],[742,1286],[714,1294],[688,1300],[668,1304],[642,1308],[610,1312],[588,1314],[554,1316],[468,1316],[434,1314],[412,1312],[394,1310],[380,1308],[344,1302],[334,1300],[316,1296],[308,1294],[280,1286],[268,1282],[252,1276],[232,1268],[196,1250],[172,1234],[162,1226],[154,1218],[148,1210],[48,980],[46,972]],"hanging-cradle":[[148,1074],[150,1058],[152,1048],[178,968],[186,944],[490,158],[492,154],[502,144],[506,142],[522,142],[530,146],[638,246],[642,250],[646,256],[672,308],[830,1066],[832,1078],[836,1130],[836,1142],[832,1154],[766,1254],[758,1266],[752,1274],[728,1298],[718,1306],[706,1314],[696,1320],[672,1332],[652,1340],[628,1348],[596,1356],[586,1358],[560,1362],[542,1364],[508,1366],[468,1366],[442,1364],[424,1362],[400,1358],[380,1354],[358,1348],[334,1340],[324,1336],[310,1330],[302,1326],[288,1318],[270,1306],[260,1298],[238,1276],[230,1266],[150,1150],[148,1144]],"ship":[[1914,506],[1624,628],[1124,766],[990,766],[104,764],[102,762],[60,456],[62,444],[70,416],[82,392],[94,374],[116,352],[642,20],[934,60],[1628,284]],"ice":[[1476,308],[1066,570],[364,942],[330,952],[250,954],[238,952],[200,942],[166,926],[146,912],[116,882],[100,858],[88,832],[80,802],[26,328],[36,26],[44,24],[70,20],[336,42],[1310,234],[1462,292],[1468,296],[1470,298],[1474,304]],"rider":[[1500,522],[1500,526],[1498,530],[322,954],[264,956],[236,952],[202,942],[172,928],[148,912],[116,880],[100,856],[88,830],[82,810],[24,338],[56,32],[72,28],[106,24],[342,42],[1156,198],[1164,202],[1378,362],[1398,382],[1496,510],[1498,514]],"crown":[[1200,542],[1200,550],[1196,562],[1054,834],[1050,840],[1042,848],[1010,870],[928,908],[810,940],[574,956],[466,944],[326,908],[244,870],[214,850],[198,834],[56,560],[54,554],[54,552],[54,538],[82,414],[454,310],[800,308],[1170,414]],"cradle":[[1170,828],[1170,846],[1168,852],[1158,872],[1134,904],[1082,954],[1006,1006],[888,1060],[776,1090],[606,1104],[500,1094],[354,1056],[250,1008],[166,950],[122,908],[92,868],[84,852],[82,844],[82,830],[136,460],[150,408],[174,358],[204,316],[236,284],[278,254],[332,228],[386,212],[478,200],[488,200],[506,204],[1066,472],[1076,482],[1078,486]],"stallion":[[1082,500],[1082,508],[1064,578],[634,1162],[632,1164],[580,1164],[208,1104],[206,1102],[200,1092],[178,1040],[48,392],[46,378],[48,346],[56,320],[62,308],[76,288],[88,276],[138,240],[158,230],[710,74],[892,66],[906,80],[1080,494]],"lord":[[1094,186],[1032,1204],[1030,1206],[1006,1212],[466,1224],[454,1222],[396,1190],[386,1184],[382,1180],[60,696],[54,684],[48,662],[30,380],[32,376],[48,360],[526,64],[604,30],[1090,178],[1092,180]]};
  // The catalogue defines the sky. Each master drawing supplies measured
  // landmarks in its own pixel space. The suspended cradle faces right on
  // the dome, so its horizontal coordinates are measured from the right edge.
  // The observer, time, zoom and tradition never alter an anchor direction.
  // prettier-ignore
  const landmarks = skyModel.illustrations;
  const shipIDs = [36, 79, 83, 229, 33, 69, 38],
    iceIDs = [46, 743, 637, 690, 1522, 178, 54],
    crownIDs = [605, 343, 67, 433, 1010, 600, 1547];
  const centre = (ids) => unit(ids.map(V).reduce((a, b) => add(a, b)));
  const horseIDs = [278, 198, 152, 458, 125, 192, 260],
    herCenter = eq(256 * R, 32 * R);
  const groups = {
    lantern: {
      ids: [237, 110, 573, 157],
      hip: [8886, 6686, 12777, 14328],
      names: ['Crone’s Lantern', 'Crone’s Lantern', '', 'Double Cluster'],
      labels: ['Segin', 'Ruchbah', 'θ Per', 'γ Per'],
      trace: [0, 1, 2, 3, 0],
      more: [],
      compare: [
        [73, 70, 62, 110, 237],
        [573, 34, 157, 388],
      ],
      center: eq(35.18 * R, 57.13 * R),
      x: cross(eq(35.18 * R, 57.13 * R), [0, 0, 1]),
      offset: [0, 0],
      gain: 1.04,
    },
    swan: {
      ids: [18, 64, 184, 154, 88, 212, 461],
      hip: [102098, 100453, 95947, 97165, 102488, 104732, 98110],
      names: ['The Swan', 'The Swan', '', 'Cygnus'],
      labels: ['Deneb', 'Sadr', 'Albireo', 'Fawaris', 'Aljanah', 'ζ Cyg', 'η Cyg'],
      trace: [0, 1, 6, 2],
      more: [[3, 1, 4, 5]],
      compare: [
        [18, 64, 461, 184],
        [154, 64, 88, 212],
      ],
      center: eq(304 * R, 37 * R),
      x: cross(eq(304 * R, 37 * R), [0, 0, 1]),
      offset: [0, 0],
      gain: 1,
    },
    maid: {
      ids: [14, 248, 262, 271, 559, 620, 795],
      hip: [65474, 66249, 63090, 61941, 69701, 69427, 64238],
      names: ['Moonmaid', 'Moonmaid', '', 'Virgo'],
      labels: ['Spica', 'Heze', 'Minelauva', 'Porrima', 'Syrma', 'Kang', 'θ Vir'],
      trace: [2, 3, 6, 0],
      more: [[6, 1, 4, 5, 6]],
      compare: [
        [14, 795, 271, 262, 137],
        [271, 248, 559],
        [14, 620],
      ],
      center: eq(201 * R, -4 * R),
      x: cross(eq(201 * R, -4 * R), [0, 0, 1]),
      offset: [0, 0],
      gain: 1,
    },
    sword: {
      ids: [6, 316, 126, 122, 29, 72, 8],
      hip: [24436, 24674, 23875, 26241, 26311, 25930, 27989],
      names: ['Sword of the Morning', 'Sword of the Morning', '', 'Orion'],
      labels: ['Rigel', 'τ Ori', 'Cursa', 'Hatysa', 'Alnilam', 'Mintaka', 'Betelgeuse'],
      trace: [0, 1, 4, 6, 5, 1],
      more: [[3, 2]],
      compare: [
        [8, 26, 72, 29, 31, 8],
        [6, 72],
        [31, 51, 6],
        [29, 122],
      ],
      center: eq(83.7 * R, -0.4 * R),
      x: cross(eq(83.7 * R, -0.4 * R), [0, 0, 1]),
      offset: [0, 0],
      gain: 1,
    },
    cat: {
      ids: [60, 94, 542, 414, 71, 21, 290, 267, 451, 717],
      hip: [57632, 54872, 57380, 51624, 50583, 49669, 47508, 50335, 48455, 46750],
      names: ['Shadowcat', 'Shadowcat', '', 'Leo'],
      labels: [
        'Denebola',
        'Zosma',
        'ν Vir',
        'ρ Leo',
        'Algieba',
        'Regulus',
        'Subra',
        'Adhafera',
        'Rasalas',
        'Alterf',
      ],
      trace: [0, 1, 4, 7, 8, 9],
      more: [
        [2, 1],
        [3, 4, 5, 6],
      ],
      compare: [
        [60, 94, 71, 280, 21, 233, 60],
        [94, 233],
        [71, 267, 451, 165, 717],
      ],
      center: eq(160 * R, 17 * R),
      x: cross(eq(160 * R, 17 * R), [0, 0, 1]),
      offset: [0, 0],
      gain: 1,
    },
    sow: {
      ids: [688, 279, 1210, 172, 182, 404],
      hip: [55203, 55219, 55266, 54539, 50801, 53229],
      names: ['The Sow', 'The Sow', '', 'Ursa Major & Leo Minor'],
      labels: ['Alula Australis', 'Alula Borealis', '55 UMa', 'ψ UMa', 'Tania Australis', 'Praecipua'],
      trace: [0, 1, 2, 3, 4],
      more: [[2, 5]],
      compare: [
        [688, 279, 172, 182, 266],
        [881, 631, 404],
      ],
      center: eq(162 * R, 39 * R),
      x: cross(eq(162 * R, 39 * R), [0, 0, 1]),
      offset: [0, 0],
      gain: 1.27,
    },
    ghost: {
      ids: [658, 758, 786, 1171, 1224, 1474],
      hip: [64394, 60742, 64241, 60202, 61394, 62763],
      names: ['Ghost', 'Ghost', '', 'Coma Berenices'],
      labels: ['β Com', 'Al Dafirah', 'Diadem', '11 Com', '23 Com', '31 Com'],
      trace: [2, 5, 0, 1],
      more: [[5, 4, 3]],
      compare: [
        [758, 658, 786],
        [758, 1291, 1475, 1224],
      ],
      center: eq(191 * R, 24 * R),
      x: cross(eq(191 * R, 24 * R), [0, 0, 1]),
      offset: [0, 0],
      gain: 1.09,
    },
    ship: {
      ids: shipIDs,
      hip: [54061, 53910, 58001, 59774, 62956, 65378, 67301],
      names: ['The Galley', 'The Galley', '', 'Big Dipper'],
      labels: ['Dubhe', 'Merak', 'Phecda', 'Megrez', 'Alioth', 'Mizar', 'Alkaid'],
      trace: [6, 5, 4, 3, 2, 1, 0, 3],
      center: centre(shipIDs),
      x: add(V(79), V(38), -1),
      offset: [-0.43, 1.81],
    },
    ice: {
      ids: iceIDs,
      hip: [11767, 85822, 82080, 77055, 79822, 75097, 72607],
      names: ['Ice Dragon', 'Ice Dragon & rider', '', 'Little Dipper'],
      labels: ['Polaris', 'Yildun', 'ε UMi', 'ζ UMi', 'η UMi', 'Pherkad', 'Kochab'],
      trace: [0, 1, 2, 3, 4, 5, 6, 3],
      center: centre(iceIDs),
      x: add(V(46), V(178), -1),
      offset: [3.64, 1.3],
    },
    crown: {
      ids: crownIDs,
      hip: [76127, 75695, 76267, 76952, 77512, 78159, 78493],
      names: ['King’s Crown', 'The Cradle', '', 'Corona Borealis'],
      labels: ['θ CrB', 'Nusakan', 'Alphecca', 'γ CrB', 'δ CrB', 'ε CrB', 'ι CrB'],
      trace: [0, 1, 2, 3, 4, 5, 6],
      center: V(605),
      x: cross(V(605), [0, 0, 1]),
      offset: [-2.78, -1.57],
    },
    horse: {
      ids: horseIDs,
      hip: [81833, 84380, 81693, 83207, 80816, 84379, 86974],
      names: ['The Stallion', 'The Horned Lord', '', 'Hercules'],
      labels: ['η Her', 'π Her', 'ζ Her', 'ε Her', 'Kornephoros', 'Sarin', 'μ Her'],
      trace: [6, 5, 4, 2, 0, 1, 3, 2],
      center: herCenter,
      x: cross(herCenter, [0, 0, 1]),
      offset: [-0.4, -2.8],
    },
  };
  // Preserve the Earth chart before applying either Westerosi tracing.
  for (const [key, config] of Object.entries(skyModel.constellations)) {
    const g = groups[key];
    if (!g.compare) g.compare = figurePaths({ ...g, key }, true);
    g.ids.splice(0, g.ids.length, ...config.stars.map(s => s.index));
    g.hip = config.stars.map(s => s.hip);
    g.labels = config.stars.map(s => s.label);
    g.names[0] = config.southron;
    g.names[1] = config.freeFolk;
    [g.trace, ...g.more] = config.lines;
    if (JSON.stringify(config.stars.map(s=>s.index)) !== JSON.stringify(stockSky.constellations[key].stars.map(s=>s.index))) {
      g.center = centre(g.ids);
      g.x = cross(g.center, [0,0,1]);
    }
  }
  // Supply articles for the stock Westerosi names only.
  for (const group of Object.values(groups)) {
    for (const i of [0,1]) {
      if (/^(Ghost|Moonmaid|Ice Dragon(?: & rider)?|King’s Crown|Crone’s Lantern|Sword of the Morning|Shadowcat)$/.test(group.names[i]))
        group.names[i]='The '+group.names[i];
    }
  }
  // Thin-plate spline in the tangent plane. Normalized coordinates keep both
  // solves well conditioned. The last three equations enforce affine precision.
  function fit(uv, xy) {
    const n = uv.length,
      m = n + 3;
    function kernel(x, y, p) {
      const rr = (x - p[0]) ** 2 + (y - p[1]) ** 2;
      return rr === 0 ? 0 : rr * Math.log(rr);
    }
    function basisAt(x, y) {
      return [...uv.map((p) => kernel(x, y, p)), 1, x, y];
    }
    const a = uv.map(([x, y], i) => [...basisAt(x, y), ...xy[i]]);
    for (let j = 0; j < 3; j++) a.push([...uv.map((_, i) => a[i][n + j]), 0, 0, 0, 0, 0]);
    for (let i = 0; i < m; i++) {
      let b = i;
      for (let j = i + 1; j < m; j++) if (abs(a[j][i]) > abs(a[b][i])) b = j;
      [a[i], a[b]] = [a[b], a[i]];
      const pivot = a[i][i];
      if (abs(pivot) < 1e-12) throw new Error('Degenerate illustration landmarks');
      for (let k = i; k < m + 2; k++) a[i][k] /= pivot;
      for (let j = 0; j < m; j++)
        if (j !== i) {
          const f = a[j][i];
          for (let k = i; k < m + 2; k++) a[j][k] -= f * a[i][k];
        }
    }
    return (x, y) => {
      const t = basisAt(x, y);
      let X = 0,
        Y = 0;
      for (let i = 0; i < m; i++) {
        X += t[i] * a[i][m];
        Y += t[i] * a[i][m + 1];
      }
      return [X, Y];
    };
  }
  function plate(key, art, W, H, titles, model = groups[key]) {
    const { ids, center: c, x, offset } = model;
    const u = unit(add(x, c, -dot(x, c))),
      v = cross(u, c);
    const grid = (a, b) => unit(add(add(c, u, a), v, b)),
      pins = landmarks[art];
    const target = ids.map(V).map((s) => [dot(s, u) / dot(s, c), dot(s, v) / dot(s, c)]);
    const plane = fit(
      pins.map(([x, y]) => [x / W, y / W]),
      target,
    );
    // Map the whole sword with one similarity in the tangent plane. The tip
    // and guard are fixed stars. Blend into the cloth warp outside the weapon.
    const ray = (x, y) => {
      const pt = plane(x / W, y / W);
      if (art !== 'lord') return grid(...pt);
      const [X,Y] = pins[2], dx = pins[0][0]-X, dy = pins[0][1]-Y;
      const a = ((x-X)*dx+(y-Y)*dy)/(dx*dx+dy*dy);
      const b = ((x-X)*dy-(y-Y)*dx)/(dx*dx+dy*dy);
      const [cx,cy] = target[2], u = target[0][0]-cx, v = target[0][1]-cy;
      const t = clamp((x-890)/90,0,1)*clamp((865-y)/145,0,1);
      return grid(pt[0]*(1-t)+t*(cx+a*u-b*v),pt[1]*(1-t)+t*(cy+a*v+b*u));
    };
    const center = grid(offset[0] * R, offset[1] * R);
    // Insert the actual knots as vertices, including subpixel eye positions.
    // Bound the gaps in the rest of the mesh for smooth stereographic projection.
    function axis(k, extent) {
      const split = [...new Set([0, ...pins.map((p) => p[k]), extent])].sort((a, b) => a - b),
        list = [0];
      for (let i = 1; i < split.length; i++) {
        const lo = split[i - 1],
          hi = split[i],
          n = Math.ceil((hi - lo) / (W / (art === 'lord' ? 48 : 13)));
        for (let j = 1; j < n; j++) list.push(lo + ((hi - lo) * j) / n);
        list.push(hi);
      }
      return list;
    }
    const xs = axis(0, W),
      ys = axis(1, H),
      vertices = ys.flatMap((y) => xs.map((x) => ({ x, y, v: ray(x, y), X: 0, Y: 0 })));
    const triangles = [];
    for (let i = 0; i < ys.length - 1; i++)
      for (let j = 0; j < xs.length - 1; j++) {
        const n = i * xs.length + j,
          a = vertices[n],
          b = vertices[n + 1],
          d = vertices[n + xs.length],
          e = vertices[n + xs.length + 1];
        triangles.push([a, b, d], [e, d, b]);
      }
    for (let i = 0; i < ids.length; i++) {
      const [x, y] = pins[i],
        knot = vertices[ys.indexOf(y) * xs.length + xs.indexOf(x)];
      if (hypot(...add(knot.v, V(ids[i]), -1)) > 1e-9) throw new Error('Star registration error in ' + art);
    }
    const ext = max(...vertices.map((p) => acos(clamp(dot(p.v, center), -1, 1)))) / R;
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth !== W || img.naturalHeight !== H)
        throw new Error('Unexpected image dimensions: ' + art);
      request();
    };
    img.onerror = () => {
      readout.textContent = 'Could not open the ' + art + ' drawing.';
    };
    const plateURL = 'plates/' + art + '.png';
    if (!visitor) img.src = plateURL;
    const reflected = art === 'hanging-cradle';
    const edge = outline[art].map(([x, y]) => ray(reflected ? W - x : x, y));
    // Trace additional stars only after fitting the original illustration.
    // They describe the outline without moving any of the registration points.
    const config = skyModel.constellations[key];
    const drawing = config.variants?.[art] || config;
    const extra = drawing.extraStars || [];
    return {
      ...model,
      ids: ids.concat(extra.map(s => s.index)),
      hip: model.hip.concat(extra.map(s => s.hip)),
      labels: model.labels.concat(extra.map(s => s.label)),
      trace: drawing.lines[0],
      more: drawing.lines.slice(1),
      key,
      art,
      img,
      plateURL,
      reflected,
      W,
      H,
      center,
      vertices,
      triangles,
      ext,
      pins,
      ray,
      titles: titles.concat(extra.map(s => s.landmark)),
      edge,
    };
  }
  const galley = plate('ship', 'ship', 1942, 809, [
    'Pennant',
    'Bow',
    'Bow oar',
    'Forward rail',
    'Midship rail',
    'Aft rail',
    'Stern oar',
  ]);
  const ice = plate('ice', 'ice', 1536, 1024, [
    'Dragon’s eye',
    'Crest',
    'Wing joint',
    'Tail root',
    'Tail ridge',
    'Outer coil',
    'Lower coil',
  ]);
  const rider = plate('ice', 'rider', 1536, 1024, [
    'Rider’s eye',
    'Cloak',
    'Wing rib',
    'Tail root',
    'Tail ridge',
    'Outer coil',
    'Lower coil',
  ]);
  const coronet = plate('crown', 'crown', 1254, 1254, [
    'Right fleur-de-lis',
    'Right rim',
    'Lower band',
    'Centre jewel',
    'Inner band',
    'Left rim',
    'Left fleur-de-lis',
  ]);
  const cradle = plate('crown', 'cradle', 1254, 1254, [
    'Bedpost',
    'Rocker tip',
    'Right foot',
    'Rocker base',
    'Rocker',
    'Left foot',
    'Hood',
  ]);
  const stallion = plate('horse', 'stallion', 1254, 1254, [
    'Eye',
    'Mane',
    'Elbow',
    'Withers',
    'Hind hoof',
    'Tail root',
    'Tail plume',
  ]);
  const lord = plate('horse', 'lord', 1225, 1284, [
    'Sword tip',
    'Antler',
    'Guard',
    'Buckle',
    'Leading boot',
    'Hem',
    'Cloak',
  ]);
  // An optional eighth landmark extends the same seven-star bowl northward.
  // Both forms always use the identical catalogue vectors, including the upper star.
  const baseCrown = groups.crown;
  const arched = {
    ...baseCrown,
    ids: [...baseCrown.ids, topJewel],
    hip: [...baseCrown.hip, 76307],
    labels: [...baseCrown.labels, 'μ CrB'],
    offset: [-2.38, -1.15],
  };
  const royal = plate(
    'crown',
    'high-crown',
    1024,
    1536,
    [
      'Inner lily',
      'Right lily',
      'Lower band',
      'Centre jewel',
      'Inner band',
      'Left rim',
      'Left lily',
      'High jewel',
    ],
    arched,
  );
  const hanging = plate(
    'crown',
    'hanging-cradle',
    1024,
    1536,
    ['Hood', 'Right knot', 'Head', 'Base', 'Rim', 'Foot', 'Bedpost', 'Hanging ring'],
    arched,
  );
  const lantern = plate('lantern', 'lantern', 1024, 1536, [
    'Left rivet',
    'Right rivet',
    'Right foot',
    'Left foot',
  ]);
  const swan = plate('swan', 'swan', 1254, 1254, [
    'Tail',
    'Shoulder',
    'Eye',
    'Far wing',
    'Near wing',
    'Longest feather',
    'Neck',
  ]);
  const maid = plate('maid', 'maid', 1024, 1536, [
    'Tip of the silk',
    'Trailing fingertips',
    'Hair',
    'Eye',
    'Trailing toes',
    'Pointed toes',
    'Clasp',
  ]);
  const sword = plate('sword', 'sword', 1024, 1536, [
    'Pommel',
    'Grip',
    'Low quillon',
    'High quillon',
    'Left edge',
    'Right edge',
    'Point',
  ]);
  const cat = plate('cat', 'cat', 1536, 1024, [
    'Eye',
    'Shoulder',
    'Front paw',
    'Tucked paw',
    'Haunch',
    'Hock',
    'Back paw',
    'Tail root',
    'Tail arch',
    'Tail curl',
  ]);
  const sow = plate('sow', 'sow', 1536, 1024, ['Snout', 'Eye', 'Ear', 'Rump', 'Hind hoof', 'Forehoof']);
  const ghost = plate('ghost', 'ghost', 1254, 1254, [
    'Hood',
    'Right sleeve',
    'Left sleeve',
    'Frayed hem',
    'Fold',
    'Clasp',
  ]);
  const shared = [lantern, swan, maid, sword, cat, sow, ghost];
  const maps = () =>
    +culture.value === 1
      ? [galley, rider, isHigh() ? hanging : cradle, lord, ...shared]
      : [galley, ice, isHigh() ? royal : coronet, stallion, ...shared];
  const centerOf = (f) => f.center;

  // Render grey-on-black plates in a separate pass. Screen blending cannot dim
  // a single star. The catalogue itself is the last celestial layer painted.
  const inkLayer = document.createElement('canvas'),
    ink = inkLayer.getContext('2d', { alpha: false });
  let highlight = null;
  let illustrations;
  function triangle(a, b, c, plate, image) {
    const loX = min(a.X, b.X, c.X),
      hiX = max(a.X, b.X, c.X),
      loY = min(a.Y, b.Y, c.Y),
      hiY = max(a.Y, b.Y, c.Y);
    if (loX > w || hiX < 0 || loY > h || hiY < 0) return;
    const xx = (b.X - a.X) / (b.x - a.x),
      yx = (b.Y - a.Y) / (b.x - a.x),
      xy = (c.X - a.X) / (c.y - a.y),
      yy = (c.Y - a.Y) / (c.y - a.y);
    // Cover the anti-aliased boundary shared with the neighbouring triangle.
    // Expand by a fixed distance parallel to each edge, using the incenter.
    const ab = hypot(a.X - b.X, a.Y - b.Y),
      bc = hypot(b.X - c.X, b.Y - c.Y),
      ca = hypot(c.X - a.X, c.Y - a.Y);
    const per = ab + bc + ca;
    const cx = (bc * a.X + ca * b.X + ab * c.X) / per,
      cy = (bc * a.Y + ca * b.Y + ab * c.Y) / per;
    const area = abs((b.X - a.X) * (c.Y - a.Y) - (b.Y - a.Y) * (c.X - a.X));
    if (area < 0.006) return;
    const f = 1 + min(0.42, (0.67 * per) / (ratio * area));
    ink.save();
    ink.beginPath();
    ink.moveTo(cx + f * (a.X - cx), cy + f * (a.Y - cy));
    ink.lineTo(cx + f * (b.X - cx), cy + f * (b.Y - cy));
    ink.lineTo(cx + f * (c.X - cx), cy + f * (c.Y - cy));
    ink.closePath();
    ink.clip();
    ink.transform(xx, yx, xy, yy, a.X - xx * a.x - xy * a.y, a.Y - yx * a.x - yy * a.y);
    const u = max(0, min(a.x, b.x) - 14),
      v = max(0, min(a.y, c.y) - 14);
    const dw = min(plate.W, max(a.x, b.x) + 14) - u,
      dh = min(plate.H, max(a.y, c.y) + 14) - v;
    if (plate.reflected) {
      ink.translate(plate.W, 0);
      ink.scale(-1, 1);
    }
    const left = plate.reflected ? plate.W - u - dw : u;
    ink.drawImage(image, left, v, dw, dh, left, v, dw, dh);
    ink.restore();
  }
  function bounded(points) {
    let a = Infinity,
      b = Infinity,
      c = -Infinity,
      d = -Infinity;
    for (const [x, y] of points) {
      a = min(a, x);
      b = min(b, y);
      c = max(c, x);
      d = max(d, y);
    }
    return [a, b, c, d];
  }
  function paintPlate(f, alpha) {
    if (!alpha) return;
    if (inkLayer.width !== canvas.width || inkLayer.height !== canvas.height) {
      inkLayer.width = canvas.width;
      inkLayer.height = canvas.height;
      ink.setTransform(ratio, 0, 0, ratio, 0, 0);
      ink.imageSmoothingQuality = 'medium';
    }
    const points = f.vertices.map((p) => {
      const t = proj(p.v);
      p.X = t[0];
      p.Y = t[1];
      return t;
    });
    const [x0, y0, x1, y1] = bounded(points);
    const a = max(0, Math.floor(x0 * ratio) - 3),
      b = max(0, Math.floor(y0 * ratio) - 3);
    const sw = min(canvas.width, Math.ceil(x1 * ratio) + 3) - a,
      sh = min(canvas.height, Math.ceil(y1 * ratio) + 3) - b;
    if (sw <= 0 || sh <= 0) return;
    // Load only plates reaching this visitor's field of view, including after a turn.
    const image = illustrations?.imageFor(f) || f.img;
    if (!image.hasAttribute('src')) image.src = f.plateURL;
    if (!image.complete || image.naturalWidth !== f.W || image.naturalHeight !== f.H) return;
    ink.fillStyle = '#000';
    ink.fillRect((a - 1) / ratio, (b - 1) / ratio, (sw + 2) / ratio, (sh + 2) / ratio);
    for (const [p, t, r] of f.triangles) triangle(p, t, r, f, image);
    g.save();
    g.globalCompositeOperation = 'screen';
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (let gain = alpha; gain > 0; gain -= 1) {
      g.globalAlpha = min(1, gain);
      g.drawImage(inkLayer, a, b, sw, sh, a, b, sw, sh);
    }
    g.restore();
  }
  function line(vectors) {
    g.beginPath();
    for (let i = 0; i < vectors.length; i++) {
      const v = vectors[i];
      if (dot(v, forward) < -0.7) return;
      const p = proj(v);
      if (i) g.lineTo(...p);
      else g.moveTo(...p);
    }
    g.stroke();
  }
  // Both the dome and the illustrated guide count the very same segments.
  // All returned indices refer to the full catalogue, including the comparison
  // stars which are not part of the Westerosi drawing.
  function figurePaths(f, earth) {
    if (earth && f.compare) return f.compare;
    const branches =
      earth && f.key === 'horse'
        ? [
            [4, 2, 0, 1, 3, 2],
            [3, 5, 6],
          ]
        : [f.trace, ...(f.more || [])];
    return branches.map((path) => path.map((i) => f.ids[i]));
  }
  function guides(f, earth) {
    g.save();
    g.lineWidth = earth ? 1.15 : 0.92;
    g.strokeStyle = earth ? '#b3dbf5' : '#ffd78a';
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.globalAlpha = earth ? 0.78 : 0.76;
    if (!earth) g.setLineDash([2.4, 3.8]);
    for (const path of figurePaths(f, earth)) line(path.map(V));
    if (show.checked) {
      g.setLineDash([]);
      g.strokeStyle = '#ffdc96';
      g.globalAlpha = 0.96;
      g.lineWidth = 0.85;
      for (const id of f.ids) {
        if (dot(V(id), vert) < 0) continue;
        const [x, y] = proj(V(id));
        let r = id === 46 ? 8 : clamp(scale / 230, 4.7, 7);
        if (face.value === 'dome' && id !== 46 && id !== topJewel) {
          const nearest = min(
            ...f.ids
              .filter((i) => i !== id)
              .map((i) => {
                const [u, v] = proj(V(i));
                return hypot(u - x, v - y);
              }),
          );
          r = min(r, nearest * 0.43);
          if (r < 1.65) continue;
        }
        g.beginPath();
        g.arc(x, y, r, 0, 2 * PI);
        g.stroke();
      }
      if (f === galley && fov >= 48) {
        // Great circle through the two pointer stars. It passes close to Polaris.
        const from = V(79),
          to = V(36),
          u = unit(add(to, from, -dot(from, to)));
        const ray = Array.from({ length: 44 }, (_, k) =>
          add(mul(from, cos((5.75 + 0.64 * k) * R)), u, sin((5.75 + 0.64 * k) * R)),
        );
        g.lineWidth = 0.85;
        g.globalAlpha = 0.6;
        g.strokeStyle = '#c2dfeb';
        g.setLineDash([2.4, 5.3]);
        line(ray);
      }
    }
    g.restore();
  }
  function drawFigures() {
    hit = [];
    const list = maps(),
      mode = +culture.value;
    if (mode === 2) {
      highlight = null;
      if (show.checked) for (const f of list) if (includeFigure(f.key)) guides(f, false);
      return;
    }
    highlight = list.find((o) => o.key === (hover || (face.value === 'eye' ? 'ice' : face.value))) || null;
    for (const f of list) {
      if (!includeFigure(f.key)) continue;
      const pos = centerOf(f),
        [x, y] = proj(pos),
        dim = f.ext,
        focus = face.value === f.key || (face.value === 'eye' && f.key === 'ice'),
        hot = highlight === f;
      if (!observer.trial && !focus && face.value === highlight?.key && fov < 45) continue;
      if (dot(pos, forward) < -0.55 || dot(vert, pos) < -sin(R * dim)) continue;
      const magn = (scale * R) / (1 + dot(pos, forward)),
        r = dim * magn;
      if (x < -r * 1.5 || x > w + r * 1.5 || y < -r * 1.5 || y > h + r * 1.5) continue;
      const earth = mode === 3;
      const on = earth || show.checked || +opacity.value > 0;
      if (
        !observer.trial &&
        highlight &&
        !focus &&
        face.value === highlight.key &&
        highlight.ids.every((i) => dot(V(i), vert) <= 0)
      )
        continue;
      if (!on) continue;
      if (!earth) {
        const boost = clamp(10 / magn, 0.75, 1.3);
        paintPlate(
          f,
          (f.gain || 1) *
            (+opacity.value / 100) *
            (hot ? 1.55 : highlight ? 1.03 : 1.26) *
            boost *
            (1 - 0.28 * twi),
        );
      }
      if (earth || show.checked) guides(f, earth);
      const ps = f.ids.map((i) => proj(V(i)));
      if (
        ps.every((v) => v[0] < 0) ||
        ps.every((v) => v[0] > w) ||
        ps.every((v) => v[1] < 0) ||
        ps.every((v) => v[1] > h)
      )
        continue;
      const bound = earth || +opacity.value === 0 ? bounded(ps) : bounded(f.edge.map(proj));
      const title = f.names[mode],
        cx = (bound[0] + bound[2]) / 2;
      hit.push({ f, x, y, pos, visible: dot(pos, vert) > 0.012, focus, ps, cx, bound, title, r, hot });
    }
  }
  // For these illustrations the Sun, Moon and red wanderer have independent
  // orbital phases. No dates or ephemerides have been inferred from the novels.
  const axialTilt = 23.44 * R;
  function fromEcliptic(v) {
    return [
      v[0],
      v[1] * cos(axialTilt) - v[2] * sin(axialTilt),
      v[1] * sin(axialTilt) + v[2] * cos(axialTilt),
    ];
  }
  function inclinedCircle(phase, node, tilt) {
    const b = phase - node;
    const x = cos(b),
      y = sin(b) * cos(tilt);
    return [cos(node) * x - sin(node) * y, sin(node) * x + cos(node) * y, sin(b) * sin(tilt)];
  }
  function decemberLight(id,m) {
    const day = Astronomy.MakeTime(new Date(Date.UTC(2001,11,9,11))).ut + (m-645)/1440 - stellarSky.reference;
    const body = stellarSky.measure(id,day);
    const [x,y,z] = body.v, a = -stellarSky.turn;
    const v = id === 'w7' ? [x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z] : decemberSky(byId[id].earth,m);
    return {...body,v};
  }
  function decemberSky(body, m) {
    const t = new Date(Date.UTC(2001,11,9,11) + (m-645)*60000);
    const q = Astronomy.Equator(body,t,new Astronomy.Observer(24,-105.95,0),false,true);
    return eq(q.ra*15*R,q.dec*R);
  }
  function possibleMoon(m = clock) {
    if (!observer.trial || observer.stellar) return null;
    if (sceneKey() === 'arianne') return decemberSky('Moon',m);
    const phase = {
      jaime: +(orbit?.value ?? trials.jaime.longitude) === 330 ? [285, observer.transit] : null,
      davos: [240, 96],
      dunk: [9, 120],

    }[sceneKey()];
    if (!phase) return null;
    const l = (phase[0] + ((m - phase[1]) * 360) / (27.32166 * 1440)) * R;
    return fromEcliptic(eq(l, 0));
  }
  // An orbit takes 365.25 days. Noon, dusk and the Moon can all differ
  // across lookouts, but a linked instant has just one set of stellar vectors.
  const watches = q('#wn-watches') || { hidden: true },
    watchOpen = q('[data-wander-open]'),
    yearSlide = q('#wn-year'),
    dayField = q('[data-model-day]'),
    epoch = q('[data-epoch]'),
    playYear = q('[data-year-play]'),
    paths = q('[data-paths]'),
    bodyOptions = q('[data-wander-options]'),
    pairOptions = q('[data-pair-options]'),
    { planets, lights, byId } = wanderingSky;
  const unnamed = planets.filter(({ id }) => id !== 'red').map(({ id }) => id);
  const planetOrder = planets.map(({ id }) => id).reverse();
  // Frame the familiar arc a visitor can pick out with unaided eyes. The
  // register can still find either faint outer planet at its own coordinates.
  const brightArc = lights.filter((body) => !body.faint);
  const fine = new Option('', '');
  fine.hidden = true;
  if (year) year.append(fine);
  let runningYear = false,
    cycleProgress = 0,
    cycleEnd = 0,
    cycleFraction = 0;
  const watchKeys = new Map();
  const isLight = (k) => Object.hasOwn(byId, k);
  function timeForLights(m = clock) {
    if (observer.stellar) return observer.offset + (observer.zero + m) / 1440;
    return site.value === 'passage'
      ? dayOffset() + (m - openingMinute()) / 1440
      : wanderingSky.at(observer.lambda / R) +
          (observer.zero + m) / 1440 +
          (dated() ? recurrence : observer.trial ? 0 : firstYear + elapsedYears) * wanderingSky.year;
  }
  function lightAt(id, m = clock) {
    if (observer.trial === trials.arianne) return decemberLight(id,m);
    if (observer.stellar) return stellarSky.measure(id, timeForLights(m));
    if (id === 'sol') return { v: eq(meridian(m) - solarHour(m), observer.dec) };
    if (id === 'luna' && observer.trial && !dated()) {
      const reading = possibleMoon(m);
      if (reading) return { v: reading };
    }
    return wanderingSky.measure(id, timeForLights(m));
  }
  function availableLight(id) {
    if (!chapterOnly() || !watches.hidden || (isLight(face.value) && face.value === id)) return true;
    return id === 'sol' || (id === 'red' && withThief()) || (id === 'luna' && (dated() || !!possibleMoon()));
  }
  function nameOf(id, short = false) {
    if (culture.value === '3' || id === 'luna' || id === 'sol') return byId[id].earth;
    if (id === 'red') return culture.value === '1' ? 'The Thief' : 'Red wanderer';
    // Numbers distinguish the six controls. Keep the sky itself unlabelled.
    return short ? '' : 'Unnamed ' + (unnamed.indexOf(id) + 1);
  }
  const linkName = (id) => (id === 'red' && culture.value === '0' ? 'Red wanderer · The Thief' : nameOf(id));
  for (const light of visitor ? [] : lights) {
    const { id, tone } = light,
      button = document.createElement('button');
    button.type = 'button';
    button.dataset.light = id;
    button.style.setProperty('--tone', tone);
    const option = new Option(nameOf(id), id);
    const pair = id === 'sol' || id === 'luna';
    (pair ? pairOptions : bodyOptions).append(option);
    button.innerHTML = '<span class="disc" aria-hidden="true"></span><span class="height"></span>';
    let phase = null;
    if (id === 'luna') {
      button.firstElementChild.innerHTML = '<svg viewBox="-10 -10 20 20"><circle r="9"/><path/></svg>';
      phase = button.querySelector('path');
    }
    q(pair ? '[data-watch-pair]' : '[data-watch-planets]').append(button);
    button.onclick = () => look(face.value === id ? 'wandering' : id, true);
    watchKeys.set(id, { button, option, height: button.lastElementChild, phase });
  }
  function showWatch(on) {
    if (visitor) return;
    watches.hidden = !on;
    watchOpen.setAttribute('aria-expanded', String(on));
    if (!on && runningYear) stop();
  }
  // The working dial is elapsed days. Degrees belong to the two earlier
  // models. Both the label and the active model follow a change of epoch.
  function showYearScale() {
    const real = freeClock === 'stellar';
    const stamp = real ? 'Date' : 'Orbit';
    if (year.dataset.scale !== stamp + elapsedYears) {
      year.dataset.scale = stamp + elapsedYears;
      q('[data-orbit-label]').textContent = stamp;
      year.setAttribute('aria-label', real ? 'Evening in the stellar calendar' : 'Solar longitude in the earlier model');
      dayField.min = real ? '-36524' : '0';
      dayField.setAttribute('aria-label',real ? 'Nights from the capture' : 'Day from the first equinox');
      for (const opt of year.options) if (opt !== fine) {
        opt.textContent = real ? stellarSky.date((elapsedYears + +opt.value / 360) * wanderingSky.year) : opt.value + '°';
      }
    }
    if (year.value && year.value === fine.value)
      fine.textContent = real ? stellarSky.date(freeDay()) : round(+year.value) + '°';
  }
  function chooseYear(angle) {
    const a = round(clamp(angle, 0, 360) * 1e5) / 1e5;
    if (a % 30 === 0 && a < 360) year.value = String(a);
    else {
      fine.value = String(a);
      fine.textContent = freeClock === 'stellar' ? stellarSky.date((elapsedYears + a/360)*wanderingSky.year) : round(a) + '°';
      year.value = fine.value;
    }
  }
  function updateWatch() {
    if (visitor) return;
    const open = !watches.hidden,
      trial = !!observer.trial;
    paths.disabled = culture.value === '2';
    pairOptions.hidden = bodyOptions.hidden = !open && !isLight(face.value);
    q('[data-year-controls]').hidden = trial;
    const leave = q('[data-leave-trial]');
    leave.hidden = !trial;
    leave.textContent = dated() ? 'Explore the year' : 'Switch to orbit study';
    if (!trial) showYearScale();
    if (open && !trial) {
      epoch.value = freeClock;
      const angle = +year.value;
      yearSlide.value = String(angle);
      const days = round((solarLongitude() * wanderingSky.year) / 360);
      const dayText = observer.stellar
        ? stellarSky.date(days,true) + ' · Night ' + (days>0?'+':'') + days + ' from the capture'
        : days + ' ' + (days === 1 ? 'day' : 'days') + ' from the first equinox';
      yearSlide.setAttribute('aria-valuetext', dayText + (observer.stellar ? '' : ', solar longitude ' + angle.toFixed(1) + '°'));
      const stamp = q('[data-year-label]');
      if (document.activeElement !== dayField) dayField.value = String(days);
      stamp.title = dayText + (observer.stellar ? '' : firstYear === recurrence ? ' · First model' : ' · Separate orbit study');
      yearSlide.style.setProperty('--progress', angle / 3.6 + '%');
    }
    for (const [id, { button, option, height, phase }] of watchKeys) {
      const title = nameOf(id);
      if (option.textContent !== title) option.textContent = title;
      if (!open) continue;
      const { v } = lightAt(id);
      const [a, e] = bearing(v),
        side = dirs[mod(round(a / 45), 8)];
      const alt = round(abs(e)),
        above = e >= 0;
      const value = (above ? '+' : '−') + alt + '°';
      const percent = phase ? round(50 * (1 - clamp(dot(v, sunDirection), -1, 1))) : null;
      const titleText =
        linkName(id) +
        (phase ? ' · ' + percent + '% lit' : '') +
        ' · ' +
        side +
        ' · ' +
        alt +
        '° ' +
        (above ? 'above' : 'below') +
        ' the horizon';
      if (button.title !== titleText) {
        button.title = titleText;
        button.setAttribute('aria-label', titleText);
      }
      button.setAttribute('aria-pressed', String(face.value === id));
      button.classList.toggle('risen', above);
      if (height.textContent !== value) height.textContent = value;
      if (phase) {
        const x = 9 * (1 - (2 * percent) / 100);
        const waxing = dot(cross(sunDirection, v), observer.stellar ? stellarSky.pole : [0, -0.39778, 0.91748]) > 0;
        phase.setAttribute('d', 'M0 -9A9 9 0 0 1 0 9A' + abs(x) + ' 9 0 0 ' + (x < 0 ? 1 : 0) + ' 0 -9Z');
        phase.setAttribute('transform', waxing ? 'scale(1 1)' : 'scale(-1 1)');
      }
    }
  }
  // The original half-moon and crescent still follow their individual trials.
  function wanderer(day = dayOffset(), m = clock) {
    if (observer.trial === trials.arianne) return decemberSky('Mars',m+day*1440);
    if (observer.stellar) return stellarSky.measure('red', timeForLights(m) + day).v;
    const anchor = dated() ? timeForLights(m) : (m - openingMinute()) / 1440;
    return wanderingSky.measure('red', day + anchor).v;
  }
  const cloudPair = [
    [34.75, 57.15],
    [35.6, 57.12],
  ].map(([ra, de]) => eq(ra * R, de * R));
  const hazeCentre = unit(add(...cloudPair));
  function lanternMist() {
    // Two overlapping glows at h and chi Persei, separated by about half
    // a degree. Keep them in space when the artwork fades or is switched off.
    const z = dot(vert, hazeCentre),
      k = dot(hazeCentre, forward);
    if (z < -0.02 || k < -0.55) return;
    const [x, y] = proj(hazeCentre);
    const radius = clamp((scale * R * 1.65) / (1 + k), 6, 260);
    if (x < -2 * radius || x > w + 2 * radius || y < -2 * radius || y > h + 2 * radius) return;
    const warm = +culture.value !== 3;
    const alpha = clamp(z * 13, 0, 1) * (0.07 + 0.93 * night);
    g.save();
    g.globalCompositeOperation = 'screen';
    halo(x, y, radius * 1.48, warm ? '#ffbf57' : '#bcd6ff', alpha * 0.38);
    for (const p of cloudPair) {
      const [a, b] = proj(p);
      halo(a, b, radius * 0.64, warm ? '#ffdb7a' : '#d7e5ff', alpha * 0.72);
      halo(a, b, radius * 0.26, warm ? '#fff5cd' : '#f1f5ff', alpha * 0.43);
    }
    g.restore();
  }
  const skySymbols = [];
  function trackLine(id, tone) {
    const t = timeForLights(),
      isMoon = id === 'luna',
      span =
        id === 'sol'
          ? wanderingSky.year / 2
          : isMoon
            ? 2
            : id === 'w1'
              ? 14
              : byId[id].faint
                ? 120
                : id === 'w5' || id === 'w4' ? 70 : 28;
    const past = face.value === id ? 0.82 : 0.54;
    const atStep = (step) => {
      const days = (span * step) / 32;
      if (observer.trial === trials.arianne) return decemberLight(id,clock+days*1440).v;
      if (observer.stellar) return stellarSky.measure(id, t + days).v;
      if (id === 'sol') {
        const a = observer.lambda + (days * 360 * R) / wanderingSky.year;
        const tilt = observer.experiment;
        const dec = tilt === 'base' ? asin(sin(axialTilt) * sin(a)) : +tilt * R;
        const shift =
          atan2(cos(axialTilt) * sin(a), cos(a)) -
          atan2(cos(axialTilt) * sin(observer.lambda), cos(observer.lambda));
        return eq(meridian(clock) - solarHour(clock) + shift, dec);
      }
      if (isMoon && observer.trial && possibleMoon()) return possibleMoon(clock + days * 1440);
      return wanderingSky.measure(id, t + days).v;
    };
    g.save();
    g.lineCap = 'round';
    g.lineWidth = face.value === id ? 1.15 : 0.92;
    g.strokeStyle = g.fillStyle = tone;
    for (const dir of [-1, 1]) {
      g.globalAlpha = past;
      g.setLineDash(dir < 0 ? [1, 3] : []);
      let last = null;
      g.beginPath();
      const beads = [];
      for (let j = 0; j <= 32; j++) {
        const v = atStep(dir * j);
        if (dot(v, vert) < 0 || dot(v, forward) < -0.57) {
          last = null;
          continue;
        }
        const pos = proj(v);
        if (!last) g.moveTo(...pos);
        else g.lineTo(...pos);
        if (j && j % 8 === 0) beads.push(pos);
        last = pos;
      }
      g.stroke();
      for (const pos of beads) {
        g.beginPath();
        g.arc(...pos, dir === 1 ? 1.7 : 1.2, 0, 2 * PI);
        g.fill();
      }
    }
    g.restore();
  }
  const queenMoon = (id) => site.value === 'queenmaker' && id === 'luna' && face.value === 'south';
  function registerLight(id, x, y, r, ink, custom) {
    const focus = face.value === id,
      interested = !watches.hidden || focus || queenMoon(id);
    if (interested && culture.value !== '2') {
      const rim = max(r + 4.4, 8.2);
      g.save();
      g.lineWidth = focus ? 1.35 : 0.94;
      g.strokeStyle = ink;
      g.globalAlpha = focus ? 0.98 : 0.78;
      for (let j = 0; j < 4; j++) {
        g.beginPath();
        const a = (j * PI) / 2;
        g.arc(x, y, rim, a - 0.49, a + 0.49);
        g.stroke();
      }
      g.restore();
    }
    skySymbols.push({ id, x, y, r: interested ? max(8, r + 4) : r, ink, label: custom || nameOf(id, true) });
  }
  function movingLights() {
    skySymbols.length = 0;
    const check = (v) => dot(v, vert) > 0.001 && dot(v, forward) > -0.55;
    const inked = !watches.hidden && paths.checked && culture.value !== '2';
    if (inked) {
      for (const { id, tone } of lights) {
        if (isLight(face.value) ? id === face.value : id !== 'sol') trackLine(id, tone);
      }
    } else if (site.value === 'passage' && show.checked && culture.value !== '2') {
      g.save();
      g.lineWidth = 0.85;
      g.strokeStyle = '#ffae84';
      g.globalAlpha = 0.72;
      g.setLineDash([2, 4]);
      line(Array.from({ length: 65 }, (_, j) => wanderer(j - 32, openingMinute())));
      g.restore();
    }
    // Draw the innermost and brightest lights last. Their colour, disc and
    // softer glow distinguish them from the spiked, twinkling stellar points.
    for (const id of planetOrder) {
      if (!availableLight(id)) continue;
      const faint = byId[id].faint, guide = !watches.hidden || face.value === id;
      // The unmarked view shows a pinprick for Uranus under a dark sky.
      // Show Vesta without a guide only near naked-eye brightness.
      if (faint && !guide && (twi > 0.08 || (id === 'w7' && wanderingSky.vestaMagnitude(lightAt(id)) > 6))) continue;
      const { v, light } = lightAt(id);
      if (!check(v)) continue;
      const [x, y] = proj(v);
      if (x < -68 || x > w + 68 || y < -68 || y > h + 68) continue;
      const red = id === 'red',
        tone = byId[id].tone,
        focus = face.value === id;
      const size = clamp((scale / 620) ** 0.23, 0.86, 1.38);
      const power = clamp(Math.pow(light, 0.3), 0.15, 1.5);
      const r = faint
        ? size * (guide ? 1.4 : id === 'w6' ? 0.82 : 0.61)
        : clamp(size * ((id === 'w1' ? 1.04 : 1.44) + power * (id === 'w2' ? 2.37 : 1.86)), 1.44, 6);
      const fade =
        clamp(dot(v, vert) * 9 + 0.1, 0.08, 1) * clamp((1 - twi * 0.8) * (0.45 + power * 0.78), 0.07, 1);
      const alpha = faint ? (guide ? 0.94 : fade * (id === 'w6' ? 0.77 : 0.54))
        : focus || (red && withThief()) ? 1 : max(!watches.hidden ? 0.58 : 0, fade);
      if (!faint) halo(x, y, r * 8.6, tone, alpha * (red ? 0.78 : 0.61));
      if (!faint || guide) halo(x, y, r * 3.1, tone, alpha * 0.95);
      g.save();
      g.fillStyle = tone;
      g.globalAlpha = alpha;
      g.beginPath();
      g.arc(x, y, r, 0, 2 * PI);
      g.fill();
      g.fillStyle = red ? '#ffe2bd' : '#fffff8';
      g.beginPath();
      g.arc(x, y, r * 0.58, 0, 2 * PI);
      g.fill();
      g.restore();
      registerLight(id, x, y, r, tone);
    }
    if (!availableLight('luna')) return;
    const moon = lightAt('luna').v;
    if (!check(moon)) return;
    const [x, y] = proj(moon),
      d = clamp(dot(moon, sunDirection), -1, 1);
    const r = clamp(
      (scale * R * 0.26) / (1 + dot(moon, forward)),
      face.value === 'dome' ? 4.3 : site.value === 'queenmaker' ? 11 : 7.7,
      80,
    );
    if (x < -r * 6 || x > w + 6 * r || y < -r * 6 || y > h + 6 * r) return;
    const target = proj(unit(add(moon, add(sunDirection, moon, -d), 0.01)));
    g.save();
    g.translate(x, y);
    g.rotate(atan2(target[1] - y, target[0] - x));
    const bright = sqrt(max(0, (1 - d) * 0.5));
    halo(0, 0, r * 7, '#ffeaca', 0.55 * bright);
    halo(0, 0, r * 2.5, '#fff5d6', 0.52 * bright);
    // A slim crescent at dawn is seen against a luminous sky. Let
    // atmospheric light through on the unlit side of a small disc.
    const slim = d > 0.8 && r < 24;
    g.fillStyle = slim ? 'rgba(25,35,52,.35)' : '#192334';
    g.beginPath();
    g.arc(0, 0, r, 0, 2 * PI);
    g.fill();
    if (slim) {
      g.shadowColor = '#ffe4ae';
      g.shadowBlur = 2.6;
    }
    g.fillStyle = '#fff4d6';
    g.beginPath();
    g.arc(0, 0, r, -PI / 2, PI / 2);
    for (let i = 0; i <= 48; i++) {
      const a = PI / 2 - (i * PI) / 48;
      g.lineTo(d * r * cos(a), r * sin(a));
    }
    g.closePath();
    g.fill();
    if (slim && d < 0.997) {
      g.strokeStyle = 'rgba(255,244,215,.8)';
      g.lineWidth = 0.7;
      g.stroke();
    }
    g.restore();
    registerLight(
      'luna',
      x,
      y,
      r,
      byId.luna.tone,
      possibleMoon() && watches.hidden && culture.value !== '3'
        ? jaime()
          ? 'Crescent'
          : sceneKey() === 'davos'
            ? 'Half moon'
            : 'Moon'
        : 'Moon',
    );
  }
  function lightLabels(used) {
    const fs = clamp(min(w, h) / 43, 11, 14);
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = fs + 'px Georgia, serif';
    const lanternLookup = show.checked && face.value === 'lantern' && dot(hazeCentre, vert) > 0.02;
    const symbols = lanternLookup
      ? [
          ...skySymbols,
          {
            x: proj(hazeCentre)[0],
            y: proj(hazeCentre)[1],
            r: 12,
            label: culture.value === '3' ? 'Double Cluster' : 'Golden haze',
          },
        ]
      : skySymbols;
    for (const { x, y, r, label, id, ink } of symbols) {
      if (x < -r || y < -r || x > w + r || y > h + r || behind(inv(x, y))) continue;
      const half = g.measureText(label).width * 0.5 + 4;
      used.push([x, y, r + 4, r + 12]);
      if (!label || (!show.checked && watches.hidden && face.value !== id && !withThief() && !queenMoon(id)
          && !(story === 'arianne' && id === 'luna')))
        continue;
      const slots = [
        ...(site.value === 'queenmaker' && id === 'luna'
          ? [
              [x, y - r - 17],
              [x, y - r - 37],
            ]
          : []),
        [x + half + r + 4, y],
        [x - half - r - 4, y],
        [x, y - r - 15],
        [x, y + r + 15],
        [x + half + r + 6, y - 17],
        [x - half - r - 6, y - 17],
      ];
      const good = slots.find(
        ([u, v]) =>
          openLabel(u, v, half * 0.74) &&
          u > half + 3 &&
          u < w - half - 3 &&
          v > 12 &&
          v < h - 30 &&
          dot(inv(u, v), vert) > 0.045 &&
          !used.some(([a, b, r, dy]) => abs(a - u) < half + r && abs(v - b) < (dy ?? fs + 6)) &&
          !hit.some((t) => t.ps.some(([a, b]) => abs(a - u) < half + 5 && abs(b - v) < fs)),
      );
      if (!good) continue;
      used.push([...good, half]);
      g.fillStyle = ink || '#ffe6b0';
      g.shadowBlur = 5;
      g.shadowColor = '#030914';
      g.fillText(label, ...good);
    }
    g.restore();
  }

  // The reticle follows a local direction, independently of the Crown.
  function zenithMark(used) {
    if (
      +culture.value === 2 ||
      !(face.value === 'zenith' || onRoad() || (face.value === 'crown' && show.checked))
    )
      return;
    if (dot(vert, forward) < -0.4) return;
    const [x, y] = proj(vert);
    if (x < 12 || x > w - 12 || y < 12 || y > usableHeight - 12) return;
    const radius = face.value === 'dome' ? 7 : 12;
    g.save();
    g.lineWidth = 1.1;
    g.strokeStyle = '#a1e5e3';
    g.fillStyle = '#baf5ee';
    g.globalAlpha = 0.95;
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2;
      g.beginPath();
      g.arc(x, y, radius, a - 0.48, a + 0.48);
      g.stroke();
    }
    g.beginPath();
    g.arc(x, y, 1.35, 0, 2 * PI);
    g.fill();
    if (face.value !== 'dome') {
      const side = x < w - 110 ? 1 : -1;
      const a = x + side * 54;
      g.beginPath();
      g.moveTo(x + side * (radius + 3), y);
      g.lineTo(a - side * 24, y);
      g.stroke();
      g.font = '12px system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.shadowColor = '#03091b';
      g.shadowBlur = 4;
      g.fillText('Zenith', a, y);
      used.push([a, y, 31]);
    }
    used.push([x, y, radius + 4]);
    g.restore();
  }
  // In a narrow dome several figures can fall along one arc. Try a short
  // leader before losing a chapter name, keeping the lettering clear of stars,
  // compass points and previously placed labels. A name can sit just outside
  // the horizon on the smallest displays.
  function nearbyName(item, used, dw, fs) {
    const { bound: b, cx } = item,
      cy = (b[1] + b[3]) * 0.5;
    const high = usableHeight - fs * 0.7;
    let best = null,
      penalty = Infinity;
    const perimeter = face.value === 'dome';
    const cap = perimeter ? max(98, min(w, usableHeight) * 0.28) : 86;
    const u0 = clamp(cx, dw + 4, w - dw - 4),
      v0 = clamp(cy, fs, high);
    for (let offset = 0; offset <= cap; offset += 7)
      for (const step of offset ? [1, -1] : [1]) {
        const y = v0 + step * offset;
        if (y < fs || y > high) continue;
        for (let dx = 0; dx <= cap + dw; dx += 8)
          for (const sx of dx ? [1, -1] : [1]) {
            const x = u0 + sx * dx;
            if (x < dw + 4 || x > w - dw - 4) continue;
            const d = hypot(max(0, abs(x - cx) - dw), abs(y - cy));
            if (d > penalty) continue;
            if (used.some(([u, v, r, t]) => abs(u - x) < dw + r && abs(v - y) < (t ?? fs + 5))) continue;
            if (hit.some((t) => t.ps.some((p) => abs(p[0] - x) < dw + 1 && abs(p[1] - y) < fs * 0.65 + 2)))
              continue;
            const outside = dot(inv(x, y), vert) < 0.04;
            if (outside && !perimeter) continue;
            let score = d + 0.17 * dx + (outside ? 28 : 0);
            for (const t of hit) {
              const [l, p, r, q] = t.bound;
              if (x > l - dw && x < r + dw && y > p - fs * 0.62 && y < q + fs * 0.62)
                score += t === item ? 22 : 14;
              if (t !== item && hypot(t.cx - x, (p + q) * 0.5 - y) < d) score += 10;
            }
            if (score < penalty) {
              best = [x, y];
              penalty = score;
            }
          }
      }
    if (!best) return null;
    const [x, y] = best,
      toX = clamp(cx, x - dw + 1, x + dw - 1),
      toY = y + clamp(cy - y, -fs * 0.68, fs * 0.68);
    const gap = hypot(toX - cx, toY - cy);
    if (gap > 16) {
      const side = min(0.8, (min(abs(b[2] - b[0]), abs(b[3] - b[1])) * 0.32 + 2) / gap);
      g.save();
      g.strokeStyle = '#c8c0ab';
      g.shadowBlur = 0;
      g.globalAlpha = 0.72;
      g.lineWidth = 0.68;
      g.beginPath();
      g.moveTo(cx + side * (toX - cx), cy + side * (toY - cy));
      g.lineTo(toX, toY);
      g.stroke();
      g.restore();
    }
    return best;
  }
  // Match label clearance to the real controls, including wrapped names and safe areas.
  const overlays = visitor ? [...host.querySelectorAll('.brand, .top-tools, .station, .night, .view-tools, [data-artist-credit]')] : [];
  let occupied = [];
  function measureOverlays() {
    occupied = overlays.map((node) => {
      const { x, y, width, height } = node.getBoundingClientRect();
      return [x + width / 2, y + height / 2, width / 2 + 7, height / 2 + 14];
    });
  }
  function names() {
    const used = occupied.slice();
    locationNames(used);
    if (+culture.value === 2) return;
    zenithMark(used);
    if (face.value === 'dome') {
      for (let i = 0; i < 8; i++) {
        const a = (PI * i) / 4,
          [x, y] = proj(horiz(a, 0)),
          [v, z] = proj(horiz(a, -2.5 * R));
        const r = hypot(v - x, z - y) || 1;
        used.push([
          clamp(x + (15 * (v - x)) / r, 12, w - 12),
          clamp(y + (15 * (z - y)) / r, 10, usableHeight - 10),
          12,
          16,
        ]);
      }
      for (let i = 0; i < 12; i++) {
        if (dot(V(i), vert) > 0.02) {
          const [x, y] = proj(V(i));
          used.push([x, y, 4, 10]);
        }
      }
    }
    lightLabels(used);
    const size = face.value === 'dome' ? clamp(h / 47, 11, 14) : clamp(min(w / 48, h / 24), 12.5, 17);
    const primary = observer.trial?.focus || [];
    hit.sort(
      (a, b) =>
        +b.hot - +a.hot ||
        Number(primary.includes(b.f.key)) - Number(primary.includes(a.f.key)) ||
        (onRoad() && face.value === 'dome' ? Number(b.f.key === 'crown') - Number(a.f.key === 'crown') : 0),
    );
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const item of hit) {
      const { f, x, y, ps, bound: b, title, cx, hot, focus } = item;
      if (face.value === 'eye' || !item.visible || x < -10 || x > w + 10 || y > h + 3 || y < 0) continue;
      if (!observer.trial && !focus && face.value === highlight?.key && fov < 45) continue;
      const fs = hot ? size + 1 : size;
      g.font = (hot ? '' : 'italic ') + fs + 'px Georgia, serif';
      const sw = g.measureText(title).width,
        dw = sw / 2 + 6;
      const above = [cx, b[1] - 13],
        below = [cx, b[3] + 14];
      const left = [b[0] - dw - 7, y],
        rightpos = [b[2] + dw + 7, y];
      const order =
        f.key === 'ice'
          ? [above, rightpos, left, below]
          : ['ship', 'crown'].includes(f.key)
            ? [below, rightpos, left, above]
            : [above, left, rightpos, below];
      if (onRoad() && face.value === 'dome' && f.key === 'crown')
        order.unshift(
          [b[2] + dw + 11, b[3] - 3],
          [b[2] + dw + 18, b[3] - 10],
          [b[2] + dw + 7, y],
          [b[2] + dw + 28, b[3] + 9],
          [b[2] + dw + 12, b[3] + 27],
          [b[2] + dw + 8, b[3] + 15],
          [b[2] + dw + 8, b[3] + 25],
          [cx, b[3] + 16],
          [cx, b[3] + 27],
        );
      let label = order.find(
        ([a, c]) =>
          a > dw + 3 &&
          a < w - dw - 3 &&
          c > 18 &&
          c < usableHeight - 12 &&
          dot(inv(a, c), vert) > 0.09 &&
          !used.some(([u, l, bw, dy]) => abs(a - u) < dw + bw && abs(c - l) < (dy ?? fs + 9)) &&
          !hit.some(
            (t) =>
              t !== item &&
              a > t.bound[0] - dw &&
              a < t.bound[2] + dw &&
              c > t.bound[1] - fs &&
              c < t.bound[3] + fs,
          ) &&
          !hit.some((hh) => hh.ps.some((pp) => abs(pp[0] - a) < dw && abs(pp[1] - c) < fs * 0.73)),
      );
      if (!label && (hot || focus || face.value === 'dome' || primary.includes(f.key)))
        label = nearbyName(item, used, dw, fs);
      if (!label || !openLabel(label[0], label[1], dw * 0.81) || behind(item.pos)) continue;
      const [a, c] = label;
      item.box = [a, c, dw];
      used.push([a, c, dw]);
      g.globalAlpha = hot ? 1 : 0.94;
      g.shadowColor = '#020a17';
      g.shadowBlur = 5;
      g.fillStyle = +culture.value === 3 ? '#d1ebfa' : hot ? '#ffe9be' : '#e5d7b8';
      g.fillText(title, a, c);
      if (hot) {
        g.shadowBlur = 0;
        g.strokeStyle = '#d5bc8a';
        g.lineWidth = 0.7;
        for (let s of [-1, 1]) {
          g.beginPath();
          g.moveTo(a + s * (dw + 1), c);
          g.lineTo(a + s * (dw + 11), c);
          g.stroke();
        }
      }
    }
    if (show.checked) {
      const selected = hit.find((t) => t.focus || (face.value === 'zenith' && t.f.key === 'crown'));
      if (selected) pinLabels(selected, used);
    }
    g.restore();
  }
  function drawingDetail(f, slot) {
    return illustrations?.landmark(f, slot) ?? f.titles[slot];
  }
  function pinLabels({ f, ps, x, y }, used) {
    const fs = clamp(w / 60, 11, 14);
    g.font = fs + 'px system-ui, sans-serif';
    g.textAlign = 'center';
    g.globalAlpha = 1;
    for (let i = 0; i < ps.length; i++) {
      const [a, b] = ps[i];
      if (a < 0 || b < 0 || a > w || b > h || dot(V(f.ids[i]), vert) < 0.045 || behind(V(f.ids[i]))) continue;
      const txt = +culture.value === 3 ? f.labels[i] : drawingDetail(f, i).replace('fleur-de-lis', 'lily') || f.labels[i],
        dw = g.measureText(txt).width / 2 + 4;
      const left = a - x < 0 ? -1 : 1,
        up = b - y < 0 ? -1 : 1;
      const spots = [
        [0, up * 22],
        [left * (dw + 14), up * 14],
        [left * (dw + 14), -up * 12],
        [0, -up * 24],
        [-left * (dw + 14), up * 14],
        [left * (dw + 12), 0],
        [0, up * 39],
        [0, -up * 39],
      ];
      if (f.ids[i] === topJewel) spots.unshift([-dw - 19, 0], [dw + 19, 0], [0, -28]);
      if (i === 0 && f.key === 'ice') spots.unshift([dw + 16, -13], [dw + 18, 15], [0, -43]);
      const place = spots
        .map(([dx, dy]) => [a + dx, b + dy])
        .find(
          ([u, v]) =>
            u > dw + 3 &&
            u < w - dw - 3 &&
            v > 12 &&
            v < usableHeight - 12 &&
            openLabel(u, v, dw * 0.69) &&
            dot(inv(u, v), vert) > 0.073 &&
            !used.some(([p, t, q, dh]) => abs(p - u) < q + dw && abs(t - v) < (dh ?? fs + 7)) &&
            !ps.some(([p, t]) => abs(p - u) < dw + 8 && abs(t - v) < fs * 0.5 + 9),
        );
      if (!place) continue;
      const [u, v] = place;
      used.push([u, v, dw]);
      const d = hypot(u - a, v - b),
        s = min((dw + 1) / max(1, abs(u - a)), (fs * 0.5 + 4) / max(1, abs(v - b)));
      g.shadowBlur = 0;
      g.strokeStyle = '#dec9a3';
      g.lineWidth = 0.7;
      g.globalAlpha = 0.78;
      g.beginPath();
      g.moveTo(a + ((u - a) * 9) / d, b + ((v - b) * 9) / d);
      g.lineTo(u + (a - u) * s, v + (b - v) * s);
      g.stroke();
      g.globalAlpha = 1;
      g.fillStyle = '#fff0ce';
      g.shadowBlur = 4;
      g.shadowColor = '#010b19';
      g.fillText(txt, u, v);
    }
  }

  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  function horizon() {
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '12px Georgia,serif';
    g.shadowColor = '#020813';
    g.shadowBlur = 4;
    for (let i = 0; i < 8; i++) {
      const v = horiz((PI * i) / 4, 0);
      if (dot(v, forward) < -0.55) continue;
      const [x, y] = proj(v);
      if (x < 12 || x > w - 12 || y > usableHeight - 9 || y < 0) continue;
      g.fillStyle = i ? '#ced6df' : '#f6d395';
      const z = proj(horiz((PI * i) / 4, -2.5 * R)),
        dx = z[0] - x,
        dy = z[1] - y,
        d = hypot(dx, dy) || 1;
      g.lineWidth = 2.8;
      g.strokeStyle = '#040d1dba';
      const tx = clamp(x + (dx / d) * 15, 12, w - 12),
        ty = clamp(y + (dy / d) * 15, 10, usableHeight - 10);
      if (occupied.some(([u, v, rw, rh]) => abs(u - tx) < rw + 10 && abs(v - ty) < rh)) continue;
      g.strokeText(dirs[i], tx, ty);
      g.fillText(dirs[i], tx, ty);
      g.strokeStyle = g.fillStyle;
      g.lineWidth = 0.85;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (dx / d) * 6, y + (dy / d) * 6);
      g.stroke();
    }
    g.restore();
  }
  function sunDisk() {
    if (
      (observer.trial && watches.hidden && face.value !== 'sol') ||
      solarAltitude(clock) < -0.38 ||
      dot(sunDirection, forward) < -0.4
    )
      return;
    const [x, y] = proj(sunDirection),
      r = max(2.5, (scale * 0.267 * R) / (1 + dot(sunDirection, forward)));
    if (x < -36 * r || x > w + 36 * r || y < -36 * r || y > h + 36 * r) return;
    halo(x, y, r * 29, '#ffb96a', 0.48);
    halo(x, y, r * 5.7, '#ffd583', 0.93);
    g.fillStyle = '#fff7d1';
    g.beginPath();
    g.arc(x, y, r, 0, 2 * PI);
    g.fill();
    registerLight('sol', x, y, r, byId.sol.tone);
  }
  let hasMask = '';
  function illustrationInView(f) {
    const visible = v => {
      const [x, y] = proj(v);
      return x >= 0 && x < w && y >= 0 && y < h && !behind(v);
    };
    return visible(f.center) || f.ids.some(i => visible(V(i))) || f.edge.some(visible);
  }
  function render() {
    starHits.fill(0);
    basis();
    background();
    if (solarAltitude(clock) < 1.5 || observer.trial) {
      lanternMist();
      drawFigures();
      points();
      movingLights();
    } else {
      hit = [];
      skySymbols.length = 0;
      highlight = null;
    }
    sunDisk();
    obscuration();
    ground();
    illustrations?.finishFrame(illustrationInView);
    if (visitor && host.classList.contains('immersive')) placeHits = [];
    else {
      horizon();
      names();
    }
    const masked = terrainOn() && observatoryHorizon.ready(stationId()) ? stationId() : '';
    if (hasMask !== masked) {
      hasMask = masked;
      details();
    }
  }

  // If a tracked group sets, offer a time when its lowest anchor is higher.
  // This is an optional shortcut. Looking at a group never changes the clock.
  const jump = q('[data-action="visible"]'),
    jumpBox = q('[data-visibility]') || jump,
    timeCache = new Map();
  function viewingMinute(f) {
    const key = [site.value, observer.lat, observer.dec, observer.lst, f.art].join('-');
    if (timeCache.has(key)) return timeCache.get(key);
    const p = latitude() * R,
      cp = cos(p),
      sp = sin(p);
    let best = -Infinity,
      when = 0;
    for (let m = 0; m <= observer.length; m += 5) {
      const sidereal = meridian(m);
      const z = [cp * cos(sidereal), cp * sin(sidereal), sp];
      const floor = asin(min(...f.ids.map((i) => dot(V(i), z)))) / R;
      const sun = solarAltitude(m);
      const score = floor - 1.6 * max(0, sun + 13);
      if (score > best) {
        best = score;
        when = m;
      }
    }
    timeCache.set(key, when);
    return when;
  }
  // A light may spend this entire night underfoot. Only an explicit request
  // may move the clock, and a second action is required to change the night.
  function bestHour(id) {
    const p = observer.lat * R,
      sp = sin(p),
      cp = cos(p);
    let best = { score: -Infinity, e: -90 };
    for (let m = 0; m <= observer.length; m += 6) {
      const s = meridian(m),
        c = cos(s),
        d = sin(s);
      const { v } = lightAt(id, m),
        [x, y, z] = v,
        h = c * x + d * y;
      const e = asin(clamp(cp * h + sp * z, -1, 1)) / R;
      if (e < 1) continue;
      const a = atan2(y * c - x * d, z * cp - h * sp) / R;
      const blocked =
        terrainOn() && observatoryHorizon.ready(stationId()) && observatoryHorizon.occulted(a, e);
      const sun = solarAltitude(m);
      const score = e - max(0, sun + (id === 'w1' ? 5 : 10)) * 2.5 - (blocked ? 90 : 0);
      if (score > best.score) best = { score, e, m };
    }
    return best;
  }
  function otherNight(id) {
    const start = +year.value;
    let best,
      winner = -Infinity;
    for (let j = 0; j < 90; j++) {
      const angle = j * 4;
      chooseYear(angle);
      setObserver();
      const pick = bestHour(id);
      const merit = pick.score - 0.03 * abs(angle - start);
      if (merit > winner) {
        best = { angle, ...pick };
        winner = merit;
      }
    }
    chooseYear(best ? best.angle : start);
    setObserver();
    if (best) clock = best.m;
  }
  function lightVisibility(id, desc) {
    const v = lightAt(id).v;
    const elevation = bearing(v)[1];
    jumpBox.hidden = true;
    if (playing || runningYear) return desc;
    if (elevation > 0 && behind(v)) {
      jump.dataset.clear = 'true';
      jumpBox.hidden = false;
      jump.textContent = 'Hide landscape';
      jump.title = 'Look through the terrain without moving the clock';
      return 'Behind the skyline';
    }
    if (id === 'sol') {
      if (elevation >= -0.38) {
        if (terrainOn() && behind(v)) {
          jump.dataset.clear = 'true';
          jumpBox.hidden = false;
          jump.textContent = 'Hide landscape';
          jump.title = 'Look through the terrain at the Sun';
        }
        return desc;
      }
      const dawn = clock > observer.length / 2;
      jump.textContent = dawn ? 'See dawn' : 'See dusk';
      jump.title = 'Move the clock to the nearer end of the night';
      jump.dataset.minute = String(dawn ? observer.length : 0);
      jumpBox.hidden = false;
      return desc;
    }
    if (elevation < 1) {
      const best = bestHour(id);
      if (best.e >= 1) {
        jump.dataset.minute = String(best.m);
        jump.textContent = best.m > clock ? 'See later' : 'See earlier';
        jump.title = 'Move the clock to see this light on the same night';
        jumpBox.hidden = false;
      } else if (!observer.trial) {
        jump.dataset.otherLight = id;
        jump.textContent = 'Find a night';
        jump.title = 'Change the time of year to see this light';
        jumpBox.hidden = false;
      }
    }
    return desc;
  }
  function visibility(p, desc) {
    if (visitor) {
      jumpBox.hidden = true;
      if (p && behind(centerOf(p))) return 'Behind the skyline';
      return desc;
    }
    let offer = false;
    delete jump.dataset.newNight;
    delete jump.dataset.otherLight;
    delete jump.dataset.local;
    delete jump.dataset.clear;
    if (isLight(face.value) && (face.value === 'sol' || !observer.linked || solarAltitude(clock) <= 0.24))
      return lightVisibility(face.value, desc);
    if (observer.linked && solarAltitude(clock) > 0.24) {
      jumpBox.hidden = playing || runningYear;
      jump.dataset.local = 'true';
      jump.textContent = 'Local night';
      jump.title = 'Turn off Same instant and go to local midnight';
      return 'Sun ' + round(solarAltitude(clock)) + '° up';
    }
    if (
      !playing &&
      terrainOn() &&
      ((p && p.ids.some((i) => dot(V(i), vert) > 0.03 && behind(V(i)))) ||
        (face.value === 'eye' && behind(V(46))))
    ) {
      jump.dataset.clear = 'true';
      jumpBox.hidden = false;
      jump.textContent = 'Hide landscape';
      jump.title = 'Look through the terrain without moving the clock';
      return 'Behind the skyline';
    }
    if (face.value === 'wandering' && !playing && !runningYear) {
      const up = brightArc.map(({ id }) => lightAt(id).v).filter((v) => dot(v, vert) > 0.001);
      if (up.length && up.every(behind)) {
        jump.dataset.clear = 'true';
        jumpBox.hidden = false;
        jump.textContent = 'Hide landscape';
        jump.title = 'Look through the terrain without moving the clock';
        return 'Behind the skyline';
      }
      if (!up.length) {
        let score = 0,
          when;
        for (let m = 0; m <= observer.length; m += 10) {
          const local = eq(meridian(m), observer.lat * R);
          const count = brightArc.slice(1).reduce((s, { id }) => {
            const height = dot(local, lightAt(id, m).v);
            return s + (height > 0.055 ? 1 + height * 0.3 : 0);
          }, 0);
          const merit = count - 0.15 * max(0, solarAltitude(m) + 9);
          if (merit > score) {
            when = m;
            score = merit;
          }
        }
        if (when !== undefined) {
          jump.dataset.minute = String(when);
          jump.textContent = when > clock ? 'See later' : 'See earlier';
          jump.title = 'Show the wanderers at a better hour on this night';
          offer = true;
        }
      }
    }
    if (p && p.key !== 'ice') {
      const alt = p.ids.map((i) => asin(clamp(dot(V(i), vert), -1, 1)) / R);
      if (max(...alt) < 0) desc = 'Below horizon';
      else if (min(...alt) < 0) desc = 'Crossing the horizon';
      else if (min(...alt) < 3) desc = 'Low in the sky';
      if (min(...alt) < 4 && !playing) {
        const dest = viewingMinute(p);
        const z = eq(meridian(dest), observer.lat * R);
        const floor = asin(min(...p.ids.map((i) => dot(V(i), z)))) / R;
        if (floor < 4) {
          offer = true;
          jump.textContent = 'Find a night';
          jump.dataset.newNight = p.key;
          jump.title = 'Keep this latitude and change the time of year to see the whole figure';
        } else if (abs(clock - dest) > 10) {
          offer = true;
          jump.textContent = dest < clock ? 'See earlier' : 'See later';
          jump.title = 'Show the whole figure on the same night';
          jump.dataset.minute = dest;
        }
      }
    }
    jumpBox.hidden = !offer;
    return desc;
  }
  jump.onclick = () => {
    if (jump.dataset.local) {
      stop();
      linkTime.checked = false;
      setObserver();
      clock = observer.local.half;
      anim = null;
      basis();
      track();
      details();
      request();
      return;
    }
    if (jump.dataset.clear) {
      landButton.click();
      return;
    }
    if (jump.dataset.otherLight) {
      stop();
      otherNight(jump.dataset.otherLight);
      anim = null;
      basis();
      track();
      details(true);
      request();
      return;
    }
    if (jump.dataset.newNight) {
      const f = maps().find((o) => o.key === jump.dataset.newNight);
      if (!f) return;
      stop();
      // Leave the chapter only on a deliberate request. Keep its latitude.
      const loc = stationKey();
      if (observer.trial && observer.lat !== station().lat)
        edits.set(loc, { lat: observer.lat, lon: observer.lon });
      site.value = loc;
      reference = null;
      scenery.checked = false;
      daylight.value = freeClock === 'stellar' ? 'stellar' : 'base';
      let score = -Infinity,
        angle = 0,
        best = 0;
      for (const opt of year.options) {
        if (opt === fine) continue;
        year.value = opt.value;
        setObserver();
        const m = viewingMinute(f),
          z = eq(meridian(m), observer.lat * R);
        const floor = asin(min(...f.ids.map((i) => dot(V(i), z)))) / R;
        const quality = floor - 1.6 * max(0, solarAltitude(m) + 13) - 0.004 * abs(m - observer.length * 0.5);
        if (quality > score) {
          score = quality;
          angle = opt.value;
          best = m;
        }
      }
      year.value = angle;
      setObserver();
      clock = best;
      overview = 'dome';
      look(f.key, true);
      details(true);
      return;
    }
    stop();
    clock = +jump.dataset.minute;
    anim = null;
    manualZoom = false;
    basis();
    track();
    details(true);
    request();
  };
  function windowPose() {
    const aspect = w / (usableHeight || 1);
    return [-4, 26, clamp((4 * Math.atan(tan((102 * R) / 4) / aspect)) / R, 61, 155)];
  }
  function northHeading() {
    return -11 - 16 * clamp((w / h - 0.94) / 0.62, 0, 1);
  }

  function outlookPose(k = 'outlook') {
    const p = spot(k),
      info = viewpoint();
    const ar = w / max(1, usableHeight);
    if (k === 'down') return [az, -48, 66];
    if (p) {
      const [, a, e, wide, shift] = p;
      return [
        a,
        clamp(e + shift, -72, 65),
        clamp((4 * Math.atan(tan((wide * R) / 4) * max(1, 0.79 / ar))) / R, 31, 104),
      ];
    }
    const [a, e, f] = info.pose;
    const handset = clamp((1.28 - ar) / 0.64, 0, 1);
    if (['dragonstone', 'castleyard', 'cressen'].includes(info.key)) {
      // Keep the jaws of the paired carvings in shot on a narrow phone.
      const breath = info.key === 'cressen' ? 123 : info.key === 'dragonstone' ? 99 : 81;
      const span = clamp((4 * Math.atan(tan((breath * R) / 4) / ar)) / R, f, 155);
      const rise = (span - f) * 0.237;
      return [a * (1 - 0.83 * handset), e + rise, span];
    }
    if (sceneKey() === 'sam' && observer.stellar) return [285 - 3 * handset, 17, 61 + 40 * handset];
    if (story === 'sam') return [194 + 6 * handset, 10, 87 + 52 * handset];
    if (info.key === 'winterfell') {
      // Frame the Galley below the Ice Dragon with the bell tower on the right.
      if (visitor) return [1 + 13 * handset, 26 - 2 * handset, 90 + 58 * handset];
      return [1 + 26 * handset, 26 - 4 * handset, 90 + 15 * handset];
    }
    if (info.key === 'sunspear') return [a + 16 * handset, e + (15 - e) * handset, f + (116 - f) * handset];
    if (info.key === 'shandystone') return [a - 2 * handset, e + (18 - e) * handset, f + (134 - f) * handset];
    if (info.key === 'oldtown') return [a + 11 * handset, e - 5 * handset, f + 16 * handset];
    if (info.key === 'road') return [a - 34 * handset, e - 4 * handset, f + 19 * handset];
    if (info.key === 'standfast') return [a + handset * 1.6, e + handset * 1.3, f + handset * 14];
    if (info.key === 'riverrun') {
      const span = clamp((4 * Math.atan(tan((108 * R) / 4) / ar)) / R, f, 149);
      return [a, e + (span - f) * 0.125, span];
    }
    return [a, e + handset * 4, min(107, f + handset * 21)];
  }
  function setTimeText() {
    const localTime = solarMinutes(clock),
      nightLength = observer.local.length;
    const where = observer.linked && (observer.lon !== reference.lon || observer.lat !== reference.lat);
    const m = round(clock);
    const hours = where ? round(mod(localTime + 720, 1440) - 720 + observer.local.half) : m;
    const trim = (m) =>
      m === 0
        ? 'Dusk'
        : m === nightLength
          ? 'Dawn'
          : m < 0 || m > nightLength
            ? 'Daylight'
            : duration(m) + ' after dusk';
    const txt = visitor ? timeString(localTime) : observer.trial && !dated() ? trim(m) : timeString(localTime) + ' local · ' + trim(hours);
    output.textContent = txt;
    const label = where ? ' at ' + reference.name : '';
    q('[data-evening]').textContent = where ? timeString(solarMinutes(0)) : visitor ? 'Sunset' : 'Dusk';
    q('[data-morning]').textContent = where ? timeString(solarMinutes(observer.length)) : visitor ? 'Sunrise' : 'Dawn';
    const hint = where
      ? 'The slider runs from dusk to dawn at ' + reference.name + '. Its labels are in local solar time.'
      : '';
    output.parentElement.title = hint;
    slider.setAttribute('aria-label', visitor ? 'Minutes after sunset' : 'Minutes after dusk' + label);
    slider.setAttribute('aria-valuetext', txt + (where ? '. ' + hint : ''));
    return txt;
  }
  const labels = Object.keys(groups);
  // Retain a common bearing for the two twilight views, so the climb can
  // be seen against the skyline. Use the same angle for both Queenmaker lights.
  function chapterPose(key) {
    // Centre the subject and keep some of the skyline on a narrow phone.
    const portrait = clamp((1.1 - w / max(1, usableHeight)) / 0.66, 0, 1);
    if (story === 'dunk' && key === 'west') return [289, 24, 61 + 23 * portrait];
    if (observer.stellar && sceneKey() === 'morning' && key === 'south') return [180 + (story === 'morning' ? clamp(clock - minuteAt(stellarTrials.morning.hour), -60, 60) * 0.26 : 0), 26, 48 + 23 * portrait];
    if (observer.stellar && sceneKey() === 'stallion' && key === 'east') return [128, 40, 78 + 22 * portrait];
    if (observer.stellar && site.value === 'queenmaker' && key === 'south') {
      const [a,e] = bearing(lightAt('luna').v);
      return [a, max(9,e-12), 80 + 20*portrait];
    }
    if (story === 'morning' && key === 'south') return [166, 25, 46 + 18 * portrait];
    if (story === 'stallion' && key === 'east') return [112, 41, 79 + 23 * portrait];
    if (sceneKey() === 'stallion' && key === 'east') return [122, 34, 73];
    if (sceneKey() === 'morning' && key === 'south') return [171, 19.5, 43];
    if (site.value === 'queenmaker' && key === 'south')
      return [137, 35, clamp((46 * usableHeight) / w, 97, 135)];
    if (sceneKey() === 'sam' && key === 'sky') return [0, 27, 74];
    return null;
  }
  function chapterReading(key, desc) {
    if (!dated()) return desc;
    if (site.value === 'queenmaker' && key === 'south') {
      if (observer.stellar) {
        const height = (name, pin) => {
          const altitude = bearing(V(groups.maid.ids[pin]))[1];
          return name + ' ' + round(abs(altitude)) + '° ' + (altitude < 0 ? 'below' : 'up');
        };
        return height('Eye',3) + ' · ' + height('Hair',2);
      }
      // The first model tested a single point in the drawing.
      const point = fromEcliptic(inclinedCircle(187.1 * R, 137 * R, 5.145 * R));
      const gap = acos(clamp(dot(lightAt('luna').v, point), -1, 1)) / R;
      return gap.toFixed(1) + '° from the crown';
    }
    const display = (v, name) => {
      const [az, e] = bearing(v);
      return (
        name + ' · ' + (e < 0 ? '−' : '') + abs(e).toFixed(1) + '° · ' + (round(mod(az, 360)) % 360) + '° az'
      );
    };
    if (sceneKey() === 'morning' && (key === 'south' || key === 'sword'))
      return display(V(6), culture.value === '3' ? 'Rigel' : 'Hilt');
    if ((sceneKey() === 'thief' && key === 'maid') || (sceneKey() === 'sam' && key === 'outlook'))
      return display(lightAt('red').v, culture.value === '3' ? 'Mars' : 'Thief');
    if (sceneKey() === 'stallion' && key === 'east') {
      const heights = horseIDs.map((i) => bearing(V(i))[1]);
      return round(min(...heights)) + '° to ' + round(max(...heights)) + '° up';
    }
    return desc;
  }
  function details(save = false, announce = true) {
    const m = round(clock);
    slider.value = m;
    detailExperiment();
    updateWatch();
    const txt = setTimeText();
    const mode = +culture.value;
    face.querySelector('[value="eye"]').textContent =
      mode === 3 ? 'Polaris' : mode === 2 ? 'Pole star' : 'The blue eye';
    opacity.disabled = mode > 1;
    show.disabled = false;
    fadeValue.textContent = mode > 1 ? 'Off' : opacity.value + '%';
    illustrations?.sync();
    for (const f of maps())
      face.querySelector('[value="' + f.key + '"]').textContent = f.names[mode === 2 ? 0 : mode];
    const p = maps().find((o) => o.key === face.value),
      elev = p ? bearing(centerOf(p))[1] : bearing(V(46))[1];
    setComparison(compareFigure, p || (face.value === 'eye' ? maps().find(f => f.key === 'ice') : null));
    const compass = dirs[mod(round(az / 45), 8)];
    const eyeName =
      mode === 3 ? 'Polaris' : mode === 2 ? 'Pole star' : mode === 1 ? 'Rider’s eye' : 'Dragon’s eye';
    let desc = p
      ? elev >= 0
        ? round(elev) + '° above horizon'
        : 'Below horizon'
      : ['south', 'east', 'free'].includes(face.value)
        ? compass + ' · ' + round(el) + '° up'
        : eyeName + ' · ' + round(elev) + '° high';
    if (['west', 'down', 'free', 'outlook'].includes(face.value) || spot())
      desc = compass + ' · ' + round(abs(el)) + '° ' + (el >= 0 ? 'up' : 'down');
    if (isLight(face.value)) {
      const id = face.value;
      const v = lightAt(id).v;
      const [a, e] = bearing(v),
        side = dirs[mod(round(a / 45), 8)];
      const suffix =
        id === 'luna' ? ' · ' + round(50 * (1 - clamp(dot(v, sunDirection), -1, 1))) + '% lit' : '';
      desc = side + ' · ' + round(abs(e)) + '° ' + (e >= 0 ? 'up' : 'below') + suffix;
    }
    if (face.value === 'wandering') {
      const above = planets.filter(({ id }) => dot(lightAt(id).v, vert) > 0).length;
      desc = above + ' of ' + planets.length + ' wanderers above horizon';
    }
    if (face.value === 'fire') desc = 'West · Wat’s Wood';
    if (face.value === 'dome') desc = 'Zenith · ' + dirs[mod(round(az / 45) + 4, 8)] + ' up';
    if (p?.key === 'ice' || face.value === 'eye')
      desc = eyeName + ' · ' + round(bearing(V(46))[1]) + '° high';
    if (face.value === 'zenith' || (p?.key === 'crown' && onRoad())) {
      const check = +culture.value === 2 ? [] : isHigh() ? [topJewel] : crownIDs;
      const sep = check.length ? min(...check.map((i) => acos(clamp(dot(V(i), vert), -1, 1)) / R)) : 0;
      let who = isHigh()
        ? mode === 3
          ? 'μ CrB'
          : mode === 1
            ? 'Hanging ring'
            : 'High jewel'
        : 'Nearest arc star';
      desc = check.length ? who + ' · ' + sep.toFixed(sep < 2 ? 2 : 1) + '° from zenith' : 'Looking overhead';
    }
    desc = visibility(p, chapterReading(face.value, desc));
    if ((announce || oldTime < 0) && readout.textContent !== desc) readout.textContent = desc;
    canvas.setAttribute(
      'aria-label',
      site.selectedOptions[0].text +
        ', ' +
        txt +
        '. Looking ' +
        compass +
        ', ' +
        round(abs(el)) +
        (el >= 0 ? ' degrees up. ' : ' degrees down. ') +
        desc +
        '. Drag to pan or use the controls.',
    );
    oldTime = m;
    syncControls();
  }
  function request() {
    if (!frame) frame = requestAnimationFrame(tick);
  }
  function stop() {
    if (runningYear) {
      runningYear = false;
      playYear.classList.remove('running');
      playYear.setAttribute('aria-label', 'Play the year');
      playYear.title = 'Play the year';
      playYear.querySelector('span').textContent = 'Play year';
    }
    playing = false;
    play.querySelector('span').textContent = 'Play';
    play.setAttribute('aria-label', 'Play the night');
  }
  // Use both readings for the same camera. Switching traditions has no effect
  // on the view, even when one version of the figure extends farther out.
  const oldCrownEdges = coronet.edge.concat(cradle.edge),
    newCrownEdges = royal.edge.concat(hanging.edge);
  const envelopes = {
    ...Object.fromEntries(shared.map((f) => [f.key, f.edge])),
    ship: galley.edge,
    ice: ice.edge.concat(rider.edge),
    get crown() {
      return isHigh() ? newCrownEdges : oldCrownEdges;
    },
    horse: stallion.edge.concat(lord.edge),
  };
  let manualZoom = false,
    overview = 'outlook';
  function domeFov() {
    const edge = max(40, min(w, usableHeight) - 48);
    return (4 * Math.atan(usableHeight / edge)) / R;
  }
  // Keep the full rearing Stallion beside the Crown at the trial crossing.
  function overheadFov() {
    const aspect = w / usableHeight;
    const field = story === 'jaime' ? 35 : 31;
    return min(story === 'jaime' ? 110 : 95, (4 * Math.atan(tan((field * R) / 4) * max(1, 1.44 / aspect))) / R);
  }
  function changeZoom(value) {
    manualZoom = true;
    anim = null;
    fov = clamp(value, 5, face.value === 'dome' ? domeFov() : 155);
    request();
  }

  function focusPose(key) {
    if (key === 'eye') {
      const [a, e] = bearing(V(46));
      return [a, e, clamp(7.7 * max(1, usableHeight / w), 5, 16)];
    }
    const f = maps().find((o) => o.key === key),
      edge = envelopes[key];
    let [a, e] = bearing(centerOf(f)),
      span = 0;
    for (let pass = 0; pass < 3; pass++) {
      const front = horiz(a * R, e * R),
        across = horiz((a + 90) * R, 0),
        above = cross(across, front);
      const pts = edge.map((p) => {
        const k = 1 / (1 + dot(p, front));
        return [k * dot(p, across), k * dot(p, above)];
      });
      const [l, b, r, t] = bounded(pts),
        dx = 0.5 * (l + r),
        dy = 0.5 * (b + t);
      // Close to the zenith, recentering changes the orientation on the next
      // pass. Fit the farthest edge on each side, even if the bounds are asymmetric.
      span = 2 * max((max(abs(l), abs(r)) * usableHeight) / w, abs(t), abs(b));
      if (pass === 2) break;
      const next = unit(add(add(front, across, 2 * dx), above, 2 * dy));
      [a, e] = bearing(next);
    }
    if (sceneKey() === 'thief' && key === 'maid' && !observer.stellar) {
      // Keep her hand, the low Moon and the fire in the opening field.
      // Continue tracking the stars normally as they set behind the rocks.
      const k = clamp(1 - abs(clock - 426) / 80, 0, 1);
      const width = (4 * Math.atan((tan((40 * R) / 4) * usableHeight) / w)) / R;
      const normal = clamp((4 * Math.atan(span / 1.48)) / R, 5, 104);
      const aim = a + k * (mod(178 - a + 180, 360) - 180);
      const elevation = max(4, e + k * (13 - e));
      let field = normal + k * (clamp(width, 47, 105) - normal);
      if (k > 0) {
        // The shifted centre has different projected bounds. In portrait a
        // linear blend of the two fields alone can cut off her outstretched arm.
        const front = horiz(aim * R, elevation * R);
        const across = horiz((aim + 90) * R, 0),
          above = cross(across, front);
        let extent = 0;
        for (const p of edge) {
          const u = max((abs(dot(p, across)) * usableHeight) / w, abs(dot(p, above)));
          extent = max(extent, u / (1 + dot(p, front)));
        }
        field = max(field, (4 * Math.atan(extent / 0.94)) / R);
      }
      return [aim, elevation, field];
    }
    const padding = key === 'maid' && (site.value === 'passage' || story === 'arianne' || sceneKey() === 'thief') ? 0.63 : w < 480 ? 0.79 : 0.76;
    return [a, clamp(e, 4, 89.9), clamp((4 * Math.atan(span / (2 * padding))) / R, 5, 104)];
  }
  function lightPose(k) {
    const [a, e] = bearing(lightAt(k).v);
    if (k === 'luna' && observer.stellar && (atWindow() || sceneKey()==='thief'))
      return [a,clamp(e,10,89.8), 49+27*clamp(1.42-w/max(1,usableHeight),0,1)];
    return [a, clamp(e, 7, 89.8), k === 'luna' ? 34 : k === 'sol' ? 50 : 41];
  }
  // Frame the visible arc, with room for the skyline. While the clock runs
  // keep this panorama still. Selecting one light tracks it instead.
  function watchPose(subset) {
    const candidates = subset || brightArc.map(({ id }) => lightAt(id).v).filter((v) => dot(v, vert) > 0.001);
    const clear = candidates.filter((v) => !behind(v));
    const lightsUp = clear.length ? clear : candidates;
    if (!lightsUp.length) return [observer.lat >= 0 ? 180 : 0, 32, 89];
    let [a, e] = bearing(unit(lightsUp.reduce((v, p) => add(v, p), [0, 0, 0])));
    let span = 0;
    for (let i = 0; i < 3; i++) {
      e = clamp(e, 20, 89.5);
      const front = horiz(a * R, e * R),
        across = horiz((a + 90) * R, 0),
        above = cross(across, front);
      const [l, b, r, t] = bounded(
        lightsUp.map((p) => {
          const k = 1 / (1 + dot(p, front));
          return [k * dot(p, across), k * dot(p, above)];
        }),
      );
      span = max((abs(l) * usableHeight) / w, (abs(r) * usableHeight) / w, abs(t), abs(b));
      if (i < 2) [a, e] = bearing(unit(add(add(front, across, l + r), above, b + t)));
    }
    const field = (4 * Math.atan(span / 0.62)) / R;
    if (field > 131 && lightsUp.length > 1) {
      // On opposite horizons, favour the higher or tighter grouping. The
      // other lights stay available in the register at their true bearings.
      const merit = (v) => dot(v, vert) + lightsUp.reduce((q, p) => q + dot(v, p), 0);
      const ordered = lightsUp.slice().sort((x, y) => merit(y) - merit(x));
      return watchPose(ordered.slice(0, -1));
    }
    return [a, clamp(e + 2.6, 18, 68), clamp(field, 60, 117)];
  }
  function firePose() {
    return [
      285,
      16,
      clamp((4 * Math.atan(tan((43 * R) / 4) * max(1, (0.85 * usableHeight) / w))) / R, 43, 82),
    ];
  }
  function track() {
    if (face.value === 'outlook' || face.value === 'down' || spot()) {
      if (!manualZoom) [az, el, fov] = outlookPose(face.value);
      return;
    }
    if (isLight(face.value)) {
      const [a, e, z] = lightPose(face.value);
      az = a;
      el = e;
      if (!manualZoom) fov = z;
      return;
    }
    if (face.value === 'fire') {
      if (!manualZoom) fov = firePose()[2];
      return;
    }
    if (face.value === 'zenith') {
      az = 180;
      el = 82;
      if (!manualZoom) fov = overheadFov();
      return;
    }
    if (face.value === 'dome') {
      el = 90;
      if (!manualZoom) fov = domeFov();
      else fov = min(fov, domeFov());
      return;
    }
    if (face.value === 'wandering') {
      if (!manualZoom && !playing && !runningYear) [az, el, fov] = watchPose();
      return;
    }
    if (!envelopes[face.value] && face.value !== 'eye') return;
    const [a, e, z] = focusPose(face.value);
    az = a;
    el = e;
    if (!manualZoom) fov = z;
  }
  function tick(t) {
    frame = 0;
    const dt = prev ? min(0.065, (t - prev) / 1000) : 0;
    prev = t;
    let done = false;
    if (runningYear) {
      // The seasonal dial wraps. The planets keep their elapsed time, so
      // a year from any starting night returns the stars, not the planets.
      cycleProgress = min(cycleEnd, cycleProgress + dt * 8);
      elapsedYears = Math.floor(cycleProgress / 360);
      changeNight(cycleProgress - elapsedYears * 360, cycleFraction);
      if (cycleProgress >= cycleEnd) {
        stop();
        done = true;
      }
    }
    if (playing) {
      clock = min(observer.length, clock + dt * 21);
      if (clock >= observer.length) {
        stop();
        done = true;
      }
    }
    basis();
    if (anim) {
      let a = clamp((t - anim.start) / anim.span, 0, 1);
      a = a * a * (3 - 2 * a);
      const c = anim.from,
        d = anim.to;
      az = c[0] + (mod(d[0] - c[0] + 180, 360) - 180) * a;
      el = c[1] + (d[1] - c[1]) * a;
      fov = c[2] + (d[2] - c[2]) * a;
      if (a >= 1) {
        anim = null;
        done = true;
        track();
      }
    } else if (playing) track();
    render();
    if (done || runningYear || round(clock) !== oldTime)
      details(
        done,
        runningYear
          ? Math.floor(cycleProgress) !== Math.floor(cycleProgress - dt * 8)
          : !playing || round(clock) % 15 === 0,
      );
    if (playing || anim || runningYear) request();
  }
  function look(k, instant = false) {
    if (k === 'wandering') showWatch(true);
    face.value = k;
    hover = '';
    manualZoom = false;
    basis();
    let target;
    if (
      ['sky', 'dome', 'zenith', 'south', 'east', 'luna', 'fire', 'west', 'down', 'outlook'].includes(k) ||
      spot(k)
    )
      overview = k;
    if (k === 'outlook' || k === 'down' || spot(k)) {
      if (!terrainOn()) {
        landButton.setAttribute('aria-pressed', 'true');
        nameButton.disabled = false;
      }
      target = outlookPose(k);
    } else if (k === 'west') {
      target = [-90, 26, 70];
    } else if (k === 'sky') {
      target = atWindow() ? windowPose() : [northHeading(), latitude() * 0.57, 75];
    } else if (k === 'dome') {
      target = [180, 90, domeFov()];
    } else if (k === 'zenith') {
      target = [180, 82, overheadFov()];
    } else if (k === 'east') {
      target = site.value === 'jon' ? [81, 29, 60] : [90, 24, 68];
    } else if (k === 'wandering') {
      target = watchPose();
    } else if (isLight(k)) {
      target = lightPose(k);
    } else if (k === 'fire') {
      target = firePose();
    } else if (k === 'south') {
      target = [180, 30, 78];
    } else if (k === 'free') {
      request();
      return;
    } else {
      target = focusPose(k);
    }
    target = chapterPose(k) || target;
    if (reduce.matches || instant) {
      [az, el, fov] = target;
      anim = null;
      render();
      details(!instant);
    } else {
      anim = { from: [az, el, fov], to: target, start: performance.now(), span: 680 };
      request();
    }
  }
  function detailExperiment() {
    if (visitor) { storyTimes(); return stationControls(); }
    const active = jaime();
    const book = setScenePanel();
    stationControls();
    trialPanel.hidden = false;
    freeBand.hidden = book;
    trialPanel.classList.toggle('free-mode', !book);
    if (!book) {
      const facts = q('[data-length-readout]');
      const str = duration(observer.local.length) + ' night';
      if (facts.textContent !== str) facts.textContent = str;
    }
    sceneFields.hidden = returnToTop.hidden = studyResult.hidden = !active;
    if (!active) return;
    const { transit, length, best } = observer,
      day = transit > length;
    const when = day
      ? best === length
        ? duration(transit - length) + ' after dawn'
        : duration(stellarDay - transit) + ' before dusk'
      : duration(length - transit) + ' before dawn';
    const msg =
      duration(length) +
      ' night · ' +
      (culture.value === '3'
        ? 'μ CrB'
        : !isHigh()
          ? 'Eighth star'
          : culture.value === '1'
            ? 'Ring'
            : 'Jewel') +
      ' highest ' +
      when;
    if (studyResult.textContent !== msg) studyResult.textContent = msg;
  }
  function closestTonight() {
    stop();
    setObserver();
    clock = observer.best;
    overview = 'sky';
    look('zenith', true);
    details(true);
  }
  if (!visitor) {
    sunPath.onchange = orbit.onchange = observerLat.onchange = returnToTop.onclick = closestTonight;
  }
  function changeNight(angle, fraction, keepHour = false) {
    // When comparing two typed dates, hold the requested hour whenever
    // possible. Animation and the slider still follow the fraction of night.
    const minute = observer.zero + clock;
    chooseYear(angle);
    setObserver();
    clock = keepHour ? clamp(minute - observer.zero, 0, observer.length) : observer.length * fraction;
    anim = null;
    basis();
    if (face.value !== 'wandering') track();
  }
  function toggleWatch(on) {
    stop();
    showWatch(on);
    if (on) look('wandering', true);
    else {
      if (face.value === 'wandering' || isLight(face.value)) {
        face.value = 'free';
        overview = 'outlook';
        anim = null;
      }
      details(true);
      request();
    }
  }
  if (!visitor) {
    watchOpen.onclick = () => toggleWatch(watches.hidden);
    q('[data-wander-close]').onclick = () => {
      toggleWatch(false);
      watchOpen.focus({ preventScroll: true });
    };
    paths.onchange = request;
    yearSlide.oninput = () => {
      stop();
      const a = +yearSlide.value;
      changeNight(a, clock / observer.length);
      details(false);
      request();
    };
    yearSlide.onchange = () => details(true);
    epoch.onchange = () => {
      stop();
      const fraction = clock / observer.length;
      const previous = freeClock;
      freeClock = epoch.value;
      firstYear = freeClock === 'study' ? 0 : recurrence;
      if (freeClock==='stellar') daylight.value = 'stellar';
      else if (previous==='stellar') daylight.value = 'base';
      elapsedYears = 0;
      cycleEnd = 0;
      changeNight(+year.value,fraction);
      if (face.value==='wandering') track();
      details(true);
      request();
    };
    dayField.onfocus = () => {
      stop();
      dayField.select();
    };
    dayField.onkeydown = (event) => {
      event.stopPropagation();
      if (event.key === 'Enter') {
        event.preventDefault();
        if (dayField.reportValidity()) dayField.blur();
      } else if (event.key === 'Escape') {
        dayField.value = String(round((solarLongitude() * wanderingSky.year) / 360));
        dayField.blur();
      }
    };
    dayField.onchange = () => {
      if (observer.trial || !dayField.validity.valid) return;
      const days = dayField.valueAsNumber;
      stop();
      elapsedYears = Math.floor(days / wanderingSky.year);
      cycleEnd = 0;
      changeNight(
        ((days - elapsedYears * wanderingSky.year) * 360) / wanderingSky.year,
        clock / observer.length, observer.stellar,
      );
      details(true);
      request();
    };
    dayField.onblur = () => {
      dayField.value = String(round((solarLongitude() * wanderingSky.year) / 360));
    };
    playYear.onclick = () => {
      if (runningYear) {
        stop();
        details(true);
        return;
      }
      stop();
      if (observer.trial) return;
      cycleFraction = clock / observer.length;
      const start = solarLongitude();
      if (abs(start - cycleProgress) > 0.00001 || cycleEnd <= cycleProgress) cycleEnd = start + 360;
      cycleProgress = start;
      runningYear = true;
      prev = 0;
      playYear.classList.add('running');
      playYear.title = 'Pause the year';
      playYear.setAttribute('aria-label', 'Pause the year');
      playYear.querySelector('span').textContent = 'Pause year';
      jumpBox.hidden = true;
      request();
    };
    q('[data-leave-trial]').onclick = () => {
      const angle = observer.stellar ? mod(observer.offset * 360 / wanderingSky.year,360) : mod(observer.lambda / R, 360),
        fraction = clock / observer.length;
      const loc = stationKey(),
        here = stationId(),
        target = face.value,
        daylightMode = observer.experiment;
      firstYear = dated() ? recurrence : 0;
      freeClock = observer.stellar ? 'stellar' : dated() ? 'story' : 'study';
      stop();
      linkTime.checked = false;
      posts.set(loc, here);
      site.value = loc;
      // Carry the actual reading through even after a prior custom location edit.
      edits.set(loc, { lat: observer.lat, lon: observer.lon });
      daylight.value = observer.stellar ? 'stellar' : daylightMode;
      elapsedYears = observer.stellar ? Math.floor(observer.offset / wanderingSky.year) : 0;
      cycleEnd = 0;
      chooseYear(angle);
      setObserver();
      clock = observer.length * fraction;
      detailExperiment();
      overview = 'outlook';
      look(isLight(target) ? target : 'wandering', true);
    };
    year.onchange = daylight.onchange = () => {
      if (daylight.value === 'stellar') freeClock = 'stellar';
      else if (freeClock==='stellar') {
        freeClock = 'story';
        firstYear = recurrence;
        if (elapsedYears<0) elapsedYears=0;
      }
      const fraction = clock / observer.length;
      stop();
      setObserver();
      clock = observer.length * fraction;
      anim = null;
      basis();
      track();
      details(true);
      request();
    };
    higher.onchange = () => {
      hover = '';
      if (face.value === 'crown' && !manualZoom) {
        basis();
        track();
      }
      details(true);
      request();
    };
  }
  site.onchange = () => {
    if (scenery) scenery.checked = false;
    const wasDated = !visitor && dated();
    setPlace(site.value);
    if ((wasDated || dated()) && location.protocol !== 'file:')
      history.replaceState(null, '', '#' + (dated() && !observer.stellar ? 'first-' : '') +
        (observer.trial ? site.value : stationId()));
  };
  culture.onchange = () => {
    if (culture.value === '2') show.checked = false;
    else if (+opacity.value === 0) show.checked = true;
    hover = '';
    request();
    details(true);
  };
  face.onchange = () => {
    if (runningYear) stop();
    look(face.value);
  };
  slider.oninput = () => {
    if (playing || runningYear) stop();
    clock = +slider.value;
    if (onRoad() && abs(clock - observer.best) < 0.5) clock = observer.best;
    anim = null;
    basis();
    track();
    details(false);
    request();
  };
  slider.onchange = () => details(true);
  play.onclick = () => {
    if (runningYear) stop();
    if (playing) {
      stop();
      details(true);
      return;
    }
    jumpBox.hidden = true;
    if (clock >= observer.length - 0.05) clock = 0;
    playing = true;
    prev = 0;
    play.querySelector('span').textContent = 'Pause';
    play.setAttribute('aria-label', 'Pause the night');
    request();
  };
  function free() {
    anim = null;
    if (face.value !== 'dome') face.value = 'free';
    hover = '';
    request();
  }
  host.querySelectorAll('[data-pan]').forEach(
    (b) =>
      (b.onclick = () => {
        free();
        az = mod(az + 180 + Number(b.dataset.pan) * min(fov * 0.65, 42), 360) - 180;
        details(true);
      }),
  );
  host.querySelectorAll('[data-zoom]').forEach(
    (b) =>
      (b.onclick = () => {
        changeZoom(fov * (b.dataset.zoom === '1' ? 0.78 : 1 / 0.78));
        details(true);
      }),
  );
  opacity.oninput = () => {
    if (+opacity.value === 0) show.checked = true;
    details();
    request();
  };
  opacity.onchange = () => details(true);
  show.onchange = () => {
    details(true);
    request();
  };

  const fingers = new Map();
  let pin = 0,
    baseFov = 75,
    dragX = 0,
    dragY = 0,
    moved = 0,
    panAz = 0,
    panEl = 0;
  function local(e) {
    let b = canvas.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top];
  }
  // Inspect the objects actually drawn, in CSS pixels. A short click retains
  // its original meaning; only a successful hold consumes the click.
  const starHits = new Float32Array(count * 3);
  const card = document.createElement('aside'), ring = document.createElement('div');
  card.dataset.starCard = '';
  card.setAttribute('aria-label','Sky object');
  card.style.cssText = 'position:fixed;z-index:10001;box-sizing:border-box;max-height:calc(100vh - 20px);overflow:auto;width:min(284px,calc(100vw - 20px));padding:14px 16px;background:#0b182bf7;color:#e4ecfc;border:1px solid #ac925e;border-radius:10px;box-shadow:0 6px 24px #02081588;font:14px/1.5 system-ui;text-align:left;user-select:text';
  ring.style.cssText = 'position:fixed;pointer-events:none;z-index:10000;transform:translate(-50%,-50%);border:1px solid #ffdc92;border-radius:50%;box-shadow:0 0 3px #142135';
  card.innerHTML = '<strong style="display:block;color:#ffdc92;font:21px Georgia"></strong><div style="white-space:pre-line;margin-top:6px"></div><div style="display:flex;gap:12px;margin-top:9px"><button type="button">Copy details</button><button type="button">Close</button></div>';
  const [heading, description, actions] = card.children;
  const [copyInfo, closeInfo] = actions.children;
  const compareStar = document.createElement('a');
  compareStar.textContent = 'Compare with our sky';
  compareStar.dataset.compareStar = '';
  compareStar.target = '_blank';
  compareStar.rel = 'noopener';
  compareStar.style.cssText = 'color:#ffdc92;line-height:2.5;text-decoration:underline;text-underline-offset:.2em';
  card.insertBefore(compareStar, actions);
  for (const b of actions.children) b.style.cssText='font:14px system-ui;color:#ffe0a6;background:#17283f;border:1px solid #596375;border-radius:6px;padding:8px 11px;cursor:pointer';
  document.body.append(card,ring);
  let holdTimer, hoverTimer, held=false, pinned=false;
  function dismissInfo() {
    clearTimeout(holdTimer);
    clearTimeout(hoverTimer);
    pinned=false;
    ring.style.display=card.style.display='none';
  }
  dismissInfo();
  closeInfo.onclick=()=>{dismissInfo();canvas.focus({preventScroll:true})};
  copyInfo.onclick=async()=>{
    try {
      await navigator.clipboard.writeText(heading.textContent+'\n'+description.textContent);
      copyInfo.textContent='Copied';
    } catch {
      const range=document.createRange();
      range.setStartBefore(heading); range.setEndAfter(description);
      const selection=getSelection();
      selection.removeAllRanges(); selection.addRange(range);
      copyInfo.textContent='Select and copy';
    }
  };
  function inspectSky(x,y,lock,touch=false) {
    if (pinned || (!lock && (playing || runningYear || anim))) return;
    let best=touch?17:8, obj;
    function near(px,py,r,id,v) {
      const d=hypot(px-x,py-y)-min(r,10);
      if (d<best && !behind(v)) {
        best=d; obj={px,py,r,id,v};
      }
    }
    for (let i=0;i<count;i++) {
      const j=3*i;
      if (starHits[j+2] && abs(starHits[j]-x)<30)
        near(starHits[j],starHits[j+1],starHits[j+2],i,V(i));
    }
    for (const a of skySymbols) if (a.id) near(a.x,a.y,a.r,a.id,inv(a.x,a.y));
    if (!obj) return;
    if (lock) { stop(); held=true; }
    pinned=lock;
    const {id,v,px,py,r}=obj, info=[];
    setComparison(compareStar, null);
    if (typeof id==='number') {
      const f=maps().find(m=>m.ids.includes(id));
      const slot=f?.ids.indexOf(id);
      if (lock && f) setComparison(compareStar, f, f.hip[slot]);
      heading.textContent=f?f.labels[slot]:'Observatory star '+(id+1);
      if (f) info.push([f.names[+culture.value===1?1:0], drawingDetail(f,slot)].filter(Boolean).join(' · '));
      info.push((f?.hip[slot] && heading.textContent !== 'HIP '+f.hip[slot]?'HIP '+f.hip[slot]+' · ':'')+'Magnitude '+stars[id].mag.toFixed(2));
    } else {
      heading.textContent=byId[id].earth;
      if(id==='red') info.push('Red wanderer · The Thief');
      if(id==='luna') info.push(round(lightAt(id).lit*100)+'% illuminated');
    }
    const [bearingDeg,height]=bearing(v);
    info.push('RA '+mod(atan2(v[1],v[0])/R,360).toFixed(2)+'° · Dec '+(asin(clamp(v[2],-1,1))/R).toFixed(2)+'°');
    info.push('Az '+mod(bearingDeg,360).toFixed(1)+'° · Alt '+height.toFixed(1)+'°');
    info.push(site.selectedOptions[0].text+' · '+timeString(solarMinutes(clock)));
    if (!lock) info.push('Hold to pin this object');
    description.textContent=info.join('\n');
    copyInfo.textContent='Copy details';
    actions.style.display=lock?'flex':'none';
    card.style.pointerEvents=lock?'auto':'none';
    const box=canvas.getBoundingClientRect(), left=box.left+px, top=box.top+py;
    card.style.display=ring.style.display='block';
    ring.style.width=ring.style.height=max(26,2*r+10)+'px';
    ring.style.left=left+'px';ring.style.top=top+'px';
    const cw=card.offsetWidth,ch=card.offsetHeight;
    card.style.left=clamp(left+cw+30<innerWidth?left+22:left-cw-22,10,innerWidth-cw-10)+'px';
    card.style.top=clamp(innerWidth<2*cw+60?(top>ch+30?top-ch-24:top+24):top-ch/2,10,innerHeight-ch-10)+'px';
  }
  canvas.addEventListener('pointerleave',()=>{if(!pinned&&!fingers.size)dismissInfo()});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  document.addEventListener('pointerdown',e=>{if(!card.contains(e.target))dismissInfo()},true);
  document.addEventListener('keydown',e=>{if(card.contains(e.target)&&e.key!=='Escape')return;if(e.key==='Escape'&&pinned){e.preventDefault();e.stopPropagation()}dismissInfo()},true);
  window.addEventListener('resize',dismissInfo);
  window.addEventListener('scroll',e=>{if(e.target!==card)dismissInfo()},true);
  window.addEventListener('blur',dismissInfo);
  canvas.addEventListener('wheel',dismissInfo);

  function hitAt(x, y) {
    const land = placeHits.find(([u, v, r]) => abs(u - x) < r + 4 && abs(v - y) < 16);
    if (land) return land[3];
    const light = !visitor && skySymbols.find(
      (s) => s.id && hypot(x - s.x, y - s.y) <= max(12, s.r + 4) && !behind(inv(s.x, s.y)),
    );
    if (light && culture.value !== '2') return light.id;
    const ray = inv(x, y);
    if (+culture.value === 2 || dot(ray, vert) < 0 || behind(ray)) return '';
    let best = 1.18,
      id = '';
    for (const a of hit) {
      if (!a.visible) continue;
      const [u, v, b] = a.box || [-1e3, -1e3, 0];
      const [x0, y0, x1, y1] = a.bound;
      const inside = x >= x0 - 6 && x <= x1 + 6 && y >= y0 - 6 && y <= y1 + 6;
      const d = min(
        inside ? hypot(a.x - x, a.y - y) / max(18, a.r * 0.86) : Infinity,
        ...a.ps.map((z) => hypot(z[0] - x, z[1] - y) / 13),
      );
      if (abs(x - u) < b + 6 && abs(y - v) < 14) return a.f.key;
      if (d < best) {
        best = d;
        id = a.f.key;
      }
    }
    return id;
  }
  function pinch() {
    const [a, b] = [...fingers.values()];
    return max(2, hypot(a[0] - b[0], a[1] - b[1]));
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return;
    anim = null;
    canvas.style.cursor = '';
    canvas.focus({ preventScroll: true });
    const p = local(e);
    canvas.setPointerCapture(e.pointerId);
    held=false;
    fingers.set(e.pointerId, p);
    if (fingers.size > 1) {
      pin = pinch();
      baseFov = fov;
      moved = 99;
      return;
    }
    [dragX, dragY] = p;
    panAz = az;
    panEl = el;
    moved = 0;
    holdTimer=setTimeout(()=>{
      if(fingers.size===1 && moved<=4) inspectSky(dragX,dragY,true,e.pointerType!=='mouse');
    },440);
  };
  canvas.onpointermove = (e) => {
    const [x, y] = local(e);
    if (!fingers.has(e.pointerId)) {
      if (e.pointerType === 'mouse') {
        if (!pinned && !fingers.size) {
          dismissInfo();
          hoverTimer=setTimeout(()=>inspectSky(x,y,false),300);
        }
        const k = hitAt(x, y);
        canvas.style.cursor = k ? 'zoom-in' : '';
        if (k !== hover) {
          hover = k;
          request();
        }
      }
      return;
    }
    if(held && fingers.size===1)return;
    fingers.set(e.pointerId, [x, y]);
    if (fingers.size > 1) {
      changeZoom((baseFov * pin) / pinch());
      return;
    }
    moved = max(moved, hypot(x - dragX, y - dragY));
    if (moved > 4 && face.value === 'dome') {
      free();
      az = mod(panAz + 180 - ((x - dragX) * 180) / w, 360) - 180;
      return;
    }
    if (moved > 4) {
      free();
      az = mod(panAz + 180 - ((x - dragX) * fov) / h / max(0.47, cos(panEl * R)), 360) - 180;
      el = clamp(panEl + ((y - dragY) * fov) / h, -84, 89);
      request();
    }
  };
  canvas.onpointerleave = () => {
    if (hover) {
      hover = '';
      request();
    }
  };
  function release(e) {
    if (!fingers.has(e.pointerId)) return;
    clearTimeout(holdTimer);
    fingers.delete(e.pointerId);
    if(held){held=false;return;}
    if (fingers.size) {
      [dragX, dragY] = [...fingers.values()][0];
      panAz = az;
      panEl = el;
      return;
    }
    if (moved <= 4 && e.type === 'pointerup') {
      const id = hitAt(...local(e));
      if (isLight(id)) {
        showWatch(true);
        look(face.value === id ? 'wandering' : id, true);
      } else if (id) look(id === face.value ? (spot(id) ? 'outlook' : overview) : id);
      else if (labels.includes(face.value) || face.value === 'eye') look(overview);
    } else {
      details(true);
      request();
    }
  }
  canvas.onpointerup = release;
  canvas.onpointercancel = release;
  function resize() {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    w = box.width;
    h = box.height;
    measureOverlays();
    usableHeight = h - (host.classList.contains('immersive') ? 0 : min(h * 0.21, 56));
    ratio = min(devicePixelRatio || 1, 2.4);
    canvas.width = round(w * ratio);
    canvas.height = round(h * ratio);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    const sample = min(0.64, Math.sqrt(176000 / (w * h)));
    atmos.width = max(1, round(w * sample));
    atmos.height = max(1, round(h * sample));
    texture = bg.createImageData(atmos.width, atmos.height);
    lastSky = '';
    if (chapterPose(face.value) && !manualZoom && !anim) [az, el, fov] = chapterPose(face.value);
    else if (face.value === 'sky' && !manualZoom && !anim) {
      if (atWindow()) [az, el, fov] = windowPose();
      else az = northHeading();
    }
    basis();
    if (!anim) track();
    render();
    details();
  }
  // Full-size viewer controls. The compact layout uses the same select elements.
  const notes = visitor ? q('[data-about]') : q('dialog'),
    notesButton = q('[data-action="notes"]');
  const traditions = [...host.querySelectorAll('[data-tradition]')];
  function syncControls() {
    if (!visitor) {
      const earthName = culture.value === '3' ? 'Earth' : 'Compare';
      culture.querySelector('[value="3"]').textContent = earthName;
      q('[data-tradition="3"]').textContent = earthName;
      for (const button of traditions)
        button.setAttribute('aria-pressed', String(button.dataset.tradition === culture.value));
    }
    for (const range of [slider, opacity])
      range.style.setProperty('--progress', (+range.value / +range.max) * 100 + '%');
  }
  for (const button of traditions)
    button.onclick = () => {
      culture.value = button.dataset.tradition;
      culture.onchange();
    };
  notesButton.onclick = () => {
    stop();
    if (!visitor) {
      const reading = q('[data-figure-guide]');
      const active = maps().find((model) => model.key === currentTarget());
      const route = guideRoutes[active?.art];
      reading.hash = route?.[0] || (!watches.hidden ? 'wanderers' : 'charts');
      reading.textContent = route ? 'this figure' : !watches.hidden ? 'the seven wanderers' : 'the drawings';
    }
    notes.showModal();
    notes.scrollTop = 0;
  };
  q('[data-action="close"]').onclick = () => notes.close();
  for (const link of notes.querySelectorAll('[data-watch-link],[data-story]'))
    link.onclick = (e) => {
      if (e.ctrlKey || e.shiftKey || e.altKey || e.metaKey) return;
      notes.close();
      if (location.hash === link.hash) {
        e.preventDefault();
        visitLink();
      }
    };
  notes.onclick = (e) => {
    const b = notes.getBoundingClientRect();
    if (
      e.target === notes &&
      (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
    )
      notes.close();
  };
  const hide = q('[data-action="hide"]'),
    restoreView = q('[data-action="restore"]');
  function setQuiet(on) {
    host.classList.toggle('immersive', on);
    if (on) canvas.focus({ preventScroll: true });
    else hide.focus({ preventScroll: true });
    if (visitor) resize();
  }
  hide.onclick = () => setQuiet(true);
  restoreView.onclick = () => setQuiet(false);
  function zoom(mult) {
    changeZoom(fov * mult);
    details();
  }
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      zoom(exp(clamp(e.deltaY * (e.deltaMode === 1 ? 0.035 : 0.0017), -0.29, 0.29)));
    },
    { passive: false },
  );
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || notes.open || geo?.open || (visitor && q('dialog[open]'))) return;
    const key = e.key.toLowerCase();
    if (key === 'escape' && host.classList.contains('immersive')) {
      setQuiet(false);
      return;
    }
    if (key === 'escape' && story) {
      leaveStory();
      e.preventDefault();
      return;
    }
    if (key === 'escape' && !watches.hidden) {
      q('[data-wander-close]').click();
      e.preventDefault();
      return;
    }
    const form = e.target.closest('input,select,button,summary');
    if (form && ['arrowleft', 'arrowup', 'arrowright', 'arrowdown', ' ', 'enter'].includes(key)) return;
    if (e.target.matches('select') && key.length === 1) return;
    if (key.startsWith('arrow')) {
      const step = min(fov * 0.12, 13);
      free();
      az = mod(az + 180 + (key === 'arrowleft' ? -1 : key === 'arrowright' ? 1 : 0) * step, 360) - 180;
      if (face.value !== 'dome')
        el = clamp(el + (key === 'arrowup' ? 1 : key === 'arrowdown' ? -1 : 0) * step, -84, 89.9);
      details();
      request();
    } else if (key === ' ') {
      play.click();
    } else if (key === 'd') look('dome');
    else if (key === 'w' && watchOpen) watchOpen.click();
    else if (key === 'v') turn();
    else if (key === 'l') nameButton.click();
    else if (key === 'b' && landButton) landButton.click();
    else if (key === 'n') look('sky');
    else if (key === 'h') setQuiet(!host.classList.contains('immersive'));
    else if (key === 'g' && !show.disabled) show.click();
    else if (key === 't') {
      culture.value = culture.value === '0' ? '1' : '0';
      culture.onchange();
    } else if (key === '+' || key === '=') zoom(0.8);
    else if (key === '-' || key === '_') zoom(1.25);
    else if (key === '?') notesButton.click();
    else return;
    e.preventDefault();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (playing || runningYear)) {
      stop();
      details();
    }
  });

  dark.addEventListener?.('change', request);
  // Named guide pages and a useful time and place to inspect each plate.
  // The Shadowcat has no dated sighting. Pick the spring equinox for a
  // clear view of Leo from Winterfell, without attaching a book chapter.
  const guideRoutes = {
    cat: ['shadowcat', '54'],
    sword: ['sword', 'morning'],
    lantern: ['lantern', 'davos'],
    sow: ['sow', 'dunk'],
    ghost: ['ghost', 'dunk'],
    maid: ['moonmaid', 'arianne'],
    stallion: ['stallion', 'jaime'],
    lord: ['horned-lord', 'jaime'],
    ice: ['ice-dragon', 'davos'],
    rider: ['rider', 'davos'],
    ship: ['galley', 'davos'],
    swan: ['swan', 'jaime'],
    crown: ['crown', 'jaime'],
    cradle: ['cradle', 'jaime'],
    'high-crown': ['high-crown', 'jaime'],
    'hanging-cradle': ['hanging-cradle', 'jaime'],
  };
  // Follow the active plate so the two traditions and both Crown heights
  // keep their own drawings. Catalogue stars outside the figures have no page.
  function setComparison(link, figure, hip) {
    if (!link) return;
    const slug = figure && !inEditor && guideRoutes[figure.art]?.[0];
    const hideArt = +opacity.value === 0 || +culture.value > 1;
    if (compareAll && link === compareFigure) {
      const all = 'guide/compare.html' + (hideArt ? '?art=off' : '') + '#all';
      if (compareAll.getAttribute('href') !== all) compareAll.setAttribute('href', all);
    }
    const query = [hip && 'hip=' + hip, hideArt && 'art=off'].filter(Boolean).join('&');
    const href = slug ? 'guide/compare.html' + (query ? '?' + query : '') + '#' + slug : '';
    if (link.getAttribute('href') === (href || null) && link.hidden === !href) return;
    link.hidden = !href;
    if (href) link.setAttribute('href', href);
    else link.removeAttribute('href');
  }
  function readFigure(art) {
    if (!Object.hasOwn(guideRoutes, art)) return;
    if (scenery) scenery.checked = false;
    culture.value = ['lord', 'cradle', 'rider', 'hanging-cradle'].includes(art) ? '1' : '0';
    const place = guideRoutes[art][1];
    if (art === 'cat') {
      freeClock = 'story'; firstYear = recurrence; elapsedYears = 0;
      year.value = '0';
      daylight.value = 'base';
      posts.set(place, 'winterfell');
    }
    setPlace(place, true);
    if (art === 'cat') clock = observer.length * 0.5;
    if (art === 'maid') clock = minuteAt(3.75);
    // On this trail the Sow sets behind a tree. Start the illustration
    // during twilight, before the hooves reach the branches. Dunk’s own
    // chapter link still opens at its original 74 minutes after dusk.
    if (art === 'sow') clock = 40;
    higher.checked = ['high-crown', 'hanging-cradle'].includes(art);
    show.checked = true;
    const model = maps().find((f) => f.art === art);
    if (model) look(model.key, true);
    details(true);
  }
  // Allow links to a lookout, a chart or a trial. Only known local keys can select scenery.
  function visitLink() {
    let tag = location.hash.slice(1).toLowerCase();
    if (visitor) {
      if (story) leaveStory(false);
      // Resolve old Site bookmarks without sending readers into the local experiments.
      const legacy = tag.replace(/^first-/, '');
      const oldStory = { crown: 'jaime', smuggler: 'davos', jon: 'stallion' };
      const alias = Object.hasOwn(oldStory, legacy) ? oldStory[legacy] : legacy;
      if (Object.hasOwn(storyViews, alias)) tag = storyPath(alias).toLowerCase();
      const art = legacy.startsWith('figure-') ? legacy.slice(7) : '';
      const chaptersToRead = { queenmaker: 'arianne', passage: 'wanderers', wanderers: 'wanderers',
        nights: 'nights', seasons: 'nights', interval: 'timeline', timeline: 'timeline', charts: 'charts', sources: 'sources' };
      const chapter = Object.hasOwn(guideRoutes, art) ? guideRoutes[art][0] :
        Object.hasOwn(chaptersToRead, legacy) ? chaptersToRead[legacy] : '';
      if (chapter) {
        const url = new URL(q('[data-guide]').href);
        url.hash = chapter;
        location.replace(url.href);
        return;
      }
      const key = Object.keys(storyViews).find((id) => storyPath(id).toLowerCase() === tag);
      if (key) {
        const station = chapters[key];
        posts.set(station, storyLookout(key));
        setPlace(station, true);
        enterStory(key);
        return;
      }
      if (!tag) {
        setPlace('54', true);
        return;
      }
    }
    if (!tag) return;
    showWatch(false);
    if (!visitor && tag === 'wanderers') {
      // An eastern arc above Oldtown shortly before dawn. The original Thief
      // passage is close to its fifth night before the midpoint.
      reference = null;
      firstYear = 0;
      freeClock = 'study';
      elapsedYears = 0;
      cycleEnd = 0;
      linkTime.checked = true;
      daylight.value = 'base';
      posts.set('26', 'oldtown');
      chooseYear(280 - ((5 + 5.8 / 24) * 360) / wanderingSky.year);
      setPlace('26', true);
      clock = observer.local.half + 5.8 * 60;
      look('wandering', true);
      return;
    }
    if (!visitor && tag.startsWith('figure-')) {
      readFigure(tag.slice(7));
      return;
    }
    for (const [key, base] of Object.entries(stations)) {
      const id = Object.keys(base.views).find((x) => x.toLowerCase() === tag);
      if (!id) continue;
      posts.set(key, id);
      face.value = 'outlook';
      if (scenery) scenery.checked = false;
      setPlace(key, true);
      return;
    }
    if (visitor) return;
    const first = tag.startsWith('first-');
    if (first) tag=tag.slice(6);
    if (Object.hasOwn(trials, tag)) {
      if (earlierTrials[tag].day != null) selectSeries(first);
      if (scenery) scenery.checked = false;
      setPlace(tag, true);
    }
  }
  if (visitor) {
    illustrations = setupIllustrations(host, [galley, ice, rider, coronet, royal, cradle, hanging, stallion, lord, ...shared], request);
    const reflow = new ResizeObserver(() => {
      measureOverlays();
      request();
    });
    for (const node of overlays) reflow.observe(node);
    // Offer targets that can actually be seen from this lookout now.
    const options = q('[data-sky-dialog]');
    const listTargets = () => {
      for (const f of maps()) {
        const pos = centerOf(f);
        const item = face.querySelector('[value="' + f.key + '"]');
        item.hidden = f.key !== face.value && (+culture.value === 2 || dot(pos, vert) <= 0 || behind(pos));
      }
      const eye = face.querySelector('[value="eye"]');
      eye.hidden = face.value !== 'eye' && behind(V(46));
    };
    q('[data-open-sky]').addEventListener('click', listTargets);
    culture.addEventListener('change', listTargets);
    options.addEventListener('close', () => {
      for (const item of face.options) if (item.value !== 'free') item.hidden = false;
    });
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  window.addEventListener('hashchange', visitLink);
  visitLink();
  if (inEditor) {
    const report = [station().views[stationId()], 'Opens at ' + output.textContent];
    if (observer.stellar) {
      report.push('Night ' + observer.offset);
      report.push('Moon ' + (100 * lightAt('luna').lit).toFixed(1) + '% lit');
    }
    parent.postMessage({type:'sky-preview',time:report.join(' · ')}, '*');
  }
})();

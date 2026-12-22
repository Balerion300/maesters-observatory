/* global chapterIntervals */
// Only the local study includes the calendar and season controls.
(() => {
  'use strict';
  const { abs, sin, cos, round, min, max, PI } = Math;
  // Computed by the same model that draws the dome (wanderers.test.cjs).
  // Orient the small discs alike so they compare illuminated area only.
  function slideDates() {
    const input = document.getElementById('capture-day');
    const label = document.getElementById('capture-label');
    const dates = document.querySelectorAll('[data-chapter-date]');
    const readings = document.querySelectorAll('[data-phase]');
    const moons = document.querySelectorAll('.moon-sequence path');
    const list = document.querySelectorAll('#shift-entries dd');
    const choices = document.querySelectorAll('[data-start]');
    const angle = (n) => abs(n).toFixed(1) + '°';
    const percent = (n) => n.toFixed(1) + '% lit';
    const update = () => {
      const row = chapterIntervals[+input.value - +input.min];
      const [
        d,
        pass,
        altitude,
        rising,
        separation,
        wall,
        hilt,
        camp,
        high,
        half,
        bearing,
        gap,
        nightfall,
        early,
        later,
      ] = row;
      label.value = 'Day ' + d;
      input.setAttribute('aria-valuetext', label.value);
      choices.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.start === d)));
      dates.forEach((n) => {
        n.textContent = 'Day ' + (d + Number(n.dataset.chapterDate));
      });
      [
        [pass, altitude],
        [nightfall, wall],
        [camp, high],
      ].forEach(([lit, el], i) => {
        const motion = i === 0 ? (rising ? ', rising' : ', falling') : '';
        readings[i].textContent = percent(lit) + ' · ' + angle(el) + (el < 0 ? ' below' : ' up') + motion;
        const x = 23 * (1 - lit / 50);
        moons[i].setAttribute(
          'd',
          'M0 -23A23 23 0 0 1 0 23 A' + abs(x) + ' 23 0 0 ' + (x < 0 ? 1 : 0) + ' 0 -23Z',
        );
      });
      const lines = [
        'Day ' + d + ' · ' + angle(separation) + ' from Spica in the Moonmaid.',
        'Day ' + (d + 61) + ' · Hilt ' + angle(hilt) + (hilt < 0 ? ' east' : ' west') + ' of south at dawn.',
        'Day ' +
          (d + 79) +
          ' · Lowest star climbs from ' +
          angle(early) +
          ' to ' +
          angle(later) +
          ' in an hour.',
        'Day ' + (d + 143) + ' · Moon ' + percent(half) + ' at Dragonstone.',
        'Day ' + (d + 193) + ' · Thief bears ' + angle(bearing) + ' clockwise from north.',
        'Day ' + (d + 221) + ' · Moon ' + angle(gap) + ' from the Moonmaid’s crown.',
      ];
      list.forEach((v, i) => {
        v.textContent = lines[i];
      });
    };
    choices.forEach((b) =>
      b.addEventListener('click', () => {
        input.value = b.dataset.start;
        update();
      }),
    );
    input.addEventListener('input', update);
    update();
  }
  slideDates();

  // The axis turns only in this thought experiment. The dome keeps the pole fixed.
  function seasonStudy() {
    const field = (id) => document.getElementById(id);
    const latitude = field('measure-site'),
      sun = field('declination'),
      elapsed = field('hold-days');
    const rad = PI / 180,
      tilt = 23.44 * rad,
      year = 365.25;
    // Catalogue record 46 (HIP 11767), as quantised in the dome.
    const ra = 37.94735637 * rad,
      dec = 89.26389355 * rad;
    const eye = [cos(ra) * cos(dec), sin(ra) * cos(dec), sin(dec)];
    const degree = (c) => (Math.acos(min(1, max(-1, c))) / rad).toFixed(1) + '°';
    const duration = (m) => Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm';
    const fixed = (x, k) => Number(x.toFixed(k)).toString();
    const set = (id, val) => {
      if (field(id).value !== val) field(id).value = val;
    };
    function measureSun() {
      const d = +sun.value;
      const desc = d ? fixed(abs(d), 2) + '° ' + (d < 0 ? 'south' : 'north') : 'Equator';
      set('sun-angle', desc);
      sun.setAttribute('aria-valuetext', desc);
      const H = Math.acos(min(1, max(-1, -Math.tan(+latitude.value * rad) * Math.tan(d * rad))));
      const mins = round((1440 * H) / PI);
      field('day-arc').style.width = (100 * H) / PI + '%';
      set('sun-hours', duration(mins));
      set('dark-hours', duration(1440 - mins));
      for (const b of document.querySelectorAll('[data-dec]'))
        b.setAttribute('aria-pressed', String(+b.dataset.dec === d));
    }
    function measurePole() {
      const t = +elapsed.value,
        fraction = t / year;
      const label =
        fraction === 0.5
          ? 'Half a year'
          : fraction === 1
            ? 'One year'
            : fixed(t, 3) + (t === 1 ? ' day' : ' days');
      set('season-days', label);
      elapsed.setAttribute('aria-valuetext', label);
      const phase = 2 * PI * fraction,
        c = cos(tilt),
        s = sin(tilt);
      // Rotate the starting pole (0,0,1) about ecliptic north (0,-s,c).
      const px = -s * sin(phase),
        py = c * s * (cos(phase) - 1),
        pz = c * c + s * s * cos(phase);
      field('pole-track').setAttribute('stroke-dasharray', fraction + ' 1');
      field('north-now').setAttribute(
        'transform',
        'translate(' + (210 + 136 * sin(phase)) + ' ' + (210 - 136 * cos(phase)) + ')',
      );
      set('drift', degree(pz));
      set('eye-gap', degree(eye[0] * px + eye[1] * py + eye[2] * pz));
      for (const b of document.querySelectorAll('[data-elapsed]'))
        b.setAttribute('aria-pressed', String(+b.dataset.elapsed === t));
    }
    for (const b of document.querySelectorAll('[data-dec]'))
      b.addEventListener('click', () => {
        sun.value = b.dataset.dec;
        measureSun();
      });
    for (const b of document.querySelectorAll('[data-elapsed]'))
      b.addEventListener('click', () => {
        elapsed.value = b.dataset.elapsed;
        measurePole();
      });
    latitude.addEventListener('change', measureSun);
    sun.addEventListener('input', measureSun);
    elapsed.addEventListener('input', measurePole);
    measureSun();
    measurePole();
  }
  seasonStudy();
})();

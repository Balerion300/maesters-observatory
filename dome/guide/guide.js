/* global chartFields */
(() => {
  'use strict';
  const figures = new Map(),
    controls = document.querySelector('#figure');
  for (const [key, data] of Object.entries(chartFields))
    for (const plate of data.plates)
      figures.set(plate[0], { key, data: { ...data, ...data.variants?.[plate[0]] }, plate });
  const presets = {
    cat: '2',
    sword: '2',
    sow: '5',
    lantern: 'cloud',
    maid: '6',
    ghost: '0',
    horse: '0',
    ice: '0',
    crown: '2',
    high: '7',
    ship: '0',
    swan: '2',
  };
  const { PI, hypot, round, min, max, abs, cos, sin } = Math;
  const inks = {
    dark: '#040c17',
    ground: '#0a1729',
    haze: '#172b42',
    cold: '#94c4f4',
    warm: '#f2c276',
    light: '#f1f5ff',
    red: '#ff9175',
    ink: '#ffeed2',
    muted: '#c6d1de',
  };
  const slider = document.getElementById('days');
  const passage = document.getElementById('passage');
  const storyIds = new Map(
    [...document.querySelectorAll('article[data-art]')].map((a) => [a.id, a.dataset.art]),
  );
  const nights = passage ? { thief: 'mars', arianne: 'moon', eclipse: 'earth2014' } : {};
  const chart = document.getElementById('chart');
  const skyRoot = document.querySelector('[data-chart=sky]');
  const planetRoot = document.querySelector('[data-chart=wanderers]');
  const artCache = new Map();
  const quoteLinks = [...document.querySelectorAll('a.ref')];
  const returnLink = document.createElement('a');
  returnLink.className = 'return-link';
  returnLink.textContent = 'Back to the passage';
  for (const a of quoteLinks) {
    const source = document.getElementById(a.hash.slice(1));
    if (!source) continue;
    const note = source.textContent;
    a.title = note;
    a.setAttribute('aria-label', 'Note ' + a.textContent + '. ' + note);
    a.addEventListener('click', (event) => {
      if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || event.button !== 0) return;
      const section = a.closest('article, section');
      returnLink.href = '#' + section.id;
      returnLink.onclick = (click) => {
        if (click.ctrlKey || click.shiftKey || click.metaKey || click.altKey || click.button !== 0) return;
        click.preventDefault();
        updateHash(section.id);
        a.scrollIntoView({ block: 'center' });
        a.focus({ preventScroll: true });
        returnLink.remove();
      };
      source.append(returnLink);
    });
  }

  function instrument(root, orbital) {
    const get = (selector) => root.querySelector(selector);
    const surface = get('canvas'),
      ctx = surface.getContext('2d', { alpha: false });
    const labelMap = document.createElement('canvas'),
      sample = labelMap.getContext('2d', { willReadFrequently: true });
    const flags = Object.fromEntries(
      Array.from(root.querySelectorAll('[data-layer]'), (el) => [el.dataset.layer, el]),
    );
    const enabled = (key) => (orbital ? key === 'west' || key === 'drawing' : flags[key].checked);
    let current = null,
      pin = '',
      hits = [],
      ticket = 0;
    const active = () => current;
    const schedule = () => {
      if (!ticket)
        ticket = requestAnimationFrame(() => {
          ticket = 0;
          paint();
        });
    };
    function loadImage(plate) {
      const id = plate[0];
      if (!artCache.has(id)) {
        const img = new Image();
        img.decoding = 'async';
        artCache.set(id, img);
        img.src = 'figures/' + id + '.webp';
      }
      const asset = artCache.get(id);
      get('.asset-warning').hidden = !(asset.complete && !asset.naturalWidth);
      return asset;
    }
    function pointAt(val) {
      const { plate, data: d } = current;
      if (val === 'earth2014')
        return [d.eclipse[0], 'Mars', d.separations[0].toFixed(1) + '° from the clasp', -1];
      if (val === 'mars') return [d.red[+slider.value + 28], 'The Thief', 'Mars model · Virgo', -1];
      if (val === 'moon') return [d.moon, 'The Moon', 'The Queenmaker · Virgo', -1];
      if (val === 'cloud')
        return [d.glow[0].map((x, i) => (x + d.glow[1][i]) / 2), 'Double Cluster', 'h and χ Persei', -1];
      const i = +val,
        [n, region, hip] = d.labels[i];
      return [d.stars[i], n, n === 'HIP ' + hip ? region : region + ' · HIP ' + hip, i, plate[2][i]];
    }
    function inspect(value) {
      pin = String(value);
      const mark = pointAt(pin);
      surface.setAttribute(
        'aria-label',
        [
          current.plate[1],
          mark[4],
          mark[1],
          mark[2],
          pin === 'earth2014' ? 'Eclipsed Moon, 2.2° from Spica' : '',
        ]
          .filter(Boolean)
          .join(', '),
      );
      if (!orbital) {
        get('[data-active-star]').textContent = surface.getAttribute('aria-label');
        const comparison = get('[data-compare-chart]');
        if (comparison) {
          const hip = current.data.labels[pin]?.[2];
          const query = [hip && 'hip=' + hip, !enabled('drawing') && 'art=off'].filter(Boolean).join('&');
          comparison.href = 'compare.html' + (query ? '?' + query : '') + '#' + controls.value;
        }
        get('[data-star-list]')
          .querySelectorAll('button')
          .forEach((button) => button.setAttribute('aria-pressed', String(pin === button.dataset.pin)));
      }
      schedule();
    }
    function register(d, plate) {
      const list = get('[data-star-list]');
      list.replaceChildren();
      function row(index, role, name, id) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.pin = index;
        for (const field of [role, name, id]) {
          const cell = document.createElement('span');
          cell.textContent = field;
          btn.append(cell);
        }
        btn.addEventListener('click', () => {
          inspect(index);
          if (surface.getBoundingClientRect().top < -10) surface.scrollIntoView({ block: 'center' });
        });
        list.append(btn);
      }
      plate[2].forEach((label, i) => {
        const [name, region, hip] = d.labels[i];
        row(i, label, name === 'HIP ' + hip ? region : name, 'HIP ' + hip);
      });
      if (d.glow) row('cloud', 'Light', 'Double Cluster', 'h & χ Persei');
      get('[data-regions]').textContent = d.regions.map(([region, n]) => n + ' in ' + region).join(' · ');
      get('[data-common]').textContent = d.lines[1] + ' of ' + d.lines[0] + ' lines shared with our Earth chart';
    }
    function choose(id, special) {
      const prior = current;
      current = figures.get(id);
      const { data, plate, key } = current;
      const img = loadImage(plate);
      if (!img.complete && prior !== current) {
        img.addEventListener('load', schedule, { once: true });
        img.addEventListener('error', schedule, { once: true });
      }
      if (!orbital) register(data, plate);
      const previousHip = prior?.data.labels[pin]?.[2];
      const slot = prior?.key === key ? data.labels.findIndex(row => row[2] === previousHip) : -1;
      inspect(special ?? (slot >= 0 ? slot : presets[key]));
    }
    for (const field of Object.values(flags))
      field.addEventListener('change', () => inspect(pin));
    if (!orbital)
      surface.addEventListener('click', (ev) => {
        const rect = surface.getBoundingClientRect();
        let near = null,
          dist = 20;
        for (const [x, y, i] of hits) {
          const delta = hypot(x - ev.clientX + rect.left, y - ev.clientY + rect.top);
          if (delta < dist) {
            dist = delta;
            near = i;
          }
        }
        if (near !== null) inspect(near);
      });
    // Each artwork, its knots, the three line layers and all moving objects
    // are projected once from identical vectors. Only scale and centre vary.
    function paint() {
      const chosen = active();
      if (!chosen) return;
      const { data: d, plate } = chosen,
        W = surface.parentElement.clientWidth;
      if (W < 1) return;
      const H = surface.clientHeight;
      const dpi = max(1, min(3, window.devicePixelRatio || 1)),
        scale = min((W - 16) / d.w, (H - 10) / 1000);
      if (surface.width !== round(W * dpi) || surface.height !== round(H * dpi)) {
        surface.width = round(W * dpi);
        surface.height = round(H * dpi);
      }
      if (!H) return;
      ctx.setTransform(dpi, 0, 0, dpi, 0, 0);
      const X = (x) => W / 2 + (x - d.w * 0.5) * scale,
        Y = (y) => H / 2 + (y - 500) * scale;
      const screen = ([x, y]) => [X(x), Y(y)];
      const ink = inks,
        pts = d.stars.map(screen),
        mark = pointAt(pin),
        target = screen(mark[0]),
        idx = mark[3];
      const grad = ctx.createRadialGradient(W * 0.49, H * 0.48, 0, W * 0.5, H * 0.5, hypot(W, H) * 0.55);
      grad.addColorStop(0, ink.haze);
      grad.addColorStop(0.8, ink.ground);
      grad.addColorStop(1, ink.dark);
      ctx.globalAlpha = 1;
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      function disc(x, y, r, c, a = 1) {
        ctx.globalAlpha = a;
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * PI);
        ctx.fill();
      }
      function light(x, y, r, c, a) {
        ctx.save();
        const halo = ctx.createRadialGradient(x, y, 0, x, y, r);
        halo.addColorStop(0, c);
        halo.addColorStop(1, 'transparent');
        ctx.globalAlpha = a;
        ctx.fillStyle = halo;
        ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
        ctx.restore();
      }
      function line(path, color, width, alpha, dashes = []) {
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.setLineDash(dashes);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let i = 0; i < path.length; i++) i ? ctx.lineTo(...path[i]) : ctx.moveTo(...path[i]);
        ctx.stroke();
      }
      for (let i = 0; i < d.field.length; i += 3) {
        const x = X(d.field[i]),
          y = Y(d.field[i + 1]),
          m = d.field[i + 2] / 10;
        if (x < 0 || x > W || y < 0 || y > H) continue;
        disc(x, y, max(0.48, 1.52 - m * 0.16), ink.light, min(0.88, 1.05 - 0.135 * m));
      }
      if (enabled('borders'))
        for (const [crossed, arc] of d.borders) {
          line(
            arc.map(screen),
            ink.light,
            crossed ? 1.25 : 0.84,
            crossed ? 0.74 : 0.2,
            crossed ? [1, 4] : [1, 5],
          );
        }
      if (d.glow)
        for (const p of d.glow) {
          const [x, y] = screen(p);
          light(x, y, 29, ink.warm, 0.25);
          light(x, y, 10, ink.ink, 0.53);
        }
      const img = loadImage(plate);
      if (enabled('drawing') && img.complete && img.naturalWidth) {
        const [x, y, w, h] = plate[3];
        ctx.save();
        ctx.globalAlpha = 0.96;
        ctx.globalCompositeOperation = 'screen';
        ctx.drawImage(img, X(x), Y(y), w * scale, h * scale);
        ctx.restore();
      }
      if (enabled('earth'))
        for (const path of d.earth)
          line(
            path.map((i) => pts[i]),
            ink.cold,
            1.75,
            0.87,
          );
      if (enabled('west'))
        for (const path of d.west)
          line(
            path.map((i) => pts[i]),
            ink.warm,
            1.8,
            1,
            [4, 4.6],
          );
      if (pin === 'mars') {
        line(d.red.map(screen), ink.red, 1.4, 0.74, [1, 5]);
        for (const j of [0, 14, 28, 42, 56]) disc(...screen(d.red[j]), 2.4, ink.red, 0.82);
      }
      hits = [];
      for (let i = 0; i < pts.length; i++) {
        const [x, y] = pts[i],
          m = d.stars[i][2] / 10,
          used = enabled('earth') && d.earth.some((p) => p.includes(i)),
          here = i < d.labels.length;
        const important = (enabled('west') && here) || i === idx;
        const r = max(1.05, 3.55 - m * 0.46) + (important ? 0.65 : 0);
        const a = used || important || here ? 1 : 0.6;
        if (important || used) light(x, y, r * 3.1, important ? ink.warm : ink.cold, 0.34);
        disc(x, y, r + 0.95, ink.dark, 0.79);
        disc(x, y, r, ink.light, a);
        if (here) hits.push([x, y, i]);
      }
      if (d.glow) hits.push([...screen(pointAt('cloud')[0]), 'cloud']);
      const earthEvent = pin === 'earth2014',
        [eventMars, eventMoon] = d.eclipse || [];
      const [sx, sy] = target,
        isRed = pin === 'mars' || earthEvent,
        isMoon = pin === 'moon';
      if (earthEvent) {
        const [x, y] = screen(eventMoon);
        light(x, y, 16, ink.warm, 0.34);
        disc(x, y, 6.6, ink.dark, 0.97);
        const shade = ctx.createRadialGradient(x + 2, y + 4, 0, x + 1, y + 3, 9);
        shade.addColorStop(0, ink.warm);
        shade.addColorStop(0.55, ink.red);
        shade.addColorStop(1, ink.ground);
        disc(x, y, 5.7, shade);
      }
      const tone = isRed ? ink.red : ink.ink;
      if (isRed || isMoon) {
        light(sx, sy, 19, tone, 0.62);
        disc(sx, sy, isMoon ? 6 : 4, ink.dark, 0.9);
        if (isMoon) {
          ctx.beginPath();
          ctx.arc(sx,sy,5.3,PI/2,1.5*PI);
          ctx.ellipse(sx,sy,1.84,5.3,0,1.5*PI,PI/2,true);
          ctx.fillStyle = tone;
          ctx.globalAlpha = 1;
          ctx.fill();
        } else disc(sx,sy,3.3,tone);
      }
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(sx, sy, idx < 0 ? 10 : 8, 0, PI * 2);
      ctx.strokeStyle = tone;
      ctx.lineWidth = 1.35;
      ctx.globalAlpha = 1;
      ctx.stroke();
      const mw = Math.ceil(W / 4),
        mh = Math.ceil(H / 4);
      if (labelMap.width !== mw || labelMap.height !== mh) {
        labelMap.width = mw;
        labelMap.height = mh;
      }
      sample.drawImage(surface, 0, 0, mw, mh);
      // Local file origins may disallow sampling even our own plates.
      const values = location.protocol === 'file:' ? null : sample.getImageData(0, 0, mw, mh).data;
      const busy = (left, top, right, bottom) => {
        if (!values) return 0;
        let score = 0;
        for (let y = Math.floor(top / 4); y < bottom / 4; y++)
          for (let x = Math.floor(left / 4); x < right / 4; x++) {
            let ix = (y * mw + x) * 4;
            score += max(0, (values[ix] + values[ix + 1] + values[ix + 2]) / 3 - 65);
          }
        return score * 0.08;
      };
      const font = getComputedStyle(root).fontFamily;
      const textSize = W < 420 ? 13 : 15,
        small = W < 420 ? 12 : 13;
      const occupied = [],
        blocked = pts.filter(([x, y]) => x >= 0 && x <= W && y >= 0 && y <= H).concat([target]);
      if (earthEvent) blocked.push(screen(eventMoon));
      function caption(x, y, title, details, primary) {
        const mainFont = '500 ' + (primary ? textSize : small + 1) + 'px ' + font,
          subFont = '400 ' + small + 'px ' + font;
        ctx.font = mainFont;
        const tw = ctx.measureText(title).width;
        ctx.font = subFont;
        const w = Math.ceil(max(tw, ctx.measureText(details).width) + 19),
          h = primary ? 44 : 41;
        let found = null;
        for (const reach of [23, 45, 68, 95, 124, 159])
          for (const side of [1, -1])
            for (const phi of [-0.57, 0.57, 0, -1.13, 1.13, -1.55, 1.55]) {
              const x1 = max(7, min(W - w - 7, x + side * reach * cos(phi) - (side < 0 ? w : 0)));
              const y1 = max(7, min(H - h - 7, y + reach * sin(phi) - h * 0.5));
              const x2 = x1 + w,
                y2 = y1 + h,
                ax = max(x1, min(x2, x)),
                ay = max(y1, min(y2, y)),
                length = hypot(ax - x, ay - y);
              if (length < 15) continue;
              let cost = abs(length - 32) + 0.14 * reach + busy(x1 - 3, y1 - 3, x2 + 3, y2 + 3);
              if (earthEvent && W > 455) {
                if (primary && x2 > x - 64) cost += 420;
                if (!primary && x1 < x + 19) cost += 420;
                cost += abs(y1 + h / 2 - y) * 0.57;
              }
              for (const [p, q] of blocked)
                if (p > x1 - 8 && p < x2 + 8 && q > y1 - 8 && q < y2 + 8) cost += 700;
              for (const [l, u, r, b] of occupied)
                if (x1 < r + 6 && x2 > l - 6 && y1 < b + 6 && y2 > u - 6) cost += 1000;
              if (!found || cost < found.cost) found = { x1, y1, x2, y2, ax, ay, cost, length };
            }
        if (!found || (!primary && found.cost >= 700)) return;
        const { x1, y1, x2, y2, ax, ay, length } = found;
        occupied.push([x1, y1, x2, y2]);
        const rad = primary ? 10 : 5;
        line(
          [
            [x + ((ax - x) * rad) / length, y + ((ay - y) * rad) / length],
            [ax, ay],
          ],
          primary ? tone : ink.muted,
          1,
          primary ? 0.9 : 0.7,
        );
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = ink.ground;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x1, y1, w, h, 4);
        else ctx.rect(x1, y1, w, h);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.font = mainFont;
        ctx.fillStyle = primary ? tone : ink.light;
        ctx.fillText(title, x1 + 9, y1 + h / 2 - 3);
        ctx.font = subFont;
        ctx.fillStyle = ink.muted;
        ctx.fillText(details, x1 + 9, y1 + h / 2 + 13);
      }
      caption(sx, sy, mark[1], mark[2], true);
      if (W > 455 && d.regions.length === 2) {
        const another = d.labels.findIndex((v, i) => i !== idx && (idx < 0 || v[1] !== d.labels[idx][1]));
        if (another >= 0)
          caption(
            ...pts[another],
            d.labels[another][0],
            plate[2][another] + ' · ' + d.labels[another][1],
            false,
          );
      }
      if (earthEvent)
        caption(...screen(eventMoon), 'Eclipsed Moon', d.separations[1].toFixed(1) + '° from Spica', true);
      if (W > 455 && isRed) caption(...pts[6], d.labels[6][0], 'Moonmaid’s clasp', false);
      if (earthEvent && W > 455) caption(...pts[0], 'Spica', 'Fingertips', false);
    }

    new ResizeObserver(schedule).observe(surface.parentElement);
    document.fonts?.ready.then(schedule);
    return { choose, schedule };
  }
  const atlas = instrument(skyRoot, false);
  const wanderer = planetRoot && instrument(planetRoot, true);
  const storyList = chart.querySelector('.readings');
  const go = document.getElementById('go-sky');
  function pick(id) {
    const art = storyIds.get(id);
    if (!art) return;
    controls.value = id;
    for (const article of storyList.querySelectorAll('article')) article.hidden = article.id !== id;
    const title = controls.selectedOptions[0].textContent;
    if (go) {
      go.hash = 'figure-' + art;
      const name =
        title === 'Ghost' ? title : 'the ' + title.replace(/^The /, '').replace('and rider', 'and its rider');
      go.textContent = 'See ' + name + ' in the sky';
    }
    document.getElementById('chart-status').textContent =
      title + '. ' + document.getElementById(id).querySelector('h3').textContent;
    atlas.choose(art);
  }
  const readout = planetRoot?.querySelector('[data-watch]');
  function follow() {
    const time = +slider.value,
      amount = abs(time),
      unit = amount === 1 ? 'night' : 'nights';
    const label =
      time === 0 ? 'Midpoint' : amount + ' ' + unit + (time < 0 ? ' before' : ' after') + ' midpoint';
    document.getElementById('offset').value = label;
    slider.setAttribute('aria-valuetext', label);
    const id = passage.value;
    planetRoot.querySelector('[data-time]').hidden = id !== 'thief';
    readout.textContent = {
      thief: 'The red points mark two-week intervals. Theta Virginis marks her clasp.',
      arianne: 'The waning crescent of 9 December 2001 above the Moonmaid’s head at Shandystone.',
      eclipse: '15 April 2014 · 07:45:40 UT. Mars and the eclipsed Moon plotted from JPL Horizons.',
    }[id];
    wanderer.choose('maid', nights[id]);
  }
  function choosePassage(id) {
    passage.value = id;
    for (const article of document.querySelectorAll('#wanderers article')) article.hidden = article.id !== id;
    follow();
  }
  function updateHash(id) {
    // A file:// reader must also be able to change charts without a reload.
    try {
      history.replaceState(null, '', '#' + id);
    } catch {
      location.hash = id;
    }
  }
  function switchChart(id) {
    if (!storyIds.has(id)) return;
    pick(id);
    updateHash(id);
  }
  controls.addEventListener('change', () => switchChart(controls.value));
  document.querySelectorAll('[data-step]').forEach((button) =>
    button.addEventListener('click', () => {
      const length = controls.options.length;
      switchChart(
        controls.options[(controls.selectedIndex + length + Number(button.dataset.step)) % length].value,
      );
    }),
  );
  passage?.addEventListener('change', () => {
    choosePassage(passage.value);
    updateHash(passage.value);
  });
  slider?.addEventListener('input', follow);
  const idFromHash = () => location.hash.slice(1).toLowerCase();
  function visit(id) {
    let target;
    if (storyIds.has(id)) {
      if (controls.value !== id) pick(id);
      target = chart;
    } else if (Object.hasOwn(nights, id)) {
      if (passage.value !== id) choosePassage(id);
      target = planetRoot.closest('.map-grid');
    }
    if (target) target.scrollIntoView({ block: 'start' });
  }
  const initial = idFromHash();
  pick(storyIds.has(initial) ? initial : 'shadowcat');
  if (passage) choosePassage(Object.hasOwn(nights, initial) ? initial : 'thief');
  document.body.classList.add('enhanced');
  window.addEventListener('hashchange', () => visit(idFromHash()));
  // Hidden readings should land at the diagram, including on narrow screens.
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey)
      return;
    const slug = link.hash.slice(1);
    if (!storyIds.has(slug) && !Object.hasOwn(nights, slug)) return;
    e.preventDefault();
    if (slug !== idFromHash()) {
      try {
        history.pushState(null, '', link.hash);
      } catch {
        location.hash = slug;
      }
    }
    visit(slug);
    const field = storyIds.has(slug) ? controls : passage;
    field.focus({ preventScroll: true });
  });
  window.addEventListener(
    'load',
    () => {
      if (idFromHash() === initial)
        requestAnimationFrame(() => {
          if (storyIds.has(initial) || Object.hasOwn(nights, initial)) visit(initial);
          else if (initial) document.getElementById(initial)?.scrollIntoView();
        });
    },
    { once: true },
  );
})();

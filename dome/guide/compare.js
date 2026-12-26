/* global chartFields, modernSky */
// The Maester's Observatory. The guide owns the fixed fields and original plates.
// Compare consecutive catalogue pairs, without assuming one official line figure.
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  function prepareFields(data, ref) {
    const region = {
      Draco: 'Dra',
      Cepheus: 'Cep',
      'Ursa Minor': 'UMi',
      'Ursa Major': 'UMa',
      Cygnus: 'Cyg',
      'Corona Borealis': 'CrB',
      Virgo: 'Vir',
      Hercules: 'Her',
      'Coma Berenices': 'Com',
      Orion: 'Ori',
      Eridanus: 'Eri',
      Leo: 'Leo',
      Cassiopeia: 'Cas',
      Perseus: 'Per',
      'Leo Minor': 'LMi',
    };
    const order = [
      'crown',
      'swan',
      'horse',
      'maid',
      'ghost',
      'ice',
      'ship',
      'cat',
      'sword',
      'lantern',
      'sow',
    ];
    const { cos, sin, PI, hypot, round } = Math;
    const dot = (a, b) => a.reduce((s, n, i) => s + n * b[i], 0);
    const cross = (a, b) =>
      a.map((_, i) => a[(i + 1) % 3] * b[(i + 2) % 3] - a[(i + 2) % 3] * b[(i + 1) % 3]);
    const unit = (p) => p.map((n) => n / hypot(...p));
    const vector = (hip) => {
      const [ra, dec] = ref.positionsByHIP[hip].map((v) => (v * PI) / 180);
      return [cos(ra) * cos(dec), sin(ra) * cos(dec), sin(dec)];
    };
    const avg = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const centre = (xs) => xs[0].map((_, j) => avg(xs.map((x) => x[j])));
    const pair = (a, b) => [Math.min(a, b), Math.max(a, b)].join('-');
    const pairs = (paths) => new Set(paths.flatMap((path) => path.slice(1).map((b, i) => pair(path[i], b))));
    const overlaps = (set, ref) => [...set].filter((k) => ref.has(k)).map((k) => k.split('-').map(Number));
    // Recover just the rotation, origin and scale from all published registration
    // stars. Always use the guide's exact points for shared catalogue objects.
    function recover(d) {
      const anchors = d.labels.map((x) => x[2]);
      const c = unit(centre(anchors.slice(0, d.origin).map(vector)));
      const west = unit(cross(c, [0, 0, 1])),
        south = unit(cross(c, west));
      const xy = (hip) => {
        const v = vector(hip);
        return [dot(v, west) / dot(v, c), dot(v, south) / dot(v, c)];
      };
      const source = anchors.map(xy),
        dest = d.stars.slice(0, anchors.length);
      const [u, v] = centre(source),
        [x, y] = centre(dest);
      let co = 0,
        si = 0,
        z = 0;
      source.forEach(([a, b], i) => {
        a -= u;
        b -= v;
        const dx = dest[i][0] - x,
          dy = dest[i][1] - y;
        co += a * dx + b * dy;
        si += a * dy - b * dx;
        z += a * a + b * b;
      });
      return (hip) => {
        let [a, b] = xy(hip);
        a -= u;
        b -= v;
        return [x + (co * a - si * b) / z, y + (si * a + co * b) / z, 10 * ref.positionsByHIP[hip][2]];
      };
    }
    const fields = {};
    for (const family of [...order, 'high']) for (const plate of data[family].plates) {
      const key = plate[0], parent = data[family],
        d = { ...parent, ...parent.variants?.[key] },
        project = recover(d);
      const base = d.labels.map((e) => e[2]),
        s = d.stars.map((p) => [...p]);
      const residual = base.map((h, i) => {
        const [x, y] = project(h);
        return hypot(x - s[i][0], y - s[i][1]);
      });
      if (Math.max(...residual) >= 2) throw Error('Check comparison coordinates for ' + key);
      const gh = pairs(d.west),
        common = overlaps(gh, pairs(d.earth));
      if (gh.size !== d.lines[0] || common.length !== d.lines[1]) throw Error('Check guide lines for ' + key);
      const index = new Map(base.map((h, i) => [h, i]));
      const use = (hip) => {
        if (index.has(hip)) return index.get(hip);
        const [x, y, m] = project(hip);
        let at = s.findIndex(
          ([a, b], i) => i >= base.length && ![...index.values()].includes(i) && hypot(a - x, b - y) < 2,
        );
        if (at < 0) at = s.push([round(x), round(y), round(m)]) - 1;
        index.set(hip, at);
        return at;
      };
      const full = d.regions.flatMap(([n]) => ref.regions[region[n]]);
      const modern = full.map((line) => line.map(use));
      const commonM = overlaps(gh, pairs(modern));

      const sharedStars = (paths) => new Set(paths.flat().filter((id) => id < base.length)).size;
      const [wCount, ng] = d.lines;
      const counts = [wCount, ng, commonM.length, sharedStars(d.earth), sharedStars(modern)];
      const flatDots = [];
      for (let i = 0; i < d.field.length; i += 3) {
        const [x, y, m] = d.field.slice(i, i + 3);
        if (!s.some(([a, b]) => hypot(a - x, b - y) < 1.9)) flatDots.push(x, y, m);
      }
      const box = d.plates
        .flatMap(([, , , [x, y, w, h]]) => [
          [x, y],
          [x + w, y + h],
        ])
        .concat(d.stars);
      const x = box.map((b) => b[0]),
        y = box.map((b) => b[1]);
      const L = Math.min(...x),
        R = Math.max(...x),
        T = Math.min(...y),
        B = Math.max(...y);
      const bounds = [L, T, R - L, B - T];
      fields[key] = {
        bounds,
        stars: s,
        original: d.stars.length,
        labels: d.labels,
        family: family === 'high' ? 'crown' : family,
        plates: [plate],
        west: d.west,
        earth: d.earth,
        modern,
        common,
        commonM,
        mCounts: counts,
        regions: d.regions,
        field: flatDots,
        borders: d.borders,
        glow: d.glow,
      };
    }

    return { order, fields };
  }
  const { order, fields: F } = prepareFields(chartFields, modernSky);
  const N = {
    ice: {
      title: 'Ice Dragon',
      earth: 'Little Dipper',
      anchor: 'ice-dragon',
      focus: 0,
      book: 'Bran remembers the blue star in the dragon’s eye. When Osha speaks, she puts it in the rider’s eye.',
      choice:
        'The handle of the Little Dipper runs from Polaris, our blue eye, to the root of the tail. Two stars in Draco give the dragon a wing.',
      brief: 'The Little Dipper supplies the eye, neck and coiled tail. The wing reaches into Draco.',
    },
    rider: {
      title: 'Ice Dragon and rider',
      anchor: 'rider',
      focus: 0,
      choice:
        'We gave Osha’s reading to the free folk. The handle of the Little Dipper stays in place. We shortened the wing in Draco and carried the dragon’s horns into Cepheus.',
      brief: 'Polaris marks the rider’s eye. The horns reach into Cepheus, and the wing ends at a different star in Draco.',
    },
    ship: {
      title: 'Galley',
      earth: 'Big Dipper',
      anchor: 'galley',
      focus: 0,
      book: 'Davos sees the Galley sailing west. Dunk also knows it by that name.',
      choice:
        'Follow the line from Merak at the bow through Dubhe at the pennant and you come very close to Polaris. We took an eighth star from Draco for the tip of the sail.',
      brief: 'The seven stars of the Big Dipper give us the ship. A faint star in Draco marks the sail tip.',
    },
    swan: {
      title: 'Swan',
      earth: 'Cygnus',
      anchor: 'swan',
      focus: 2,
      book: 'On the road to Harrenhal, Jaime makes out the Swan among the stars.',
      choice:
        'Deneb marks the tail and Albireo the eye. We kept the bend in the neck and added a star at the bend in the far wing. Stellarium carries the wings farther.',
      brief: 'A star between the shoulder and the far wingtip gives the wing its bend.',
    },
    crown: {
      title: 'King’s Crown',
      earth: 'Northern Crown',
      anchor: 'crown',
      focus: 3,
      book: 'Ygritte calls the King’s Crown the Cradle. In the riverlands, Jaime sees the Crown overhead.',
      choice:
        'The seven stars of Corona Borealis gave us the band of the Crown. At the latitude we chose for Jaime’s camp, the nearest of them falls almost eight degrees short of the zenith.',
      brief:
        'The seven stars of Corona Borealis form the band of the Crown.',
    },
    cradle: {
      title: 'Cradle',
      anchor: 'cradle',
      focus: 3,
      choice:
        'The arc of the band becomes the rockers of a cradle. The low point in both drawings is γ Coronae Borealis. The name comes from Ygritte. We supplied the shape.',
      brief: 'The arc of the Crown becomes the rockers of the Cradle.',
    },
    'high-crown': {
      title: 'High Crown',
      anchor: 'high-crown',
      focus: 7,
      choice:
        'We tried an eighth star for Jaime. At 39° north, μ Coronae Borealis passes almost exactly overhead. We put a jewel there. The band still has the same six lines.',
      brief: 'Two lines rise from the band to μ Coronae Borealis, the jewel overhead.',
    },
    'hanging-cradle': {
      title: 'Hanging Cradle',
      anchor: 'hanging-cradle',
      focus: 7,
      choice:
        'We hung the Cradle from the star we added for Jaime, μ Coronae Borealis. The ring is our invention. The seven stars below it keep the same six lines.',
      brief: 'The two cords meet at μ Coronae Borealis, the ring above the Cradle.',
    },
    horse: {
      book: 'Jon remembers Ygritte’s name for the Stallion. She calls it the Horned Lord.',
      earth: 'Hercules',
      title: 'Stallion',
      brief:
        'The Keystone gives the horse its head and shoulders. At Sarin the line forks towards the withers and the hind hoof.',
    },
    lord: {
      title: 'Horned Lord',
      anchor: 'horned-lord',
      focus: 0,
      choice:
        'The Stallion’s eye becomes the point of the sword. From the buckle one line runs through the guard to the point, another to the boot and a third to the hem of the cloak.',
      brief: 'The same seven stars form a man. The lines meet at the buckle. The blade runs from guard to point.',
    },
    maid: {
      title: 'Moonmaid',
      earth: 'Virgo',
      anchor: 'moonmaid',
      focus: 0,
      book: 'Ygritte puts the Thief in the Moonmaid. In Dorne, Arianne sees the Moon crown her.',
      choice:
        'The Moon and the planets both pass through Virgo. We put the Moonmaid’s eye at Porrima and her fingertips at Heze. The silk trails all the way to Spica.',
      brief:
        'The Moon and planets pass through Virgo. Porrima marks the eye, Heze the fingertips and Spica the end of the silk.',
    },
    ghost: {
      title: 'Ghost',
      earth: 'Coma Berenices',
      anchor: 'ghost',
      focus: 0,
      book: 'Dunk gives us a name and very little else to go on.',
      choice:
        'We chose six stars in the hair of Queen Berenice. The brightest marks the hood. We stretched the sleeves out to Al Dafirah and Diadem. Dunk might well have seen the Ghost somewhere else entirely.',
      brief:
        'Dunk supplies the name. We used six stars in Berenice’s Hair for the hood, sleeves and trailing hem.',
    },
    cat: {
      title: 'Shadowcat',
      earth: 'Leo',
      anchor: 'shadowcat',
      focus: 0,
      book: 'Jon and Ygritte agree on the name. Neither tells us where to look for the Shadowcat.',
      choice:
        'We turned Leo round. Denebola, at the tip of the lion’s tail, became the Shadowcat’s eye. The Sickle became its tail. Two stars in Leo mark bends in the legs. A forepaw reaches to ν Virginis.',
      brief:
        'The lion’s tail became the cat’s eye at Denebola. The Sickle curls into a tail. One forepaw reaches into Virgo.',
    },
    sword: {
      title: 'Sword of the Morning',
      earth: 'Orion',
      anchor: 'sword',
      focus: 0,
      book: 'Jon sees the Sword in the south at dawn, with a bright white star in the hilt.',
      choice:
        'We made Rigel the pommel and Betelgeuse the point. Cursa in Eridanus marks one end of the guard. Six stars lie in Orion. Neither Earth chart joins any two of them as we do.',
      brief:
        'Rigel marks the pommel, Betelgeuse the point and Cursa one end of the guard. Six stars lie in Orion.',
    },
    lantern: {
      title: 'Crone’s Lantern',
      earth: 'Cassiopeia and Perseus',
      anchor: 'lantern',
      focus: 'cluster',
      book: 'Davos sees four bright stars enclosing a golden haze.',
      choice:
        'We went looking for the haze first. The Double Cluster in Perseus suggested the light of the Lantern. We took two stars from Cassiopeia and two from Perseus to frame it. We supplied the golden colour.',
      brief:
        'The Double Cluster suggested Davos’s golden haze. Two stars in Cassiopeia and two in Perseus frame it.',
    },
    sow: {
      title: 'Sow',
      earth: 'Great Bear',
      anchor: 'sow',
      focus: 5,
      book: 'Dunk sees both the Sow and the Galley on the same ride.',
      choice:
        'Alula Australis and Alula Borealis mark the snout and eye. The Galley and the Sow each use seven stars in Ursa Major without using a single star twice. Two hooves lie in Leo Minor.',
      brief: 'The Sow and the Galley share a region but no stars. Two hooves reach into Leo Minor.',
    },
    stallion: {
      title: 'Stallion',
      anchor: 'stallion',
      focus: 0,
      choice:
        'The Keystone gives the horse its head and shoulders. At Sarin, the root of the tail, the line forks. One branch runs to the hind hoof, the other to the withers.',
    },
  };
  const base = $('returnGuide').getAttribute('href').split('#')[0] + '#';
  const intro = $('intro').textContent;
  const canvas = $('canvas'),
    g = canvas.getContext('2d', { alpha: false });
  const groupNames = ['The Crown and the Cradle', 'New lines in one constellation', 'Across a boundary'];
  const group = (i) => (i < 1 ? 0 : i < 5 ? 1 : 2);
  const all = new Map(),
    indexButtons = new Map(),
    cache = new Map();
  const { min, max, round, hypot, PI } = Math;
  const html = (tag, cls, txt) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt) e.textContent = txt;
    return e;
  };

  const artIds = (k) => Object.keys(F).filter(id => F[id].family === k);
  const kPlate = (k) => artIds(k)[0];
  const nOf = (n, d) => n + ' / ' + d;
  const shape = (k, which = 'icon') => {
    const d = F[k],
      pts = d.stars.slice(0, which === 'icon' ? d.labels.length : d.original);
    const paths = which === 'earth' ? d.earth : d.west,
      used = new Set(paths.flat());
    const x = pts.map((p) => p[0]),
      y = pts.map((p) => p[1]),
      s = min(41 / (max(...x) - min(...x)), 27 / (max(...y) - min(...y)));
    const map = ([a, b]) => [
      24 + (a - (min(...x) + max(...x)) / 2) * s,
      17 + (b - (min(...y) + max(...y)) / 2) * s,
    ];
    const p = pts.map(map);
    return (
      '<svg aria-hidden="true" viewBox="0 0 48 34">' +
      paths
        .map(
          (path) =>
            '<polyline points="' +
            path.map((i) => p[i].join(',')).join(' ') +
            '" fill="none" stroke="currentColor" stroke-width=".9" opacity=".88"/>',
        )
        .join('') +
      p
        .map(
          ([x, y], i) =>
            '<circle cx="' +
            x +
            '" cy="' +
            y +
            '" r="' +
            (used.has(i) ? 1.35 : 0.8) +
            '" opacity="' +
            (used.has(i) ? 1 : 0.36) +
            '" fill="currentColor"/>',
        )
        .join('') +
      '</svg>'
    );
  };
  for (const [k, d] of Object.entries(F))
    for (const p of d.plates) {
      const key = d.family;
      all.set(p[0], { key, d, p, n: { ...N[key], ...N[p[0]] } });
    }
  let current,
    star,
    modern = false,
    frame = 0,
    hits = [],
    preview = null;
  const redraw = () => {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        paint();
      });
  };
  function image(id) {
    if (!cache.has(id)) {
      const img = new Image();
      img.onload = img.onerror = redraw;
      img.src = 'figures/' + id + '.webp';
      cache.set(id, img);
    }
    return cache.get(id);
  }
  function ledger() {
    const table = html('table');
    table.setAttribute('aria-label', 'Patterns and matching lines');
    table.innerHTML =
      '<thead><tr><th scope="col">Westeros</th><th scope="col">Our sky</th><th scope="col">What we did</th><th scope="col">Guide</th><th scope="col">Stellarium</th></tr></thead>';
    let tbody, opt;
    order.forEach((key, i) => {
      if (i === 0 || group(i) !== group(i - 1)) {
        const title = groupNames[group(i)];
        const h = html('h3', null, title);
        $('index').append(h);
        tbody = html('tbody');
        table.append(tbody);
        const tr = html('tr', 'group'),
          th = html('th', null, title);
        th.colSpan = 5;
        th.scope = 'rowgroup';
        tr.append(th);
        tbody.append(tr);
        opt = html('optgroup');
        opt.label = title;
        $('drawing').append(opt);
      }
      const b = html('button', 'idx');
      b.onclick = () => load(b.dataset.art);
      indexButtons.set(key, b);
      $('index').append(b);
      for (const id of artIds(key)) {
        const { d, n } = all.get(id), [total, guide, stell] = d.mCounts;
        opt.append(new Option(n.title, id));
        const r = html('tr'),
          name = html('td'),
          earth = html('td', null, n.earth),
          brief = html('td', null, n.brief);
        const go = html('a', null, n.title);
        go.href = '#' + n.anchor;
        go.onclick = (e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          load(id);
          $('compare').scrollIntoView();
          $('drawing').focus({ preventScroll: true });
        };
        name.append(go);
        earth.append(
          html('small', null, d.regions.map(([region, count]) => count + ' in ' + region).join(' · ')),
        );
        for (const [cell, which] of [
          [name, 'west'],
          [earth, 'earth'],
        ]) {
          const card = html('div', 'catalogue ' + which),
            text = html('div');
          while (cell.firstChild) text.append(cell.firstChild);
          card.innerHTML = shape(id, which);
          card.append(text);
          cell.append(card);
        }
        const a = html('td', null, nOf(guide, total)),
          z = html('td', null, nOf(stell, total));
        a.dataset.label = 'Guide';
        z.dataset.label = 'Stellarium';
        r.append(name, earth, brief, a, z);
        tbody.append(r);
      }
    });
    $('ledger').append(table);
  }
  function namePairs(d) {
    const content = $('pairs');
    content.replaceChildren();
    const same = (array, a, b) => array.some(([i, j]) => (i === a && j === b) || (j === a && i === b));
    const top = html('div', 'pairRow top');
    for (const name of ['First star', 'Second star', 'Guide', 'Stellarium'])
      top.append(html('span', null, name));
    content.append(top);
    const seen = new Set();
    for (const path of d.west)
      for (let j = 1; j < path.length; j++) {
        const a = path[j - 1],
          b = path[j],
          key = min(a, b) + '-' + max(a, b);
        if (seen.has(key)) continue;
        seen.add(key);
        const row = html('div', 'pairRow');
        for (const id of [a, b]) {
          const el = html('button', null, d.labels[id][0]);
          el.type = 'button';
          el.onclick = () => {
            selectStar(id);
            $('canvas').scrollIntoView({ block: 'center' });
            $('star').focus({ preventScroll: true });
          };
          row.append(el);
        }
        for (const paths of [d.common, d.commonM]) {
          const yes = same(paths, a, b);
          const e = html('span', yes ? 'yes' : 'no', yes ? '✓' : '–');
          e.setAttribute('role', 'img');
          e.setAttribute('aria-label', yes ? 'Same line' : 'Different');
          row.append(e);
        }
        content.append(row);
      }
  }
  function load(id, save = true) {
    if (!all.has(id)) id = 'cat';
    const same = current && current.key === all.get(id).key;
    const previousHip = current?.d.labels[star]?.[2];
    current = all.get(id);
    const { key, p, d, n } = current;
    preview = null;
    $('intro').textContent =
      key === 'horse'
        ? intro
        : 'Which stars would you join? Pick a star in either drawing to find it in the other.';
    $('drawing').value = id;
    for (const [k, btn] of indexButtons) {
      const art = k === key ? id : kPlate(k);
      if (btn.dataset.art !== art) {
        const label = all.get(art).n;
        btn.dataset.art = art;
        btn.innerHTML = shape(art) + '<span><strong>' + label.title +
          '</strong><small>' + label.earth + '</small></span>';
      }
      btn.classList.toggle('selected', k === key);
      btn.setAttribute('aria-pressed', String(k === key));
    }
    $('earthTitle').textContent = n.earth;
    $('westTitle').textContent = n.title;
    $('books').textContent = n.book;
    $('choice').textContent = n.choice;
    $('openGuide').href = $('returnGuide').href = base + n.anchor;
    namePairs(d);
    const vs = artIds(key),
      v = $('variants');
    const restore = v.contains(document.activeElement);
    v.replaceChildren();
    if (vs.length > 1)
      for (const alt of vs) {
        const btn = html('button', null, N[alt].title);
        btn.setAttribute('aria-pressed', String(alt === id));
        btn.onclick = () => load(alt);
        v.append(btn);
        if (restore && alt === id) btn.focus({ preventScroll: true });
      }
    v.hidden = vs.length <= 1;
    $('star').replaceChildren(...d.labels.map(([name], i) => new Option(name, String(i))));
    if (d.glow) $('star').add(new Option('Double Cluster', 'cluster'));
    // A wingtip is a different star in the two drawings. Carry a selection
    // across by HIP number, never by its position in the drawing’s list.
    const keep = same && n.focus !== 7 ? d.labels.findIndex(row => row[2] === previousHip) : -1;
    const hip = Number(new URLSearchParams(location.search).get('hip'));
    const slot = !save && hip ? d.labels.findIndex((row) => row[2] === hip) : -1;
    selectStar(slot >= 0 ? slot : keep >= 0 ? keep : n.focus, false);
    matchInfo();
    if (save) remember();
    redraw();
  }
  // A copied link should identify the last star selected, even after hovering another.
  // Offline browsers sometimes allow a change of fragment only.
  function remember() {
    const u = new URL(location.href);
    const hip = current.d.labels[star]?.[2];
    if (hip && star !== current.n.focus) u.searchParams.set('hip', hip);
    else u.searchParams.delete('hip');
    if ($('art').checked) u.searchParams.delete('art');
    else u.searchParams.set('art', 'off');
    u.hash = current.n.anchor;
    if (u.href === location.href) return;
    try {
      history.replaceState(null, '', u);
    } catch {
      try {
        history.replaceState(null, '', u.hash);
      } catch {}
    }
  }
  function starInfo(id) {
    const { d, p } = current;
    if (id === 'cluster') {
      return {
        name: 'Double Cluster',
        identity: 'Perseus · h and χ Persei',
        role: 'Golden haze',
        xy: [(d.glow[0][0] + d.glow[1][0]) / 2, (d.glow[0][1] + d.glow[1][1]) / 2],
      };
    }
    const [name, region, hip] = d.labels[id];
    const identity = name === 'HIP ' + hip ? region : region + ' · HIP ' + hip;
    return { name, identity, role: p[2][id], xy: d.stars[id] };
  }
  function selectStar(id, save = true) {
    star = id === 'cluster' ? id : Number(id);
    preview = null;
    if (save) remember();
    $('star').value = String(star);
    const f = starInfo(star);
    $('identifier').textContent = f.identity;
    $('part').textContent = f.role;
    $('announce').textContent = current.n.title + ' • ' + f.name + ' • ' + f.role + ' • ' + f.identity;
    redraw();
  }
  function matchInfo() {
    const { d, n } = current;
    const [total, g, st, sg, ss] = d.mCounts,
      ct = modern ? st : g,
      ns = modern ? ss : sg,
      nm = modern ? 'Stellarium' : 'the guide';
    $('fraction').textContent = nOf(ct, total);
    $('starTally').textContent =
      nm.charAt(0).toUpperCase() + nm.slice(1) + ' uses ' + ns + ' of these ' + d.labels.length + ' stars.';
    $('regionTally').textContent = d.regions.map(([r, num]) => num + ' in ' + r).join(' · ');
    $('modern').setAttribute('aria-pressed', String(modern));
    $('guide').setAttribute('aria-pressed', String(!modern));
    canvas.setAttribute(
      'aria-label',
      n.earth +
        ' and the ' +
        n.title +
        '. ' +
        ct +
        ' of ' +
        total +
        ' lines match. ' +
        n.choice +
        ' Use the star list below to follow individual stars.',
    );
    $('titles').classList.toggle('combined', $('overlap').checked);
    redraw();
  }
  function step(n) {
    const { options, selectedIndex } = $('drawing');
    load(options[(selectedIndex + n + options.length) % options.length].value);
  }
  function line(pts, colour, width, alpha = 1, dash = []) {
    if (!pts.length) return;
    g.beginPath();
    g.lineWidth = width;
    g.strokeStyle = colour;
    g.globalAlpha = alpha;
    g.setLineDash(dash);
    g.lineJoin = g.lineCap = 'round';
    for (let i = 0; i < pts.length; i++) i ? g.lineTo(...pts[i]) : g.moveTo(...pts[i]);
    g.stroke();
    g.globalAlpha = 1;
  }
  function dot(x, y, r, colour, a = 1) {
    g.beginPath();
    g.arc(x, y, r, 0, 2 * PI);
    g.fillStyle = colour;
    g.globalAlpha = a;
    g.fill();
    g.globalAlpha = 1;
  }
  function light(x, y, r, colour, a = 1) {
    const gradient = g.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, colour);
    gradient.addColorStop(1, 'transparent');
    dot(x, y, r, gradient, a);
  }
  function marker(x, y, r, col, a) {
    g.setLineDash([]);
    g.beginPath();
    g.arc(x, y, r, 0, PI * 2);
    g.strokeStyle = col;
    g.globalAlpha = a;
    g.lineWidth = 1.2;
    g.stroke();
    g.globalAlpha = 1;
  }

  function paint() {
    const { p, d, key } = current;
    const illustration = $('art').checked ? image(p[0]) : null;
    $('missing').hidden = !illustration || !illustration.complete || !!illustration.naturalWidth;
    const W = canvas.clientWidth,
      H = canvas.clientHeight,
      dpi = min(3, window.devicePixelRatio || 1);
    if (!W || !H) return;
    if (canvas.width !== round(W * dpi) || canvas.height !== round(H * dpi)) {
      canvas.width = round(W * dpi);
      canvas.height = round(H * dpi);
    }
    g.setTransform(dpi, 0, 0, dpi, 0, 0);
    g.fillStyle = '#06101d';
    g.fillRect(0, 0, W, H);
    hits = [];
    const over = $('overlap').checked,
      borders = $('borders').checked,
      art = $('art').checked,
      matches = $('match').checked;
    const earth = modern ? d.modern : d.earth,
      shared = modern ? d.commonM : d.common;
    const arms = new Set(earth.flat());
    const w = over ? W : W / 2,
      h = H;
    const [x0, y0, dx, dy] = d.bounds,
      s = min((w - (w < 250 ? 26 : 44)) / dx, (h - 34) / dy);
    const pts = ([x, y]) => [w / 2 + s * (x - x0 - dx / 2), h / 2 + s * (y - y0 - dy / 2)];
    const mapped = d.stars.map(pts),
      sm = w < 290,
      selected = preview ?? star;
    const active = starInfo(selected);
    const blue = '#88c3fd',
      warm = '#ffcb73',
      white = '#fffcde';
    function panel(xpos, showEarth, showWest) {
      g.save();
      g.translate(xpos, 0);
      g.beginPath();
      g.rect(0, 0, w, h);
      g.clip();
      const bg = g.createRadialGradient(w * 0.52, h * 0.5, 0, w * 0.5, h * 0.5, hypot(w * 0.59, h * 0.6));
      bg.addColorStop(0, '#132b46');
      bg.addColorStop(0.63, '#0a1a2e');
      bg.addColorStop(1, '#07111d');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      const fade = g.createLinearGradient(0, 0, 0, h * 0.25);
      fade.addColorStop(0, '#06101d');
      fade.addColorStop(1, 'rgba(6,16,29,0)');
      g.fillStyle = fade;
      g.fillRect(0, 0, w, h * 0.25);
      for (let i = 0; i < d.field.length; i += 3) {
        const [x, y] = pts([d.field[i], d.field[i + 1]]),
          m = d.field[i + 2] / 10;
        if (x < 0 || y < 0 || x > w || y > h) continue;
        dot(x, y, max(0.43, 1.58 - m * 0.17), '#ddeeff', min(0.85, 1.05 - 0.12 * m));
      }
      if (d.glow)
        for (const v of d.glow) {
          const [x, y] = pts(v);
          light(x, y, sm ? 17 : 24, showWest ? warm : blue, 0.45);
          light(x, y, 8, white, 0.6);
        }
      if (art && showWest) {
        const page = illustration;
        if (page.complete && page.naturalWidth) {
          const [u, v, a, b] = p[3],
            [x, y] = pts([u, v]);
          g.save();
          g.globalCompositeOperation = 'screen';
          g.globalAlpha = matches ? 0.38 : over ? 0.73 : 0.97;
          g.drawImage(page, x, y, a * s, b * s);
          g.restore();
        }
      }
      if (borders)
        for (const [crossed, arc] of d.borders) {
          line(
            arc.map(pts),
            crossed ? '#ffe9b7' : '#bdcee5',
            crossed ? 1.45 : 1,
            crossed ? 0.86 : 0.5,
            [1, 4.7],
          );
        }
      const route = (path, ink, thick, a, dash = []) =>
        line(
          path.map((i) => mapped[i]),
          ink,
          thick,
          a,
          dash,
        );
      if (showEarth)
        for (const path of earth) route(path, blue, over ? 2.45 : sm ? 1.4 : 1.75, matches ? 0.23 : 0.89);
      if (showWest)
        for (const path of d.west)
          route(path, warm, sm ? 1.55 : 2, matches ? 0.23 : 0.99, sm ? [3, 3.8] : [4, 4.2]);
      if (matches)
        for (const path of shared) {
          route(path, '#e4faff', 5, 0.24);
          route(path, white, 2.55, 1);
        }
      for (let i = 0; i < mapped.length; i++) {
        const [x, y] = mapped[i],
          m = d.stars[i][2] / 10;
        if (x < -10 || y < -10 || x > w + 10 || y > h + 10) continue;
        const knot = i < d.labels.length,
          used = (showEarth && arms.has(i)) || (showWest && knot),
          chosen = i === selected,
          polaris = key === 'ice' && i === 0 && showWest;
        const r =
          max(sm ? 1.18 : 1.5, (sm ? 2.9 : 3.55) - m * (sm ? 0.34 : 0.41)) + (used || chosen ? 0.46 : 0);
        if (used || chosen) light(x, y, r * 3.3, polaris ? '#429bff' : showWest && knot ? warm : blue, 0.44);
        if (used || chosen) dot(x, y, r + 0.88, '#001026', 0.9);
        dot(
          x,
          y,
          r * (used || chosen ? 1 : knot ? 0.82 : 0.61),
          polaris ? '#75cbff' : used || chosen ? '#f8faff' : '#ccdeef',
          used || chosen ? 1 : knot ? 0.9 : 0.7,
        );
        if (knot) hits.push([x + xpos, y, i]);
      }
      if (d.glow) {
        const [x, y] = pts(starInfo('cluster').xy);
        hits.push([x + xpos, y, 'cluster']);
      }
      const [sx, sy] = pts(active.xy),
        ink = showWest ? warm : blue;
      marker(sx, sy, selected === 'cluster' ? 13 : sm ? 7.2 : 9.4, ink, 1);
      if ((!sm || over) && (!showWest || over || !art)) {
        g.font = '14px Georgia, serif';
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        const width = g.measureText(active.name).width + 14;
        const locs = [];
        for (const span of [18, 32, 49, 66])
          for (const vx of [1, -1, 0])
            for (const vy of [-1, 1]) {
              const left = sx + (vx === 1 ? span : vx === -1 ? -span - width : -width / 2),
                top = sy + (vy === 1 ? 13 : -36) + (vx === 0 ? vy * (span - 18) : 0);
              if (left < 3 || left + width > w - 3 || top < 2 || top + 23 > h - 3) continue;
              let score = (vx === 0 ? 0.85 : 0) + (span - 18) / 20;
              if (key === 'cat' && selected === 0 && vy === 1) score += 6;
              const covers = (x, y) => x > left - 5 && x < left + width + 5 && y > top - 4 && y < top + 27;
              for (const [x, y] of mapped) if (covers(x, y)) score += 12;
              for (const path of [...earth, ...d.west])
                for (let i = 1; i < path.length; i++) {
                  const [a, b] = mapped[path[i - 1]],
                    [c, e] = mapped[path[i]];
                  const steps = min(160, 1 + Math.ceil(hypot(c - a, e - b) / 6));
                  for (let j = 1; j < steps; j++)
                    if (covers(a + ((c - a) * j) / steps, b + ((e - b) * j) / steps)) {
                      score += 5;
                      break;
                    }
                }
              locs.push({ left, top, score });
            }
        locs.sort((a, b) => a.score - b.score);
        if (locs.length) {
          const { left, top } = locs[0];
          const anchorX = min(max(left + 4, sx), left + width - 4),
            anchorY = top > sy ? top : top + 22;
          const l = hypot(anchorX - sx, anchorY - sy);
          line(
            [
              [sx + ((anchorX - sx) * 10) / l, sy + ((anchorY - sy) * 10) / l],
              [anchorX, anchorY],
            ],
            ink,
            0.95,
            0.8,
          );
          g.fillStyle = '#06111ff2';
          g.fillRect(left, top, width, 23);
          g.fillStyle = showWest ? '#ffdda0' : '#c3e3ff';
          g.fillText(active.name, left + 7, top + 12);
        }
      }
      g.restore();
    }
    if (over) panel(0, true, true);
    else {
      panel(0, true, false);
      panel(w, false, true);
      line(
        [
          [w, 0],
          [w, h],
        ],
        '#263749',
        1,
      );
    }
  }
  const hit = (event) => {
    const rect = canvas.getBoundingClientRect();
    const a = event.clientX - rect.left,
      b = event.clientY - rect.top;
    let found = null,
      r = event.pointerType === 'touch' ? 23 : 15;
    for (const [x, y, i] of hits) {
      const delta = hypot(x - a, y - b);
      if (delta < r) {
        r = delta;
        found = i;
      }
    }
    return found;
  };
  canvas.addEventListener('pointermove', (ev) => {
    if (ev.pointerType === 'touch') return;
    const i = hit(ev);
    canvas.style.cursor = i === null ? 'default' : 'pointer';
    if (i !== preview) {
      preview = i;
      const id = i ?? star,
        info = starInfo(id);
      $('star').value = String(id);
      $('identifier').textContent = info.identity;
      $('part').textContent = info.role;
      redraw();
    }
  });
  canvas.addEventListener('pointerleave', () => {
    if (preview !== null) selectStar(star, false);
  });
  canvas.addEventListener('click', (ev) => {
    const i = hit(ev);
    if (i !== null) selectStar(i);
  });
  $('star').onchange = (e) => selectStar(e.target.value);
  $('drawing').onchange = (e) => load(e.target.value);
  $('back').onclick = () => step(-1);
  $('forward').onclick = () => step(1);
  $('guide').onclick = () => {
    modern = false;
    matchInfo();
  };
  $('modern').onclick = () => {
    modern = true;
    matchInfo();
  };
  for (const k of ['match', 'borders', 'overlap']) $(k).onchange = matchInfo;
  $('art').onchange = () => {
    remember();
    matchInfo();
  };
  function fromHash() {
    return [...all.keys()].find((id) => N[id].anchor === location.hash.slice(1));
  }
  window.addEventListener('hashchange', () => {
    const id = fromHash();
    if (id) {
      load(id, false);
      $('compare').scrollIntoView();
    }
  });
  $('art').checked = new URLSearchParams(location.search).get('art') !== 'off';
  ledger();
  load(fromHash() || 'stallion', false);
  new ResizeObserver(redraw).observe(canvas);
  document.fonts.ready.then(redraw);
})();

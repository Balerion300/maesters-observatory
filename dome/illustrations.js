'use strict';

// Approved sets only, in editorial order. See CONTRIBUTING.md. The first
// entry for each drawing takes precedence in a new visitor's sky.
const guestIllustrations = [];

function setupIllustrations(root, figures, request) {
  const find = (selector) => root.querySelector(selector);
  const panel = find('#illustrations'), list = find('[data-art-options]');
  const byline = find('[data-artist-credit]'), status = find('[data-art-message]');
  const intensity = find('#wn-art'), lines = find('#wn-pins'), current = find('[data-current-set]');
  const plates = new Map(figures.map(f => [f.art, f]));
  const featured = new Map();
  const choices = new Map();
  const storageKey = 'observatory.illustrations.v1';
  const original = { id: 'original', name: 'Original Set' };
  const none = { id: 'none', name: 'No illustrations' };
  const seen = new Set([original.id, none.id, 'featured']);
  const sets = guestIllustrations.filter(set => {
    if (!set || typeof set.id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(set.id) || seen.has(set.id) ||
        !set.name || !set.artist || !Array.isArray(set.plates) || !set.plates.length ||
        new Set(set.plates).size !== set.plates.length ||
        !set.plates.every(id => plates.has(id))) return false;
    seen.add(set.id);
    for (const id of set.plates) if (!featured.has(id)) featured.set(id, set);
    return true;
  });
  const featuredSets = [...new Set(featured.values())];
  const selection = { id: 'featured', name: 'Featured drawings' };
  if (featuredSets.length > 1) choices.set(selection.id, selection);
  for (const set of [...sets, original]) choices.set(set.id, set);
  const primary = choices.values().next().value;
  let active = primary;
  try { active = choices.get(localStorage.getItem(storageKey)) || primary; } catch { /* Local files may lack storage. */ }

  function artist(set) {
    const name = document.createElement('span');
    name.textContent = set.artist;
    if (!set.url) return name;
    try {
      const url = new URL(set.url);
      if (url.protocol !== 'https:') return name;
      const link = document.createElement('a');
      link.textContent = set.artist;
      link.href = url.href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      return link;
    } catch { return name; }
  }

  // Every set keeps the kit's canvas size and the same astronomical mesh.
  // Never substitute a drawing from the preceding set, even on a slow load.
  const images = new Map(), drawn = new Map(), failures = new Set();
  const path = (set, id) => 'plates/sets/' + set.id + '/' + id + '.png';
  const source = id => active === selection ? featured.get(id) : active;
  const figureName = id => plates.get(id).names[['rider', 'cradle', 'hanging-cradle', 'lord'].includes(id) ? 1 : 0];
  // The number on the template identifies the star. The artist decides
  // which part of the drawing touches it. Never inherit another set's labels.
  function landmark(f, slot) {
    const set = source(f.art);
    if (!set?.plates?.includes(f.art) || failures.has(path(set, f.art))) return f.titles[slot];
    const label = set.landmarks?.[f.art]?.[slot + 1];
    return typeof label === 'string' ? label.trim() : '';
  }
  function imageFor(f) {
    const set = source(f.art);
    if (!set?.plates?.includes(f.art)) return;
    const url = path(set, f.art);
    if (!images.has(url)) {
      const image = new Image();
      images.set(url, image);
      image.onload = image.onerror = () => {
        if (image.naturalWidth !== f.W || image.naturalHeight !== f.H) {
          images.set(url, null);
          failures.add(url);
          sync();
        }
        request();
      };
      image.src = url;
    }
    const image = images.get(url);
    if (image?.complete && image.naturalWidth === f.W && image.naturalHeight === f.H) drawn.set(f, set);
    return image;
  }

  let previous = '';
  function finishFrame(inView) {
    if (!drawn.size && !previous) return;
    const credits = new Set();
    for (const [figure, set] of drawn) {
      if (!credits.has(set) && inView(figure)) credits.add(set);
    }
    drawn.clear();
    const visible = [...credits], key = visible.map(set => set.id).join(' ');
    if (previous === key) return;
    previous = key;
    byline.hidden = !visible.length;
    byline.replaceChildren();
    if (!visible.length) return;
    visible.slice(0, 2).forEach((set, i) => {
      if (i) byline.append(' · ');
      const title = set.plates.length === 1 ? figureName(set.plates[0]) : set.name;
      byline.append(title + ' by ', artist(set));
    });
    if (visible.length > 2) {
      const more = document.createElement('button');
      more.type = 'button';
      more.textContent = 'and ' + (visible.length - 2) + ' more';
      more.onclick = openPanel;
      byline.append(' ', more);
    }
  }

  const radios = new Map();
  let brightness = intensity.value, previousLines, last = '';
  function sync() {
    const off = +intensity.value === 0;
    if (!off) {
      brightness = intensity.value;
      previousLines = undefined;
    }
    const picked = off ? none : active;
    if (last !== picked.id) {
      current.textContent = picked.name;
      radios.get(picked.id).checked = true;
      last = picked.id;
    }
    const missing = failures.size && !off && [...plates.keys()].some(id => {
      const set = source(id);
      return set && failures.has(path(set, id));
    });
    const count = active === selection ? featured.size : active.plates?.length;
    const text = intensity.disabled ? 'Choose Southron or Free folk in Sky to see illustrations.' :
      missing ? 'A drawing could not be displayed. The Original Set fills its place.' :
      !off && count < plates.size ? 'The remaining drawings come from the Original Set.' : '';
    if (status.textContent !== text) {
      status.textContent = text;
      status.hidden = !text;
    }
  }

  function choose(set) {
    if (set === none) {
      previousLines = lines.checked;
      intensity.value = '0';
    } else {
      active = set;
      if (+intensity.value === 0) intensity.value = brightness;
      if (previousLines !== undefined) lines.checked = previousLines;
      // Following the default should also follow newly accepted work.
      try {
        if (active === primary) localStorage.removeItem(storageKey);
        else localStorage.setItem(storageKey, active.id);
      } catch { /* The selection still works for this visit. */ }
    }
    intensity.dispatchEvent(new Event('input'));
  }

  for (const set of [...choices.values(), none]) {
    const row = document.createElement('div'), label = document.createElement('label');
    const radio = document.createElement('input'), name = document.createElement('span');
    radio.type = 'radio';
    radio.name = 'illustration-set';
    radio.value = set.id;
    radio.onchange = () => choose(set);
    radios.set(set.id, radio);
    name.textContent = set.name;
    name.className = 'set-name';
    label.append(radio, name);
    const credit = document.createElement('div');
    credit.className = 'set-credit';
    credit.id = 'credit-' + set.id;
    radio.setAttribute('aria-describedby', credit.id);
    if (set === original) credit.textContent = 'Westeros.org, with AI assistance';
    else if (set === none) credit.textContent = 'Trace the figures by their stars.';
    else if (set === selection) credit.textContent = 'Drawings from the artists below';
    else {
      credit.append(artist(set));
      const scope = document.createElement('small');
      scope.textContent = set.plates.length === 1 ? figureName(set.plates[0]) :
        set.plates.length + ' of ' + plates.size + ' drawings';
      credit.append(scope);
    }
    row.append(label, credit);
    if (set !== none && set !== selection) {
      const img = new Image();
      img.alt = '';
      img.dataset.preview = set === original ? 'guide/figures/maid.webp' : path(set, set.plates[0]);
      img.onerror = () => img.remove();
      row.append(img);
    }
    list.append(row);
  }
  function openPanel() {
    for (const img of list.querySelectorAll('[data-preview]')) {
      img.src = img.dataset.preview;
      delete img.dataset.preview;
    }
    sync();
    panel.showModal();
    const checked = list.querySelector(':checked');
    checked.focus({ preventScroll: true });
    checked.scrollIntoView({ block: 'nearest' });
  }
  for (const button of root.querySelectorAll('[data-open-art]')) button.onclick = openPanel;
  sync();
  return { imageFor, finishFrame, sync, landmark };
}

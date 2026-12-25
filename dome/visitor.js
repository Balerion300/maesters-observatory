(() => {
  'use strict';
  const root = document.querySelector('[data-visitor]');
  const find = (selector) => root.querySelector(selector);
  const site = find('[data-choice="site"]'), perch = find('[data-perch]');
  const places = find('[data-places-dialog]'), sky = find('[data-sky-dialog]'), stories = find('[data-story-dialog]');
  const openPlaces = find('[data-open-places]'), openSky = find('[data-open-sky]');
  const list = find('[data-place-list]');
  const placesByKey = new Map([
    ['54', ['winterfell', 'The rookery']],
    ['35', ['dragonstone', 'The Stone Drum']],
    ['26', ['oldtown', 'The Hightower']],
    ['62', ['walltop', 'The Wall']],
    ['sunspear', ['sunspear', 'Spear Tower']],
    ['40', ['riverrun', 'The solar balcony']],
    ['66', ['skirling', 'The Frostfangs']],
    ['55', ['blackbird', 'At sea']],
    ['39', ['road', 'The roadside camp']],
    ['34', ['standfast', 'The road to Standfast']],
    ['23', ['shandystone', 'The ruined holdfast']],
  ]);
  const buttons = new Map();
  function updatePlace() {
    const id = root.dataset.lookout;
    const label = site.selectedOptions[0].text;
    openPlaces.setAttribute('aria-label', 'Change location, ' + label);
    if (!root.dataset.story && !find('[data-station]').hidden)
      find('[data-station]').textContent = placesByKey.get(site.value)[1];
    const scene = root.dataset.story;
    document.title = (scene ? find('[data-story-caption]').textContent + ' · ' : '') +
      label + ' · The Maester’s Observatory · Westeros.org';
    for (const [key, button] of buttons) {
      button.setAttribute('aria-pressed', String(site.value === key));
      if (key === site.value && id) {
        button.querySelector('small').textContent =
          perch.options.length > 1 ? perch.selectedOptions[0].text : placesByKey.get(key)[1];
        const image = button.querySelector('img');
        const src = 'lookouts/' + id + '.webp';
        if (image.getAttribute('src') !== src) image.dataset.thumb = src;
        else delete image.dataset.thumb;
      }
    }
    const tag = '#' + id + (scene ? '/' + scene : '');
    if (location.protocol !== 'file:' && id && location.hash.toLowerCase() !== tag.toLowerCase())
      history.replaceState(null, '', tag);
  }
  for (const [key, [id, viewpoint]] of placesByKey) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.place = key;
    const label = document.createElement('span');
    label.textContent = site.querySelector('option[value="' + key + '"]').text;
    const description = document.createElement('small');
    description.textContent = viewpoint;
    label.append(description);
    const image = new Image(160, 80);
    image.alt = '';
    image.decoding = 'async';
    image.dataset.thumb = 'lookouts/' + id + '.webp';
    image.onerror = () => { image.hidden = true; };
    button.append(image, label);
    button.onclick = () => {
      places.close();
      if (site.value === key) find('[data-return-site]').click();
      else {
        site.value = key;
        site.dispatchEvent(new Event('change'));
      }
      updatePlace();
    };
    buttons.set(key, button);
    list.append(button);
  }
  new MutationObserver(updatePlace).observe(root, { attributes: true, attributeFilter: ['data-lookout', 'data-story'] });
  updatePlace();
  for (const dialog of [places, sky, stories, find('#story-note'), find('#illustrations')]) {
    dialog.querySelector('[data-dismiss]').onclick = () => dialog.close();
    dialog.addEventListener('click', (e) => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        dialog.close();
    });
  }
  openPlaces.onclick = () => {
    for (const image of list.querySelectorAll('img[data-thumb]')) {
      image.hidden = false;
      image.src = image.dataset.thumb;
      delete image.dataset.thumb;
    }
    places.showModal();
    const active = buttons.get(site.value);
    active.focus({preventScroll: true});
    active.scrollIntoView({block: 'nearest'});
  };
  openSky.onclick = () => sky.showModal();
  find('[data-choice="face"]').addEventListener('change', () => sky.close());
  find('[data-more]').onclick = () => {
    sky.close();
    find('[data-action="notes"]').click();
  };
})();

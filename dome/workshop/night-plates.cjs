// The guide's chapter and latitude illustrations come directly from the offline dome.
// Regenerate after changing its horizons, star registrations or date presets.
const fs = require('node:fs');
const { chromium } = require('playwright');
const sharp = require('sharp');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const here = path.resolve(__dirname, '..');
const pageURL = (filename) => pathToFileURL(path.join(here, filename)).href;
const frames = [
  ['thief', 'skirling', 'skirling'],
  ['morning', 'wildwood', 'dawn'],
  ['northwatch', 'northwatch', 'wall', true],
  ['sunterrace', 'sunterrace', 'dorne', true],
];

// Use the very same lens and bearing in both pictures. This camera is for
// the two illustrations only. It never changes a visitor's opening view.
function northPlate() {
  window.northAtMidnight = () => {
    az = 0;
    el = 35;
    fov = 111;
    anim = null;
    manualZoom = true;
    clock = observer.local.half;
    face.value = 'free';
    opacity.value = '94';
    basis();
    render();
    return [observer.lat, timeString(solarMinutes(0)), timeString(solarMinutes(clock)), observer.length];
  };
}

async function render() {
  const browser = await chromium.launch({ channel: process.env.SKY_BROWSER || 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1120, height: 700 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('requestfailed', (r) => {
      if (r.failure()?.errorText !== 'net::ERR_ABORTED') errors.push(r.url());
    });
    const src = fs.readFileSync(path.join(here, 'sky.js'), 'utf8');
    const body = src.replace(/\}\)\(\);\s*$/, () => '(' + northPlate.toString() + ')();\n})();');
    await page.route('**/sky.js*', r => r.fulfill({ contentType: 'text/javascript', body }));
    for (const [view, lookout, file, north] of frames) {
      if (process.argv.includes('--north') && !north) continue;
      await page.goto(pageURL(north ? 'visitor.html' : 'index.html') + '#' + view);
      await page.waitForFunction(
        ([key, id]) =>
          (document.querySelector('[data-choice=site]').value === key ||
           document.querySelector('[data-visitor]')?.dataset.lookout === id) && observatoryHorizon.ready(id),
        [view, lookout],
      );
      if (view === 'thief') await page.locator('[data-tradition="1"]').click();
      await page.locator('[data-action="hide"]').click();
      await page.locator('.immersive').waitFor();
      await page.addStyleTag({
        content: '.restore {visibility:hidden!important} canvas{outline:none!important}',
      });
      await page.mouse.move(0, 0);
      await page.evaluate(() => document.fonts.ready);
      if (north) {
        const times = await page.evaluate(() => window.northAtMidnight());
        const expected = file === 'wall' ? [62, '17:06', '00:00', 828] : [23.5, '17:48', '00:00', 745];
        if (times.some((x,i) => x !== expected[i])) throw Error('Review the guide times for ' + file + ': ' + times);
      }
      await page.waitForTimeout(550);
      if (errors.length) throw Error(errors.join(', '));
      const canvas = page.locator('canvas').first();
      if (!(await canvas.evaluate((c) => c.clientWidth === innerWidth && c.clientHeight === innerHeight)))
        throw Error('Immersive view does not fill the viewport');
      const pixels = await canvas.screenshot();
      const info = await sharp(pixels)
        .webp({ quality: 93, effort: 5, smartSubsample: true })
        .toFile(path.join(here, 'guide', file + '.webp'));
      console.log(file, info.width, info.height, info.size);
      await page.goto('about:blank');
    }
  } finally {
    await browser.close();
  }
}
render().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

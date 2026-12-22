// Render the same terrain and starfield as the visitor view, without the controls.
// Run from the dome directory with Playwright and Chrome available to Node.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs/promises');
const here = path.resolve(__dirname, '..');
const out = path.join(here, 'lookouts');

async function render() {
  const requested = new Set(process.argv.slice(2));
  for (const id of requested)
    if (!Object.hasOwn(require('./places.cjs'), id)) throw Error('Unknown view ' + id);
  const browser = await chromium.launch({ channel: process.env.SKY_BROWSER || 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 384, height: 192 }, reducedMotion: 'reduce' });
    const errors = [];
    page.setDefaultTimeout(12000);
    page.on('pageerror', err => errors.push(err.message));
    page.on('requestfailed', r => {
      if (r.failure()?.errorText !== 'net::ERR_ABORTED') errors.push(r.url());
    });
    const cdp = await page.context().newCDPSession(page);
    await fs.mkdir(out, { recursive: true });
    await page.goto(pathToFileURL(path.join(here, 'visitor.html')).href);
    await page.addStyleTag({ content: '.restore {visibility:hidden!important} canvas{outline:none!important}' });
    await page.locator('[data-action="hide"]').click();
    await page.mouse.move(0, 0);
    const select = (name, value) => page.evaluate(([selector, key]) => {
      const field = document.querySelector(selector);
      field.value = key;
      field.dispatchEvent(new Event('change'));
    }, [name, value]);
    await select('[data-choice="culture"]', '2');
    const visited = new Set();
    for (const key of await page.locator('[data-place]').evaluateAll(nodes => nodes.map(n => n.dataset.place))) {
      await select('[data-choice="site"]', key);
      for (const id of await page.locator('[data-perch] option').evaluateAll(nodes => nodes.map(n => n.value))) {
        if (!/^[a-zA-Z]+$/.test(id) || visited.has(id)) throw Error('Bad view ' + id);
        visited.add(id);
        if (requested.size && !requested.has(id)) continue;
        await select('[data-perch]', id);
        await page.waitForFunction(k => document.querySelector('[data-visitor]').dataset.lookout === k &&
          observatoryHorizon.ready(k), id);
        await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
        if (errors.length) throw Error(errors.join(', '));
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'webp', quality: 92 });
        const bytes = Buffer.from(data, 'base64');
        if (bytes.toString('ascii', 8, 12) !== 'WEBP') throw Error('Expected WebP');
        await fs.writeFile(path.join(out, id + '.webp'), bytes);
        console.log(id, bytes.length);
      }
    }
    for (const id of requested)
      if (!visited.has(id)) throw Error('Missing view ' + id);
  } finally { await browser.close(); }
}

render().catch(err => {
  console.error(err);
  process.exitCode = 1;
});

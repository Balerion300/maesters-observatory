// The same checks run from local files, the offline review and a loopback copy of the Site.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const address = process.env.OBS_VISITOR || pathToFileURL(path.resolve(__dirname, 'visitor.html')).href;
const remote = process.env.OBS_VISITOR !== undefined;
if (remote) assert.equal(new URL(address).hostname,'127.0.0.1');
const guide = new URL(remote ? 'guide/' : 'guide/reader.html',address).href;
const touch = process.env.OBS_PHONE === '1';

async function open(t) {
  const b = await chromium.launch({ channel: process.env.SKY_BROWSER || 'chrome', headless: true });
  t.after(() => b.close());
  const ctx = await b.newContext({
    viewport: touch ? {width:390,height:844} : {width:1366,height:768},
    reducedMotion:'reduce',isMobile:touch,hasTouch:touch
  });
  const errors = [];
  ctx.setDefaultTimeout(12000);
  ctx.on('page', x => x.on('pageerror', e => errors.push(e.message)));
  ctx.on('response', r => { if (r.status()>=400) errors.push([r.status(),r.url()]) });
  ctx.on('requestfailed', r => { if (r.failure()?.errorText!=='net::ERR_ABORTED') errors.push([r.failure()?.errorText,r.url()]) });
  const p = await ctx.newPage();
  const tap = (sel) => touch ? p.locator(sel).tap() : p.locator(sel).click();
  return { p, tap, errors, ctx };
}

test('The guide explains the pictures and the nights without the study instruments', { timeout:90000 }, async t => {
  const {p,tap,errors,ctx} = await open(t);
  const loaded = [];
  ctx.on('request', r => loaded.push(r.url()));
  await p.goto(address);
  await p.waitForFunction(()=>document.querySelector('[data-visitor]')?.dataset.lookout === 'winterfell');
  assert.equal(loaded.some(x=>x.includes('/guide/')),false);
  await tap('[data-open-sky]');
  const [book] = await Promise.all([ctx.waitForEvent('page'),tap('[data-guide]')]);
  await book.waitForURL(guide);
  await book.waitForSelector('body.enhanced');
  assert.equal(await book.locator('input:not([type=checkbox]), #capture-day, #measure-site, .season-study, [data-study], #days').count(),0);
  assert(!loaded.some(x=>/\/(?:intervals|experiments)\.js|\/study\.html/.test(x)));
  const found = await book.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode()}));
    const links=[...document.querySelectorAll('a[href]')];
    const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);
    return {
      duplicates:ids.filter((x,i)=>ids.indexOf(x)!==i),
      bad:links.filter(a=>a.getAttribute('href').startsWith('#')&&!ids.includes(a.hash.slice(1))).map(a=>a.hash),
      stories:[...new Set(links.filter(a=>a.hash.includes('/')).map(a=>a.hash.slice(1)))],
      notes:[...document.querySelectorAll('ol.citations li')].filter(s=>!links.some(a=>a.hash==='#'+s.id)).map(a=>a.id),
      compared:[...document.querySelectorAll('.locality img')].map(i=>[i.naturalWidth,i.naturalHeight]),
      references:document.querySelectorAll('ol.citations li').length
    };
  });
  assert.deepEqual(found.duplicates,[]);
  assert.deepEqual(found.bad,[]);
  assert.deepEqual(found.notes,[]);
  assert.deepEqual(found.compared,[[1120,700],[1120,700]]);
  assert.equal(found.references,16);
  assert.equal(found.stories.length,8);
  const figures = await book.locator('#figure option').evaluateAll(all => all.map(o=>o.value));
  assert.equal(figures.length,16);
  let count=0;
  for (const id of figures) {
    await book.locator('#figure').selectOption(id);
    assert.equal(await book.locator('article[data-art]:visible').count(),1);
    assert(await book.locator('#'+id).isVisible());
    count+=await book.locator('button[data-pin]:not([data-pin=cloud])').count();
  }
  assert.equal(count,124);
  await book.locator('#figure').selectOption('ice-dragon');
  await book.locator('#ice-dragon a[href="#rider"]').click();
  assert.equal(await book.locator('#figure').inputValue(),'rider');
  await book.locator('#rider a.ref').first().click();
  await book.locator('.return-link').click();
  assert.equal(await book.locator('#figure').inputValue(),'rider');
  await book.locator('#register summary').click();
  await book.locator('#register button[data-pin="2"]').click();
  assert.equal(await book.locator('#register button[data-pin="2"]').getAttribute('aria-pressed'),'true');
  await book.locator('.method summary').click();
  assert.match(await book.locator('.method .explanation').innerText(),/2035/);
  const sizes=[[1440,900],[1024,768],[820,1180],[768,360],[540,720],[430,932],[390,844],[360,740],[320,568]];
  for (const [width,height] of sizes) {
    await book.setViewportSize({width,height});
    await book.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const excess = await book.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    assert(excess<=1, width+'px overflow by '+excess);
  }
  await book.close();
  assert.equal(await p.locator('output').innerText(),'00:00');
  await p.keyboard.press('Escape');
  await tap('[data-story-button]');
  const stories=await p.locator('[data-story-choices] button').evaluateAll(all=>all.map(x=>x.dataset.scene));
  assert.equal(stories.length,8);
  await p.keyboard.press('Escape');
  for (const story of stories) {
    await tap('[data-story-button]');
    await tap('[data-scene="'+story+'"]');
    await p.waitForFunction(()=>document.querySelector('[data-loading]').hidden);
    const route = await p.evaluate(()=>{const d=document.querySelector('[data-visitor]').dataset; return d.lookout+'/'+d.story});
    assert.ok(found.stories.includes(route),route);
    await tap('[data-story-info]');
    assert.equal(await p.locator('[data-reason]').evaluate(el=>el.open),false);
    await tap('[data-reason] summary');
    const before = await p.locator('output').innerText();
    const [page]=await Promise.all([ctx.waitForEvent('page'),tap('[data-essay]')]);
    await page.waitForSelector('body.enhanced');
    await page.waitForLoadState('load');
    assert.equal(page.url().split('#')[0],guide);
    const anchor=new URL(page.url()).hash;
    assert(anchor.length>1);
    await page.waitForFunction(sel=>{
      const el=document.querySelector(sel);
      if(!el||!el.getClientRects().length)return false;
      const r=el.getBoundingClientRect();
      return r.bottom>0 && (r.top<innerHeight || document.querySelector('#figure').value===sel.slice(1));
    },anchor);
    await page.close();
    assert.equal(await p.locator('output').innerText(),before);
    await p.keyboard.press('Escape');
    await tap('[data-story-button]');
    await p.waitForFunction(()=>document.querySelector('[data-visitor]')?.dataset.lookout === 'winterfell');
  }
  assert.deepEqual(errors,[]);
  t.diagnostic('8 story links and returns, 16 drawings, 124 marked points in the drawings, 16 chapter notes, 9 viewport sizes');
});

test('Old Site bookmarks reach the sky or the reader', {skip:!remote, timeout:80000}, async t => {
  const {p,errors}=await open(t);
  const cases=[
    ['study.html', 'guide/'], ['study.html#figure-ship','guide/#galley'],
    ['#wanderers','guide/#wanderers'],['#queenmaker','guide/#arianne'],
    ['study.html#first-crown','#road/jaime'],['#jon','#kingsTower/jon'],
    ['study.html#thief','#skirling/jon'],['study.html#smuggler','#dragonstone/davos'],
    ['#arianne','#shandystone/arianne'], ['study.html#oldbridge','#oldbridge']
  ];
  for (const [prior,target] of cases) {
    await p.goto(address+prior,{waitUntil:'commit'});
    if (prior.startsWith('study.html')) {
      // The hosted study edition now has its own page and chart links.
      await p.waitForSelector('[data-study]', {state:'attached'});
      assert.equal(await p.locator('[data-visitor]').count(),0);
      assert.equal(new URL(p.url()).pathname,'/study.html');
      continue;
    }
    await p.waitForURL(address+target);
    await p.waitForSelector(target.startsWith('guide')?'body.enhanced':'[data-visitor]');
    assert.equal(await p.locator('[data-study], .season-study, #capture-day').count(),0);
  }
  assert.deepEqual(errors,[]);
  t.diagnostic(cases.length+' archived links');
});

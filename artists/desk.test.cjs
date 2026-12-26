// Run node --test artists/desk.test.cjs with Playwright and local Chrome.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const files=require('../model/illustrations.json');
test('Template landmarks and a replacement in the sky',async t=>{
  const b=await chromium.launch({channel:'chrome'});
  t.after(()=>b.close());
  const p=await b.newPage({viewport:{width:390,height:850}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(pathToFileURL(path.resolve(__dirname,'index.html')).href);
  for(const [key,pins] of Object.entries(files)){
    await p.selectOption('#pick',key);
    await p.waitForFunction(()=>art.complete && art.naturalWidth>0);
    const got=await p.evaluate(()=>[art.naturalWidth,art.naturalHeight,marks.width,marks.height,
      charts[pick.value].marks.map(m=>m.slice(0,2)),document.documentElement.scrollWidth]);
    assert.deepEqual(got.slice(0,2),got.slice(2,4));
    assert.deepEqual(got[4].slice(0,pins.length),pins.map(([x,y])=>[key==='hanging-cradle'?got[0]-x:x,y]));
    const more=({rider:3,ice:2,cat:2,ship:1,sow:3,swan:1})[key]||0;
    assert.equal(got[4].length,pins.length+more);
    assert.ok(got[4].every(([x,y])=>x>=0&&y>=0&&x<got[0]&&y<got[1]));
    assert.equal(got[5],390);
  }
  await p.selectOption('#pick','maid');
  await p.locator('summary').filter({hasText:'medieval'}).click();
  const prompt = p.locator('#prompt');
  const original = await prompt.inputValue();
  assert.match(original, /1\. Tip of the silk at 753, 819/);
  await prompt.fill(original.replace('Tip of the silk','Fingertip'));
  assert.match(await prompt.inputValue(), /1\. Fingertip at 753, 819/);
  await p.locator('summary').filter({hasText:'medieval'}).click();
  await p.setInputFiles('#upload',path.resolve(__dirname,'../dome/plates/ship.png'));
  await p.waitForFunction(()=>document.querySelector('#msg').textContent.includes('Wrong canvas'));
  assert.ok(await p.isDisabled('#save'));
  const png=await p.evaluate(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=1024;canvas.height=1536;
    const g=canvas.getContext('2d');g.fillStyle='#ffbb55';
    g.fillRect(400,200,30,950);
    return canvas.toDataURL().split(',')[1];
  });
  await p.setInputFiles('#upload',{name:'gold.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
  await p.waitForSelector('#save:enabled');
  const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#save')]);
  assert.equal(dl.suggestedFilename(),'maid.png');
  const saved=await dl.path();
  let served=false;
  await p.route('https://observatory.test/**',async route=>{
    const f=new URL(route.request().url()).pathname;
    if(f==='/dome/plates/maid.png'){served=true;return route.fulfill({path:saved,contentType:'image/png'})}
    const root=path.resolve(__dirname,'..'), target=path.resolve(root,'.'+f);
    if(!target.startsWith(root+path.sep))return route.abort();
    await route.fulfill({path:target});
  });
  await p.addInitScript(()=>{
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(img,...rest){
      if(img.src?.endsWith('/maid.png'))window.painted=img;
      return draw.call(this,img,...rest)
    };
  });
  await p.goto('https://observatory.test/dome/index.html#thief');
  await p.waitForFunction(()=>window.painted);
  assert.ok(served);
  assert.deepEqual(await p.evaluate(()=>{
    const c=document.createElement('canvas');c.width=1024;c.height=1536;
    const ctx=c.getContext('2d');ctx.drawImage(window.painted,0,0);
    return [ctx.getImageData(410,250,1,1),ctx.getImageData(0,0,1,1)].flatMap(i=>[...i.data]);
  }),[255,187,85,255,0,0,0,255]);
  assert.deepEqual(errors,[]);
});

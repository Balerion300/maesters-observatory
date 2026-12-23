// Run after build.py. Use the same charts, passages and styles as the reading edition.
const {chromium} = require('playwright');
const path = require('node:path');
const fs = require('node:fs');
const {pathToFileURL} = require('node:url');

async function print() {
  const browser = await chromium.launch({channel: process.env.SKY_BROWSER || 'chrome'});
  try {
    const page = await browser.newPage();
    await page.emulateMedia({media:'print'});
    await page.goto(pathToFileURL(path.join(__dirname,'research/index.html')).href);
    await page.addStyleTag({content: '@media print { .observing,.observing * { color:#f5eede!important } .observing figcaption,.observing figcaption * { color:#263342!important;background:white } .observing button,.observing input,.observing select,.personal,#editor { display:none!important } .chapter-top { margin-top:1em } h2,h3 { break-after:avoid } p {orphans:3;widows:3} }'});
    await page.evaluate(async () => {
      await document.fonts.ready;
      for(const a of document.querySelectorAll('a[href]')) {
        const href = a.getAttribute('href');
        if(!href.startsWith('#') && a.protocol==='file:') a.removeAttribute('href');
      }
      for(const im of document.images) {
        im.loading='eager';
        await im.decode();
      }
    });
    const output = path.join(__dirname,'output/pdf/a-sky-for-westeros.pdf');
    fs.mkdirSync(path.dirname(output), {recursive:true});
    await page.pdf({path:output,format:'A4',preferCSSPageSize:true,printBackground:true,
      displayHeaderFooter:true,headerTemplate:'<span></span>',
      footerTemplate:'<div style="font:10px Georgia;width:100%;text-align:center"><span class="pageNumber"></span></div>'});
  } finally { await browser.close(); }
}
print().catch(e=>{console.error(e);process.exitCode=1});

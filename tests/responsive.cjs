const {chromium}=require('playwright');
const fs=require('fs');
const http=require('http');
const assert=require('assert/strict');
async function main(){
 const live=process.env.TEST_URL;
 const server=live?null:http.createServer((req,res)=>{res.setHeader('Content-Type','text/html');res.end(fs.readFileSync('index.html'));});
 if(server)await new Promise(r=>server.listen(8081,r));
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const errors=[];
 const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(live||'http://localhost:8081');
 await page.waitForFunction(()=>window.__ghReady||window.__ghError,{timeout:90000});
 assert(await page.evaluate(()=>!!window.__ghReady),'3D engine initialized');
 const check=async(w,h)=>{
  await page.setViewportSize({width:w,height:h});
  await page.waitForFunction(()=>{const c=document.querySelector('#app canvas'),v=document.querySelector('#viewer');return c&&Math.abs(c.getBoundingClientRect().width-v.clientWidth)<2});
  const r=await page.evaluate(()=>{
   const box=id=>{let r=document.getElementById(id).getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,bottom:r.bottom}};
   return {viewer:box('viewer'),panel:box('panel'),footer:box('panel-footer'),controls:box('controls'),scroll:document.documentElement.scrollWidth,iw:innerWidth,ih:innerHeight};
  });
  assert(r.scroll<=w,`no horizontal overflow at ${w}`);
  if(w>=900){assert(r.footer.bottom<=h+1,'actions visible');assert(Math.abs(r.viewer.h-h)<2,'full-height desktop viewer');assert(r.controls.h>100,'scrolling options has space');}
  console.log('LAYOUT PASS',w,h,JSON.stringify(r));
 };
 await check(1440,900);
 await page.screenshot({timeout:120000,path:'after-desktop.png'});
 await check(1366,768);
 await check(1024,768);
 await page.locator('#size').selectOption('12x24');
 assert.match(await page.locator('#title').innerText(),/12 x 24/);
 for(const name of ['front','side','back','top','inside','corner']){
  await page.locator(`[data-view="${name}"]`).click();
  assert.equal(await page.locator(`[data-view="${name}"]`).getAttribute('aria-pressed'),'true');
 }
 await page.locator('#tabplan').click();
 await check(1280,800);
 assert(await page.locator('#plan text').count()>0,'floor plan drawn');
 await page.locator('#tab3d').click();
 await page.locator('#photo').click();
 assert(await page.locator('#panel').isHidden(),'photo hides panel');
 await page.locator('#show').click();
 assert(await page.locator('#panel').isVisible(),'show controls restores panel');
 await page.locator('[data-k="venttype"][data-v="roof"]').click();
 assert(await page.locator('[data-rail="right"]').isDisabled(),'roof vent rail restriction');
 await page.locator('[data-k="type"][data-v="sunny_side"]').click();
 assert(await page.locator('[data-shelf="right"][data-lvl="0"]').isDisabled(),'sunny wall shelf restriction');
 await page.locator('#reset').click();
 assert.match(await page.locator('#title').innerText(),/8 x 12/);
 assert.equal(await page.locator('#copy').count(),0,'Copy design removed');
 await check(768,1024);
 await page.screenshot({timeout:120000,path:'after-tablet.png'});
 await check(390,844);
 assert.equal(await page.locator('#viewer').evaluate(el=>getComputedStyle(el).position),'sticky');
 await page.screenshot({timeout:120000,path:'after-mobile.png'});
 await page.locator('#size').selectOption('custom');
 await page.locator('#cw').fill('10');
 await page.locator('#cw').press('Tab');
 assert.match(await page.locator('#title').innerText(),/10 x 12/);
 await page.locator('#reset').click();
 await check(1440,900);
 await page.screenshot({timeout:120000,path:'after-desktop.png'});
 assert.deepEqual(errors,[],'no JavaScript exceptions');
 console.log('PASS: desktop, laptop, tablet, mobile; sizes; styles; ventilation; camera views; photo; floor plan; copy button absent; reset. URL:',live||'local');
 await browser.close();if(server)server.close();
}
main().catch(e=>{console.error(e);process.exit(1)});

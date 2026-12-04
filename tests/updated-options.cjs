const {chromium}=require('playwright');
const fs=require('fs'),http=require('http'),assert=require('assert/strict');
async function main(){
 const server=process.env.TEST_URL?null:http.createServer((q,r)=>{r.setHeader('Content-Type','text/html');r.end(fs.readFileSync('index.html'))});
 if(server) await new Promise(r=>server.listen(8082,r));
 const browser=await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.TEST_URL||'http://localhost:8082');await page.waitForFunction(()=>window.__ghReady,{timeout:90000});
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  await page.setViewportSize(viewport);
  await page.locator('#reset').click();
  for(const level of ['0','1']){
   await page.locator(`[data-foldwall="left"][data-lvl="${level}"]`).check();
   assert(await page.locator(`[data-foldwall="left"][data-lvl="${level}"]`).isChecked());
   assert.deepEqual(await page.locator(`[data-shelf="left"][data-lvl="${level}"] option`).evaluateAll(a=>a.map(o=>o.value)),['0','1','1.5','2']);
  }
  assert.deepEqual(await page.evaluate(()=>window.__ghApi.spec.folding_levels.left),[0,1]);
  await page.locator('[data-k="type"][data-v="sunny_side"]').click();
  assert.equal(await page.locator('[data-k="sunny"][data-v="left"]').getAttribute('aria-pressed'),'true');
  for(const wall of ['right','back']) assert(await page.locator(`[data-shelf="${wall}"][data-lvl="0"]`).isDisabled());
  assert(await page.locator('#bdoor').isDisabled());
  assert(!(await page.locator('[data-shelf="left"][data-lvl="0"]').isDisabled()));
  await page.locator('[data-k="sunny"][data-v="right"]').click();
  assert(await page.locator('[data-shelf="left"][data-lvl="0"]').isDisabled());
  assert(!(await page.locator('[data-shelf="right"][data-lvl="0"]').isDisabled()));
  assert.deepEqual(await page.evaluate(()=>window.__ghApi.spec.folding_levels.right),[0,1]);
  await page.locator('[data-k="venttype"][data-v="roof"]').click();
  for(const wall of ['left','right'])assert(await page.locator(`[data-rail="${wall}"]`).isDisabled());
  await page.locator('#tabplan').click();
  assert.match(await page.locator('#plan').textContent(),/Sunny Side/);
  await page.screenshot({path:`updated-sunny-${viewport.width}.png`,fullPage:true,timeout:120000});
  await page.locator('#tab3d').click();
  console.log('PASS updated options',viewport.width,'per-level folding, 2 ft cap, sunny-side reversal, flat/back restrictions, roof/rail rules, floor plan');
 }
 await page.locator('#reset').click();await page.setViewportSize({width:1440,height:900});
 await page.screenshot({path:'updated-desktop.png',timeout:120000});
 assert.deepEqual(errors,[]);
 await browser.close();if(server)server.close();
}
main().catch(e=>{console.error(e);process.exit(1)});

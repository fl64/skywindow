import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const viewer=process.env.SKYWINDOW_URL || 'http://127.0.0.1:8787';

for(const width of [320,1280]) test('Other Earths isolates all systems without steering at '+width,async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const mobile=width===320,height=mobile?568:720;
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,reducedMotion:'reduce'});
  page.setDefaultTimeout(7500);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const press=id=>mobile?page.tap(id):page.click(id);
  await page.clock.setFixedTime(new Date('2026-09-20T22:00Z'));
  await page.route('https://**/*',r=>r.abort());
  await page.addInitScript(()=>localStorage.setItem('skywindow.v1',JSON.stringify({
    lat:52,lng:13,az:175.047,alt:32.991,autoAlt:false,fov:90,windowMode:false,mode:'science',
    lines:'always',milkyWay:true,planets:true,grid:true,satellites:false,city:false,roads:false
  })));
  await page.goto(viewer);
  await page.waitForSelector('#discover:enabled');
  const saved=()=>page.evaluate(()=>localStorage['skywindow.v1']);
  const before=await saved(),heading=await page.textContent('#heading');
  await press('#discover');await press('#worldsTour');
  await page.route('**/data/worlds.json',r=>r.abort(),{times:1});
  await press('#applyTour');
  await page.waitForFunction(()=>document.querySelector('#tourError').textContent.includes('unavailable'));
  assert.ok(await page.isHidden('#tour'));
  await press('#applyTour');
  await page.waitForSelector('#tour');
  assert.ok(await page.isHidden('#nextStar'));
  assert.equal(await page.textContent('#heading'),heading);
  assert.match(await page.innerText('#tourCount'),/^[1-9]\d* in view · \d+ above horizon/);
  if(mobile) await page.touchscreen.tap(width/2,height/2);
  else {
    await page.mouse.move(width/2,height/2);
    assert.match(await page.innerText('#tip'),/TRAPPIST-1 e/);
    await page.mouse.click(width/2,height/2);
  }
  await page.waitForSelector('#worldCard[open]');
  assert.equal(await page.innerText('#worldTitle'),'TRAPPIST-1');
  assert.equal(await page.locator('#worldPlanets section').count(),4);
  await press('#closeWorld');
  // Load a wall across the southern field via the normal Layers action.
  const geometry=[[51.9999,12.997],[51.9999,13.003],[51.9998,13.003],[51.9998,12.997],[51.9999,12.997]]
    .map(([lat,lon])=>({lat,lon}));
  await page.route('https://overpass-api.de/**',r=>r.fulfill({json:{elements:[
    {id:123,tags:{building:'yes',height:'150'},geometry}
  ]}}));
  await press('#skyLayers');await press('[data-layer="city"]');await press('#close');
  await page.waitForFunction(()=>document.querySelector('#tourCount').textContent.startsWith('0 in view'));
  assert.equal(await page.textContent('#heading'),heading);
  await press('#endTour');
  assert.equal(await page.textContent('#heading'),heading);
  const after=JSON.parse(await saved()),previous=JSON.parse(before);
  for(const field of ['az','alt','fov','planets','grid','lines','milkyWay']) assert.equal(after[field],previous[field]);
  assert.deepEqual(errors,[]);
});

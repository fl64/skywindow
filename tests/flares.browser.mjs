import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright');
const viewer=process.env.SKYWINDOW_URL || 'http://127.0.0.1:8787';

for(const width of [320,1280]) test('search, cancel, replay and restore a flare at '+width,async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const mobile=width===320;
  const page=await browser.newPage({viewport:{width,height:mobile?568:720},hasTouch:mobile,
    reducedMotion:mobile?'reduce':'no-preference',timezoneId:'UTC'});
  const press=id=>mobile?page.tap(id):page.click(id);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(18000);
  await page.clock.setFixedTime(new Date('2026-12-27T15:00Z'));
  await page.route('https://**/*',r=>r.abort());
  await page.route('**/data/satellites.json',r=>r.fulfill({path:fileURLToPath(new URL('../data/satellites.json',import.meta.url))}));
  await page.addInitScript(()=>localStorage.setItem('skywindow.v1',JSON.stringify({
    lat:52,lng:13,az:180,alt:45,fov:90,windowMode:false,autoAlt:false,satellites:true,city:false,roads:false
  })));
  await page.goto(viewer);
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('valid orbits'));
  await press('#discover');
  assert.ok(await page.isChecked('#offTour'));
  await press('#flareTour');
  await press('#applyTour');
  await press('#close');
  assert.ok(await page.isHidden('#tour'));
  await press('#discover');
  assert.ok(await page.isChecked('#offTour'));
  await press('#flareTour');await press('#applyTour');
  await page.waitForSelector('#replayFlare');
  assert.equal(await page.innerText('#tourName'),'STARLINK-4339');
  assert.equal(await page.innerText('#clockTime'),'18:58:04 Ⅱ');
  await press('#replayFlare');
  assert.equal(await page.innerText('#replayFlare'),'Pause');
  await press('#replayFlare');
  assert.equal(await page.innerText('#replayFlare'),'Replay');
  await press('#nextStar');
  assert.notEqual(await page.innerText('#tourName'),'STARLINK-4339');
  await press('#endTour');
  await page.waitForFunction(()=>document.querySelector('#clockTime').textContent==='15:00:00');
  assert.equal(await page.getAttribute('#now','aria-pressed'),'true');
  assert.ok(await page.isHidden('#tour'));
  assert.deepEqual(errors,[]);
});

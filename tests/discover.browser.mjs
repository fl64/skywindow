import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const viewer=process.env.SKYWINDOW_URL || 'http://127.0.0.1:8787';

for(const width of [320,1280]) test('Discover, switch tours and leave at '+width,async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const mobile=width===320;
  const page=await browser.newPage({viewport:{width,height:mobile?568:720},hasTouch:mobile,
    reducedMotion:mobile?'reduce':'no-preference'});
  const press=id=>mobile?page.tap(id):page.click(id);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(7500);
  await page.clock.setFixedTime(new Date('2026-03-20T23:00Z'));
  await page.route('https://**/*',r=>r.abort());
  await page.addInitScript(()=>localStorage.setItem('skywindow.v1',JSON.stringify({
    lat:52,lng:13,az:180,alt:45,fov:90,windowMode:false,autoAlt:false,satellites:false,city:false,roads:false
  })));
  await page.goto(viewer);
  await page.waitForSelector('#discover:enabled');
  assert.ok(await page.locator('nav').evaluate(n=>n.scrollWidth<=n.clientWidth));
  if(mobile && await page.locator('body.idle').count()) await page.touchscreen.tap(160,220);
  if(mobile) await press('#discover');
  else await page.press('#discover','Enter');
  await press('#timeTour');
  await page.fill('#lightYear','1990');
  assert.match(await page.innerText('#yearHint'),/around 1990/);
  await press('#applyTour');
  await page.waitForSelector('#arrival span');
  assert.match(await page.innerText('#arrival'),/Denebola.*1990/s);
  assert.match(await page.innerText('#tour'),/Around 1990/);
  assert.match(await page.innerText('#tourCount'),/^1\/11 /);
  assert.ok(await page.locator('#tour').evaluate(el=>el.scrollWidth<=el.clientWidth));
  await press('#nextStar');
  await page.waitForSelector('#arrival span');
  assert.doesNotMatch(await page.innerText('#arrival'),/Denebola/);
  assert.match(await page.innerText('#tourCount'),/^2\/11 /);
  await press('#tourFilter');
  assert.ok(await page.isChecked('#timeTour'));
  await press('#offTour');
  await press('#close');
  assert.ok(await page.isVisible('#tour'));
  await press('#discover');
  await page.fill('#lightYear','2026');
  await press('#applyTour');
  assert.match(await page.innerText('#tourError'),/No clear/);
  assert.equal(await page.innerText('#tourName'),'Around 1990');
  await press('#nearTour');await press('#applyTour');
  assert.equal(await page.innerText('#tourCount'),'1/10 stars');
  if(mobile) {
    for(let i=0;i<10;i++) await press('#nextStar');
    assert.equal(await page.innerText('#tourCount'),'10/10 stars');
  }
  await press('#discover');
  await press('#farTour');await press('#applyTour');
  assert.equal(await page.innerText('#tourName'),'Deep Time');
  await page.waitForSelector('#arrival span');
  assert.match(await page.innerText('#arrival'),/BCE/);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage['skywindow.v1']).az),180);
  assert.ok(!await page.evaluate(()=>localStorage['skywindow.v1'].includes('1990')));
  if(!mobile) {
    await press('#clock');await press('[data-rate="0"]');await press('#close');
    await press('#skyLayers');
    if(await page.isHidden('#cleanSky')) await press('#layers');
    await press('#cleanSky');
    assert.ok(await page.locator('#tour').evaluate(el=>el.hidden));
    await press('#cleanSky');await press('#close');
    assert.ok(await page.isVisible('#tour'));
    await press('#clock');await press('[data-rate="600"]');await press('#close');
    await press('#nextStar');
    await page.waitForSelector('#arrival span');
    assert.match(await page.innerText('#arrival'),/BCE/);
  }
  await press('#sharedSky');
  await page.fill('#otherSkyCode','S4K6-GA2C');
  await press('#connectSky');
  assert.equal(await page.getAttribute('#discover','aria-pressed'),'true');
  assert.ok(await page.isChecked('#ourStar'));
  await press('#applyShared');
  assert.ok(await page.isHidden('#tour'));
  await press('#discover');
  await press('#nearTour');await press('#applyTour');
  assert.equal(await page.getAttribute('#sharedSky','aria-pressed'),'false');
  if(mobile) await press('#endTour');
  else await page.keyboard.press('Escape');
  assert.ok(await page.isHidden('#tour'));
  await page.waitForFunction(()=>document.querySelector('#zoom').getAttribute('aria-valuetext')==='90.0 degrees wide');
  assert.equal(await page.getAttribute('#discover','aria-pressed'),'false');
  await press('#discover');await press('#farTour');await press('#applyTour');
  await press('#discover');await press('#offTour');await press('#applyTour');
  assert.ok(await page.isHidden('#tour'));
  assert.ok(await page.isHidden('#discoverMenu'));
  assert.deepEqual(errors,[]);
});

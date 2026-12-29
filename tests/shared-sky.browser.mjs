import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {skyCode} from '../js/shared-sky.js';
const {chromium}=createRequire(import.meta.url)('playwright');
const viewer=process.env.SKYWINDOW_URL || 'http://127.0.0.1:8787';
const site={lat:52,lng:13,az:180,alt:45,autoAlt:false,fov:90,windowMode:false,satellites:false,lines:'off'};
const code=skyCode({lat:48.9,lng:2.3});

async function open(t,width,setup=false,offline=false) {
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width,height:width===320?568:720},hasTouch:width<800,
    reducedMotion:width<800?'reduce':'no-preference',permissions:['clipboard-read','clipboard-write']});
  page.setDefaultTimeout(9000);
  const calls=[],errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  t.after(()=>assert.deepEqual(errors,[]));
  await page.clock.setFixedTime(new Date('2026-03-20T23:00Z'));
  await page.route('https://**/*',r=>{
    const url=new URL(r.request().url());
    if(url.hostname!=='overpass-api.de') return r.abort();
    const query=url.searchParams.get('data');
    const road=query.includes('highway');
    calls.push(road?'road':'building');
    if(offline) return r.abort();
    const [lat,lon]=query.match(/around:800,([\d.-]+),([\d.-]+)/).slice(1).map(Number);
    const geometry=[[.0002,0],[.0002,.0002],[.0003,.0002],[.0002,0]].map(([x,y])=>({lat:lat+x,lon:lon+y}));
    return r.fulfill({json:{elements:[{id:2,tags:road?{highway:'residential'}:{building:'yes'},geometry}]}});
  });
  if(!setup) await page.addInitScript(site=>{
    if(!localStorage.getItem('skywindow.v1')) localStorage.setItem('skywindow.v1',JSON.stringify(site));
  },site);
  await page.goto(viewer);
  if(!setup) await page.waitForSelector('#sharedSky:enabled');
  return {page,calls};
}

test('the heart works during camera flight',async t=>{
  const {page}=await open(t,1280);
  await page.click('#sharedSky');
  await page.fill('#otherSkyCode',code);
  await page.click('#connectSky');
  await page.waitForSelector('#sharedSky[aria-pressed=true]');
  await page.mouse.move(400,200);
  await page.click('#sharedSky',{timeout:1400});
  assert.ok(await page.isVisible('#ourSky'));
});

test('the same star is gold when shared and subdued when local only',async t=>{
  const {page}=await open(t,1280);
  const [both,local,normal]=await page.evaluate(async site=>{
    const {catalog,sky}=await import('/js/astronomy.js');
    const {presentation,load}=await import('/js/settings.js');
    const {renderer}=await import('/js/renderer.js');
    const {zenith}=await import('/js/shared-sky.js');
    const date=new Date('2026-03-20T23:00Z');
    const view=presentation({...load(),...site,mode:'explore',effects:false,eye:1.5});
    const chart=sky(await catalog(),view,date);
    const star=chart.points.find(p=>p.name==='Arcturus');
    [view.az,view.alt]=star.at;
    const canvas=document.createElement('canvas'),draw=renderer(canvas);
    return [site,{lat:-52,lng:-167},null].map(other=>{
      view.shared=other && {mode:'sky',strength:1,up:zenith(window.Astronomy,other,date)};
      view.captions=[];
      draw.background(view,chart,null,0);
      draw.frame(view,[]);
      return Array.from(canvas.getContext('2d').getImageData(641,360,1,1).data);
    });
  },site);
  assert.ok(both[0]>both[2]+50,JSON.stringify(both));
  assert.ok(local[0]<normal[0]*.5 && local[2]>=local[0],JSON.stringify(local));
});

for(const width of [320,1280]) test('exchange, star, sky and return at '+width,async t=>{
  const {page,calls}=await open(t,width);
  const middle=page.viewportSize().height/2;
  const press=id=>width===320?page.tap(id):page.click(id);
  await page.press('#sharedSky','Enter');
  assert.match(await page.innerText('#sharedDialog'),/Under the same stars/);
  assert.equal(await page.inputValue('#mySkyCode'),skyCode(site));
  assert.ok(await page.locator('#sharedDialog').evaluate(el=>el.clientWidth>=el.scrollWidth));
  await press('#copySky');
  assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),skyCode(site));
  await page.fill('#otherSkyCode','bad');
  await page.press('#otherSkyCode','Enter');
  assert.match(await page.innerText('#sharedError'),/Check/);
  await page.fill('#otherSkyCode',skyCode({lat:-52,lng:-167}));
  await press('#connectSky');
  assert.match(await page.innerText('#sharedError'),/No stars|No clear/);
  await page.fill('#otherSkyCode',code);
  await page.press('#otherSkyCode','Enter');
  await page.waitForSelector('#sharedMoment');
  assert.equal(await page.innerText('#momentStar'),'Arcturus');
  assert.match(await page.innerText('#momentText'),/831 km/);
  if(width>800) await page.waitForSelector('#sharedMoment',{state:'hidden'});
  await page.mouse.move(width/2,middle);
  await page.waitForSelector('#tip');
  assert.match(await page.innerText('#tip'),/Arcturus/);
  await press('#sharedSky');
  assert.match(await page.innerText('#ourTime'),/10 h 15 min/);
  assert.match(await page.innerText('#ourCount'),/above both horizons/);
  await press('#ourSky');
  await page.mouse.move(width/2,middle);
  await page.waitForFunction(()=>document.querySelector('#tip').textContent.includes('Above both horizons'));
  await page.mouse.down();await page.mouse.move(width/2+55,middle);await page.mouse.up();
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage['skywindow.v1']));
  const stored=await saved();
  assert.equal(stored.az,180);
  assert.ok(!JSON.stringify(stored).includes(code));
  await press('#sharedSky');
  assert.equal(await page.getAttribute('#ourSky','aria-pressed'),'true');
  await press('#leaveShared');
  await page.waitForFunction(()=>document.querySelector('#zoom').getAttribute('aria-valuetext')==='90.0 degrees wide');
  assert.equal(await page.getAttribute('#sharedSky','aria-pressed'),'false');
  await press('#sharedSky');
  assert.equal(await page.inputValue('#otherSkyCode'),'');
  await page.keyboard.press('Escape');
  assert.ok(await page.isHidden('#sharedDialog'));
  assert.deepEqual(calls,[]);
});

for(const mode of ['both','off','offline']) test('setup maps '+mode,async t=>{
  const {page,calls}=await open(t,390,true,mode==='offline');
  await page.waitForSelector('#setupFloor');
  await page.touchscreen.tap(110,110);
  await page.touchscreen.tap(110,60);
  for(const id of ['#setupBuildings','#setupRoads']) {
    assert.ok(await page.isChecked(id));
    if(mode==='off') await page.uncheck(id);
  }
  assert.deepEqual(calls,[]);
  await page.tap('#start');
  await page.waitForSelector('#sharedSky:enabled');
  if(mode==='both') await page.waitForFunction(()=>document.querySelector('#area').textContent.includes('Within 700') &&
    document.querySelector('#groundStatus').textContent.includes('Road sections: 1'));
  if(mode==='offline') await page.waitForFunction(()=>document.querySelector('#mapStatus').textContent.includes('unavailable'));
  const expected=mode==='off'?[]:['building','road'];
  assert.deepEqual(calls.sort(),expected);
  await page.reload();await page.waitForSelector('#sharedSky:enabled');
  await page.tap('#skyLayers');
  if(mode==='both') await page.waitForSelector('[data-layer="city"]:checked');
  for(const key of ['city','ground']) assert.equal(await page.isChecked('[data-layer="'+key+'"]'),mode==='both');
  assert.deepEqual(calls.sort(),expected);
});

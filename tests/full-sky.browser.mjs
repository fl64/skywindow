import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {skyCode} from '../js/shared-sky.js';
const {chromium}=createRequire(import.meta.url)('playwright');
const viewer=process.env.SKYWINDOW_URL || 'http://127.0.0.1:8787';

for(const width of [1280,360]) test('full sky and successive measurements at '+width,async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const mobile=width<800;
  const page=await browser.newPage({viewport:{width,height:720},hasTouch:mobile,reducedMotion:'reduce'});
  page.setDefaultTimeout(7500);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const press=id=>mobile?page.tap(id):page.click(id);
  const escape=()=>page.keyboard.press('Escape');
  await page.clock.setFixedTime(new Date('2026-03-20T23:00Z'));
  await page.route('https://**/*',r=>r.abort());
  await page.addInitScript(()=>{
    localStorage['skywindow.v1'] ??= JSON.stringify({lat:52,lng:13,az:180,alt:45,fov:60,
      mode:'science',windowMode:false,autoAlt:false,satellites:false,city:false,ground:true});
  });
  await page.goto(viewer);
  await page.waitForSelector('#find:enabled');
  const find=async name=>{
    await press('#find');await page.fill('#query',name);await press('#results button');
  };
  await find('Hadar');
  assert.ok(await page.isDisabled('#track'));
  await press('#dismiss');
  const toggle='[data-layer="fullSky"]';
  await press('#skyLayers');await page.press(toggle,'Space');
  for(const key of ['city','ground']) assert.ok(await page.isDisabled('[data-layer="'+key+'"]'));
  await press('#toggle-town');
  assert.ok(await page.isChecked('#fullSky'));
  await page.reload();await page.waitForSelector('#find:enabled');
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage['skywindow.v1']));
  const {fullSky,ground,city}=await saved();
  assert.deepEqual([fullSky,ground,city],[true,true,false]);
  await page.addInitScript(()=>{
    const proto=CanvasRenderingContext2D.prototype,stroke=proto.stroke;
    window.arcSegments=0;
    proto.stroke=function(...args){
      if(this.canvas.id==='sky' && this.getLineDash().join()==='4,4') window.arcSegments++;
      return stroke.apply(this,args);
    };
  });
  await press('#layers');await press('#toggle-site');
  for(const [key,alt] of [['End',90],['Home',-90]]) {
    await page.press('#tilt',key);
    assert.equal((await saved()).alt,alt);
  }
  await press('#close');
  await page.mouse.move(width/2,360);
  await page.mouse.wheel(0,-100);
  await page.waitForFunction(()=>JSON.parse(localStorage['skywindow.v1']).fov<60);
  assert.equal((await saved()).alt,-90);
  await page.reload();await page.waitForSelector('#find:enabled');
  assert.match(await page.innerText('#heading'),/Tilt -90°/);
  await press('#home');
  await find('Hadar');await press('#track');
  await page.waitForFunction(()=>window.arcSegments>0);
  assert.match(await page.innerText('#heading'),/Tilt -/);
  await press('#stopTrack');
  const points=await page.evaluate(async()=>{
    const base=document.querySelector('script[type=module]').src;
    const {brightSky,sky}=await import(new URL('astronomy.js',base));
    const {camera}=await import(new URL('projection.js',base));
    const view=JSON.parse(localStorage['skywindow.v1']);
    const chart=sky(await brightSky(),view,new Date(Date.now()));
    const project=camera(view,innerWidth,innerHeight);
    return ['Acrux','Hadar','Alpha Centauri'].map(name=>project(...chart.points.find(p=>p.name===name).at));
  });
  await press('#discover');await press('#startRuler');
  const pick=async i=>mobile?page.touchscreen.tap(...points[i]):page.mouse.click(...points[i]);
  await pick(0);await pick(1);
  await page.waitForFunction(()=>rulerNames.textContent==='Acrux ↔ Hadar');
  const first=await page.innerText('#rulerValues');
  await pick(2);
  await page.waitForFunction(()=>rulerNames.textContent==='Hadar ↔ Alpha Centauri');
  assert.notEqual(await page.innerText('#rulerValues'),first);
  assert.match(await page.innerText('#rulerValues'),/°.*ly/);
  await press('#discover');assert.ok(await page.isChecked('#startRuler'));
  await escape();await escape();
  assert.ok(await page.isHidden('#ruler'));
  await press('#discover');await press('#startRuler');await pick(0);await press('#clearRuler');
  await pick(1);await page.waitForSelector('#detail[open]');await press('#dismiss');
  await press('#discover');await press('#worldsTour');await press('#applyTour');
  await page.waitForFunction(()=>tourCount.textContent.includes('58 total'));
  await escape();assert.ok(await page.isHidden('#tour'));
  await press('#discover');await press('#nearTour');await press('#applyTour');
  await page.waitForSelector('#arrival span');
  assert.match(await page.innerText('#heading'),/Tilt -/);
  await press('#discover');await press('#startRuler');
  if(mobile) await page.touchscreen.tap(width/2,360);
  else await page.mouse.click(width/2,360);
  await page.waitForFunction(()=>rulerValues.textContent.includes('second'));
  await press('#discover');await press('#startRuler');await press('#close');
  assert.ok(await page.isHidden('#ruler') && await page.isVisible('#tour'));
  await escape();
  await press('#sharedSky');await page.fill('#otherSkyCode',skyCode({lat:48.9,lng:2.3}));
  await press('#connectSky');await press('#ourSky');await press('#applyShared');
  await page.waitForSelector('#sharedSky[aria-pressed=true]');await escape();
  await press('#skyLayers');await press(toggle);await press('#close');
  await find('Hadar');assert.ok(await page.isDisabled('#track'));
  assert.deepEqual(errors,[]);
});

// One OMM record from the local Orbit Data snapshot. The live file rotates.
const iss={OBJECT_NAME:'ISS (ZARYA)',OBJECT_ID:'1998-067A',EPOCH:'2026-12-26T16:04:20.616384',
  MEAN_MOTION:15.50007816,ECCENTRICITY:.0006566,INCLINATION:51.6322,RA_OF_ASC_NODE:67.3895,
  ARG_OF_PERICENTER:170.3643,MEAN_ANOMALY:189.7473,NORAD_CAT_ID:25544,BSTAR:.00010664,
  MEAN_MOTION_DOT:.00005637,MEAN_MOTION_DDOT:0};

test('the orbit worker and Track retain a satellite below the horizon',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const page=await browser.newPage({reducedMotion:'reduce'});
  page.setDefaultTimeout(7500);
  await page.clock.setFixedTime(new Date('2026-12-27T02:20:40Z'));
  await page.route('https://**/*',r=>r.abort());
  await page.route('**/data/satellites.json',r=>r.fulfill({json:[iss]}));
  await page.addInitScript(()=>{
    localStorage['skywindow.v1']=JSON.stringify({lat:52,lng:13,mode:'science',fullSky:true,
      windowMode:false,city:false,ground:false,satellites:true,trails:true});
  });
  await page.goto(viewer);
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('1 after filters'));
  await page.click('#find');await page.fill('#query','ISS');await page.click('#results button');
  await page.click('#track');
  await page.waitForSelector('#stopTrack');
  assert.match(await page.innerText('#heading'),/Tilt -/);
  await page.click('#skyLayers');await page.click('[data-layer="fullSky"]');
  await page.waitForSelector('#stopTrack',{state:'hidden'});
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('0 above the horizon'));
});

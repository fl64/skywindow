import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {skyCode,readWindow,windowCode} from '../js/shared-sky.js';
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
  await page.click('#applyShared');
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
  const mine=await page.inputValue('#mySkyCode');
  assert.equal(mine,windowCode(site,site,width/page.viewportSize().height));
  assert.equal(await page.locator('#codeModes').count(),0);
  assert.ok(await page.locator('#mySkyCode').evaluate(input=>{
    const copy=document.querySelector('#copySky').getBoundingClientRect();
    const box=input.getBoundingClientRect();
    return input.scrollWidth<=input.clientWidth && box.height===copy.height && box.top===copy.top &&
      getComputedStyle(input).paddingLeft===getComputedStyle(document.querySelector('#otherSkyCode')).paddingLeft;
  }));
  assert.ok(await page.locator('#sharedDialog').evaluate(el=>el.clientWidth>=el.scrollWidth));
  await press('#copySky');
  assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),mine);
  await page.fill('#otherSkyCode','bad');
  await page.press('#otherSkyCode','Enter');
  assert.match(await page.innerText('#sharedError'),/Check/);
  await page.fill('#otherSkyCode',skyCode({lat:-52,lng:-167}));
  await press('#connectSky');
  await press('#applyShared');
  assert.match(await page.innerText('#sharedMenuError'),/No stars|No clear/);
  await press('#changeCode');
  await page.fill('#otherSkyCode',code);
  await page.press('#otherSkyCode','Enter');
  await press('#applyShared');
  await page.waitForSelector('#sharedMoment');
  assert.equal(await page.innerText('#momentStar'),'Arcturus');
  assert.match(await page.innerText('#momentText'),/831 km/);
  if(width>800) await page.waitForSelector('#sharedMoment',{state:'hidden'});
  await page.mouse.move(width/2,middle);
  await page.waitForSelector('#tip');
  assert.match(await page.innerText('#tip'),/Arcturus/);
  await press('#sharedSky');
  assert.ok(await page.isHidden('#ourWindows'));
  assert.match(await page.innerText('#ourTime'),/10 h 15 min/);
  assert.match(await page.innerText('#ourCount'),/above both horizons/);
  await press('#ourSky');
  await press('#close');
  await press('#sharedSky');
  assert.ok(await page.isChecked('#ourStar'));
  await press('#ourSky');
  await press('#applyShared');
  await page.mouse.move(width/2,middle);
  await page.waitForFunction(()=>document.querySelector('#tip').textContent.includes('Above both horizons'));
  await page.mouse.down();await page.mouse.move(width/2+55,middle);await page.mouse.up();
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage['skywindow.v1']));
  const stored=await saved();
  assert.equal(stored.az,180);
  assert.ok(!JSON.stringify(stored).includes(code));
  await press('#sharedSky');
  assert.ok(await page.isChecked('#ourSky'));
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

test('two observers compare Home, keep gold targets and ignore grey stars',async t=>{
  const {page,calls}=await open(t,1280);
  const {page:phone,calls:mobileCalls}=await open(t,320);
  const read=async p=>{
    await p.click('#sharedSky');
    assert.ok(await p.locator('#sharedDialog').evaluate(el=>el.scrollWidth<=el.clientWidth));
    return p.inputValue('#mySkyCode');
  };
  const remote=await read(phone);
  const local=await read(page);
  assert.notEqual(remote,local);
  assert.equal(readWindow(remote).vertical>readWindow(local).vertical,true);
  await phone.fill('#otherSkyCode',local);
  await phone.click('#connectSky');
  assert.ok(await phone.isHidden('#sharedDialog'));
  assert.ok(await phone.isVisible('#panel #sharedResult'));
  assert.match(await phone.innerText('label:has(#ourWindows)'),/In both views.*both saved Home views/s);
  await phone.tap('#ourWindows');
  assert.equal(await phone.getAttribute('#sharedSky','aria-pressed'),'false');
  await phone.tap('#applyShared');
  await phone.waitForSelector('#sharedSky[aria-pressed=true]');
  await phone.click('#sharedSky');
  assert.ok(await phone.locator('#applyShared').evaluate(button=>
    button.getBoundingClientRect().bottom<=document.querySelector('#panel').getBoundingClientRect().bottom));
  const first=await phone.innerText('#ourName');
  const count=await phone.innerText('#ourCount');
  assert.match(count,/in both views/);
  await page.keyboard.press('Escape');
  await page.click('#layers');
  await page.click('#toggle-site');
  await page.click('#saveView');
  await page.press('#bearing','ArrowRight');
  await page.click('#close');
  assert.equal(await read(page),local);
  await page.fill('#otherSkyCode',remote);
  await page.click('#connectSky');
  assert.ok(await page.isChecked('#ourStar'));
  await page.press('#applyShared','Enter');
  await page.click('#sharedSky');
  await page.click('#ourSky');
  await page.click('#applyShared');
  await page.click('#sharedSky');
  assert.ok(await page.isChecked('#ourSky'));
  await page.click('#ourWindows');
  await page.click('#applyShared');
  await page.waitForSelector('#sharedSky[aria-pressed=true]');
  await page.click('#sharedSky');
  assert.equal(await page.innerText('#ourName'),first);
  assert.equal(await page.innerText('#ourCount'),count);
  await page.click('#leaveShared');
  await page.setViewportSize({width:720,height:920});
  assert.equal(await read(page),local);
  await page.keyboard.press('Escape');
  await page.reload();
  await page.waitForSelector('#sharedSky:enabled');
  assert.equal(await read(page),local);
  assert.equal(await page.inputValue('#otherSkyCode'),'');
  assert.ok(!await page.evaluate(code=>JSON.stringify(localStorage).includes(code),remote));
  assert.deepEqual([...calls,...mobileCalls],[]);
});

test('a grey star has no pointer or touch target and no Science label',async t=>{
  const {page}=await open(t,1280);
  const samples=await page.evaluate(async site=>{
    const {catalog,sky}=await import('/js/astronomy.js');
    const {renderer}=await import('/js/renderer.js');
    const {presentation,load}=await import('/js/settings.js');
    const view={...presentation(load()),...site,science:true,effects:false,eye:1.5};
    const chart=sky(await catalog(),view,new Date('2026-03-20T23:00Z'));
    const star=chart.points.find(p=>p.name==='Arcturus');
    [view.az,view.alt]=star.at;
    const canvas=document.createElement('canvas'),draw=renderer(canvas);
    const ctx=CanvasRenderingContext2D.prototype,original=ctx.fillText;
    const result=[];
    try {
      for(const shared of [null,{mode:'windows',match:()=>false,strength:1},
        {mode:'star',seed:-1,strength:1},{mode:'sky',up:star.v.map(x=>-x),strength:1},
        {mode:'windows',match:()=>true,strength:1},null]) {
        const labels=[];
        ctx.fillText=function(text,...args){labels.push(text);return original.call(this,text,...args);};
        view.shared=shared;
        draw.background(view,chart,null,0);
        draw.frame(view,[]);
        result.push([draw.nearest(640,360,true)?.name,draw.nearest(640,360,false)?.name,labels.includes(star.name)]);
      }
    } finally {ctx.fillText=original;}
    return result;
  },site);
  const visible=['Arcturus','Arcturus',true],hidden=[undefined,undefined,false];
  assert.deepEqual(samples,[visible,hidden,hidden,hidden,visible,visible]);
});

test('opposite windows cancel or finish without moving the observer',async t=>{
  const {page,calls}=await open(t,320);
  const before=await page.innerText('#heading');
  await page.click('#sharedSky');
  const opposite=windowCode(site,{az:0,alt:-45,fov:10},1);
  await page.fill('#otherSkyCode',opposite);
  await page.click('#connectSky');
  await page.click('#ourWindows');
  await page.click('#applyShared');
  await page.waitForSelector('#applyShared:disabled');
  await page.keyboard.press('Escape');
  assert.ok(await page.isHidden('#panel'));
  await page.tap('#sharedSky');
  assert.ok(await page.isEnabled('#applyShared'));
  assert.ok(await page.isChecked('#ourStar'));
  await page.click('#changeCode');
  await page.fill('#otherSkyCode','bad');
  await page.click('#connectSky');
  assert.match(await page.innerText('#sharedError'),/Check/);
  await page.fill('#otherSkyCode',opposite);
  await page.click('#connectSky');
  await page.click('#ourWindows');
  await page.click('#applyShared');
  await page.waitForSelector('#sharedMenuError:text("No match")');
  await page.tap('#close');
  assert.equal(await page.innerText('#heading'),before);
  assert.equal(await page.getAttribute('#sharedSky','aria-pressed'),'false');
  await page.tap('#sharedSky');
  await page.tap('#ourSky');
  await page.tap('#applyShared');
  await page.waitForSelector('#sharedSky[aria-pressed=true]');
  assert.deepEqual(calls,[]);
});

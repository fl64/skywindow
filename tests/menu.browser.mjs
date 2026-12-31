import {existsSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright');

// Serve the working tree in an isolated browser. Never contact map providers.
const origin='http://localhost';
async function open(browser,width,height) {
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,reducedMotion:'reduce'});
  page.setDefaultTimeout(4000);
  const errors=[],external=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin) {external.push(url.hostname);return route.abort();}
    if(url.pathname==='/data/star-catalog.json') return route.fulfill({status:204});
    if(url.pathname==='/data/satellites.json') return route.abort();
    const file=fileURLToPath(new URL('..'+url.pathname,import.meta.url));
    return existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404});
  });
  await page.addInitScript(()=>{
    if(!localStorage.getItem('skywindow.v1')) localStorage.setItem('skywindow.v1',JSON.stringify({
      lat:52,lng:13,mode:'ambient',effects:false,fullCatalog:false,galaxies:true,blackHoles:true,satellites:false,roads:false
    }));
  });
  await page.goto(origin+'/index.html');
  await page.waitForSelector('#find:enabled');
  return {page,errors,external};
}

function inPanel(page,selector) {
  return page.locator(selector).evaluate(node=>{
    const bounds=node.getBoundingClientRect(),panel=document.querySelector('#panel');
    const top=node.closest('.title')?panel:panel.querySelector('.title');
    return bounds.height>0 && bounds.top>=(top===panel?top.getBoundingClientRect().top:top.getBoundingClientRect().bottom)-1 &&
      bounds.bottom<=panel.getBoundingClientRect().bottom+1 && panel.scrollWidth<=panel.clientWidth;
  });
}

test('observation settings',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  for(const [width,height] of [[320,568],[360,640],[390,844],[844,390],[1366,768],[1440,900]]) {
    await t.test(`${width}x${height}`,async t=>{
      const {page,errors,external}=await open(browser,width,height);
      t.after(()=>page.close());
      const activate=selector=>width<900?page.tap(selector):page.click(selector);
      const scroll=()=>page.locator('#panel').evaluate(panel=>panel.scrollTop);
      await activate('#layers');
      const topics=['site','visual','stars'];
      assert.deepEqual(await page.locator('#menu button:visible').evaluateAll(nodes=>nodes.map(n=>n.dataset.topic)),topics);
      const focused=()=>page.evaluate(()=>document.activeElement.id);
      for(const id of topics) {
        const selector='#toggle-'+id;
        assert.ok(await inPanel(page,selector),selector);
        const before=await scroll();
        await page.focus(selector);
        await page.keyboard.press('Enter');
        assert.equal(await page.locator('#panel section:visible').count(),1);
        assert.ok(await page.isVisible('#'+id));
        assert.ok(await inPanel(page,'#back') && await inPanel(page,'#close'));
        assert.equal(await focused(),'back');
        if(id==='stars') {
          assert.match(await page.innerText('#cleanHint'),/Clean sky/);
          assert.ok(await page.isChecked('#galaxies'));
        }
        await activate('#back');
        assert.equal(await focused(),'toggle-'+id);
        assert.ok(Math.abs(await scroll()-before)<=1);
      }
      await activate('#close');
      await activate('#skyLayers');
      await activate('[data-layer="showStars"]');
      await activate('#open-showStars');
      assert.ok(await page.isDisabled('#fullCatalog'));
      await activate('#back');
      assert.equal(await focused(),'open-showStars');
      await activate('[data-layer="planets"]');
      await activate('#toggle-town');
      assert.ok(await page.isHidden('#roads'));
      await activate('#town summary');
      assert.ok(!await page.isChecked('#roads'));
      await activate('#back');
      assert.equal(await focused(),'toggle-town');
      assert.deepEqual(external,[]);
      await activate('#close');
      await page.reload();
      await page.waitForSelector('#find:enabled');
      await activate('#skyLayers');
      assert.equal(await page.innerText('#cleanSky'),'Restore overlays');
      await activate('#cleanSky');
      assert.equal(await page.innerText('#cleanSky'),'Clean sky');
      assert.ok(!await page.isChecked('#showStars') && !await page.isChecked('#planets'));
      assert.ok(await page.isChecked('#blackHoles'));
      assert.ok(await page.isHidden('#cleanHint'));
      await activate('#toggle-orbits');
      assert.equal(await page.innerText('#status'),'Satellites hidden');
      await activate('#back');
      assert.equal(await focused(),'toggle-orbits');
      await activate('[data-layer="satellites"]');
      await page.waitForFunction(()=>document.querySelector('#status').textContent==='Orbit update failed.');
      const buildings='[data-layer="city"]';
      await page.locator(buildings).scrollIntoViewIfNeeded();
      const position=await page.locator(buildings).boundingBox();
      await activate(buildings);
      await page.waitForFunction(()=>document.querySelector('#mapStatus').textContent==='No building data. Showing the default horizon.');
      assert.deepEqual(external,['overpass-api.de']);
      assert.deepEqual(await page.locator(buildings).boundingBox(),position);
      await page.keyboard.press('Escape');
      assert.equal(await focused(),'skyLayers');
      await activate('#clock');
      assert.ok(await page.isVisible('#hours'));
      await page.keyboard.press('Escape');
      assert.equal(await focused(),'clock');
      assert.deepEqual(errors,[]);
    });
  }
});

test('search dismissal, return and layer recovery',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  for(const width of [1280,360]) {
    const {page,errors,external}=await open(browser,width,720);
    const activate=id=>width===360?page.tap(id):page.click(id);
    const outside=()=>width===360?page.touchscreen.tap(6,80):page.mouse.click(6,80);
    await page.clock.setFixedTime(new Date('2026-03-20T23:00Z'));
    await activate('#skyLayers');
    await activate('[data-layer="showStars"]');
    await activate('#close');
    await activate('#find');
    await page.fill('#query','Regulus');
    if(width===1280) {
      await page.mouse.move(6,80);await page.mouse.down();
      await page.mouse.move(80,80);await page.mouse.up();
      assert.ok(await page.isVisible('#search'));
    }
    await outside();
    assert.ok(await page.isHidden('#search') && await page.isHidden('#detail'));
    await activate('#find');
    assert.equal(await page.inputValue('#query'),'Regulus');
    await activate('#results button');
    assert.equal(await page.innerText('#reveal'),'Show stars');
    await activate('#reveal');
    assert.ok(await page.isEnabled('#center'));
    await activate('#backResults');
    assert.equal(await page.inputValue('#query'),'Regulus');
    assert.ok(await page.isVisible('#results button:focus'));
    await activate('#results button');
    await outside();
    assert.ok(await page.isHidden('#detail') && await page.isHidden('#stopTrack'));
    await activate('#find');
    await page.keyboard.press('Escape');
    assert.ok(await page.isHidden('#search'));
    assert.deepEqual(errors,[]);
    assert.deepEqual(external,[]);
    await page.close();
  }
});

test('Home stores the chosen camera independently of subsequent zoom',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  for(const [width,height] of [[320,568],[1280,720]]) {
    const {page,errors,external}=await open(browser,width,height);
    const saved=()=>page.evaluate(()=>JSON.parse(localStorage['skywindow.v1']));
    await page.mouse.move(110,220);
    await page.mouse.down();
    await page.mouse.move(70,260);
    await page.mouse.up();
    await page.click('#layers');
    await page.click('#toggle-site');
    assert.ok(await inPanel(page,'#saveView'));
    const original=(await saved()).home;
    const compass=await page.locator('#bearing svg').boundingBox();
    const cx=compass.x+compass.width/2,cy=compass.y+compass.height/2;
    if(width===320) await page.touchscreen.tap(cx+30,cy);
    else {
      await page.mouse.move(cx,cy-30);
      await page.mouse.down();
      await page.mouse.move(cx+30,cy);
      await page.mouse.up();
    }
    assert.ok(Math.abs((await saved()).az-90)<3);
    await page.press('#bearing','End');
    await page.press('#bearing','ArrowRight');
    assert.equal((await saved()).az,0);
    await page.press('#bearing','Shift+ArrowLeft');
    await page.press('#tilt','Home');
    assert.equal((await saved()).alt,-85);
    assert.deepEqual((await saved()).home,original);
    assert.ok(await page.isVisible('#site'));
    const sector=()=>page.getAttribute('#viewSector','d');
    const before=await sector();
    await page.press('#zoom','Home');
    assert.notEqual(await sector(),before);
    assert.equal(await page.innerText('#viewAngle'),'125.0°');
    await page.click('#saveView');
    const {home}=await saved();
    assert.equal(home.fov,125);
    assert.notEqual(home.az,0);
    assert.equal(home.autoAlt,false);
    await page.press('#zoom','End');
    assert.equal(await page.innerText('#viewAngle'),'5.0°');
    const zoomed=(await saved()).fov;
    assert.equal(zoomed.toFixed(1),'5.0');
    await page.reload();
    await page.waitForSelector('#find:enabled');
    assert.equal((await saved()).fov,zoomed);
    await page.click('#home');
    const restored=await saved();
    for(const key of ['az','alt','fov']) assert.equal(restored[key],home[key]);
    assert.deepEqual(errors,[]);
    assert.deepEqual(external,[]);
    await page.close();
  }
});

test('dock switches layers and modes without moving the observer',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  for(const [width,height] of [[320,568],[844,390],[1280,720]]) {
    const {page,errors,external}=await open(browser,width,height);
    const activate=id=>width<900?page.tap(id):page.click(id);
    const saved=()=>page.evaluate(()=>JSON.parse(localStorage['skywindow.v1']));
    await activate('#clock');
    await activate('[data-rate="0"]');
    await activate('#close');
    const time=await page.innerText('#clock');
    const science=()=>page.getAttribute('#mode','aria-pressed');
    assert.ok(await page.locator('nav').evaluate(nav=>nav.scrollWidth<=nav.clientWidth &&
      [...nav.querySelectorAll('button:not([hidden])')].every(b=>b.offsetWidth>=44 && b.offsetHeight>=44)));
    assert.ok(await page.locator('#discover + #skyLayers + #mode + #now').isVisible());
    await activate('#skyLayers');
    const lines='#layerList #lines';
    assert.equal(await page.locator('#layerList input').count(),17);
    await page.selectOption(lines,'always');
    assert.equal(await page.inputValue(lines),'always');
    const before=await saved();
    assert.equal(before.lines,'always');
    assert.equal(before.cleanSky,false);
    await activate('#close');
    await activate('#mode');await activate('#scienceMode');await activate('#close');
    assert.equal(await science(),'true');
    await activate('#skyLayers');
    await activate('#cleanSky');
    assert.equal(await page.innerText('#cleanSky'),'Restore overlays');
    await activate('#cleanSky');
    assert.equal(await science(),'true');
    await activate('#close');
    const after=await saved();
    for(const key of ['az','alt','fov','lines','galaxies','blackHoles','home']) assert.deepEqual(after[key],before[key]);
    assert.equal(await page.innerText('#clock'),time);
    await activate('#mode');await activate('#scienceMode');await activate('#close');
    assert.equal(await science(),'false');
    await page.press('#skyLayers','Enter');
    await page.selectOption(lines,'hover');
    assert.equal(await page.inputValue(lines),'hover');
    await activate('[data-layer="showStars"]');
    await activate('[data-layer="grid"]');
    assert.ok(await page.isVisible('#layerList'));
    await page.keyboard.press('Escape');
    assert.ok(await page.isHidden('#layerList'));
    assert.equal(await page.evaluate(()=>document.activeElement.id),'skyLayers');
    await page.reload();
    await page.waitForSelector('#find:enabled');
    await activate('#skyLayers');
    assert.equal(await page.inputValue('#lines'),'hover');
    assert.ok(!await page.isChecked('#showStars') && await page.isChecked('#grid'));
    await page.selectOption('#lines','off');
    await activate('#close');
    await activate('#skyLayers');
    assert.equal(await page.inputValue(lines),'off');
    assert.deepEqual(external,[]);
    assert.deepEqual(errors,[]);
    await page.close();
  }
});

test('Deep Space remembers layers, isolates failures and links to credits',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  for(const width of [320,1280]) {
    const {page,errors}=await open(browser,width,720);
    const master='[data-layer="deepSpace"]';
    await page.route('**/data/magnetars.json',route=>route.abort());
    await page.click('#skyLayers');
    await page.press('#deepToggle','Enter');
    await page.click('[data-layer="magnetars"]');
    await page.waitForSelector('#magnetarsState:text("Unavailable")');
    await page.click('[data-layer="quasars"]');
    await page.waitForSelector('#quasarsState:text("820 sources")');
    assert.ok(await page.isChecked(master));
    await page.reload();
    await page.waitForSelector('#find:enabled');
    await page.click('#skyLayers');
    assert.ok(await page.isChecked(master));
    await page.click(master);
    await page.reload();
    await page.waitForSelector('#find:enabled');
    await page.click('#skyLayers');
    assert.ok(!await page.isChecked(master));
    await page.press(master,'Space');
    await page.click('#deepToggle');
    await page.waitForSelector('#quasarsState:text("820 sources")');
    assert.ok(!await page.isChecked('[data-layer="remnants"]'));
    await page.click('#close');
    await page.click('#layers');
    assert.ok(await inPanel(page,'#about'));
    await page.context().route(origin+'/sources.html',route=>route.fulfill({
      path:fileURLToPath(new URL('../sources.html',import.meta.url))
    }));
    const [about]=await Promise.all([page.context().waitForEvent('page'),page.press('#about','Enter')]);
    await about.waitForSelector('a:text("fl64")');
    assert.match(await about.innerText('main'),/Fermi LAT/);
    await about.close();
    assert.deepEqual(errors,[]);
    await page.close();
  }
});

test('observer dot stays level with the dock and clears narrow screens',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const {page,errors}=await open(browser,1280,720);
  await page.route('https://overpass-api.de/**',route=>{
    const geometry=[[51.9999,12.9999],[52.0001,12.9999],[52.0001,13.0001],
      [51.9999,13.0001],[51.9999,12.9999]].map(([lat,lon])=>({lat,lon}));
    return route.fulfill({json:{elements:[{id:1,tags:{building:'yes'},geometry}]}});
  });
  await page.click('#skyLayers');await page.click('#cleanSky');await page.click('#toggle-town');
  await page.click('#buildingOptions summary');
  await page.click('#fetchCity');
  await page.waitForSelector('#ownStatus:text("teal outline")',{state:'attached'});
  await page.check('#own');
  await page.uncheck('#own');
  await page.click('#close');
  for(const width of [1280,360,1024]) {
    await page.setViewportSize({width,height:720});
    await page.waitForFunction(()=>{
      const dock=document.querySelector('nav.bar').getBoundingClientRect();
      const plan=document.querySelector('#viewPlan');
      if(!plan) return false;
      const rect=plan.getBoundingClientRect();
      const aligned=dock.left>=102?Math.abs(rect.top+rect.height/2-dock.top-dock.height/2)<1:rect.bottom<=dock.top;
      const data=plan.getContext('2d').getImageData(0,0,plan.width,plan.height).data;
      // The test footprint crosses the horizontal axis east of the observer.
      const east=4*(plan.width*plan.height/2+Math.round(plan.width*.71));
      return aligned && rect.left>=0 && rect.bottom<=innerHeight && data[east+1]>100;
    },null,{timeout:4000});
  }
  assert.deepEqual(errors,[]);
});

test('the dock plan follows paused controls without map data',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const {page,errors,external}=await open(browser,1280,720);
  const plan=page.locator('#viewPlan');
  const sectors=()=>plan.evaluate(el=>{
    const data=el.getContext('2d').getImageData(0,0,el.width,el.height).data;
    let gold=0,mint=0;
    for(let i=0;i<data.length;i+=4) {
      if(data[i]>210 && data[i+1]>165 && data[i+2]<155) gold++;
      if(data[i]<155 && data[i+1]>214 && data[i+2]>180) mint++;
    }
    return gold>5 && mint>5;
  });
  assert.equal(await plan.count(),1);
  assert.ok(await sectors());
  await page.click('#clock');await page.click('[data-rate="0"]');await page.click('#close');
  await page.click('#skyLayers');await page.click('[data-layer="fullSky"]');await page.click('#close');
  assert.ok(await sectors());
  await page.mouse.move(200,100);
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('nav.bar')).opacity==='0',null,{timeout:5500});
  assert.equal(await plan.evaluate(el=>getComputedStyle(el).opacity),'0');
  await page.mouse.move(420,705);
  assert.equal(await plan.evaluate(el=>getComputedStyle(el).opacity),'1');
  await page.setViewportSize({width:360,height:720});
  await page.click('#skyLayers');await page.click('#cleanSky');await page.click('#close');
  await page.click('#discover');await page.click('#nearTour');await page.click('#applyTour');
  await page.click('#discover');await page.click('#startRuler');
  await page.waitForSelector('#ruler');
  const box=await plan.boundingBox();
  for(const id of ['#tour','#ruler','nav.bar']) assert.ok(box.y+box.height<=(await page.locator(id).boundingBox()).y);
  assert.ok(await sectors());
  assert.deepEqual(errors,[]);
  assert.ok(!external.includes('overpass-api.de'));
});

test('bright sky renders before extended stars arrive',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const {page,errors}=await open(browser,1280,720);
  let release;
  const gate=new Promise(resolve=>release=resolve);
  await page.route('**/data/hyg.json',async route=>{
    await gate;
    return route.fallback();
  });
  await page.reload();
  await page.waitForSelector('#skyLoading',{state:'hidden'});
  assert.ok(await page.isDisabled('#find'));
  assert.ok(await page.locator('#sky').evaluate(canvas=>{
    const pixels=canvas.getContext('2d').getImageData(0,0,1280,300).data;
    return pixels.some((channel,i)=>i%4===0 && channel>150);
  }));
  release();
  await page.waitForSelector('#find:enabled');
  assert.deepEqual(errors,[]);
});

test('Science menu saves fields and the idle clock respects the dock area',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const {page,errors}=await open(browser,1280,720);
  await page.press('#mode','Enter');
  assert.ok(!await page.isChecked('#scienceMode'));
  await page.check('#scienceMode');
  await page.click('#infoGroups details:has(#skyFields) > summary');
  await page.check('#skyDistance');
  await page.click('#skyFields details:last-of-type summary');
  await page.check('#gammaLabel');
  await page.mouse.move(240,150);
  await page.waitForTimeout(3800);
  assert.ok(await page.isVisible('#information'));
  assert.ok(!await page.locator('body.idle').count());
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'mode');
  await page.mouse.move(40,700);
  await page.waitForTimeout(3800);
  assert.ok(!await page.locator('body.idle').count());
  await page.mouse.move(200,100);
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('nav.bar')).opacity==='0' &&
    getComputedStyle(document.querySelector('#quietTime')).opacity==='1',null,{timeout:5500});
  assert.equal(await page.locator('#quietTime').evaluate(el=>getComputedStyle(el).opacity==='1' &&
    el.textContent===document.querySelector('#clockTime').textContent),true);
  await page.mouse.move(420,705);
  assert.ok(!await page.locator('body.idle').count());
  await page.reload();
  await page.waitForSelector('#find:enabled');
  await page.click('#mode');
  for(const field of ['scienceMode','skyDistance','gammaLabel']) assert.ok(await page.isChecked('#'+field));
  assert.deepEqual(errors,[]);
});

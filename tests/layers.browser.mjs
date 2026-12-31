import {existsSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright');

test('surroundings share loaded layers with Settings and recover from failed requests',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  for(const width of [360,1280]) {
    const page=await browser.newPage({viewport:{width,height:720},hasTouch:width<800});
    page.setDefaultTimeout(5000);
    const calls=[];
    await page.route('**/*',async r=>{
      const u=new URL(r.request().url());
      if(u.host==='localhost') {
        if(u.pathname==='/data/star-catalog.json') return r.fulfill({status:204});
        const file=fileURLToPath(new URL('..'+u.pathname,import.meta.url));
        return existsSync(file)?r.fulfill({path:file}):r.fulfill({status:404});
      }
      if(u.host!=='overpass-api.de') return r.abort();
      const road=u.searchParams.get('data').includes('highway');
      calls.push(road?'ground':'city');
      if(calls.length===1) return r.abort();
      const geometry=[[52.0001,13],[52.0002,13],[52.0002,13.0001],[52.0001,13]].map(([lat,lon])=>({lat,lon}));
      await r.fulfill({json:{elements:[{id:1,tags:road?{highway:'residential'}:{building:'yes'},geometry}]}});
    });
    await page.addInitScript(()=>localStorage.setItem('skywindow.v1',JSON.stringify({lat:52,lng:13,ground:true})));
    await page.goto('http://localhost/index.html');
    await page.waitForSelector('#find:enabled');
    const activate=id=>width===360?page.tap(id):page.click(id);
    for(const pressed of ['true','false']) {
      await activate('#mode');await activate('#scienceMode');await activate('#close');
      assert.equal(await page.getAttribute('#mode','aria-pressed'),pressed);
      assert.ok(await page.isHidden('#notice'));
    }
    await activate('#skyLayers');
    const city='[data-layer="city"]',ground='[data-layer="ground"]';
    assert.deepEqual(calls,[]);
    assert.ok(!await page.isChecked(ground));
    await activate(city);
    await page.waitForFunction(()=>document.querySelector('#cityState').textContent.includes('No building data'));
    assert.ok(!await page.isChecked(city));
    await activate(city);
    await page.waitForFunction(()=>!document.querySelector('#cityState').textContent);
    await activate(ground);
    await page.waitForFunction(()=>!document.querySelector('#groundState').textContent);
    await page.keyboard.press('Escape');
    await activate('#skyLayers');await activate('#toggle-town');
    for(const id of ['#city','#ground']) assert.ok(await page.isChecked(id));
    await activate('#back');
    for(const id of [city,ground]) await activate(id);
    await activate('#close');await activate('#skyLayers');
    for(const id of [city,ground]) {
      assert.ok(!await page.isChecked(id));
      await page.press(id,'Space');
      assert.ok(await page.isChecked(id));
    }
    assert.deepEqual(calls,['city','city','ground']);
    await page.close();
  }
});

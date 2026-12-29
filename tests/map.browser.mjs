import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import test from 'node:test';
const {chromium}=createRequire(import.meta.url)('playwright');
const viewer=process.env.SKYWINDOW_URL || 'http://127.0.0.1:8787';

test('place search navigates without saving the observer',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  for(const width of [1280,360]) {
    const page=await browser.newPage({viewport:{width,height:720},hasTouch:width<800});
    page.setDefaultTimeout(5000);
    const errors=[],queries=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://**/*',async route=>{
      const url=new URL(route.request().url());
      if(url.hostname!=='nominatim.openstreetmap.org') return route.abort();
      const query=url.searchParams.get('q');
      queries.push(query);
      if(query==='offline') return route.abort();
      if(query==='late') await new Promise(resolve=>setTimeout(resolve,300));
      return route.fulfill({json:query==='empty'?[]:[
        {display_name:'Berlin',lat:'52.52',lon:'13.4',place_rank:16},
        {display_name:'Berlin <Station>',lat:'52.525',lon:'13.369',place_rank:30}
      ]});
    });
    await page.addInitScript(()=>localStorage.setItem('skywindow.v1',JSON.stringify({lat:52,lng:13,az:180,satellites:false})));
    await page.goto(viewer);
    await page.waitForSelector('#find:enabled');
    for(const id of ['layers','toggle-site','setPlace']) await page.click('#'+id);
    const search=async query=>{await page.fill('#place',query);await page.press('#place','Enter');};
    await search('91, 13');
    assert.match(await page.innerText('#placeStatus'),/latitude/);
    await search('52.525, 13.369');
    assert.equal(await page.locator('#places button').count(),1);
    await page.fill('#place','Berlin');
    assert.deepEqual(queries,[]);
    await page.press('#place','Enter');
    await page.waitForSelector('#places button');
    assert.equal(await page.locator('#places button').last().innerText(),'Berlin <Station>');
    await search('Berlin');
    assert.deepEqual(queries,['Berlin']);
    const station=page.locator('#places button').last();
    if(width<800) await station.tap();else await station.press('Enter');
    assert.ok(await page.isDisabled('#start'));
    const pin=await page.locator('#map .leaflet-overlay-pane path').boundingBox();
    const x=pin.x+pin.width/2,y=pin.y+pin.height/2;
    assert.ok(await page.evaluate(([x,y])=>!!document.elementFromPoint(x,y).closest('#map'),[x,y]));
    await page.mouse.click(x,y);
    assert.match(await page.innerText('#step'),/02/);
    await page.mouse.click(x,y-50);
    assert.ok(await page.isEnabled('#start'));
    if(width===1280) {
      for(const [query,message] of [['empty','No matches'],['offline','unavailable'],['late','Searching']]) {
        await page.waitForTimeout(1150);
        await search(query);
        await page.waitForFunction(text=>document.querySelector('#placeStatus').textContent.includes(text),message);
      }
      await page.fill('#place','changed');
      await page.waitForTimeout(400);
      assert.equal(await page.locator('#places button').count(),0);
      await page.click('#cancel');
    } else await page.tap('#start');
    const saved=await page.evaluate(()=>JSON.parse(localStorage['skywindow.v1']));
    if(width===1280) assert.deepEqual([saved.lat,saved.lng,saved.az],[52,13,180]);
    else assert.ok(Math.abs(saved.lat-52.525)<.0001 && Math.abs(saved.lng-13.369)<.0001);
    assert.deepEqual(errors,[]);
    await page.close();
  }
});

test('map floor is a draft until View sky and preserves an unchanged exact height',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  for(const [width,height] of [[320,568],[568,320],[390,844],[1280,720]]) {
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<800});
    page.setDefaultTimeout(7500);
    await page.route('https://**/*',r=>r.abort());
    await page.goto(viewer);
    await page.waitForSelector('#setupFloor');
    const activate=id=>width<800?page.tap(id):page.click(id);
    const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('skywindow.v1')));
    const inside=id=>page.locator(id).evaluate(el=>{
      const r=el.getBoundingClientRect(),panel=el.closest('article'),b=panel.getBoundingClientRect();
      return r.top>=b.top && r.bottom<=b.bottom && panel.scrollWidth<=panel.clientWidth;
    });
    assert.ok(await inside('#setupFloor'),String(width));
    assert.equal(await page.inputValue('#setupFloor'),'1');
    assert.ok(await page.isDisabled('#floorDown'));
    await activate('#floorUp');
    assert.equal(await page.inputValue('#setupFloor'),'2');
    await page.fill('#setupFloor','5');
    assert.match(await page.textContent('#setupEye'),/13\.5 m/);
    const choosePoint=(x,y)=>width<800?page.touchscreen.tap(x,y):page.mouse.click(x,y);
    await choosePoint(100,115);
    await activate('#reset');
    assert.ok(await page.isHidden('.observerPin'));
    assert.equal(await page.inputValue('#setupFloor'),'5');
    await choosePoint(130,115);
    assert.ok(await page.isDisabled('#start'));
    await choosePoint(130,70);
    assert.ok(await page.isEnabled('#start'));
    await activate('#reset');
    await choosePoint(100,115);
    assert.ok(await page.isDisabled('#start'));
    await choosePoint(100,70);
    const heading=await page.textContent('#step');
    if(width===1280) {
      await page.mouse.move(100,115);
      await page.mouse.down();
      await page.mouse.move(180,135,{steps:10});
      await page.mouse.up();
      const pin=await page.locator('.observerPin').boundingBox();
      assert.ok(Math.abs(pin.x+pin.width/2-180)<3);
      assert.equal(await page.textContent('#step'),heading);
    }
    assert.ok(await page.isEnabled('#start'));
    assert.ok(await inside('#start'),String(width));
    for(const bad of ['','0','1.5','151']) {
      await page.fill('#setupFloor',bad);
      assert.ok(await page.isDisabled('#start'));
    }
    await page.fill('#setupFloor','150');
    assert.ok(await page.isDisabled('#floorUp'));
    await page.fill('#setupFloor','5');
    await activate('#start');
    assert.equal((await saved()).floor,5);
    await page.reload();
    await page.waitForSelector('#find:enabled');
    await activate('#layers');await activate('#toggle-site');
    assert.equal(await page.inputValue('#floor'),'5');
    await page.locator('#eyeHeight').evaluate(el=>el.closest('details').querySelector('summary').click());
    await page.fill('#eyeHeight','17.4');
    await page.press('#eyeHeight','Tab');
    await activate('#setPlace');
    assert.equal(await page.textContent('#setupEye'),'17.4 m');
    await activate('#floorDown');
    await activate('#cancel');
    assert.equal((await saved()).floor,5);
    assert.equal((await saved()).eyeHeight,17.4);
    await activate('#layers');await activate('#toggle-site');await activate('#setPlace');
    assert.equal(await page.inputValue('#setupFloor'),'5');
    await activate('#floorUp');await activate('#floorDown');await activate('#start');
    assert.equal((await saved()).eyeHeight,17.4);
    await activate('#layers');await activate('#toggle-site');await activate('#setPlace');
    await activate('#floorDown');await activate('#start');
    assert.equal((await saved()).floor,4);
    assert.equal((await saved()).eyeHeight,0);
    await page.close();
  }
});

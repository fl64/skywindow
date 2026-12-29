import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright');

test('search resolves Cyrillic cities and handles streets without sending coordinates',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  for(const [width,height] of [[599,655],[360,640],[1280,720]]) {
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<800});
    page.setDefaultTimeout(7500);
    const queries=[],errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',async r=>{
      const u=new URL(r.request().url());
      if(u.hostname==='skywindow.github.io') return r.fulfill({path:fileURLToPath(new URL('..'+u.pathname,import.meta.url))});
      if(u.hostname!=='photon.komoot.io') return r.abort();
      const q=u.searchParams.get('q');
      queries.push(q);
      if(q==='offline') return r.abort();
      if(q==='slow') await new Promise(resolve=>setTimeout(resolve,300));
      const feature={properties:{name:'Broadway',district:'Manhattan',city:'New York'},geometry:{coordinates:[-74,40.71]}};
      return r.fulfill({json:{features:[feature,feature]}});
    });
    await page.goto('https://skywindow.github.io/index.html');
    const search=async q=>{await page.fill('#place',q);await page.press('#place','Enter');};
    const results=page.locator('#places button');
    await search('91, 13');
    assert.match(await page.innerText('#placeStatus'),/latitude/);
    await search('52, 13');
    assert.equal(await results.count(),1);
    for(const q of ['НьюЙорк','Нью-Йорк','Нью Йорк','New York']) {
      await search(q);
      await results.first().waitFor();
      assert.equal(await results.first().innerText(),'New York City, United States');
    }
    await page.fill('#place','Broadway, New York');
    assert.deepEqual(queries,[]);
    await page.click('#placeSearch button');
    await results.first().waitFor();
    assert.equal(await results.count(),1);
    assert.match(await results.first().innerText(),/Manhattan/);
    await Promise.all([page.waitForRequest(r=>r.url().includes('q=slow')),search('slow')]);
    await search('Москва');
    await page.waitForTimeout(400);
    assert.match(await results.first().innerText(),/Moscow/);
    await search('offline');
    await page.waitForFunction(()=>document.querySelector('#placeStatus').textContent.includes('unavailable'));
    await search('НьюЙорк');
    if(width<800) await results.first().tap();else await results.first().press('Enter');
    const pin=await page.locator('#map .leaflet-overlay-pane path').boundingBox();
    const x=pin.x+pin.width/2,y=pin.y+pin.height/2;
    assert.ok(await page.evaluate(([x,y])=>!!document.elementFromPoint(x,y).closest('#map'),[x,y]));
    assert.ok(await page.isDisabled('#start'));
    await page.mouse.click(x,y);
    await page.mouse.click(x,y-50);
    assert.ok(await page.isEnabled('#start'));
    assert.deepEqual(queries,['Broadway, New York','slow','offline']);
    assert.deepEqual(errors,[]);
    await page.close();
  }
});

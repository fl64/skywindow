import {existsSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright');

test('preview keeps the star, separate search still opens the constellation',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  for(const [width,lines,cleanSky] of [[1280,'hover',false],[360,'always',false],[320,'off',false],[360,'hover',true]]) {
    const page=await browser.newPage({viewport:{width,height:720},hasTouch:width<800});
    page.setDefaultTimeout(7500);
    await page.route('**/*',r=>{
      const url=new URL(r.request().url());
      if(url.host!=='localhost' || url.pathname.includes('satellites.json')) return r.abort();
      if(url.pathname==='/data/star-catalog.json') return r.fulfill({status:204});
      const file=fileURLToPath(new URL('..'+url.pathname,import.meta.url));
      return existsSync(file)?r.fulfill({path:file}):r.fulfill({status:404});
    });
    await page.clock.setFixedTime(new Date('2026-03-20T23:00Z'));
    await page.addInitScript(({lines,cleanSky})=>localStorage.setItem('skywindow.v1',JSON.stringify({
      lat:52,lng:13,autoAlt:false,windowMode:false,alt:45,az:180,fov:90,satellites:false,lines,cleanSky
    })),{lines,cleanSky});
    await page.goto('http://localhost/index.html');
    await page.click('#find');
    const name=width===1280?'75 Leo':'Capella',figure=width===1280?'Leo':'Auriga';
    await page.fill('#query',name);
    await page.press('#query','Enter');
    await page.waitForSelector('#detail[open]');
    const label=page.locator('.previewFigure');
    assert.equal(await page.locator('#figure').count(),0);
    assert.ok((await page.textContent('#dossier')).includes(figure));
    if(lines==='off' || cleanSky) assert.equal(await label.count(),0);
    else if(width<800) {
      await label.tap();
      assert.equal(await label.getAttribute('aria-pressed'),'true');
      await label.tap();
      assert.equal(await label.getAttribute('aria-pressed'),'false');
    } else {
      const brightness=()=>page.evaluate(()=>{
        const data=document.querySelector('#sky').getContext('2d').getImageData(916,247,9,38).data;
        return Math.max(...data.filter((_,i)=>i%4===1));
      });
      const blank=await brightness();
      await label.hover();
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
      assert.ok(await brightness()>blank+30);
      await page.hover('#objectName');
      assert.equal(await label.getAttribute('aria-pressed'),'false');
      await page.focus('#dismiss');
      await page.keyboard.press('Tab');
      assert.equal(await label.getAttribute('aria-pressed'),'true');
    }
    assert.equal(await page.textContent('#objectName'),name);
    await page.click('#backResults');
    assert.equal(await page.inputValue('#query'),name);
    await page.fill('#query',figure);
    await page.press('#query','Enter');
    await page.waitForSelector('#detail[open]');
    assert.equal(await page.textContent('#objectName'),figure);
    assert.ok(await page.isVisible('.portrait.figure'));
    await page.close();
  }
});

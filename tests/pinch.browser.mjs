import {existsSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright');

test('pinch zoom survives partial release, cancellation and reload',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:360,height:640},hasTouch:true,isMobile:true});
  await page.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.host!=='localhost' || url.pathname.includes('satellites.json')) return r.abort();
    if(url.pathname==='/data/star-catalog.json') return r.fulfill({status:204});
    const file=fileURLToPath(new URL('..'+url.pathname,import.meta.url));
    return existsSync(file)?r.fulfill({path:file}):r.fulfill({status:404});
  });
  await page.addInitScript(()=>{
    if(!localStorage.getItem('skywindow.v1')) localStorage.setItem('skywindow.v1',JSON.stringify({
      lat:52,lng:13,autoAlt:false,windowMode:false,alt:20,az:100,fov:90,satellites:false
    }));
  });
  await page.goto('http://localhost/index.html');
  await page.waitForSelector('#find:enabled');
  const client=await page.context().newCDPSession(page);
  const touch=async(type,...xs)=>{
    await client.send('Input.dispatchTouchEvent',{type,touchPoints:xs.map((x,id)=>({x,y:320,id}))});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  };
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('skywindow.v1')));
  await touch('touchStart',130,230);
  await touch('touchMove',80,280);
  await touch('touchEnd',80);
  await touch('touchEnd');
  const zoom=await saved();
  assert.ok(Math.abs(zoom.fov-53.13)<.1,JSON.stringify(zoom.fov));
  assert.equal(zoom.az,100);
  assert.ok(await page.isHidden('#detail'));
  await page.reload();
  await page.waitForSelector('#find:enabled');
  await touch('touchStart',80,280);
  await touch('touchMove',130,230);
  await touch('touchCancel');
  assert.ok(Math.abs((await saved()).fov-90)<.1);
  await touch('touchStart',180);
  await touch('touchMove',230);
  await touch('touchEnd');
  assert.ok((await saved()).az<100);
});

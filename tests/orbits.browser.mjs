import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright');

test('Pages waits for opt-in and rejects an invalid orbit download',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:360,height:640},hasTouch:true});
  page.setDefaultTimeout(7500);
  const calls=[];
  await page.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.host==='orbit-data.mikepreston.org') {
      calls.push([url.pathname,url.search,r.request().headers().referer]);
      if(calls.length===1) return r.abort();
      const json=url.pathname.includes('status')?{dataset:'active',sha256:'bad',record_count:17000}:[];
      return r.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json});
    }
    if(url.host!=='skywindow.github.io') return r.abort();
    if(url.pathname==='/data/star-catalog.json') return r.fulfill({status:204});
    return r.fulfill({path:fileURLToPath(new URL('..'+url.pathname,import.meta.url))});
  });
  await page.addInitScript(()=>localStorage.setItem('skywindow.v1',JSON.stringify({lat:52,lng:13})));
  await page.goto('https://skywindow.github.io/index.html');
  await page.waitForSelector('#find:enabled');
  await page.tap('#skyLayers');
  const layer='[data-layer="satellites"]';
  assert.equal(await page.isChecked(layer),false);
  assert.deepEqual(calls,[]);
  for(let i=0;i<2;i++) {
    await page.tap(layer);
    await page.waitForFunction(()=>document.querySelector('#orbitState').textContent.includes('Unavailable'));
    await page.tap(layer);
  }
  assert.deepEqual(calls.map(c=>c[0]),['/v1/status/gp/active.json','/v1/status/gp/active.json','/v1/gp/active.json']);
  assert.ok(calls.every(([,query,ref])=>!query && !ref));
  await page.tap('#close');
  await page.tap('#find');
  await page.fill('#query','Sirius');
  await page.press('#query','Enter');
  await page.waitForSelector('#detail[open]');
  assert.equal(await page.textContent('#objectName'),'Sirius');
});

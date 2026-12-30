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

test('satellites move between worker frames and stop on pause',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const viewer=process.env.SKYWINDOW_URL || 'http://127.0.0.1:8787';
  for(const width of [1280,360]) {
    const page=await browser.newPage({viewport:{width,height:720}});
    page.setDefaultTimeout(12000);
    const rows=await (await page.request.get(new URL('/data/satellites.json',viewer).href)).json();
    await page.clock.install({time:new Date(rows[0].EPOCH.replace(/Z?$/,'Z'))});
    await page.addInitScript(()=>{
      localStorage.setItem('skywindow.v1',JSON.stringify({lat:52,lng:13,city:false,ground:false,
        satellites:true,az:180,alt:45,autoAlt:false,windowMode:false,effects:false}));
      // Observe the first marker of each draw within the same orbit response.
      window.samples=[];
      window.Worker=class extends Worker {
        constructor(...args) {
          super(...args);
          this.addEventListener('message',e=>{
            if(e.data.type==='frame') samples.push([]);
          });
        }
      };
      const ctx=CanvasRenderingContext2D.prototype,{arc,fill,drawImage}=ctx;
      let first=false,position;
      ctx.drawImage=function(...args){
        if(this.canvas.isConnected) first=true;
        return drawImage.apply(this,args);
      };
      ctx.arc=function(...args){
        if(first && this.canvas.isConnected) position=args.slice(0,2).join(',');
        return arc.apply(this,args);
      };
      ctx.fill=function(...args){
        if(first && this.canvas.isConnected && ['#70fadb','#9eb5cf'].includes(this.fillStyle)) {
          samples.at(-1)?.push(position);
          first=false;
        }
        return fill.apply(this,args);
      };
    });
    await page.goto(viewer);
    await page.waitForFunction(()=>samples.some(group=>new Set(group).size>=3));
    await page.click('#clock');
    const before=await page.evaluate(()=>samples.length);
    await page.click('[data-rate="0"]');
    await page.waitForFunction(n=>samples.length>n && samples.at(-1).length>0,before);
    await page.click('#close');
    await page.mouse.move(50,65,{steps:10});
    await page.waitForFunction(()=>samples.at(-1).length>=2);
    assert.equal(await page.evaluate(()=>new Set(samples.at(-1)).size),1);
    await page.close();
  }
});

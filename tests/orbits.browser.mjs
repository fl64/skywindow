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
  await page.keyboard.press('s');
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
      const ctx=CanvasRenderingContext2D.prototype,{arc,fill,drawImage,stroke}=ctx;
      let position;
      ctx.drawImage=function(...args){
        if(this.canvas.id==='sky') window.frame={dots:[],rings:[],alpha:0};
        return drawImage.apply(this,args);
      };
      ctx.arc=function(x,y,r,...args){
        if(this.canvas.id==='sky') {
          position=[x,y].join(',');
          if(r===7) frame.rings.push(position);
        }
        return arc.call(this,x,y,r,...args);
      };
      ctx.stroke=function(...args){
        if(this.canvas.id==='sky' && this.strokeStyle==='#70fadb') frame.alpha=this.globalAlpha;
        return stroke.apply(this,args);
      };
      ctx.fill=function(...args){
        if(this.canvas.id==='sky' && ['#70fadb','#9eb5cf'].includes(this.fillStyle)) {
          if(!frame.dots.length) samples.at(-1)?.push(position);
          frame.dots.push(position);
        }
        return fill.apply(this,args);
      };
    });
    await page.goto(viewer);
    await page.waitForFunction(()=>samples.some(group=>new Set(group).size>=3));
    await page.keyboard.press('s');
    await page.waitForFunction(()=>frame.alpha>0 && frame.rings.length>0);
    const moving=await page.evaluate(()=>frame);
    assert.deepEqual(moving.rings,moving.dots);
    await page.waitForFunction(first=>frame.rings.length && frame.rings[0]!==first,moving.rings[0]);
    const next=await page.evaluate(()=>frame);
    assert.deepEqual(next.rings,next.dots);
    await page.click('#clock');
    const before=await page.evaluate(()=>samples.length);
    await page.click('[data-rate="0"]');
    await page.waitForFunction(n=>samples.length>n && samples.at(-1).length>0,before);
    await page.click('#close');
    await page.mouse.move(50,65,{steps:10});
    await page.waitForFunction(()=>samples.at(-1).length>=2);
    assert.equal(await page.evaluate(()=>new Set(samples.at(-1)).size),1);

    await page.clock.fastForward(12500);
    const saved=await page.evaluate(()=>localStorage['skywindow.v1']);
    const alpha=()=>page.evaluate(()=>frame.alpha);
    await page.dispatchEvent('#query','keydown',{code:'KeyS',key:'s'});
    await page.dispatchEvent('#sky','keydown',{code:'KeyS',key:'s',ctrlKey:true});
    await page.clock.fastForward(500);
    assert.equal(await alpha(),0);
    await page.keyboard.press('s');
    await page.clock.fastForward(500);
    const {dots,rings,alpha:full}=await page.evaluate(()=>frame);
    assert.ok(dots.length>0);
    assert.deepEqual(rings,dots);
    assert.ok(full>0 && full<1);
    await page.clock.fastForward(9400);
    assert.equal(await alpha(),full);
    await page.clock.fastForward(1100);
    const fading=await alpha();
    assert.ok(fading>0 && fading<full);
    await page.dispatchEvent('#sky','keydown',{code:'KeyS',key:'ы'});
    await page.clock.fastForward(1500);
    assert.equal(await alpha(),full);
    await page.clock.fastForward(10600);
    assert.equal(await alpha(),0);
    assert.deepEqual(await page.evaluate(()=>frame.rings),[]);
    assert.equal(await page.evaluate(()=>localStorage['skywindow.v1']),saved);
    await page.close();
  }
});

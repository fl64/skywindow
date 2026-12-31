import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const viewer=process.env.SKYWINDOW_URL || 'http://127.0.0.1:8787';

// One OMM record from the local Orbit Data snapshot. The live file rotates.
const iss={OBJECT_NAME:'ISS (ZARYA)',OBJECT_ID:'1998-067A',EPOCH:'2026-12-26T16:04:20.616384',
  MEAN_MOTION:15.50007816,ECCENTRICITY:.0006566,INCLINATION:51.6322,RA_OF_ASC_NODE:67.3895,
  ARG_OF_PERICENTER:170.3643,MEAN_ANOMALY:189.7473,NORAD_CAT_ID:25544,BSTAR:.00010664,
  MEAN_MOTION_DOT:.00005637,MEAN_MOTION_DDOT:0};

async function open(t,width=1280,trails=false) {
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width,height:720},hasTouch:width<800,
    reducedMotion:'reduce',timezoneId:'UTC'});
  page.setDefaultTimeout(7500);
  await page.clock.setFixedTime(new Date('2026-12-27T01:40:40Z'));
  await page.route('**/data/satellites.json',r=>width<800?r.abort():r.fulfill({json:[iss]}));
  await page.addInitScript(trails=>{
    localStorage.setItem('skywindow.v1',JSON.stringify({lat:52,lng:13,autoAlt:false,windowMode:false,
      fov:60,lines:'off',effects:false,trails,satellites:true,fullCatalog:true}));
    window.Worker=class extends Worker {
      constructor(...args) {
        super(...args);
        this.addEventListener('message',event=>{
          if(window.delayArc && event.data.type==='trajectory') {
            event.stopImmediatePropagation();
            window.releaseArc=()=>this.dispatchEvent(new MessageEvent('message',{data:event.data}));
          }
        });
      }
    };
    const proto=CanvasRenderingContext2D.prototype;
    for(const method of ['drawImage','moveTo','lineTo','stroke','fillText']) {
      const original=proto[method];
      proto[method]=function(...args) {
        if(this.canvas.id==='sky') {
          if(method==='drawImage') window.frame={labels:[],past:0,future:0,ordinary:0,points:[],boxes:[],names:[]};
          if(method==='moveTo' || method==='lineTo') this[method+'Point']=args;
          if(method==='stroke') {
            if(this.strokeStyle==='#b9edff' && this.globalAlpha>.05) frame.points.push(this.moveToPoint,this.lineToPoint);
            const dash=this.getLineDash().join();
            if(dash==='3,5') frame.ordinary++;
            if(dash==='4,4') {frame.past++;frame.boundary=this.lineToPoint;}
            if(!dash && this.strokeStyle==='#b9edff') frame.future++;
          }
          if(method==='fillText' && ['Moon','66 Aur','ISS'].includes(args[0])) {
            frame.names.push([...args,this.measureText(args[0]).width,this.globalAlpha]);
          }
          if(method==='fillText' && /^\d\d:\d\d/.test(args[0])) {
            frame.labels.push(args[0]);
            frame.boxes.push([args[1],args[2],this.measureText(args[0]).width]);
          }
        }
        return original.apply(this,args);
      };
    }
  },trails);
  await page.goto(viewer);
  await page.waitForSelector('#find:enabled');
  await page.click('#clock');await page.click('[data-rate="0"]');await page.click('#close');
  return page;
}

async function find(page,name,action) {
  await page.keyboard.press('/');
  await page.fill('#query',name);
  await page.press('#query','Enter');
  await page.waitForSelector('#detail[open]');
  assert.equal(await page.textContent('#objectName'),name);
  await page.click(action);
}
async function check(page,max=4) {
  await page.waitForFunction(()=>frame.past && frame.future && frame.labels.length);
  const data=await page.evaluate(()=>frame);
  assert.ok(data.labels.length<=max);
  return data;
}

test('paused hover, zoom, card, Track, Clean sky and accelerated motion',async t=>{
  const page=await open(t);
  for(const name of ['66 Aur','75 Leo','Moon','Jupiter']) {
    await find(page,name,'#center');
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.mouse.move(640,360);
    await page.waitForSelector('#tip');
    assert.ok((await page.innerText('#tip')).includes(name));
    assert.equal(await page.evaluate(()=>frame.past),0);
    const data=await check(page);
    t.diagnostic(name+' '+data.labels.join(' '));
    if(name==='66 Aur') {
      await page.mouse.wheel(0,-300);
      await page.waitForFunction(()=>JSON.parse(localStorage['skywindow.v1']).fov<60);
      await check(page);
    }
    if(name==='Jupiter') break;
    await page.mouse.move(0,0);
    await page.waitForFunction(()=>!frame.past);
    await page.emulateMedia({reducedMotion:'reduce'});
  }
  await page.mouse.click(640,360);
  assert.equal(await page.innerText('#objectName'),'Jupiter');
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.click('#track');
  await check(page);
  await page.click('#skyLayers');await page.click('#cleanSky');
  assert.equal(await page.evaluate(()=>frame.past),0);
  await page.click('#cleanSky');await page.click('#close');
  const before=await check(page);
  await page.click('#clock');await page.click('[data-rate="600"]');await page.click('#close');
  await page.waitForFunction(old=>frame.labels.length && frame.labels.join()!==old,before.labels.join());
  await check(page);
});

for(const width of [1280,390]) test('34The Gem hint clears the path at '+width,async t=>{
  const page=await open(t,width);
  await page.click('#mode');await page.click('#scienceMode');await page.click('#close');
  await find(page,'34The Gem','#center');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.mouse.move(width/2,360);
  const tip=page.locator('#tip');
  await tip.waitFor();
  assert.match(await tip.innerText(),/HIP 33018/);
  const initial=await tip.boundingBox();
  await check(page);
  await page.waitForFunction(()=>!document.querySelector('#tip').getAnimations().length);
  const box=await tip.boundingBox();
  const {points,boxes}=await check(page);
  const overlaps=rect=>points.filter(([x,y])=>x>rect.x && x<rect.x+rect.width && y>rect.y && y<rect.y+rect.height).length;
  t.diagnostic('covered points '+overlaps(initial)+' -> '+overlaps(box));
  assert.ok(points.length && box.x>=0 && box.x+box.width<=width && box.y>=0 && box.y+box.height<=720);
  assert.equal(overlaps(box),0);
  assert.ok(boxes.every(([x,y,w])=>x+w<box.x || x>box.x+box.width || y+3<box.y || y-11>box.y+box.height));
  await page.mouse.move(width/2+1,360);
  assert.deepEqual(await tip.boundingBox(),box);
});

test('playback keeps the arc after the Moon leaves a stationary pointer',async t=>{
  const page=await open(t);
  await page.click('#clock');await page.click('[data-rate="60"]');await page.click('#close');
  await find(page,'Moon','#center');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.mouse.move(640,360);
  await page.waitForSelector('#tip');
  const first=await check(page);
  assert.deepEqual(first.names,[]);
  await page.waitForSelector('#tip',{state:'hidden'});
  await page.waitForFunction(()=>frame.names.length===1);
  const initial=await page.evaluate(()=>frame.names[0]);
  await page.waitForTimeout(500);
  const moved=await page.evaluate(()=>frame);
  assert.ok(moved.past && moved.future && moved.labels.length);
  assert.notDeepEqual(moved.points,first.points);
  assert.equal(moved.names.length,1);
  const [[name,x,y,width,alpha]]=moved.names;
  assert.equal(name,'Moon');
  assert.ok(alpha>0 && alpha<1);
  assert.notDeepEqual([x,y],initial.slice(1,3));
  assert.ok(moved.boxes.every(([l,t,w])=>l+w<x || l>x+width || Math.abs(t-y)>=16));
  const [mx,my]=moved.boundary;
  assert.ok(Math.abs(mx-x-width/2)<2 && Math.abs(my-y-18)<2);
  assert.ok(await page.isHidden('#stopTrack'));
  await page.mouse.move(0,0);
  await page.waitForFunction(()=>frame.names.some(row=>row[4]>0 && row[4]<.8));
  await page.waitForFunction(()=>!frame.past);
  assert.deepEqual(await page.evaluate(()=>frame.names),[]);
});

test('touch uses Track with unavailable orbits',async t=>{
  const page=await open(t,390);
  await find(page,'75 Leo','#center');
  await page.touchscreen.tap(195,360);
  await page.waitForSelector('#detail[open]');
  assert.equal(await page.evaluate(()=>frame.past),0);
  await page.tap('#track');
  assert.deepEqual((await check(page,3)).names,[]);
});

test('a late ISS response cannot replace a Moon trajectory',async t=>{
  const page=await open(t);
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('1 valid orbits'));
  await page.evaluate(()=>window.delayArc=true);
  await find(page,'ISS','#track');
  await page.waitForFunction(()=>!!window.releaseArc);
  await find(page,'Moon','#track');
  const before=await check(page);
  await page.evaluate(async()=>{
    window.delayArc=false;
    window.releaseArc();
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
  });
  assert.deepEqual(await check(page),before);
});

for(const trails of [true,false]) test('fast ISS pass, paths '+trails,async t=>{
  const page=await open(t,1280,trails);
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('1 valid orbits'));
  await find(page,'ISS','#track');
  const data=await check(page);
  t.diagnostic(data.labels.join(' '));
  assert.ok(data.labels.some(text=>text.length===8));
  assert.equal(data.ordinary,0);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage['skywindow.v1']).trails),trails);
});

import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import test from 'node:test';
const {chromium}=createRequire(import.meta.url)('playwright');
const viewer=process.env.SKYWINDOW_URL || 'http://127.0.0.1:8787';

async function open(browser,fov,width=1280) {
  const page=await browser.newPage({viewport:{width,height:720},hasTouch:width<800});
  page.setDefaultTimeout(7500);
  await page.clock.setFixedTime(new Date('2026-03-20T23:00Z'));
  await page.addInitScript(fov=>{
    if(!localStorage.getItem('skywindow.v1')) localStorage.setItem('skywindow.v1',JSON.stringify({
      lat:52,lng:13,windowMode:false,fov,az:180,alt:45,autoAlt:false,satellites:false,
      mode:'science',fullCatalog:true,lines:'off'
    }));
  },fov);
  await page.goto(viewer);
  await page.waitForSelector('#find:enabled');
  return page;
}

async function sample(page) {
  return page.evaluate(async()=>{
    const base=document.querySelector('script[type=module]').src;
    const {catalog,sky}=await import(new URL('astronomy.js',base));
    const {camera}=await import(new URL('projection.js',base));
    const {renderer}=await import(new URL('renderer.js',base));
    const {load,presentation}=await import(new URL('settings.js',base));
    const view={...presentation(load()),eye:1.5};
    const chart=sky(await catalog(),view,new Date());
    const star=chart.points.find(item=>item.name==='75 Leo');
    const target=camera(view,innerWidth,innerHeight)(...star.at);
    const draw=renderer(document.createElement('canvas')),times=[];
    const context=CanvasRenderingContext2D.prototype,original=context.fillText;
    const labels=[];
    context.fillText=function(text,...args){labels.push(text);return original.call(this,text,...args);};
    try {draw.background(view,chart,null,0);} finally {context.fillText=original;}
    for(let i=-5;i<30;i++) {
      view.az=180+i;
      const start=performance.now();
      draw.background(view,chart,null,0);draw.frame(view,[]);draw.nearest(640,360,true);
      if(i>=0) times.push(performance.now()-start);
    }
    return {target,labels,median:times.sort((a,b)=>a-b)[15]};
  });
}

async function grid(page) {
  return page.evaluate(()=>{
    const canvas=document.querySelector('#sky'),tip=document.querySelector('#tip');
    let hits=0;
    for(let y=60;y<630;y+=40) for(let x=40;x<1260;x+=40) {
      canvas.dispatchEvent(new PointerEvent('pointermove',{clientX:x,clientY:y,pointerType:'mouse'}));
      if(!tip.hidden && tip.textContent.includes('Magnitude')) hits++;
    }
    return hits;
  });
}

test('Science and Explore inspect the same stars at the same zoom',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  for(const fov of [90,30]) {
    const page=await open(browser,fov);
    const {target,labels,median}=await sample(page);
    console.log(`${fov}° Science: ${median.toFixed(1)} ms, ${labels.length} labels`);
    const hits=[];
    for(const mode of ['science','explore']) {
      await page.selectOption('#mode',mode);
      hits.push(await grid(page));
      await page.mouse.move(...target);
      const hint=await page.locator('#tip').evaluate(tip=>tip.hidden?'':tip.textContent);
      console.log(`${fov}° ${mode}: ${hits.at(-1)}/465, ${hint.split('\n')[0] || 'no hint'}`);
      assert.match(hint,/75 Leo/);
      assert.equal(hint.includes('HIP '),mode==='science');
      await page.mouse.click(...target);
      assert.equal(await page.isVisible('#detail'),true);
      await page.click('#dismiss');
    }
    assert.equal(hits[0],hits[1]);
    // Direct hits now include every drawn star. Most of the grid must still be quiet.
    assert.ok(hits[0]>0 && hits[0]<465/3);
    assert.equal(labels.includes('75 Leo'),fov===30);
    if(fov===90) {
      await page.mouse.move(...target);
      for(const delta of [-100,-100,100,100]) {
        const before=await page.inputValue('#zoom');
        await page.mouse.wheel(0,delta);
        await page.waitForFunction(old=>document.querySelector('#zoom').value!==old,before);
        assert.match(await page.innerText('#tip'),/75 Leo/);
        assert.ok(await page.isVisible('#halo'));
        const halo=await page.locator('#halo').boundingBox();
        assert.ok(Math.hypot(halo.x+halo.width/2-target[0],halo.y+halo.height/2-target[1])<1);
      }
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.mouse.wheel(0,-100);
      await page.waitForFunction(()=>JSON.parse(localStorage['skywindow.v1']).fov<89);
      await page.click('#home');
      const {az,alt,fov:restored}=await page.evaluate(()=>JSON.parse(localStorage['skywindow.v1']));
      assert.deepEqual([az,alt,restored],[180,45,90]);
      await page.click('#layers');await page.click('[data-layer="showStars"] button');
      await page.uncheck('#adaptiveSelection');await page.click('#close');
      await page.reload();await page.waitForSelector('#find:enabled');
      await page.mouse.move(...target);
      assert.match(await page.innerText('#tip'),/75 Leo/);
    }
    await page.close();
  }
  const mobile=await open(browser,90,360);
  await mobile.tap('#layers');await mobile.tap('[data-layer="showStars"] button');
  assert.ok(await mobile.isChecked('#adaptiveSelection'));
  await mobile.tap('#adaptiveSelection');await mobile.reload();await mobile.waitForSelector('#find:enabled');
  await mobile.tap('#layers');await mobile.tap('[data-layer="showStars"] button');
  assert.ok(!await mobile.isChecked('#adaptiveSelection'));
});

test('Science separates designations, HIP numbers and magnitudes in Cygnus',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const page=await open(browser,12);
  const labels=await page.evaluate(async()=>{
    const base=document.querySelector('script[type=module]').src;
    const {catalog,sky}=await import(new URL('astronomy.js',base));
    const {renderer}=await import(new URL('renderer.js',base));
    const {load,presentation}=await import(new URL('settings.js',base));
    const view={...presentation(load()),eye:1.5,showMagnitude:true};
    const chart=sky(await catalog(),view,new Date('2026-09-10T20:00Z'));
    [view.az,view.alt]=chart.points.find(p=>p.name==='39 Cyg').at;
    const draw=renderer(document.createElement('canvas')),labels=[];
    const context=CanvasRenderingContext2D.prototype,original=context.fillText;
    context.fillText=function(text,...args){
      labels.push({text,font:this.font,alpha:this.globalAlpha});
      return original.call(this,text,...args);
    };
    try {draw.background(view,chart,null,0);} finally {context.fillText=original;}
    return labels;
  });
  const hips=labels.filter(l=>l.text.startsWith('HIP '));
  const star=labels.find(l=>l.text.startsWith('39 Cyg'));
  console.log(`Cygnus: ${hips.length} HIP, ${labels.filter(l=>!l.text.startsWith(' · ')).length} labels`,star);
  assert.ok(hips.length>0 && hips.length<=Math.ceil(1280/280)*Math.ceil(720/160));
  assert.match(star.font,/13px/);
  assert.ok(hips.every(l=>l.alpha<star.alpha && parseInt(l.font)<13));
  assert.ok(labels[labels.indexOf(star)+1].alpha<star.alpha);
});

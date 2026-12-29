import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import test from 'node:test';
const {chromium}=createRequire(import.meta.url)('playwright');
const viewer=process.env.SKYWINDOW_URL || 'http://127.0.0.1:8787';

async function open(browser,width) {
  const page=await browser.newPage({viewport:{width,height:720},hasTouch:width<800,reducedMotion:'reduce'});
  page.setDefaultTimeout(6000);
  await page.clock.setFixedTime(new Date('2026-03-20T23:00Z'));
  await page.addInitScript(()=>{
    if(!localStorage.getItem('skywindow.v1')) localStorage.setItem('skywindow.v1',JSON.stringify({
      lat:52,lng:13,windowMode:false,fov:90,az:180,alt:45,autoAlt:false,satellites:false,
      mode:'science',fullCatalog:true,lines:'off',blackHoles:true,effects:false
    }));
  });
  await page.goto(viewer);await page.waitForSelector('#find:enabled');
  return page;
}

test('compare M87* with the underlying star field',async t=>{
  const browser=await chromium.launch();t.after(()=>browser.close());
  for(const width of [1280,360]) {
    const page=await open(browser,width);
    const result=await page.evaluate(async()=>{
      const base=document.querySelector('script[type=module]').src;
      const {catalog,sky}=await import(new URL('astronomy.js',base));
      const {renderer}=await import(new URL('renderer.js',base));
      const {load,presentation}=await import(new URL('settings.js',base));
      const view={...presentation(load()),eye:1.5};
      const data=await catalog(),canvas=document.createElement('canvas'),draw=renderer(canvas);
      const chart=sky(data,view,new Date());
      const target=data.blackHoles.find(p=>p.name==='M87*');
      const [az,alt]=chart.horizontal(target.v);
      const times=[];
      for(let i=-5;i<30;i++) {
        view.az=az+i;view.alt=alt;
        const start=performance.now();
        draw.background(view,chart,null,0);draw.frame(view,[]);
        if(i>=0) times.push(performance.now()-start);
      }
      const samples=[];
      for(const [skyMode,time] of [['night','03-20T23:00'],['celestial','09-20T11:00']]) {
        const scene=sky(data,view,new Date(`2026-${time}Z`));
        Object.assign(view,{skyMode,info:false});
        const [bearing,tilt]=scene.horizontal(target.v);
        for(const fov of [90,15,5]) {
          view.fov=fov;view.az=bearing;view.alt=tilt;
          const render=blackHoles=>{
            view.blackHoles=blackHoles;
            draw.background(view,scene,null,0);draw.frame(view,[]);
            return canvas.getContext('2d').getImageData(0,0,innerWidth,innerHeight).data;
          };
          const off=render(false),on=render(true);
          let pixels=0;
          for(let i=0;i<off.length;i+=4) if(off[i]!==on[i] || off[i+1]!==on[i+1] || off[i+2]!==on[i+2]) pixels++;
          samples.push({skyMode,fov,pixels,radius:draw.nearest(innerWidth/2,360)?.radius});
        }
      }
      const labels=[];
      const ctx=CanvasRenderingContext2D.prototype,original=ctx.fillText;
      ctx.fillText=function(text,...args){labels.push(text);return original.call(this,text,...args);};
      try {
        Object.assign(view,{info:true,skyMode:'night',az,alt,fov:90,holeLabels:true});
        draw.background(view,chart,null,0);
      } finally {ctx.fillText=original;}
      return {median:times.sort((a,b)=>a-b)[15],samples,masses:labels.filter(s=>s.includes('M☉'))};
    });
    console.log(width,result.median,'ms',result.samples.map(s=>s.pixels),result.masses);
    assert.ok(result.masses.length>0);
    for(const sample of result.samples) {
      assert.ok(sample.pixels<width*720*.01);
      assert.ok(sample.pixels>0 && sample.radius>6 && sample.radius<=6.5);
    }
    await page.close();
  }
});

test('inspect masses, change visibility and restore the local preferences',async t=>{
  const browser=await chromium.launch();t.after(()=>browser.close());
  for(const width of [1280,360]) {
    const page=await open(browser,width),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const activate=id=>width===360?page.tap(id):page.click(id);
    const settings=async()=>{
      await activate('#layers');await activate('#toggle-stars');
      await activate('#holeOptions summary');
      assert.ok(await page.locator('#panel').evaluate(p=>p.scrollWidth<=p.clientWidth));
    };
    assert.match(await page.textContent('#blackHoleStatus'),/67 with mass estimates/);
    await activate('#find');await page.fill('#query','M87');
    assert.ok(await page.locator('#results button').count()>=2);
    await page.locator('#results button').filter({hasText:'M87*'}).click();
    assert.match(await page.innerText('#facts'),/6,500,000,000 M☉/);
    await activate('#center');
    await page.mouse.move(width/2,360);
    assert.match(await page.innerText('#tip'),/6.5B M☉/);
    assert.ok(await page.isVisible('#halo.hole'));
    await settings();
    assert.ok(await page.isChecked('#holeScale') && await page.isChecked('#holeAdaptive'));
    assert.ok(!await page.isChecked('#holeCandidates') && !await page.isChecked('#holeLabels'));
    for(const id of ['holeScale','holeAdaptive','holeCandidates','holeLabels']) await activate('#'+id);
    await page.selectOption('#holeMinimum','10000000000');await activate('#close');
    await page.reload();await page.waitForSelector('#find:enabled');
    await settings();
    assert.equal(await page.inputValue('#holeMinimum'),'10000000000');
    assert.ok(!await page.isChecked('#holeScale') && !await page.isChecked('#holeAdaptive'));
    assert.ok(await page.isChecked('#holeCandidates') && await page.isChecked('#holeLabels'));
    await activate('#close');await activate('#find');await page.fill('#query','M87*');
    assert.match(await page.innerText('#results'),/Below minimum mass/);
    assert.deepEqual(errors,[]);
    await page.close();
  }
});

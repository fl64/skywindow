import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import test from 'node:test';
const {chromium}=createRequire(import.meta.url)('playwright');
const viewer=process.env.SKYWINDOW_URL || 'http://127.0.0.1:8787';

async function open(browser,fov,width=1280,hasTouch=width<800) {
  const page=await browser.newPage({viewport:{width,height:720},hasTouch});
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
      if(mode==='explore') {
        await page.click('#mode');await page.click('#scienceMode');await page.click('#close');
      }
      assert.equal(await page.getAttribute('#mode','aria-pressed'),String(mode==='science'));
      hits.push(await grid(page));
      await page.mouse.move(...target);
      const hint=await page.locator('#tip').evaluate(tip=>tip.hidden?'':tip.textContent);
      console.log(`${fov}° ${mode}: ${hits.at(-1)}/465, ${hint.split('\n')[0] || 'no hint'}`);
      assert.match(hint,/75 Leo/);
      assert.equal(await page.locator('#tip .portrait svg').count(),1);
      assert.match(hint,/Light from around 1694/);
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
      await page.click('#layers');await page.click('#toggle-stars');
    if(!await page.isVisible('#adaptiveSelection')) await page.click('#starOptions summary');
      await page.uncheck('#adaptiveSelection');await page.click('#close');
      await page.reload();await page.waitForSelector('#find:enabled');
      await page.mouse.move(...target);
      assert.match(await page.innerText('#tip'),/75 Leo/);
    }
    await page.close();
  }
  const mobile=await open(browser,90,360);
  await mobile.tap('#layers');await mobile.tap('#toggle-stars');
    if(!await mobile.isVisible('#adaptiveSelection')) await mobile.tap('#starOptions summary');
  assert.ok(await mobile.isChecked('#adaptiveSelection'));
  await mobile.tap('#adaptiveSelection');await mobile.reload();await mobile.waitForSelector('#find:enabled');
  await mobile.tap('#layers');await mobile.tap('#toggle-stars');
    if(!await mobile.isVisible('#adaptiveSelection')) await mobile.tap('#starOptions summary');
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

test('one sky tap opens a card and a separate tap starts tracking',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  for(const width of [1280,360]) {
    const page=await open(browser,90,width,true);
    await page.emulateMedia({reducedMotion:'reduce'});
    const {target:[x,y]}=await sample(page);
    await page.touchscreen.tap(x,y);
    assert.equal(await page.textContent('#objectName'),'75 Leo');
    assert.match(await page.innerText('#dossier'),/5.75 million yr/);
    assert.ok(await page.locator('#detail').evaluate(el=>el.clientWidth>=el.scrollWidth));
    assert.ok(await page.isVisible('#detail'),'the opening tap must leave the card open');
    assert.ok(await page.isHidden('#stopTrack'));
    if(width===1280) {
      const button=await page.locator('#track').boundingBox();
      assert.ok(x>=button.x && x<button.x+button.width && y>=button.y && y<button.y+button.height);
    }
    await page.tap('#track');
    assert.ok(await page.isHidden('#detail'));
    assert.match(await page.innerText('#trackingName'),/Tracking · 75 Leo/);
    assert.equal(await page.innerText('#arrival span'),'75 Leo');
    assert.ok(await page.isVisible('#arrival span'));
    await page.tap('#stopTrack');
    assert.ok(await page.isHidden('#arrival span'));
    await page.tap('#home');
    await page.touchscreen.tap(x,y);
    await page.locator('#dismiss').press('Enter');
    assert.ok(await page.isHidden('#detail'));
    await page.close();
  }
});

test('settings dismissal, cancellation and dragging do not select a star',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const page=await open(browser,90,1280,true);
  const {target:[x,y]}=await sample(page);
  await page.tap('#layers');
  await page.touchscreen.tap(x,y);
  assert.ok(await page.isHidden('#panel') && await page.isHidden('#detail'));
  const session=await page.context().newCDPSession(page);
  const touch=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
  await touch('touchStart',{x,y});
  await touch('touchCancel');
  assert.ok(await page.isHidden('#detail'));
  await touch('touchStart',{x,y});
  await touch('touchMove',{x:x+50,y});
  await touch('touchEnd');
  assert.ok(await page.isHidden('#detail') && await page.isHidden('#stopTrack'));
  await page.waitForFunction(()=>JSON.parse(localStorage['skywindow.v1']).az!==180);
  await page.reload();await page.waitForSelector('#find:enabled');
  assert.ok(await page.isHidden('#detail'));
});

test('hover bridges gaps in Leo even with the simulation paused',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const page=await open(browser,90);
  await page.click('#layers');
  await page.click('#toggle-stars');
  await page.selectOption('#lines','hover');
  await page.click('#close');
  await page.click('#clock');
  await page.click('[data-rate="0"]');
  await page.click('#close');
  // Sample the line between Regulus and Eta Leonis in the fixed scene.
  const line=()=>page.evaluate(()=>{
    const pixels=document.querySelector('#sky').getContext('2d').getImageData(916,247,9,38).data;
    return Math.max(...pixels.filter((_,i)=>i%4===1));
  });
  const frames=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  const blank=await line();
  await page.mouse.move(920,294);
  await page.waitForTimeout(300);
  const lit=await line();
  assert.ok(lit>blank+30);
  await page.mouse.move(920,265);
  await frames();
  assert.equal(await line(),lit);
  await page.mouse.move(920,234);
  await frames();
  assert.equal(await line(),lit);
  await page.mouse.move(920,265);
  await page.waitForTimeout(650);
  assert.equal(await line(),blank);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.mouse.move(920,294);
  await frames();
  assert.equal(await line(),lit);
  await page.mouse.move(920,265);
  await frames();
  assert.equal(await line(),blank);
});

test('Clean sky allows inspection and consumes a tap dismissing its controls',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  for(const width of [1280,360]) {
    const page=await open(browser,90,width,true);
    const {target:[x,y]}=await sample(page);
    await page.tap('#layers');
    await page.tap('#cleanSky');
    await page.tap('#close');
    await page.mouse.move(x,y);
    await page.waitForSelector('#tip');
    assert.match(await page.innerText('#tip'),/^75 Leo · Leo$/);
    await page.tap('#skyLayers');
    // On phones the sheet covers 75 Leo. Tap the exposed sky above it.
    const dismissY=width===360?100:y;
    assert.equal(await page.evaluate(([x,y])=>document.elementFromPoint(x,y).id,[x,dismissY]),'sky');
    await page.touchscreen.tap(x,dismissY);
    assert.ok(await page.isHidden('#layerList') && await page.isHidden('#detail'));
    await page.tap('#layers');
    await page.tap('#toggle-information');
    await page.tap('#info');
    await page.tap('#close');
    await page.mouse.move(x,y);
    assert.ok(await page.isHidden('#tip'));
    await page.touchscreen.tap(x,y);
    assert.equal(await page.innerText('#objectName'),'75 Leo');
    assert.ok(await page.isVisible('#detail'));
    await page.close();
  }
});

test('search marks the arrival until timeout or manual navigation',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  for(const width of [1280,360]) {
    const page=await open(browser,90,width,true);
    const tap=id=>page.tap(id);
    const hint='#arrival span';
    const center=async name=>{
      await tap('#find');
      assert.ok(await page.isHidden(hint));
      await page.fill('#query',name);
      await tap('#results button');
      await tap('#center');
    };
    await tap('#clock');
    await tap('[data-rate="0"]');
    await tap('#close');
    await center('Regulus');
    await page.waitForSelector(hint);
    assert.equal(await page.innerText(hint),'Regulus');
    assert.ok(await page.isHidden('#stopTrack'));
    const [x,y]=await page.locator('#arrival').evaluate(el=>[el.offsetLeft,el.offsetTop]);
    assert.deepEqual([x,y],[width/2,360]);
    if(width===1280) {
      await page.waitForTimeout(3000);
      assert.ok(await page.isVisible(hint));
      await page.waitForSelector(hint,{state:'hidden',timeout:1800});
      await center('75 Leo');
      await page.mouse.move(80,80);
      await page.mouse.wheel(0,100);
      await page.waitForTimeout(1900);
      assert.ok(await page.isHidden(hint));
    } else {
      await page.emulateMedia({reducedMotion:'reduce'});
      await center('75 Leo');
      assert.equal(await page.innerText(hint),'75 Leo');
      await page.touchscreen.tap(width/2,360);
      assert.ok(await page.isHidden(hint));
      assert.ok(await page.isVisible('#detail'));
      assert.equal(await page.innerText('#objectName'),'75 Leo');
    }
    await page.close();
  }
});

test('search previews a blocked bearing and distinguishes it from a clear direction',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  for(const width of [1280,360]) {
    const page=await open(browser,90,width,true);
    await page.emulateMedia({reducedMotion:'reduce'});
    const search=async name=>{
      await page.tap('#find');
      await page.fill('#query',name);
      await page.tap('#results button');
    };
    await search('Regulus');
    assert.equal(await page.innerText('#center'),'Center');
    await page.tap('#dismiss');
    // A wall south of the test observer blocks Regulus at the fixed time.
    const geometry=[[51.9998,12.999],[51.9998,13.001],[51.9996,13.001],
      [51.9996,12.999],[51.9998,12.999]].map(([lat,lon])=>({lat,lon}));
    await page.route('https://overpass-api.de/**',route=>route.fulfill({
      json:{elements:[{id:1,tags:{building:'yes',height:'70'},geometry}]}
    }));
    await page.tap('#layers');
    await page.tap('#toggle-town');
    await page.tap('#city');
    await page.waitForFunction(()=>document.querySelector('#area').textContent.includes('Within 700 m: 1'));
    await page.tap('#close');
    for(const name of ['Regulus','Sun']) {
      await search(name);
      assert.equal(await page.innerText('#center'),'Show direction');
      assert.ok(await page.isDisabled('#track'));
      await page.tap('#center');
      const marker=page.locator('#arrival');
      assert.ok(await page.isVisible('#arrival span'));
      assert.ok(await page.isHidden('#stopTrack'));
      assert.equal(await marker.evaluate(el=>el.offsetTop),360);
      const note=await page.innerText('#arrival small');
      if(name==='Regulus') {
        assert.match(note,/Behind a building · Clear ≈/);
        assert.equal(await marker.evaluate(el=>getComputedStyle(el,'::before').borderStyle),'dashed');
      } else {
        assert.match(note,/Below the horizon · Rises ≈/);
        assert.ok(await marker.evaluate(el=>getComputedStyle(el,'::before').content.includes('↓')));
      }
    }
    await search('Regulus');
    await page.tap('#jumpClear');
    assert.equal(await page.innerText('#arrival span'),'Regulus');
    assert.ok(await page.isVisible('#arrival:not(.blocked) span'));
    await page.close();
  }
});

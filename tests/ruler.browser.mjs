import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';

// Use a private Chrome pipe and a disposable profile. No remote debugging port.
async function open(t,width) {
  const dir=mkdtempSync(join(tmpdir(),'sky-ruler-'));
  const chrome=spawn('google-chrome',['--headless','--disable-background-networking','--no-first-run',
    '--remote-debugging-pipe','--user-data-dir='+dir,'about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
  t.after(async()=>{
    if(chrome.exitCode===null && chrome.kill()) await once(chrome,'exit');
    rmSync(dir,{recursive:true,force:true,maxRetries:3});
  });
  let id=0,sessionId,buffer='';
  const pending=new Map();
  chrome.stdio[4].setEncoding('utf8').on('data',chunk=>{
    const messages=(buffer+chunk).split('\0');buffer=messages.pop();
    for(const text of messages) {
      const message=JSON.parse(text);
      pending.get(message.id)?.(message);pending.delete(message.id);
    }
  });
  const send=(method,params={})=>new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error(method+' timeout')),15000);
    pending.set(++id,({result,error})=>{clearTimeout(timer);if(error) reject(Error(error.message));else resolve(result);});
    chrome.stdio[3].write(JSON.stringify({id,sessionId,method,params})+'\0');
  });
  const {targetId}=await send('Target.createTarget',{url:'about:blank'});
  ({sessionId}=await send('Target.attachToTarget',{targetId,flatten:true}));
  const evaluate=async expression=>{
    const {result,exceptionDetails}=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
    assert.ifError(exceptionDetails && Error(exceptionDetails.exception?.description || exceptionDetails.text));
    return result.value;
  };
  await send('Emulation.setDeviceMetricsOverride',{width,height:720,deviceScaleFactor:1,mobile:width<800});
  await send('Page.enable');
  await send('Network.enable');
  await send('Network.setBlockedURLs',{urls:['*satellites.json','https://*']});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`
    Date.now=()=>Date.parse('2026-03-20T23:00Z');
    if(!localStorage['skywindow.v1']) localStorage['skywindow.v1']=JSON.stringify({lat:52,lng:13,az:180,alt:45,
      autoAlt:false,windowMode:false,fov:90,mode:'science',fullCatalog:true,lines:'off',satellites:false});
  `});
  await send('Page.navigate',{url:'http://127.0.0.1:8787/'});
  const wait=async expression=>{
    for(let i=0;i<100;i++) {
      if(await evaluate(expression)) return;
      await new Promise(resolve=>setTimeout(resolve,80));
    }
    assert.fail('Timed out: '+expression);
  };
  await wait(`document.querySelector('#find:enabled')!==null`);
  await evaluate(`document.querySelector('[data-rate="0"]').click()`);
  const click=async([x,y],modifiers=0)=>{
    for(const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent',{type,x,y,modifiers,button:'left',clickCount:1});
  };
  return {evaluate,wait,click,send};
}

const scene=`const base=document.querySelector('script[type=module]').src;
  const {catalog,sky}=await import(new URL('astronomy.js',base));
  const {camera}=await import(new URL('projection.js',base));
  const {load,presentation}=await import(new URL('settings.js',base));
  const view={...presentation(load()),eye:1.5};
  const chart=sky(await catalog(),view,new Date(Date.now()));`;

test('sky ruler follows the Moon and a star through a simulation time change',async t=>{
  const {evaluate,click,wait,send}=await open(t,1280);
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await send('Emulation.setTimezoneOverride',{timezoneId:'UTC'});
  await evaluate(`clock.click();day.value='2026-12-27';hour.value='01:40';hour.dispatchEvent(new Event('change'));
    document.querySelector('#close').click();document.querySelector('#find').click();
    query.value='Moon';query.dispatchEvent(new Event('input'));results.querySelector('button').click();center.click()`);
  await wait('!arrival.hidden && arrival.innerText.includes("Moon")');
  const target=await evaluate(`(async()=>{${scene}
    const skyAt=sky(await catalog(),view,new Date('2026-12-27T01:40Z'));
    const project=camera(view,innerWidth,innerHeight);
    for(const p of skyAt.points.filter(p=>p.seed).sort((a,b)=>a.mag-b.mag)) {
      const pos=project(...p.at);
      if(pos && Math.abs(pos[0]-640)<300 && Math.abs(pos[1]-360)<140 && Math.abs(pos[0]-640)>100) return pos;
    }
  })()`);
  assert.ok(target);
  await click([640,360],8);await click(target);
  await wait('rulerNames.textContent.includes("Moon") && rulerValues.textContent.includes("°/h")');
  const reading=()=>evaluate('rulerValues.textContent');
  const before=await reading();
  const offset=minutes=>evaluate(`clock.click();time.value=${minutes};time.dispatchEvent(new Event('input'));document.querySelector('#close').click()`);
  const original=await evaluate(`{
    // The tilt slider reflects the current camera only after opening Location & view.
    layers.click();document.getElementById('toggle-site').click();document.querySelector('#close').click();
    const proto=CanvasRenderingContext2D.prototype,stroke=proto.stroke;
    window.connections=0;
    proto.stroke=function(...args){
      if(this.canvas.id==='sky' && this.strokeStyle==='#84f4dc' && this.getLineDash().join()==='3,5') connections++;
      return stroke.apply(this,args);
    };
    tilt.valueAsNumber;
  }`);
  const point=alt=>evaluate(`tilt.value=${alt};tilt.dispatchEvent(new Event('input'));
    new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(tilt.valueAsNumber))))`);
  assert.equal(await point(-85),-85);
  const hiddenCount=await evaluate('connections');
  await offset(20);
  const after=await reading();
  t.diagnostic('Off screen: '+before+' -> '+after);
  assert.match(after,/°\/h/);
  assert.notEqual(before.split(' · ')[0],after.split(' · ')[0]);
  await offset(-20);
  assert.equal(await reading(),before);
  assert.equal(await evaluate('connections'),hiddenCount);
  await point(original);
  await wait(`connections>${hiddenCount}`);
  assert.equal(await reading(),before);
});

test('pan through Leo',async t=>{
  const {evaluate}=await open(t,1280);
  const ms=await evaluate(`(async()=>{${scene}
    const {renderer}=await import(new URL('renderer.js',base));
    const draw=renderer(document.createElement('canvas')),times=[];
    for(let i=-5;i<30;i++) {
      view.az=180+i;
      const start=performance.now();
      draw.background(view,chart,null,0);draw.frame(view,[]);draw.nearest(640,360,true);
      if(i>=0) times.push(performance.now()-start);
    }
    return times.sort((a,b)=>a-b)[15];
  })()`);
  assert.ok(ms>0);t.diagnostic('Median '+ms.toFixed(1)+' ms');
});

for(const width of [1280,360]) test('measure and clear at '+width,async t=>{
  const {evaluate,click,wait,send}=await open(t,width);
  const [a,b]=await evaluate(`(async()=>{${scene}
    return ['75 Leo','Regulus'].map(name=>camera(view,innerWidth,innerHeight)(...chart.points.find(p=>p.name===name).at));
  })()`);
  await click(a);
  assert.equal(await evaluate('detail.open && objectName.textContent'),'75 Leo');
  await evaluate('dismiss.click()');
  const tap=async([x,y])=>{
    await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
    await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  if(width===360) await send('Emulation.setTouchEmulationEnabled',{enabled:true});
  const pick=width===360?tap:click;
  const press=async id=>pick(await evaluate(`(()=>{
    const el=document.getElementById('${id}');el.scrollIntoView({block:'center'});
    const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];
  })()`));
  const start=async()=>{
    await press('discover');await wait('startRuler.offsetWidth>0');
    await press('startRuler');await wait('!ruler.hidden && rulerValues.textContent.includes("first")');
  };
  await start();await press('clearRuler');await wait('ruler.hidden');
  await start();await pick(a);await wait('rulerValues.textContent.includes("second")');
  await press('clearRuler');await wait('ruler.hidden');
  await start();await pick(a);await wait('rulerValues.textContent.includes("second")');
  await pick(b);await wait('rulerNames.textContent.includes("Regulus") && rulerValues.textContent.includes("°")');
  await press('clearRuler');await wait('ruler.hidden');
  await click(a,8);
  await wait('!document.querySelector("#ruler").hidden');
  await click(a);
  assert.match(await evaluate('ruler.innerText'),/second/i);
  await evaluate(`{
    const proto=CanvasRenderingContext2D.prototype,stroke=proto.stroke;
    window.arrows=window.linesDrawn=0;
    proto.stroke=function(...args){
      if(this.canvas.id==='sky' && this.strokeStyle==='#c6e7ff') {
        if(this.getLineDash().join()==='3,5') linesDrawn++;
        if(this.getTransform().b!==0) arrows++;
      }
      return stroke.apply(this,args);
    };
  }`);
  await click(b);
  await wait('ruler.innerText.includes("Regulus") && ruler.innerText.includes("°")');
  assert.ok(await evaluate('arrows>=2 && linesDrawn>=1'));
  const toggleStars=()=>evaluate(`skyLayers.click();document.querySelector('[data-layer="showStars"]').click();document.querySelector('#close').click()`);
  const measured=await evaluate('rulerValues.textContent');
  await toggleStars();
  assert.equal(await evaluate('rulerValues.textContent'),measured);
  const hiddenCount=await evaluate('linesDrawn');
  await toggleStars();
  await wait(`linesDrawn>${hiddenCount}`);
  const text=await evaluate('ruler.innerText');
  t.diagnostic(text);
  assert.match(text,/75 Leo/);
  assert.equal(await evaluate('detail.open || ruler.scrollWidth>ruler.clientWidth'),false);
  await evaluate('clock.click()');
  const escape=()=>send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',windowsVirtualKeyCode:27});
  await escape();assert.equal(await evaluate('panel.hidden && !ruler.hidden'),true);
  await escape();await wait('ruler.hidden');
  await click(a,8);await wait('!ruler.hidden');
  await click(await evaluate('(()=>{const r=clearRuler.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()'));
  await wait('ruler.hidden');
  assert.equal(await evaluate('JSON.parse(localStorage["skywindow.v1"]).satellites'),false);
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await evaluate('discover.click();nearTour.click();applyTour.click()');
  await wait('!tour.hidden && !arrival.hidden');
  await click([width/2,360],8);
  await wait('!ruler.hidden');
  await escape();await wait('ruler.hidden');
  assert.equal(await evaluate('tour.hidden'),false);
});

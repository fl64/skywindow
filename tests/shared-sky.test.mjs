import test from 'node:test';
import assert from 'node:assert/strict';
import A from '../vendor/astronomy.js';
import {camera,rad} from '../js/projection.js';
import {windowCode,readWindow,windowMatch,windowStars,nextWindow,skyCode,readCode,distanceKm,zenith,elevationSine,commonStars,remainingMinutes,sharedOpacity} from '../js/shared-sky.js';
import {directionAt} from '../js/search.js';
import {load} from '../js/settings.js';

const paris={lat:48.9,lng:2.3},site={lat:52,lng:13};
const date=new Date('2026-03-20T23:00Z');

test('only the rounded location survives a code exchange',()=>{
  const text=skyCode({...paris,lat:48.8584,lng:2.2945,az:180,floor:71});
  assert.equal(text,'S4K6-GA2C');
  assert.deepEqual(readCode(' s4k6 ga2c '),paris);
  for(const lat of [-85,0,85]) for(const lng of [-180,0,180]) {
    assert.deepEqual(readCode(skyCode({lat,lng})),{lat,lng});
  }
  for(const invalid of ['','test','S4K6-GA2D','S4K6-GA2C1','S!K6-GA2C']) assert.equal(readCode(invalid),null);
  assert.equal(Math.round(distanceKm(site,paris)),831);
  assert.equal(distanceKm(site,site),0);
});

test('both horizon tests agree with the viewer and exclude blocked or low targets',()=>{
  const a=zenith(A,site,date),b=zenith(A,paris,date);
  const stars=Array.from({length:90},(_,i)=>({v:[Math.cos(i),Math.sin(i),0],mag:i/10,seed:i+1}));
  const clear=[];
  let count=0;
  for(const star of stars) {
    const alt=[site,paris].map(s=>directionAt(A,star,s)(date)[1]);
    assert.ok(Math.abs(Math.sin(alt[0]*Math.PI/180)-elevationSine(a,star.v))<1e-10);
    if(Math.min(...alt)>=0) count++;
    if(Math.min(...alt)>=10) clear.push(star);
  }
  const view={showStars:true,fullCatalog:true};
  const result=commonStars(stars,a,b,view,p=>p!==clear[0]);
  assert.equal(result.count,count);
  assert.equal(result.best,clear[1]);
  assert.equal(commonStars(stars,a,a.map(n=>-n),view,()=>true).best,undefined);
  assert.equal(commonStars(stars,a,b,{...view,showStars:false},()=>true).count,0);
  const end=remainingMinutes(A,site,paris,result.best.v,date);
  assert.ok(end>0 && end<1440);
  for(const offset of [end-5,end]) {
    const above=[site,paris].every(s=>directionAt(A,result.best,s)(new Date(+date+offset*60000))[1]>=0);
    assert.equal(above,offset<end);
  }
  assert.equal(remainingMinutes(A,site,paris,[0,0,1],date),Infinity);
});

test('Our sky keeps common stars bright and leaves planets alone',()=>{
  const shared={mode:'sky',up:[1,0,0],strength:1,seed:1};
  const a={seed:1,v:[1,0,0]},b={seed:2,v:[-1,0,0]};
  assert.equal(sharedOpacity(shared,a),1);
  assert.ok(sharedOpacity(shared,b)<.2);
  assert.equal(sharedOpacity(shared,{body:'Moon'}),1);
  assert.equal(sharedOpacity({...shared,mode:'star',seed:2},b),1);
  assert.equal(sharedOpacity(null,b),1);
});

test('new sites start with both maps and saved choices survive',t=>{
  const view=load();
  assert.ok(view.city && view.ground && view.roads);
  globalThis.localStorage={getItem:()=>JSON.stringify({...site,city:false,ground:false,roads:false})};
  t.after(()=>{delete globalThis.localStorage;});
  const saved=load();
  assert.ok(!saved.city && !saved.ground && !saved.roads);
});

const frame={az:180,alt:45,fov:90};
test('window codes preserve rounded geometry, reject typos and omit observer details',()=>{
  const text=windowCode({...site,floor:99,lat:52.0123,heights:{7:42}},frame,16/9);
  assert.equal(text,windowCode(site,frame,16/9));
  assert.deepEqual(readWindow(text.toLowerCase()),{...site,...frame,vertical:58.7});
  assert.match(text,/^[A-Z0-9]{4}(-[A-Z0-9]{4}){3}$/);
  const old='W1-4TSG0M50W417212C12C-NN';
  const compact='4TSG-0714-WA4S-2C41';
  assert.deepEqual(readWindow(old),readWindow(compact.replaceAll('-',' ')));
  assert.equal(windowCode(readWindow(old),readWindow(old),1),compact);
  for(const value of [skyCode(site),'',text.slice(1),text+'0',old.replace('W1','W3'),compact.slice(0,-1)+'0',text.slice(0,-1)+'!']) {
    assert.equal(readWindow(value),null);
  }
  assert.equal(readCode(text),null);
});

test('compact codes keep angular precision across the full Home range',()=>{
  for(const lat of [-85,85]) for(const lng of [-180,180]) {
    for(const az of [0,204.8,359.9]) for(const alt of [-85,0,90]) for(const fov of [.1,125]) {
      const view={lat,lng,az,alt,fov};
      assert.deepEqual(readWindow(windowCode(view,view,1)),{...view,vertical:fov});
    }
  }
});

test('both window planes agree with independent screen projections across north',()=>{
  const a={...site,az:355,alt:35,fov:70,vertical:45},b={...paris,az:8,alt:25,fov:47,vertical:75};
  const match=windowMatch(A,a,b,date),reverse=windowMatch(A,b,a,date);
  function inside(frame,star) {
    const [az,alt]=directionAt(A,star,frame)(date);
    const h=Math.tan(frame.vertical*rad/2)/Math.tan(frame.fov*rad/2);
    const xy=camera(frame,1,h)(az,alt);
    return !!xy && alt>=0 && xy[0]>=0 && xy[0]<=1 && xy[1]>=0 && xy[1]<=h;
  }
  let hits=0;
  for(let i=0;i<500;i++) {
    const z=Math.sin(i*.25),r=Math.cos(i*.25),star={v:[r*Math.cos(i),r*Math.sin(i),z]};
    const expected=inside(a,star) && inside(b,star);
    assert.equal(match(star.v),expected);
    assert.equal(reverse(star.v),expected);
    if(expected) hits++;
  }
  assert.ok(hits>0 && hits<500);
});

test('scan finds the first sampled match, respects limits and stops on cancellation',async()=>{
  const star={v:[1,0,0],mag:2,seed:1};
  const at=directionAt(A,star,site);
  let t=+date;
  while(at(new Date(t))[1]<15) t+=3600000;
  const [az,alt]=at(new Date(t));
  const window={...site,az,alt,fov:1,vertical:1};
  const stars=[{...star,mag:5,seed:2},star],view={limit:4};
  const ctrl=new AbortController();
  const result=await nextWindow(A,stars,window,window,new Date(t-600000),view,ctrl.signal);
  assert.equal(+result.time,t);
  assert.equal(result.best,star);
  assert.equal(result.count,1);
  const match=windowMatch(A,window,window,new Date(t));
  assert.equal(windowStars(stars,match,{fullCatalog:true}).count,2);
  assert.equal(sharedOpacity({mode:'windows',match,strength:1},star),1);
  assert.ok(sharedOpacity({mode:'windows',match,strength:1},{...star,v:[-1,0,0]})<.2);
  const opposite={...window,az:(az+180)%360,alt:-alt};
  assert.equal(await nextWindow(A,stars,window,opposite,date,view,ctrl.signal),undefined);
  ctrl.abort();
  assert.equal(await nextWindow(A,stars,window,window,new Date(t-600000),view,ctrl.signal),undefined);
});

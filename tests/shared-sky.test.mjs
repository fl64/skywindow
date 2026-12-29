import test from 'node:test';
import assert from 'node:assert/strict';
import A from '../vendor/astronomy.js';
import {skyCode,readCode,distanceKm,zenith,elevationSine,commonStars,remainingMinutes,sharedOpacity} from '../js/shared-sky.js';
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

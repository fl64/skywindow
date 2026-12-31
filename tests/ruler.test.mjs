import test from 'node:test';
import assert from 'node:assert/strict';
import Astronomy from '../vendor/astronomy.js';
import {angle,physical,approach,ruler} from '../js/ruler.js';

test('angles wrap north and remain finite at the poles',()=>{
  assert.ok(Math.abs(angle([359,0],[1,0])-2)<1e-10);
  assert.ok(angle([10,90],[190,90])<1e-10);
  assert.equal(angle([0,0],[180,0]),180);
  assert.equal(angle([0,0],[0,0]),0);
});

test('physical separation needs both ranges in the same units',()=>{
  assert.equal(physical(90,3,4),5);
  assert.equal(physical(0,100,150),50);
  assert.equal(physical(1,1,null),undefined);
});

test('only bracketed future minima count, never a boundary or a data gap',()=>{
  assert.deepEqual(approach([4,3,2,3,4],0,1000),{time:2000,angle:2});
  for(const series of [[3,2,1],[1,1,1],[1,2,3],[3,2,null,3]]) assert.equal(approach(series,0,1000),undefined);
});

const star={name:'A',seed:42,v:[1,0,0]},sat={name:'B',id:42,trail:[]};
const view={lat:52,lng:13,eye:1.5};
test('reselecting a marker waits for another; old satellite data cannot return after clear',()=>{
  globalThis.Astronomy=Astronomy;
  const r=ruler(),messages=[];
  r.pick(star);r.pick({...star});assert.equal(r.waiting,true);
  const draw=()=>r.frame(view,Date.UTC(2026,1,1),1,m=>messages.push(m));
  r.pick(sat);draw();draw();assert.equal(messages.length,1);
  r.clear();assert.equal(r.active,false);
  r.pick(star);r.pick(sat);draw();
  assert.equal(r.receive(messages[0].key,{}),false);
  assert.equal(r.receive(messages[1].key,null),true);
});

test('two asynchronous paths follow simulation time, pause, reversal and a clock jump',()=>{
  const r=ruler(),requests=[];
  r.pick(sat);r.pick({...sat,id:43});
  const frame=time=>r.frame(view,time,1,m=>requests.push(m));
  assert.equal(frame(0).speed,undefined);
  assert.equal(requests.length,2);
  for(const {id,key} of requests.reverse()) {
    const points=Array.from({length:241},(_,i)=>[id===42?0:i-125,0]);
    r.receive(key,{center:0,step:1000,points});
  }
  const first=frame(0);
  assert.equal(first.minimum.time,5000);
  assert.equal(first.minimum.angle,0);
  assert.ok(first.speed<0);
  assert.deepEqual(frame(0),first);
  assert.ok(frame(6000).speed>0);
  assert.equal(frame(6000).minimum,undefined);
  assert.equal(frame(3600000).speed,undefined);
  assert.equal(requests.length,4);
});

test('Discover can cancel before picking; hidden orbit ranges come from the current sample',()=>{
  const r=ruler(),requests=[];
  const frame=time=>r.frame(view,time,1,m=>requests.push(m));
  r.start();
  assert.ok(r.active && r.waiting);
  assert.match(frame(0).text,/first/i);
  r.clear();
  assert.ok(!r.active && !r.waiting);
  r.start();r.pick({...sat,distance:500});r.pick({...sat,id:43,distance:500});
  assert.match(frame(0).text,/unavailable/i);
  for(const {id,key} of requests) {
    const points=Array.from({length:241},(_,i)=>[0,-20,id===42?400:480+i]);
    r.receive(key,{center:0,step:1000,points});
  }
  assert.match(frame(0).text,/200 km/);
  assert.match(frame(1000).text,/201 km/);
  assert.match(frame(3600000).text,/unavailable/i);
  assert.ok(r.active);
});

test('each new endpoint replaces the oldest and discards late orbit replies',()=>{
  globalThis.Astronomy=Astronomy;
  const r=ruler(),requests=[];
  const frame=()=>r.frame(view,Date.UTC(2026,1,1),1,m=>requests.push(m));
  r.start();r.pick(sat);r.pick(star);
  assert.equal(frame().title,'B ↔ A');
  const next={name:'C',seed:43,v:[0,1,0]};
  r.pick(next);r.pick({...next});
  assert.equal(frame().title,'A ↔ C');
  assert.equal(r.receive(requests[0].key,{}),false);
  assert.match(frame().text,/90°/);
  r.clear();r.start();
  assert.equal(frame().pair.length,0);
});

test('Moon and a star have different angular rates and two apparent directions',()=>{
  globalThis.Astronomy=Astronomy;
  const r=ruler(),time=Date.UTC(2026,11,27,1,40,40);
  r.pick(star);r.pick({body:'Moon',name:'Moon'});
  const initial=r.frame(view,time,1);
  assert.ok(Math.abs(initial.speed)>1e-9);
  assert.equal(initial.next.length,2);
  assert.notDeepEqual(r.frame(view,time+600000,1).next,initial.next);
});

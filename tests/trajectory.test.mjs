import test from 'node:test';
import assert from 'node:assert/strict';
import Astronomy from '../vendor/astronomy.js';
import {selection,prediction,spacing,sampleArc,drawArc,placeHint,movingMarker} from '../js/trajectory.js';

const star={seed:35907,v:[0,1,0]},moon={body:'Moon'};
test('dwell follows identity, Track wins and Clean sky resets hover',()=>{
  const s=selection();
  s.point(star,0);
  assert.equal(s.ready(499),false);
  s.point(moon,499);
  s.point({...moon},900);
  assert.equal(s.update(998).item,undefined);
  assert.equal(s.update(999).alpha,0);
  assert.equal(s.update(1089).alpha,.5);
  assert.equal(s.update(1179).alpha,1);
  s.point(null,1200);
  s.update(1200);
  assert.equal(s.update(1325).alpha,.5);
  assert.equal(s.update(1450).item,null);
  s.point(moon,1500);
  assert.equal(s.update(2100,star,false,true).item,star);
  assert.equal(s.update(2200,star,true).item,undefined);
  assert.equal(s.update(2300).item,undefined);
  assert.equal(s.update(2400,star,false,true).alpha,1);
});

test('a redraw cannot retarget a completed hover without a pointer event',()=>{
  const s=selection();
  s.point(star,0);
  assert.equal(s.drifted(null),false);
  s.update(500,null,false,true);
  assert.equal(s.drifted({...star}),false);
  assert.equal(s.drifted(null),true);
  assert.equal(s.drifted(moon),true);
  assert.equal(s.update(5000).item,star);
  s.point(moon,5001);
  assert.equal(s.drifted(null),false);
  assert.equal(s.update(5501).item,moon);
});

test('hint avoids long segments and keeps a clear side on subsequent frames',()=>{
  const hint={x:500,y:300,w:1000,h:600,width:250,height:110};
  const horizontal=[[[0,300],[1000,300]]];
  const initial=placeHint(hint,horizontal,[]);
  assert.equal(initial.side,0);
  const moved=placeHint(hint,[[[500,0],[500,600]]],[]);
  assert.ok(moved.right<500 || moved.left>500);
  assert.equal(placeHint({...hint,side:moved.side},horizontal,[]).side,moved.side);
  const tick={options:[[490,530,215]]};
  assert.notEqual(placeHint(hint,horizontal,[tick]).side,0);
  tick.options.push([490,530,325]);
  assert.equal(placeHint(hint,horizontal,[tick]).side,0);
});

test('screen speed chooses the time grid',()=>{
  assert.deepEqual([.01,.05,.2].map(n=>spacing(n,false)),[3600,1800,600]);
  assert.deepEqual([2,10,50,100].map(n=>spacing(n,true)),[60,10,2,1]);
});

test('only the latest request may supply samples, including after A to B to A',()=>{
  const cache=prediction(),messages=[];
  const request=(id,lat=52,fov=90,rev=1,time=0)=>cache.get({id,trail:[]},{lat,fov},time,rev,m=>messages.push(m));
  request(1);request(2);request(1);request(1,51);request(1,51,30);request(1,51,30,2);
  assert.equal(messages.length,6);
  for(const {key} of messages.slice(0,-1)) assert.equal(cache.receive(key,{}),false);
  const arc=sampleArc(0,1000,t=>[+t,0]);
  assert.ok(cache.receive(messages.at(-1).key,arc));
  assert.equal(request(1,51,30,2,1000).points,arc.points);
  assert.equal(request(1,51,30,2,90000),undefined);
  cache.get(null);
  assert.equal(cache.receive(messages.at(-1).key,arc),false);
});

test('the current instant moves across cached samples for each kind of slow target',()=>{
  globalThis.Astronomy=Astronomy;
  const cache=prediction(),view={lat:52,lng:13,fov:90},time=Date.UTC(2026,11,27);
  for(const item of [star,moon,{body:'Jupiter'},{body:'Sun'}]) {
    const arc=cache.get(item,view,time,1);
    assert.ok(arc.points.every(p=>p.every(Number.isFinite)));
    const moved=cache.get(item,view,time+60000,1);
    assert.equal(moved.points,arc.points);
    assert.equal(moved.time,time+60000);
  }
});

test('a moving name requires the same visible object in the new frame',()=>{
  for(const item of [star,moon,{trail:[],id:25544}]) {
    const next={...item,x:70,y:50};
    assert.equal(movingMarker(item,[{name:item.name},next]),next);
    assert.equal(movingMarker(item,[]),undefined);
  }
});

test('the moving name yields to Science and disappears behind roofs',()=>{
  const arc=sampleArc(0,120000,t=>[450+t/30000,90]);
  const marker={name:'66 Aur',x:450,y:90};
  const names=[];
  const ctx={save(){},restore(){},setLineDash(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},
    measureText:()=>({width:36}),fillText(text,x,y){if(text===marker.name) names.push([x,y,this.globalAlpha]);}};
  const draw=(labels,covered=()=>false)=>drawArc(ctx,{...arc,time:0,alpha:.5,marker},(x,y)=>[x,y],900,200,covered,labels,false);
  draw([[456,492,85,marker.name]]);
  draw([],()=>true);
  assert.deepEqual(names,[]);
  draw([]);
  assert.deepEqual(names,[[432,72,.41]]);
});

test('time labels avoid other captions, roofs and the horizon',()=>{
  const arc=sampleArc(0,120000,t=>[450+t/30000,30]);
  const texts=[];
  const ctx={save(){},restore(){},setLineDash(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},
    measureText:()=>({width:36}),fillText:(text,x,y)=>texts.push({x,y})};
  drawArc(ctx,{...arc,time:0,alpha:1},(x,y)=>[x,y],900,40,x=>x>550,[[400,500,18]],false);
  assert.ok(texts.length);
  assert.ok(texts.every(({x,y})=>x+36<400 && y<40));
});

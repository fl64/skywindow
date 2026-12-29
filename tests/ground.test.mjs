import test from 'node:test';
import assert from 'node:assert/strict';
import {groundRay,groundTones,streetCamera} from '../js/ground.js';
import {camera,rad} from '../js/projection.js';
import {skyline} from '../js/horizon.js';
test('ground coordinates match building bases across north at both eye heights',()=>{
  for(const eye of [1.5,31.5]) for(const az of [355,5]) {
    const view={eye,az,alt:-12,fov:85};
    const row={height:24,nearest:60,box:{east:8,west:-8,south:60,north:70},light:[0,10,10,10,10],ring:[[-8,60],[8,60],[8,70],[-8,70],[-8,60]]};
    const profile=skyline([row],view,800,600);
    const [x,y]=camera(view,800,600)(0,-Math.atan(eye/60)/rad);
    const [east,north]=groundRay(view,800/600)(x/800,y/600);
    assert.ok(Math.hypot(east,north-60)<1e-8);
    assert.ok(profile.contacts.length);assert.equal(profile.at(x,y-2),row);assert.equal(profile.at(x,y+2),undefined);
  }
});
test('optional light changes wall pixels but not depth or ownership',()=>{
  const view={eye:5,az:0,alt:0,fov:80};
  const row={height:24,nearest:60,box:{east:16,west:-16,south:60,north:70},light:[0,10,10,10,10],ring:[[-16,60],[16,60],[16,70],[-16,70],[-16,60]]};
  const dark=skyline([row],view,800,600),lit=skyline([row],{...view,windowLight:.75},800,600);
  assert.ok(lit.pixels.some((v,i)=>i%4===0 && v>150));
  assert.deepEqual(dark.labels,lit.labels);
  assert.ok(dark.pixels.every((v,i)=>i%4!==3 || v===lit.pixels[i]));
});
test('a slow turn keeps the address on the same visible facade',()=>{
  const row={height:24,nearest:60,box:{east:16,west:-16,south:60,north:70},light:[0,10,10,10,10],ring:[[-16,60],[16,60],[16,70],[-16,70],[-16,60]]};
  let previous;
  for(let i=-100;i<=100;i+=2) {
    const profile=skyline([row],{eye:5,az:i/100,alt:10,fov:80},800,600);
    const {x,y}=profile.labels[0];
    assert.equal(profile.at(x,y),row);
    if(previous) assert.ok(Math.abs(x-previous)<=2,`${previous} to ${x}`);
    previous=x;
  }
});
test('ground light follows sky tint and haze without a warm daylight base',()=>{
  const night={day:0,twilight:0,moonlight:0,mist:[33,54,81],haze:0};
  const dark=groundTones(night),misty=groundTones({...night,haze:1});
  assert.deepEqual(dark.near,misty.near);
  assert.ok(misty.far[2]>dark.far[2]);
  const noon=groundTones({...night,day:1,mist:[205,230,239]});
  assert.ok(noon.near[2]>noon.near[0] && noon.near[0]>dark.near[0]);
  assert.ok(groundTones({...night,twilight:1,mist:[216,160,155]}).near[0]>dark.near[0]);
});
test('near road geometry clips behind the viewer and stays on the ground plane',()=>{
  const view={eye:9,az:0,alt:-25,fov:66};
  const {polygon}=streetCamera(view,1000,880),ray=groundRay(view,1000/880);
  const ring=polygon([[-3,-50],[3,-50],[3,40],[-3,40]]);
  assert.equal(ring.length,4);
  for(const [x,y] of ring) {
    const [east,north]=ray(x/1000,y/880);
    assert.ok(Math.abs(Math.abs(east)-3)<1e-6 && north<=40.00001);
  }
  assert.deepEqual(polygon([[0,-50],[1,-50],[1,-60]]),[]);
});

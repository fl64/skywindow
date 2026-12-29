import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import S from '../vendor/satellite.js';
import A from '../vendor/astronomy.js';
import {reflection,flareWindow,searchFlares} from '../js/flares.js';

test('a sunlit plate reflects toward the observer, but a shadow cannot flare',()=>{
  const p={x:6900,y:0,z:0},observer={x:6300,y:-800,z:0};
  assert.equal(reflection(p,observer,{x:-1,y:0,z:0}),Infinity);
  assert.equal(reflection(p,observer,{x:1,y:0,z:0}),Infinity);
  const sun={x:-.3,y:Math.sqrt(.91),z:0};
  assert.ok(reflection(p,{x:6600,y:-1000*sun.y,z:0},sun)<.001);
});

test('both edges must be clear and complete',()=>{
  const at=time=>({time,angle:Math.abs(time)/4000,clear:true});
  const event=flareWindow(at,3000);
  assert.ok(Math.abs(event.start+12000)<10 && Math.abs(event.end-12000)<10);
  assert.ok(Math.abs(event.peak)<100);
  assert.equal(flareWindow(time=>({...at(time),clear:time<5000}),3000),undefined);
  assert.equal(flareWindow(time=>time>5000?{angle:Infinity}:at(time),0),undefined);
  assert.equal(flareWindow(time=>({...at(time),angle:2.4}),0),undefined);
});

test('a real Starlink orbit has a local peak, respects roofs and expires',()=>{
  const row=JSON.parse(readFileSync(new URL('../data/satellites.json',import.meta.url))).find(r=>r.OBJECT_NAME==='STARLINK-4339');
  const record={name:row.OBJECT_NAME,row,id:row.NORAD_CAT_ID,epoch:Date.parse(row.EPOCH+'Z')};
  const site={lat:52,lng:13,eye:1.5,heights:{}};
  const time=Date.parse('2026-12-27T15:00Z');
  const find=(blocks=[],t=time,r=record)=>searchFlares(S,A,[r],site,blocks,t);
  const [event]=find();
  assert.ok(event.start<event.peak && event.peak<event.end);
  assert.ok(Math.abs(event.peak-Date.parse('2026-12-27T18:58:04Z'))<1000);
  for(const time of [event.start,event.end]) assert.ok(Math.abs(event.points.find(p=>p.time===time).angle-3)<.01);
  const wall={id:1,height:100,nearest:10,ring:[[-10,-100],[-10,100]]};
  assert.ok(!find([wall]).some(e=>e.peak===event.peak));
  assert.equal(find([],time+4*86400000),null);
  assert.equal(find([],time,{...record,name:'IRIDIUM 106'}),null);
});

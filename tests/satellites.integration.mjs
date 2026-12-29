import test from 'node:test';
import assert from 'node:assert/strict';
import satellite from '../vendor/satellite.js';
import Astronomy from '../vendor/astronomy.js';
import {readFileSync} from 'node:fs';
Object.assign(globalThis,{satellite,Astronomy});
const {positions,lifetime}=await import('../js/satellites.js');
const row=JSON.parse(readFileSync(new URL('../data/satellites.json',import.meta.url))).find(r=>r.NORAD_CAT_ID===25544);
const epoch=Date.parse(row.EPOCH.replace(/Z?$/,'Z'));
const record={row,epoch,id:25544,name:'ISS'};
const site={lat:52,lng:13,floor:1};
test('orbits expire in both directions and remain searchable below the horizon',()=>{
  for(const sign of [-1,1]) assert.equal(positions([record],site,new Date(epoch+sign*lifetime),true).length,0);
  const [p]=positions([record],site,new Date(epoch),true);
  assert.ok(p.height>300 && p.height<500);assert.equal(p.name,'ISS');
  assert.equal(positions([record],site,new Date(epoch)).length,Number(p.at[1]>=0));
});
test('a short tail uses the earlier orbit, not the camera movement',()=>{
  const t=new Date(epoch),state=satellite.propagate(satellite.json2satrec(row),t);
  const sub=satellite.eciToGeodetic(state.position,satellite.gstime(t));
  const observer={...site,lat:sub.latitude*180/Math.PI,lng:sub.longitude*180/Math.PI};
  const [past]=positions([record],observer,new Date(epoch-2000));
  const [now]=positions([record],{...observer,tails:true,az:100},t);
  assert.deepEqual(now.past,past.at);
  assert.equal(positions([record],observer,t)[0].past,undefined);
});

test('individual lookups use propagated velocity and catalog mean motion',()=>{
  const [sat]=positions([record],site,new Date(epoch),true);
  assert.equal(sat.designator,'1998-067A');
  assert.ok(sat.speed>26000 && sat.speed<29000);
  assert.equal(sat.period,1440/row.MEAN_MOTION);
});

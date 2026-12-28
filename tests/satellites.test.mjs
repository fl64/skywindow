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

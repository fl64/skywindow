import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {worldHosts,visibleHosts,worldStory} from '../js/worlds.js';

const file=JSON.parse(readFileSync(new URL('../data/worlds.json',import.meta.url)));
test('each HWC candidate appears under a single host with the original sample',()=>{
  const systems=worldHosts(file),planets=systems.flatMap(s=>s.planets);
  assert.equal(systems.length,58);
  assert.equal(planets.filter(p=>p.sample===1).length,29);
  assert.equal(planets.filter(p=>p.sample===2).length,41);
  const trappist=systems.find(s=>s.name==='TRAPPIST-1');
  assert.deepEqual(trappist.planets.map(p=>p.name.at(-1)),['d','e','f','g']);
  assert.ok(Math.abs(Math.hypot(...trappist.v)-1)<1e-10);
  assert.match(worldStory(trappist,new Date('2026-12-01Z')),/40.5 light-years/);
  assert.ok(systems[0].planets[0].estimated);
  assert.equal(visibleHosts(systems,{horizontal:()=>[15,-.1]}).length,0);
  assert.equal(visibleHosts(systems,{horizontal:()=>[35,30]}).length,58);
});

test('reject partial or invalid data instead of hiding the sky',()=>{
  assert.throws(()=>worldHosts({...file,hosts:file.hosts.slice(1)}));
  const copy=structuredClone(file);
  copy.hosts[0].dec=91;
  assert.throws(()=>worldHosts(copy));
});

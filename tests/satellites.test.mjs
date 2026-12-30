import test from 'node:test';
import assert from 'node:assert/strict';
const {orbits,movingSatellites}=await import('../js/satellites.js');

test('local viewer never sends a missing orbit request to an external provider',async t=>{
  const calls=[];
  t.mock.method(globalThis,'fetch',async url=>{
    calls.push(url);
    return {ok:false,status:404};
  });
  await assert.rejects(orbits(),/orbits/);
  assert.deepEqual(calls,['data/satellites.json']);
});

const point=(id,az,alt)=>({id,at:[az,alt],distance:500,past:[az,alt-1]});

test('motion crosses north and the zenith and never mutates orbit samples',()=>{
  const previous=[point(1,359.9,30),point(2,0,89.7)];
  const current=[point(2,0,89.9),point(1,0,30)];
  const draw=movingSatellites(previous,current,500);
  const [high,north]=draw(500);
  assert.ok(Math.abs(high.at[0]-180)<.001 && high.at[1]>89.89);
  assert.ok(Math.abs(north.at[0]-.1)<.001 && Math.abs(north.past[0]-.1)<.001);
  assert.deepEqual(current,[point(2,0,89.9),point(1,0,30)]);
  assert.equal(draw(0),current);
});

test('new, setting and stale markers respect the latest sample and prediction limit',()=>{
  const previous=[point(1,0,.3),point(2,0,30),point(3,10,20)];
  const current=[point(1,0,.1),point(2,.1,30),point(4,40,40)];
  const draw=movingSatellites(previous,current,500);
  assert.deepEqual(draw(400).map(p=>p.id),[2,4]);
  assert.deepEqual(draw(400)[1],current[2]);
  const limit=structuredClone(draw(750));
  assert.deepEqual(draw(1500),limit);
  for(const gap of [-500,0,1501]) assert.equal(movingSatellites(previous,current,gap)(250),current);
});

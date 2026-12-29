import test from 'node:test';
import assert from 'node:assert/strict';
const {orbits}=await import('../js/satellites.js');

test('local viewer never sends a missing orbit request to an external provider',async t=>{
  const calls=[];
  t.mock.method(globalThis,'fetch',async url=>{
    calls.push(url);
    return {ok:false,status:404};
  });
  await assert.rejects(orbits(),/orbits/);
  assert.deepEqual(calls,['data/satellites.json']);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {groundRay} from '../js/ground.js';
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

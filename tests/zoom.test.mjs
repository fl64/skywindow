import test from 'node:test';
import assert from 'node:assert/strict';
import {zoomAngle,zoomLevel,framing,wheelMotion} from '../js/projection.js';
test('zoom starts at the displayed width and has no dead zone',()=>{
  for(const [w,h] of [[320,760],[1600,900]]) {
    const frame=framing({windowMode:true,ceiling:35,fov:125,autoAlt:true,floor:1},w,h);
    const z=zoomLevel(frame.fov);
    assert.ok(Math.abs(zoomAngle(z)-frame.fov)<1e-8);
    assert.ok(zoomAngle(z+1)<frame.fov && zoomAngle(z-1)>frame.fov);
  }
  for(let i=1;i<=100;i++) assert.ok(zoomAngle(i)<zoomAngle(i-1));
});
test('dominant wheel axis and Shift select a single action',()=>{
  const wheel={deltaX:2,deltaY:-100,deltaMode:0};
  assert.deepEqual(wheelMotion(wheel,1000),{zoom:4});
  assert.deepEqual(wheelMotion({...wheel,shiftKey:true},1000),{pan:-.1});
  assert.deepEqual(wheelMotion({...wheel,deltaX:140},1000),{pan:.14});
  assert.deepEqual(wheelMotion({...wheel,deltaMode:1,deltaY:3},1000),{zoom:-1.92});
});

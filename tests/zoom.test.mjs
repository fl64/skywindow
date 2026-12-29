import test from 'node:test';
import assert from 'node:assert/strict';
import {zoomAngle,zoomLevel,framing,wheelMotion,camera,zoomAt} from '../js/projection.js';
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

test('wheel zoom preserves an off-axis ray across north and on reversal',()=>{
  const frame={az:358,alt:35,fov:90};
  const point=[18,42],pixel=camera(frame,1280,720)(...point);
  let view=frame;
  for(const fov of [65,40,15,5,15,40,65,90]) {
    view=zoomAt(view,fov,...pixel,1280,720);
    const [x,y]=camera(view,1280,720)(...point);
    assert.ok(Math.hypot(x-pixel[0],y-pixel[1])<1e-7);
    if(fov===5) assert.ok(view.az<20);
  }
  assert.ok(Math.abs(view.az-frame.az)<1e-7 && Math.abs(view.alt-frame.alt)<1e-7);
});

test('zoom starts at the effective window tilt and stays finite at the poles',()=>{
  const frame=framing({windowMode:true,ceiling:35,fov:125,autoAlt:true,floor:1,az:30},360,720);
  const next=zoomAt(frame,8,180,360,360,720);
  assert.ok(Math.abs(next.alt-frame.alt)<1e-8 && next.az===frame.az);
  for(const alt of [-85,85]) for(const fov of [5,125]) {
    const result=zoomAt({az:0,alt,fov:50},fov,950,alt>0?100:500,1000,600);
    assert.ok(result.alt>=-85 && result.alt<=85 && result.az>=0 && result.az<360);
  }
});

test('a tilt clamp does not flip the bearing near the vertical meridian',()=>{
  const view={az:20,alt:85,fov:50};
  for(const x of [499,500,501]) assert.equal(zoomAt(view,5,x,100,1000,600).az,20);
});

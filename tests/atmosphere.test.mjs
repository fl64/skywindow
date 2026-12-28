import test from 'node:test';
import assert from 'node:assert/strict';
import {atmosphere,visibility,skyPixels} from '../js/atmosphere.js';
import {appearanceDefaults as defaults} from '../js/settings.js';
import {homeFrame} from '../js/projection.js';
const view={...defaults,az:0,alt:0,fov:60};
const light=(el,skyMode='natural',phase=1)=>atmosphere({...view,skyMode},{points:[{body:'Sun',at:[0,el]},{body:'Moon',at:[90,45],phase}]});
test('visibility follows solar elevation, mode and lunar phase',()=>{
  const star={at:[180,30],mag:3};
  assert.equal(visibility(light(30),star),0);
  for(const mode of ['celestial','night']) assert.equal(visibility(light(30,mode),star),1);
  assert.equal(light(-20,'natural',0).moonlight,0);
  assert.equal(light(-20).moonlight,1);
  for(let i=-20;i<20;i++) assert.ok(visibility(light(i),star)>=visibility(light(i+1),star));
});
test('sunset is warmer toward the Sun',()=>{
  const warmth=az=>{const [r,,b]=skyPixels(light(-2),{...view,az},1,1,1);return r-b;};
  assert.ok(warmth(0)>warmth(180));
});
test('home crosses north in either direction',()=>{
  const a={...view,az:355},b={...view,az:5};
  assert.equal(homeFrame(a,b,.5).az,0);assert.equal(homeFrame(b,a,.5).az,0);
});

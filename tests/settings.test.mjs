import {load,presentation} from '../js/settings.js';
import test from 'node:test';
import assert from 'node:assert/strict';
test('legacy settings survive display overrides',()=>{
  globalThis.localStorage={getItem:()=>JSON.stringify({science:true,grid:true,trails:true,addresses:true,heights:{137:18}})};
  const view=load();assert.equal(view.mode,'science');
  const ambient=presentation({...view,mode:'ambient'});
  assert.ok(!ambient.info && !ambient.grid && !ambient.trails && !ambient.lines);
  assert.ok(view.info && view.grid && view.trails && view.addresses);
  assert.equal(view.heights[137],18);
  delete globalThis.localStorage;
  assert.equal(load().mode,'explore');
});

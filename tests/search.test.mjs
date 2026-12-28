import test from 'node:test';
import assert from 'node:assert/strict';
import {matches,obstruction} from '../js/search.js';
test('catalog search accepts compact HIP identifiers',()=>{
  const vega={seed:91262,name:'Vega'};
  assert.equal(matches([vega],'hip91262')[0],vega);
  assert.equal(matches([vega],' VEGA ')[0],vega);
});
test('off-camera visibility uses the corrected height and facing direction',()=>{
  const rows=[{id:1,height:12,nearest:10,ring:[[-2,10],[2,10],[2,15],[-2,15],[-2,10]]}];
  const view={eye:13.5,heights:{}};
  assert.equal(obstruction([0,5],rows,view),'');
  view.heights[1]=18;
  assert.equal(obstruction([0,5],rows,view),'Hidden behind a building');
  assert.equal(obstruction([180,5],rows,view),'');
  assert.equal(obstruction([0,-1],rows,view),'Below the horizon');
});

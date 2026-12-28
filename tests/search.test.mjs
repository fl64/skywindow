import test from 'node:test';
import assert from 'node:assert/strict';
import {matches,obstruction,searchRows} from '../js/search.js';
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
import A from '../vendor/astronomy.js';
import {nextClear} from '../js/search.js';
test('a hidden Sun returns after dawn; a southern polar star stays below the horizon',()=>{
  const site={lat:52,lng:13,eye:1.5,heights:{}};
  const date=new Date('2026-03-20T23:00Z');
  const rise=nextClear(A,{body:'Sun'},date,[],site);
  assert.ok(rise>date && +rise-+date<12*3600000);
  assert.equal(nextClear(A,{v:[0,0,-1]},date,[],site),null);
});
test('suggestions prefer clear directions but exact hidden matches stay first',()=>{
  const index=['Sun','Sunrise','Moon'].map(name=>({name,named:true}));
  const describe=item=>({rank:item.name==='Sun'?2:item.name==='Moon'?0:1});
  const names=query=>searchRows(index,query,describe).map(row=>row.item.name);
  assert.deepEqual(names(''),['Moon','Sunrise','Sun']);
  assert.deepEqual(names('sun'),['Sun','Sunrise']);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {surface,localSurfaces} from '../js/surfaces.js';
import {groundData} from '../js/geodata.js';
const a={lat:0,lon:179.999},b={lat:0,lon:-179.999},c={lat:.001,lon:179.999};
const parse=(tags,geometry=[a,b,c,a])=>surface({tags,geometry});
test('closed areas, open roads, actual widths and grade separation',()=>{
  for(const [tags,layer] of [[{natural:'water'},'water'],[{landuse:'grass'},'green'],[{landuse:'residential'},'yards'],[{amenity:'parking'},'parking']]) {
    assert.equal(parse(tags).layer,layer);assert.equal(parse(tags,[a,b,c]),undefined);
  }
  assert.equal(parse({highway:'footway'},[a,b]).layer,'paths');
  assert.equal(parse({highway:'service',width:'4.5 m'},[a,b]).width,4.5);
  assert.equal(parse({highway:'residential'}).area,false);
  for(const tags of [{bridge:'yes'},{tunnel:'yes'},{layer:'-1'}]) assert.equal(parse({...tags,highway:'primary'}),undefined);
  const [road]=localSurfaces([parse({highway:'service'})],{lat:0,lng:a.lon});
  assert.ok(Math.abs(road.points[1][0]-222.39)<.001);
});
test('ground requests require explicit permission and reject partial replies',async t=>{
  let calls=0;
  t.mock.method(globalThis,'fetch',async()=>{calls++;return {ok:true,json:async()=>({remark:'timeout',elements:[]})};});
  const signal=new AbortController().signal;
  assert.equal(await groundData('0.000,0.000',signal,false),null);assert.equal(calls,0);
  await assert.rejects(groundData('0.000,0.000',signal,true),/incomplete/);assert.equal(calls,1);
});

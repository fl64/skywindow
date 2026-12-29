import test from 'node:test';
import assert from 'node:assert/strict';
import {surface,localSurfaces,curbs,pavement} from '../js/surfaces.js';
import {nearestRoad} from '../js/search.js';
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
test('nearby curbs follow road width even when both endpoints are distant',()=>{
  const edges=curbs([{width:6,points:[[-800,60],[800,60],[800,60]]}]);
  assert.equal(edges.length,2);
  assert.deepEqual(edges.map(e=>e[1]),[57,63]);
  for(const [x,y,u,v] of edges) {
    assert.ok(x<0 && u>0 && y===v);
    assert.ok(Math.abs(Math.hypot(x,y)-240)<1e-8);
  }
});
test('road navigation checks walls before the road, not beyond it',()=>{
  const view={eye:12,heights:{}};
  const wall={id:1,height:15,nearest:10,ring:[[-5,10],[5,10],[5,12],[-5,12],[-5,10]]};
  const street=d=>({layer:'roads',points:[[-4,d],[4,d]]});
  assert.equal(nearestRoad([street(20)],[wall],view),undefined);
  assert.equal(nearestRoad([street(6)],[wall],view).distance,6);
  view.heights[1]=5;
  assert.equal(nearestRoad([street(20)],[wall],view),undefined);
  view.heights[1]=4;
  assert.equal(nearestRoad([street(20)],[wall],view).distance,20);
  assert.equal(nearestRoad([{layer:'roads',points:[[-1000,60],[1000,60]]}],[wall],{eye:1.5,heights:{}}).distance>60,true);
});
test('pavement uses meter widths, sidewalks and separate switches',()=>{
  const rows=[{layer:'roads',width:6,sidewalk:'both',lit:true,points:[[-30,20],[30,20]]},
    {layer:'paths',width:2,points:[[0,-10],[0,30]]}];
  const mesh=pavement(rows,{roads:true,paths:true,streetLights:true});
  assert.equal(mesh.edges.length,1);assert.equal(mesh.paths.length,3);
  assert.equal(mesh.lamps.length,2);
  const ys=mesh.roads[0].map(p=>p[1]);
  assert.equal(Math.max(...ys)-Math.min(...ys),6);
  assert.equal(pavement(rows,{paths:true}).paths.length,1);
  assert.equal(pavement(rows,{roads:true}).paths.length,0);
});

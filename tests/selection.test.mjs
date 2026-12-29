import test from 'node:test';
import assert from 'node:assert/strict';
import {pickObject} from '../js/renderer.js';

test('precise selection leaves space between stars without reducing touch targets',()=>{
  const star={x:10,y:0,mag:12};
  assert.equal(pickObject([star],0,0,true),undefined);
  assert.equal(pickObject([star],0,0,false),star);
  assert.equal(pickObject([star],-7,0,false),undefined);
  assert.equal(pickObject([star],7,0,true),star);
});

test('a faint star outside its hit area does not mask a disk',()=>{
  for(const [body,x] of [['Moon',9],['Sun',10]]) {
    const disk={body,x,y:0},star={x:7,y:0};
    assert.equal(pickObject([star,disk],0,0,true),disk);
    assert.equal(pickObject([disk,star],7,0,true),star);
  }
});

test('Explore admits progressively fainter stars at the displayed field of view',()=>{
  for(const [fov,mag] of [[125,5],[90,5],[75,5.5],[60,6],[45,7],[30,8],[22.5,9],[15,10]]) {
    const star={x:6,y:0,mag};
    assert.equal(pickObject([star],0,0,true,fov),star);
    star.mag+=.01;
    assert.equal(pickObject([star],0,0,true,fov),undefined);
    assert.equal(pickObject([star],0,0,false,fov),star);
  }
  const faint={x:6,y:0,mag:14.08};
  for(const fov of [5,2]) assert.equal(pickObject([faint],0,0,true,fov),faint);
  assert.equal(pickObject([faint],0,0,true,10),undefined);
});

test('an excluded star cannot mask a nearby star, planet or satellite',()=>{
  const faint={x:2.5,y:0,mag:7};
  for(const data of [{mag:2},{body:'Neptune',mag:8},{trail:[]}]) {
    const target={...data,x:3,y:0};
    for(const objects of [[target,faint],[faint,target]]) {
      assert.equal(pickObject(objects,0,0,true,90),target);
      assert.equal(pickObject(objects,0,0,true,30),faint);
    }
  }
});

test('Science uses precise star selection without shrinking other targets',()=>{
  const view={science:true,adaptiveSelection:true};
  const faint={x:3,y:0,mag:7},star={x:10,y:0,mag:1};
  assert.equal(pickObject([faint,star],0,0,true,90,view),undefined);
  assert.equal(pickObject([faint],0,0,true,30,view),faint);
  for(const item of [{body:'Mars'},{trail:[]},{layer:'galaxies',mag:9}]) {
    const other={...item,x:10,y:0};
    assert.equal(pickObject([other],0,0,true,90,view),other);
  }
  assert.equal(pickObject([faint],0,0,false,90,view),faint);
  for(const science of [false,true]) {
    const off={science,adaptiveSelection:false};
    assert.equal(pickObject([faint],0,0,true,90,off),faint);
    assert.equal(pickObject([faint],-3.01,0,true,90,off),undefined);
  }
});

test('the brighter star wins an equal-distance tie in either catalog order',()=>{
  const a={x:-1,y:0,mag:1},b={x:1,y:0,mag:2};
  for(const pair of [[a,b],[b,a]]) assert.equal(pickObject(pair,0,0,true,90),a);
  assert.equal(pickObject([a,b],1,0,true,90),b);
});

test('direct hits bypass magnitude only within two CSS pixels',()=>{
  const star={x:0,y:0,mag:12};
  for(const science of [true,false]) {
    assert.equal(pickObject([star],2,0,true,90,{science}),star);
    assert.equal(pickObject([star],2.01,0,true,90,{science}),undefined);
    assert.equal(pickObject([star],6,0,true,90,{science,adaptiveSelection:false}),star);
    assert.equal(pickObject([star],6.01,0,true,5,{science}),undefined);
  }
});

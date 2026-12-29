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
    const disk={body,x,y:0},star={x:4,y:0};
    assert.equal(pickObject([star,disk],0,0,true),disk);
    assert.equal(pickObject([disk,star],4,0,true),star);
  }
});

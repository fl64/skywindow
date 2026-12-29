import test from 'node:test';
import assert from 'node:assert/strict';
import {load,save} from '../js/settings.js';

test('legacy hills are ignored while the observer and ground preferences survive',t=>{
  for(const landscape of [true,false]) {
    let saved={landscape,ground:true,roads:false,city:true,alt:8,heights:{137:18}};
    globalThis.localStorage={getItem:()=>JSON.stringify(saved),setItem:(_,s)=>{saved=JSON.parse(s);}};
    t.after(()=>{delete globalThis.localStorage;});
    const view=load();
    assert.ok(!Object.hasOwn(view,'landscape'));
    save(view);
    assert.ok(!Object.hasOwn(saved,'landscape'));
    assert.deepEqual([saved.ground,saved.roads,saved.city,saved.alt,saved.heights[137]],[true,false,true,8,18]);
  }
});

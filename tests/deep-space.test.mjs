import {pickObject} from '../js/renderer.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {categories,decode,deepCatalogs} from '../js/deep-space.js';
import {load,presentation} from '../js/settings.js';

test('new layers default off and legacy overlays survive the master switch',()=>{
  assert.equal(load().deepSpace,false);
  globalThis.localStorage={getItem:()=>'{"galaxies":true}'};
  try {
    const view=load();
    assert.equal(view.deepSpace,true);
    view.deepSpace=false;
    assert.equal(presentation(view).galaxies,false);
    assert.equal(view.galaxies,true);
    assert.equal(presentation({...view,deepSpace:true,cleanSky:true}).deepSpace,false);
  } finally {delete globalThis.localStorage;}
});

test('catalog snapshots use distinct names and unit vectors',async()=>{
  const sizes={pulsars:320,magnetars:24,quasars:820,remnants:44,radioGalaxies:53};
  for(const key of Object.keys(categories)) {
    const rows=decode(key,JSON.parse(await readFile(new URL('../data/'+key+'.json',import.meta.url))));
    assert.equal(rows.length,sizes[key]);
    assert.equal(new Set(rows.map(r=>r.name)).size,rows.length);
    assert.ok(rows.every(r=>Math.abs(Math.hypot(...r.v)-1)<1e-10));
  }
  assert.throws(()=>decode('magnetars',[['bad',0,91]]));
});

test('late catalog loads cannot reveal disabled sources',async t=>{
  let finish;
  const done=new Promise(resolve=>finish=resolve);
  const fetch=t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>[['example',0,0]]}));
  const catalogs=deepCatalogs((key,status)=>{if(status!=='Loading…') finish();});
  const scene={deepSpace:true,magnetars:true};
  catalogs.load(scene);catalogs.load(scene);
  scene.deepSpace=false;
  await done;
  assert.equal(fetch.mock.callCount(),1);
  assert.deepEqual(catalogs.active(scene),[]);
  scene.deepSpace=true;
  assert.deepEqual(catalogs.active({...scene,worlds:[]}),[]);
  assert.deepEqual(catalogs.active({...scene,magnetars:false}),[]);
  assert.deepEqual(catalogs.active(scene)[0][0].v,[1,0,0]);
});

test('the symbol stays selectable over a nearby star',()=>{
  const marker={deep:true,layer:'quasars',x:6,y:0,radius:8};
  const star={x:1,y:0,mag:3};
  for(const rows of [[marker,star],[star,marker]]) {
    assert.equal(pickObject(rows,0,0,true,90),marker);
    assert.equal(pickObject(rows,-2,0,true,90),star);
  }
});

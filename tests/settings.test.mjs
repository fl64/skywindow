import {load,save,presentation} from '../js/settings.js';
import test from 'node:test';
import assert from 'node:assert/strict';
test('legacy settings survive display overrides',()=>{
  globalThis.localStorage={getItem:()=>JSON.stringify({science:true,grid:true,trails:true,addresses:true,heights:{137:18}})};
  const view=load();assert.equal(view.mode,'science');
  const ambient=presentation({...view,cleanSky:true});
  assert.ok(!ambient.info && !ambient.grid && !ambient.trails && ambient.lines==='off');
  assert.ok(view.tails && !ambient.tails && !view.allDetails);
  assert.ok(view.info && view.grid && view.trails && view.addresses);
  assert.equal(view.heights[137],18);
  delete globalThis.localStorage;
  assert.equal(load().mode,'explore');
});
test('show daylight stars by default and migrate the old default only once',()=>{
  assert.equal(load().skyMode,'celestial');
  let saved={skyMode:'natural',heights:{137:18}};
  globalThis.localStorage={getItem:()=>JSON.stringify(saved)};
  const migrated=load();assert.equal(migrated.skyMode,'celestial');
  assert.equal(migrated.heights[137],18);
  saved={...migrated,skyMode:'natural'};assert.equal(load().skyMode,'natural');
  saved={skyMode:'night'};assert.equal(load().skyMode,'night');
  delete globalThis.localStorage;
});
test('a steep road view survives a reload',()=>{
  globalThis.localStorage={getItem:()=>JSON.stringify({alt:-76,autoAlt:false})};
  assert.equal(load().alt,-76);
  delete globalThis.localStorage;
});
test('deep sky preferences are independent and Ambient only hides the markers',()=>{
  assert.equal(load().galaxies,false);
  assert.equal(load().blackHoles,false);
  globalThis.localStorage={getItem:()=>JSON.stringify({showStars:false,galaxies:true,blackHoles:true,satellites:false})};
  const view=load();
  delete globalThis.localStorage;
  const ambient=presentation({...view,cleanSky:true});
  assert.ok(!ambient.galaxies && !ambient.blackHoles);
  assert.ok(view.galaxies && view.blackHoles && !view.satellites && !view.showStars);
});
test('adaptive selection defaults on for existing Science profiles and saves an explicit opt-out',()=>{
  let value=JSON.stringify({mode:'science',limit:4,fullCatalog:false});
  globalThis.localStorage={getItem:()=>value,setItem:(_,data)=>{value=data;}};
  try {
    const view=load();
    assert.equal(view.adaptiveSelection,true);
    save({...view,adaptiveSelection:false});
    const restored=load();
    assert.equal(restored.adaptiveSelection,false);
    assert.equal(restored.limit,4);
    assert.equal(restored.fullCatalog,false);
  } finally {delete globalThis.localStorage;}
});

test('mass filters persist independently of Ambient and ignore unsupported limits',()=>{
  let saved={blackHoles:true,holeMinimum:-1};
  globalThis.localStorage={getItem:()=>JSON.stringify(saved),setItem:(_,s)=>{saved=JSON.parse(s);}};
  try {
    const initial=load();
    assert.ok(initial.holeAdaptive && initial.holeScale && !initial.holeLabels && !initial.holeCandidates);
    assert.equal(initial.holeMinimum,0);
    save({...initial,holeMinimum:1e8,holeLabels:true,holeCandidates:true,holeAdaptive:false,holeScale:false});
    const view=load();
    assert.ok(!presentation({...view,cleanSky:true}).blackHoles);
    assert.ok(view.blackHoles && view.holeLabels && view.holeCandidates && !view.holeScale && !view.holeAdaptive);
    assert.equal(view.holeMinimum,1e8);
  } finally {delete globalThis.localStorage;}
});

test('legacy Ambient opens a clean Explore view without dropping saved layers',()=>{
  let value=JSON.stringify({mode:'ambient',science:true,grid:true,lines:'always',galaxies:true,info:true});
  globalThis.localStorage={getItem:()=>value,setItem:(_,s)=>{value=s;}};
  try {
    const view=load();
    assert.equal(view.mode,'explore');
    assert.ok(view.cleanSky && view.info && view.grid && view.galaxies);
    view.mode='science';
    save(view);
    const stored=load();
    assert.ok(stored.cleanSky && !presentation(stored).science);
    stored.cleanSky=false;
    const scene=presentation(stored);
    assert.ok(scene.science && scene.grid && scene.galaxies && scene.info);
    assert.equal(scene.lines,'always');
  } finally {delete globalThis.localStorage;}
});

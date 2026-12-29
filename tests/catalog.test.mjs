import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import Astronomy from '../vendor/astronomy.js';
import {camera} from '../js/projection.js';
globalThis.window={Astronomy};
const {catalog,sky,starColor}=await import('../js/astronomy.js');
const read=name=>JSON.parse(readFileSync(new URL('../'+name,import.meta.url)));

test('B−V changes color gradually and a missing index is not zero',()=>{
  assert.equal(starColor(null),'#ffffff');
  assert.notEqual(starColor(0),starColor(null));
  const rgb=bv=>starColor(bv).slice(1).match(/../g).map(s=>parseInt(s,16));
  const cold=rgb(-.03),warm=rgb(1.5);
  assert.ok(cold[2]>cold[0] && warm[0]>warm[2]);
  assert.ok(rgb(.651).every((c,i)=>Math.abs(c-rgb(.649)[i])<=1));
});
test('extended HIP catalog preserves original data and projects through the same camera',async t=>{
  t.mock.method(globalThis,'fetch',async name=>({ok:true,json:()=>read(name)}));
  const data=await catalog(),stars=data[0];
  assert.equal(stars.length,117954);
  assert.equal(new Set(stars.map(s=>s.seed)).size,stars.length);
  assert.ok(stars.every(s=>s.figure && s.v.every(Number.isFinite) && Number.isFinite(s.mag)));
  assert.equal(stars.filter(s=>s.mag<=6).length,5044);
  assert.equal(stars.find(s=>s.seed===70079).bv,null);
  assert.equal(stars.find(s=>s.seed===27989).bv,1.5);
  const view={lat:52,lng:13,az:358,alt:18,fov:57,showStars:true,fullCatalog:false,limit:6};
  const chart=sky(data,view,new Date('2026-03-20T23:00Z'));
  chart.faint(view,800,600,()=>assert.fail('above magnitude cutoff'));
  const project=camera(view,800,600),seen=new Set();
  chart.faint({...view,limit:9},800,600,(star,x,y)=>{
    const at=chart.horizontal(star.v),p=project(...at);
    assert.ok(at[1]>=0 && star.mag<=9 && Math.hypot(x-p[0],y-p[1])<1e-7);
    seen.add(star.seed);
  });
  assert.ok(seen.size>100);
  for(const s of stars) {
    if(s.mag<=6 || s.mag>9) continue;
    const at=chart.horizontal(s.v),p=project(...at);
    if(at[1]>=0 && p && p[0]>=0 && p[0]<=800 && p[1]>=0 && p[1]<=600) assert.ok(seen.has(s.seed));
  }
});
test('a missing supplemental file leaves the original sky available',async t=>{
  t.mock.method(globalThis,'fetch',async name=>({ok:name!=='data/hyg.json',json:()=>read(name)}));
  assert.equal((await catalog())[0].length,5044);
});

test('deep sky layers project real catalog positions independently of stars',async t=>{
  t.mock.method(globalThis,'fetch',async name=>({ok:true,json:()=>read(name)}));
  const data=await catalog(),view={lat:52,lng:13,showStars:false,galaxies:true,blackHoles:true,fov:5};
  assert.equal(data.galaxies.length,10750);
  assert.ok(data.blackHoles.length>=77);
  assert.ok(data.blackHoles.some(p=>p.candidate));
  const m31=data.galaxies.find(p=>p.name.includes('Andromeda Galaxy'));
  assert.ok(Math.abs(m31.eq[0]-10.6848)<.001 && Math.abs(m31.eq[1]-41.269)<.001);
  const chart=sky(data,view,new Date('2026-03-20T23:00Z'));
  const near=[...chart.markers(view)],wide=[...chart.markers({...view,fov:90})];
  assert.equal(near.length,[...data.galaxies,...data.blackHoles].filter(p=>chart.horizontal(p.v)[1]>=0).length);
  assert.ok(near.length>wide.length && wide.every(p=>!p.candidate));
  assert.ok(near.every(p=>p.at.every(Number.isFinite) && p.at[1]>=0));
  assert.ok(near.some(p=>p.name==='M87*'));
  const only=[...chart.markers({...view,galaxies:false})];
  assert.ok(only.length && only.every(p=>p.layer==='blackHoles'));
  assert.deepEqual([...chart.markers({...view,galaxies:false,blackHoles:false})],[]);
  const {details}=await import('../js/details.js');
  assert.ok(details(m31,new Date(),view).fields.includes('Catalog · OpenNGC'));
  assert.ok(details(data.blackHoles.find(p=>p.candidate),new Date(),view).fields.includes('Black hole candidate'));
});

test('an unavailable galaxy file does not remove other catalogs',async t=>{
  t.mock.method(globalThis,'fetch',async name=>({ok:name!=='data/galaxies.json',json:()=>read(name)}));
  const data=await catalog();
  assert.equal(data.galaxies.length,0);
  assert.ok(data.blackHoles.length && data[0].length);
});

test('a changed local file triggers refresh even if another check fails',async t=>{
  const {catalogsChanged}=await import('../js/astronomy.js');
  const data={modified:{galaxies:'saved','black-holes':'saved'}};
  let stamp='saved';
  t.mock.method(globalThis,'fetch',async (path,options)=>{
    assert.equal(options.method,'HEAD');
    if(path==='data/star-catalog.json') throw Error('offline');
    return {ok:true,headers:{get:()=>path==='data/galaxies.json'?stamp:'saved'}};
  });
  assert.equal(await catalogsChanged(data),false);
  stamp='changed';
  assert.equal(await catalogsChanged(data),true);
});

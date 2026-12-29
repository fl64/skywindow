import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import Astronomy from '../vendor/astronomy.js';
globalThis.window={Astronomy};
const {catalog,sky}=await import('../js/astronomy.js');
const read=name=>JSON.parse(readFileSync(new URL('../'+name,import.meta.url)));

test('deep sky layers project real catalog positions independently of stars',async t=>{
  t.mock.method(globalThis,'fetch',async name=>({ok:true,json:()=>read(name)}));
  const data=await catalog(),view={lat:52,lng:13,showStars:false,galaxies:true,blackHoles:true,holeCandidates:true,fov:5};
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

test('host positions, uncertainties and named nuclei survive a base refresh',async t=>{
  const base=read('data/black-holes.json');
  t.mock.method(globalThis,'fetch',async name=>({ok:true,json:()=>name==='data/black-holes.json'?base:read(name)}));
  const {details}=await import('../js/details.js');
  for(const count of [142,143]) {
    const {blackHoles,galaxies}=await catalog();
    assert.equal(blackHoles.length,count);
    assert.equal(new Set(blackHoles.map(p=>p.name)).size,count);
    assert.equal(blackHoles.filter(p=>p.mass).length,67);
    for(const hole of blackHoles.filter(p=>p.ref==='1211.2816')) {
      const hosts=galaxies.filter(g=>g.name.split(' · ').includes(hole.host));
      assert.equal(hosts.length,1);
      assert.deepEqual(hole.eq,hosts[0].eq);
      assert.ok(hole.plus>0 && hole.minus>0 && hole.minus<hole.mass);
    }
    const m31=blackHoles.find(p=>p.host==='NGC 224');
    assert.equal(m31.mass,140000000);
    const card=details(m31,new Date(),{});
    assert.match(card.fields.join(' '),/140,000,000 M☉.*\+80,000,000 \/ −30,000,000.*730 kpc/);
    assert.ok(card.links.some(([,url])=>url.endsWith('1211.2816')));
    assert.equal(blackHoles.find(p=>p.name==='M87*').mass,6.5e9);
    const sgr=blackHoles.find(p=>p.host==='Milky Way');
    assert.equal(sgr.mass,4297000);
    assert.ok(Math.abs(sgr.eq[1]+29+28.118/3600)<1e-10);
    base.rows.push({...base.rows[0],name:'Test transient'});
  }
});

test('missing or malformed mass data leaves base objects available',async t=>{
  let supplement;
  t.mock.method(globalThis,'fetch',async name=>name==='data/black-hole-masses.json'?
    {ok:!!supplement,json:()=>supplement}:{ok:true,json:()=>read(name)});
  for(const source of [null,[],[null,...read('data/black-hole-masses.json').slice(1)]]) {
    supplement=source;
    const data=await catalog();
    assert.equal(data.blackHoles.length,77);
    assert.ok(data.blackHoles.every(item=>item.mass===undefined));
  }
});

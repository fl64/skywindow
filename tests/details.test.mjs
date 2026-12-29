import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window={};
const {profile}=await import('../js/details.js');
const date=new Date('2026-12-29T12:00Z');

test('starlight uses simulation time and an immediate reply travels twice as far',()=>{
  const star={ly:8.6};
  const story=profile(star,date);
  assert.match(story.title,/2018/);
  assert.match(profile(star,new Date('2000-12-29T12:00Z')).title,/1992/);
  assert.deepEqual(story.trip.map(row=>row[1]),['8.6 yr','17.2 yr','149,000 yr']);
  assert.ok(!profile({mag:3},date).trip);
});

test('each object compares a measured quantity without assuming a missing mass or distance',()=>{
  assert.equal(profile({body:'Moon',distance:299792.458,phase:.5},date).trip[0][1],'1 s');
  assert.match(profile({layer:'galaxies',major:60},date).title,/2 ×/);
  const hole=profile({layer:'blackHoles',candidate:true},date);
  assert.match(hole.title,/possible/);
  assert.ok(!hole.trip);
  assert.match(profile({layer:'blackHoles',mass:6.5e9},date).title,/6.5 billion/);
  assert.match(profile({facade:true,roof:20,eye:12},date).title,/8 m above/);
  assert.equal(profile({members:['Antares']},date).kind,'figure');
});

test('mission categories explain satellites without a fictional journey',()=>{
  const sat={trail:[],name:'STARLINK-36360',height:476,distance:1022,period:93.9,speed:27500,designator:'2026-063Y'};
  const story=profile({...sat,mission:['2026-063Y','COM','2026 Mar 26']},date);
  assert.match(story.title,/internet/);
  assert.equal(story.trip,undefined);
  assert.deepEqual(story.stats.map(r=>r[1]),['1 h 34 min','27,500 km/h','2026 Mar 26']);
  assert.equal(story.range,'1,022 km');
  assert.equal(story.height,'476 km');
  assert.equal(profile(sat,date).title,'Earth satellite');
  assert.equal(profile({...sat,mission:['2026-063Y','COM?']},date).title,'Earth satellite');
  assert.match(profile({...sat,mission:['2026-063Y','NAV']},date).title,/Navigation/);
});

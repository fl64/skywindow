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
  assert.match(profile({trail:[],height:800},date).title,/2 ×/);
  assert.match(profile({facade:true,roof:20,eye:12},date).title,/8 m above/);
  assert.equal(profile({members:['Antares']},date).kind,'figure');
});

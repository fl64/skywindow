import test from 'node:test';
import assert from 'node:assert/strict';
import A from '../vendor/astronomy.js';
import {solarEvents} from '../js/solar.js';
test('current night spans midnight and ends at sunrise',()=>{
  const site={lat:52,lng:13},now=new Date('2026-03-20T23:00Z');
  const {start,end,sunrise,sunset}=solarEvents(A,site,now);
  assert.ok(start<now && now<end && end<sunset);assert.ok(Math.abs(end-sunrise)<1000);
  const day=solarEvents(A,site,new Date('2026-03-20T11:00Z'));
  assert.equal(+day.start,+day.sunset);assert.ok(day.end>day.start);
});
test('no imaginary night in polar daylight',()=>{
  const events=solarEvents(A,{lat:80,lng:0},new Date('2026-06-21T12:00Z'));
  assert.equal(events.start,null);assert.equal(events.end,null);
});

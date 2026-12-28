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
import {solarDay,dayKey,shiftDay} from '../js/solar.js';
test('chosen solar events belong to the device day and the night crosses New Year',()=>{
  const date=new Date(2027,11,31,2,15);
  const site={lat:52,lng:15*(-date.getTimezoneOffset()/60)};
  const {sunrise,noon,sunset,start,end}=solarDay(A,site,date);
  for(const event of [sunrise,noon,sunset]) assert.equal(dayKey(event),'2027-12-31');
  assert.ok(sunrise<noon && noon<sunset);
  assert.equal(+start,+sunset);assert.equal(dayKey(end),'2028-01-01');
  const live=solarDay(A,site,date,true);
  assert.equal(dayKey(live.start),'2027-12-30');assert.equal(dayKey(live.end),'2027-12-31');
  assert.equal(+live.sunset,+sunset);
});
test('calendar steps preserve wall time across leap days and clock changes',()=>{
  for(const d of [new Date(2028,1,28,12,15),new Date(2026,2,28,12,15),new Date(2026,9,24,12,15)]) {
    const next=shiftDay(d,1);
    assert.equal(next.getHours(),12);assert.equal(next.getMinutes(),15);
    assert.equal(+shiftDay(next,-1),+d);
  }
  assert.equal(dayKey(shiftDay(new Date(2028,2,1),-1)),'2028-02-29');
});
test('polar day and polar night have a transit but no complete night',()=>{
  for(const month of [5,11]) {
    const day=solarDay(A,{lat:80,lng:0},new Date(2026,month,21));
    assert.ok(day.noon);assert.equal(day.sunrise,null);assert.equal(day.sunset,null);assert.equal(day.end,null);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {candidates,departure,nextStar,orderStars,story} from '../js/discover.js';

const date=new Date('2026-03-20T23:00Z');
const stars=[35.9,36.1,37,35,0,undefined,NaN,Infinity,-5].map((ly,i)=>({ly,seed:i+1,mag:10-i}));
const view={showStars:true,fullCatalog:true};
const yes=()=>true;

test('time filters agree with the card and never invent missing distances',()=>{
  const order=orderStars(stars,'time');
  assert.equal(order.length,4);
  for(const [relation,expected] of [['Around',[2,1]],['Before',[3]],['After',[4]]]) {
    const list=candidates(order,{mode:'time',relation,year:1990},date,view,yes,yes);
    assert.deepEqual(list.map(s=>s.seed),expected);
  }
  assert.equal(departure(stars[0],date),1990);
  assert.match(story({ly:3229.3},date,'far'),/1205 BCE/);
  assert.equal(candidates(order,{mode:'time',year:1990,relation:'Around'},new Date('2030-01-01'),view,yes,yes).length,0);
});

test('distance tours skip hidden stars, keep ten and cycle through clear targets',()=>{
  const rows=Array.from({length:15},(_,i)=>({seed:i+1,mag:i,ly:i+1}));
  for(const mode of ['near','far']) {
    const order=orderStars(rows,mode);
    const list=candidates(order,{mode},date,view,p=>p.seed!==1,p=>p.seed!==15);
    assert.equal(list.length,10);
    assert.equal(list[0].seed,mode==='near'?2:14);
    assert.equal(nextStar(list,list.at(-1),yes),list[0]);
    assert.equal(nextStar(list,null,p=>p!==list[0]),list[1]);
    assert.equal(nextStar(list,null,()=>false),undefined);
    assert.deepEqual(candidates(order,{mode},date,{...view,cleanSky:true},yes,yes),[]);
    assert.equal(candidates(order,{mode},date,{...view,fullCatalog:false,limit:2},yes,yes).length,3);
  }
});

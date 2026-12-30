import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const script=readFileSync(new URL('../js/visits.js',import.meta.url),'utf8');
const viewer='https://fl64.github.io/skywindow/';

async function requests(url,referrer='') {
  const calls=[];
  await runInNewContext(script,{
    URL,location:new URL(url),document:{referrer},
    fetch:async (target,options)=>{
      calls.push({target,options});
      throw new Error('Blocked');
    }
  });
  return calls;
}

test('a blocked page view is never retried and excludes private URL data',async()=>{
  const calls=await requests(viewer+'?lat=1&lng=2#view','https://example.org/post?code=private#fragment');
  assert.equal(calls.length,1);
  const {target,options}=calls[0];
  assert.equal(target.href,'https://fl64.goatcounter.com/count?p=%2Fskywindow%2F&r=https%3A%2F%2Fexample.org');
  // Browsers reject no-cors requests with any other redirect mode before sending.
  assert.equal(options.mode,'no-cors');
  assert.equal(options.redirect ?? 'follow','follow');
  assert.equal(options.credentials,'omit');
  assert.equal(options.referrerPolicy,'no-referrer');
});

test('direct, internal and non-web sources have no external referrer',async()=>{
  for(const source of ['',viewer+'sources.html','file:///local','invalid']) {
    const calls=await requests(viewer+'index.html',source);
    assert.equal(calls.length,1);
    assert.equal(calls[0].target.search,'?p=%2Fskywindow%2F');
  }
});

test('local copies and unrelated pages stay silent',async()=>{
  for(const url of ['http://localhost/skywindow/','https://other.github.io/skywindow/',
    viewer+'sources.html','https://fl64.github.io/','file:///skywindow/index.html']) {
    assert.deepEqual(await requests(url),[]);
  }
});

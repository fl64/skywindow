import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer,get} from 'node:http';
import {createRequire} from 'node:module';
import test from 'node:test';
const {chromium}=createRequire(import.meta.url)('playwright');
const viewer=process.env.SKYWINDOW_URL || 'http://127.0.0.1:8787';

test('a normal reload replaces cached menu assets without clearing preferences',async t=>{
  // Playwright routing disables HTTP caching. Switch releases on a real local origin instead.
  let legacy=true,orbitStatus;
  const requests=[];
  const server=createServer((req,res)=>{
    const path=req.url;
    if(legacy) {
      if(path==='/') {
        res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});
        res.end('<link rel="stylesheet" href="css/style.css"><script type="module" src="js/app.js"></script>');
      } else {
        const style=path==='/css/style.css';
        res.writeHead(200,{'Content-Type':style?'text/css':'text/javascript','Cache-Control':'public, max-age=86400, immutable'});
        res.end(style?'#menu svg{width:348px}':'window.oldMenu=true');
      }
      return;
    }
    requests.push(path);
    get(viewer+path,response=>{
      if(path==='/data/satellites.json') orbitStatus=response.statusCode;
      res.writeHead(response.statusCode,response.headers);
      response.pipe(res);
    }).on('error',()=>res.writeHead(502).end());
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const page=await browser.newPage();
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  assert.ok(await page.evaluate(()=>window.oldMenu && document.styleSheets.length===1));
  await page.evaluate(()=>localStorage.setItem('skywindow.v1',JSON.stringify({lat:52,lng:13,galaxies:true})));
  legacy=false;
  const response=await page.reload();
  assert.match(response.headers()['cache-control'] || '',/no-store/);
  assert.equal(await page.evaluate(()=>window.oldMenu),undefined);
  await page.waitForSelector('#find:enabled');
  await page.click('#layers');
  const topics=page.locator('#menu button:visible');
  assert.deepEqual(await topics.evaluateAll(nodes=>nodes.map(node=>node.dataset.topic)),['site','visual','stars']);
  assert.deepEqual(await topics.locator('svg').evaluateAll(nodes=>nodes.map(svg=>svg.getBoundingClientRect().width)),[20,20,20]);
  assert.ok(await page.isChecked('#galaxies'));
  await page.waitForFunction(()=>/valid orbits|Orbit update failed/.test(document.querySelector('#status').textContent));
  assert.ok(requests.includes('/data/satellites.json'));
  if(orbitStatus===404) {
    // A clean image can start before the orbit updater has a snapshot.
    assert.equal(await page.textContent('#status'),'Orbit update failed.');
    assert.ok(!requests.some(path=>path.endsWith('/js/orbit-worker.js')));
    const worker=await page.evaluate(async()=>{
      const entry=document.querySelector('script[type=module]').src;
      return (await fetch(new URL('./orbit-worker.js',entry))).status;
    });
    assert.equal(worker,200);
  } else assert.equal(orbitStatus,200);
  const files=requests.map(path=>path.split('?')[0]).filter(path=>/\.(css|js)$/.test(path));
  const prefix=files.find(path=>path.endsWith('/js/app.js')).slice(0,-'js/app.js'.length);
  assert.match(prefix,/^\/assets\/[a-f0-9]+\/$/);
  assert.ok(files.every(path=>path.startsWith(prefix)),files.join(', '));
  for(const file of ['css/style.css','js/renderer.js','js/orbit-worker.js','vendor/satellite.js']) {
    assert.ok(files.includes(prefix+file),file);
  }
  assert.deepEqual(errors,[]);
});

test('Pages reload opens Shared Sky with the previous modules cached',async t=>{
  const modules=['app','settings','renderer','geodata','trajectory','satellites','shared-sky'];
  const prefix='/skywindow/';
  let legacy=true;
  const server=createServer(async(req,res)=>{
    const path=new URL(req.url,'http://localhost').pathname.slice(prefix.length) || 'index.html';
    if(!/^(index\.html|(js|css|vendor|data)\/[\w.-]+)$/.test(path)) return res.writeHead(404).end();
    const type={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json'};
    try {
      let body;
      if(legacy && path==='index.html') {
        body=modules.map(name=>'<script type="module" src="js/'+name+'.js"></script>').join('');
      } else if(legacy) body='window.oldModules=(window.oldModules || 0)+1';
      else body=await readFile(new URL('../'+path,import.meta.url));
      res.writeHead(200,{'Content-Type':type[path.split('.').pop()] || 'application/octet-stream',
        'Cache-Control':'max-age=600'});
      res.end(body);
    } catch {res.writeHead(404).end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const page=await browser.newPage();
  page.setDefaultTimeout(8000);
  await page.goto('http://127.0.0.1:'+server.address().port+prefix);
  assert.equal(await page.evaluate(()=>window.oldModules),modules.length);
  await page.evaluate(()=>localStorage.setItem('skywindow.v1',JSON.stringify({lat:52,lng:13,city:false,roads:false,satellites:false})));
  legacy=false;
  await page.reload();
  assert.equal(await page.evaluate(()=>window.oldModules),undefined);
  await page.waitForSelector('#find:enabled');
  assert.ok(await page.isEnabled('#sharedSky'));
  await page.click('#sharedSky');
  assert.ok(await page.isVisible('#sharedDialog'));
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage['skywindow.v1']).city),false);
});

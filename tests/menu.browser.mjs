import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright');

// Serve the working tree in an isolated browser. Never contact map providers.
const origin='http://localhost';
async function open(browser,width,height) {
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,reducedMotion:'reduce'});
  page.setDefaultTimeout(4000);
  const errors=[],external=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin) {external.push(url.hostname);return route.abort();}
    if(url.pathname==='/data/star-catalog.json') return route.fulfill({status:204});
    if(url.pathname==='/data/satellites.json') return route.abort();
    return route.fulfill({path:fileURLToPath(new URL('..'+url.pathname,import.meta.url))});
  });
  await page.addInitScript(()=>{
    if(!localStorage.getItem('skywindow.v1')) localStorage.setItem('skywindow.v1',JSON.stringify({
      lat:52,lng:13,mode:'ambient',effects:false,fullCatalog:false,galaxies:true,blackHoles:true,satellites:false,roads:false
    }));
  });
  await page.goto(origin+'/index.html');
  await page.waitForSelector('#find:enabled');
  return {page,errors,external};
}

function inPanel(page,selector) {
  return page.locator(selector).evaluate(node=>{
    const bounds=node.getBoundingClientRect(),panel=document.querySelector('#panel');
    const top=node.closest('.title')?panel:panel.querySelector('.title');
    return bounds.height>0 && bounds.top>=(top===panel?top.getBoundingClientRect().top:top.getBoundingClientRect().bottom)-1 &&
      bounds.bottom<=panel.getBoundingClientRect().bottom+1 && panel.scrollWidth<=panel.clientWidth;
  });
}

test('quick layer menu',async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  for(const [width,height] of [[320,568],[360,640],[390,844],[844,390],[1366,768],[1440,900]]) {
    await t.test(`${width}x${height}`,async t=>{
      const {page,errors,external}=await open(browser,width,height);
      t.after(()=>page.close());
      const activate=selector=>width<900?page.tap(selector):page.click(selector);
      const scroll=()=>page.locator('#panel').evaluate(panel=>panel.scrollTop);
      await activate('#layers');
      assert.deepEqual(await page.locator('#quick input').evaluateAll(nodes=>nodes.map(n=>n.id)),
        ['showStars','planets','galaxies','blackHoles','satellites','city','roads']);
      assert.match(await page.innerText('#markerHint'),/Ambient/);
      assert.ok(await page.isChecked('#galaxies'));
      for(const [id,target] of [['showStars','#fullCatalog'],['blackHoles','#holeScale'],['satellites','#satellites'],['city','#buildingOptions summary'],['roads','#roads']]) {
        const selector=`[data-layer="${id}"] button`;
        await page.locator(selector).evaluate(node=>node.scrollIntoView({block:'center'}));
        const before=await scroll();
        assert.ok(await inPanel(page,'#allSettings'));
        assert.ok(await inPanel(page,'#close'));
        const checked=await page.isChecked('#'+id);
        if(id==='roads') {
          await page.focus(selector);
          await page.keyboard.press('Enter');
        } else await activate(selector);
        assert.ok(await inPanel(page,target),target);
        assert.ok(await page.locator(target).evaluate(n=>n===document.activeElement),target);
        assert.equal(await page.isChecked('#'+id),checked);
        assert.equal(await page.locator('#menu>section:visible').count(),1);
        await activate('#backQuick');
        assert.ok(await page.locator(selector).evaluate(n=>n===document.activeElement));
        assert.ok(Math.abs(await scroll()-before)<=1,`return to ${id}`);
      }
      assert.deepEqual(external,[]);
      await activate('#showStars');
      await activate('[data-layer="showStars"] button');
      assert.ok(await page.isDisabled('#fullCatalog'));
      assert.ok(await page.locator('#showStars').evaluate(n=>n===document.activeElement));
      await activate('#backQuick');
      await activate('#planets');
      await activate('#close');
      await page.reload();
      await page.waitForSelector('#find:enabled');
      await page.selectOption('#mode','explore');
      await activate('#layers');
      assert.ok(!await page.isChecked('#showStars') && !await page.isChecked('#planets'));
      assert.ok(await page.isChecked('#blackHoles'));
      assert.doesNotMatch(await page.innerText('#markerHint'),/Ambient/);
      await activate('#allSettings');
      assert.equal(await page.locator('#menu>[data-page]').count(),7);
      await activate('#toggle-orbits');
      assert.equal(await page.innerText('#status'),'Satellites hidden');
      await activate('#satellites');
      await page.waitForFunction(()=>document.querySelector('#status').textContent==='Orbit update failed.');
      await activate('#backQuick');
      await page.locator('#city').evaluate(node=>node.scrollIntoView({block:'center'}));
      const position=await page.locator('#city').boundingBox();
      await activate('#city');
      await page.waitForFunction(()=>document.querySelector('#quickStatus').textContent==='No building data. Showing the default horizon.');
      assert.deepEqual(external,['overpass-api.de']);
      assert.deepEqual(await page.locator('#city').boundingBox(),position);
      assert.ok(await inPanel(page,'#allSettings'));
      await page.keyboard.press('Escape');
      await activate('#clock');
      assert.ok(await page.isVisible('#hours'));
      await activate('#close');
      assert.deepEqual(errors,[]);
    });
  }
});

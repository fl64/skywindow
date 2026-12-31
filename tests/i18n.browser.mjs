import {existsSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright');

for(const width of [320,1280]) test('language, search and sources at '+width,async t=>{
  const browser=await chromium.launch();
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width,height:720},locale:'ru-RU',hasTouch:width<800});
  page.setDefaultTimeout(10000);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.host!=='skywindow.github.io' || url.pathname.includes('satellites.json')) return route.abort();
    const file=fileURLToPath(new URL('..'+url.pathname,import.meta.url));
    return existsSync(file)?route.fulfill({path:file}):route.fulfill({status:404});
  });
  await page.addInitScript(()=>{
    if(!localStorage.getItem('skywindow.v1')) localStorage.setItem('skywindow.v1',JSON.stringify({
      lat:52,lng:13,autoAlt:false,az:180,alt:45,heights:{137:18},satellites:false,city:false,ground:false
    }));
  });
  await page.goto('https://skywindow.github.io/index.html');
  await page.waitForSelector('#find:enabled');
  assert.equal(await page.getAttribute('html','lang'),'ru');
  assert.equal(await page.getAttribute('#layers','aria-label'),'Настройки');
  await page.click('#layers');
  const menu=page.locator('#panel');
  assert.ok(await menu.evaluate(el=>el.scrollWidth<=el.clientWidth));
  await page.focus('#language');
  await page.keyboard.press('ArrowUp');
  assert.equal(await page.textContent('#panelTitle'),'Settings');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'language');
  await page.reload();
  await page.waitForSelector('#find:enabled');
  assert.equal(await page.getAttribute('html','lang'),'en');
  await page.click('#layers');
  await page.selectOption('#language','ru');
  const saved=await page.evaluate(()=>JSON.parse(localStorage['skywindow.v1']));
  assert.deepEqual([saved.language,saved.az,saved.heights[137]],['ru',180,18]);
  await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new Error('blocked');};});
  await page.selectOption('#language','en');
  assert.match(await page.getAttribute('#about','href'),/lang=en/);
  await page.selectOption('#language','ru');
  const sources=await page.getAttribute('#about','href');
  assert.match(sources,/lang=ru/);
  await page.click('#close');
  await page.click('#find');
  await page.fill('#query','Большая Медведица');
  await page.press('#query','Enter');
  await page.waitForSelector('#detail[open]');
  assert.equal(await page.textContent('#objectName'),'Большая Медведица');
  assert.match(await page.textContent('#dossier'),/Рисунок на небе/);
  await page.click('#backResults');
  await page.fill('#query','Ori');
  await page.press('#query','Enter');
  await page.waitForSelector('#detail[open]');
  assert.equal(await page.textContent('#objectName'),'Орион');
  await page.goto(new URL(sources,page.url()).href);
  assert.equal(await page.textContent('h1'),'О Skywindow');
  assert.match(await page.textContent('main'),/Млечного Пути/);
  assert.deepEqual(errors,[]);
});

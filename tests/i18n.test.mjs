import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {selectLanguage,displayName,aliases,t} from '../js/i18n.js';
import {load,save} from '../js/settings.js';
import {matches} from '../js/search.js';
globalThis.window={};
const {missionFor,profile}=await import('../js/details.js');

test('constellation labels and search preserve all catalog identities',()=>{
  const rows=JSON.parse(readFileSync(new URL('../data/constellations.json',import.meta.url)));
  const index=[...new Set(rows.map(([name])=>name))].map(name=>({name,members:[]}));
  assert.equal(index.length,88);
  selectLanguage('ru');
  for(const item of index) {
    assert.match(displayName(item),/[А-Я]/);
    for(const query of [item.name,...aliases(item)]) assert.equal(matches(index,query)[0],item);
  }
  assert.equal(matches(index,'орел')[0].name,'Aquila');
  assert.equal(t('Antila'),'Насос');
  assert.equal(t('Camelopardis'),'Жираф');
  assert.equal(t('Pisces Austrinus'),'Южная Рыба');
  assert.equal(displayName({name:'Mars',id:10}),'Mars');
  selectLanguage('en');
  assert.equal(matches(index,'Большая Медведица')[0].name,'Ursa Major');
  assert.equal(t('Orion'),'Orion');
});

test('legacy settings, invalid locale and unavailable storage',()=>{
  const fallback=/^ru(-|$)/i.test(navigator.language)?'ru':'en';
  try {
    globalThis.localStorage={getItem:()=>JSON.stringify({language:'xx',floor:5})};
    assert.equal(load().language,fallback);
    assert.equal(load().floor,5);
    globalThis.localStorage={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}};
    assert.equal(load().language,fallback);
    assert.equal(save(load()),false);
  } finally {delete globalThis.localStorage;}
});

test('satellite purpose requires both identifiers and exact role codes',()=>{
  const item={trail:[],id:533,designator:'1963-002A',distance:1000,height:500,period:92};
  const purpose=catalog=>profile({...item,mission:missionFor(catalog,item)},new Date()).purpose;
  const catalog=code=>({533:[item.designator,code]});
  selectLanguage('ru');
  assert.equal(purpose(catalog('MET')),'Метеосъёмка');
  assert.equal(purpose(catalog('WEAPON')),'Вооружение');
  assert.equal(purpose(catalog('COM/MET-RO')),'Связь · Метеонаблюдение');
  for(const data of [undefined,{},catalog('WEAPON?'),{533:['other','MET']},{532:[item.designator,'SIG']}]) {
    assert.equal(purpose(data),'Нет данных');
  }
  selectLanguage('en');
  assert.equal(purpose(catalog('MET')),'Weather imaging');
  assert.equal(purpose(undefined),'No data');
});

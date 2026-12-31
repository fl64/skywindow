import {ru} from './ru.js';

const figures={
  "Andromeda": ["And", "Андромеда"],
  "Antlia": ["Ant", "Насос"],
  "Apus": ["Aps", "Райская Птица"],
  "Aquarius": ["Aqr", "Водолей"],
  "Aquila": ["Aql", "Орёл"],
  "Ara": ["Ara", "Жертвенник"],
  "Aries": ["Ari", "Овен"],
  "Auriga": ["Aur", "Возничий"],
  "Bootes": ["Boo", "Волопас"],
  "Caelum": ["Cae", "Резец"],
  "Camelopardalis": ["Cam", "Жираф"],
  "Cancer": ["Cnc", "Рак"],
  "Canes Venatici": ["CVn", "Гончие Псы"],
  "Canis Major": ["CMa", "Большой Пёс"],
  "Canis Minor": ["CMi", "Малый Пёс"],
  "Capricornus": ["Cap", "Козерог"],
  "Carina": ["Car", "Киль"],
  "Cassiopeia": ["Cas", "Кассиопея"],
  "Centaurus": ["Cen", "Центавр"],
  "Cepheus": ["Cep", "Цефей"],
  "Cetus": ["Cet", "Кит"],
  "Chamaeleon": ["Cha", "Хамелеон"],
  "Circinus": ["Cir", "Циркуль"],
  "Columba": ["Col", "Голубь"],
  "Coma Berenices": ["Com", "Волосы Вероники"],
  "Corona Australis": ["CrA", "Южная Корона"],
  "Corona Borealis": ["CrB", "Северная Корона"],
  "Corvus": ["Crv", "Ворон"],
  "Crater": ["Crt", "Чаша"],
  "Crux": ["Cru", "Южный Крест"],
  "Cygnus": ["Cyg", "Лебедь"],
  "Delphinus": ["Del", "Дельфин"],
  "Dorado": ["Dor", "Золотая Рыба"],
  "Draco": ["Dra", "Дракон"],
  "Equuleus": ["Equ", "Малый Конь"],
  "Eridanus": ["Eri", "Эридан"],
  "Fornax": ["For", "Печь"],
  "Gemini": ["Gem", "Близнецы"],
  "Grus": ["Gru", "Журавль"],
  "Hercules": ["Her", "Геркулес"],
  "Horologium": ["Hor", "Часы"],
  "Hydra": ["Hya", "Гидра"],
  "Hydrus": ["Hyi", "Южная Гидра"],
  "Indus": ["Ind", "Индеец"],
  "Lacerta": ["Lac", "Ящерица"],
  "Leo": ["Leo", "Лев"],
  "Leo Minor": ["LMi", "Малый Лев"],
  "Lepus": ["Lep", "Заяц"],
  "Libra": ["Lib", "Весы"],
  "Lupus": ["Lup", "Волк"],
  "Lynx": ["Lyn", "Рысь"],
  "Lyra": ["Lyr", "Лира"],
  "Mensa": ["Men", "Столовая Гора"],
  "Microscopium": ["Mic", "Микроскоп"],
  "Monoceros": ["Mon", "Единорог"],
  "Musca": ["Mus", "Муха"],
  "Norma": ["Nor", "Наугольник"],
  "Octans": ["Oct", "Октант"],
  "Ophiuchus": ["Oph", "Змееносец"],
  "Orion": ["Ori", "Орион"],
  "Pavo": ["Pav", "Павлин"],
  "Pegasus": ["Peg", "Пегас"],
  "Perseus": ["Per", "Персей"],
  "Phoenix": ["Phe", "Феникс"],
  "Pictor": ["Pic", "Живописец"],
  "Pisces": ["Psc", "Рыбы"],
  "Piscis Austrinus": ["PsA", "Южная Рыба"],
  "Puppis": ["Pup", "Корма"],
  "Pyxis": ["Pyx", "Компас"],
  "Reticulum": ["Ret", "Сетка"],
  "Sagitta": ["Sge", "Стрела"],
  "Sagittarius": ["Sgr", "Стрелец"],
  "Scorpius": ["Sco", "Скорпион"],
  "Sculptor": ["Scl", "Скульптор"],
  "Scutum": ["Sct", "Щит"],
  "Serpens": ["Ser", "Змея"],
  "Sextans": ["Sex", "Секстант"],
  "Taurus": ["Tau", "Телец"],
  "Telescopium": ["Tel", "Телескоп"],
  "Triangulum": ["Tri", "Треугольник"],
  "Triangulum Australe": ["TrA", "Южный Треугольник"],
  "Tucana": ["Tuc", "Тукан"],
  "Ursa Major": ["UMa", "Большая Медведица"],
  "Ursa Minor": ["UMi", "Малая Медведица"],
  "Vela": ["Vel", "Паруса"],
  "Virgo": ["Vir", "Дева"],
  "Volans": ["Vol", "Летучая Рыба"],
  "Vulpecula": ["Vul", "Лисичка"]
};
// Astronomy Engine and the line catalog use different spellings.
const alternate={Camelopardis:'Camelopardalis',Antila:'Antlia','Pisces Austrinus':'Piscis Austrinus'};
export function figureName(name) {
  return alternate[name] ?? name;
}
export function aliases(item) {
  if(item.members) return figures[figureName(item.name)] ?? [];
  if(item.body) return [ru[item.name] ?? item.name];
  return [];
}

export let language='en',locale='en-GB';
export function selectLanguage(value) {
  language=value==='ru'?'ru':'en';
  locale=language==='ru'?'ru-RU':'en-GB';
}
export function t(source) {
  if(language!=='ru' || !source) return source;
  return Object.hasOwn(ru,source)?ru[source]:figures[figureName(source)]?.[1] ?? source;
}
export function displayName(item) {
  return item.members || item.body?t(item.name):item.name;
}

// Keep the original text nodes so switching does not recreate controls or lose focus.
const bindings=[];
export function localize(saved=true) {
  if(!bindings.length) {
    const walker=document.createTreeWalker(document,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()) {
      const node=walker.currentNode;
      if(node.parentElement.closest('script,style,code')) continue;
      const source=node.data,key=source.trim().replace(/\s+/g,' ');
      if(Object.hasOwn(ru,key)) bindings.push(()=>node.data=source.replace(source.trim(),t(key)));
    }
    for(const attr of ['aria-label','title','placeholder']) {
      for(const node of document.querySelectorAll('['+attr+']')) {
        const source=node.getAttribute(attr);
        if(Object.hasOwn(ru,source)) bindings.push(()=>node.setAttribute(attr,t(source)));
      }
    }
  }
  document.documentElement.lang=language;
  for(const apply of bindings) apply();
  for(const link of document.querySelectorAll('a[href^="sources.html"]')) {
    link.href=saved?'sources.html':'sources.html?lang='+language;
  }
}

import {t,locale} from './i18n.js';
const A=window.Astronomy;
const local=date=>date.toLocaleString(locale,{dateStyle:'medium',timeStyle:'short'});
const km=n=>Math.round(n).toLocaleString(locale)+' '+t('km');
const wiki=term=>'https://en.wikipedia.org/wiki/'+encodeURIComponent(term.replaceAll(' ','_'));
export function details(item,date,view) {
  const fields=[],links=[];
  if(item.layer) {
    fields.push(t(item.info),`${t('Catalog')} · ${item.source}`,`J2000 · RA ${item.eq[0].toFixed(5)}° · Dec ${item.eq[1].toFixed(5)}°`);
    if(item.layer==='blackHoles') {
      if(item.mass) {
        const number=n=>n.toLocaleString(locale==='ru-RU'?locale:'en-US');
        const error=item.plus===item.minus?`±${number(item.plus)}`:`+${number(item.plus)} / −${number(item.minus)}`;
        const note=item.ref==='2112.07478'?t(' (statistical)'):item.ref==='1211.2816'?' (68%)':'';
        fields.push(`${t('Mass')} · ${number(item.mass)} M☉`, `${t('Uncertainty')} · ${error} M☉${note}`,
          `${t('Host')} · ${item.host}`,`${t('Method')} · ${t(item.method)}`);
        if(item.hostCenter) fields.push(t('Position · Galaxy center, not a direct measurement of the black hole'));
        links.push([t('Mass study ↗'),`https://arxiv.org/abs/${item.ref}`]);
      } else fields.push(t('Mass · Not available in this catalog'));
    }
    if(item.distanceText) fields.push(`${t('Distance')} · ${item.distanceText}`);
    if(item.redshift!==undefined) fields.push(`${t('Redshift')} · ${item.redshift}`);
    if(item.major) fields.push(`${t('Apparent major axis')} · ${item.major}′`);
    if(item.blackcat) links.push(['BlackCAT ↗',`https://www.astro.puc.cl/BlackCAT/info.php?id=${item.blackcat}`]);
    const target=encodeURIComponent(item.eq.join(' '));
    links.push([t('Sky survey ↗'),`https://aladin.cds.unistra.fr/AladinLite/?target=${target}&fov=0.5&survey=P%2FDSS2%2Fcolor`]);
  } else if(item.seed) {
    fields.push(`HIP ${item.seed} · ${t(item.figure)}`);
    if(item.ly) fields.push(`${item.ly} ${t('light-years')}`);
    fields.push(Number.isFinite(item.bv)?`${t('Color index B−V')} · ${item.bv.toFixed(3)}`:t('Color index B−V unavailable'));
    if(item.spectrum) fields.push(`${t('Spectral class')} ${item.spectrum}`);
    const [ra,dec]=item.eq;
    const target=encodeURIComponent(`${(ra+360)%360} ${dec>=0?'+':''}${dec}`);
    links.push([t('Sky survey ↗'),`https://aladin.cds.unistra.fr/AladinLite/?target=${target}&fov=0.5&survey=P%2FDSS2%2Fcolor`]);
    links.push([t('Learn more ↗'),item.named?wiki(item.name):wiki(item.figure+' (constellation)')]);
  } else if(item.body) {
    fields.push(t('Distance from Earth')+' · '+km(item.distance));
    if(item.body!=='Sun') fields.push(`${t('Illuminated')} ${Math.round(item.phase*100)}%`);
    if(item.body==='Moon') {
      const full=A.SearchMoonPhase(180,date,32);
      if(full) fields.push(t('Next full moon')+' · '+local(full.date));
    }
    const observer=new A.Observer(view.lat,view.lng,0);
    for(const dir of [1,-1]) {
      const event=A.SearchRiseSet(item.body,observer,dir,date,1);
      if(event) fields.push((dir===1?t('Rise'):t('Set'))+' · '+local(event.date));
    }
    links.push([t('NASA · images and facts ↗'),`https://science.nasa.gov/${item.body.toLowerCase()}/`]);
  } else if(item.trail) {
    fields.push('NORAD '+item.id+' · '+t('Predicted position'));
    links.push([t('Satellite details ↗'),`https://www.n2yo.com/satellite/?s=${item.id}`]);
  } else {
    fields.push(t('Constellation'),item.members.join(' · '));
    links.push([t('Learn more ↗'),wiki(item.name+' (constellation)')]);
    if(item.name==='Orion') links.push([t('NASA · Orion ↗'),'https://science.nasa.gov/asset/hubble/orion-constellation/']);
  }
  if(Number.isFinite(item.mag)) fields.push(`${t('Magnitude')} ${item.mag.toFixed(2)}${item.band?' · '+item.band:''}`);
  if(item.at) fields.push(`${t('Az')} ${item.at[0].toFixed(1)}° · ${t('Alt')} ${item.at[1].toFixed(1)}°`);
  fields.push(local(date)+' · '+t('device time'));
  return {fields,links};
}

// The same path length at constant speed, without acceleration or orbital motion.
const year=365.25*86400,lightSpeed=299792.458;
const formats={};
function number(n) {
  const key=locale+(Math.abs(n)>=1e6?'large':'');
  const format=formats[key] ??= new Intl.NumberFormat(locale==='ru-RU'?locale:'en-US',{
    notation:Math.abs(n)>=1e6?'compact':'standard',compactDisplay:'long',maximumSignificantDigits:3
  });
  return format.format(n);
}
function duration(seconds) {
  const [scale,unit]=[[year,'yr'],[86400,'d'],[3600,'h'],[60,'min'],[1,'s']].find(([n])=>seconds>=n) || [.001,'ms'];
  return number(seconds/scale)+' '+t(unit);
}
function journey(seconds) {
  return [[t('Light to Earth'),duration(seconds)],[t('Radio round trip'),duration(seconds*2)],
    [t('Voyager 1 pace'),duration(seconds*lightSpeed/17.3)]];
}

// GCAT payload categories describe mission types, not current operating status.
const missions={
  WEAPON:['Weapons'],
  COM:['Communications','Relays signals between places that can be thousands of kilometres apart.'],
  NAV:['Navigation','Receivers use precisely timed signals from several satellites to find your position.'],
  MET:['Weather imaging','Images of clouds help forecasters follow storms from space.'],
  'MET-RO':['Weather sensing','Radio waves bend as they pass through the atmosphere. The bend reveals changes in air temperature and moisture.'],
  SS:['Human spaceflight','Part of a mission that supports people living or travelling in space.'],
  IMG:['Earth imaging','Uses light to capture images of Earth from orbit.'],
  'IMG-R':['Radar imaging','Radar can map the ground through clouds and at night.'],
  TECH:['Technology demonstration','Tests equipment or techniques in the conditions of space.'],
  AST:['Astronomy','Observes the universe from above Earth’s atmosphere.'],
  SCI:['Scientific research'],EOSCI:['Earth science'],SIG:['Signals intelligence'],
  EW:['Missile early warning'],GEOD:['Measuring Earth’s shape'],CAL:['Calibration'],
  BIO:['Life sciences'],MGRAV:['Microgravity research'],PLAN:['Planetary exploration']
};

export function missionFor(catalog,item) {
  const record=catalog?.[item.id];
  if(item.designator && Array.isArray(record) && record[0]===item.designator && typeof record[1]==='string') return record;
}

export function profile(item,date) {
  const {body,layer,ly,distance,mag,at}=item;
  const alt=at?.[1];
  const direction=Number.isFinite(alt)?Math.abs(alt).toFixed(1)+'° '+t(alt<0?'below the horizon':'above the horizon'):'';
  const base={kind:'star',category:t('Star'),title:direction || t('Distance unknown'),caption:t('The angle is measured from the horizon. Straight overhead is 90°.')};
  if(item.facade) {
    const delta=item.roof-item.eye;
    return {kind:'building',category:t(item.source),title:Math.abs(delta)<.05?t('Roof at eye level'):
      number(Math.abs(delta))+' '+t('m')+' '+t(delta>0?'above eye level':'below eye level'),
      caption:t('The roof height is relative to your current floor and eye height.')};
  }
  if(item.members) return {kind:'figure',category:t('Constellation'),title:t('A pattern in perspective'),
    caption:t('These stars line up from Earth. They can be light-years apart in depth.')};
  if(layer==='galaxies') {
    const ratio=item.major/30;
    return {kind:'galaxy',category:t(item.info),title:ratio>0?(ratio>=1?number(ratio)+' '+t('× the Moon’s width'):number(ratio*100)+t('% of the Moon’s width')):direction,
      caption:ratio>0?t('Compare its longest apparent axis with a full Moon about half a degree wide. The faint outskirts can be hard to see.'):t('This symbol marks a catalog position. The catalog gives no angular size.')};
  }
  if(layer==='blackHoles') {
    const mass=item.mass;
    return {kind:'hole',category:t(item.info),title:mass?number(mass)+' '+t('Suns in mass'):item.candidate?t('A possible black hole'):t('An X-ray binary'),
      caption:mass?t('A non-rotating black hole of this mass would have an event horizon about ')+number(5.9*mass)+t(' km across.'):
        t('X-rays can come from gas heated as it falls toward a compact object. No mass estimate is available here.'),
      trip:item.mpc>0?journey(item.mpc*3.26e6*year):null};
  }
  if(item.trail) {
    const [,code,launch]=item.mission || [];
    const roles=code?.split('/').map(key=>Object.hasOwn(missions,key) && missions[key]).filter(Boolean) || [];
    if(code==='COM' && /^STARLINK-\d+$/.test(item.name)) roles[0]=['Satellite internet','Part of SpaceX’s Starlink network. A ground antenna switches between passing satellites to stay connected.'];
    if(code==='SS' && item.id===25544) roles[0]=['International Space Station','Astronauts live here and run experiments in microgravity while the station circles Earth.'];
    const title=roles.length?roles.map(r=>t(r[0])).join(' · '):'Earth satellite';
    const stats=[];
    if(Number.isFinite(item.period) && item.period>0) {
      const minutes=Math.round(item.period);
      stats.push([t('One orbit'),minutes<60?minutes+' '+t('min'):Math.floor(minutes/60)+' '+t('h')+' '+minutes%60+' '+t('min')]);
    }
    if(Number.isFinite(item.speed)) stats.push([t('Orbital speed'),km(item.speed)+'/'+t('h')]);
    if(launch) stats.push([t('Launch'),launch]);
    else if(/^\d{4}-\d{3}[A-Z]+$/.test(item.designator)) stats.push([t('Launch year'),item.designator.slice(0,4)]);
    return {kind:'satellite',category:item.shadow?t('In Earth’s shadow'):t('In sunlight'),
      purpose:roles.length?title:t('No data'),title:t(title),caption:t(roles[0]?.[1]) || '',stats,range:km(distance),height:km(item.height)};
  }
  if(body) {
    const seconds=distance/lightSpeed;
    return {kind:body==='Sun'?'star':'planet',category:body==='Sun'?t('Our star'):body==='Moon'?t('Moon · ')+Math.round(item.phase*100)+t('% lit'):t('Planet · ')+Math.round(item.phase*100)+t('% lit'),
      title:t('Light time · ')+duration(seconds),
      caption:body==='Sun'?t('Sunlight reaching Earth now left the surface about ')+duration(seconds)+t(' ago.'):
        t('Send a signal there now. Even an immediate reply would take about ')+duration(2*seconds)+t(' to get back.'),
      trip:journey(seconds)};
  }
  if(ly>0 && Number.isFinite(ly)) {
    const sent=new Date(+date-ly*year*1000).getUTCFullYear();
    const epoch=Number.isFinite(sent)?(sent>0?String(sent):String(1-sent)+' '+t('BCE')):null;
    return {...base,category:t(item.figure) || t('Star'),title:epoch?t('Light from around ')+epoch:number(ly)+' '+t('years of travel'),
      caption:t('You see this star as it was about ')+number(ly)+t(' years ago. Its light is just reaching Earth.'),
      trip:journey(ly*year)};
  }
  if(Number.isFinite(mag)) return {...base,title:t('Starlight without a distance'),caption:t('Lower magnitudes mean brighter stars. A difference of five magnitudes means 100 times the apparent brightness.')};
  return base;
}

export const appearanceDefaults={skyMode:'celestial',skyVersion:2,dynamic:true,sunGlow:true,moonlight:true,
  haze:true,hazeAmount:65,extinction:true,perspective:true,effects:true,twinkle:100,glow:true};
const defaults = {...appearanceDefaults,milkyWay:true,info:true,cityInfo:true,skyInfo:true,satInfo:true,
  holeScale:true,holeAdaptive:true,holeCandidates:false,holeLabels:false,holeMinimum:0,
  deepNames:true,skyDistance:false,skyExtent:false,spectrumLabel:false,phaseLabel:false,
  deepTypes:false,redshiftLabel:false,gammaLabel:false,
  deepSpace:false,pulsars:false,magnetars:false,quasars:false,remnants:false,radioGalaxies:false,
  showStars:true,adaptiveSelection:true,galaxies:false,blackHoles:false,showMagnitude:false,starNames:true,bodyNames:true,constellationNames:true,satNames:true,satRange:false,satLight:false,
  fullSky:false,ground:true,roads:true,paths:true,parking:true,water:true,green:true,yards:true,streetLights:false,
  windows:false,buildingHeight:false,fullCatalog:true,own:false,addresses:false,distances:false,levels:false,diagnostic:false,eyeHeight:0,heights:{},
  windowMode:true, ceiling:35, floor:1, city:true, grid:false,
  lat:null, lng:null, az:0, alt:0, autoAlt:true, fov:95, mode:'explore', cleanSky:false,
  lines:'hover', planets:true, satellites:true, trails:false, allDetails:false, tails:true, litOnly:false, limit:6};
const key = 'skywindow.v1';
export function viewpoint({az,alt,autoAlt,windowMode,ceiling,fov}) {
  return {az,alt,autoAlt,windowMode,ceiling,fov};
}
export function load() {
  const view = {...defaults,heights:{},language:/^ru(-|$)/i.test(globalThis.navigator?.language)?'ru':'en'};
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (!saved) return view;
    if(['en','ru'].includes(saved.language)) view.language=saved.language;
    if(saved.lat!=null && saved.city===undefined) view.city=false;
    for (const [k,v] of Object.entries(defaults)) {
      if (typeof v === 'boolean' && typeof saved[k] === 'boolean') view[k]=saved[k];
    }
    for (const [k,min,max] of [['lat',-85,85],['lng',-180,180],['az',0,360],
      ['alt',view.fullSky?-90:-85,view.fullSky?90:89.99],['fov',1,125],['twinkle',0,150],['hazeAmount',0,100],['floor',1,150],['eyeHeight',0,500],['ceiling',15,60]]) {
      if (Number.isFinite(saved[k]) && saved[k]>=min && saved[k]<=max) view[k]=saved[k];
    }
    if(typeof saved.deepSpace!=='boolean') view.deepSpace=view.galaxies || view.blackHoles;
    if([0,1e6,1e7,1e8,1e9,1e10].includes(saved.holeMinimum)) view.holeMinimum=saved.holeMinimum;
    if(['off','hover','always'].includes(saved.lines)) view.lines=saved.lines;
    else if(typeof saved.lines==='boolean') view.lines=saved.lines?'always':'off';
    if(saved.mode==='ambient') view.cleanSky=true;
    else if(['explore','science'].includes(saved.mode)) view.mode=saved.mode;
    else if(saved.science) view.mode='science';
    if(['celestial','night'].includes(saved.skyMode) || (saved.skyVersion===2 && saved.skyMode==='natural')) view.skyMode=saved.skyMode;
    if(Number.isFinite(saved.limit)) {
      view.limit=saved.limit;
      if(saved.fullCatalog===undefined) view.fullCatalog=saved.limit>=defaults.limit;
    }
    view.heights={};
    for(const [id,m] of Object.entries(saved.heights || {})) {
      if(/^\d+$/.test(id) && Number.isFinite(m) && m>0 && m<=1200) view.heights[id]=m;
    }
    const h=saved.home;
    if(h && typeof h.autoAlt==='boolean' && typeof h.windowMode==='boolean' &&
      [['az',0,360],['alt',-85,90],['ceiling',15,60],['fov',1,125]].every(
        ([k,min,max])=>Number.isFinite(h[k]) && h[k]>=min && h[k]<=max)) view.home=viewpoint(h);
    if(view.home && Number.isFinite(h.aspect) && h.aspect>0) view.home.aspect=h.aspect;
    if (view.lng === null) view.lat=null;
  } catch { /* Storage may be disabled. */ }
  return view;
}
export function save(view) {
  try { localStorage.setItem(key,JSON.stringify(view)); return true; }
  catch { return false; }
}

export function presentation(view) {
  if(view.fullSky) view={...view,ground:false,city:false,own:false};
  if(view.deepSpace===false) view={...view,galaxies:false,blackHoles:false};
  if(view.cleanSky) return {...view,deepSpace:false,science:false,allDetails:false,galaxies:false,blackHoles:false,tails:false,info:false,grid:false,own:false,lines:'off',trails:false};
  return {...view,science:view.mode==='science'};
}

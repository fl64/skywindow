import {figureName} from './i18n.js';
import {rad} from './projection.js';
const A = window.Astronomy;
const names = {32349:'Sirius',30438:'Canopus',69673:'Arcturus',91262:'Vega',24608:'Capella',
  24436:'Rigel',37279:'Procyon',27989:'Betelgeuse',97649:'Altair',21421:'Aldebaran',
  65474:'Spica',80763:'Antares',37826:'Pollux',102098:'Deneb',113368:'Fomalhaut',
  11767:'Polaris',49669:'Regulus',71683:'Alpha Centauri',60718:'Acrux',68702:'Hadar'};
const bodies = {Sun:'Sun',Moon:'Moon',Mercury:'Mercury',Venus:'Venus',Mars:'Mars',
  Jupiter:'Jupiter',Saturn:'Saturn',Uranus:'Uranus',Neptune:'Neptune'};
function vector([ra,dec]) {
  const c=Math.cos(dec*rad);
  return [c*Math.cos(ra*rad),c*Math.sin(ra*rad),Math.sin(dec*rad)];
}
// Illustrative display colors, not a reconstruction of a stellar spectrum.
const colors=[[-.35,157,191,255],[0,209,225,255],[.35,245,248,255],
  [.65,255,242,219],[1,255,218,173],[1.6,255,164,119],[2.2,255,131,99]];
export function starColor(bv) {
  if(!Number.isFinite(bv)) return '#ffffff';
  let i=1;
  while(i<colors.length-1 && bv>colors[i][0]) i++;
  const a=colors[i-1],b=colors[i],t=Math.min(1,Math.max(0,(bv-a[0])/(b[0]-a[0])));
  return '#'+[1,2,3].map(k=>Math.round(a[k]+(b[k]-a[k])*t).toString(16).padStart(2,'0')).join('');
}
async function galaxy() {
  const image=new Image();image.src='data/milky-way.png';await image.decode();
  const canvas=document.createElement('canvas');canvas.width=720;canvas.height=360;
  const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
  return ctx.getImageData(0,0,720,360).data;
}
const files=['star-catalog','galaxies','black-holes'];
const reading=new Map();
function read(name,modified) {
  if(modified) return readFile(name,modified);
  if(!reading.has(name)) reading.set(name,readFile(name).finally(()=>reading.delete(name)));
  return reading.get(name);
}
async function readFile(name,modified) {
  const response=await fetch(`data/${name}.json`,{cache:'no-cache'});
  if(!response.ok || response.status===204) throw Error(name);
  const file=await response.json();
  if(modified) modified[name]=response.headers?.get('Last-Modified');
  return file;
}

// Keep the curated measurements separate from the replaceable transient catalog.
function withMasses(base,rows) {
  const methods={stars:'Stellar dynamics',gas:'Gas dynamics',masers:'Maser dynamics',
    orbits:'Stellar orbits',ring:'EHT ring modelling'};
  if(!Array.isArray(rows) || rows.length!==67 || new Set(rows.map(r=>r?.name)).size!==67) return base;
  const systems=new Map(base.map(item=>[item.name,item]));
  if(systems.size!==base.length) return base;
  const compact=new Intl.NumberFormat('en-US',{notation:'compact',maximumSignificantDigits:3});
  for(const row of rows) {
    if(!row || typeof row.name!=='string' || typeof row.host!=='string') return base;
    const existing=systems.get(row.name);
    const center=row.ref==='1211.2816';
    const eq=row.eq ?? existing?.eq;
    if(!row.name || !row.host || (!center && !existing) || !Object.hasOwn(methods,row.method) ||
      !['1211.2816','2112.07478','1906.11243'].includes(row.ref) ||
      ![row.mass,row.plus,row.minus,row.mpc].every(n=>Number.isFinite(n) && n>0) ||
      !Array.isArray(eq) || eq.length!==2 || !eq.every(Number.isFinite) ||
      eq[0]<0 || eq[0]>=360 || Math.abs(eq[1])>90) return base;
    const source=center?'OpenNGC host center':row.ref==='2112.07478'?'Reid & Brunthaler (2004)':existing.source;
    const massText=compact.format(row.mass)+' M☉';
    systems.set(row.name,{...existing,...row,eq,source,massText,hostCenter:center,method:methods[row.method],
      info:'Supermassive black hole',distanceText:row.mpc<1?`${row.mpc*1000} kpc`:`${row.mpc} Mpc`});
  }
  return [...systems.values()];
}

export async function catalogsChanged(data) {
  const changes=await Promise.allSettled(files.map(async name=>{
    const response=await fetch(`data/${name}.json`,{method:'HEAD',cache:'no-store'});
    if(!response.ok || response.status===204) return false;
    return response.headers.get('Last-Modified')!==data.modified[name];
  }));
  return changes.some(change=>change.status==='fulfilled' && change.value);
}

async function snapshot(name,modified) {
  const file=await read(name,modified);
  if(!Array.isArray(file.rows) || !file.rows.length || !file.updated) throw Error(name);
  if(name==='star-catalog') {
    if(!Array.isArray(file.extra) || !file.properties || file.rows.length<5044 || file.extra.length<112910) throw Error(name);
  } else if(!file.rows.every(item=>item?.name && item.eq?.length===2 && item.eq.every(Number.isFinite))) throw Error(name);
  return file;
}

export async function catalog(local=true) {
  const modified={};
  async function stellar() {
    const runtime=local && await snapshot('star-catalog',modified).catch(()=>null);
    if(runtime) return [runtime.rows,runtime.properties,runtime.extra,runtime.updated];
    const bundled=await Promise.all([read('stars'),read('stellar').catch(()=>({})),read('hyg').catch(()=>[])]);
    return [...bundled,'2026-12-27'];
  }
  const [[stars,properties,extra,starDate],lines,texture,galaxies,holes,masses]=await Promise.all([
    stellar(),read('constellations'),local?galaxy().catch(()=>null):null,
    snapshot('galaxies',modified).catch(()=>null),local?snapshot('black-holes',modified).catch(()=>null):null,
    local?read('black-hole-masses').catch(()=>null):null]);

  return assemble(stars,properties,extra,starDate,lines,texture,galaxies,holes,masses,modified);
}

// The first frame needs only the bright stars and constellation paths.
export async function brightSky() {
  const [stars,properties,lines]=await Promise.all([
    read('stars'),read('stellar').catch(()=>({})),read('constellations')]);
  return assemble(stars,properties,[],null,lines,null,null,null,null,{});
}

function assemble(stars,properties,extra,starDate,lines,texture,galaxies,holes,masses,modified) {
  const figures=new Map(),tints=new Map();
  function star(row,alias,ly,spectrum,figure) {
    const seed=row[4],bv=row[3]==='' || row[3]==null?null:Number(row[3]);
    if(!tints.has(bv)) tints.set(bv,starColor(bv));
    return {v:vector(row),eq:row.slice(0,2),mag:row[2],bv,color:tints.get(bv),seed,ly,spectrum,figure,
      name:names[seed] || alias?.replace(/\s+/g,' ') || `HIP ${seed}`,named:!!names[seed]};
  }
  const all=stars.map(row=>{
    const [alias,ly,spectrum]=properties[row[4]] || [];
    const figure=A.Constellation((row[0]+360)%360/15,row[1]);
    figures.set(figure.symbol,figureName(figure.name));
    return star(row,alias,ly,spectrum,figureName(figure.name));
  });
  const vectors=new Float64Array(extra.length*3);
  extra.forEach((row,i)=>{
    const item=star(row,row[5],row[6],row[7],figures.get(row[8]));
    vectors.set(item.v,i*3);all.push(item);
  });
  const data=[all,lines.map(([name,paths])=>[name,paths.map(path=>path.map(vector))]),texture,vectors];
  data.modified=modified;
  data.starDate=starDate;
  for(const [layer,file] of [['galaxies',galaxies],['blackHoles',holes]]) {
    const rows=file && layer==='blackHoles'?withMasses(file.rows,masses):file?.rows || [];
    data[layer]=rows.map(item=>({...item,layer,v:vector(item.eq)}));
    data[layer+'Date']=file?.updated;
  }
  return data;
}
// Horizontal coordinates// Horizontal coordinates depend on the site and time, not the camera or twinkle phase.
let previous;
export function sky(data,view,date) {
  const second=Math.floor(+date/1000);
  if(previous?.data===data && previous.second===second && previous.lat===view.lat && previous.lng===view.lng && previous.fullSky===view.fullSky) return previous.chart;
  const [stars,lines]=data;
  const observer = new A.Observer(view.lat,view.lng,0);
  const [a,b,c]=A.Rotation_EQJ_HOR(date,observer).rot;
  function horizontal([x,y,z]) {
    // Astronomy Engine uses north, west, up. Azimuth increases eastward.
    const n=x*a[0]+y*b[0]+z*c[0],w=x*a[1]+y*b[1]+z*c[1],u=x*a[2]+y*b[2]+z*c[2];
    return [(Math.atan2(-w,n)/rad+360)%360,Math.atan2(u,Math.hypot(n,w))/rad];
  }
  const points=[];
  const vectors=data[3],base=stars.length-vectors.length/3;
  for(let i=0;i<base;i++) {
    const star=stars[i];
    const at=horizontal(star.v);
    if(view.fullSky || at[1]>=0) points.push({...star,at});
  }
  for (const [body,name] of Object.entries(bodies)) {
    const eq=A.Equator(body,date,observer,true,true);
    const h=A.Horizon(date,observer,eq.ra,eq.dec,null);
    const light=A.Illumination(body,date);
    points.push({body,name,named:true,at:[h.azimuth,h.altitude],distance:light.geo_dist*A.KM_PER_AU,mag:light.mag,phase:light.phase_fraction,
      info:body==='Moon'?`Illuminated ${Math.round(light.phase_fraction*100)}%`:''});
  }
  // Invert the orthonormal EQJ to north-west-up rotation for the survey texture.
  function milkyWay(east,north,up) {
    const x=north*a[0]-east*a[1]+up*a[2],y=north*b[0]-east*b[1]+up*b[2];
    const z=north*c[0]-east*c[1]+up*c[2];
    const col=Math.floor((Math.atan2(y,x)/rad*2+720)%720);
    const row=Math.min(359,Math.floor(180-2*Math.asin(Math.max(-1,Math.min(1,z)))/rad));
    return data[2][4*(row*720+col)]/255;
  }
  // Reject faint stars in Cartesian space before allocating coordinates or computing angles.
  function faint(view,width,height,draw) {
    if(!view.showStars || (!view.fullCatalog && view.limit<=6)) return;
    const az=view.az*rad,alt=view.alt*rad,sa=Math.sin(az),ca=Math.cos(az),sp=Math.sin(alt),cp=Math.cos(alt);
    const tx=Math.tan(view.fov*rad/2),ty=tx*height/width,f=width/(2*tx);
    for(let i=0;i<vectors.length;i+=3) {
      const x=vectors[i],y=vectors[i+1],z=vectors[i+2];
      const up=x*a[2]+y*b[2]+z*c[2];
      if(!view.fullSky && up<0) continue;
      const north=x*a[0]+y*b[0]+z*c[0],east=-(x*a[1]+y*b[1]+z*c[1]);
      const ahead=north*ca+east*sa,depth=ahead*cp+up*sp;
      if(depth<=.01) continue;
      const right=east*ca-north*sa,high=up*cp-ahead*sp;
      if(Math.abs(right)>depth*tx || Math.abs(high)>depth*ty) continue;
      const star=stars[base+i/3];
      if(view.fullCatalog || star.mag<=view.limit) draw(star,width/2+f*right/depth,height/2-f*high/depth);
    }
  }
  function* markers(view) {
    for(const layer of ['galaxies','blackHoles']) {
      if(!view[layer]) continue;
      for(const item of data[layer]) {
        if(!markerVisible(item,view.fov,view)) continue;
        const at=horizontal(item.v);
        if(view.fullSky || at[1]>=0) yield {...item,at};
      }
    }
  }
  const chart={fullSky:view.fullSky,points,horizontal,faint,markers,milkyWay:data[2]?milkyWay:null,lines:lines.map(([name,paths])=>[name,paths.map(path=>path.map(horizontal))])};
  previous={data,second,lat:view.lat,lng:view.lng,fullSky:view.fullSky,chart};
  return chart;
}

export function holeFilter(item,view) {
  if(item.candidate && !view.holeCandidates) return 'Candidates hidden';
  if(view.holeMinimum>0 && !item.mass) return 'Mass unknown · minimum mass active';
  if(item.mass<view.holeMinimum) return 'Below minimum mass';
  return '';
}

export function markerVisible(item,fov,view={}) {
  if(item.layer==='blackHoles') {
    if(holeFilter(item,view)) return false;
    if(view.holeAdaptive===false || fov<=5.001) return true;
    if(!item.mass) return fov<=(item.candidate?15:30);
    // Decrease the cutoff continuously from one billion at 90° to one million at 30°.
    return item.mass>=10**Math.min(9,4.5+fov/20);
  }
  if(fov<=5.001) return true;
  return Number.isFinite(item.mag) && item.mag<=9+2.5*Math.log2(90/Math.min(90,fov));
}

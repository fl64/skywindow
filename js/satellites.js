import {rad, clamp} from './projection.js';
const S=globalThis.satellite, A=globalThis.Astronomy;
export const lifetime=72*3600000;
export async function orbits() {
  const res=await fetch('data/satellites.json',{cache:'no-cache'});
  if (!res.ok) throw Error('orbits');
  return (await res.json()).map(row=>({name:row.OBJECT_NAME, id:row.NORAD_CAT_ID,
    epoch:Date.parse(row.EPOCH.replace(/Z?$/,'Z')), row}));
}
const source='https://orbit-data.mikepreston.org/v1/';
const interval=6*3600000;
async function checked(bytes,status) {
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  const digest=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
  if(digest!==status.sha256 || status.dataset!=='active') throw Error('Orbit checksum');
  const rows=JSON.parse(new TextDecoder().decode(bytes));
  if(!Array.isArray(rows) || rows.length!==status.record_count || rows.length<10000) throw Error('Incomplete orbits');
  const ids=new Set();
  const records=rows.map(row=>{
    const id=row.NORAD_CAT_ID,epoch=Date.parse(row.EPOCH.replace(/Z?$/,'Z'));
    if(!Number.isSafeInteger(id) || id<1 || ids.has(id) || typeof row.OBJECT_NAME!=='string' ||
      ![epoch,row.MEAN_MOTION,row.ECCENTRICITY,row.INCLINATION,row.RA_OF_ASC_NODE,row.ARG_OF_PERICENTER,
        row.MEAN_ANOMALY,row.BSTAR,row.MEAN_MOTION_DOT,row.MEAN_MOTION_DDOT].every(Number.isFinite) ||
      row.MEAN_MOTION<=0 || row.ECCENTRICITY<0 || row.ECCENTRICITY>=1) throw Error('Invalid orbit');
    ids.add(id);
    return {name:row.OBJECT_NAME,id,epoch,row};
  });
  const now=Date.now();
  if(!ids.has(25544) || records.filter(r=>Math.abs(now-r.epoch)<lifetime).length<records.length/2) throw Error('Stale orbits');
  return records;
}

export async function remoteOrbits(signal) {
  const url=source+'gp/active.json';
  let cache,previous;
  try {
    cache=await caches.open('skywindow-orbits-v1');
    const entry=await cache.match(url);
    if(entry) {
      const status=JSON.parse(entry.headers.get('x-snapshot'));
      const records=await checked(await entry.arrayBuffer(),status);
      const age=Date.now()-status.saved;
      if(age>=0 && age<interval) return {records,delay:interval-age};
      previous=records;
    }
  } catch { /* Private browsing and stale snapshots can bypass the cache. */ }
  async function get(path) {
    const response=await fetch(path,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal});
    if(!response.ok) throw Error('Orbit download');
    return response;
  }
  try {
    const {sha256,record_count,dataset}=await (await get(source+'status/gp/active.json')).json();
    const status={sha256,record_count,dataset,saved:Date.now()};
    const bytes=await (await get(url)).arrayBuffer();
    const records=await checked(bytes,status);
    if(cache && !signal.aborted) {
      try {await cache.put(url,new Response(bytes,{headers:{'x-snapshot':JSON.stringify(status)}}));}
      catch { /* Keep the validated in-memory copy if storage is full. */ }
    }
    return {records,delay:interval};
  } catch(error) {
    if(!previous) throw error;
    return {records:previous,delay:interval,stale:true};
  }
}

export function positions(records,view,date,includeBelow=false) {
  const site={longitude:view.lng*rad,latitude:view.lat*rad,height:((view.floor-1)*3+1.5)/1000};
  const solar=A.RotateVector(A.Rotation_EQJ_EQD(date),A.GeoVector('Sun',date,false));
  const length=Math.hypot(solar.x,solar.y,solar.z);
  function locate(rec,t) {
    const state=S.propagate(rec,t),p=state?.position;
    if (!p || !Number.isFinite(p.x+p.y+p.z)) return null;
    const h=S.ecfToLookAngles(site,S.eciToEcf(p,S.gstime(t)));
    if (!includeBelow && !(h.elevation>=(view.fullSky?-Math.PI/2:0))) return null;
    const dot=(p.x*solar.x+p.y*solar.y+p.z*solar.z)/length;
    // Cylindrical Earth shadow; ignores penumbra and attitude of solar panels.
    const shadow=dot<0 && p.x*p.x+p.y*p.y+p.z*p.z-dot*dot<6371**2;
    const result={at:[h.azimuth/rad,h.elevation/rad],distance:h.rangeSat,height:S.eciToGeodetic(p,S.gstime(t)).height,shadow};
    // Keep extra data out of worker frames and pass scans.
    if(includeBelow && state.velocity) {
      const {x,y,z}=state.velocity;
      result.speed=Math.hypot(x,y,z)*3600;
    }
    return result;
  }
  const result=[];
  for(const record of records) {
    const {epoch,name,id}=record;
    if (!(Math.abs(+date-epoch)<lifetime)) continue;
    const rec=record.rec ??= S.json2satrec(record.row);
    const p=locate(rec,date);
    if (!p || (view.litOnly && p.shadow)) continue;
    if(includeBelow) {
      p.designator=record.row.OBJECT_ID;
      if(record.row.MEAN_MOTION>0) p.period=1440/record.row.MEAN_MOTION;
    }
    const past=new Date(+date-2000);
    if(view.tails && Math.abs(+past-epoch)<lifetime) {
      const previous=locate(rec,past);
      if(previous && (view.fullSky || previous.at[1]>=0) && !(view.litOnly && previous.shadow)) p.past=previous.at;
    }
    const trail=[];
    if (view.trails) for(let t=0;t<=120;t+=5) {
      if(Math.abs(+date+t*1000-epoch)>=lifetime) break;
      const at=locate(rec,new Date(+date+t*1000))?.at;
      if(!at) break;
      trail.push(at);
    }
    result.push({...p,id,name:id===25544?'ISS':name,trail,
      brightness:p.shadow?0.18:clamp((600/p.distance)**2,0.24,1),
      info:`NORAD ${id} · ${Math.round(p.distance)} km · ${p.shadow?'in shadow':'sunlit'}`});
  }
  return result;
}

// Local range vectors stay continuous across north and directly overhead.
function localVector([az,alt],distance) {
  const horizontal=distance*Math.cos(alt*rad);
  return [horizontal*Math.sin(az*rad),horizontal*Math.cos(az*rad),distance*Math.sin(alt*rad)];
}

function motion(previous,current,range,output) {
  const [x,y,z]=localVector(current,range);
  const [a,b,c]=previous;
  return fraction=>{
    const east=x+(x-a)*fraction,north=y+(y-b)*fraction,up=z+(z-c)*fraction;
    output[0]=(Math.atan2(east,north)/rad+360)%360;
    output[1]=Math.atan2(up,Math.sqrt(east*east+north*north))/rad;
    return up>=0;
  };
}

// Reuse display coordinates between draws. Keep both worker samples intact.
export function movingSatellites(previous,current,interval,fullSky=false) {
  if(!(interval>0 && interval<=1500)) return ()=>current;
  const before=new Map(previous.map(p=>[p.id,p]));
  const rows=current.map(p=>{
    const old=before.get(p.id);
    if(!old) return {marker:p};
    const marker={...p,at:[...p.at]};
    const move=motion(localVector(old.at,old.distance),p.at,p.distance,marker.at);
    let tail;
    if(old.past && p.past) {
      marker.past=[...p.past];
      tail=motion(localVector(old.past,1),p.past,1,marker.past);
    }
    return {marker,move,tail};
  });
  const visible=[];
  return elapsed=>{
    if(elapsed<=0) return current;
    // Limit prediction if the next orbit update is late.
    const fraction=Math.min(elapsed,750)/interval;
    visible.length=0;
    for(const row of rows) {
      if(row.move && !row.move(fraction) && !fullSky) continue;
      row.tail?.(fraction);
      visible.push(row.marker);
    }
    return visible;
  };
}

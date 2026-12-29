import {rad, clamp} from './projection.js';
const S=globalThis.satellite, A=globalThis.Astronomy;
export const lifetime=72*3600000;
export async function orbits() {
  const res=await fetch('data/satellites.json',{cache:'no-cache'});
  if (!res.ok) throw Error('orbits');
  return (await res.json()).map(row=>({name:row.OBJECT_NAME, id:row.NORAD_CAT_ID,
    epoch:Date.parse(row.EPOCH.replace(/Z?$/,'Z')), row}));
}
export function positions(records,view,date,includeBelow=false) {
  const site={longitude:view.lng*rad,latitude:view.lat*rad,height:((view.floor-1)*3+1.5)/1000};
  const solar=A.RotateVector(A.Rotation_EQJ_EQD(date),A.GeoVector('Sun',date,false));
  const length=Math.hypot(solar.x,solar.y,solar.z);
  function locate(rec,t) {
    const state=S.propagate(rec,t),p=state?.position;
    if (!p || !Number.isFinite(p.x+p.y+p.z)) return null;
    const h=S.ecfToLookAngles(site,S.eciToEcf(p,S.gstime(t)));
    if (!includeBelow && !(h.elevation>=0)) return null;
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
      if(previous && previous.at[1]>=0 && !(view.litOnly && previous.shadow)) p.past=previous.at;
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

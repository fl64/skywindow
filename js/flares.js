import {clamp,rad} from './projection.js';
import {obstruction} from './search.js';
import {lifetime} from './satellites.js';

const hour=3600000,windowAngle=3,peakLimit=2;
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const unit=v=>{
  const n=Math.sqrt(dot(v,v));
  return {x:v.x/n,y:v.y/n,z:v.z/n};
};

// Compare the outgoing ray from a nadir-facing plate with the line to the observer.
// https://arxiv.org/pdf/2405.13091 describes this geometry, not our display thresholds.
export function reflection(p,observer,sun) {
  const r2=dot(p,p),d=dot(p,sun);
  if(d>=0 || r2-d*d<6371**2) return Infinity;
  const k=2*d/r2;
  const to=unit({x:observer.x-p.x,y:observer.y-p.y,z:observer.z-p.z});
  return Math.acos(clamp(k*dot(p,to)-dot(sun,to),-1,1))/rad;
}

export function flareWindow(sample,time) {
  // Refine a coarse minimum, then bracket the two threshold crossings separately.
  let lo=time-32000,hi=time+32000;
  for(let i=0;i<15;i++) {
    const a=lo+(hi-lo)/3,b=hi-(hi-lo)/3;
    if(sample(a).angle<sample(b).angle) hi=b;
    else lo=a;
  }
  const peak=Math.round((lo+hi)/2);
  if(!(sample(peak).angle<=peakLimit)) return;
  function edge(sign) {
    let a=peak,b=peak;
    do {
      b+=sign*1000;
      const {angle}=sample(b);
      if(!Number.isFinite(angle) || Math.abs(b-peak)>120000) return;
      if(angle>=windowAngle) break;
      a=b;
    } while(true);
    for(let i=0;i<8;i++) {
      const t=(a+b)/2;
      if(sample(t).angle<windowAngle) a=t;else b=t;
    }
    return Math.round((a+b)/2);
  }
  const start=edge(-1),end=edge(1);
  if(!(start<peak && peak<end)) return;
  const points=[];
  for(let t=start-20000;t<end+20000;t+=1000) points.push(sample(t));
  points.push(sample(start),sample(peak),sample(end));
  points.sort((a,b)=>a.time-b.time);
  if(points.some(p=>p.time>=start && p.time<=end && !p.clear)) return;
  return {start,peak,end,points};
}

export function searchFlares(S,A,records,site,blocks,time,progress=()=>{}) {
  const stop=time+24*hour;
  const rows=records.filter(r=>/^STARLINK-\d+$/.test(r.name) && r.epoch+lifetime>time && r.epoch-lifetime<stop)
    .map(r=>({...r,rec:S.json2satrec(r.row)}));
  if(!rows.length) return null;
  const geo={latitude:site.lat*rad,longitude:site.lng*rad,height:site.eye/1000};
  const fixed=S.geodeticToEcf(geo);
  const events=[];
  for(let t=time;t<=stop+60000;t+=60000) {
    if((t-time)%hour===0) progress((t-time)/hour);
    const date=new Date(t),observer=S.ecfToEci(fixed,S.gstime(date));
    const sun=unit(A.RotateVector(A.Rotation_EQJ_EQD(date),A.GeoVector('Sun',date,false)));
    // A low orbit must still see the Sun. Skip daylight and deep night.
    const solar=dot(unit(observer),sun);
    if(solar>-.10 || solar<-.84) continue;
    for(const row of rows) {
      if(Math.abs(t-row.epoch)>=lifetime+30000) continue;
      const p=S.propagate(row.rec,date)?.position;
      if(!p || dot(p,observer)<dot(observer,observer)-2000000) continue;
      if(!(reflection(p,observer,sun)<15)) continue;
      const sample=ms=>{
        const instant=new Date(ms),time=+instant;
        const pos=Math.abs(time-row.epoch)<lifetime && S.propagate(row.rec,instant)?.position;
        if(!pos) return {time,angle:Infinity};
        const rotation=S.gstime(instant);
        const angle=reflection(pos,S.ecfToEci(fixed,rotation),sun);
        const h=S.ecfToLookAngles(geo,S.eciToEcf(pos,rotation));
        const at=[h.azimuth/rad,h.elevation/rad];
        return {time,at,angle,clear:Number.isFinite(angle) && !obstruction(at,blocks,site)};
      };
      const event=flareWindow(sample,t);
      if(!event || event.start<time || event.end>stop || Math.abs(event.peak-t)>30000) continue;
      if(events.some(e=>e.id===row.id && Math.abs(e.peak-event.peak)<60000)) continue;
      events.push({...event,id:row.id,name:row.name});
    }
    if(events.length>=6) break;
  }
  return events.sort((a,b)=>a.peak-b.peak).slice(0,6);
}

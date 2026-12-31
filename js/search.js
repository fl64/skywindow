import {aliases} from './i18n.js';
import {rad} from './projection.js';

export function matches(index,query) {
  const key=query.trim().toLowerCase().replace(/^hip\s*/, 'hip ');
  const exact=[],prefix=[],rest=[];
  const normalized=key.replaceAll('ё','е');
  for(const item of index) {
    if(!key && !item.body && !item.named && item.id!==25544) continue;
    const name=item.name.toLowerCase(),alias=item.seed?`hip ${item.seed}`:'';
    if(key && (item.members || item.body)) {
      const names=[name,...aliases(item).map(value=>value.toLowerCase().replaceAll('ё','е'))];
      if(names.includes(normalized)) exact.push(item);
      else if(names.some(value=>value.startsWith(normalized))) prefix.push(item);
      else if(names.some(value=>value.includes(normalized))) rest.push(item);
      continue;
    }
    if(name===key || (alias && alias===key)) exact.push(item);
    else if(name.startsWith(key) || alias.startsWith(key)) prefix.push(item);
    else if(name.includes(key)) rest.push(item);
  }
  return [...exact,...prefix,...rest].slice(0,20);
}

// Only project the short suggestion list, not the full orbit catalog.
export function searchRows(index,query,describe) {
  const rows=matches(index,query).map(item=>({item,...describe(item)}));
  if(!query.trim()) rows.sort((a,b)=>a.rank-b.rank);
  return rows;
}

// Test the line of sight even outside the camera frustum.
export function obstruction([az,alt],rows,view) {
  if(view.fullSky) return '';
  if(alt<0) return 'Below the horizon';
  return blocked(az,Math.tan(alt*rad),Infinity,rows,view)?'Hidden behind a building':'';
}
function blocked(az,slope,limit,rows,view) {
  const dx=Math.sin(az*rad),dy=Math.cos(az*rad);
  for(const row of rows) {
    const roof=view.heights[row.id] || row.height;
    if(row.inside || row.nearest>limit || (slope>=0 && roof<view.eye+row.nearest*slope)) continue;
    for(let i=1;i<row.ring.length;i++) {
      const [x,y]=row.ring[i-1],[u,v]=row.ring[i];
      const a=x*dy-y*dx,b=u*dy-v*dx;
      if((a>0)===(b>0)) continue;
      const t=a/(a-b),distance=(x+t*(u-x))*dx+(y+t*(v-y))*dy;
      if(distance>0 && distance<=limit && view.eye+slope*distance<=roof) return true;
    }
  }
  return false;
}

// Clip long ways to the mapped area before sampling their centerlines.
export function nearestRoad(surfaces,rows,view) {
  const samples=[];
  for(const road of surfaces) {
    if(road.layer!=='roads' || road.area) continue;
    for(let i=1;i<road.points.length;i++) {
      const [x,y]=road.points[i-1],[u,v]=road.points[i],len=Math.hypot(u-x,v-y);
      if(!len) continue;
      const dx=(u-x)/len,dy=(v-y)/len,mid=-x*dx-y*dy;
      const start=Math.max(0,mid-800),end=Math.min(len,mid+800);
      for(let t=start;t<=end;t+=2) {
        const a=x+t*dx,b=y+t*dy,d=Math.hypot(a,b);
        if(d>800 || d<Math.max(2,view.eye/12)) continue;
        samples.push({distance:d,az:(Math.atan2(a,b)/rad+360)%360,alt:-Math.atan(view.eye/d)/rad});
      }
    }
  }
  samples.sort((a,b)=>a.distance-b.distance);
  return samples.find(p=>!blocked(p.az,-view.eye/p.distance,p.distance,rows,view));
}

export function directionAt(A,item,view) {
  const observer=new A.Observer(view.lat,view.lng,0);
  return time=>{
    if(item.body) {
      const eq=A.Equator(item.body,time,observer,true,true);
      const h=A.Horizon(time,observer,eq.ra,eq.dec,null);
      return [h.azimuth,h.altitude];
    }
    const [x,y,z]=item.v;
    const v=A.RotateVector(A.Rotation_EQJ_HOR(time,observer),new A.Vector(x,y,z,A.MakeTime(time)));
    return [(360+Math.atan2(-v.y,v.x)/rad)%360,Math.atan2(v.z,Math.hypot(v.x,v.y))/rad];
  };
}

// Sample one target, not the full catalog. Short gaps between buildings can be missed.
export function nextClear(A,item,date,rows,view) {
  const direction=directionAt(A,item,view);
  for(let minute=5;minute<=1440;minute+=5) {
    const time=new Date(+date+minute*60000);
    const at=direction(time);
    if(!obstruction(at,rows,view)) return time;
  }
  return null;
}

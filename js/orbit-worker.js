import '../vendor/astronomy.js';
import '../vendor/satellite.js';
import {positions,lifetime} from './satellites.js?v=sphere1';
import {camera} from './projection.js';
import {obstruction} from './search.js';

import {sampleArc} from './trajectory.js';

let records=[];
function trajectory({id,time,site,includeRange}) {
  const record=records.find(r=>r.id===id);
  if(!record) return null;
  const view={...site,trails:false,tails:false,litOnly:false};
  return sampleArc(time,1000,date=>{
    const p=positions([record],view,date,true)[0];
    return includeRange && p?[...p.at,p.distance]:p?.at;
  });
}
function frame({time,site}) {
  const valid=records.filter(r=>Math.abs(time-r.epoch)<lifetime);
  const sats=positions(valid,{...site,trails:false},new Date(time));
  if(site.trails) {
    const project=camera(site,site.width,site.height);
    const ids=new Set();
    for(const sat of sats) {
      const p=project(...sat.at);
      if(p && p[0]>=0 && p[1]>=0 && p[0]<site.width && p[1]<site.height) ids.add(sat.id);
    }
    const paths=positions(valid.filter(r=>ids.has(r.id)),site,new Date(time));
    const byId=new Map(paths.map(p=>[p.id,p.trail]));
    for(const sat of sats) sat.trail=byId.get(sat.id) || [];
  }
  return {time,sats,valid:valid.length};
}
function pass({time,site,blocks}) {
  const candidates=records.filter(r=>r.epoch+lifetime>time && r.epoch-lifetime<time+43200000);
  if(!candidates.length) return null;
  for(let t=time;t<=time+43200000;t+=30000) {
    const sats=positions(candidates,{...site,trails:false,tails:false},new Date(t));
    // Prefer a bright, high pass over a grazing one at the same instant.
    const score=p=>p.brightness*(.5+p.at[1]/90);
    sats.sort((a,b)=>score(b)-score(a));
    for(const sat of sats) {
      if(!obstruction(sat.at,blocks,site)) return {time:t,sat};
    }
  }
  return null;
}
self.onmessage=({data})=>{
  const {type,key}=data;
  try {
    if(type==='catalog') {records=data.records;return;}
    const result=type==='trajectory'?trajectory(data):type==='pass'?pass(data):frame(data);
    self.postMessage({type,key,result,camera:data.camera});
  } catch {self.postMessage({type,key,error:true});}
};

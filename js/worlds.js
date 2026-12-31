import {t} from './i18n.js';
import {rad} from './projection.js';

export function worldHosts(snapshot) {
  const names=new Set(),hosts=new Set();
  const result=snapshot.hosts.map(host=>{
    const {ra,dec,name,pc,planets}=host;
    if(!name || hosts.has(name) || ![ra,dec,pc].every(Number.isFinite) || ra<0 || ra>=360 ||
      Math.abs(dec)>90 || pc<=0 || !planets.length) throw Error('Invalid HWC host');
    hosts.add(name);
    for(const p of planets) {
      if(!p.name || names.has(p.name) || ![1,2].includes(p.sample) ||
        ![p.days,p.radius].every(v=>Number.isFinite(v) && v>0) || typeof p.estimated!=='boolean') throw Error('Invalid HWC planet');
      names.add(p.name);
    }
    const c=Math.cos(dec*rad);
    return {name,planets,layer:'worlds',radius:12,ly:Math.round(pc*32.6156)/10,
      v:[c*Math.cos(ra*rad),c*Math.sin(ra*rad),Math.sin(dec*rad)]};
  });
  if(snapshot.release!=='2024-03-21' || hosts.size!==58 || names.size!==70) throw Error('Incomplete HWC snapshot');
  return result;
}

export function visibleHosts(hosts,chart) {
  const rows=[];
  for(const host of hosts) {
    const at=chart.horizontal(host.v);
    if(chart.fullSky || at[1]>=0) rows.push({...host,at});
  }
  return rows;
}

export function worldStory(host,date) {
  const year=new Date(+date-host.ly*365.25*86400000).getUTCFullYear();
  return host.ly+' '+t('light-years')+' · '+t('Light from around ')+(year>0?year:(1-year)+' '+t('BCE'));
}

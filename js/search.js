import {rad} from './projection.js';

export function matches(index,query) {
  const key=query.trim().toLowerCase().replace(/^hip\s*/, 'hip ');
  const exact=[],prefix=[],rest=[];
  for(const item of index) {
    if(!key && !item.body && !item.named && item.id!==25544) continue;
    const name=item.name.toLowerCase(),alias=item.seed?`hip ${item.seed}`:'';
    if(name===key || (alias && alias===key)) exact.push(item);
    else if(name.startsWith(key) || alias.startsWith(key)) prefix.push(item);
    else if(name.includes(key)) rest.push(item);
  }
  return [...exact,...prefix,...rest].slice(0,20);
}

// Test the line of sight even outside the camera frustum.
export function obstruction([az,alt],rows,view) {
  if(alt<0) return 'Below the horizon';
  const dx=Math.sin(az*rad),dy=Math.cos(az*rad),slope=Math.tan(alt*rad);
  for(const row of rows) {
    const roof=view.heights[row.id] || row.height;
    if(row.inside || roof<view.eye+row.nearest*slope) continue;
    for(let i=1;i<row.ring.length;i++) {
      const [x,y]=row.ring[i-1],[u,v]=row.ring[i];
      const a=x*dy-y*dx,b=u*dy-v*dx;
      if((a>0)===(b>0)) continue;
      const t=a/(a-b),distance=(x+t*(u-x))*dx+(y+t*(v-y))*dy;
      if(distance>0 && view.eye+slope*distance<=roof) return 'Hidden behind a building';
    }
  }
  return '';
}

import {rad,clamp} from './projection.js';

// This is a readable grid reference with a typo check. It contains no secret.
const alphabet='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
function digits(n,length) {
  let text='';
  for(let i=0;i<length;i++) {
    text=alphabet[n%32]+text;
    n=Math.floor(n/32);
  }
  return text;
}

export function skyCode({lat,lng}) {
  const cell=(Math.round(lat*10)+850)*3601+Math.round(lng*10)+1800;
  const code='S'+digits(cell,5)+digits(cell%997,2);
  return code.slice(0,4)+'-'+code.slice(4);
}

export function readCode(text) {
  const code=text.toUpperCase().replace(/[\s-]/g,'');
  if(code.length!==8 || code[0]!=='S') return null;
  let cell=0;
  for(const char of code.slice(1,6)) {
    const n=alphabet.indexOf(char);
    if(n<0) return null;
    cell=cell*32+n;
  }
  if(cell>=1701*3601 || digits(cell%997,2)!==code.slice(6)) return null;
  return {lat:(Math.floor(cell/3601)-850)/10,lng:(cell%3601-1800)/10};
}

export function distanceKm(a,b) {
  const s=Math.sin((a.lat-b.lat)*rad/2)**2+
    Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((a.lng-b.lng)*rad/2)**2;
  return 12742*Math.asin(Math.sqrt(clamp(s,0,1)));
}

// The third component of the local rotation is the sine of the altitude.
export function zenith(A,site,date) {
  return A.Rotation_EQJ_HOR(date,new A.Observer(site.lat,site.lng,0)).rot.map(row=>row[2]);
}
export function elevationSine(up,v) {
  return up[0]*v[0]+up[1]*v[1]+up[2]*v[2];
}

export function commonStars(stars,local,remote,view,clear) {
  let best,count=0;
  const minimum=Math.sin(10*rad);
  for(const p of stars) {
    if(!view.showStars || (!view.fullCatalog && p.mag>view.limit)) continue;
    const here=elevationSine(local,p.v),there=elevationSine(remote,p.v);
    if(here<0 || there<0) continue;
    count++;
    if(here<minimum || there<minimum || best && p.mag>=best.mag) continue;
    if(clear(p)) best=p;
  }
  return {best,count};
}

export function remainingMinutes(A,site,other,v,date) {
  for(let min=0;min<=1440;min+=5) {
    const t=new Date(+date+min*60000);
    if(elevationSine(zenith(A,site,t),v)<0 || elevationSine(zenith(A,other,t),v)<0) return min;
  }
  return Infinity;
}

export function sharedOpacity(shared,star) {
  if(!shared || !star.seed) return 1;
  const match=shared.mode==='sky'?elevationSine(shared.up,star.v)>=0:star.seed===shared.seed;
  return match?1:1-(shared.mode==='sky'?.82:.7)*shared.strength;
}

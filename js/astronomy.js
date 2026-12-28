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
export async function catalog() {
  const [stars,lines]=await Promise.all(['stars','constellations'].map(async name=>{
    const response=await fetch(`data/${name}.json`);
    if (!response.ok) throw Error(name);
    return response.json();
  }));
  return [stars.map(row=>({v:vector(row),mag:row[2],bv:+row[3],seed:row[4],
    name:names[row[4]] || `HIP ${row[4]}`,named:!!names[row[4]]})),
    lines.map(([name,paths])=>[name,paths.map(path=>path.map(vector))])];
}
// Horizontal coordinates depend on the site and time, not the camera or twinkle phase.
let previous;
export function sky(data,view,date) {
  const second=Math.floor(+date/1000);
  if(previous?.data===data && previous.second===second && previous.lat===view.lat && previous.lng===view.lng) return previous.chart;
  const [stars,lines]=data;
  const observer = new A.Observer(view.lat,view.lng,0);
  const [a,b,c]=A.Rotation_EQJ_HOR(date,observer).rot;
  function horizontal([x,y,z]) {
    // Astronomy Engine uses north, west, up. Azimuth increases eastward.
    const n=x*a[0]+y*b[0]+z*c[0],w=x*a[1]+y*b[1]+z*c[1],u=x*a[2]+y*b[2]+z*c[2];
    return [(Math.atan2(-w,n)/rad+360)%360,Math.atan2(u,Math.hypot(n,w))/rad];
  }
  const points=[];
  for(const star of stars) {
    const at=horizontal(star.v);
    if(at[1]>=0) points.push({...star,at});
  }
  for (const [body,name] of Object.entries(bodies)) {
    const eq=A.Equator(body,date,observer,true,true);
    const h=A.Horizon(date,observer,eq.ra,eq.dec,null);
    const light=A.Illumination(body,date);
    points.push({body,name,named:true,at:[h.azimuth,h.altitude],mag:light.mag,phase:light.phase_fraction,
      info:body==='Moon'?`Illuminated ${Math.round(light.phase_fraction*100)}%`:''});
  }
  const chart={points,lines:lines.map(([name,paths])=>[name,paths.map(path=>path.map(horizontal))])};
  previous={data,second,lat:view.lat,lng:view.lng,chart};
  return chart;
}

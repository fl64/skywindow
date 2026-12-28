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
async function galaxy() {
  const image=new Image();image.src='data/milky-way.png';await image.decode();
  const canvas=document.createElement('canvas');canvas.width=720;canvas.height=360;
  const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
  return ctx.getImageData(0,0,720,360).data;
}
export async function catalog() {
  async function read(name) {
    const response=await fetch(`data/${name}.json`);
    if (!response.ok) throw Error(name);
    return response.json();
  }
  const [stars,lines,properties,texture]=await Promise.all([read('stars'),read('constellations'),read('stellar').catch(()=>({})),galaxy().catch(()=>null)]);
  return [stars.map(row=>{
    const seed=row[4], [alias,ly,spectrum]=properties[seed] || [];
    const figure=A.Constellation((row[0]+360)%360/15,row[1]).name;
    return {v:vector(row),eq:row.slice(0,2),mag:row[2],bv:+row[3],seed,ly,spectrum,figure,
      name:names[seed] || alias?.replace(/\s+/g,' ') || `HIP ${seed}`,named:!!names[seed]};
  }),
    lines.map(([name,paths])=>[name,paths.map(path=>path.map(vector))]),texture];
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
  const chart={points,horizontal,milkyWay:data[2]?milkyWay:null,lines:lines.map(([name,paths])=>[name,paths.map(path=>path.map(horizontal))])};
  previous={data,second,lat:view.lat,lng:view.lng,chart};
  return chart;
}

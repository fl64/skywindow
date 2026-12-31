import {clamp,rad} from './projection.js';

// Clear-sky art direction, not a radiometric model. Columns: zenith, middle sky, horizon.
const palette=[
  [-18,0x02040e,0x091328,0x213651],
  [-12,0x04081b,0x102043,0x47476a],
  [-6,0x081536,0x214577,0x978da9],
  [-2,0x12244c,0x456593,0xd8a09b],
  [1,0x1b3560,0x6184a7,0xf2bc95],
  [6,0x1a4c86,0x639bc4,0xf7dfc1],
  [16,0x195796,0x629fd0,0xc3dce8],
  [60,0x174881,0x5395cc,0xcde6ef]
];
const rgb=n=>[n>>16,n>>8&255,n&255];
export const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export const css=a=>`rgb(${a.map(Math.round).join(',')})`;
function smooth(a,b,v) {
  const t=clamp((v-a)/(b-a),0,1);
  return t*t*(3-2*t);
}
function unit([az,el]) {
  const h=Math.cos(el*rad);
  return [h*Math.sin(az*rad),h*Math.cos(az*rad),Math.sin(el*rad)];
}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

export function atmosphere(view,sky) {
  const sun=sky.points.find(p=>p.body==='Sun');
  const moon=sky.points.find(p=>p.body==='Moon');
  const dynamic=view.dynamic && view.skyMode!=='night';
  const elevation=dynamic?sun.at[1]:-18;
  const natural=dynamic && view.skyMode==='natural';
  let i=1;
  while(i<palette.length-1 && elevation>palette[i][0]) i++;
  const a=palette[i-1],b=palette[i],t=smooth(a[0],b[0],elevation);
  const [zenith,middle,horizon]=[1,2,3].map(k=>mix(rgb(a[k]),rgb(b[k]),t));
  const day=smooth(-8,14,elevation);
  const twilight=smooth(-15,-2,elevation)*(1-smooth(1,13,elevation));
  const moonlight=view.moonlight?moon.phase**2*smooth(0,35,moon.at[1])*(1-smooth(-12,-2,elevation)):0;
  const sunlight=dynamic && view.sunGlow?smooth(-8,2,elevation):0;
  const haze=view.haze?view.hazeAmount/100:0;
  const solar=unit(sun.at),lunar=unit(moon.at);
  const facing=(1+Math.cos((sun.at[0]-view.az)*rad))/2;
  const dusk=twilight*facing**3;
  const mist=mix(mix(horizon,[255,156,111],dusk*.56),[141,177,217],moonlight*.24);
  const ground=mix(mix([6,12,25],[34,53,75],day),[41,39,65],twilight);
  return {galaxy:view.milkyWay && sky.milkyWay,natural,dynamic,elevation,day,moonlight,sunlight,twilight,haze,solar,lunar,zenith,middle,horizon,mist,ground,
    extinction:view.extinction,celestial:dynamic && !natural};
}

export function visibility(light,p) {
  if(p.body==='Sun') return light.dynamic?1:0;
  if(p.body==='Moon') return .25+.75*Math.sqrt(p.phase);
  if(!light.natural) return 1;
  const v=unit(p.at);
  const extinction=light.extinction?1.7*(1-smooth(0,25,Math.abs(p.at[1]))):0;
  const glare=light.sunlight*4*Math.max(0,dot(v,light.solar))**12;
  const moon=light.moonlight*(.4+2.6*Math.max(0,dot(v,light.lunar))**22);
  const limit=7.6-14*smooth(-17,5,light.elevation)-extinction-glare-moon;
  return smooth(-.8,.8,limit-p.mag);
}

// Sample rays in world space so the bright horizon follows the Sun, including off screen.
export function skyPixels(light,view,width,height,aspect) {
  const pixels=new Uint8ClampedArray(width*height*4);
  const sx=Math.sin(view.az*rad),cx=Math.cos(view.az*rad);
  const sp=Math.sin(view.alt*rad),cp=Math.cos(view.alt*rad);
  const half=Math.tan(view.fov*rad/2);
  const {solar,lunar,twilight,sunlight,day,moonlight,zenith,middle,horizon}=light;
  for(let y=0;y<height;y++) {
    const vertical=(1-2*(y+.5)/height)*half/aspect;
    const up=sp+vertical*cp,forward=cp-vertical*sp;
    for(let x=0;x<width;x++) {
      const right=(2*(x+.5)/width-1)*half;
      const inv=1/Math.sqrt(1+right*right+vertical*vertical);
      const east=(forward*sx+right*cx)*inv,north=(forward*cx-right*sx)*inv,verticalRay=up*inv;
      const u=view.fullSky?Math.abs(verticalRay):Math.max(0,verticalRay);
      const ds=clamp(east*solar[0]+north*solar[1]+verticalRay*solar[2],-1,1);
      const dm=clamp(east*lunar[0]+north*lunar[1]+verticalRay*lunar[2],-1,1);
      const gold=twilight*Math.exp(-4*(1-ds)-u*3);
      const belt=twilight*Math.max(0,-ds)**3*Math.exp(-((u-.17)**2)*90);
      const shadow=twilight*Math.max(0,-ds)**3*Math.exp(-((u-.04)**2)*270);
      const sun=sunlight*(.32*Math.exp(-6*(1-ds))+.65*Math.exp(-135*(1-ds)));
      const moon=moonlight*(.05+.22*Math.exp(-18*(1-dm))+.36*Math.exp(-190*(1-dm)));
      const low=Math.exp(-u*(8-3*light.haze)),high=smooth(.04,1,u);
      const band=light.galaxy && u>0 && light.elevation<-5 ? light.galaxy(east,north,verticalRay)*
        smooth(0,.23,u)*(1-smooth(-17,-5,light.elevation))*(1-.64*moonlight) : 0;
      const k=(y*width+x)*4;
      for(let j=0;j<3;j++) {
        let c=middle[j]+(zenith[j]-middle[j])*high;
        c+=(horizon[j]-c)*low;
        c+=gold*((j===0?255:j===1?141:68)-c)*.88;
        c+=belt*(j===0?54:j===1?10:21)-shadow*(j===2?24:55);
        c+=(255-c)*sun*(j===2 ? .76 : 1);
        c+=moon*(j===0?108:j===1?156:220);
        c+=band*(j===0?38:j===1?41:55);
        pixels[k+j]=c*(light.celestial?1-.36*day:1);
      }
      pixels[k+3]=255;
    }
  }
  return pixels;
}

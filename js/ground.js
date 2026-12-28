import {raster,layers,size,scale} from './surfaces.js';
import {rad,clamp} from './projection.js';
import {mix} from './atmosphere.js';

// Intersect a camera ray with the same zero-height plane as the wall vertices.
export function groundRay(view,aspect) {
  const half=Math.tan(view.fov*rad/2);
  const s=Math.sin(view.alt*rad),c=Math.cos(view.alt*rad);
  const east=Math.sin(view.az*rad),north=Math.cos(view.az*rad);
  return (x,y)=>{
    const v=(1-2*y)*half/aspect,down=-s-v*c;
    if(down<=0) return null;
    const z=view.eye/down,right=(2*x-1)*half,forward=c-v*s;
    return [(east*forward+north*right)*z,(north*forward-east*right)*z,z];
  };
}
function grain(x,y) {
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
  function value(a,b) {
    const h=Math.imul(a,1597334677)^Math.imul(b,3812015801);
    return Math.imul(h^(h>>>16),2246822519)/2147483648;
  }
  return (1-v)*((1-u)*value(i,j)+u*value(i+1,j))+v*((1-u)*value(i,j+1)+u*value(i+1,j+1));
}
// Match the tint used for walls, with less direct light on the ground.
export function groundTones(light) {
  const tint=.19*light.day+.11*light.twilight+.06*light.moonlight;
  const near=mix(mix([15,24,41],[27,38,53],light.day),light.mist,tint);
  const far=mix(near,light.mist,.04+.15*light.haze);
  return {near,far};
}
function drawCurbs(b,edges,view,w,h,horizon,day) {
  const a=view.az*rad,p=view.alt*rad,f=w/(2*Math.tan(view.fov*rad/2));
  const sa=Math.sin(a),ca=Math.cos(a),sp=Math.sin(p),cp=Math.cos(p);
  function point(x,y) {
    const ahead=x*sa+y*ca;
    return [x*ca-y*sa,ahead*sp+view.eye*cp,ahead*cp-view.eye*sp];
  }
  b.save();b.beginPath();b.rect(0,horizon,w,h-horizon);b.clip();b.beginPath();
  for(const [x,y,u,v] of edges) {
    let left=point(x,y),right=point(u,v);
    if(left[2]>right[2]) [left,right]=[right,left];
    if(right[2]<=.1) continue;
    if(left[2]<.1) {
      const t=(.1-left[2])/(right[2]-left[2]);
      left=left.map((n,i)=>n+t*(right[i]-n));
    }
    b.moveTo(w/2+f*left[0]/left[2],h/2+f*left[1]/left[2]);
    b.lineTo(w/2+f*right[0]/right[2],h/2+f*right[1]/right[2]);
  }
  b.lineWidth=1.4;b.strokeStyle=`rgba(153,177,200,${.09+.05*day})`;b.stroke();b.restore();
}
export function groundLayer() {
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  let previous,source,options,map,refined;
  return (b,view,light,w,h,horizon,contacts)=>{
    const rows=view.ground && view.surfaces?.length?view.surfaces:null;
    const selected=layers.map(key=>+view[key]).join('')+view.streetLights;
    if(rows!==source || selected!==options) {
      source=rows;options=selected;map=rows?raster(rows,view):null;previous=null;
    }
    const {near,far}=groundTones(light);
    const key=[w,h,Math.round(light.day*100),view.eye,view.az,view.alt,view.fov,...near.map(Math.round),...far.map(Math.round)].join('/');
    if(previous!==key || !refined) {
      // Refine after a stationary frame, not during continuous camera movement.
      refined=previous===key;
      canvas.width=refined?Math.min(w,960):360;
      canvas.height=clamp(Math.ceil((h-horizon)/w*canvas.width),2,refined?620:220);
      const image=ctx.createImageData(canvas.width,canvas.height),ray=groundRay(view,w/h);
      let k=0;
      for(let j=0;j<canvas.height;j++) {
        const y=(horizon+(h-horizon)*(j+.5)/canvas.height)/h;
        for(let i=0;i<canvas.width;i++) {
          const [x,n,z]=ray((i+.5)/canvas.width,y) || [0,0,1e6];
          const fade=1-Math.exp(-z/390);
          const texture=(grain(x/18,n/18)*4+grain(x/4,n/4)*3/(1+z/140)+grain(x,n)*2/(1+z/40))*(1-fade);
          const col=Math.floor(size/2+x*scale),row=Math.floor(size/2-n*scale);
          const inside=map && col>=0 && col<size && row>=0 && row<size;
          const pos=4*(row*size+col),alpha=inside?map.pixels[pos+3]/255:0;
          const lamp=inside && map.lights?map.lights[pos+3]/255*(1-light.day):0;
          for(let c=0;c<3;c++) {
            // Materials are offsets from a neutral courtyard, not fixed daylight colors.
            const offset=alpha?map.pixels[pos+c]-(80+c*5):0;
            const base=near[c]+offset*(.37+.31*light.day)*alpha;
            image.data[k++]=base+(far[c]-base)*fade+texture*(1-.65*alpha)+lamp*(c===0?102:c===1?74:42)*(1-fade);
          }
          image.data[k++]=255;
        }
      }
      ctx.putImageData(image,0,0);previous=key;
    }
    b.drawImage(canvas,0,horizon,w,h-horizon);
    if(map?.edges.length) drawCurbs(b,map.edges,view,w,h,horizon,light.day);
    if(!contacts?.length) return;
    b.save();b.beginPath();b.rect(0,horizon,w,h-horizon);b.clip();b.lineCap='round';
    for(const [x,y,u,v,size] of contacts) {
      b.beginPath();b.moveTo(x,y);b.lineTo(u,v);
      b.lineWidth=size;b.strokeStyle='#01091338';b.stroke();
      b.lineWidth=size*.35;b.strokeStyle='#01091366';b.stroke();
    }
    b.restore();
  };
}

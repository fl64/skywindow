import {raster,layers,size,scale} from './surfaces.js';
import {rad,clamp,frustum} from './projection.js';
import {mix,css} from './atmosphere.js';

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
// Clip in camera space before projecting. A road may run beneath the observer.
export function streetCamera(view,w,h) {
  const a=view.az*rad,p=view.alt*rad,f=w/(2*Math.tan(view.fov*rad/2));
  const sa=Math.sin(a),ca=Math.cos(a),sp=Math.sin(p),cp=Math.cos(p);
  function point([x,y]) {
    const ahead=x*sa+y*ca;
    return [x*ca-y*sa,ahead*sp+view.eye*cp,ahead*cp-view.eye*sp];
  }
  function polygon(ring) {
    const out=[];
    let last=point(ring.at(-1));
    for(const vertex of ring) {
      const next=point(vertex);
      if((last[2]>.1)!==(next[2]>.1)) {
        const t=(.1-last[2])/(next[2]-last[2]);
        out.push(last.map((n,i)=>n+t*(next[i]-n)));
      }
      if(next[2]>.1) out.push(next);
      last=next;
    }
    return out.map(([x,y,z])=>[w/2+f*x/z,h/2+f*y/z]);
  }
  return {point,polygon,f};
}
function streetPaths(mesh,view,w,h) {
  const {point,polygon,f}=streetCamera(view,w,h);
  const paths={lamps:[]},inFrame=frustum(view,w,h);
  for(const key of ['edges','roads','paths']) {
    const path=paths[key]=new Path2D();
    for(const ring of mesh[key]) {
      if(!inFrame(ring.box,0)) continue;
      const poly=polygon(ring);
      if(poly.length<3 || poly.every(([x])=>x<0) || poly.every(([x])=>x>w) ||
        poly.every(([,y])=>y<0) || poly.every(([,y])=>y>h)) continue;
      path.moveTo(...poly[0]);
      for(let i=1;i<poly.length;i++) path.lineTo(...poly[i]);
      path.closePath();
    }
  }
  for(const lamp of mesh.lamps) {
    const [x,y,z]=point(lamp);
    if(z<=.1) continue;
    const u=w/2+f*x/z,v=h/2+f*y/z,r=Math.min(w,9*f/z);
    if(u>=-r && u<w+r && v>=-r && v<h+r) paths.lamps.push([u,v,r,clamp(view.eye/z,.08,1)]);
  }
  return paths;
}
function drawStreets(b,paths,view,w,h,horizon,light,near,far) {
  b.save();b.beginPath();b.rect(0,horizon,w,h-horizon);b.clip();
  const ray=groundRay(view,w/h);
  for(const [key,offset] of [['edges',36],['roads',21],['paths',30]]) {
    const tone=near.map((n,i)=>n+offset*(1+.65*light.day)-i*(key==='paths'?3:1));
    const gradient=b.createLinearGradient(0,horizon,0,h);
    for(const t of [0,.01,.025,.05,.1,.2,.4,.7,1]) {
      const z=ray(.5,(horizon+t*(h-horizon))/h)?.[2] ?? Infinity;
      gradient.addColorStop(t,css(mix(far,tone,Math.exp(-z/390))));
    }
    b.fillStyle=gradient;b.fill(paths[key]);
  }
  if(light.day<1) for(const [x,y,r,squash] of paths.lamps) {
    b.save();b.translate(x,y);b.scale(1,squash);
    const glow=b.createRadialGradient(0,0,0,0,0,r);
    glow.addColorStop(0,'#ffcb83');glow.addColorStop(.24,'#ffcb8366');glow.addColorStop(1,'#ffcb8300');
    b.globalAlpha=.48*(1-light.day);b.fillStyle=glow;b.fillRect(-r,-r,r*2,r*2);b.restore();
  }
  b.restore();
}
export function groundLayer() {
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  let previous,source,options,map,refined,paths,cameraKey;
  return (b,view,light,w,h,horizon,contacts)=>{
    const rows=view.ground && view.surfaces?.length?view.surfaces:null;
    const selected=layers.map(key=>+view[key]).join('')+view.streetLights;
    if(rows!==source || selected!==options) {
      source=rows;options=selected;map=rows?raster(rows,view):null;previous=null;cameraKey=null;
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
          for(let c=0;c<3;c++) {
            // Materials are offsets from a neutral courtyard, not fixed daylight colors.
            const offset=alpha?map.pixels[pos+c]-(80+c*5):0;
            const base=near[c]+offset*(.37+.31*light.day)*alpha;
            image.data[k++]=base+(far[c]-base)*fade+texture*(1-.65*alpha);
          }
          image.data[k++]=255;
        }
      }
      ctx.putImageData(image,0,0);previous=key;
    }
    b.drawImage(canvas,0,horizon,w,h-horizon);
    if(map) {
      const camera=[w,h,view.eye,view.az,view.alt,view.fov].join('/');
      if(camera!==cameraKey) {paths=streetPaths(map.mesh,view,w,h);cameraKey=camera;}
      drawStreets(b,paths,view,w,h,horizon,light,near,far);
    }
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

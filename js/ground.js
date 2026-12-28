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
export function groundLayer() {
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  let previous;
  return (b,view,light,w,h,horizon,contacts)=>{
    const near=mix([19,29,39],[65,79,78],light.day);
    const far=mix(near,light.mist,.28+.36*light.haze);
    const key=[w,h,view.eye,view.az,view.alt,view.fov,...near.map(Math.round),...far.map(Math.round)].join('/');
    if(previous!==key) {
      canvas.width=360;canvas.height=clamp(Math.ceil((h-horizon)/w*360),2,200);
      const image=ctx.createImageData(canvas.width,canvas.height),ray=groundRay(view,w/h);
      let k=0;
      for(let j=0;j<canvas.height;j++) {
        const y=(horizon+(h-horizon)*(j+.5)/canvas.height)/h;
        for(let i=0;i<canvas.width;i++) {
          const [x,n,z]=ray((i+.5)/canvas.width,y) || [0,0,1e6];
          const fade=1-Math.exp(-z/330);
          const texture=(grain(x/16,n/16)*8+grain(x/3,n/3)*5/(1+z/140)+grain(x,n)*3/(1+z/40))*(1-fade);
          for(let c=0;c<3;c++) image.data[k++]=near[c]+(far[c]-near[c])*fade+texture;
          image.data[k++]=255;
        }
      }
      ctx.putImageData(image,0,0);previous=key;
    }
    b.drawImage(canvas,0,horizon,w,h-horizon);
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

import {rad,wrap,frustum} from './projection.js';

// Local east/north metres on a flat site. The observer's own footprint would hide the whole sky.
export function footprints(rows,{lat,lng}) {
  const result=[];
  for(const row of rows) {
    const ring=row.geometry.map(p=>[(wrap(p.lon-lng+180)-180)*111195*Math.cos(lat*rad),(p.lat-lat)*111195]);
    let inside=false,nearest=Infinity;
    for(let i=1;i<ring.length;i++) {
      const [x,y]=ring[i-1],[u,v]=ring[i];
      if((y>0)!==(v>0) && x-(u-x)*y/(v-y)>0) inside=!inside;
      const t=Math.max(0,Math.min(1,-(x*(u-x)+y*(v-y))/((u-x)**2+(v-y)**2||1)));
      nearest=Math.min(nearest,Math.hypot(x+t*(u-x),y+t*(v-y)));
    }
    if(!inside && (nearest<=1 || nearest>700)) continue;
    const box={west:Infinity,east:-Infinity,south:Infinity,north:-Infinity};
    const light=[];
    ring.forEach(([x,y],i)=>{
      box.west=Math.min(box.west,x);box.east=Math.max(box.east,x);
      box.south=Math.min(box.south,y);box.north=Math.max(box.north,y);
      if(i) {
        const dx=x-ring[i-1][0],dy=y-ring[i-1][1];
        light[i]=7+14*Math.abs(.8*dx+.6*dy)/(Math.hypot(dx,dy)||1);
      }
    });
    result.push({...row,ring,nearest,inside,box,light});
  }
  return result;
}

export function heightSource(row,view) {
  if(view.heights?.[row.id]) return 'Manual height';
  if(!row.estimated) return 'OSM height';
  return row.floors?'From floor count':'Estimate without floor count';
}

// Clip before dividing by depth. A wall may straddle the camera plane.
function clipped(points) {
  const out=[];
  let a=points.at(-1);
  for(const b of points) {
    if((a[2]>.05)!==(b[2]>.05)) {
      const t=(.05-a[2])/(b[2]-a[2]);
      out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),.05]);
    }
    if(b[2]>.05) out.push(b);
    a=b;
  }
  return out;
}

export function skyline(buildings,view,width,height,buffers={}) {
  const f=width/(2*Math.tan(view.fov*rad/2));
  const sin=Math.sin(view.az*rad),cos=Math.cos(view.az*rad);
  const pitch=Math.sin(view.alt*rad),level=Math.cos(view.alt*rad);
  const inFrame=frustum(view,width,height);
  const size=width*height;
  if(buffers.depth?.length!==size) {
    buffers.depth=new Float32Array(size);
    buffers.owner=new Uint32Array(size);
    buffers.pixels=new Uint8ClampedArray(size*4);
  } else {
    const {first,last}=buffers;
    buffers.depth.fill(0,first,last);
    buffers.owner.fill(0,first,last);
    buffers.pixels.fill(0,first*4,last*4);
  }
  const {depth,owner,pixels}=buffers;
  buffers.first=size;buffers.last=0;
  function face(vertices,index,shade,haze,wall) {
    // Blend colour, not opacity: distant walls must still hide stars and satellites.
    const clear=1-haze;
    const red=clear*shade+haze*81,green=clear*(shade+11)+haze*104;
    const blue=clear*(shade*1.14+28)+haze*133;
    const poly=clipped(vertices).map(([x,y,z])=>[width/2+f*x/z,height/2+f*y/z,1/z]);
    if(poly.length<3) return;
    let min=height,max=0;
    for(const [,y] of poly) {min=Math.min(min,y);max=Math.max(max,y);}
    if(max<=0 || min>=height) return;
    buffers.first=Math.min(buffers.first,Math.max(0,Math.floor(min))*width);
    buffers.last=Math.max(buffers.last,Math.min(height,Math.ceil(max))*width);
    // Even-odd spans support concave roofs. Reciprocal depth is linear in screen space.
    for(let y=Math.max(0,Math.ceil(min-.5));y<height && y+.5<max;y++) {
      const spans=[];
      let a=poly.at(-1);
      for(const b of poly) {
        if((a[1]>y+.5)!==(b[1]>y+.5)) {
          const t=(y+.5-a[1])/(b[1]-a[1]);
          spans.push([a[0]+t*(b[0]-a[0]),a[2]+t*(b[2]-a[2])]);
        }
        a=b;
      }
      spans.sort((a,b)=>a[0]-b[0]);
      for(let j=1;j<spans.length;j+=2) {
        const [left,z0]=spans[j-1],[right,z1]=spans[j];
        for(let x=Math.max(0,Math.ceil(left-.5));x<width && x+.5<right;x++) {
          const z=z0+(x+.5-left)*(z1-z0)/(right-left),k=y*width+x;
          if(z<=depth[k]) continue;
          depth[k]=z;owner[k]=index+1;
          // Reconstruct wall coordinates from reciprocal depth. Light placement is decorative.
          if(wall && z>.003) {
            const up=view.eye+((height/2-y-.5)*level/f+pitch)/z;
            const lateral=(x+.5-width/2)/(f*z),ahead=(level-(height/2-y-.5)*pitch/f)/z;
            const along=Math.hypot(lateral-wall.x,ahead-wall.d);
            const slot=along/3.6,floor=up/3;
            const id=Math.imul(Math.floor(slot)+wall.seed,73856093)^Math.imul(Math.floor(floor),19349663);
            if(up<wall.roof-.6 && along<wall.length-.6 && Math.abs(slot%1-.5)<.18 &&
              Math.abs(floor%1-.55)<.2 && (id>>>0)%11<2) {
              const strength=view.windowLight*(1-haze);
              pixels[k*4]=red+(247-red)*strength;pixels[k*4+1]=green+(187-green)*strength;
              pixels[k*4+2]=blue+(115-blue)*strength;pixels[k*4+3]=255;continue;
            }
          }
          pixels[k*4]=red;pixels[k*4+1]=green;pixels[k*4+2]=blue;pixels[k*4+3]=255;
        }
      }
    }
  }
  const contacts=[];
  buildings.forEach((row,index)=>{
    if(row.inside) return;
    const roof=view.heights?.[row.id] || row.height;
    if(!inFrame(row.box,roof)) return;
    const points=row.ring.map(([east,north])=>[east*cos-north*sin,east*sin+north*cos]);
    function vertex([x,d],up) {return [x,d*pitch-up*level,d*level+up*pitch];}
    const high=points.map(p=>vertex(p,roof-view.eye));
    const low=points.map(p=>vertex(p,-view.eye));
    const haze=view.perspective && view.haze?1-Math.exp(-row.nearest*view.hazeAmount/30550):0;
    if(roof<view.eye) face(high,index,36,haze);
    for(let i=1;i<points.length;i++) {
      const [x,y,z]=low[i-1],[u,v,d]=low[i];
      if(z>.05 && d>.05 && Math.min(y/z,v/d)*f<height/2) {
        contacts.push([width/2+f*x/z,height/2+f*y/z,width/2+f*u/d,height/2+f*v/d,
          Math.max(2,Math.min(26,3*f*view.eye/(z*d)))]);
      }
      const [left,near]=points[i-1],[right,far]=points[i];
      const wall=view.windowLight && {x:left,d:near,length:Math.hypot(right-left,far-near),roof,seed:(row.id || index)+i};
      face([high[i-1],high[i],low[i],low[i-1]],index,row.light[i],haze,wall);
    }
  });
  const labels=[];
  // The first roof pixel can switch corners after a fraction of a degree.
  // Anchor the label to the widest visible span in the top eight rows instead.
  for(let k=buffers.first;k<buffers.last;) {
    const id=owner[k];
    if(!id) {k++;continue;}
    const start=k,y=Math.floor(k/width),end=(y+1)*width;
    while(k<end && owner[k]===id) k++;
    const span=k-start;
    const label=labels[id] ??= {row:buildings[id-1],top:y,span:0,count:0};
    label.count+=span;
    if(y<label.top+8 && span>label.span) {
      label.span=span;label.x=start%width+Math.floor(span/2);label.y=y;
    }
  }
  if(!labels.length) return null;
  return {pixels,contacts,labels:labels.filter(Boolean).sort((a,b)=>b.count-a.count),
    at:(x,y)=>x>=0 && x<width && y>=0 && y<height?buildings[owner[Math.floor(y)*width+Math.floor(x)]-1]:null};
}

// Centred on the observer, with the same near-plane clipping as solid buildings.
export function outline(buildings,view,width,height) {
  const lines=[];
  const f=width/(2*Math.tan(view.fov*rad/2));
  const sin=Math.sin(view.az*rad),cos=Math.cos(view.az*rad);
  const pitch=Math.sin(view.alt*rad),level=Math.cos(view.alt*rad);
  function edge(a,b) {
    if(a[2]<=.05 && b[2]<=.05) return;
    if(a[2]>b[2]) [a,b]=[b,a];
    if(a[2]<=.05) {
      const t=(.05-a[2])/(b[2]-a[2]);
      a=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),.05];
    }
    lines.push([width/2+f*a[0]/a[2],height/2+f*a[1]/a[2],width/2+f*b[0]/b[2],height/2+f*b[1]/b[2]]);
  }
  for(const row of buildings) {
    if(!row.inside) continue;
    const roof=(view.heights[row.id] || row.height)-view.eye;
    let last;
    for(const [east,north] of row.ring) {
      const x=east*cos-north*sin,d=east*sin+north*cos;
      const point=up=>[x,d*pitch-up*level,d*level+up*pitch];
      const base=point(-view.eye),top=point(roof);
      if(last) {edge(last.base,base);edge(last.top,top);edge(base,top);}
      last={base,top};
    }
  }
  return lines;
}

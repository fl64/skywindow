import {rad,wrap} from './projection.js';

const widths={motorway:12,trunk:10,primary:9,secondary:8,tertiary:7,residential:6,
  unclassified:5,service:3.5,living_street:4,track:3,road:5,footway:1.6,path:1.4,
  pedestrian:3,cycleway:2.2,steps:1.6,bridleway:2};
const paths=new Set(['footway','path','pedestrian','cycleway','steps','bridleway']);
const green=new Set(['grass','meadow','forest','recreation_ground','village_green','allotments']);
export const layers=['yards','green','parking','water','roads','paths'];
export function surface({tags:t,geometry}) {
  if(!t || !Array.isArray(geometry) || geometry.length<2 || t.building && t.building!=='no') return;
  if(!geometry.every(p=>Number.isFinite(p?.lat) && Number.isFinite(p.lon) && Math.abs(p.lat)<=90 && Math.abs(p.lon)<=180)) return;
  if(t.bridge && t.bridge!=='no' || t.tunnel && t.tunnel!=='no' || +t.layer || t.location==='underground') return;
  const first=geometry[0],last=geometry.at(-1),closed=geometry.length>=4 && first.lat===last.lat && first.lon===last.lon;
  const kind=(t.highway || '').replace(/_link$/,'');
  if(Object.hasOwn(widths,kind)) {
    if(t.area==='yes' && !closed) return;
    const width=Number(String(t.width || '').replace(/\s*m$/,'').replace(',','.'));
    return {layer:paths.has(kind)?'paths':'roads',geometry,area:t.area==='yes',
      width:width>=.4 && width<=60?width:widths[kind],sidewalk:t.sidewalk,lit:t.lit!=='no'};
  }
  if(!closed) return;
  let layer;
  if(t.natural==='water' || t.waterway==='riverbank' || t.landuse==='reservoir') layer='water';
  else if(t.amenity==='parking' && (!t.parking || ['surface','street_side','lane'].includes(t.parking))) layer='parking';
  else if(green.has(t.landuse) || ['grassland','wood','scrub'].includes(t.natural) || ['park','garden'].includes(t.leisure)) layer='green';
  else if(t.landuse==='residential' || t.man_made==='courtyard' || t.place==='square') layer='yards';
  if(layer) return {layer,geometry,area:true};
}
export function localSurfaces(rows,{lat,lng}) {
  const scale=111195*Math.cos(lat*rad);
  return rows.map(({geometry,...properties})=>({...properties,
    points:geometry.map(p=>[(wrap(p.lon-lng+180)-180)*scale,(p.lat-lat)*111195])}));
}

// A north-up texture keeps boundaries stable across camera movements.
export const size=2048,scale=size/1600;
const palette={yards:'#535755',green:'#395a43',parking:'#60676d',water:'#26465e',roads:'#7b828a',paths:'#999a91'};
export function raster(rows,view) {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.translate(size/2,size/2);ctx.scale(scale,-scale);ctx.lineJoin=ctx.lineCap='round';
  const streets=[];
  for(const layer of layers) {
    if(!view[layer]) continue;
    const group=rows.filter(r=>r.layer===layer);
    // Stroke all casings before the pavement so intersections remain open.
    for(const border of [true,false]) for(const r of group) {
      const color=palette[layer];
      ctx.beginPath();for(const [x,y] of r.points) ctx.lineTo(x,y);
      if(r.area) {
        if(border) continue;
        ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#27354440';ctx.lineWidth=1;ctx.stroke();continue;
      }
      ctx.strokeStyle=border?(layer==='roads'?'#909795':'#454b51'):color;
      ctx.lineWidth=r.width+(border?(layer==='roads'?1.5:.7):0);ctx.stroke();
      if(!border && layer==='roads') streets.push(r);
    }
  }
  function roadside(lamps) {
    for(const r of streets) {
      let distance=12;
      for(let i=1;i<r.points.length;i++) {
        const [x,y]=r.points[i-1],[u,v]=r.points[i],len=Math.hypot(u-x,v-y);
        if(!len) continue;
        const dx=(u-x)/len,dy=(v-y)/len;
        if(lamps) {
          if(!r.lit) continue;
          for(;distance<len;distance+=34) {
            const a=x+dx*distance-dy*r.width/2,b=y+dy*distance+dx*r.width/2;
            if(Math.abs(a)>810 || Math.abs(b)>810) continue;
            const glow=ctx.createRadialGradient(a,b,0,a,b,10);
            glow.addColorStop(0,'white');glow.addColorStop(.24,'#ffffff6b');glow.addColorStop(1,'#ffffff00');
            ctx.fillStyle=glow;ctx.fillRect(a-10,b-10,20,20);
          }
          distance-=len;
        } else if(view.paths) for(const side of ['left','right']) {
          if(!['both','yes',side].includes(r.sidewalk)) continue;
          const d=(r.width/2+1.4)*(side==='left'?1:-1);
          ctx.beginPath();ctx.moveTo(x-dy*d,y+dx*d);ctx.lineTo(u-dy*d,v+dx*d);
          ctx.lineWidth=1.6;ctx.strokeStyle=palette.paths;ctx.stroke();
        }
      }
    }
  }
  roadside(false);
  const pixels=ctx.getImageData(0,0,size,size).data;
  const edges=curbs(streets);
  if(!view.streetLights || !streets.length) return {pixels,edges};
  ctx.clearRect(-800,-800,1600,1600);roadside(true);
  return {pixels,edges,lights:ctx.getImageData(0,0,size,size).data};
}

// Keep only the nearby part of each curb, including long ways with both ends outside.
export function curbs(streets,radius=240) {
  const edges=[];
  for(const {points,width} of streets) for(let i=1;i<points.length;i++) {
    const [x,y]=points[i-1],[u,v]=points[i],len=Math.hypot(u-x,v-y);
    if(!len) continue;
    const dx=(u-x)/len,dy=(v-y)/len;
    for(const offset of [-width/2,width/2]) {
      const a=x-dy*offset,b=y+dx*offset,mid=-a*dx-b*dy;
      const half=Math.sqrt(Math.max(0,radius**2-(a*dy-b*dx)**2));
      const start=Math.max(0,mid-half),end=Math.min(len,mid+half);
      if(end>start) edges.push([a+dx*start,b+dy*start,a+dx*end,b+dy*end]);
    }
  }
  return edges;
}

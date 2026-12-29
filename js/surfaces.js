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
const palette={yards:'#535755',green:'#395a43',parking:'#60676d',water:'#26465e'};
export function raster(rows,view) {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.translate(size/2,size/2);ctx.scale(scale,-scale);
  for(const [layer,color] of Object.entries(palette)) {
    if(!view[layer]) continue;
    for(const r of rows) {
      if(r.layer!==layer) continue;
      ctx.beginPath();for(const [x,y] of r.points) ctx.lineTo(x,y);
      ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#27354440';ctx.lineWidth=1;ctx.stroke();
    }
  }
  return {pixels:ctx.getImageData(0,0,size,size).data,mesh:pavement(rows,view)};
}

// Build the outer strips first. The inner strips then cover seams at junctions.
export function pavement(rows,view) {
  const mesh={edges:[],roads:[],paths:[],lamps:[]};
  function strip(points,width,group) {
    const sides=curbs([{points,width}],800);
    if(sides.length!==2) return;
    const [[a,b,c,d],[e,f,g,h]]=sides;
    // Round caps overlap at bends. Use the same winding for all strips.
    const angle=Math.atan2(d-b,c-a),radius=width/2;
    const ring=[[a,b],[c,d]];
    function cap(x,y,from) {
      for(let i=1;i<8;i++) {
        const t=from+Math.PI*i/8;
        ring.push([x+radius*Math.cos(t),y+radius*Math.sin(t)]);
      }
    }
    cap((c+g)/2,(d+h)/2,angle-Math.PI/2);
    ring.push([g,h],[e,f]);
    cap((a+e)/2,(b+f)/2,angle+Math.PI/2);
    group.push(ring);
  }
  for(const road of rows) {
    const {layer,points,width}=road;
    if(!view[layer] || (layer!=='roads' && layer!=='paths')) continue;
    if(road.area) {
      const area=points.slice(1).reduce((s,[x,y],i)=>s+points[i][0]*y-points[i][1]*x,0);
      mesh[layer].push(area<0?[...points].reverse():[...points]);continue;
    }
    let distance=12;
    for(let i=1;i<points.length;i++) {
      const [x,y]=points[i-1],[u,v]=points[i],len=Math.hypot(u-x,v-y);
      if(!len) continue;
      const dx=(u-x)/len,dy=(v-y)/len;
      const segment=[points[i-1],points[i]];
      strip(segment,width,mesh[layer]);
      if(layer!=='roads') continue;
      strip(segment,width+.65,mesh.edges);
      if(view.paths) for(const side of ['left','right']) {
        if(!['both','yes',side].includes(road.sidewalk)) continue;
        const offset=(width/2+1.4)*(side==='left'?1:-1);
        strip([[x-dy*offset,y+dx*offset],[u-dy*offset,v+dx*offset]],1.6,mesh.paths);
      }
      if(view.streetLights && road.lit) {
        const mid=-x*dx-y*dy;
        const first=distance+34*Math.max(0,Math.ceil((mid-810-distance)/34));
        for(let t=first;t<Math.min(len,mid+810);t+=34) {
          const a=x+dx*t-dy*width/2,b=y+dy*t+dx*width/2;
          if(Math.hypot(a,b)<=800) mesh.lamps.push([a,b]);
        }
        distance=((distance-len)%34+34)%34;
      }
    }
  }
  // Most short segments are outside the camera, especially at high zoom.
  for(const key of ['edges','roads','paths']) for(const ring of mesh[key]) {
    const box={west:Infinity,east:-Infinity,south:Infinity,north:-Infinity};
    for(const [x,y] of ring) {
      box.west=Math.min(box.west,x);box.east=Math.max(box.east,x);
      box.south=Math.min(box.south,y);box.north=Math.max(box.north,y);
    }
    ring.box=box;
  }
  return mesh;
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

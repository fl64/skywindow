import {t} from './i18n.js';
import {camera,clamp,framing,rad} from './projection.js';
import {skyline,heightSource,outline} from './horizon.js';
import {atmosphere,visibility,skyPixels,css} from './atmosphere.js';
import {groundLayer} from './ground.js';
import {drawArc,movingMarker} from './trajectory.js';
import {drawRuler} from './ruler.js';
import {categories} from './deep-space.js';
import {sharedOpacity,sharedMatch} from './shared-sky.js';
const tau=2*Math.PI;
// Smooth, independent noise bands represent visual scintillation, not measured seeing.
function noise(seed,t) {
  const n=Math.floor(t),u=t-n;
  function sample(i) {
    let x=Math.imul(seed+31,0x45d9f3b)^Math.imul(i,0x27d4eb2d);
    x=Math.imul(x^(x>>>16),0x45d9f3b);
    return (x^(x>>>16))/2147483648;
  }
  return sample(n)*(1-u*u*(3-2*u))+sample(n+1)*u*u*(3-2*u);
}
export function scintillation(seed,time,elevation) {
  const air=1/Math.sqrt(.025+Math.abs(Math.sin(rad*elevation)));
  return Math.exp(Math.min(.38,.09*air)*(.75*noise(seed,time*6.7)+.42*noise(seed+7919,time*2.1)));
}
export function renderer(canvas) {
  const ground=groundLayer();
  const ctx=canvas.getContext('2d'), base=document.createElement('canvas');
  const b=base.getContext('2d');
  let w,h,scene,scale,project,horizon,labels,objects,visible;
  function dot(c,x,y,r,color) {
    c.beginPath(); c.arc(x,y,r,0,tau); c.fillStyle=color; c.fill();
  }
  function glow(c,x,y,r,color) {
    const light=c.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,color);light.addColorStop(1,'transparent');
    dot(c,x,y,r,light);
  }
  function moon(x,y,r,at,sun) {
    // The bright limb faces the Sun even when it is behind the camera.
    const [a,e]=at.map(v=>v*rad), [sa,se]=sun.map(v=>v*rad);
    const dx=Math.cos(se)*Math.sin(sa-a);
    const dy=Math.sin(se)*Math.cos(e)-Math.cos(se)*Math.sin(e)*Math.cos(sa-a);
    const cosPhase=Math.sin(se)*Math.sin(e)+Math.cos(se)*Math.cos(e)*Math.cos(sa-a);
    const toward=project(at[0]+.01*dx/Math.max(.001,Math.cos(e)),at[1]+.01*dy);
    b.save();b.translate(x,y);b.rotate(Math.atan2(toward[1]-y,toward[0]-x));
    dot(b,0,0,r,'#273752');b.beginPath();b.arc(0,0,r,-Math.PI/2,Math.PI/2);
    for(let i=0;i<=48;i++) b.lineTo(r*cosPhase*Math.sin(i*Math.PI/48),r*Math.cos(i*Math.PI/48));
    b.fillStyle='#fff5da';b.fill();b.restore();
  }
  function path(c,coords,color) {
    c.beginPath();let start=true;
    for (const at of coords) {
      const p=project(...at);
      if (!p) {start=true;continue;}
      if(start) c.moveTo(...p); else c.lineTo(...p);
      start=false;
    }
    c.strokeStyle=color;c.stroke();
  }
  function label(text,x,y,color,suffix='',name=text) {
    const end=x+b.measureText(text+suffix).width;
    if(x<4||end>w-4||y<18||y>h-6||labels.some(([l,r,t])=>Math.abs(t-y)<16&&l<end+6&&r>x-6)) return;
    labels.push([x,end,y,name]);b.fillStyle=color;b.fillText(text,x,y);
    if(suffix) {
      b.globalAlpha*=.72;
      b.fillText(suffix,x+b.measureText(text).width,y);
    }
    return true;
  }
  function caption(view,p,name,x,y,color) {
    const values=[];
    if(view.skyDistance) {
      if(p.ly) values.push(p.ly+' '+t('ly'));
      else if(p.distanceText) values.push(p.distanceText);
      else if(p.body && p.distance) values.push(Math.round(p.distance).toLocaleString('en-US')+' '+t('km'));
    }
    if(view.showMagnitude && Number.isFinite(p.mag)) values.push(p.mag.toFixed(1)+'ᵐ'+(p.band || ''));
    if(view.skyExtent && p.major) values.push(p.major+'′');
    if(view.spectrumLabel && p.spectrum) values.push(p.spectrum);
    if(view.phaseLabel && p.body && p.body!=='Sun' && Number.isFinite(p.phase))
      values.push(Math.round(100*p.phase)+t('% lit'));
    if(view.deepTypes && p.layer) values.push(t(p.deep?categories[p.layer][0]:p.info));
    if(view.redshiftLabel && Number.isFinite(p.redshift)) values.push('z '+p.redshift);
    if(view.gammaLabel && Number.isFinite(p.significance)) values.push('γ '+p.significance+'σ');
    if(view.holeLabels && p.massText) values.push(p.massText);
    const title=name || values.shift();
    if(!title) return false;
    const suffix=values.length?' · '+values.join(' · '):'';
    if(label(title,x,y,color,suffix,name)) return true;
    if(p.layer) {
      const left=p.x-(x-p.x)-b.measureText(title+suffix).width;
      if(label(title,left,y,color,suffix,name)) return true;
    }
    return suffix && label(title,x,y,color,'',name);
  }
  const city=document.createElement('canvas'),buffers={};
  const air=document.createElement('canvas');
  air.width=128;air.height=80;
  const image=air.getContext('2d');
  let light,skyKey;
  let profile,previous,profileKey,edges=[],home=[];
  function covered(x,y) {
    return profile?.at(x,y);
  }
  const deepPaths=new Map();
  function background(view,sky,buildings,time) {
    w=innerWidth;h=innerHeight;scene=view;scale=Math.min(devicePixelRatio,2);
    for(const c of [b,ctx]) {
      if (c.canvas.width!==Math.floor(w*scale) || c.canvas.height!==Math.floor(h*scale)) {
        c.canvas.width=w*scale;c.canvas.height=h*scale;
      }
      c.setTransform(scale,0,0,scale,0,0);c.textAlign='left';
      c.font='12px system-ui';c.lineWidth=.8;
    }
    project=camera(view,w,h);
    // At either pole the horizon is outside the perspective projection.
    horizon=view.fullSky?h:Math.max(0,h/2+w/2*Math.tan(view.alt*rad)/Math.tan(view.fov*rad/2));
    labels=[];objects=[];
    light=atmosphere(view,sky);
    const windowLight=view.windows?Math.round(12*clamp(-light.elevation/8,0,1))/16:0;
    const key=[w,h,windowLight,view.alt,view.az,view.fov,view.eye,view.haze,view.hazeAmount,view.perspective,JSON.stringify(view.heights)].join('/');
    if(previous!==buildings || profileKey!==key) {
      profile=buildings?.length?skyline(buildings,{...view,windowLight},w,h,buffers):null;
      if(profile) {
        if(city.width!==w || city.height!==h) {city.width=w;city.height=h;}
      }
      home=buildings?.filter(row=>row.inside) || [];
      edges=outline(home,view,w,h);
      previous=buildings;profileKey=key;
    }
    const texture=[w,h,view.fullSky,view.alt,view.az,view.fov,light.elevation,light.solar,light.lunar,
      light.sunlight,light.moonlight,light.haze,light.celestial,view.milkyWay].join('/');
    if(texture!==skyKey) {
      const pixels=skyPixels(light,view,air.width,air.height,w/h);
      image.putImageData(new ImageData(pixels,air.width,air.height),0,0);
      skyKey=texture;
    }
    b.drawImage(air,0,0,w,h);
    const darkInk=light.day>.56 && !light.celestial;
    b.save();b.beginPath();b.rect(0,0,w,horizon);b.clip();
    if(view.grid) {
      for(let el=view.fullSky?-80:10;el<90;el+=10) path(b,Array.from({length:view.fullSky?361:179},(_,i)=>[view.az+i-89,el]),'#a4d6ff23');
      for(let az=0;az<360;az+=15) path(b,Array.from({length:view.fullSky?91:46},(_,i)=>[az,i*2-(view.fullSky?90:0)]),'#a4d6ff1a');
    }
    if(view.lines!=='off') for(const [name,paths] of sky.lines) {
      const focus=view.highlights?view.highlights.get(name)?.alpha || 0:Number(name===view.focus);
      if(!focus && view.lines==='hover') continue;
      b.globalAlpha=focus || 1;
      const pts=[];
      for(const line of paths) {
        path(b,line,focus?'#aaf5efcf':view.science?'#8ebbe269':'#8ebbe232');
        for(const at of line) {
          const p=project(...at);
          if(p && p[0]>0 && p[0]<w && p[1]>0 && p[1]<Math.min(h,horizon)) pts.push(p);
        }
      }
      if((view.science || focus && view.lines==='hover') && view.info && view.skyInfo && view.constellationNames && pts.length>=3) {
        const mean=i=>pts.reduce((a,p)=>a+p[i],0)/pts.length;
        const title=t(name).toUpperCase();
        label(title,mean(0)-title.length*3,mean(1)+22,'#95b8dbb0');
      }
    }
    b.globalAlpha=1;
    const tour=view.tour,compare=!!tour || !!view.shared;
    const gold=tour?.color || '#ffbc59',gray='#b3bdc8';
    const weight=(p,match)=>tour && p.seed?(tour.ids.has(p.seed)?1:.12):sharedOpacity(view.shared,p,match);
    const zoom=clamp(60/view.fov,1,3);
    sky.faint(view,w,h,(star,x,y)=>{
      if(covered(x,y)) return;
      const at=sky.horizontal(star.v);
      const p={...star,at,x,y};
      const opacity=visibility(light,p);
      if(opacity<.01) return;
      const strength=Math.pow(.61,p.mag-6);
      const size=(.78+.65*strength)*Math.sqrt(zoom);
      const match=view.shared && at[1]>=0 && sharedMatch(view.shared,p);
      const alpha=weight(p,match);
      const highlight=view.shared?match:tour && alpha===1;
      b.globalAlpha=opacity*clamp(.65*strength*zoom,highlight?.52:.085,1)*alpha;
      b.fillStyle=compare?(highlight?gold:gray):p.color;
      const width=highlight?Math.max(size,1.6):size;
      b.fillRect(x-width/2,y-width/2,width,width);
      if(!view.shared || highlight) objects.push(p);
    });
    b.globalAlpha=1;
    const strength=view.focusStrength ?? Number(!!view.focus);
    for(const p of sky.points) {
      if((!view.fullSky && p.at[1]<0) || (p.body?!view.planets:!view.showStars || !view.fullCatalog && p.mag>view.limit)) continue;
      const pos=project(...p.at);
      if(!pos) continue;
      const [x,y]=pos;
      if(x<0||y<0||x>w||y>h) continue;
      const own=strength && (view.highlights?view.highlights.get(p.figure)?.alpha || 0:Number(p.figure===view.focus));
      const match=view.shared && p.at[1]>=0 && sharedMatch(view.shared,p);
      const alpha=weight(p,match);
      const paired=view.shared?match:compare && !p.body && alpha===1;
      const muted=compare && !paired && !p.body;
      const opacity=visibility(light,p)*alpha*(p.seed?1-.18*Math.max(0,strength-own):1);
      if(opacity<.01) continue;
      b.globalAlpha=opacity;
      const seed=Number.isFinite(p.seed)?p.seed:0;
      const flux=view.effects && !p.body && Number.isFinite(time)?scintillation(seed,time,p.at[1])**(view.twinkle/100):1;
      const daylight=light.celestial && !p.body?light.day:0;
      const r=p.body==='Sun'?10:p.body==='Moon'?9:clamp(2.85*Math.pow(.81,p.mag),.85,3.8)*Math.pow(flux,.22)+.35*daylight;
      const color=p.body==='Mars'?'#ffad85':p.body==='Moon'?'#f8f6df':p.body?'#ffdb98':paired?gold:muted?gray:p.color;
      if(p.body==='Moon') {
        moon(x,y,r,p.at,sky.points.find(q=>q.body==='Sun').at);
      } else {
        if(daylight && !muted) {b.globalAlpha=.38*daylight*alpha;dot(b,x,y,r+.7,'#102853');}
        b.globalAlpha=opacity*clamp(.85*flux,.2,1);
        if(paired && p.mag<=4) glow(b,x,y,r*5.5,tour?gold+'99':'#ffb34e99');
        else if(!muted && (p.body==='Sun'?light.sunlight>0:view.effects && view.glow && r>1.2)) glow(b,x,y,r*6,color+'55');
        b.globalAlpha=opacity*clamp(clamp(1.42-p.mag*.12+.22*daylight,.62,1)*Math.pow(flux,.65),.3,1);
        dot(b,x,y,r,color);
        if(r>1.6 && !muted) dot(b,x,y,r*.54,paired && !tour?'#fff0bcaa':'#ffffffdf');
      }
      b.globalAlpha=1;
      if(covered(x,y)) continue;
      // Grey context stars must not compete for captions, hover or touch.
      if(!view.shared || paired) objects.push({...p,x,y});
      if(view.science && view.info && view.skyInfo && p.body) {
        caption(view,p,view.bodyNames && t(p.name),x+r+6,y-5,darkInk?'#142942':'#ffe5b6');
      }
    }
    if(view.shared?.mode==='star' && view.shared.strength) {
      const star=objects.find(p=>p.seed===view.shared.seed);
      if(star) {
        const {x,y,color}=star,{strength,pulse,ring}=view.shared;
        b.save();
        b.globalAlpha=strength*pulse;
        glow(b,x,y,32,color+'55');
        glow(b,x,y,10,color+'ab');
        dot(b,x,y,2.4,color);
        dot(b,x,y,1.3,'white');
        if(ring>0 && ring<1) {
          b.globalAlpha=strength*(1-ring)*.8;
          b.strokeStyle=color;b.lineWidth=1.2;
          b.beginPath();b.arc(x,y,7+44*ring,0,tau);b.stroke();
        }
        b.restore();
      }
    }
    if(tour) {
      b.save();
      b.font='12px system-ui';
      const hits=objects.filter(p=>tour.ids.has(p.seed));
      // Large time ranges can match almost every star. Keep label selection linear.
      const focus=hits.findIndex(p=>p.seed===tour.star.seed);
      if(focus>0) [hits[0],hits[focus]]=[hits[focus],hits[0]];
      let captions=0;
      for(const p of hits) {
        const selected=p.seed===tour.star.seed;
        if(selected || hits.length<=10) {
          glow(b,p.x,p.y,selected?20:10,gold+'88');
          dot(b,p.x,p.y,selected?3:2,gold);
          dot(b,p.x,p.y,1,'white');
        }
        if(view.arriving && (selected || Math.abs(p.x-w/2)<220 && Math.abs(p.y-h/2)<125)) continue;
        if(captions<(w<600?3:5) && label(p.ly+' '+t('ly'),p.x+10,p.y-7,gold)) captions++;
      }
      b.restore();
    }
    if(!tour && view.science && view.info && view.skyInfo && (view.starNames || view.showMagnitude || view.skyDistance || view.spectrumLabel)) {
      const limit=selectionLimit(view.fov);
      // Space captions across the viewport. Only rank visible stars, not the full catalog.
      const stars=objects.filter(p=>!p.body && p.mag<=limit && (view.fov<=15 || !p.name.startsWith('HIP ')));
      const hip=p=>p.name.startsWith('HIP ');
      stars.sort((a,b)=>hip(a)-hip(b) || a.mag-b.mag);
      const cells=new Set(),hipCells=new Set();
      b.save();
      for(const p of stars) {
        const cell=Math.floor(p.x/140)+Math.ceil(w/140)*Math.floor(p.y/80);
        const group=Math.floor(p.x/280)+Math.ceil(w/280)*Math.floor(p.y/160);
        if(cells.has(cell) || hip(p) && hipCells.has(group)) continue;
        const [size,alpha]=hip(p)?(p.mag>7?[11,.4]:[12,.65]):
          p.mag<=3?[14,1]:p.mag<=6?[13,.85]:[12,.65];
        const opacity=weight(p);
        b.font=`${size}px system-ui`;b.globalAlpha=alpha*opacity;
        if(caption(view,p,view.starNames && p.name,p.x+9,p.y-5,
          darkInk?'#142942':compare?(opacity===1?'#ffda99':gray):'#d2e6ff')) {
          cells.add(cell);
          if(hip(p)) hipCells.add(group);
        }
      }
      b.restore();
    }
    if(view.worlds) {
      b.save();b.font='500 12px system-ui';
      view.worldCount=0;
      for(const host of view.worlds) {
        const pos=project(...host.at);
        if(!pos) continue;
        const [x,y]=pos;
        if(x<0 || y<0 || x>w || y>h || covered(x,y)) continue;
        view.worldCount++;
        objects.push({...host,x,y});
        glow(b,x,y,19,'#2cbad399');
        dot(b,x,y,4,'#0a384f');dot(b,x,y,2.7,'#c7fffc');
        b.strokeStyle='#7bf9ef';b.lineWidth=1.3;
        b.beginPath();b.arc(x,y,8,0,tau);b.stroke();
        // Reserve every marker before fitting names in crowded fields.
        labels.push([x-9,x+9,y+4]);
      }
      const ink=darkInk?'#08213d':'#befaf7';
      for(const {name,planets,x,y} of objects) {
        const text=name+(planets.length>1?' · '+planets.length:'');
        const width=b.measureText(text).width;
        label(text,x+16,y-4,ink) || label(text,x-16-width,y-4,ink) ||
          label(text,x-width/2,y-16,ink) || label(text,x-width/2,y+25,ink);
      }
      b.restore();
    }
    const captions=view.science && view.info && view.skyInfo?[]:null;
    if(view.deepRows?.length) {
      const occupied=new Set();
      const step=clamp(view.fov*.55,16,58);
      b.save();
      b.lineCap='round';b.lineJoin='round';
      for(const rows of view.deepRows) for(const item of rows) {
        const at=sky.horizontal(item.v);
        if(!view.fullSky && at[1]<0) continue;
        const pos=project(...at);
        if(!pos) continue;
        const [x,y]=pos;
        if(x<0 || x>w || y<0 || y>h || covered(x,y)) continue;
        const cell=Math.floor(x/step)+(1+Math.ceil(w/step))*Math.floor(y/step);
        if(occupied.has(cell)) continue;
        occupied.add(cell);
        const [,color,path]=categories[item.layer];
        if(!deepPaths.has(path)) deepPaths.set(path,new Path2D(path));
        const icon=deepPaths.get(path);
        b.save();b.translate(x,y);
        b.strokeStyle='#071329';b.lineWidth=3.6;b.stroke(icon);
        b.strokeStyle=color;b.lineWidth=1.6;b.stroke(icon);
        b.restore();
        const marker={...item,x,y,at};
        objects.push(marker);
        captions?.push([marker,darkInk?'#142942':color,10]);
      }
      b.restore();
    }
    for(const p of sky.markers(view)) {
      const pos=project(...p.at);
      if(!pos) continue;
      const [x,y]=pos;
      if(x<0 || x>w || y<0 || y>h || covered(x,y)) continue;
      const galaxy=p.layer==='galaxies';
      const color=galaxy?'#9ee3ff':darkInk?'#713d24':'#dfaa83';
      const r=galaxy?clamp(3+30/view.fov,6,7):holeRadius(p.mass,view.holeScale);
      b.beginPath();
      if(galaxy) {
        b.ellipse(x,y,r,r*.6,-.55,0,tau);
        b.strokeStyle='#071329';b.lineWidth=3.6;b.stroke();
        b.strokeStyle=color;b.lineWidth=1.6;b.stroke();
      } else {
        b.arc(x,y,r,0,tau);
        b.fillStyle='#13122742';b.fill();
        if(p.candidate) b.setLineDash([2,2]);
        b.strokeStyle=color;b.lineWidth=1;b.globalAlpha=.78;b.stroke();
        if(p.candidate) b.setLineDash([]);
        b.globalAlpha=1;
      }
      const marker={...p,x,y,radius:r};
      objects.push(marker);
      captions?.push([marker,galaxy && darkInk?'#142942':color,r+4]);
    }
    if(captions?.length) {
      // Rank within a catalog only. Gamma significance and optical magnitude are unrelated.
      const rank=p=>p.mass || p.significance || (Number.isFinite(p.mag)?-p.mag:-Infinity);
      const order=['blackHoles','magnetars','remnants','radioGalaxies','pulsars','galaxies','quasars'];
      captions.sort(([a],[b])=>a.layer===b.layer?rank(b)-rank(a):order.indexOf(a.layer)-order.indexOf(b.layer));
      const spacing=clamp(100+view.fov*1.65,110,260);
      const cells=new Set();
      b.save();
      b.font=view.fov<=20?'12px system-ui':'11px system-ui';
      for(const [p,color,offset] of captions) {
        const cell=Math.floor(p.x/spacing)+Math.ceil(w/spacing)*Math.floor(p.y/(spacing*.45));
        if(cells.has(cell)) continue;
        b.globalAlpha=view.fov<=20 ? .94 : .8;
        const name=view.deepNames!==false && (p.hostCenter?p.host:p.name);
        if(caption(view,p,name,p.x+offset,p.y-5,color)) cells.add(cell);
      }
      b.restore();
    }
    b.restore();
    if(horizon<h) ground(b,view,light,w,h,horizon,profile?.contacts);
  }
  function tail(x,y,past,tint) {
    const end=project(...past);
    if(!end) return;
    const dx=end[0]-x,dy=end[1]-y,length=Math.hypot(dx,dy);
    if(length<1) return;
    const factor=Math.min(1,14/length),u=x+dx*factor,v=y+dy*factor;
    const fade=ctx.createLinearGradient(x,y,u,v);
    fade.addColorStop(0,tint+'c0');fade.addColorStop(1,tint+'00');
    ctx.save();ctx.strokeStyle=fade;ctx.lineWidth=1.25;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();ctx.restore();
  }
  function flarePath(event) {
    const {start,peak,end,now}=event;
    const points=event.points.map(p=>({...p,xy:p.at && project(...p.at)}));
    const intensity=t=>clamp(t<peak?(t-start)/(peak-start):(end-t)/(end-peak),0,1);
    ctx.save();ctx.lineCap='round';
    for(let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i];
      if(!a.xy || !b.xy || !a.clear || !b.clear) continue;
      const t=(a.time+b.time)/2,v=intensity(t);
      ctx.strokeStyle=t<start || t>end?'#a1caeca0':'#ffce87';
      ctx.lineWidth=1+3*v;ctx.shadowBlur=v*10;ctx.shadowColor='#ffad53';
      ctx.beginPath();ctx.moveTo(...a.xy);ctx.lineTo(...b.xy);ctx.stroke();
    }
    ctx.shadowBlur=0;
    ctx.font='600 11px system-ui';ctx.textAlign='center';
    const boxes=[];
    for(const [name,time] of [['Peak',peak],['Start',start],['End',end]]) {
      const xy=points.find(p=>p.time===time)?.xy;
      if(!xy) continue;
      const [x,y]=xy;
      if(x<0 || y<0 || x>w || y>h || covered(x,y)) continue;
      const color=time===peak?'#ffe9b6':'#bde6ff';
      if(time===peak) {
        glow(ctx,x,y,24,'#ffb554aa');
        ctx.fillStyle=color;
        ctx.beginPath();
        for(let i=0;i<8;i++) {
          const r=i%2?3:12;
          ctx.lineTo(x+r*Math.cos(i*tau/8),y+r*Math.sin(i*tau/8));
        }
        ctx.fill();
      } else {
        dot(ctx,x,y,4.5,color);dot(ctx,x,y,2.4,'#102038');
      }
      const text=new Date(time).toTimeString().slice(0,8);
      const left=clamp(x,39,w-39);
      for(const delta of [-43,41,-85,83,-127,125]) {
        const cy=y+delta;
        if(cy<24 || cy>Math.min(h,horizon)-22 || boxes.some(([u,v])=>Math.abs(u-left)<77 && Math.abs(v-cy)<41)) continue;
        boxes.push([left,cy]);
        ctx.strokeStyle=color+'88';ctx.lineWidth=1;ctx.beginPath();
        ctx.moveTo(x,y+Math.sign(delta)*11);ctx.lineTo(left,cy);ctx.stroke();
        ctx.fillStyle='#081423ed';ctx.beginPath();ctx.roundRect(left-36,cy-19,72,37,8);ctx.fill();
        ctx.fillStyle=color;ctx.fillText(t(name),left,cy-4);
        ctx.fillStyle='#ffffff';ctx.fillText(text,left,cy+10);
        break;
      }
    }
    const i=points.findIndex(p=>p.time>=now);
    if(i>0 && points[i-1].xy && points[i].xy && now>=start && now<=end) {
      const a=points[i-1],b=points[i],f=(now-a.time)/(b.time-a.time);
      const [x,y]=a.xy.map((n,j)=>n+f*(b.xy[j]-n)),v=intensity(now);
      if(!covered(x,y)) {
        glow(ctx,x,y,10+32*v,'#ffce76b0');
        dot(ctx,x,y,2+3*v,'white');
      }
    }
    ctx.restore();
  }
  function frame(view,satellites) {
    ctx.drawImage(base,0,0,w,h);visible=objects.slice();
    ctx.save();ctx.beginPath();ctx.rect(0,0,w,horizon);ctx.clip();
    const drawn=new Set();
    const labelRows=new Set();
    for(const p of satellites) {
      const pos=project(...p.at);if(!pos) continue;
      const [x,y]=pos;
      if(x<0||x>w||y<0||y>h||covered(x,y)) continue;
      const cell=Math.floor(x/5)+Math.ceil(w/5)*Math.floor(y/5);
      if(drawn.has(cell)) continue;
      drawn.add(cell);visible.push({...p,x,y});
      if(view.flare?.id===p.id) continue;
      const focus=(view.tracked ?? view.hoverOrbit)===p.id;
      const detailed=view.allDetails || focus;
      if(view.arc?.id!==p.id && detailed && view.trails && p.trail.length) {
        ctx.save();ctx.setLineDash([3,5]);path(ctx,p.trail,'#78efda99');ctx.restore();
      }
      ctx.globalAlpha=(.35+.65*p.brightness)*(detailed?1:.7);
      const target=view.tracked===p.id && view.info && view.satInfo;
      const tint=p.shadow?'#9eb5cf':'#70fadb';
      if(view.arc?.id!==p.id && view.tails && p.past) tail(x,y,p.past,tint);
      if(detailed && p.brightness>.45) glow(ctx,x,y,12,tint+'80');
      dot(ctx,x,y,1.1+(detailed?1.6:1)*p.brightness,tint);
      ctx.globalAlpha=1;
      if(target) {
        ctx.save();ctx.setLineDash([]);ctx.lineWidth=1.5;ctx.strokeStyle='#a5ffeb';
        ctx.shadowColor='#081528';ctx.shadowBlur=4;
        ctx.beginPath();ctx.arc(x,y,13,0,tau);ctx.stroke();
        if(view.satNames) {
          if(view.arc) labels.push([x+18,x+18+ctx.measureText(p.name).width,y+4]);
          ctx.fillStyle='#edfffb';ctx.fillText(p.name,x+18,y+4);
        }
        ctx.restore();
      } else if(view.allDetails && view.science && view.info && view.satInfo && !labelRows.has(Math.floor(y/18))) {
        labelRows.add(Math.floor(y/18));
        const text=[view.satNames && p.name,view.satRange && `${Math.round(p.distance)} ${t('km')}`,
          view.satLight && t(p.shadow?'Shadow':'Sunlit')].filter(Boolean).join(' · ');
        if(view.arc) labels.push([x+8,x+8+ctx.measureText(text).width,y-7,view.satNames && p.name]);
        ctx.fillStyle=light.day>.56?'#112e45':tint;ctx.fillText(text,x+8,y-7);
      }
    }
    if(view.satelliteHighlight && drawn.size) {
      ctx.save();ctx.beginPath();
      ctx.strokeStyle='#70fadb';ctx.lineWidth=1;ctx.globalAlpha=.52*view.satelliteHighlight;
      for(let i=objects.length;i<visible.length;i++) {
        const {id,x,y}=visible[i];
        if(view.flare?.id===id) continue;
        ctx.moveTo(x+7,y);ctx.arc(x,y,7,0,tau);
      }
      ctx.stroke();ctx.restore();
    }
    if(view.flare) flarePath(view.flare);
    if(view.arc) {
      for(const {left,right,top,bottom} of view.captions || []) {
        for(let y=top;y<=bottom+10;y+=12) labels.push([left,right,y]);
      }
      view.arc.marker=movingMarker(view.arc.subject,visible);
      drawArc(ctx,view.arc,project,w,Math.min(h,horizon),covered,labels,light.day>.56 && !light.celestial);
    }
    if(view.ruler) drawRuler(ctx,view.ruler,visible,project,labels);
    ctx.restore();
    if(profile) {
      // Tint the opaque surface without rebuilding the depth buffer on clock ticks.
      const tint=css(light.mist),strength=.24*light.day+.11*light.twilight+.06*light.moonlight;
      const key=tint+strength.toFixed(3);
      if(profile.tint!==key) {
        const c=city.getContext('2d');
        c.putImageData(new ImageData(profile.pixels,w,h),0,0);
        c.save();c.globalCompositeOperation='source-atop';c.fillStyle=tint;c.globalAlpha=strength;
        c.fillRect(0,0,w,h);c.restore();profile.tint=key;
      }
      ctx.drawImage(city,0,0,w,h);
      if(view.science && view.info && view.cityInfo) drawAddresses(view);
    }
    if(view.own && home.length) {
      ctx.save();ctx.strokeStyle='#a1f4dd55';ctx.lineWidth=1;
      ctx.beginPath();
      for(const [x,y,u,v] of edges) {ctx.moveTo(x,y);ctx.lineTo(u,v);}
      ctx.stroke();
      ctx.restore();
    }
    if(view.grid && view.info) {
      ctx.save();ctx.font='11px monospace';ctx.textAlign='center';
      for(let a=0;a<360;a+=5) {
        const p=project(a,0);if(!p) continue;
        const y=view.fullSky?p[1]:Math.min(h-32,horizon);
        ctx.fillStyle='#c0d8e5bb';ctx.fillRect(p[0],y,1,a%15?4:9);
        if(a%15===0) ctx.fillText(t(['N','NE','E','SE','S','SW','W','NW'][a/45]) || a+'°',p[0],y+23);
      }
      ctx.restore();
    }
    return drawn.size;
  }
  let retained=new Set();
  function drawAddresses(view) {
    if(!view.addresses && !view.distances && !view.levels && !view.diagnostic && !view.buildingHeight) return;
    const placed=[],prior=retained;
    retained=new Set();
    // Keep existing labels ahead of new candidates when visible areas trade rank.
    const candidates=profile.labels.slice().sort((a,b)=>Number(prior.has(b.row))-Number(prior.has(a.row)));
    ctx.save();ctx.font='12px system-ui';ctx.textAlign='center';
    for(const {row,x,y,count} of candidates) {
      const existing=prior.has(row);
      if(count<(existing?18:30)) continue;
      const text=[view.addresses && (row.address || row.name),
        view.distances && `${Math.round(row.nearest)} ${t('m')}`,view.levels && row.floors && `${row.floors} ${t('fl.')}`,
        view.buildingHeight && `${view.heights[row.id] || row.height} ${t('m high')}`,view.diagnostic && t(heightSource(row,view))].filter(Boolean).join(' · ');
      if(!text) continue;
      const width=ctx.measureText(text).width+16;
      if(width>w-12) continue;
      const left=clamp(x-width/2,6,w-width-6),top=clamp(y-33,5,h-25);
      const gap=existing?3:8;
      if(placed.some(([l,t,r])=>Math.abs(t-top)<22+gap && left<r+gap && left+width>l-gap)) continue;
      retained.add(row);
      placed.push([left,top,left+width]);
      ctx.globalAlpha=clamp(1.08-row.nearest/950,.40,1);
      ctx.strokeStyle='#bce1f080';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(left+width/2,top+22);ctx.stroke();
      ctx.fillStyle='#061325e0';ctx.beginPath();ctx.roundRect(left,top,width,22,6);ctx.fill();
      ctx.fillStyle='#d5e7f4';ctx.fillText(text,left+width/2,top+15);
    }
    ctx.restore();
  }
  let lastPlan;
  function plan(ctx,view,home) {
    if(lastPlan?.home===home && lastPlan.saved===view.home && lastPlan.az===view.az && lastPlan.fov===view.fov) return;
    lastPlan={home,saved:view.home,az:view.az,fov:view.fov};
    const saved=framing(view.home,view.home.aspect || w/h,1);
    ctx.save();
    ctx.clearRect(0,0,192,192);
    ctx.setTransform(2,0,0,2,96,96);
    dot(ctx,0,0,46,'#071323bf');
    ctx.strokeStyle='#c2dfed42';ctx.stroke();
    function sector({az,fov},size,color) {
      const axis=(az-90)*rad,half=fov*rad/2;
      ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,size,axis-half,axis+half);ctx.closePath();
      ctx.fillStyle=color+'30';ctx.fill();
      ctx.strokeStyle=color;ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(0,0,size,axis-half,axis+half);ctx.stroke();
    }
    sector(saved,44,'#ffd184');
    sector(view,36,'#79f8df');
    let radius=1;
    for(const row of home) for(const [x,y] of row.ring) radius=Math.max(radius,Math.hypot(x,y));
    ctx.strokeStyle='#b9ffefaa';ctx.lineWidth=1.3;
    for(const row of home) {
      ctx.beginPath();
      for(const [x,y] of row.ring) ctx.lineTo(39*x/radius,-39*y/radius);
      ctx.stroke();
    }
    ctx.rotate(view.az*rad);ctx.strokeStyle='#79f8df';
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-36);ctx.stroke();
    dot(ctx,0,0,4,'#071323');
    dot(ctx,0,0,2.6,'#a1f4dd');
    ctx.restore();
  }
  function nearest(x,y,mouse=true) {
    if(covered(x,y)) return;
    return pickObject(visible,x,y,mouse,scene?.fov,scene);
  }
  return {background,frame,plan,nearest,buildingAt:covered,visibleBuildings:()=>profile?.labels.map(l=>l.row) || []};
}

function holeRadius(mass,scale=true) {
  if(!scale) return 3;
  if(!mass) return 2;
  const power=Math.log10(mass);
  return clamp(power>=8?power-3.5:power>=6?(power+1)/2:1.5+power/3,2,6.5);
}

function selectionLimit(fov) {
  if(fov>=90) return 3;
  if(fov>=60) return 3+(90-fov)/30;
  if(fov>=30) return 4+(60-fov)/15;
  if(fov>=15) return 6+(30-fov)/7.5;
  return fov>5?8+(15-fov)*.65:Infinity;
}

function isStar(p) {return !p.body && !p.layer && !p.trail;}

export function pickObject(objects,x,y,mouse,fov=5,{science=false,adaptiveSelection=true}={}) {
  const limit=mouse && adaptiveSelection?selectionLimit(fov)+2:Infinity;
  let target,best=16*16,marker,markerDistance=7*7;
  for(const p of objects || []) {
    const distance=(x-p.x)**2+(y-p.y)**2;
    // The ink of a catalog symbol can overlap a closer background star.
    if(p.deep && distance<=markerDistance) {marker=p;markerDistance=distance;}
    if(distance>best) continue;
    const star=isStar(p);
    if(star && distance>2*2 && p.mag>limit) continue;
    if(mouse && star && distance===best && target && isStar(target) && target.mag<p.mag) continue;
    const radius=star?6:p.body==='Sun'?10:p.body==='Moon'?9:p.radius || 3;
    if(mouse && (star || !science) && distance>radius*radius) continue;
    target=p;best=distance;
  }
  return marker && target && (isStar(target) || target.layer)?marker:target;
}

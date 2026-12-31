import {t,displayName,locale} from './i18n.js';
import {rad} from './projection.js';
import {directionAt} from './search.js';

export function angle([az,alt],[otherAz,otherAlt]) {
  const a=alt*rad,b=otherAlt*rad,d=(otherAz-az)*rad;
  const x=Math.cos(b)*Math.sin(d);
  const y=Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(d);
  const z=Math.sin(a)*Math.sin(b)+Math.cos(a)*Math.cos(b)*Math.cos(d);
  return Math.atan2(Math.hypot(x,y),z)/rad;
}

export function physical(degrees,a,b) {
  if(!(a>0 && b>0)) return;
  return Math.hypot(a-b,2*Math.sqrt(a*b)*Math.sin(degrees*rad/2));
}

export function approach(values,start,step) {
  for(let i=1;i<values.length-1;i++) {
    const value=values[i];
    if(!Number.isFinite(value) || !Number.isFinite(values[i-1]) || !Number.isFinite(values[i+1])) return;
    if(values[i-1]-value>1e-9 && values[i+1]-value>1e-9) return {angle:value,time:start+i*step};
  }
}

function same(a,b) {
  if(a.trail) return b.trail && a.id===b.id;
  if(a.body) return a.body===b.body;
  if(a.layer) return a.layer===b.layer && a.name===b.name;
  return a.seed!=null && a.seed===b.seed;
}

function range(item,view,time) {
  if(item.trail) return item.distance;
  if(item.body) {
    const A=globalThis.Astronomy;
    const observer=new A.Observer(view.lat,view.lng,view.eye);
    return A.Equator(item.body,new Date(time),observer,true,true).dist*A.KM_PER_AU;
  }
  if(item.ly>0) return item.ly*9.46073e12;
  if(item.mpc>0) return item.mpc*3.26156e6*9.46073e12;
}

function degrees(value) {
  const minutes=Math.round(value*60);
  return `${Math.floor(minutes/60)}° ${String(minutes%60).padStart(2,'0')}′`;
}

function distanceText(km) {
  if(!Number.isFinite(km)) return '';
  const [scale,unit]=km>=9.46073e10?[9.46073e12,'ly']:km>=1e7?[1e6,'million km']:[1,'km'];
  return '≈ '+(km/scale).toLocaleString(locale,{maximumSignificantDigits:4})+' '+t(unit);
}

export function ruler() {
  let pair=[],armed=false,serial=0,context,paths=[],forecast;
  function reset() {paths=[];forecast=null;context=null;}
  return {
    get active() {return armed || pair.length>0;},
    get waiting() {return armed || pair.length===1;},
    start() {armed=true;pair=[];reset();},
    clear() {armed=false;pair=[];reset();},
    pick(item) {
      armed=false;
      const last=pair.at(-1);
      if(last && same(last,item)) return;
      pair=last?[last,item]:[item];
      reset();
    },
    receive(key,arc) {
      const path=paths.find(p=>p.pending===key);
      if(!path) return false;
      path.pending=null;path.arc=arc;forecast=null;
      return true;
    },
    frame(view,time,revision,send) {
      const result={pair,title:pair.map(displayName).join(' ↔ '),text:t('Select a second object'),next:[]};
      if(!pair.length) return {...result,title:t('Sky Ruler'),text:t('Select the first object')};
      if(pair.length===1) return result;
      const fast=pair.some(p=>p.trail),step=fast?1000:120000;
      const start=Math.floor(time/step)*step;
      const key=[view.lat,view.lng,view.eye,revision].join('/');
      if(context!==key) {
        context=key;forecast=null;
        paths=pair.map(item=>item.trail?{}:{at:directionAt(globalThis.Astronomy,item,view)});
      }
      for(const [i,path] of paths.entries()) {
        if(path.at || path.pending || path.request===start) continue;
        if(path.arc && Math.abs(start-path.arc.center)<30000) continue;
        path.request=start;path.pending='ruler/'+(++serial);
        send({type:'trajectory',id:pair[i].id,time:start,key:path.pending,includeRange:true});
      }
      if(forecast?.start!==start) {
        // Both directions must refer to the same instant, even for asynchronous orbit replies.
        const samples=paths.map(path=>{
          if(path.at) return path.at;
          const arc=path.arc;
          if(!arc || Math.abs(start-arc.center)>60000) return;
          return date=>arc.points[(arc.points.length-1)/2+(+date-arc.center)/arc.step];
        });
        forecast={start,next:[]};
        if(samples.every(Boolean)) {
          const fixed=pair.every(p=>p.v);
          const values=[];
          for(let i=0;i<=(fixed?1:60);i++) {
            const date=new Date(start+i*step);
            const [a,b]=samples.map(at=>at(date));
            if(!a || !b) break;
            if(i===0) forecast.from=[a,b];
            if(i===1) forecast.next=[a,b];
            values.push(angle(a,b));
          }
          if(values.length>=2) forecast.speed=(values[1]-values[0])*1000/step;
          forecast.minimum=approach(values,start,step);
        }
      }
      const {from,minimum,speed}=forecast;
      if(!from) return {...result,text:t('Orbit data unavailable')};
      const trend=Math.abs(speed)>1e-9?Math.sign(speed):0;
      const current=fast?from:paths.map(path=>path.at(new Date(time)));
      const value=angle(...current);
      const label=degrees(value)+(trend<0?' ↓':trend>0?' ↑':'');
      const ranges=pair.map((item,i)=>item.trail?current[i][2]:range(item,view,fast?start:time));
      const distance=physical(value,...ranges);
      const rate=trend?(Math.abs(speed)*(fast?1:3600)).toPrecision(2)+(fast?t('°/s'):t('°/h')):Number.isFinite(speed)?t('Steady'):'';
      let text=[label,rate,distanceText(distance)].filter(Boolean).join(' · ');
      if(minimum && minimum.time>time) {
        const left=Math.ceil((minimum.time-time)/(fast?1000:60000));
        text+=`\n${t('Next minimum ≈ ')}${degrees(minimum.angle)}${t(' in ')}${left} ${fast?t('s'):t('min')}`;
      }
      return {...result,...forecast,text,label,trend};
    }
  };
}

export function drawRuler(ctx,state,visible,project,labels) {
  const {pair,label,trend}=state;
  const markers=pair.map(item=>visible.find(p=>same(item,p)));
  const [a,b]=markers;
  const color=trend<0?'#84f4dc':trend>0?'#ffca83':'#c6e7ff';
  ctx.save();ctx.strokeStyle=color;ctx.lineWidth=1.2;ctx.globalAlpha=.9;
  ctx.shadowColor='#081528';ctx.shadowBlur=3;
  for(const [i,p] of markers.entries()) {
    if(!p) continue;
    ctx.beginPath();ctx.arc(p.x,p.y,12,0,Math.PI*2);ctx.stroke();
    const next=state.next[i];
    const future=next && project(...next);
    const from=next && project(...state.from[i]);
    if(!from || !future) continue;
    const dx=future[0]-from[0],dy=future[1]-from[1];
    if(Math.hypot(dx,dy)<.001) continue;
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(dy,dx));
    ctx.beginPath();ctx.moveTo(14,0);ctx.lineTo(32,0);ctx.lineTo(27,-3);
    ctx.moveTo(32,0);ctx.lineTo(27,3);ctx.stroke();ctx.restore();
  }
  if(a && b && label) {
    // Great circles are straight in the perspective camera.
    const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
    if(length>26) {
      ctx.setLineDash([3,5]);ctx.beginPath();ctx.moveTo(a.x+13*dx/length,a.y+13*dy/length);
      ctx.lineTo(b.x-13*dx/length,b.y-13*dy/length);ctx.stroke();
    }
    const width=ctx.measureText(label).width,x=(a.x+b.x-width)/2,y=(a.y+b.y)/2-8;
    if(length>width+48 && !labels.some(([l,r,t])=>Math.abs(t-y)<16 && l<x+width && r>x)) {
      ctx.fillStyle=color;ctx.fillText(label,x,y);
    }
  }
  ctx.restore();
}

import {displayName} from './i18n.js';
import {clamp} from './projection.js';
import {directionAt} from './search.js';

function identity(item) {
  return item?.body || (item?.seed && item.v ? 'hip'+item.seed : item?.trail ? 'sat'+item.id : null);
}

// Keep the dwell clock independent of the simulated sky, including on pause.
export function selection() {
  let hover,due=Infinity,active,alpha=0,last,goal;
  return {
    point(item,now) {
      if(identity(item)!==identity(hover)) {
        hover=identity(item)?item:null;
        due=hover?now+500:Infinity;
        return true;
      }
    },
    hovering:()=>!!hover,
    // A frame can move a different object under a stationary pointer.
    drifted:item=>!!hover && due===Infinity && identity(active)===identity(hover) && identity(item)!==identity(hover),
    ready:now=>now>=due,
    update(now,tracked,clean,reduced) {
      if(clean) {
        hover=active=null;due=Infinity;alpha=0;
        return {};
      }
      if(now>=due) due=Infinity;
      const target=tracked || (due===Infinity && hover);
      const next=identity(target);
      if(next && next!==identity(active)) {
        active=target;alpha=0;goal=null;
      }
      if(!active) return {};
      const end=next?1:0;
      if(goal!==end) {goal=end;last=now;}
      const step=reduced?1:Math.max(0,now-last)/(next?180:250);
      last=now;
      alpha=clamp(alpha+(next?step:-step),0,1);
      if(!alpha && !next) active=null;
      return {item:active,alpha,animating:alpha!==end,leaving:!next};
    }
  };
}

export function sampleArc(time,step,at) {
  const center=Math.floor(time/step)*step;
  const points=[];
  for(let i=-120;i<=120;i++) points.push(at(new Date(center+i*step)));
  return {center,step,points};
}

// Only a matching request may populate the single active arc.
export function prediction() {
  let context,serial=0,pending,arc;
  return {
    receive(key,result) {
      if(key!==pending || !pending) return false;
      pending=null;arc=result || null;
      return true;
    },
    get(item,view,time,revision,send) {
      const key=item && [identity(item),view.lat,view.lng,view.eye,item.trail && view.fov,revision].join('/');
      if(context!==key) {context=key;arc=undefined;pending=null;}
      if(!item) return;
      const age=arc?Math.abs(time-arc.center)/arc.step:Infinity;
      if(age>=30 && !pending && arc!==null) {
        if(item.trail) {
          pending=++serial;
          send({type:'trajectory',id:item.id,key:pending,time});
        } else {
          arc=sampleArc(time,120000,directionAt(globalThis.Astronomy,item,view));
        }
      }
      if(arc && (!item.trail || age<90)) return {...arc,time,id:item.id};
    }
  };
}

export function spacing(speed,satellite) {
  const choices=satellite?[1,2,5,10,15,30,60]:[600,1800,3600];
  return choices.find(seconds=>seconds*speed>=82) || choices.at(-1);
}

// Test the whole projected segment, including strokes longer than the hint.
function crosses([a,b],[c,d],left,top,right,bottom) {
  let start=0,end=1;
  for(const [p,delta,min,max] of [[a,c-a,left,right],[b,d-b,top,bottom]]) {
    if(!delta) {
      if(p<min || p>max) return false;
      continue;
    }
    const u=(min-p)/delta,v=(max-p)/delta;
    start=Math.max(start,Math.min(u,v));
    end=Math.min(end,Math.max(u,v));
    if(start>end) return false;
  }
  return true;
}

function coversLabel({left,right,top,bottom},[l,r,t]) {
  return l<right+6 && r>left-6 && t>top-6 && t<bottom+15;
}

export function placeHint({x,y,width,height,w,h,side},segments,ticks) {
  const above=y-height-16>=6?-1:1;
  const choices=[[0,above],[-1,above],[1,above],[-1,0],[1,0],[0,-above],[-1,-above],[1,-above],
    [0,2*above],[0,-2*above]];
  let best;
  const order=choices.map((_,i)=>i);
  if(side!==undefined) order.unshift(side);
  for(const index of order) {
    const [dx,dy]=choices[index];
    const left=clamp(x-width/2+dx*(width/2+16),6,w-width-6);
    const top=clamp(y-height/2+dy*(height/2+16),6,h-height-6);
    const right=left+width,bottom=top+height;
    if(x>left-12 && x<right+12 && y>top-12 && y<bottom+12) continue;
    const box={left,right,top,bottom,side:index};
    let score=0;
    for(const [p,q] of segments) {
      if(crosses(p,q,left-6,top-6,right+6,bottom+6)) score+=100;
      if(best && score>=best.score) break;
    }
    // Moving the hint is unnecessary if the label fits on the other side.
    for(const {options} of ticks) {
      if(options.length && options.every(option=>coversLabel(box,option))) score++;
    }
    if(!best || score<best.score) best={...box,score};
    if(!score) break;
  }
  return best;
}

// Use the marker actually drawn in this frame, including the worker's satellite position.
export function movingMarker(subject,visible) {
  if(!subject) return;
  if(subject.body) return visible.find(p=>p.body===subject.body);
  if(subject.seed) return visible.find(p=>p.seed===subject.seed);
  if(subject.trail) return visible.find(p=>p.trail && p.id===subject.id);
}

export function drawArc(ctx,arc,project,w,h,covered,labels,dark) {
  const {points,step,time,center,alpha,id}=arc;
  const mid=(points.length-1)/2;
  const now=mid+(time-center)/step;
  const xy=points.map(at=>at && project(...at));
  const k=Math.floor(now),a=xy[k],b=xy[k+1] || xy[k-1];
  if(!a || !b) return;
  const speed=Math.hypot(b[0]-a[0],b[1]-a[1])*1000/step;
  const interval=spacing(speed,!!id)*1000;
  // Limit the visual extent even when slow motion calls for widely spaced marks.
  const span=Math.min(88,now,xy.length-1-now,Math.max(4,3.2*interval/step));
  const ink=dark?'#18374f':'#b9edff';
  ctx.save();
  ctx.strokeStyle=ctx.fillStyle=ink;
  ctx.lineWidth=1;ctx.font='11px system-ui';
  const ticks=[],segments=[];
  const overlaps=(left,right,base)=>labels.some(([l,r,t])=>Math.abs(t-base)<16 && l<right+6 && r>left-6);
  let length=0;
  for(let i=Math.max(1,Math.floor(now-span));i<xy.length && i<=now+span+1;i++) {
    const p=xy[i-1],q=xy[i];
    if(!p || !q) {length=0;continue;}
    const dx=q[0]-p[0],dy=q[1]-p[1],size=Math.hypot(dx,dy);
    if(!size) continue;
    const at=t=>[p[0]+dx*t,p[1]+dy*t];
    const fade=t=>clamp((1-Math.abs(i-1+t-now)/span)*2,0,1);
    if(arc.hint && fade(.5)>0 && (p[1]<h || q[1]<h)) segments.push([p,q]);
    const split=clamp(now-i+1,0,1);
    function stroke(from,to,past) {
      ctx.setLineDash(past?[4,4]:[]);
      ctx.lineDashOffset=past?length:0;
      ctx.globalAlpha=alpha*.67*fade((from+to)/2);
      ctx.beginPath();ctx.moveTo(...at(from));ctx.lineTo(...at(to));ctx.stroke();
    }
    if(split>0) stroke(0,split,true);
    if(split<1) stroke(split,1,false);
    length+=size;
    const stamp=center+(i-mid)*step;
    if(stamp%interval || !fade(1) || (!arc.fullSky && points[i][1]<0) || covered(...q)) continue;
    if(q[0]<0 || q[0]>w || q[1]<0 || q[1]>h) continue;
    const [x,y]=q,nx=-dy/size,ny=dx/size;
    const text=new Date(stamp).toTimeString().slice(0,interval<60000?8:5);
    const width=ctx.measureText(text).width,options=[];
    for(const sign of [1,-1]) {
      const left=x+sign*nx*(width/2+8)-width/2,right=left+width,base=y+sign*ny*16+4;
      if(left<4 || right>w-4 || base<15 || base>h-4 || overlaps(left,right,base)) continue;
      let hidden=false;
      for(let u=Math.floor(left);u<=right;u++) if(covered(u,base+3)) {hidden=true;break;}
      if(!hidden) options.push([left,right,base]);
    }
    ticks.push({stamp,x,y,nx,ny,opacity:fade(1),text,options});
  }
  ctx.setLineDash([]);
  if(arc.hint) {
    const box=placeHint(arc.hint,segments,ticks);
    arc.hint.box=box;
  }
  const marker=arc.marker;
  if(marker && !labels.some(([, , ,name])=>name===displayName(marker))) {
    const {x,y}=marker,name=displayName(marker);
    ctx.font='12px system-ui';
    const width=ctx.measureText(name).width;
    const left=clamp(x-width/2,4,w-width-4),right=left+width;
    for(const base of [y-18,y-34]) {
      if(base<15 || base>h-4 || width>w-8 || overlaps(left,right,base)) continue;
      let hidden=false;
      for(let u=Math.floor(left);u<=right;u++) if(covered(u,base+3)) {hidden=true;break;}
      if(hidden) continue;
      ctx.globalAlpha=alpha*.82;
      ctx.fillText(name,left,base);
      labels.push([left,right,base]);
      break;
    }
    ctx.font='11px system-ui';
  }
  let count=0;
  for(const {text,options,x,y,nx,ny,opacity} of ticks.sort((u,v)=>Math.abs(u.stamp-time)-Math.abs(v.stamp-time))) {
    ctx.globalAlpha=alpha*.9*opacity;
    ctx.beginPath();ctx.moveTo(x-3*nx,y-3*ny);ctx.lineTo(x+3*nx,y+3*ny);ctx.stroke();
    if(count>=(w<=800?3:4)) continue;
    for(const [left,right,base] of options) {
      const box=arc.hint?.box;
      if(box && coversLabel(box,[left,right,base])) continue;
      if(overlaps(left,right,base)) continue;
      ctx.fillText(text,left,base);labels.push([left,right,base]);count++;break;
    }
  }
  ctx.restore();
}

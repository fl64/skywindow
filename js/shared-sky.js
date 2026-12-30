import {rad,clamp} from './projection.js';

// This is a readable grid reference with a typo check. It contains no secret.
const alphabet='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
function digits(n,length) {
  let text='';
  for(let i=0;i<length;i++) {
    text=alphabet[n%32]+text;
    n=Math.floor(n/32);
  }
  return text;
}

function gridCell({lat,lng}) {
  return (Math.round(lat*10)+850)*3601+Math.round(lng*10)+1800;
}

function gridSite(cell) {
  if(cell>=1701*3601) return null;
  return {lat:(Math.floor(cell/3601)-850)/10,lng:(cell%3601-1800)/10};
}

export function skyCode(site) {
  const cell=gridCell(site);
  const code='S'+digits(cell,5)+digits(cell%997,2);
  return code.slice(0,4)+'-'+code.slice(4);
}

export function readCode(text) {
  const code=text.toUpperCase().replace(/[\s-]/g,'');
  if(code.length!==8 || code[0]!=='S') return null;
  let cell=0;
  for(const char of code.slice(1,6)) {
    const n=alphabet.indexOf(char);
    if(n<0) return null;
    cell=cell*32+n;
  }
  return digits(cell%997,2)===code.slice(6)?gridSite(cell):null;
}

export function distanceKm(a,b) {
  const s=Math.sin((a.lat-b.lat)*rad/2)**2+
    Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((a.lng-b.lng)*rad/2)**2;
  return 12742*Math.asin(Math.sqrt(clamp(s,0,1)));
}

// The third component of the local rotation is the sine of the altitude.
export function zenith(A,site,date) {
  return A.Rotation_EQJ_HOR(date,new A.Observer(site.lat,site.lng,0)).rot.map(row=>row[2]);
}
export function elevationSine(up,v) {
  return up[0]*v[0]+up[1]*v[1]+up[2]*v[2];
}

export function commonStars(stars,local,remote,view,clear) {
  let best,count=0;
  const minimum=Math.sin(10*rad);
  for(const p of stars) {
    if(!view.showStars || (!view.fullCatalog && p.mag>view.limit)) continue;
    const here=elevationSine(local,p.v),there=elevationSine(remote,p.v);
    if(here<0 || there<0) continue;
    count++;
    if(here<minimum || there<minimum || best && p.mag>=best.mag) continue;
    if(clear(p)) best=p;
  }
  return {best,count};
}

export function remainingMinutes(A,site,other,v,date) {
  for(let min=0;min<=1440;min+=5) {
    const t=new Date(+date+min*60000);
    if(elevationSine(zenith(A,site,t),v)<0 || elevationSine(zenith(A,other,t),v)<0) return min;
  }
  return Infinity;
}

// Both observers compare the same rounded geometry, regardless of who sends first.
export function windowCode(site,frame,aspect) {
  const vertical=2*Math.atan(Math.tan(frame.fov*rad/2)/aspect)/rad;
  const values=[Math.round(frame.az*10)%3600,Math.round(frame.alt*10)+900,
    Math.max(1,Math.round(frame.fov*10)),clamp(Math.round(vertical*10),1,1799)];
  // Bearing takes 12 bits. Each remaining angle fits in 11 bits (45 bits total).
  const angles=values.reduce((n,value)=>n*2048+value);
  const body=digits(gridCell(site),5)+digits(angles,9);
  return (body+windowCheck(body)).match(/.{4}/g).join('-');
}

function windowCheck(body) {
  let sum=0;
  for(const char of body) sum=(sum*33+alphabet.indexOf(char))%997;
  return digits(sum,2);
}

export function readWindow(text) {
  const code=text.toUpperCase().replace(/[\s-]/g,'');
  const legacy=code.length===23 && code.startsWith('W1');
  if(!legacy && code.length!==16) return null;
  const body=code.slice(legacy?2:0,-2);
  if([...body].some(c=>!alphabet.includes(c)) || windowCheck(body)!==code.slice(-2)) return null;
  const number=text=>[...text].reduce((n,c)=>n*32+alphabet.indexOf(c),0);
  const site=legacy?readCode('S'+body.slice(0,7)):gridSite(number(body.slice(0,5)));
  const values=[];
  if(legacy) {
    for(let i=7;i<body.length;i+=3) values.push(number(body.slice(i,i+3)));
  } else {
    let angles=number(body.slice(5));
    for(let i=0;i<3;i++) {
      values.unshift(angles%2048);
      angles=Math.floor(angles/2048);
    }
    values.unshift(angles);
  }
  const [az,tilt,width,height]=values;
  if(!site || az>=3600 || tilt<50 || tilt>1800 || width<1 || width>1250 || height<1 || height>=1800) return null;
  return {...site,az:az/10,alt:(tilt-900)/10,fov:width/10,vertical:height/10};
}

// Rotate the camera axes once per sample. Astronomy Engine uses north, west, up.
function windowTest(A,frame,date) {
  const matrix=A.Rotation_EQJ_HOR(date,new A.Observer(frame.lat,frame.lng,0)).rot;
  const axis=(n,w,u)=>matrix.map(row=>n*row[0]+w*row[1]+u*row[2]);
  const a=frame.az*rad,p=frame.alt*rad,ca=Math.cos(a),sa=Math.sin(a),cp=Math.cos(p),sp=Math.sin(p);
  const ahead=axis(cp*ca,-cp*sa,sp),right=axis(-sa,-ca,0),high=axis(-sp*ca,sp*sa,cp),up=axis(0,0,1);
  const tx=Math.tan(frame.fov*rad/2),ty=Math.tan(frame.vertical*rad/2);
  return v=>{
    const z=elevationSine(ahead,v);
    return z>.01 && elevationSine(up,v)>=0 && Math.abs(elevationSine(right,v))<=tx*z &&
      Math.abs(elevationSine(high,v))<=ty*z;
  };
}

export function windowMatch(A,local,remote,date) {
  const here=windowTest(A,local,date),there=windowTest(A,remote,date);
  return v=>here(v) && there(v);
}

export function windowStars(stars,match,view) {
  let best,count=0;
  for(const star of stars) {
    if((!view.fullCatalog && star.mag>view.limit) || !match(star.v)) continue;
    count++;
    if(!best || star.mag<best.mag) best=star;
  }
  return {best,count};
}

export async function nextWindow(A,stars,local,remote,date,view,signal) {
  const eligible=view.fullCatalog?stars:stars.filter(s=>s.mag<=view.limit);
  for(let minutes=5;minutes<=1440;minutes+=5) {
    if(minutes%20===5) await new Promise(resolve=>setTimeout(resolve,0));
    if(signal.aborted) return;
    const time=new Date(+date+minutes*60000);
    const match=windowMatch(A,local,remote,time);
    if(eligible.some(star=>match(star.v))) return {time,...windowStars(eligible,match,view)};
  }
}

export function sharedMatch(shared,star) {
  if(!star.seed) return false;
  if(shared.mode==='windows') return shared.match(star.v);
  return shared.mode==='sky'?elevationSine(shared.up,star.v)>=0:star.seed===shared.seed;
}

export function sharedOpacity(shared,star,matched=shared && sharedMatch(shared,star)) {
  if(!shared || !star.seed || matched) return 1;
  return 1-(shared.mode==='star'?.7:.82)*shared.strength;
}

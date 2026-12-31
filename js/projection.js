export const rad = Math.PI / 180;
export const wrap = a => (a % 360 + 360) % 360;
export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

export function bearing(from, to) {
  const d = (to.lng - from.lng) * rad;
  const a = from.lat * rad, b = to.lat * rad;
  return wrap(Math.atan2(Math.sin(d) * Math.cos(b),
    Math.cos(a)*Math.sin(b) - Math.sin(a)*Math.cos(b)*Math.cos(d)) / rad);
}

export function camera({az, alt, fov}, width, height) {
  const f = width / (2 * Math.tan(fov * rad / 2));
  const s = Math.sin(alt * rad), c = Math.cos(alt * rad);
  return (angle, elevation) => {
    const delta = (angle - az) * rad;
    const up = Math.sin(elevation * rad), h = Math.cos(elevation * rad);
    const forward = h * Math.cos(delta);
    const z = forward*c + up*s;
    if (z <= 0.01) return null;
    return [width/2 + f*h*Math.sin(delta)/z, height/2 - f*(up*c - forward*s)/z];
  };
}

// The pointer ray in camera coordinates is (right, up, 1). Preserve its
// elevation first, then compensate for the change in horizontal bearing.
export function zoomAt(view,fov,x,y,width,height) {
  const dx=(2*x-width)/width,dy=(height-2*y)/width;
  const before=Math.tan(view.fov*rad/2),after=Math.tan(fov*rad/2);
  const tilt=view.alt*rad;
  const forward=Math.cos(tilt)-dy*before*Math.sin(tilt);
  const elevation=(Math.sin(tilt)+dy*before*Math.cos(tilt))/Math.hypot(1,dx*before,dy*before);
  const up=elevation*Math.hypot(1,dx*after,dy*after);
  const pitch=Math.asin(clamp(up/Math.hypot(1,dy*after),-1,1));
  // Stay on the same side of the pole when the ray passes above the zenith.
  const angle=forward<0?Math.sign(up)*Math.PI-pitch:pitch;
  const alt=clamp((angle-Math.atan(dy*after))/rad,view.fullSky?-90:-85,view.fullSky?90:Math.max(85,view.alt));
  const next=Math.cos(alt*rad)-dy*after*Math.sin(alt*rad);
  // At the tilt stop the ray can cross the pole. Do not turn halfway around.
  const turn=dx===0 || forward*next<0?0:Math.atan2(dx*before,forward)-Math.atan2(dx*after,next);
  return {az:wrap(view.az+turn/rad),alt,fov};
}

// Center the camera so the geometric horizon sits at 90% of the viewport.
export function autoAltitude(fov,width,height) {
  return Math.min(85, Math.atan(.8*height/width*Math.tan(fov*rad/2))/rad);
}

export function framing(view,width,height) {
  let {alt,fov}=view;
  if(view.windowMode) {
    // Top ray = atan(t) + atan(0.8t), where t is half the viewport height / focal length.
    const k=Math.tan(view.ceiling*rad);
    const t=2*k/(1.8+Math.sqrt(1.8**2+3.2*k*k));
    fov=Math.min(fov,2*Math.atan(t*width/height)/rad);
  }
  if(view.autoAlt) alt=autoAltitude(fov,width,height);
  const eye=view.eyeHeight || (view.floor-1)*3+1.5;
  return {...view,alt,fov,eye};
}

// A building can cross a viewport edge even when its centre is off screen.
// Test its entire bounding box against the five camera planes, in local metres.
export function frustum(view,width,height) {
  const a=view.az*rad,p=view.alt*rad;
  const sa=Math.sin(a),ca=Math.cos(a),sp=Math.sin(p),cp=Math.cos(p);
  const tx=Math.tan(view.fov*rad/2)*1.02,ty=tx*height/width;
  const planes=[[0,0,1],[1,0,tx],[-1,0,tx],[0,1,ty],[0,-1,ty]].map(([x,y,z])=>{
    const d=z*cp-y*sp;
    return [x*ca+d*sa,-x*sa+d*ca,z*sp+y*cp];
  });
  return (box,roof)=>{
    for(const [x,y,z] of planes) {
      const far=x*(x>0?box.east:box.west)+y*(y>0?box.north:box.south)+z*((z>0?roof:0)-view.eye);
      if(far<0) return false;
    }
    return true;
  };
}

export function homeFrame(from,to,progress) {
  const t=clamp(progress,0,1);
  const eased=t*t*(3-2*t);
  const delta=wrap(to.az-from.az+180)-180;
  return {
    az:wrap(from.az+delta*eased),
    alt:from.alt+(to.alt-from.alt)*eased,
    fov:from.fov+(to.fov-from.fov)*eased,
    ceiling:from.ceiling+(to.ceiling-from.ceiling)*eased
  };
}

// Equal slider steps change the apparent size by the same factor.
const wide=Math.tan(125*rad/2),range=Math.log(wide/Math.tan(5*rad/2));
export const zoomLevel=fov=>clamp(100*Math.log(wide/Math.tan(fov*rad/2))/range,0,100);
export const zoomAngle=level=>Math.min(125,2*Math.atan(wide*Math.exp(-range*clamp(level,0,100)/100))/rad);

export function wheelMotion({deltaX,deltaY,deltaMode,shiftKey,ctrlKey},width) {
  const turn=!ctrlKey && (shiftKey || Math.abs(deltaX)>Math.abs(deltaY));
  const delta=turn && Math.abs(deltaX)>Math.abs(deltaY)?deltaX:deltaY;
  const pixels=delta*(deltaMode===1?16:deltaMode===2?width:1);
  return turn?{pan:clamp(pixels/width,-.4,.4)}:{zoom:clamp(-pixels*(ctrlKey ? .28 : .04),-12,12)};
}

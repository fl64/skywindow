import {t,displayName,selectLanguage,localize,locale} from './i18n.js';
import {searchRows,obstruction,nextClear,nearestRoad} from './search.js';
import {atmosphere,visibility} from './atmosphere.js';
import {solarDay,dayKey,shiftDay} from './solar.js';
import {details,profile,missionFor} from './details.js';
import {load,save,viewpoint,presentation} from './settings.js';
import {setup} from './map.js';
import {brightSky,catalog,catalogsChanged,holeFilter,markerVisible,sky} from './astronomy.js';
import {orbits,remoteOrbits,positions,movingSatellites} from './satellites.js';
import {renderer} from './renderer.js';
import {camera,wrap,clamp,framing,homeFrame,zoomLevel,zoomAngle,zoomAt,wheelMotion} from './projection.js';
import {layers,localSurfaces} from './surfaces.js';
import {region,buildings,groundData} from './geodata.js';
import {footprints,heightSource} from './horizon.js';
import {selection,prediction} from './trajectory.js';
import {windowCode,readWindow,windowMatch,windowStars,nextWindow,skyCode,readCode,distanceKm,zenith,elevationSine,commonStars,remainingMinutes} from './shared-sky.js';
import {worldHosts,visibleHosts,worldStory} from './worlds.js';
import {tours,story,orderStars,candidates,nextStar} from './discover.js';
import {categories,deepCatalogs} from './deep-space.js';
import {ruler} from './ruler.js';
const trajectory=selection(),pathCache=prediction(),measure=ruler();
const $=id=>document.getElementById(id);
$('clearRuler').onclick=()=>{
  $('startRuler').checked=false;
  measure.clear();$('ruler').hidden=true;pending=true;
};
const pages=location.hostname.endsWith('.github.io');
const view=load(), draw=renderer($('sky'));
selectLanguage(view.language);
$('language').value=view.language;
if(pages) {
  view.blackHoles=view.milkyWay=false;
  // Only an explicit saved choice enables remote orbits on Pages.
  view.satellites=false;
  try {view.satellites=JSON.parse(localStorage.getItem('skywindow.v1'))?.satellites===true;}
  catch { /* Storage is optional. */ }
  $('orbitPrivacy').hidden=false;
  $('placeSearch').removeAttribute('data-endpoint');
  $('place').placeholder='City, street or lat, lon';
  $('place').setAttribute('aria-label','City, street or coordinates');
  $('placePrivacy').textContent='Cities and coordinates first. Other text goes to Photon on Search.';
}
localize();
$('language').onchange=()=>{
  view.language=$('language').value;
  selectLanguage(view.language);
  localize(persist());
  dateLabel=dateFormat();
  clockKey=eventKey=hintKey=null;
  $('panelTitle').textContent=t('Settings');
  if(data) catalogText();
  for(const node of document.querySelectorAll('#layerList [data-status]')) deepStatus(node);
  if(tracking) follow(tracking);
  orbitMessage();
  sync();
  pending=true;
};
let data,records=[],showMap,drag,idle,pointer,orbitError=false;
let current,blocks=[],ownBlocks=[],request;
let surfaces=[],groundRequest,groundLoading=false,cityLoading=false;
let groundError='',cityError='';
const nameKeys=['starNames','bodyNames','deepNames','constellationNames'];
const controls=['deepNames','deepTypes','skyDistance','skyExtent','spectrumLabel','phaseLabel','redshiftLabel','gammaLabel',
  'holeScale','holeAdaptive','holeCandidates','holeLabels','holeMinimum',
  'tails','allDetails','ground',...layers,'streetLights','showStars','adaptiveSelection','galaxies','blackHoles','showMagnitude','windows','milkyWay','skyInfo','satInfo','cityInfo','starNames','bodyNames','constellationNames','satNames','satRange','satLight','buildingHeight',
  'skyMode','dynamic','sunGlow','moonlight','extinction','haze','hazeAmount','perspective','fullCatalog','twinkle','glow','lines','planets','satellites','trails','litOnly','limit',
  'fullSky','effects','grid','city','floor','own','addresses','distances','levels','diagnostic'];
view.home ||= viewpoint(view);
// Older Home records did not include the shape of the saved frame.
view.home.aspect ??= innerWidth/innerHeight;
const rates=document.querySelectorAll('[data-rate]');
let rate=1,isLive=true,anchor=0,start=0;
function skyTime() {return isLive?Date.now():anchor+(performance.now()-start)*rate;}
let preview=null,sliderOrigin=0,eventKey,clockKey;
const dateFormat=()=>new Intl.DateTimeFormat(locale,{day:'numeric',month:'short',year:'numeric'});
let dateLabel=dateFormat();
const hour=d=>d.toTimeString().slice(0,5);
function playback(next,time,live=false,night=null,flare=false) {
  if(!flare && tour?.clock) endTour();
  if(flare) $('replayFlare').textContent=next?t('Pause'):t('Replay');
  orbitRevision++;preview=night;clockKey=null;
  anchor=time;start=performance.now();rate=next;isLive=live;
  if(preview && rate) preview.speed=rate;
  $('nightPlayer').hidden=!preview;
  $('pauseNight').textContent=rate?t('Pause'):t('Resume');
  for(const button of rates) button.setAttribute('aria-pressed',!live && +button.dataset.rate===rate);
  $('now').setAttribute('aria-pressed',live);
  $('liveTime').textContent=t('Go live');
  $('liveTime').disabled=live;
  $('liveTime').title=t('Return to the current date and time');
  wake();paint();
}
for(const button of rates) button.onclick=()=>playback(+button.dataset.rate,skyTime(),false,preview);
$('pauseNight').onclick=()=>playback(rate?0:preview.speed,skyTime(),false,preview);
$('stopNight').onclick=()=>playback(0,Math.min(skyTime(),+preview.end));
$('now').onclick=()=>{if(tracking?.id || flight?.target?.id) stopMotion();playback(1,Date.now(),true);$('now').blur();};
$('time').oninput=()=>playback(0,sliderOrigin+Number($('time').value)*60000);
function choose(date) {
  if(!Number.isFinite(+date) || date.getFullYear()<1000 || date.getFullYear()>2999) return;
  playback(0,+date);
}
for(const id of ['day','hour']) {
  $(id).onchange=()=>{
    if(!$('day').checkValidity() || !$('hour').checkValidity()) return;
    const date=new Date(`${$('day').value}T${$('hour').value}`);
    if(hour(date)!==$('hour').value) {
      notice(t('That time does not exist on this date.'));setTimeout(()=>notice(''),3500);
      clockKey=null;paint();return;
    }
    choose(date);
  };
  $(id).onblur=()=>{clockKey=null;paint();};
}
$('prevDay').onclick=()=>choose(shiftDay(new Date(skyTime()),-1));
$('nextDay').onclick=()=>choose(shiftDay(new Date(skyTime()),1));
$('today').onclick=()=>choose(new Date(`${dayKey(new Date())}T${hour(new Date(skyTime()))}`));
function updateEvents(date=new Date(skyTime())) {
  if(view.lat===null) return;
  const key=[view.lat,view.lng,dayKey(date),isLive,preview?.start,date.getTimezoneOffset()].join('/');
  if(eventKey===key) return;
  eventKey=key;
  const events=solarDay(window.Astronomy,view,date,isLive);
  $('eventDate').textContent=dateLabel.format(date);
  $('zone').textContent=`${t('Device time')} · ${Intl.DateTimeFormat().resolvedOptions().timeZone}`;
  for(const id of ['sunrise','noon','sunset']) {
    const event=events[id];
    $(id).disabled=!event;
    $(id).querySelector('span').textContent=event?hour(event):'–';
    $(id).onclick=()=>choose(event);
  }
  const {start,end}=preview || events;
  $('tonight').disabled=!end;
  $('nightTitle').textContent=isLive && start && start<=date && date<end?t('Current night'):t('Night preview');
  $('nightSpan').textContent=end?`${t('Sunset')} · ${dateLabel.format(start)} · ${hour(start)}\n${t('Sunrise')} · ${dateLabel.format(end)} · ${hour(end)}`:t('No complete night for this date.');
  $('nightHint').textContent='';
  if(!end) return;
  const seconds=Math.round((end-start)/600000);
  $('nightHint').textContent=`${Math.floor(seconds/60)} ${t('min')} ${seconds%60} ${t('sec at 600×. Pauses at sunrise.')}`;
  $('tonight').onclick=()=>{
    $('close').click();playback(600,+start,false,{start,end});
  };
  // Refresh a live preview when sunrise passes without a calendar change.
  if(isLive && start<=date && date<end) liveSunrise=+end;
}
let liveSunrise=Infinity;
function showTime(date) {
  if(preview) {
    $('nightProgress').max=preview.end-preview.start;
    $('nightProgress').value=date-preview.start;
  }
  const stamp=Math.floor(+date/1000);
  if(clockKey===stamp) return;
  clockKey=stamp;
  const time=date.toTimeString().slice(0,8),status=isLive?t('Live'):rate?`${rate}×`:t('Paused');
  $('clockDate').hidden=isLive;
  if(!isLive) $('clockDate').textContent=dateLabel.format(date);
  $('quietTime').textContent=$('clockTime').textContent=time+(isLive?'':rate?` ×${rate}`:' Ⅱ');
  $('clock').title=`${dateLabel.format(date)} · ${status} · ${t('Time controls')}`;
  $('when').textContent=`${time} · ${status}`;
  if(preview) $('progressText').textContent=`${hour(date)} → ${hour(preview.end)} · ${status}`;
  if($('panel').hidden || $('hours').hidden) return;
  if(isLive && +date>=liveSunrise) {eventKey=null;liveSunrise=Infinity;}
  updateEvents(date);
  if(document.activeElement!==$('day')) $('day').value=dayKey(date);
  if(document.activeElement!==$('hour')) $('hour').value=hour(date);
  if(document.activeElement!==$('time') || isLive || rate) {
    sliderOrigin=+date;$('time').value=0;
  }
  const origin=new Date(sliderOrigin);
  $('origin').textContent=`${dateLabel.format(origin)} · ${hour(origin)}`;
}
async function loadGround(online=false) {
  groundRequest?.abort();
  const job=groundRequest=new AbortController();
  const timeout=setTimeout(()=>job.abort(),25000);
  if(online!==true) surfaces=[];
  groundLoading=!!online;groundError='';
  $('roadStatus').textContent='';
  $('showRoad').disabled=$('fetchGround').disabled=true;
  if(online) sync();
  $('groundStatus').textContent=online?t('Loading ground map…'):t('Checking saved ground map…');
  try {
    const result=await groundData(region(view),job.signal,online);
    if(job!==groundRequest) return;
    if(!result) {$('groundStatus').textContent=t('Load the map to see streets and land cover.');return;}
    surfaces=localSurfaces(result.rows,view);
    $('groundStatus').textContent=`${t('Ground features')}: ${surfaces.length} · ${t('Road sections')}: ${surfaces.filter(r=>r.layer==='roads').length} · ${new Date(result.time).toLocaleDateString(locale)}`+(result.unsaved?t(' · not cached'):'');
    if(!surfaces.length) groundError='No mapped ground features here.';
    return true;
  } catch {
    if(job===groundRequest) groundError=$('groundStatus').textContent=surfaces.length?'Update failed. Using the saved ground map.':'Ground map unavailable. Turn on Streets and land cover to retry.';
  } finally {
    clearTimeout(timeout);
    if(job===groundRequest) {groundLoading=false;$('showRoad').disabled=$('fetchGround').disabled=false;sync();}
  }
}
$('fetchGround').onclick=()=>{view.ground=true;persist();loadGround(true);};
$('showRoad').onclick=async()=>{
  if(!surfaces.length && !await loadGround(true)) return;
  if(view.fullSky || $('panel').hidden || $('town').hidden || !$('setup').hidden) return;
  const target=nearestRoad(surfaces,view.city?blocks:[],current);
  if(!target) {
    $('roadStatus').textContent=surfaces.some(r=>r.layer==='roads' && !r.area)?
      t('No clear road sample from this height. Check the floor and buildings.'):t('No road lines in this map. Try updating the ground map.');
    return;
  }
  view.ground=true;view.roads=true;persist();sync();
  $('close').click();
  fly({az:target.az,alt:target.alt,autoAlt:false,fov:60,windowMode:false});
  notice(`${t('Road at center')} · ${Math.round(target.distance)} ${t('m away · Home restores your view')}`);
  setTimeout(()=>notice(''),5000);
};
async function city(online=false) {
  if(online!==true) loadGround(online && view.ground && view.roads?'missing':false);
  request?.abort();
  const job=request=new AbortController();
  const timeout=setTimeout(()=>job.abort(),20000);
  if(online!==true) {
    blocks=[];ownBlocks=[];
    if(!view.city) online=false;
  }
  cityLoading=!!online;cityError='';
  $('fetchCity').disabled=true;
  if(online) sync();
  $('area').textContent=online?t('Loading buildings…'):t('Checking saved outlines…');
  try {
    const result=await buildings(region(view),job.signal,online);
    if(request!==job) return;
    if(!result) { $('area').textContent=t('No saved buildings for this location.');return; }
    blocks=footprints(result.rows,view);
    ownBlocks=blocks.filter(row=>row.inside);
    const count=blocks.filter(b=>b.estimated).length;
    $('area').textContent=`${t('Within 700 m')}: ${blocks.length}. ${t('Estimated heights')}: ${count}. `+
      new Date(result.time).toLocaleDateString(locale)+(result.unsaved?t(' · not cached'):'')+
      (result.version===2?` · ${t('With addresses')}: ${blocks.filter(b=>b.address).length}`:t(' · Reload buildings for addresses and height corrections.'));
    if(!blocks.length) cityError='No mapped buildings here.';
  } catch {
    if(request===job) cityError=$('area').textContent=blocks.length?'Update failed. Showing saved buildings.':'No building data. Showing the default horizon.';
  } finally {
    clearTimeout(timeout);
    if(request===job) {cityLoading=false;$('fetchCity').disabled=false;sync();}
  }
}
$('fetchCity').onclick=()=>{view.city=true;persist();city(true);};
let flight=null,tracking=null;
function follow(target) {
  tracking=target;
  $('stopTrack').hidden=!target;
  $('trackingName').textContent=target?`${t('Tracking')} · ${displayName(target)}`:'';
  $('stopTrack').title=target?`${t('Stop tracking')} ${displayName(target)}`:'';
}
const arrival=$('arrival');
let marked,arrivalTimer;
function clearArrival() {
  clearTimeout(arrivalTimer);
  if(marked && tour) pending=true;
  arrival.classList.remove('touring');
  marked=null;
  arrival.hidden=true;
}
const belowHorizon='Below the horizon',behindBuilding='Hidden behind a building';
function obstructed(status) {
  return status===belowHorizon || status===behindBuilding;
}
function arrivalLabel(item,status,date) {
  const label=arrival.firstElementChild;
  label.textContent=displayName(item);
  if(!status && tour && marked===tour.star) {
    arrival.classList.add('touring');
    const note=document.createElement('small');
    note.textContent=story(item,date,tour.mode);
    label.append(note);
  }
  if(!status) return;
  const note=document.createElement('small');
  const below=status===belowHorizon;
  note.textContent=below?t(status):t('Behind a building');
  // A geometric rise can precede the first clear line of sight over the roofs.
  if(item.body || item.seed) {
    const time=nextClear(window.Astronomy,item,date,below?[]:blocks,current);
    if(time) {
      const day=dayKey(time)===dayKey(date)?'':dateLabel.format(time)+' ';
      note.textContent+=' · '+(below?t('Rises'):t('Clear'))+' ≈ '+day+hour(time);
    }
  }
  label.append(note);
}
function positionArrival(chart,date,trackedItem) {
  const item=trackedItem || locate(marked,chart,date);
  const status=trackedItem?'':reason(item,chart);
  if(status && !obstructed(status)) return clearArrival();
  const below=status===belowHorizon;
  const point=camera(current,innerWidth,innerHeight)(item.at[0],below?0:item.at[1]);
  if(!point || point[0]<0 || point[0]>innerWidth || point[1]<0 || point[1]>innerHeight) return clearArrival();
  if(arrival.hidden || arrival.dataset.status!==status) {
    arrival.dataset.status=status;
    arrival.classList.toggle('below',below);
    arrival.classList.toggle('blocked',!!status);
    arrivalLabel(item,status,date);
  }
  arrival.style.left=point[0]+'px';
  arrival.style.top=point[1]+'px';
  arrival.hidden=false;
}
function finishFlight() {
  const {destination,target,subject}=flight;
  if(subject) {
    marked=subject;
    // The hint must expire even when the simulation is paused.
    arrivalTimer=setTimeout(clearArrival,4000);
  }
  flight=null;
  Object.assign(view,destination);
  follow(target);persist();sync();
}
function stopMotion() {
  endIntro();
  clearArrival();
  if(!flight && !tracking) return;
  flight=null;follow(null);
  Object.assign(view,{az:current.az,alt:current.alt,autoAlt:false});
  // Retain the effective zoom, including narrow windows below the manual FOV minimum.
  if(framing(view,innerWidth,innerHeight).fov!==current.fov) {
    view.windowMode=false;view.fov=current.fov;
  }
  persist();
}
function fly(destination,subject=null,track=false) {
  const target=track?subject:null;
  clearArrival();
  pointer=null;pending=false;follow(null);
  if(target) {
    $('trackingName').textContent=`${t('Finding')} · ${displayName(target)}`;
    $('stopTrack').hidden=false;
  }
  const to=framing({...view,...destination},innerWidth,innerHeight);
  const travel=Math.abs(wrap(to.az-current.az+180)-180);
  flight={from:current,to,destination,target,subject,start:performance.now(),duration:850+Math.min(850,travel*7)};
  if(reducedMotion.matches) finishFlight();
}
$('home').onclick=()=>fly(viewpoint(view.home));
$('lookDown').onclick=()=>{
  $('close').click();
  fly({az:current.az,alt:-25,autoAlt:false,fov:Math.max(current.fov,55),windowMode:false});
};
$('stopTrack').onclick=()=>{stopMotion();sync();};
function notice(text) {
  $('notice').textContent=t(text);$('notice').hidden=!text;
}
function persist() {
  const before=tour?.before || shared?.before;
  const saved=save(before?{...view,...before}:view);
  if(!saved) notice(t('Storage unavailable. Settings last until you reload.'));
  return saved;
}
let mouseY;
function wake(event) {
  if(event?.pointerType) mouseY=event.pointerType==='mouse'?event.clientY:undefined;
  clearTimeout(idle);document.body.classList.remove('idle');
  const nearDock=mouseY>=innerHeight-(innerWidth<=540?144:100);
  // Touch-only Science keeps the first tap available for object inspection.
  const touchScience=view.mode==='science' && !view.cleanSky && mouseY===undefined && matchMedia('(hover: none)').matches;
  if(!touchScience && !nearDock && $('panel').hidden) idle=setTimeout(()=>{
    document.body.classList.add('idle');
    if(!trajectory.hovering()) {pointer=null;tooltip();}
  },3500);
}
function facade(row) {
  return {facade:true,roof:view.heights[row.id] || row.height,eye:current?.eye ?? framing(view,innerWidth,innerHeight).eye,source:heightSource(row,view)};
}
function element(tag,text) {
  const node=document.createElement(tag);
  if(text!==undefined) node.textContent=text;
  return node;
}
let missions,missionRequest,openSatellite;
function loadMissions() {
  if(missions || missionRequest) return;
  missionRequest=fetch('data/missions.json').then(r=>r.json()).then(data=>{
    missions=data.missions;
    // The observer may have closed the card or selected another object during the request.
    if(openSatellite && $('detail').open) {
      const {item,date}=openSatellite;
      item.mission=missionFor(missions,item);
      illustrate($('dossier'),item,date);
    }
  }).catch(()=>{}).finally(()=>{missionRequest=null;});
}
function orbitDiagram(item,story) {
  // Fit a spherical Earth cross-section to the observer, satellite and subpoint.
  const a=item.at[1]*Math.PI/180,r=6371;
  const x=item.distance*Math.cos(a),y=-item.distance*Math.sin(a);
  const k=r/Math.hypot(x,r-y),footX=k*x,footY=r+(y-r)*k;
  const top=Math.min(y,0),bottom=Math.max(footY,y,0);
  const scale=Math.min(232/Math.max(1,x),80/Math.max(1,bottom-top));
  const radius=r*scale;
  const box=element('div');
  box.className='orbitPlot';
  box.innerHTML=`<svg viewBox="0 0 310 106" aria-hidden="true">
    <defs>
      <radialGradient id="ocean"><stop offset="0" stop-color="#081629"/><stop offset=".94" stop-color="#194465"/><stop offset="1" stop-color="#438dae"/></radialGradient>
      <radialGradient id="halo"><stop stop-color="#5abfff" stop-opacity=".55"/><stop offset="1" stop-color="#459dff" stop-opacity="0"/></radialGradient>
    </defs>
    <g transform="translate(${155-x*scale/2} ${53-(top+bottom)*scale/2})">
      <circle cy="${r*scale}" r="${r*scale}" fill="url(#ocean)" stroke="#97e2fa" style="filter:drop-shadow(0 0 6px #43acff)"/>
      <g fill="none" stroke="#92d7ed" opacity=".22" stroke-width=".8" transform="translate(0 ${radius}) rotate(-22)">
        <ellipse rx="${radius*.52}" ry="${radius}"/><ellipse rx="${radius}" ry="${radius*.34}"/>
        <ellipse rx="${radius*.86}" ry="${radius}"/><ellipse rx="${radius}" ry="${radius*.78}"/>
      </g>
      <circle cy="${radius}" r="${Math.hypot(x,r-y)*scale}" stroke="#c6e7ff" opacity=".36" stroke-dasharray="2 4" fill="none"/>
      <text x="-12" y="4" text-anchor="end" fill="#aafae6" font-size="12">${t('You')}</text>
      <path d="M0 0L${x*scale} ${y*scale}" stroke="#98efdb" stroke-width="2" stroke-dasharray="4 3"/>
      <path d="M${footX*scale} ${footY*scale}L${x*scale} ${y*scale}" stroke="#ffd28c" stroke-width="2"/>
      <circle r="8" stroke="#98efdb" fill="#0d3644"/><circle r="4" fill="#98efdb"/>
      <circle cx="${x*scale}" cy="${y*scale}" r="32" fill="url(#halo)"/>
      <use href="#art-satellite" x="${x*scale-13}" y="${y*scale-13}" width="26" height="26" color="#c0e8ff"/>
    </g></svg>`;
  const legend=element('div');
  for(const [label,value] of [[t('From you'),story.range],[t('Above Earth'),story.height]]) {
    const field=element('span',label);
    field.append(element('strong',value));legend.append(field);
  }
  box.append(legend);
  if(a<0) box.append(element('small',t('Earth blocks your view.')));
  return box;
}
function illustrate(container,item,date,compact=false) {
  const story=profile(item,date);
  const {kind,category,title,caption,trip}=story;
  if(item.trail && !compact) {
    const stats=element('div');
    stats.className='orbitStats';
    for(const [label,value] of story.stats) {
      const row=element('span',label);
      row.append(element('strong',value));stats.append(row);
    }
    const heading=element('strong',t('Purpose')+' · '+story.purpose);
    heading.className='mission';
    container.replaceChildren(heading);
    if(caption) container.append(element('p',caption));
    container.append(orbitDiagram(item,story),stats,element('small',category+' · '+Math.abs(item.at[1]).toFixed(1)+'° '+t(item.at[1]<0?'below the horizon':'above the horizon')));
    return;
  }
  const head=element('div'),copy=element('div');
  head.className='portrait '+kind;
  // Only local symbol IDs and numeric positions enter the SVG. Catalog text goes into text nodes.
  const alt=item.at?.[1];
  const symbol=item.body==='Sun'?'sun':kind;
  let icon=`<use href="#art-${symbol}" width="60" height="60"/>`;
  if(kind==='planet' && Number.isFinite(item.phase)) {
    // The illuminated fraction sets the terminator ellipse. Orientation is schematic.
    const curve=1-2*clamp(item.phase,0,1);
    const fill=item.body==='Moon'?'#f3efda':'currentColor';
    icon=`<circle cx="30" cy="30" r="20" fill="#263951" stroke="#73899c"/>
      <path d="M30 10A20 20 0 0 1 30 50A${Math.abs(curve)*20} 20 0 0 ${curve<0?1:0} 30 10" fill="${fill}"/>`;
  }
  head.innerHTML=`<svg viewBox="0 0 60 60" aria-hidden="true">${icon}</svg>`.replaceAll('>\n','>');
  const preview=!compact && item.figure && !view.cleanSky && view.lines!=='off';
  const label=element(preview?'button':'b',compact?displayName(item):category);
  if(preview) {
    label.className='previewFigure';
    label.setAttribute('aria-label',t('Highlight ')+t(item.figure));
    label.setAttribute('aria-pressed','false');
    const highlight=active=>{
      label.setAttribute('aria-pressed',String(active));
      selectFigure(active?item.figure:null,false);
    };
    label.onpointerenter=e=>{if(e.pointerType!=='touch') highlight(true);};
    label.onpointerleave=e=>{if(e.pointerType!=='touch') highlight(false);};
    label.onfocus=()=>{if(label.matches(':focus-visible')) highlight(true);};
    label.onblur=()=>highlight(false);
    label.onclick=()=>highlight(label.getAttribute('aria-pressed')!=='true');
  }
  copy.append(label,element('strong',item.trail?Math.round(item.height)+t(' km above Earth · ')+category:title));
  if(!compact && Number.isFinite(alt) && !title.includes(t('below the horizon')) && !title.includes(t('above the horizon'))) copy.append(element('small',Math.abs(alt).toFixed(1)+'° '+t(alt<0?'below the horizon':'above the horizon')));
  head.append(copy);
  container.replaceChildren(head);
  if(compact) return;
  container.append(element('p',caption));
  if(item.layer==='galaxies' && item.major>0){
    container.append(sizePair(t('Moon ≈ 30′'),item.major+t('′ across'),item.major/30));
  }
  if(!trip) return;
  const times=element('div');
  times.className='durations';
  for(const [label,value] of trip) {
    const row=element('div');
    row.append(element('span',label),element('b',value));
    times.append(row);
  }
  times.append(element('small',t('Straight-line estimates · Voyager 1 at 17.3 km/s')));
  container.append(times);
}
function houseName(row) {return row.address || row.name || t('No address available');}
function info(row) {
  const height=view.heights[row.id] || row.height;
  return `${Math.round(row.nearest)} ${t('m to facade')} · ${row.floors?row.floors+t(' floors'):t('floor count unknown')}\n${t('Height')} ${height} ${t('m')} · ${t(heightSource(row,view))}`;
}
function select(row) {
  const dialog=$('house');
  $('houseName').textContent=houseName(row);
  illustrate($('houseProfile'),facade(row));
  $('houseInfo').textContent=info(row)+(row.id?'':'\n'+t('Reload buildings to edit the height.'));
  $('meters').defaultValue=String(view.heights[row.id] || row.height);
  $('meters').value=$('meters').defaultValue;
  $('editHint').hidden=true;
  $('meters').disabled=$('saveHeight').disabled=!row.id;
  $('undoHeight').disabled=!view.heights[row.id];
  $('onMap').hidden=!$('setup').hidden;
  dialog.returnValue='';
  dialog.querySelector('form').onsubmit=event=>{
    const action=event.submitter?.value;
    if(action==='map') {map(true,row);return;}
    if(!row.id || !['save','reset'].includes(action)) return;
    if(action==='save') view.heights[row.id]=Number($('meters').value);
    else delete view.heights[row.id];
    persist();sync();
    if(!$('setup').hidden) showMap(blocks,draw.visibleBuildings(),row);
  };
  dialog.showModal();
}
function map(inspect=false,focus=null) {
  stopMotion();
  leaveShared(false);
  endTour(false);
  $('setupBuildings').checked=view.city;
  $('setupRoads').checked=view.ground && view.roads;
  $('setup').hidden=false;$('night').hidden=true;
  showMap ||= setup(view,changes=>{
    if(changes) {
      const roads=$('setupRoads').checked;
      if(roads!==(view.ground && view.roads)) {
        view.roads=roads;
        view.ground=roads;
      }
      Object.assign(view,changes,{city:$('setupBuildings').checked});
      view.home={...viewpoint(view),aspect:innerWidth/innerHeight};persist();city('missing');
    }
    $('setup').hidden=true;$('night').hidden=false;
    sync();startSky();
  },select);
  if(inspect) showMap(blocks,draw.visibleBuildings(),focus);
  else showMap();
}
let focusFigure,releaseFigure;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const highlights=new Map();
function selectFigure(next,gap) {
  // A short gap between stars must not restore the entire sky to full brightness.
  if(gap && focusFigure && view.lines==='hover' && !reducedMotion.matches) {
    releaseFigure ??= setTimeout(()=>selectFigure(null,false),180);
    return;
  }
  clearTimeout(releaseFigure);releaseFigure=null;
  if(next!==focusFigure) {focusFigure=next;pending=true;}
}
function blendFigures(scene) {
  if(scene.lines!=='hover' || reducedMotion.matches || $('detail').open) {
    highlights.clear();
    return;
  }
  const now=performance.now();
  if(scene.focus && !highlights.has(scene.focus)) highlights.set(scene.focus,{alpha:0});
  let total=0;
  for(const [name,state] of highlights) {
    const target=Number(name===scene.focus);
    if(state.target!==target) {
      state.from=state.alpha;state.start=now;state.target=target;
    }
    const t=Math.min(1,(now-state.start)/(target?150:300));
    state.alpha=state.from+(target-state.from)*t*t*(3-2*t);
    if(t<1) pending=true;
    else if(!target) highlights.delete(name);
    total+=state.alpha;
  }
  scene.highlights=highlights;
  scene.focusStrength=Math.min(1,total);
}
reducedMotion.onchange=()=>{selectFigure(null,false);pending=true;};
const figureMembers=new Map();
function figure(name) {
  const members=figureMembers.get(name) || [];
  const vectors=data[1].filter(([key])=>key===name).flatMap(([,paths])=>paths.flat());
  const v=[0,1,2].map(i=>vectors.reduce((sum,p)=>sum+p[i],0));
  return {name,members,v};
}
function locate(item,chart,date) {
  if(item.v) return {...item,at:chart.horizontal(item.v)};
  if(item.body) return chart.points.find(p=>p.body===item.body);
  const record=records.find(r=>r.id===item.id);
  if(!record) return;
  return positions([record],{...view,litOnly:false,trails:false,floor:(current.eye-1.5)/3+1},date,true)[0];
}
function reason(item,chart) {
  if(!item) return 'No current orbit data';
  const blocked=obstruction(item.at,view.city?blocks:[],current);
  if(blocked) return blocked;
  if(item.trail) return !view.satellites || (view.litOnly && item.shadow)?'Hidden by satellite settings':'';
  if(item.members) return '';
  if(item.layer) {
    if(view.cleanSky) return 'Clean sky hides markers';
    if(!view.deepSpace || !view[item.layer]) return 'Hidden by sky settings';
    if(markerVisible(item,current.fov,view)) return '';
    return (item.layer==='blackHoles' && holeFilter(item,view)) || 'Zoom in to see this marker';
  }
  if(item.body?!view.planets:!view.showStars || !view.fullCatalog && item.mag>view.limit) return 'Hidden by sky settings';
  return visibility(atmosphere(view,chart),item)<.01?'Hidden by sky style':'';
}
let index=[],resultIndex=-1,resultScroll=0;
function search() {
  const date=new Date(skyTime()),chart=sky(data,current,date);
  const project=camera(current,innerWidth,innerHeight);
  $('searchTime').textContent=`${t('Sky at')} ${dateLabel.format(date)} · ${date.toTimeString().slice(0,8)} · ${t('device time')}`;
  const query=$('query').value.replace(/^(NGC|IC)\s*0*(?=\d)/i,'$1 ');
  const list=searchRows(index,query,target=>{
    const item=locate(target,chart,date),blocked=reason(item,chart);
    if(blocked) return {rank:2,status:blocked};
    const p=project(...item.at);
    const inside=p && p[0]>=0 && p[0]<innerWidth && p[1]>=0 && p[1]<innerHeight;
    return {rank:inside?0:1,status:inside?t('In view'):t('Outside view')};
  });
  $('results').replaceChildren(...list.map(({item,rank,status},position)=>{
    const button=document.createElement('button'),kind=document.createElement('small');
    const name=document.createElement('span'),state=document.createElement('span');
    name.textContent=displayName(item);
    kind.textContent=item.layer?t(item.info):item.body?t('Solar system'):item.members?t('Constellation'):item.id?t('Satellite'):`HIP ${item.seed}`;
    name.append(kind);state.textContent=t(status);
    button.dataset.rank=rank;button.append(name,state);
    button.onclick=()=>{
      resultIndex=position;
      resultScroll=$('search').scrollTop;
      $('search').close();inspectObject(item);
    };
    return button;
  }));
  if(!list.length) $('results').textContent=t('No matches');
  $('search').scrollTop=0;
}
function openSearch(back=false) {
  clearArrival();
  if(!panel.hidden) closePanel();
  pointer=null;tooltip();
  const chart=sky(data,current,new Date(skyTime()));
  index=[...chart.points.filter(p=>p.body),...records.map(({name,id})=>({id,name:id===25544?'ISS':name})),
    ...new Set(data[1].map(([name])=>name))].map(item=>typeof item==='string'?figure(item):item).concat(data.galaxies,data.blackHoles,data[0]);
  search();$('search').showModal();
  if(back) {
    $('search').scrollTop=resultScroll;
    const row=$('results').children[resultIndex];
    row?.focus({preventScroll:true});
    row?.scrollIntoView({block:'nearest'});
  } else $('query').select();
  resultIndex=-1;
}
$('find').onclick=()=>openSearch();
$('backResults').onclick=()=>{$('detail').close();openSearch(true);};
$('query').oninput=search;
$('query').onkeydown=e=>{
  if(e.key!=='Enter' || e.isComposing) return;
  e.preventDefault();$('results').querySelector('button')?.click();
};
$('cancelSearch').onclick=()=>$('search').close();
function revealAction(item,hidden) {
  if(hidden==='Clean sky hides markers') return ['Restore overlays',{cleanSky:false}];
  if(hidden==='Candidates hidden') return ['Show candidates',{holeCandidates:true}];
  if(hidden==='Below minimum mass' || hidden==='Mass unknown · minimum mass active') return ['Clear minimum mass',{holeMinimum:0}];
  if(hidden==='Hidden by sky style' && view.skyMode!=='celestial') return ['Use Celestial sky',{skyMode:'celestial'}];
  if(hidden==='Hidden by satellite settings') return !view.satellites?
    ['Show satellites',{satellites:true}]:['Include satellites in shadow',{litOnly:false}];
  if(hidden!=='Hidden by sky settings') return;
  if(item.layer) return [item.layer==='galaxies'?'Show galaxies':'Show black holes',{deepSpace:true,[item.layer]:true}];
  if(item.body) return ['Show Sun, Moon and planets',{planets:true}];
  if(!view.showStars) return ['Show stars',{showStars:true}];
  return ['Use full star catalog',{fullCatalog:true}];
}
function deepPortrait(item,compact=false) {
  const [category,color,path]=categories[item.layer];
  const head=element('div'),copy=element('div');
  head.className='portrait';
  head.style.setProperty('--tone',color);
  head.innerHTML='<svg viewBox="-10 -10 20 20" aria-hidden="true"><circle r="9" fill="currentColor" opacity=".09"/><path d="'+path+'" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
  copy.append(element('b',compact?displayName(item):t('Deep Space')),element('strong',t(category)));
  head.append(copy);
  return head;
}
function altitudePlot(item,date) {
  const observer=new Astronomy.Observer(view.lat,view.lng,0);
  const [x,y,z]=item.v;
  const samples=Array.from({length:145},(_,i)=>{
    const time=new Date(+date+i*600000);
    const [a,b,c]=Astronomy.Rotation_EQJ_HOR(time,observer).rot;
    const north=x*a[0]+y*b[0]+z*c[0],west=x*a[1]+y*b[1]+z*c[1];
    const alt=Math.asin(clamp(x*a[2]+y*b[2]+z*c[2],-1,1))*180/Math.PI;
    return {time,alt,az:wrap(Math.atan2(-west,north)*180/Math.PI)};
  });
  const box=element('div');
  box.className='altitudePlot';
  box.style.setProperty('--tone',categories[item.layer][1]);
  const readout=element('output');
  const label=element('div',t('Altitude over the next 24 hours'));
  label.append(readout);
  const plot=element('div');
  const points=samples.map(({alt},i)=>i*2+','+(54-alt*.5).toFixed(2)).join(' ');
  plot.innerHTML=`<svg viewBox="-4 0 296 110" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 54H288V104H0Z" fill="#030c18" opacity=".55"/>
    <path d="M72 4V104M144 4V104M216 4V104M0 9H288M0 99H288" stroke="#a9bed5" opacity=".19" stroke-dasharray="2 4"/>
    <path d="M0 54H288" stroke="#849bb4" stroke-width="1"/>
    <polyline points="${points}" fill="none" stroke="var(--tone)" stroke-width="2" stroke-linejoin="round"/>
    <g><path d="M0 4V104" stroke="var(--tone)" opacity=".6"/><circle r="3.5" stroke="#0a1626" fill="var(--tone)"/></g>
  </svg>`;
  const cursor=plot.querySelector('g'),dot=plot.querySelector('circle');
  const slider=element('input');
  slider.type='range';slider.min=0;slider.max=144;slider.value=0;
  slider.setAttribute('aria-label',t('Time on the altitude chart'));
  const update=()=>{
    const i=+slider.value,{time,alt,az}=samples[i];
    cursor.setAttribute('transform','translate('+i*2+' 0)');
    dot.setAttribute('cy',54-alt*.5);
    const dir=[t('N'),t('NE'),t('E'),t('SE'),t('S'),t('SW'),t('W'),t('NW')][Math.round(az/45)%8];
    readout.textContent=time.toLocaleDateString(locale,{day:'numeric',month:'short'})+' · '+hour(time)+' · '+dir+' · '+alt.toFixed(1)+'°';
    slider.setAttribute('aria-valuetext',readout.textContent);
  };
  slider.oninput=update;update();
  plot.append(slider);
  const ticks=element('div');
  for(const i of [0,36,72,108,144]) ticks.append(element('span',hour(samples[i].time)));
  box.append(label,plot,ticks,element('small',t('Drag to explore. The centre line is the horizon without buildings.')));
  return box;
}
function sizePair(a,b,ratio) {
  const pair=element('div');
  pair.className='sizePair';
  for(const [name,value] of [[a,1],[b,ratio]]) {
    const row=element('div'),bar=element('i');
    bar.style.width=(100*value/Math.max(1,ratio))+'%';
    row.append(element('span',name),bar);pair.append(row);
  }
  return pair;
}
function inspectObject(target) {
  if(target.deep) {
    const {layer,name,ra,dec,source,kind,significance}=target;
    $('deepTitle').textContent=name;
    $('deepClass').replaceChildren(deepPortrait(target));
    $('deepPlot').replaceChildren(altitudePlot(target,new Date(skyTime())));
    $('deepFacts').textContent=[
      source && source+' · '+(kind===kind.toUpperCase()?t('Identified'):t('Associated')),
      source && t('Gamma-ray significance ')+significance+' σ',
      'J2000 · RA '+ra.toFixed(4)+'° · Dec '+dec.toFixed(4)+'°',
      t('Az ')+target.at[0].toFixed(1)+'° · '+t('Alt')+' '+target.at[1].toFixed(1)+'°'
    ].filter(Boolean).join('\n');
    $('deepSource').textContent=source?'Fermi LAT · 4FGL-DR4 ↗':'McGill Magnetar Catalog ↗';
    $('deepSource').href=source?'https://fermi.gsfc.nasa.gov/ssc/data/access/lat/14yr_catalog/':
      'https://www.physics.mcgill.ca/~pulsar/magnetar/Tab1.html';
    pointer=null;tooltip();$('deepCard').showModal();$('deepCard').scrollTop=0;
    return;
  }
  if(target.planets) return inspectWorld(target);
  clearArrival();
  const date=new Date(skyTime()),chart=sky(data,current,date),item=locate(target,chart,date);
  if(!item) {notice(reason(item,chart));setTimeout(()=>notice(''),3500);return;}
  openSatellite=item.trail?{item,date}:null;
  if(item.trail) item.mission=missionFor(missions,item);
  const {fields,links}=details(item,date,view);
  const hidden=reason(item,chart);
  $('backResults').hidden=resultIndex<0;
  const recovery=revealAction(item,hidden);
  $('reveal').hidden=!recovery;
  if(recovery) {
    const [label,changes]=recovery;
    $('reveal').textContent=t(label);
    $('reveal').onclick=()=>{
      Object.assign(view,changes);if(pages && changes.satellites) refresh();persist();sync();inspectObject(target);
    };
  }
  $('jumpClear').hidden=true;
  if((item.seed || item.body) && obstructed(hidden)) {
    const time=nextClear(window.Astronomy,item,date,view.city?blocks:[],current);
    fields.unshift(time?t('Next clear direction · checked every 5 min'):t('No clear sample in the next 24 h'));
    if(time) {
      $('jumpClear').hidden=false;
      $('jumpClear').textContent=`${t('Go to')} ${dateLabel.format(time)} · ${hour(time)}`;
      $('jumpClear').onclick=()=>{
        stopMotion();playback(0,+time);
        const frame=sky(data,current,time),object=locate(item,frame,time);
        if(reason(object,frame)) {inspectObject(item);return;}
        $('detail').close();
        if(!$('panel').hidden) $('close').click();
        fly({az:object.at[0],alt:Math.min(89.99,object.at[1]),autoAlt:false},object);
      };
    }
  }
  if(!item.trail || hidden!=='Below the horizon') fields.unshift(t(hidden));
  $('center').textContent=obstructed(hidden)?t('Show direction'):t('Center');
  for(const key of ['center','track']) {
    $(key).disabled=!!hidden && (key==='track' || !obstructed(hidden));
    $(key).onclick=()=>{
      const now=new Date(skyTime()),frame=sky(data,current,now),object=locate(item,frame,now);
      const status=reason(object,frame);
      if(status!==hidden) {inspectObject(item);return;}
      $('detail').close();
      if(!$('panel').hidden) $('close').click();
      fly({az:object.at[0],alt:view.fullSky?object.at[1]:clamp(object.at[1],0,89.99),autoAlt:false},item,key==='track');
    };
  }
  $('objectName').textContent=displayName(item);
  illustrate($('dossier'),item,date);
  $('detail').scrollTop=0;
  $('facts').textContent=fields.filter(Boolean).join('\n');
  $('surveyNote').hidden=!item.seed;
  $('links').replaceChildren(...links.map(([text,href])=>{
    const link=document.createElement('a');
    link.textContent=text;link.href=href;link.target='_blank';link.rel='noreferrer';return link;
  }));
  pointer=null;selectFigure(item.members?item.name:null,false);
  if(!$('detail').open) $('detail').showModal();
  paint();
}
$('detail').onclose=()=>{
  if($('detail').open) return;
  openSatellite=null;
  resultIndex=-1;selectFigure(null,false);paint();
};
$('dismiss').onclick=()=>$('detail').close();
// The native backdrop targets the dialog, just like its empty padding.
for(const dialog of document.querySelectorAll('dialog')) {
  let start;
  function outside(e) {
    const r=dialog.getBoundingClientRect();
    return e.target===dialog && (e.clientX<r.left || e.clientX>=r.right || e.clientY<r.top || e.clientY>=r.bottom);
  }
  dialog.onpointerdown=e=>{start=e.isPrimary && e.button===0 && outside(e)?e:null;};
  dialog.onpointermove=e=>{
    if(start && Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>6) start=null;
  };
  dialog.onpointercancel=()=>{start=null;};
  dialog.onclick=e=>{
    const down=start;start=null;
    if(!down || !outside(e) || Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)>6) return;
    if(dialog===$('house') && ($('meters').value!==$('meters').defaultValue || $('meters').validity.badInput)) {
      $('editHint').hidden=false;return;
    }
    dialog.close();
  };
}
let tour;
const form=$('tourForm');
let flareJob;
let worldsRequest,worldCatalog;
async function showWorlds() {
  if(view.cleanSky) return tourMessage(t('Select Restore overlays in Layers first.'));
  if(!worldCatalog) {
    const request=worldsRequest=new AbortController();
    $('applyTour').disabled=true;
    tourMessage(t('Loading the Habitable Worlds Catalog…'));
    try {
      const response=await fetch('data/worlds.json',{signal:request.signal});
      if(!response.ok) throw Error(t('Catalog unavailable'));
      const snapshot=await response.json();
      if(request!==worldsRequest) return;
      worldCatalog=worldHosts(snapshot);
    } catch {
      if(request===worldsRequest) tourMessage(t('World catalog unavailable. Try again.'));
      return;
    } finally {
      if(request===worldsRequest) {
        worldsRequest=null;
        $('applyTour').disabled=false;
      }
    }
  }
  stopMotion();
  const here=viewpoint(view),before=tour?.before || shared?.before || here;
  leaveShared(false);
  endTour(false);
  Object.assign(view,here);
  tour={mode:'worlds',color:'#76f5ec',before};
  $('tourName').textContent=t('Other Earths');
  activateTour();
  sync();
}
function inspectWorld(host) {
  $('worldTitle').textContent=host.name;
  $('worldDistance').textContent=worldStory(host,new Date(skyTime()));
  $('worldPlanets').replaceChildren(...host.planets.map(planet=>{
    const row=element('section'),title=element('strong',planet.name);
    const group=planet.sample===1?t('Conservative'):t('Optimistic');
    const radius=planet.radius.toLocaleString(locale,{maximumFractionDigits:2});
    const period=planet.days.toLocaleString(locale,{maximumFractionDigits:2});
    row.append(title,element('small',group+t(' sample')),
      element('div',radius+t(' Earth radii')+(planet.estimated?t(' · estimated from mass'):'')),
      element('div',t('Orbit · ')+period+t(' Earth days')));
    row.append(sizePair(t('Earth radius'),t('Planet radius'),planet.radius));
    return row;
  }));
  pointer=null;tooltip();
  $('worldCard').showModal();
  $('worldCard').scrollTop=0;
}
$('closeWorld').onclick=()=>$('worldCard').close();
function cancelScan() {
  worldsRequest?.abort();
  worldsRequest=null;
  flareJob?.terminate();
  flareJob=null;
  $('applyTour').disabled=false;
}
function draftTour() {
  cancelScan();
  const mode=form.elements.tourMode.value;
  $('yearForm').hidden=mode!=='time';
  $('lightYear').disabled=mode!=='time';
  $('flareHint').hidden=mode!=='flare';
  $('worldsHint').hidden=mode!=='worlds';
  $('tourError').textContent='';
  $('applyTour').textContent={time:t('Show matching stars'),near:t('Show nearby stars'),far:t('Show distant stars'),
    worlds:t('Show all systems'),flare:t('Find possible flares'),off:tour?t('End tour'):t('Done')}[mode];
  if(mode==='time') {
    const field=$('lightYear');
    const relation=form.elements.relation.value.toLowerCase();
    $('yearHint').textContent=t('Light left ')+t(relation)+' '+(field.validity.valid?field.value:t('that year'))+t('. Fly to the brightest match. Dates are approximate.');
  }
}
function discoverOptions() {
  $('startRuler').checked=measure.active;
  endIntro();
  $('lightYear').max=new Date(skyTime()).getUTCFullYear();
  form.elements.tourMode.value=tour?.mode || 'off';
  if(tour?.mode==='time') {
    $('lightYear').value=tour.year;
    form.elements.relation.value=tour.relation;
  }
  draftTour();
  return form.querySelector('input[name=tourMode]:checked');
}
$('tourFilter').onclick=()=>$('discover').click();
$('startRuler').onchange=e=>{
  if(!e.target.checked) {
    $('clearRuler').click();
    return;
  }
  if(view.cleanSky) {
    e.target.checked=false;
    return tourMessage(t('Select Restore overlays in Layers first.'));
  }
  closePanel();measure.start();pending=true;
};
form.oninput=draftTour;
form.onsubmit=e=>{
  e.preventDefault();
  const mode=form.elements.tourMode.value;
  if(mode==='off') {closePanel();endTour();}
  else if(mode==='flare') findFlares();
  else if(mode==='worlds') showWorlds();
  else visit({mode,year:$('lightYear').valueAsNumber,relation:form.elements.relation.value});
};
$('nextStar').onclick=()=>tour.mode==='flare'?showFlare((tour.index+1)%tour.events.length):visit(tour,true);
$('endTour').onclick=()=>endTour();
$('replayFlare').onclick=()=>{
  const event=tour.events[tour.index];
  playback(rate?0:1,rate?skyTime():event.start,false,null,true);
};
function tourMessage(text) {
  $('tourError').textContent=text;
  $('tourError').scrollIntoView({block:'nearest'});
}
function findFlares() {
  if(view.cleanSky) return tourMessage(t('Select Restore overlays in Layers first.'));
  if(!view.satellites) return tourMessage(t('Turn on Satellites in Layers first.'));
  if(!records.length) return tourMessage(orbitRequest?t('Loading orbits. Try again shortly.'):t('Orbit data unavailable.'));
  cancelScan();
  const job=flareJob=new Worker(new URL('./flare-worker.js',import.meta.url),{type:'module'});
  const key=siteKey(),walls=blocks;
  $('applyTour').disabled=true;
  tourMessage(t('Searching for possible reflections…'));
  job.onerror=()=>{
    if(job!==flareJob) return;
    cancelScan();tourMessage(t('Flare search failed.'));
  };
  job.onmessage=({data:{hours,events,error}})=>{
    if(job!==flareJob) return;
    if(key!==siteKey() || blocks!==walls) {
      cancelScan();tourMessage(t('Sky data changed. Search again.'));return;
    }
    if(error) return job.onerror();
    if(hours!==undefined) {
      $('tourError').textContent=t('Searching · ')+hours+t(' of 24 h');
      return;
    }
    cancelScan();
    if(!events?.length) return tourMessage(events?t('No clear reflection window found in the next 24 hours.'):t('No valid Starlink orbits for this time.'));
    stopMotion();leaveShared(false);
    const clock=tour?.clock || {rate,time:skyTime(),isLive,preview};
    tour={mode:'flare',seen:new Set(),color:'#ffca83',before:tour?.before || viewpoint(view),clock,events};
    closePanel();
    showFlare(0);
  };
  job.postMessage({time:skyTime(),site:{...siteFor(current),heights:view.heights},
    records:records.filter(r=>r.name.startsWith('STARLINK-')).map(({name,id,epoch,row})=>({name,id,epoch,row})),
    blocks:view.city?blocks.map(({id,inside,height,nearest,ring})=>({id,inside,height,nearest,ring})):[]});
}
function showFlare(index) {
  tour.index=index;
  tour.seen.add(index);
  const event=tour.events[index];
  const {at}=event.points.find(p=>p.time===event.peak);
  $('tourName').textContent=event.name;
  $('tourCount').textContent=tour.seen.size+'/'+tour.events.length+' · ≈ '+new Date(event.peak).toLocaleDateString(locale,{day:'numeric',month:'short'});
  $('nextStar').disabled=tour.events.length<2;
  activateTour();
  playback(0,event.peak,false,null,true);
  const project=camera({az:at[0],alt:at[1],fov:90},2,2);
  let extent=.035;
  for(const p of event.points) if(p.time>=event.start && p.time<=event.end) {
    const [x,y]=project(...p.at);
    extent=Math.max(extent,Math.abs(x-1),Math.abs(y-1)*innerWidth/innerHeight);
  }
  fly({az:at[0],alt:at[1],autoAlt:false,windowMode:false,fov:clamp(2*Math.atan(extent*1.9)*180/Math.PI,5,80)});
}
function activateTour() {
  $('night').style.setProperty('--accent',tour.color);
  $('discover').setAttribute('aria-pressed','true');
  $('replayFlare').hidden=tour.mode!=='flare';
  $('nextStar').hidden=tour.mode==='worlds';
  $('nextStar').textContent=tour.mode==='flare'?t('Next →'):t('Next star →');
  $('tour').hidden=false;
  if(!panel.hidden) closePanel();
  wake();
}
function endTour(restore=true) {
  if(!tour) return;
  const {before,clock}=tour;
  tour=null;
  $('tour').hidden=true;
  $('discover').setAttribute('aria-pressed','false');
  $('lightYear').value='';
  if(clock) playback(clock.rate,clock.time,clock.isLive,clock.preview,true);
  if(restore) fly(before);
  else Object.assign(view,before);
}

function tourList(state,date,chart) {
  const up=zenith(Astronomy,view,date),light=atmosphere(view,chart);
  const clear=p=>{
    const at=chart.horizontal(p.v);
    return visibility(light,{...p,at})>=.01 && !obstruction(at,view.city?blocks:[],current);
  };
  if(state.catalog!==data) {
    state.order=orderStars(data[0],state.mode);
    state.catalog=data;
  }
  state.list=candidates(state.order,state,date,view,p=>view.fullSky || elevationSine(up,p.v)>=0,clear);
  state.ids=new Set(state.list.map(p=>p.seed));
  state.minute=Math.floor(+date/60000);
  return clear;
}
function tourStatus() {
  const count=tour.list.length;
  const seen=[...tour.seen].filter(id=>tour.ids.has(id)).length;
  $('tourCount').textContent=seen+'/'+count.toLocaleString(locale)+(tour.mode==='time' && !view.fullSky?t(' above horizon'):t(' stars'));
  $('nextStar').disabled=count<2 && (!count || tour.ids.has(tour.star.seed));
}
function visit(filter,advance=false) {
  const error=text=>{
    if(advance) {tourStatus();notice(text);setTimeout(()=>notice(''),3500);}
    else tourMessage(text);
  };
  if(view.cleanSky || !view.showStars) return error(view.cleanSky?t('Select Restore overlays in Layers first.'):t('Turn on Stars in Layers first.'));
  const date=new Date(tour?.clock?(tour.clock.isLive?Date.now():tour.clock.time):skyTime()),chart=sky(data,current,date);
  const state=advance?tour:{...filter,...tours[filter.mode],seen:new Set()};
  const clear=tourList(state,date,chart);
  const target=nextStar(state.list,state.star,clear);
  if(!target) return error(t('No clear match in this sky. Try another year, time or star setting.'));
  if(advance && target.seed===state.star.seed) return error(t('No other clear match right now.'));
  stopMotion();
  leaveShared(false);
  if(tour?.clock) endTour(false);
  state.before=tour?.before || viewpoint(view);
  state.star=target;
  state.seen.add(target.seed);
  tour=state;
  $('tourName').textContent=tour.mode==='time'?t(tour.relation)+' '+tour.year:t(tour.name);
  tourStatus();
  activateTour();
  const [az,alt]=chart.horizontal(target.v);
  fly({az,alt:Math.min(89.99,alt),autoAlt:false,windowMode:false,fov:clamp(current.fov,24,52)},target);
  wake();
}

function tourScene(scene,date,chart) {
  if(!tour) return;
  if(tour.mode==='worlds') {
    $('tour').hidden=scene.cleanSky;
    if(scene.cleanSky) return;
    Object.assign(scene,{worlds:visibleHosts(worldCatalog,chart),showStars:false,planets:false,
      lines:'off',grid:false,galaxies:false,blackHoles:false,milkyWay:false,satellites:false});
    return;
  }
  if(tour.clock) {
    $('tour').hidden=scene.cleanSky || !scene.satellites;
    if(!$('tour').hidden) scene.flare={...tour.events[tour.index],now:+date};
    return;
  }
  if(scene.cleanSky || !scene.showStars) {
    $('tour').hidden=true;
    if(marked===tour.star) clearArrival();
    return;
  }
  if($('tour').hidden) $('tour').hidden=false;
  if(tour.minute!==Math.floor(+date/60000) || tour.catalog!==data) {
    tourList(tour,date,chart);
    tourStatus();
  }
  scene.tour=tour;
  scene.arriving=!arrival.hidden;
}

let shared;
const sharedDialog=$('sharedDialog');
function endIntro() {
  $('sharedMoment').hidden=true;
  if(shared) {shared.intro=false;clearTimeout(shared.timer);}
}
function leaveShared(restore=true) {
  choice=null;
  sharedTrigger(false);
  if(!shared) return;
  const {before}=shared;
  endIntro();
  shared=null;
  $('sharedSky').setAttribute('aria-pressed','false');
  $('otherSkyCode').value='';
  for(const id of ['ourName','ourDistance','ourTime','ourCount','momentStar','momentText']) $(id).textContent='';
  if(restore) fly(before);
  else Object.assign(view,before);
}
function sharedSelection(other) {
  const date=new Date(skyTime()),chart=sky(data,current,date);
  const local=zenith(Astronomy,view,date),remote=zenith(Astronomy,other,date);
  const light=atmosphere(view,chart);
  const {best,count}=commonStars(data[0],local,remote,view,star=>{
    const at=chart.horizontal(star.v);
    return visibility(light,{...star,at})>=.01 && !obstruction(at,view.city?blocks:[],current);
  });
  return {best,count,date,chart};
}
function distanceText(other) {
  const km=distanceKm(readCode(skyCode(view)),other);
  return km<1?t('In the same area'):t('About ')+Math.round(km).toLocaleString(locale)+t(' km apart');
}
const sharedModes=$('sharedModes');
function sharedTrigger(connected) {
  const button=$('sharedSky');
  button.setAttribute('aria-controls',connected?'panel':'sharedDialog');
  if(connected) button.removeAttribute('aria-haspopup');
  else button.setAttribute('aria-haspopup','dialog');
}
let windowSearch,choice;
function cancelWindowSearch() {
  windowSearch?.abort();
  windowSearch=null;
  $('applyShared').disabled=false;
}
function homeCode() {
  const aspect=view.home.aspect;
  return windowCode(view,framing({...view,...view.home},aspect,1),aspect);
}
function windowsNow(local,other,date) {
  return windowStars(data[0],windowMatch(Astronomy,local,other,date),view);
}
async function compareWindows(other) {
  cancelWindowSearch();
  const error=$('sharedMenuError');
  if(view.cleanSky || !view.showStars) {
    error.textContent=view.cleanSky?t('Restore overlays in Layers first.'):t('Turn on Stars in Layers first.');
    return;
  }
  const local=readWindow(homeCode()),date=new Date(skyTime());
  const {best,count}=windowsNow(local,other,date);
  if(!best) {
    const job=windowSearch=new AbortController();
    $('applyShared').disabled=true;
    error.textContent=t('No stars in both views now. Checking the next 24 hours…');
    const next=await nextWindow(Astronomy,data[0],local,other,date,view,job.signal);
    if(job.signal.aborted) return;
    cancelWindowSearch();
    error.textContent=next?t('Next match at a 5-minute sample: ')+next.best.name+' · '+dateLabel.format(next.time)+' '+hour(next.time)+t(' (local time).'):
      t('No match in the next 24 hours at 5-minute intervals. Try Our sky.');
    return;
  }
  stopMotion();
  endTour(false);
  const before=shared?.before || viewpoint(view);
  shared={other,local,before,mode:'windows',star:best};
  $('sharedSky').setAttribute('aria-pressed','true');
  closePanel();
  fly(viewpoint(view.home));
  $('momentStar').textContent=best.name;
  $('momentText').textContent=windowCount(count)+'\n'+t('Brightest in both saved views');
  $('sharedMoment').style.opacity=1;
  $('sharedMoment').hidden=false;
  shared.timer=setTimeout(endIntro,4000);
}
function windowCount(n) {
  if(view.language==='ru') return t('Catalog stars in both views')+': '+n.toLocaleString(locale);
  return n.toLocaleString(locale)+' catalog '+(n===1?'star':'stars')+' in both views';
}
function sharedSummary() {
  const {other,star,mode}=shared;
  if(mode==='windows') {
    const {best,count}=windowsNow(shared.local,other,new Date(skyTime()));
    $('ourName').textContent=best?.name || t('No shared stars now');
    $('ourDistance').textContent=distanceText(other);
    $('ourTime').textContent=best?t('Brightest in both views'):'';
    $('ourCount').textContent=windowCount(count);
    return;
  }
  const {count,date}=sharedSelection(other);
  const minutes=remainingMinutes(Astronomy,view,other,star.v,date);
  const span=minutes===Infinity?t('at least 24 h'):t('about ')+(minutes>=60?Math.floor(minutes/60)+' '+t('h')+' ':'')+(minutes%60?minutes%60+' '+t('min'):'');
  $('ourName').textContent=star.name;
  $('ourDistance').textContent=distanceText(other);
  $('ourTime').textContent=minutes?t('Above both horizons for ')+span:t('No longer above both horizons');
  $('ourCount').textContent=count.toLocaleString(locale)+t(' catalog stars above both horizons');
}
function sharedOptions() {
  const other=choice || shared.other;
  $('ourDistance').textContent=distanceText(other);
  $('ourWindows').parentElement.hidden=!other.vertical;
  $('ourWindows').disabled=!other.vertical;
  sharedModes.elements.sharedMode.value=choice?'star':shared.mode;
  $('sharedSummary').hidden=!!choice;
  if(!choice) sharedSummary();
  $('sharedMenuError').textContent='';
  return sharedModes.querySelector(':checked');
}
function exchangeCode() {
  if(!panel.hidden) closePanel();
  $('sharedError').textContent='';
  $('mySkyCode').value=homeCode();
  sharedDialog.showModal();
  if(matchMedia('(pointer: fine)').matches) $('otherSkyCode').focus();
  else $('closeShared').focus();
}
$('closeShared').onclick=()=>sharedDialog.close();
sharedDialog.onclose=()=>{$('otherSkyCode').value='';wake();};
$('copySky').onclick=async()=>{
  const field=$('mySkyCode');
  try {
    await navigator.clipboard.writeText(field.value);
    $('sharedError').textContent=t('Code copied.');
  } catch {
    field.focus();field.select();
    $('sharedError').textContent=t('Select Copy on your device.');
  }
};
$('otherSkyCode').oninput=()=>{$('sharedError').textContent='';};
function meet(other,mode) {
  const error=$('sharedMenuError');
  if(!view.showStars || view.cleanSky) {
    error.textContent=view.cleanSky?t('Select Restore overlays in Layers first.'):t('Turn on Stars in Layers first.');
    return;
  }
  const {best,count,chart}=sharedSelection(other);
  if(!best) {
    error.textContent=count?t('No clear shared star above 10° with these settings. Try another time or sky style.'):t('No stars above both horizons with these settings.');
    return;
  }
  stopMotion();
  endTour(false);
  shared={other,star:best,before:shared?.before || viewpoint(view),mode,start:performance.now(),intro:mode==='star'};
  $('sharedSky').setAttribute('aria-pressed','true');
  closePanel();
  if(mode==='sky') {
    pending=true;
    return;
  }
  const [az,alt]=chart.horizontal(best.v);
  $('momentStar').textContent=best.name;
  $('momentText').textContent=t('Above both horizons')+'\n'+distanceText(other);
  fly({az,alt:Math.min(89.99,alt),autoAlt:false,windowMode:false,fov:clamp(current.fov,28,58)});
  if(flight) {flight.start+=400;flight.duration=2350;}
}
$('sharedForm').onsubmit=e=>{
  e.preventDefault();
  const code=$('otherSkyCode').value;
  const other=readWindow(code) || readCode(code);
  if(!other) {$('sharedError').textContent=t('Check the code and try again.');return;}
  choice=other;
  sharedTrigger(true);
  sharedDialog.close();
  openPanel($('sharedSky'));
};
sharedModes.oninput=()=>{
  cancelWindowSearch();
  $('sharedMenuError').textContent='';
};
sharedModes.onsubmit=e=>{
  e.preventDefault();
  if(windowSearch) return;
  const mode=sharedModes.elements.sharedMode.value;
  const other=choice || shared.other;
  if(!choice && shared.mode===mode) {closePanel();return;}
  if(mode==='windows') compareWindows(other);
  else if(mode==='sky' && !choice) {
    endIntro();shared.mode='sky';closePanel();pending=true;
  } else meet(other,mode);
};
$('changeCode').onclick=exchangeCode;
$('leaveShared').onclick=()=>{closePanel();leaveShared();};
function resetSharedDraft() {
  cancelWindowSearch();
  if(shared) choice=null;
}
function sharedScene(scene,date,chart) {
  if(!shared) return;
  if(scene.cleanSky || !scene.showStars) endIntro();
  // Keep the surroundings and all saved layer choices intact.
  Object.assign(scene,{planets:false,deepSpace:false,blackHoles:false,galaxies:false,
    satellites:false,grid:false,lines:'off',milkyWay:false,cityInfo:false});
  if(shared.mode==='windows') {
    scene.shared={mode:'windows',match:windowMatch(Astronomy,shared.local,shared.other,date),strength:1};
    return;
  }
  const now=performance.now(),elapsed=now-shared.start;
  const reduced=reducedMotion.matches;
  const intro=shared.intro && !reduced;
  const up=zenith(Astronomy,shared.other,date);
  const at=chart.horizontal(shared.star.v);
  const common=elevationSine(up,shared.star.v)>=0 && at[1]>=0;
  const mode=common?shared.mode:'sky';
  if(shared.intro && common && rate>1) {
    // At fast playback the sky can move several degrees during the opening shot.
    if(flight) {
      flight.to.az=flight.destination.az=at[0];
      flight.to.alt=flight.destination.alt=Math.min(89.99,at[1]);
    } else {
      scene.az=current.az=view.az=at[0];
      scene.alt=current.alt=view.alt=Math.min(89.99,at[1]);
      heading();
    }
  }
  scene.shared={up,mode,seed:shared.star.seed,
    strength:intro?clamp((elapsed-1250)/1600,0,1):1,
    ring:intro?clamp((elapsed-2750)/1500,0,1):0,
    pulse:reduced?1:.86+.14*Math.sin(elapsed/780)};
  if(!shared.intro) return;
  const show=reduced?0:2800;
  const moment=$('sharedMoment');
  moment.hidden=elapsed<show || !common || !!obstruction(at,scene.city?blocks:[],scene);
  moment.style.opacity=reduced?1:Math.min(clamp((elapsed-show)/500,0,1),clamp((5800-elapsed)/800,0,1));
  if(elapsed>(reduced?3200:5800)) {endIntro();wake();}
  else if(!reduced) pending=true;
  else if(!shared.timer) shared.timer=setTimeout(()=>{endIntro();wake();},3200);
}
let hoverOrbit,hintStar,hintKey,hint,hintMove,hintFade,movingName;
function tooltip(redraw=false) {
  const tip=$('tip'), building=!shared && pointer && draw.buildingAt(...pointer);
  const item=building?{x:pointer[0],y:pointer[1],name:houseName(building),info:info(building)}:pointer && draw.nearest(...pointer);
  const drift=redraw && pointer && !tracking && !drag && !view.cleanSky && trajectory.drifted(item);
  if(drift && !movingName) {
    movingName=true;pending=true;
    if(!tip.hidden && !reducedMotion.matches) {
      const fade=hintFade=tip.animate([{opacity:1},{opacity:0}],{duration:160,easing:'ease-out'});
      hintFade.onfinish=()=>{
        if(hintFade===fade) {tip.hidden=true;hintFade=null;pending=true;}
      };
    }
  } else if(!drift && hintFade) {
    hintFade.cancel();hintFade=null;
  }
  const hidden=!!drift || !item || !view.info || !(building?view.cityInfo:item.trail?view.satInfo:view.skyInfo);
  tip.hidden=hidden && !hintFade;
  if(!$('detail').open) {
    selectFigure(view.cleanSky || drift?null:item?.figure,!!pointer && !item && !view.cleanSky);
  }
  if(drift) hint=null;
  else if(trajectory.point(!view.cleanSky && !drag && !hidden?item:null,performance.now())) {
    hintMove?.cancel();
    hint=null;pending=true;
  }
  const orbit=!hidden && item.trail?item.id:null;
  if(hoverOrbit!==orbit) {hoverOrbit=orbit;pending=true;}
  const halo=$('halo');halo.hidden=hidden || !!building;
  halo.classList.toggle('hole',item?.layer==='blackHoles');
  const star=hidden?null:item.seed;
  if(star!==hintStar) {
    hintStar=star;
    tip.classList.toggle('star',!!star);
    if(star) for(const animation of tip.getAnimations()) animation.currentTime=0;
  }
  if(hidden) {hintKey=null;return;}
  movingName=false;
  halo.style.left=item.x+'px';halo.style.top=item.y+'px';
  const [az,el]=item.at || [];
  const science=view.mode==='science';
  const scienceStar=science && item.seed;
  const date=new Date(skyTime());
  const common=shared && item.seed && (shared.mode==='windows'?t('In both views'):t('Above both horizons'));
  const key=[common,item.name,item.seed,item.id,building?.id,item.info,view.cleanSky,science,az?.toFixed(1),el?.toFixed(1),
    item.body && Math.round(item.distance),item.body && Math.round(item.phase*100),date.getUTCFullYear()].join('|');
  if(key!==hintKey) {
    hintKey=key;
    if(item.deep) {
      const position=Math.abs(el).toFixed(1)+'° '+t(el<0?'below the horizon':'above the horizon')+' · '+t('Az')+' '+az.toFixed(1)+'°';
      tip.replaceChildren(deepPortrait(item,true),element('small',position));
      if(Number.isFinite(item.significance))tip.append(element('small',t('Gamma-ray significance · ')+item.significance+' σ'));
    } else if(item.planets) {
      illustrate(tip,item,date,true);
      tip.append(element('small',item.ly+t(' light-years')),element('small',item.planets.map(p=>p.name).join(' · ')));
    } else if(view.cleanSky) tip.textContent=[displayName(item),t(item.figure)].filter(Boolean).join(' · ');
    else {
      illustrate(tip,building?{...item,...facade(building)}:item,date,true);
      const text=[common,scienceStar && item.name!==`HIP ${item.seed}` && `HIP ${item.seed}`,t(item.figure),
        scienceStar && item.spectrum,scienceStar && Number.isFinite(item.bv) && `B−V ${item.bv.toFixed(3)}`,
        item.layer==='blackHoles' && (item.massText || t('Mass unavailable')),
        item.ly && `${item.ly} ${t('light-years')}`,item.mag!==undefined && `${t('Magnitude')} ${item.mag.toFixed(2)}${item.band?' '+item.band:''}`,
        science && !building && `${t('Az')} ${az.toFixed(1)}° · ${t('Alt')} ${el.toFixed(1)}°`,t(item.info)].filter(Boolean).join(' · ');
      if(text) tip.append(element('small',text));
    }
  }
  const width=tip.offsetWidth,height=tip.offsetHeight;
  const box=trajectory.hovering()?hint?.box:null;
  const left=box?.left ?? clamp(item.x-width/2,6,innerWidth-width-6);
  const above=item.y-height-16;
  const top=box?.top ?? (above>=6?above:clamp(item.y+16,6,innerHeight-height-6));
  if(box && box.side!==hint.side && !reducedMotion.matches) {
    const dx=parseFloat(tip.style.left)-left,dy=parseFloat(tip.style.top)-top;
    if(Math.hypot(dx,dy)>1) {
      hintMove?.cancel();
      hintMove=tip.animate([{translate:dx+'px '+dy+'px'},{translate:'0px 0px'}],{duration:180,easing:'ease-out'});
    }
  }
  tip.style.left=left+'px';
  tip.style.top=top+'px';
  if(trajectory.hovering()) hint={x:item.x,y:item.y,width,height,w:innerWidth,h:innerHeight,side:box?.side,box};
}
const dock=document.querySelector('nav.bar');
const plan=$('viewPlan').getContext('2d');
function positionPlan() {
  const box=dock.getBoundingClientRect();
  plan.canvas.style.bottom=box.left>=102?box.height/2-48+'px':'';
}
new ResizeObserver(positionPlan).observe(dock);
function paint() {
  if(!(data || previewSky) || !current || $('night').hidden || document.hidden) return;
  if(tour?.clock && rate && skyTime()>=tour.events[tour.index].end) {
    playback(0,tour.events[tour.index].end,false,null,true);return;
  }
  if(preview && skyTime()>=preview.end) {playback(0,+preview.end);return;}
  const date=new Date(skyTime());
  const chart=sky(data || previewSky,current,date);
  let tracked;
  if(tracking) {
    const item=locate(tracking,chart,date),blocked=reason(item,chart);
    if(blocked) {
      stopMotion();notice(blocked);setTimeout(()=>notice(''),3500);
    } else {
      tracked=item;
      current.az=item.at[0];current.alt=Math.min(89.99,item.at[1]);heading();
    }
  }
  if(marked) positionArrival(chart,date,tracked);
  const scene=presentation(current);scene.surfaces=surfaces;
  if(scene.lines!=='off') scene.focus=focusFigure || (tracking?.members?tracking.name:null);
  if(!panel.hidden && !$('site').hidden && (flight || tracking)) updateViewPreview();
  blendFigures(scene);
  sharedScene(scene,date,chart);
  tourScene(scene,date,chart);
  if(scene.deepSpace) scene.deepRows=deep.active(scene);
  draw.plan(plan,scene,ownBlocks);
  draw.background(scene,chart,scene.city?blocks:scene.own?ownBlocks:null,rate===0?0:performance.now()/1000);
  scene.hoverOrbit=pointer && scene.info && scene.satInfo?hoverOrbit:null;
  const snapshot=satelliteFrame(scene,date);
  let sats=snapshot?.move?.(+date-snapshot.time) ?? snapshot?.sats ?? [];
  if(tracked?.id && !scene.worlds && !scene.shared) {
    scene.tracked=tracked.id;
    const previous=sats.find(p=>p.id===tracked.id);
    tracked.trail=previous?.trail || [];
    sats=[tracked,...sats.filter(p=>p.id!==tracked.id)];
  }
  const focus=trajectory.update(performance.now(),tracked,scene.cleanSky || !!scene.worlds,reducedMotion.matches);
  if(focus.animating) pending=true;
  const target=scene.shared?null:focus.item;
  if(!target || tracking || scene.cleanSky) movingName=false;
  const arc=pathCache.get(target?.trail && (!worker || !scene.satellites)?null:target,
    scene,+date,orbitRevision,message=>worker.postMessage({...message,site:siteFor(scene)}));
  if(arc && focus.alpha && (!scene.flare || arc.id!==scene.flare.id)) {
    scene.arc={...arc,fullSky:scene.fullSky,alpha:focus.alpha,subject:movingName?target:null};
    scene.captions=[];
    if(hint && !focus.leaving) scene.arc.hint=hint;
    else if(!$('tip').hidden) scene.captions.push($('tip').getBoundingClientRect());
    if(!arrival.hidden) scene.captions.push(arrival.firstElementChild.getBoundingClientRect());
  }
  if(hint) hint.box=null;
  scene.satelliteHighlight=highlightAlpha;
  if(measure.active && !scene.cleanSky) {
    scene.ruler=measure.frame(scene,+date,orbitRevision,message=>worker?.postMessage({...message,site:siteFor(scene)}));
  }
  const count=draw.frame(scene,sats);
  if(scene.ruler) {
    const {title,text}=scene.ruler;
    if($('rulerNames').textContent!==title) $('rulerNames').textContent=title;
    if($('rulerValues').textContent!==text) $('rulerValues').textContent=text;
    $('ruler').hidden=false;
  } else if(!$('ruler').hidden) $('ruler').hidden=true;
  $('skyLoading').hidden=true;
  if(!data) return;
  tooltip(true);
  if(scene.worlds) {
    const status=scene.worldCount+t(' in view · ')+scene.worlds.length+(scene.fullSky?t(' total'):t(' above horizon'));
    if($('tourCount').textContent!==status) $('tourCount').textContent=status;
  }
  $('status').textContent=!view.satellites?t('Satellites hidden'):orbitRequest && !records.length?t('Loading orbits…'):orbitError && !snapshot?t('Orbit update failed.'):
    !snapshot?t('Calculating orbits…'):!snapshot.valid?t('No valid orbits within 72 hours.'):
    `${orbitError?t('Refresh failed. Using previous data. '):''}CelesTrak${records.length<10000?' · '+t('Partial catalog'):''} · ${snapshot.valid} ${t('valid orbits')} · ${sats.length}${scene.fullSky?'':' '+t('above the horizon')} ${t('after filters')} · ${count} ${t('in view')}`;
  showTime(date);
}
const cleanHints=document.querySelectorAll('.cleanHint,#restoreHint');
const layerInputs=document.querySelectorAll('#layerList [data-layer]');
const deepKeys=['galaxies','blackHoles',...Object.keys(categories)];
function deepStatus(node) {
  const status=node.dataset.status;
  node.textContent=status.endsWith(' sources')?status.split(' ')[0]+' '+t('sources'):t(status);
}
const deep=deepCatalogs((key,status)=>{
  const node=$(key+'State');
  node.dataset.status=status;
  deepStatus(node);
  pending=true;
});
for(const [key,[,color,path]] of Object.entries(categories)) {
  const icon=$(key+'State').closest('label').querySelector('path');
  icon.setAttribute('d',path);icon.setAttribute('stroke',color);
}
$('deepToggle').onclick=()=>{
  const options=$('deepOptions');
  options.hidden=!options.hidden;
  $('deepToggle').setAttribute('aria-expanded',!options.hidden);
};
function syncLayers() {
  const count=deepKeys.filter(key=>view[key]).length;
  $('deepCount').textContent=count?count+t(' selected'):'';
  $('deepOptions').style.opacity=view.deepSpace && !view.cleanSky?'1':'.7';
  const visible=view.cleanSky?presentation(view):view;
  for(const input of layerInputs) {
    const key=input.dataset.layer;
    input.checked=key==='lines'?visible.lines==='always':visible[key];
    if(key==='city' || key==='ground') input.checked=$(key).checked;
    if(deepKeys.includes(key)) input.checked=view[key];
    input.disabled=$(key)?.disabled ?? false;
  }
  // Keep the switch in place. Map options shows the full message.
  $('cityState').textContent=cityLoading?t('Loading…'):cityError?(blocks.length?t('Using saved buildings'):t('No building data')):'';
  $('groundState').textContent=groundLoading?t('Loading…'):groundError?(surfaces.length?t('Using saved map'):t('No ground data')):'';
  $('layerPrivacy').hidden=view.fullSky || !!(blocks.length && surfaces.length);
  $('lineState').textContent={always:t('Always'),hover:t('On hover'),off:t('Off')}[visible.lines];
}
function sync() {
  if(tour) tour.minute=null;
  deep.load(presentation(view));
  if(!flight) current=framing(view,innerWidth,innerHeight);
  $('mapLayers').inert=view.fullSky;
  $('city').disabled=$('ground').disabled=view.fullSky;
  $('tilt').min=view.fullSky?-90:-85;
  $('tilt').max=view.fullSky?90:89.99;
  $('groundOptions').inert=!view.ground || !surfaces.length;
  $('streetLights').disabled=!view.roads;
  $('showRoad').textContent=surfaces.length?t('Show nearest road'):t('Load and show roads');
  $('fetchGround').textContent=surfaces.length?t('Update ground map'):t('Load ground map');
  $('credit').hidden=!ownBlocks.length && (view.fullSky || !(view.ground && surfaces.length || view.city && blocks.length));
  $('ownStatus').hidden=!view.own;
  $('ownStatus').textContent=ownBlocks.length?t('The teal outline marks your building. The plan stays with the controls.'):
    blocks.length?t('Your point lies outside all known outlines. Check the map.'):t('Load buildings for this location.');
  $('info').checked=view.info;
  $('infoGroups').inert=!view.info;
  for(const key of ['city','sky','sat']) $(key+'Fields').inert=!view[key+'Info'];
  $('annotations').inert=!view.city || !blocks.length;
  $('satOptions').inert=!view.satellites;
  $('mistOptions').inert=!view.haze;
  $('dynamic').disabled=view.skyMode==='night';
  $('sunGlow').disabled=!view.dynamic || view.skyMode==='night';
  $('extinction').disabled=!view.dynamic || view.skyMode!=='natural';
  $('effectOptions').inert=!view.effects;
  $('strength').textContent=view.twinkle+'%';
  $('holeOptions').inert=!view.blackHoles;
  $('starOptions').inert=!view.showStars;
  $('starNames').disabled=!view.showStars;
  $('limit').disabled=!view.showStars || view.fullCatalog;
  $('fullCatalog').disabled=!view.showStars;
  $('bodyNames').disabled=!view.planets;
  $('constellationNames').disabled=view.lines==='off';
  $('cutoff').inert=view.fullCatalog;
  updateViewPreview();
  $('eye').textContent=current.eye+' '+t('m');
  $('inspect').disabled=!blocks.length;
  if(document.activeElement!==$('eyeHeight')) $('eyeHeight').value=view.eyeHeight || '';
  $('fetchCity').textContent=blocks.length?t('Check building data'):t('Load buildings');
  for(const key of controls) {
    if(typeof view[key]==='boolean') $(key).checked=view[key];else if(key!=='floor' || document.activeElement!==$('floor')) $(key).value=view[key];
  }
  $('ground').checked=view.ground && (groundLoading || surfaces.length>0);
  $('city').checked=view.city && (cityLoading || blocks.length>0);
  $('roads').checked=view.ground && view.roads && (groundLoading || surfaces.some(s=>s.layer==='roads'));
  $('area').hidden=!!cityError;
  $('groundStatus').hidden=!!groundError;
  $('mapStatus').textContent=[t(cityError),t(groundError),
    view.ground && view.roads && surfaces.length && !$('roads').checked?t('No roads in this area.'):''].filter(Boolean).join(' ');
  for(const key of ['litOnly','trails']) $(key).disabled=!view.satellites;
  const science=view.mode==='science' && !view.cleanSky;
  $('night').classList.toggle('science',science);
  $('mode').setAttribute('aria-pressed',science);
  $('scienceMode').checked=science;
  $('massField').hidden=!data?.blackHoles.length;
  $('massLabel').checked=view.holeLabels;
  const names=nameKeys.filter(key=>view[key]).length;
  $('skyNames').checked=names>0;
  $('skyNames').indeterminate=names>0 && names<nameKeys.length;
  $('cleanSky').textContent=view.cleanSky?t('Restore overlays'):t('Clean sky');
  $('cleanSky').title=view.cleanSky?t('Restore saved layers'):t('Hide overlays without changing saved layers');
  $('cleanSky').setAttribute('aria-pressed',view.cleanSky);
  for(const hint of cleanHints) hint.hidden=!view.cleanSky;
  if(!panel.hidden && !$('layerList').hidden) syncLayers();
  $('magnitude').textContent=view.limit+'ᵐ';
  heading();paint();wake();
}
function updateViewPreview() {
  const {az,alt,fov}=current;
  $('zoom').value=zoomLevel(fov);
  $('zoom').setAttribute('aria-valuetext',fov.toFixed(1)+t(' degrees wide'));
  if($('site').hidden || panel.hidden) return;
  const half=fov*Math.PI/360,x=42*Math.sin(half),y=-42*Math.cos(half);
  $('viewSector').setAttribute('d',`M0 0L${-x} ${y}A42 42 0 0 1 ${x} ${y}Z`);
  $('viewBearing').setAttribute('transform',`rotate(${az})`);
  $('viewAngle').textContent=fov.toFixed(1)+'°';
  const angle=Math.round(az)%360;
  $('viewDirection').textContent=`${angle}°`;
  $('bearing').setAttribute('aria-valuenow',angle);
  $('bearing').setAttribute('aria-valuetext',angle+t(' degrees'));
  $('tilt').value=alt;
  // Shared Home codes support tilts down to −85°.
  $('saveView').disabled=alt< -85;
  $('saveView').title=alt< -85?t('Tilt up to −85° to save Home.'):'';
  $('tiltValue').textContent=alt.toFixed(1)+'°';
  $('tilt').setAttribute('aria-valuetext',alt.toFixed(1)+t(' degrees'));
}
function heading() {
  const dir=[t('N'),t('NE'),t('E'),t('SE'),t('S'),t('SW'),t('W'),t('NW')][Math.round(current.az/45)%8];
  $('heading').textContent=view.mode==='science' && !view.cleanSky?`${dir} ${Math.round(current.az)%360}° · ${t('Tilt')} ${Math.round(current.alt)}° · ${t('Width')} ${Math.round(current.fov)}°`:dir;
}
for(const key of controls) $(key).oninput=e=>{
  if(key==='floor' && !e.target.validity.valid) return;
  if(key==='floor') view.eyeHeight=0;
  view[key]=e.target.tagName==='SELECT' && key!=='holeMinimum'?e.target.value:e.target.type==='checkbox'?e.target.checked:+e.target.value;
  applyControl(key);
};
for(const input of layerInputs) input.oninput=()=>{
  const key=input.dataset.layer;
  view[key]=key==='lines'?(input.checked?'always':'hover'):input.checked;
  applyControl(key);
};
function applyControl(key) {
  if(key==='fullSky') {
    if(flight) stopMotion();
    if(!view.fullSky) {
      for(const frame of [view,tour?.before,shared?.before]) {
        if(frame) frame.alt=clamp(frame.alt,-85,89.99);
      }
    }
    changePresentation({fullSky:view.fullSky});
    return;
  }
  if(key==='deepSpace' && view.deepSpace && !deepKeys.some(k=>view[k])) {
    for(const k of deepKeys) view[k]=k!=='blackHoles' || !!data?.blackHoles.length;
  }
  if(deepKeys.includes(key)) view.deepSpace=view[key] || (view.deepSpace && deepKeys.some(k=>view[k]));
  if((key==='deepSpace' || deepKeys.includes(key)) && view[key]) view.cleanSky=false;
  if(tour?.clock && key==='satellites' && !view.satellites) endTour();
  if(pages && key==='satellites') refresh();
  if(view.cleanSky && (key==='lines'?view.lines!=='off':['grid','own','galaxies','blackHoles','tails','trails'].includes(key) && view[key])) view.cleanSky=false;
  if(key==='roads' && view.roads) view.ground=true;
  persist();
  if(key==='city' && view.city && !blocks.length && !cityLoading) {city(true);return;}
  if((key==='roads' || key==='ground') && view[key] && !surfaces.length && !groundLoading) {loadGround(true);return;}
  sync();
}
$('eyeHeight').onchange=()=>{
  const field=$('eyeHeight');
  if(field.validity.valid) {view.eyeHeight=Number(field.value);persist();sync();}
  else field.value=view.eyeHeight || '';
};
$('info').onclick=()=>{view.info=!view.info;persist();sync();};
let fade;
function changePresentation(changes) {
  pointer=null;tooltip();endIntro();
  fade?.remove();
  // Capture once per switch. The live sky keeps its own clock and camera.
  if(!reducedMotion.matches) {
    const snapshot=canvas.cloneNode();
    snapshot.removeAttribute('id');
    snapshot.setAttribute('aria-hidden','true');
    snapshot.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    snapshot.getContext('2d').drawImage(canvas,0,0);
    canvas.after(snapshot);fade=snapshot;
    snapshot.animate([{opacity:1},{opacity:0}],{duration:180,easing:'ease-out'}).onfinish=()=>{
      snapshot.remove();
      if(fade===snapshot) fade=null;
    };
  }
  Object.assign(view,changes);
  persist();sync();
}
$('scienceMode').oninput=e=>changePresentation({mode:e.target.checked?'science':'explore',cleanSky:false});
$('skyNames').oninput=e=>{
  for(const key of nameKeys) view[key]=e.target.checked;
  persist();sync();
};
$('massLabel').oninput=e=>{view.holeLabels=e.target.checked;persist();sync();};
$('cleanSky').onclick=()=>changePresentation({cleanSky:!view.cleanSky});
$('inspect').onclick=()=>map(true);
$('floor').onchange=()=>{$('floor').value=view.floor;};
const panel=$('panel'),panelButtons=[$('clock'),$('layers'),$('skyLayers'),$('mode'),$('discover'),$('sharedSky')];
let opener,topic,menuScroll=0;
function showPanel(entry) {
  compact(false);
  cancelScan();
  let id=entry?.dataset.topic,title=t('Settings'),focus=topic || $('toggle-stars');
  if(entry===$('clock')) {
    id='hours';title=t('Time');focus=$('close');
  } else if(entry===$('sharedSky')) {
    id='sharedResult';title=t('Shared Sky');focus=sharedOptions();
  } else if(entry===$('discover')) {
    id='discoverMenu';title=t('Discover');focus=discoverOptions();
  } else if(entry===$('mode')) {
    id='information';title=t('Science and labels');focus=$('scienceMode');
  } else if(entry===$('skyLayers')) {
    id='layerList';title=t('Layers');focus=layerInputs[0];
    syncLayers();
  } else if(entry) {
    title=entry.querySelector('span').firstChild.textContent;
    focus=$('back');
  }
  for(const section of panel.querySelectorAll('section')) section.hidden=section.id!==id;
  $('menu').hidden=!!id;
  $('cleanSky').hidden=id!=='layerList';
  $('about').hidden=!!id;
  $('back').hidden=!entry?.dataset.topic;
  $('panelTitle').textContent=title;
  if(id==='site') {
    $('homeStatus').textContent='';
    updateViewPreview();
  }
  if(id==='hours') {clockKey=null;eventKey=null;showTime(new Date(skyTime()));}
  panel.scrollTop=id?0:menuScroll;
  focus.focus({preventScroll:true});
  if(!id && topic) focus.scrollIntoView({block:'nearest'});
}
function openPanel(button) {
  if(!panel.hidden && opener===button) {closePanel();return;}
  if(!panel.hidden && opener===$('sharedSky')) resetSharedDraft();
  if(button===$('sharedSky')) {
    pointer=null;tooltip();endIntro();
    if(!shared && !choice) {exchangeCode();return;}
  }
  opener=button;topic=null;menuScroll=0;
  pointer=null;tooltip();panel.hidden=false;
  for(const trigger of panelButtons) trigger.setAttribute('aria-expanded',trigger===button);
  showPanel(button===$('layers')?null:button);
  wake();
}
function closePanel() {
  compact(false);
  cancelScan();
  if(opener===$('sharedSky')) resetSharedDraft();
  panel.hidden=true;
  opener.setAttribute('aria-expanded',false);
  opener.focus({preventScroll:true});
  wake();
}
for(const button of document.querySelectorAll('[data-topic]')) button.onclick=()=>{
  topic=button;menuScroll=panel.scrollTop;showPanel(button);
};
$('back').onclick=()=>showPanel(null);
$('close').onclick=closePanel;
for(const button of panelButtons) button.onclick=()=>openPanel(button);
$('setPlace').onclick=()=>{closePanel();map();};
$('saveView').onclick=()=>{
  // Save the effective angles even when the initial window or a flight limits the view.
  view.home={...viewpoint({...current,windowMode:false,autoAlt:false}),aspect:innerWidth/innerHeight};
  current.home=view.home;
  pending=true;
  $('homeStatus').textContent=persist()?t('Home view saved.'):t('Home is available until you reload.');
};
$('restoreView').onclick=()=>{closePanel();$('home').click();};
$('liveTime').onclick=()=>$('now').click();
let highlightStart,highlightFrom=0,highlightAlpha=0;
window.onkeydown=e=>{
  if(document.querySelector('dialog[open]')) return;
  if(!$('setup').hidden) {
    if(e.key==='Escape' && view.lat!==null) ($('legend').hidden?$('cancel'):$('exitMap')).click();
    return;
  }
  if(e.code==='KeyS' && view.satellites && !e.repeat && !e.isComposing && !e.defaultPrevented &&
      !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey &&
      !e.target.isContentEditable && !e.target.matches('input,select,textarea')) {
    highlightStart=performance.now();
    highlightFrom=highlightAlpha;
  }
  if(e.key==='/' && !e.target.matches('input,select')) {e.preventDefault();$('find').click();return;}
  if(e.key==='Escape' && e.repeat) return;
  if(e.key==='Escape' && !panel.hidden) closePanel();
  else if(e.key==='Escape' && measure.active) $('clearRuler').click();
  else if(e.key==='Escape' && tour) endTour();
  else if(e.key==='Escape' && shared) leaveShared();
};
$('fullscreen').hidden=!document.fullscreenEnabled;
$('fullscreen').onclick=async()=>{
  try {if(document.fullscreenElement) await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
  catch {notice(t('Full screen is unavailable.'));}
};
const adjusting=()=>!panel.hidden && !$('site').hidden && panel.classList.contains('adjusting');
const canvas=$('sky');
let tapAction;
canvas.onclick=()=>{
  const action=tapAction;
  tapAction=null;
  action?.();
};
const fingers=new Map();
let pinch;
function endPointer(e) {
  fingers.delete(e.pointerId);
  if(pinch && fingers.size) return;
  if(!pinch && drag?.id!==e.pointerId) return;
  pinch=drag=null;persist();
}
canvas.onpointercancel=e=>{tapAction=null;endPointer(e);};
canvas.onpointerdown=e=>{
  tapAction=null;
  if(!panel.hidden && !adjusting()) {e.preventDefault();closePanel();return;}
  const waking=document.body.classList.contains('idle') && e.pointerType==='touch';
  canvas.setPointerCapture(e.pointerId);
  if(e.pointerType==='touch') {
    fingers.set(e.pointerId,e);
    if(fingers.size>1) {
      if(!pinch) {
        stopMotion();
        const [a,b]=fingers.values();
        pinch={start:current,x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,
          span:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))};
        drag=pointer=null;tooltip();
      }
      return;
    }
  }
  if(waking) {wake();return;}
  stopMotion();
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,az:view.az,alt:current.alt};
  pointer=e.pointerType==='touch'?null:[drag.x,drag.y];tooltip();wake();
};
canvas.onpointermove=e=>{
  if(adjusting() && (drag || pinch)) requestAnimationFrame(updateViewPreview);
  if(fingers.has(e.pointerId)) fingers.set(e.pointerId,e);
  if(pinch) {
    if(fingers.size!==2) return;
    const [a,b]=fingers.values();
    const span=Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
    const {start,x,y}=pinch;
    const fov=clamp(360/Math.PI*Math.atan(Math.tan(start.fov*Math.PI/360)*pinch.span/span),Math.min(5,start.fov),125);
    Object.assign(view,zoomAt(start,fov,x,y,innerWidth,innerHeight),{autoAlt:false,windowMode:false});
    pending=true;wake();return;
  }
  if(drag && drag.id!==e.pointerId) return;
  if(!drag && (!$('panel').hidden || e.pointerType==='touch')) return;
  if(!drag) {pointer=[e.clientX,e.clientY];tooltip();return;}
  const d=current.fov/innerWidth;
  view.az=wrap(drag.az+(drag.x-e.clientX)*d);
  if(Math.abs(e.clientY-drag.y)>3 || !view.autoAlt) {
    view.autoAlt=false;
    view.alt=clamp(Math.round(drag.alt+(e.clientY-drag.y)*d),view.fullSky?-90:-85,view.fullSky?90:85);
  }
  pointer=null;pending=true;
};
canvas.onpointerup=e=>{
  if(adjusting() || !drag || drag.id!==e.pointerId || Math.hypot(drag.x-e.clientX,drag.y-e.clientY)>4) return;
  const touch=e.pointerType==='touch';
  const row=!shared && draw.buildingAt(e.clientX,e.clientY);
  let action;
  if(row) {
    action=()=>select(row);
  } else {
    if(!data) return;
    const item=draw.nearest(e.clientX,e.clientY,!touch);
    if(!item) return;
    if(!view.cleanSky && e.button===0 && (e.shiftKey || measure.active)) {
      action=()=>{measure.pick(item);pointer=null;tooltip();pending=true;};
    } else action=()=>inspectObject(item);
  }
  // Opening a dialog on touch release can send the same tap's click to a new button.
  if(touch) tapAction=action;
  else action();
};
canvas.onlostpointercapture=endPointer;
canvas.onpointerleave=e=>{if(e.pointerType!=='touch'){pointer=null;tooltip();}};
function compact(on) {
  panel.classList.toggle('adjusting',on);
  $('adjustView').textContent=on?t('Done'):t('Adjust on sky');
  panel.scrollTop=0;
}
$('adjustView').onclick=()=>compact(!adjusting());
const bearing=$('bearing');
function adjustCamera(values) {
  stopMotion();
  Object.assign(view,values);
  $('homeStatus').textContent='';
  persist();sync();
}
function turnCompass(e) {
  const box=bearing.querySelector('svg').getBoundingClientRect();
  const x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2;
  if(Math.hypot(x,y)<6) return;
  adjustCamera({az:wrap(Math.atan2(x,-y)*180/Math.PI)});
}
bearing.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0) return;
  bearing.setPointerCapture(e.pointerId);
  turnCompass(e);
};
bearing.onpointermove=e=>{
  if(bearing.hasPointerCapture(e.pointerId)) turnCompass(e);
};
bearing.onkeydown=e=>{
  const delta={ArrowLeft:-1,ArrowRight:1,ArrowDown:-1,ArrowUp:1}[e.key];
  if(!delta && e.key!=='Home' && e.key!=='End') return;
  e.preventDefault();
  adjustCamera({az:delta?wrap(current.az+delta*(e.shiftKey?10:1)):e.key==='Home'?0:359});
};
$('tilt').oninput=()=>adjustCamera({alt:Number($('tilt').value),autoAlt:false});
function setZoom(level) {
  $('homeStatus').textContent='';
  view.fov=zoomAngle(level);view.windowMode=false;
}
$('zoom').oninput=()=>{stopMotion();setZoom(+$('zoom').value);persist();sync();};
canvas.onwheel=e=>{
  e.preventDefault();stopMotion();
  const motion=wheelMotion(e,innerWidth);
  if('pan' in motion) view.az=wrap(view.az+motion.pan*current.fov);
  else {
    const fov=zoomAngle(zoomLevel(current.fov)+motion.zoom);
    if(Math.abs(fov-current.fov)>1e-9) {
      Object.assign(view,zoomAt(current,fov,e.clientX,e.clientY,innerWidth,innerHeight),{autoAlt:false,windowMode:false});
    }
  }
  pointer='zoom' in motion && $('panel').hidden && !drag?[e.clientX,e.clientY]:null;
  persist();sync();
};
window.addEventListener('keydown',wake,true);
window.addEventListener('focusin',wake);
window.onpointermove=wake;
document.addEventListener('pointerleave',()=>{mouseY=undefined;wake();});
window.onresize=()=>{positionPlan();stopMotion();sync();};
document.onvisibilitychange=()=>paint();
let worker,orbitRevision=0,busy=false,snapshot,passPending=false;
function siteFor(scene) {
  const {lat,lng,eye,az,alt,fov,litOnly,trails}=scene;
  return {lat,lng,eye,az,alt,fov,litOnly,trails,tails:scene.tails,floor:(eye-1.5)/3+1,width:innerWidth,height:innerHeight};
}
function siteKey() {
  return [orbitRevision,view.lat,view.lng,current.eye,view.litOnly,view.satellites,view.city,view.fullSky,view.trails,view.tails,view.mode,view.cleanSky].join('/');
}
function satelliteFrame(scene,date) {
  if(!worker || !records.length || !scene.satellites) return;
  const key=siteKey();
  const age=snapshot?.key===key?Math.abs(+date-snapshot.time):Infinity;
  const camera=scene.trails?[scene.az,scene.alt,scene.fov,innerWidth,innerHeight].join('/'):'';
  if(!busy && !passPending && (age>=500 || rate>1 && age>0 || !rate && snapshot?.camera!==camera)) {
    busy=true;
    worker.postMessage({type:'frame',key,camera,time:+date,site:{...siteFor(scene),fullSky:scene.fullSky}});
  }
  if(age>Math.max(1500,rate*500)) return;
  return snapshot;
}
function receive({data:{type,key,result,error,camera}}) {
  if(type==='trajectory') {
    if(measure.receive(key,result) || pathCache.receive(key,result) && result) pending=true;
    return;
  }
  if(type==='pass') {
    passPending=false;$('pass').disabled=false;
    if(key!==siteKey() || !$('setup').hidden || $('orbits').hidden || $('panel').hidden) {
      $('passResult').textContent=t('Search canceled.');return;
    }
    if(!result) {$('passResult').textContent=error?t('Pass calculation failed.'):t('No clear sample in the next 12 hours.');return;}
    const {sat,time}=result;
    $('passResult').textContent=`${sat.name} · ${new Date(time).toLocaleString(locale)}`;
    $('close').click();playback(1,time);
    fly({az:sat.at[0],alt:Math.min(89.99,sat.at[1]),autoAlt:false},sat,true);
    notice(`${t('Tracking')} ${sat.name} · ${t('Select LIVE to return to now')}`);setTimeout(()=>notice(''),4500);
    return;
  }
  busy=false;
  if(error) {orbitError=true;worker.terminate();worker=null;}
  else if(key===siteKey()) {
    const move=rate===1 && snapshot?.key===key
      ?movingSatellites(snapshot.sats,result.sats,result.time-snapshot.time,view.fullSky):null;
    snapshot={...result,key,camera,move};
  }
  paint();
}
$('pass').onclick=()=>{
  if(!worker || !records.length) {$('passResult').textContent=t('Orbit data unavailable.');return;}
  passPending=true;$('pass').disabled=true;$('passResult').textContent=t('Checking the next 12 hours…');
  const site={...siteFor(current),heights:view.heights};
  const walls=view.city?blocks.map(({id,inside,height,nearest,ring})=>({id,inside,height,nearest,ring})):[];
  worker.postMessage({type:'pass',time:Date.now(),key:siteKey(),site,blocks:walls});
};
let orbitRequest,orbitTimer,refreshAfter=0;
function orbitMessage() {
  if(!pages) return;
  $('orbitState').textContent=!view.satellites?t('Loads from Orbit Data'):orbitRequest?t('Loading…'):
    orbitError?(records.length?t('Using saved orbits'):t('Unavailable · turn off and on to retry')):'';
}
async function refresh() {
  clearTimeout(orbitTimer);
  orbitRequest?.abort();
  orbitRequest=null;
  if(pages && !view.satellites) {orbitMessage();return;}
  if(worker && Date.now()<refreshAfter) {
    orbitTimer=setTimeout(refresh,refreshAfter-Date.now());orbitMessage();return;
  }
  loadMissions();
  const controller=orbitRequest=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),45000);
  orbitError=false;orbitMessage();
  let delay=pages?6*3600000:3600000;
  try {
    const next=pages?await remoteOrbits(controller.signal):{records:await orbits(),delay};
    if(orbitRequest!==controller) return;
    if(!worker) {
      worker=new Worker(new URL('./orbit-worker.js?v=sphere1',import.meta.url),{type:'module'});
      worker.onmessage=receive;
      worker.onerror=()=>{worker.terminate();worker=null;busy=passPending=false;orbitError=true;$('pass').disabled=false;orbitMessage();paint();};
    }
    worker.postMessage({type:'catalog',records:next.records});
    records=next.records;orbitRevision++;orbitError=!!next.stale;
    delay=next.delay;
    refreshAfter=next.stale?0:Date.now()+delay;
  } catch {
    if(orbitRequest===controller) orbitError=true;
    if(!pages && !records.length) delay=60000;
  }
  finally {clearTimeout(timeout);}
  if(orbitRequest!==controller) return;
  orbitRequest=null;orbitMessage();paint();
  orbitTimer=setTimeout(refresh,delay);
}
let last=0,pending=false;
let starting=false,previewSky;
function startSky() {
  if(starting) return;
  starting=true;
  brightSky().then(preview=>{
    if(data) return;
    previewSky=preview;
    paint();
  }).catch(()=>{}); // The full catalog can still load independently.
  refreshCatalogs();
}
playback(1,Date.now(),true);
if(view.lat===null) map();else {$('night').hidden=false;sync();startSky();city();}
function applyCatalog(result) {
  figureMembers.clear();
  data=result;$('discover').disabled=$('sharedSky').disabled=$('find').disabled=false;$('milkyWay').disabled=!data[2];
  for(const key of ['milkyWay','blackHoles']) {
    const missing=key==='milkyWay'?!data[2]:!data.blackHoles.length;
    $(key).closest('label').hidden=missing;
    document.querySelector('[data-layer="'+key+'"]').closest('label').hidden=missing;
  }
  $('holeOptions').hidden=$('holeHint').hidden=$('blackHoleStatus').hidden=!data.blackHoles.length;
  // Build once instead of scanning the entire catalog for each figure on every search.
  for(const star of [...data[0]].sort((a,b)=>a.mag-b.mag)) {
    if(!figureMembers.has(star.figure)) figureMembers.set(star.figure,[]);
    const group=figureMembers.get(star.figure);
    if(group.length<6) group.push(star.name);
  }
  const faintest=data[0].reduce((max,s)=>Math.max(max,s.mag),0);
  $('limit').max=Math.ceil(faintest*2)/2;
  view.limit=clamp(view.limit,1,+$('limit').max);
  catalogText(faintest);
  if(view.lat!==null) sync();
}
function catalogText(faintest=data[0].reduce((max,s)=>Math.max(max,s.mag),0)) {
  $('starStatus').textContent=`${t('Stars')}: ${data[0].length.toLocaleString(locale)} · ${data.starDate}`;
  for(const [id,title,layer] of [['galaxyStatus',t('Galaxies'),'galaxies'],['blackHoleStatus',t('Black hole systems'),'blackHoles']]) {
    const count=data[layer].length;
    $(id).textContent=`${title}: `+(count?`${count.toLocaleString(locale)} · ${data[layer+'Date']}`:t('Unavailable'));
  }
  if(data.blackHoles.length) $('blackHoleStatus').textContent+=` · ${data.blackHoles.filter(p=>p.mass).length} ${t('with mass estimates')}`;
  $('catalogSize').textContent=`${t('Catalog')}: ${data[0].length.toLocaleString(locale)} ${t('stars. Faintest')}: ${faintest}ᵐ. ${t('Full sky includes stars below the horizon.')}`;
}
async function refreshCatalogs() {
  try {
    if(data && !await catalogsChanged(data)) return;
    const next=await catalog(!pages);
    if(data) {
      if(next[0].length<data[0].length || next.starDate<data.starDate) return;
      for(const layer of ['galaxies','blackHoles']) {
        if(next[layer].length || !data[layer].length) continue;
        next[layer]=data[layer];
        next[layer+'Date']=data[layer+'Date'];
      }
    }
    previewSky=null;
    applyCatalog(next);
  } catch {
    if(!data) {
      $('skyLoading').hidden=true;
      notice(t('The full sky catalog did not load. Reload the page to retry.'));
    }
  } finally {
    if(!worker && !orbitRequest && !orbitTimer) refresh();
    if(!pages) setTimeout(refreshCatalogs,60000);
  }
}
function animate(now) {
  // Use real time even when the sky clock is paused. Only fades need extra frames.
  if(highlightStart!==undefined) {
    const elapsed=Math.max(0,now-highlightStart);
    const rise=highlightFrom+(1-highlightFrom)*Math.min(1,elapsed/300);
    const alpha=view.satellites?Math.min(rise,clamp((12000-elapsed)/2000,0,1)):0;
    if(alpha!==highlightAlpha) pending=true;
    highlightAlpha=alpha;
    if(elapsed>=12000 || !view.satellites) highlightStart=undefined;
  }
  const interval=rate>1 || view.effects?45:view.satellites?100:1000;
  if(flight) {
    const t=(now-flight.start)/flight.duration;
    if(t>=1) finishFlight();
    else {
      current={...view,...homeFrame(flight.from,flight.to,t),eye:flight.to.eye};
      heading();paint();
    }
    last=now;
  } else if(pending || trajectory.ready(now)) {
    pending=false;if(!tracking) current=framing(view,innerWidth,innerHeight);heading();
    last=now;paint();
  } else if(rate && now-last>=interval) {last=now;paint();}
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

import {t} from './i18n.js';
import {bearing,rad,clamp,zoomAngle,zoomLevel,framing} from './projection.js';
const $=id=>document.getElementById(id);
function placeSearch(move) {
  const form=$('placeSearch'),input=$('place'),status=$('placeStatus'),list=$('places');
  const fold=text=>text.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  const countries=new Intl.DisplayNames(['en'],{type:'region'});
  const cache=new Map();
  let cities;
  async function cityIndex() {
    const response=await fetch('data/cities.json',{signal:AbortSignal.timeout(10000)});
    if(!response.ok) throw Error('City list unavailable');
    const index=new Map();
    for(const [names,country,lat,lon] of await response.json()) {
      const city={name:names[0],country,lat,lon};
      for(const key of new Set(names.map(fold))) {
        if(!key) continue;
        if(!index.has(key)) index.set(key,[]);
        index.get(key).push(city);
      }
    }
    return index;
  }
  let request;
  const coordinate=(value,max)=>/^[+-]?\d+(?:\.\d+)?$/.test(String(value)) && Math.abs(+value)<=max;
  function clear() {
    request?.abort();request=null;
    list.replaceChildren();status.textContent='';
  }
  input.oninput=clear;
  function offer(name,lat,lon,zoom) {
    const button=document.createElement('button');
    button.type='button';button.textContent=name;
    button.onclick=()=>{
      clear();input.value='';input.blur();
      move([lat,lon],zoom);
    };
    list.append(button);
  }
  async function lookup(query,job) {
    const url=new URL(form.dataset.endpoint,location.href);
    url.search=new URLSearchParams({q:query,format:'jsonv2',limit:5});
    // Share the public service cooldown between tabs without storing the query.
    return navigator.locks.request('skywindow.places',{signal:job.signal},async()=>{
      const key='skywindow.lastSearch';
      if(Date.now()-Number(localStorage.getItem(key))<1100) {
        status.textContent=t('Wait a second before searching again.');return;
      }
      localStorage.setItem(key,Date.now());
      const response=await fetch(url,{signal:job.signal,credentials:'omit',referrerPolicy:'origin'});
      if(!response.ok) throw Error('Place search failed');
      const rows=await response.json();
      if(!Array.isArray(rows)) throw Error('Invalid place results');
      return rows;
    });
  }
  async function streets(query,job) {
    if(cache.has(query)) return cache.get(query);
    const url=new URL('https://photon.komoot.io/api/');
    url.search=new URLSearchParams({q:query,limit:5});
    const response=await fetch(url,{signal:job.signal,credentials:'omit',referrerPolicy:'origin'});
    if(!response.ok) throw Error('Address search unavailable');
    const {features}=await response.json();
    if(!Array.isArray(features)) throw Error('Invalid response');
    if(cache.size>=30) cache.delete(cache.keys().next().value);
    cache.set(query,features);
    return features;
  }
  form.onsubmit=async event=>{
    event.preventDefault();clear();
    const query=input.value.trim();
    if(!query) return;
    if(!/\p{L}/u.test(query) || /^[+\-−\d.,;°\s′″'":NSEW]+$/i.test(query) && /\d/.test(query)) {
      const pair=query.match(/^([+-]?\d+(?:\.\d+)?)\s*[,; ]\s*([+-]?\d+(?:\.\d+)?)$/);
      if(!pair || Math.abs(+pair[1])>85 || Math.abs(+pair[2])>180) {
        status.textContent=t('Use latitude (−85 to 85), longitude (−180 to 180).');return;
      }
      offer(query,+pair[1],+pair[2],18);return;
    }
    const job=request=new AbortController();
    const local=!!form.dataset.endpoint;
    let timeout;
    status.textContent=t('Searching…');
    try {
      if(!local) {
        cities??=cityIndex().catch(()=>{cities=null;return null;});
        const index=await cities;
        if(request!==job) return;
        if(!index) {
          status.textContent=t('City list unavailable. Try again or select a point on the map.');return;
        }
        const matches=index.get(fold(query));
        if(matches) {
          for(const {name,country,lat,lon} of matches.slice(0,5)) {
            offer(name+', '+countries.of(country),lat,lon,12);
          }
        } else {
          timeout=setTimeout(()=>job.abort(),10000);
          const results=await streets(query,job);
          if(request!==job) return;
          const seen=new Set();
          for(const feature of results) {
            const [lon,lat]=feature?.geometry?.coordinates || [];
            if(!Number.isFinite(lat) || Math.abs(lat)>85 || !Number.isFinite(lon) || Math.abs(lon)>180) continue;
            const p=feature.properties || {};
            const street=[p.street,p.housenumber].filter(Boolean).join(' ');
            const label=[...new Set([p.name,street,p.district,p.city,p.state,p.country].filter(Boolean))].join(', ');
            if(!label || seen.has(label)) continue;
            seen.add(label);
            offer(label,lat,lon,p.housenumber?18:p.type==='city'?12:16);
          }
        }
        status.textContent=list.childElementCount?t('Select a result.'):t('No matches. Try adding the city or country.');
        if(list.firstElementChild) list.firstElementChild.scrollIntoView({block:'nearest'});
        return;
      }
      timeout=setTimeout(()=>job.abort(),10000);
      const rows=cache.get(query) || await lookup(query,job);
      if(job!==request || !rows) return;
      cache.set(query,rows);
      for(const row of rows.slice(0,5)) {
        if(typeof row?.display_name!=='string' || !row.display_name.trim() ||
          !coordinate(row.lat,85) || !coordinate(row.lon,180)) continue;
        offer(row.display_name,+row.lat,+row.lon,row.place_rank>=28?18:row.place_rank>=22?16:12);
      }
      status.textContent=list.childElementCount?t('Select a result.'):t('No matches. Try another place.');
    } catch {
      if(job===request) status.textContent=local?t('Search unavailable. Select a point on the map.'):t('Search unavailable. Try a city, coordinates or the map.');
    } finally {
      clearTimeout(timeout);
      if(job===request) request=null;
    }
  };
  return ()=>{clear();input.value='';};
}

export function setup(view,apply,select) {
  const map=L.map('map',{worldCopyJump:true, minZoom:2});
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,
    attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'})
    .on('tileerror',()=> $('tileError').hidden=false).addTo(map);
  const overlay=L.layerGroup().addTo(map);
  let origin,az,preview,inspecting=false,adjusted=false;
  const houses=L.layerGroup().addTo(map);
  const observer=L.marker([0,0],{draggable:true,title:'Drag to move your location',zIndexOffset:100,
    icon:L.divIcon({className:'observerPin',iconSize:[36,36]})});
  function locationPoint(point) {
    const {lat,lng}=point.wrap();
    return L.latLng(clamp(lat,-85,85),lng);
  }
  let movingPin=false;
  observer.on('dragstart',()=>{movingPin=true;}).on('drag',()=>{
    origin=locationPoint(observer.getLatLng());
    preview=null;update();
  }).on('dragend',()=>{movingPin=false;observer.setLatLng(origin);update();});
  const handle=L.marker([0,0],{draggable:true,title:'Drag to turn',icon:L.divIcon({className:'aim',iconSize:[24,24]})});
  handle.on('drag',()=>{
    az=bearing(origin,handle.getLatLng());
    update(true);
  }).on('dragend',()=>update());
  const floor=$('setupFloor');
  const canStart=()=>origin && az!==null && floor.validity.valid;
  function floorChanges() {
    return floor.valueAsNumber===view.floor?{}:{floor:floor.valueAsNumber,eyeHeight:0};
  }
  function updateFloor() {
    const valid=floor.validity.valid;
    $('start').disabled=!canStart();
    $('floorDown').disabled=valid && floor.valueAsNumber===Number(floor.min);
    $('floorUp').disabled=valid && floor.valueAsNumber===Number(floor.max);
    if(!valid) {
      $('setupEye').textContent='1–150';
      return;
    }
    const choice={...view,...floorChanges()};
    const {eye}=framing(choice,innerWidth,innerHeight);
    $('setupEye').textContent=(choice.eyeHeight?'':'≈ ')+eye+' '+t('m');
  }
  floor.oninput=updateFloor;
  $('floorDown').onclick=()=>{floor.stepDown();updateFloor();};
  $('floorUp').onclick=()=>{floor.stepUp();updateFloor();};
  function update(dragging=false) {
    if(inspecting) return;
    const angle=az ?? preview;
    if(az===null) handle.remove();
    overlay.clearLayers();
    $('choose').toggleAttribute('data-positioned',!!origin);
    $('start').disabled=!canStart();
    $('reset').hidden=!origin;
    $('step').textContent=!origin?t('01   Your location'):az===null?t('02   Direction'):t('Facing {0}°').replace('{0}',Math.round(az)%360);
    const hint=!origin?t('Select your position on the map.'):az===null?
      t('Select a landmark in the direction you face.'):t('Drag the pin to move or pick a new direction.');
    if($('hint').textContent!==hint) $('hint').textContent=hint;
    const width=zoomAngle(+$('width').value);
    if(!origin) {observer.remove();return;}
    if(!map.hasLayer(observer)) observer.setLatLng(origin).addTo(map);
    if (angle!=null) {
      const p=map.latLngToLayerPoint(origin), radius=Math.min(190,map.getSize().x*.34);
      const edge=a=>map.layerPointToLatLng(p.add([radius*Math.sin(a*rad),-radius*Math.cos(a*rad)]));
      const arc=Array.from({length:61},(_,i)=>edge(angle+(i/60-.5)*width));
      if (az!==null && dragging!==true) handle.setLatLng(edge(angle)).addTo(map);
      L.polygon([origin,...arc],{color:'#008e88',weight:2,fillOpacity:.22}).addTo(overlay);
      L.polyline([origin,edge(angle)],{color:'#006965',dashArray:'5 6'}).addTo(overlay);
    }
  }
  map.on('mousemove',({latlng})=>{
    if (inspecting || !origin || az!==null || movingPin) return;
    preview=origin.distanceTo(latlng)>1?bearing(origin,latlng):null;
    update();
  });
  map.on('click',({latlng})=>{
    if(inspecting) return;
    clearSearch();pin?.remove();
    const point=latlng.wrap();
    if (!origin) origin=locationPoint(point);
    else if(origin.distanceTo(point)>1) az=bearing(origin,point);
    update();
  }).on('zoomend',update);
  let pin;
  function reset() {
    clearSearch();pin?.remove();
    origin=null;az=null;preview=null;update();
  }
  const clearSearch=placeSearch((point,zoom)=>{
    reset();
    const panel=$('choose').closest('article');
    panel.scrollTop=0;
    const bounds=panel.getBoundingClientRect();
    map.setView(point,zoom,{animate:false});
    // Keep the result in the exposed part of the map, above or beside the panel.
    const offset=bounds.width>innerWidth/2?[0,(innerHeight-bounds.top)/2]:[(innerWidth-bounds.left)/2,0];
    map.panBy(offset,{animate:false});
    pin=L.circleMarker(point,{radius:9,color:'#084875',fillColor:'#86ddff',fillOpacity:.7,interactive:false}).addTo(map);
    $('hint').textContent=t('Select your location near the blue marker.');
    $('map').focus({preventScroll:true});
  });
  $('reset').onclick=()=>{
    reset();
    $('hint').textContent=t('Select a new location on the map.');
    $('map').focus({preventScroll:true});
  };
  $('width').oninput=()=>{adjusted=true;update();};
  $('start').onclick=()=>{
    clearSearch();
    apply({lat:origin.lat,lng:origin.lng,az,...floorChanges(),...(adjusted?{fov:zoomAngle(+$('width').value),windowMode:false}:{})});
  };
  $('cancel').onclick=()=>{clearSearch();apply(null);};
  $('exitMap').onclick=()=>apply(null);
  return (rows,visible,focus)=>{
    observer.options.title=t('Drag to move your location');
    handle.options.title=t('Drag to turn');
    for(const pin of [observer,handle]) if(pin.getElement()) pin.getElement().title=pin.options.title;
    clearSearch();pin?.remove();
    inspecting=Boolean(rows);
    $('legend').hidden=!inspecting;$('choose').hidden=inspecting;
    houses.clearLayers();overlay.clearLayers();handle.remove();observer.remove();
    if(inspecting) {
      const center=L.latLng(view.lat,view.lng);
      map.invalidateSize().setView(center,17);
      const showing=new Set(visible);
      for(const row of rows) {
        if(row.inside && !view.own) continue;
        const color=row.inside?'#008e88':view.heights[row.id]?'#286bfc':!row.estimated?'#148248':row.floors?'#cd9000':'#d74843';
        const polygon=L.polygon(row.geometry.map(p=>[p.lat,p.lon]),{
          color:row===focus?'#122050':showing.has(row)?'#fff':color,
          weight:row===focus?4:showing.has(row)?2:1,fillColor:color,
          fillOpacity:row.inside?0:focus ? (row===focus ? .55 : .12) : .48,bubblingMouseEvents:false
        }).addTo(houses);
        polygon.on('click',()=>select(row));
        if(row===focus) {
          map.fitBounds(polygon.getBounds(),{maxZoom:18,paddingTopLeft:[16,16],
            paddingBottomRight:innerWidth>800?[400,30]:[15,Math.floor(innerHeight*.48)]});
        }
      }
      L.circleMarker(center,{radius:6,color:'#fff',fillColor:'#008e88',fillOpacity:1}).addTo(houses);
      return;
    }
    preview=null;
    origin=view.lat===null?null:L.latLng(view.lat,view.lng);
    az=origin?view.az:null;
    adjusted=false;
    floor.value=view.floor;updateFloor();
    $('choose').closest('article').scrollTop=0;
    $('width').value=zoomLevel(framing(view,innerWidth,innerHeight).fov);
    $('cancel').hidden=!origin;
    map.invalidateSize().setView(origin || [40,20],origin?15:3);
    update();
  };
}

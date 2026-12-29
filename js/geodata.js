import {surface} from './surfaces.js';
const ttl=7*86400000;
export const region=({lat,lng})=>`${lat.toFixed(3)},${lng.toFixed(3)}`;

// A blocked or disabled database must not prevent a one-off preview.
function cache(key,value) {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('skywindow-buildings',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('areas');
    request.onerror=request.onblocked=()=>reject(Error('cache'));
    request.onsuccess=()=>{
      const db=request.result;
      const tx=db.transaction('areas',value?'readwrite':'readonly');
      const store=tx.objectStore('areas');
      const op=value?store.put(value,key):store.get(key);
      tx.oncomplete=()=>resolve(op.result);
      tx.onabort=()=>reject(Error('cache'));
      db.close();
    };
  });
}
export async function buildings(key,signal,online) {
  const saved=await cache(key).catch(()=>null);
  if(saved && (!online || online==='missing' || (saved.version===2 && Date.now()-saved.time<ttl))) return saved;
  if(!online) return null;
  signal.throwIfAborted();
  const query=`[out:json][timeout:12];way["building"](around:800,${key});out geom;`;
  const data=await queryWays(query,signal);
  const rows=[];
  for(const {id,geometry,tags} of data.elements) {
    if(!tags || tags.building==='no' || !Array.isArray(geometry) || geometry.length<4) continue;
    if(!geometry.every(p=>Number.isFinite(p?.lat)&&Number.isFinite(p.lon))) continue;
    if(geometry[0].lat!==geometry.at(-1).lat || geometry[0].lon!==geometry.at(-1).lon) continue;
    const height=Number(String(tags.height).replace(/\s*m$/i,'').replace(',','.'));
    const levels=Number(tags['building:levels']);
    const known=height>0 && height<1200;
    const floors=levels>0 && levels<300?levels:null;
    const street=tags['addr:street'] || tags['addr:place'];
    const address=[street,tags['addr:housenumber']].filter(Boolean).join(', ');
    rows.push({id,geometry,address,name:tags.name || '',floors,
      height:known?height:floors?floors*3:6,estimated:!known});
  }
  const result={version:2,rows,time:Date.now()};
  await cache(key,result).catch(()=>{result.unsaved=true;});
  return result;
}

async function queryWays(query,signal) {
  const url='https://overpass-api.de/api/interpreter?'+new URLSearchParams({data:query});
  const res=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
  if(!res.ok) throw Error(`HTTP ${res.status}`);
  const data=await res.json();
  signal.throwIfAborted();
  if(data.remark || !Array.isArray(data.elements)) throw Error('incomplete');
  return data;
}

export async function groundData(key,signal,online) {
  const area='ground:v1:'+key;
  const saved=await cache(area).catch(()=>null);
  if(!online || (online==='missing' && saved)) return saved;
  signal.throwIfAborted();
  const filters=['[highway]','[landuse]','[natural~"^(water|wood|grassland|scrub)$"]',
    '[leisure~"^(park|garden)$"]','[amenity=parking]','[waterway=riverbank]',
    '[place=square]','[man_made=courtyard]'];
  const ways=filters.map(filter=>`way${filter}(around:800,${key});`).join('');
  const data=await queryWays(`[out:json][timeout:18];(${ways});out geom;`,signal);
  const rows=data.elements.map(surface).filter(Boolean);
  const result={rows,time:Date.now()};
  await cache(area,result).catch(()=>{result.unsaved=true;});
  return result;
}

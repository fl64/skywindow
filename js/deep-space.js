import {rad} from './projection.js';

export const categories={
  pulsars:['Pulsar','#87ebff','M-6 0h3l2-5 2 10 2-5h3'],
  magnetars:['Magnetar','#ff9fd0','M-5-3Q0-8 5-3M-5 3Q0 8 5 3M0-2v4'],
  quasars:['Flat-spectrum radio quasar','#c8aeff','M0-5 4 0 0 5-4 0Z'],
  remnants:['Supernova remnant','#ffbc78','M-5 0A5 5 0 1 1 0 5M-4 3l1 1'],
  radioGalaxies:['Radio galaxy','#92f4c2','M-5 4 5-4M-6 0Q-8 6-2 6M2-6Q8-6 6 0']
};

export function decode(layer,rows) {
  if(!Array.isArray(rows) || !rows.length) throw Error('Empty catalog');
  return rows.map(([name,ra,dec,source,kind,significance])=>{
    if(typeof name!=='string' || !name || !Number.isFinite(ra) || ra<0 || ra>=360 ||
      !Number.isFinite(dec) || Math.abs(dec)>90 || (layer!=='magnetars' &&
      (!source?.startsWith('4FGL ') || !kind || !Number.isFinite(significance)))) throw Error('Invalid source');
    const c=Math.cos(dec*rad);
    return {name,ra,dec,source,kind,significance,layer,deep:true,radius:8,
      v:[c*Math.cos(ra*rad),c*Math.sin(ra*rad),Math.sin(dec*rad)]};
  });
}

export function deepCatalogs(update) {
  const cache=new Map();
  return {
    load(view) {
      for(const key of Object.keys(categories)) {
        if(!view.deepSpace || !view[key] || cache.has(key)) continue;
        cache.set(key,[]);
        update(key,'Loading…');
        fetch('data/'+key+'.json').then(response=>{
          if(!response.ok) throw Error('Catalog unavailable');
          return response.json();
        }).then(rows=>{
          cache.set(key,decode(key,rows));
          update(key,rows.length+' sources');
        }).catch(()=>{
          cache.delete(key);
          update(key,'Unavailable · toggle to retry');
        });
      }
    },
    active(scene) {
      if(!scene.deepSpace || scene.worlds || scene.cleanSky) return [];
      return [...cache].filter(([key])=>scene[key]).map(([,rows])=>rows);
    }
  };
}

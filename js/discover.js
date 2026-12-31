import {t,locale} from './i18n.js';
const yearMs=365.25*86400000;

export const tours={
  time:{name:'Time Machine',color:'#ffc36c'},
  near:{name:'Cosmic Neighbours',color:'#70f3da'},
  far:{name:'Deep Time',color:'#c6a2ff'}
};

export function departure(star,date) {
  return new Date(+date-star.ly*yearMs).getUTCFullYear();
}

export function story(star,date,mode) {
  const year=departure(star,date);
  const epoch=year>0?year:(1-year)+' '+t('BCE');
  const trip=star.ly.toLocaleString(locale)+' '+t('ly')+' · '+t('Light from around ')+epoch;
  if(mode!=='far') return trip;
  // https://www.metmuseum.org/perspectives/ancient-greek-olympic-games
  if(year<-775) return trip+'\n'+t('Before the first recorded Olympic victory in 776 BCE.');
  // https://science.nasa.gov/jupiter/jupiter-moons/callisto/facts/
  if(year<1610) return trip+'\n'+t('Before Galileo saw Jupiter’s moons in 1610.');
  return trip;
}

export function orderStars(stars,mode) {
  const byLight=(a,b)=>a.mag-b.mag || a.seed-b.seed;
  const direction=mode==='near'?1:-1;
  return stars.filter(p=>Number.isFinite(p.ly) && p.ly>0)
    .sort(mode==='time'?byLight:(a,b)=>direction*(a.ly-b.ly) || byLight(a,b));
}

export function candidates(order,filter,date,view,above,clear) {
  const {mode,year,relation}=filter;
  const list=[];
  if(!view.showStars || view.cleanSky) return list;
  // The card uses the same Julian year. Compare timestamps without allocating a Date per star.
  const start=Date.parse(String(year).padStart(4,'0')+'-01-01T00:00Z');
  const end=Date.parse(String(year+1).padStart(4,'0')+'-01-01T00:00Z');
  const now=+date;
  for(const p of order) {
    if(!view.fullCatalog && p.mag>view.limit) continue;
    if(mode==='time') {
      const sent=now-p.ly*yearMs;
      if(relation==='Before'?sent>=start:relation==='After'?sent<end:sent<start || sent>=end) continue;
    }
    if(!above(p)) continue;
    // A broad year search can have tens of thousands of hits. Check roofs only for flight targets.
    if(mode!=='time' && !clear(p)) continue;
    list.push(p);
    if(mode!=='time' && list.length===10) break;
  }
  return list;
}

export function nextStar(list,previous,clear) {
  const start=previous?list.findIndex(p=>p.seed===previous.seed)+1:0;
  for(let i=0;i<list.length;i++) {
    const p=list[(start+i)%list.length];
    if(clear(p)) return p;
  }
}

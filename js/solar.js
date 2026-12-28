// A night already in progress starts at the preceding sunset, not tomorrow evening.
export function solarEvents(A,site,now) {
  const observer=new A.Observer(site.lat,site.lng,0);
  function event(direction,date,days=1) {
    return A.SearchRiseSet('Sun',observer,direction,date,days)?.date ?? null;
  }
  const sunrise=event(1,now),sunset=event(-1,now);
  const start=sunrise && sunset && sunrise<sunset?event(-1,now,-1):sunset;
  const end=start && event(1,start);
  return {sunrise,sunset,start,end};
}

export function dayKey(date) {
  const two=n=>String(n).padStart(2,'0');
  return `${date.getFullYear()}-${two(date.getMonth()+1)}-${two(date.getDate())}`;
}
export function shiftDay(date,days) {
  const next=new Date(date);
  next.setDate(next.getDate()+days);
  return next;
}
export function solarDay(A,site,date,live=false) {
  const observer=new A.Observer(site.lat,site.lng,0);
  const midnight=new Date(date);midnight.setHours(0,0,0,0);
  // Local calendar days can have 23 or 25 hours.
  const tomorrow=shiftDay(midnight,1);
  const within=d=>d && d>=midnight && d<tomorrow?d:null;
  const event=direction=>within(A.SearchRiseSet('Sun',observer,direction,midnight,(tomorrow-midnight)/86400000)?.date);
  const sunrise=event(1),sunset=event(-1);
  const noon=within(A.SearchHourAngle('Sun',observer,0,midnight).time.date);
  const current=live?solarEvents(A,site,date):null;
  const start=current?.start && current.start<=date && date<current.end?current.start:sunset;
  const end=start?A.SearchRiseSet('Sun',observer,1,start,1)?.date ?? null:null;
  return {sunrise,noon,sunset,start,end};
}

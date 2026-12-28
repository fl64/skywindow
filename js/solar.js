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

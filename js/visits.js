if(location.origin==='https://fl64.github.io' &&
  ['/skywindow/','/skywindow/index.html'].includes(location.pathname)) {
  // The default tracker also sends the page query. Keep observer data out of both URLs.
  const visit=new URL('https://fl64.goatcounter.com/count');
  visit.searchParams.set('p','/skywindow/');
  const source=URL.canParse(document.referrer)?new URL(document.referrer):null;
  if(source && ['https:','http:'].includes(source.protocol) && source.origin!==location.origin) {
    visit.searchParams.set('r',source.origin);
  }
  fetch(visit,{
    mode:'no-cors',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'
  }).catch(()=>{
    // A lost response can mean the visit was already counted.
  });
}

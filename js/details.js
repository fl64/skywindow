const A=window.Astronomy;
const local=date=>date.toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'});
const km=n=>Math.round(n).toLocaleString('en-GB')+' km';
const wiki=term=>'https://en.wikipedia.org/wiki/'+encodeURIComponent(term.replaceAll(' ','_'));
export function details(item,date,view) {
  const fields=[],links=[];
  if(item.layer) {
    fields.push(item.info,`Catalog · ${item.source}`,`J2000 · RA ${item.eq[0].toFixed(5)}° · Dec ${item.eq[1].toFixed(5)}°`);
    if(item.layer==='blackHoles') {
      if(item.mass) {
        const number=n=>n.toLocaleString('en-US');
        const error=item.plus===item.minus?`±${number(item.plus)}`:`+${number(item.plus)} / −${number(item.minus)}`;
        const note=item.ref==='2112.07478'?' (statistical)':item.ref==='1211.2816'?' (68%)':'';
        fields.push(`Mass · ${number(item.mass)} M☉`, `Uncertainty · ${error} M☉${note}`,
          `Host · ${item.host}`,`Method · ${item.method}`);
        if(item.hostCenter) fields.push('Position · Galaxy center, not a direct measurement of the black hole');
        links.push(['Mass study ↗',`https://arxiv.org/abs/${item.ref}`]);
      } else fields.push('Mass · Not available in this catalog');
    }
    if(item.distanceText) fields.push(`Distance · ${item.distanceText}`);
    if(item.redshift!==undefined) fields.push(`Redshift · ${item.redshift}`);
    if(item.major) fields.push(`Apparent major axis · ${item.major}′`);
    if(item.blackcat) links.push(['BlackCAT ↗',`https://www.astro.puc.cl/BlackCAT/info.php?id=${item.blackcat}`]);
    const target=encodeURIComponent(item.eq.join(' '));
    links.push(['Sky survey ↗',`https://aladin.cds.unistra.fr/AladinLite/?target=${target}&fov=0.5&survey=P%2FDSS2%2Fcolor`]);
  } else if(item.seed) {
    fields.push(`HIP ${item.seed} · ${item.figure}`);
    if(item.ly) fields.push(`${item.ly} light-years`);
    fields.push(Number.isFinite(item.bv)?`Color index B−V · ${item.bv.toFixed(3)}`:'Color index B−V unavailable');
    if(item.spectrum) fields.push(`Spectral class ${item.spectrum}`);
    const [ra,dec]=item.eq;
    const target=encodeURIComponent(`${(ra+360)%360} ${dec>=0?'+':''}${dec}`);
    links.push(['Sky survey ↗',`https://aladin.cds.unistra.fr/AladinLite/?target=${target}&fov=0.5&survey=P%2FDSS2%2Fcolor`]);
    links.push(['Learn more ↗',item.named?wiki(item.name):wiki(item.figure+' (constellation)')]);
  } else if(item.body) {
    fields.push('Distance from Earth · '+km(item.distance));
    if(item.body!=='Sun') fields.push(`Illuminated ${Math.round(item.phase*100)}%`);
    if(item.body==='Moon') {
      const full=A.SearchMoonPhase(180,date,32);
      if(full) fields.push('Next full moon · '+local(full.date));
    }
    const observer=new A.Observer(view.lat,view.lng,0);
    for(const dir of [1,-1]) {
      const event=A.SearchRiseSet(item.body,observer,dir,date,1);
      if(event) fields.push((dir===1?'Rise':'Set')+' · '+local(event.date));
    }
    links.push(['NASA · images and facts ↗',`https://science.nasa.gov/${item.body.toLowerCase()}/`]);
  } else if(item.trail) {
    fields.push(item.info,'Orbital altitude · '+km(item.height),'Predicted position');
    links.push(['Orbit data ↗',`https://celestrak.org/satcat/records.php?CATNR=${item.id}`]);
  } else {
    fields.push('Constellation',item.members.join(' · '));
    links.push(['Learn more ↗',wiki(item.name+' (constellation)')]);
    if(item.name==='Orion') links.push(['NASA · Orion ↗','https://science.nasa.gov/asset/hubble/orion-constellation/']);
  }
  if(Number.isFinite(item.mag)) fields.push(`Magnitude ${item.mag.toFixed(2)}${item.band?' · '+item.band:''}`);
  if(item.at) fields.push(`Az ${item.at[0].toFixed(1)}° · Alt ${item.at[1].toFixed(1)}°`);
  fields.push(local(date)+' · device time');
  return {fields,links};
}

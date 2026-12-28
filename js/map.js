import {bearing,rad,clamp,zoomAngle,zoomLevel,framing} from './projection.js';
const $=id=>document.getElementById(id);
export function setup(view,apply,select) {
  const map=L.map('map',{worldCopyJump:true, minZoom:2});
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,
    attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'})
    .on('tileerror',()=> $('tileError').hidden=false).addTo(map);
  const overlay=L.layerGroup().addTo(map);
  let origin,az,preview,inspecting=false,adjusted=false;
  const houses=L.layerGroup().addTo(map);
  const handle=L.marker([0,0],{draggable:true,icon:L.divIcon({className:'aim',iconSize:[24,24]})});
  handle.on('drag',()=>{
    az=bearing(origin,handle.getLatLng());
    update(true);
  }).on('dragend',()=>update());
  function update(dragging=false) {
    if(inspecting) return;
    const angle=az ?? preview;
    if(az===null) handle.remove();
    overlay.clearLayers();
    $('start').disabled=!origin || az===null;
    $('step').textContent=!origin?'01   Where are you?':az===null?'02   Which way do you face?':`03   Bearing ${Math.round(az)%360}°`;
    $('hint').textContent=!origin?'Zoom in and select your location.':az===null?
      'Select a landmark in front of you.':'Drag the marker or select another landmark.';
    const width=zoomAngle(+$('width').value);
    if (!origin) return;
    if (angle!=null) {
      const p=map.latLngToLayerPoint(origin), radius=Math.min(190,map.getSize().x*.34);
      const edge=a=>map.layerPointToLatLng(p.add([radius*Math.sin(a*rad),-radius*Math.cos(a*rad)]));
      const arc=Array.from({length:61},(_,i)=>edge(angle+(i/60-.5)*width));
      if (az!==null && dragging!==true) handle.setLatLng(edge(angle)).addTo(map);
      if (az===null) {
        $('step').textContent=`02   Bearing ${Math.round(angle)%360}°`;
        $('hint').textContent='Click the map to set the direction.';
      }
      L.polygon([origin,...arc],{color:'#008e88',weight:2,fillOpacity:.22}).addTo(overlay);
      L.polyline([origin,edge(angle)],{color:'#006965',dashArray:'5 6'}).addTo(overlay);
    }
    L.circleMarker(origin,{radius:7,color:'white',fillColor:'#008e88',fillOpacity:1}).addTo(overlay);
  }
  map.on('mousemove',({latlng})=>{
    if (inspecting || !origin || az!==null) return;
    preview=origin.distanceTo(latlng)>1?bearing(origin,latlng):null;
    update();
  });
  map.on('click',({latlng})=>{
    if(inspecting) return;
    const point=latlng.wrap();
    if (!origin) origin=L.latLng(clamp(point.lat,-85,85),point.lng);
    else if(origin.distanceTo(point)>1) az=bearing(origin,point);
    update();
  }).on('zoomend',update);
  $('reset').onclick=()=>{origin=null;az=null;preview=null;update();};
  $('width').oninput=()=>{adjusted=true;update();};
  $('start').onclick=()=>apply({lat:origin.lat,lng:origin.lng,az,...(adjusted?{fov:zoomAngle(+$('width').value),windowMode:false}:{})});
  $('cancel').onclick=()=>apply(null);
  $('exitMap').onclick=()=>apply(null);
  return (rows,visible,focus)=>{
    inspecting=Boolean(rows);
    $('legend').hidden=!inspecting;$('choose').hidden=inspecting;
    houses.clearLayers();overlay.clearLayers();handle.remove();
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
    $('width').value=zoomLevel(framing(view,innerWidth,innerHeight).fov);
    $('cancel').hidden=!origin;
    map.invalidateSize().setView(origin || [40,20],origin?15:3);
    update();
  };
}

import { createStopPopup } from '/webtour/stop-popup.js';
import { createWatch, createWakeLock, geolocationAvailable } from '/webtour/geo.js';
import { advanceDistance, clearLastReading, createDistanceSession, formatMiles } from '/webtour/distance.js';
import { evaluatePosition } from '/webtour/engine.js';

const $ = id => document.getElementById(id);
const esc = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const url = new URLSearchParams(location.search);
const point = (coordinates,properties) => ({type:'Feature',geometry:{type:'Point',coordinates},properties});
async function read(path) {
  const res = await fetch(path);
  if (!res.ok) throw Error('Unable to read '+path);
  return res.json();
}
function notice(message) {
  $('notice').textContent = message;
  $('notice').hidden = false;
  clearTimeout(notice.timer);
  notice.timer = setTimeout(()=>{ $('notice').hidden=true; },6500);
}
$('btn-info').onclick = () => $('about').showModal();
function fallback() {
  $('notice').innerHTML = 'Map unavailable. <a style="color:#ffcf70" target="_top" href="stop/">Open the illustrated story directory</a>.';
  $('notice').hidden = false;
}

export async function mountHeritageAtlas({style, layers, center, storageKey, walkColor, bikeColor, areaFile, areaPath, areaKind, areaAction, areaParameter}) {
  const [tour,areas,routes] = await Promise.all([read('tour.json'),read(areaFile),read('routes.geojson')]);
  const stops = tour.stops;
  const total=$('stop-total');
  if(total) total.textContent=stops.length;
  const themes = new Map(stops.map(s=>[s.theme,s.color]));
  $('themes').innerHTML=[...themes].map(([theme,color])=>'<span><i style="background:'+color+'"></i>'+esc(theme)+'</span>').join('');
  const pins = stops.map(s=>point(s.coordinates,{id:s.id,number:s.number,name:s.name,color:s.color,geofence_radius_m:24}));
  const stopById = new Map(stops.map(s=>[s.id,s]));
  const areaById = new Map(areas.features.map(f=>[f.properties.id,f]));
  const defaultOuting = tour.outings[0];
  let outing = tour.outings.find(o=>o.id===url.get('route')) || defaultOuting;
  let mode = url.get('mode')==='bike' ? 'bike' : 'walk';
  let tab = 'outings', map, popup, ready=false;
  const route = (id=outing.id) => routes.features.find(r=>r.properties.route===id && r.properties.mode===mode);
  const miles = meters=>(meters/1609.344).toFixed(1)+' mi';
  const close = '<button class="card-close" aria-label="Close map story">×</button>';
  let visited = new Set();
  function restoreVisits() {
    try { visited=new Set((JSON.parse(localStorage.getItem(storageKey))||[]).filter(id=>stopById.has(id))); } catch { /* Storage may be disabled. */ }
    $('chip-count').textContent=visited.size;
  }
  restoreVisits();
  window.addEventListener('storage',e=>{ if(e.key===storageKey) restoreVisits(); });

  function syncRoute() {
    const props = route().properties;
    $('mast').style.setProperty('--route-color',mode==='bike'?bikeColor:walkColor);
    $('route-name').textContent=outing.name;
    $('route-detail').textContent=props.stops.length+' '+(props.stops.length===1?'stop':'stops')+' · '+miles(props.meters)+' '+(mode==='bike'?'ride':'walk');
    $('btn-travel').textContent=mode==='walk'?'Walk':'Bike';
    $('btn-travel').setAttribute('aria-label',mode==='walk'?'Switch to biking route':'Switch to walking route');
    if (!ready) return;
    const filter=['all',['==',['get','route'],outing.id],['==',['get','mode'],mode]];
    for (const layer of ['route-path','route-edge']) map.setFilter(layer,filter);
    if(map.getLayer('bike-walk-link')) map.setFilter('bike-walk-link',['==',['get','route'],mode==='bike'?outing.id:'']);
    map.setFilter('outing-pins',['in',['get','id'],['literal',props.stops]]);
    map.setPaintProperty('route-path','line-color',mode==='bike'?bikeColor:walkColor);
  }
  function fly(at, zoom) {
    map.easeTo({center:at, zoom, duration:window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:500});
  }
  function fit(coords,maxZoom) {
    const bounds=new maplibregl.LngLatBounds();
    coords.forEach(p=>bounds.extend(p));
    const narrow=innerWidth<650;
    const padding={top:narrow?110:45,bottom:80,left:narrow?50:Math.min(308,innerWidth*.32),right:35};
    map.fitBounds(bounds,{padding,maxZoom,bearing:0,pitch:map.getPitch(),duration:500});
  }
  function showStop(s,recenter=true) {
    if (!ready) { window.top.location.href=new URL('stop/'+s.id+'/',location.href).href; return; }
    if (recenter) {
      outing=tour.outings.find(o=>route(o.id).properties.stops.includes(s.id)) || outing;
      syncRoute();
      fly(s.coordinates,Math.max(15.5,map.getZoom()));
    }
    const stopOuting=tour.outings.find(o=>route(o.id).properties.stops.includes(s.id));
    const order=route(stopOuting.id).properties.stops;
    const sequence=esc(stopOuting.name)+' · Stop '+(1+order.indexOf(s.id))+' of '+order.length;
    const image=s.image, href='stop/'+s.id+'/';
    popup.show(point(s.coordinates,{id:s.id}),
      '<div class="card-head" style="--accent:'+s.color+'"><div><small>'+esc(s.theme)+' · '+esc(s.period)+'</small><h2>'+esc(s.name)+'</h2></div>'+close+'</div>'+
      '<img class="card-image '+(image.kind==='Archive'?'document':'')+'" src="media/'+esc(image.file)+'" alt="'+esc(image.caption)+'">'+
      '<p class="card-summary"><strong>'+esc(s.heading)+'</strong><br>'+esc(s.address)+(s.status?' · '+esc(s.status):'')+(s.bikeNote && mode==='bike'?'<br>'+esc(s.bikeNote):'')+'<br><small>'+sequence+'</small></p>'+
      '<a class="story-link" target="_top" href="'+href+'">Read the story <span aria-hidden="true">→</span></a>'+
      (s.nextDoor?'<button type="button" class="next-door">Next door · '+esc(stopById.get(s.nextDoor).name)+'</button>':'')+
      '<a class="pop-credit" target="_top" href="'+href+'#credit">'+esc(image.kind)+' · '+esc(image.credit)+'</a>');
    const neighborButton=$('card').querySelector('.next-door');
    if(neighborButton) neighborButton.onclick=()=>showStop(stopById.get(s.nextDoor));
  }
  function showArea(feature, at, recenter=true) {
    const a=feature.properties;
    if (!ready) { window.top.location.href=new URL(areaPath+'/#'+a.id,location.href).href; return; }
    if (recenter) fly(at,14.4);
    popup.show(point(at,{id:a.id}),'<div class="card-head" style="--accent:'+a.color+'"><div><small>'+esc(areaKind)+'</small><h2>'+esc(a.title)+'</h2></div>'+close+'</div>'+
      '<p class="card-summary">'+esc(a.description)+'</p><a class="story-link" href="'+areaPath+'/#'+esc(a.id)+'" target="_top">'+esc(areaAction)+' →</a>');
  }
  function citywide() {
    if(!ready) return;
    popup.hide();
    const bounds = new maplibregl.LngLatBounds();
    for(const feature of areas.features) {
      const rings=feature.geometry.type==='MultiPolygon'?feature.geometry.coordinates.flat():feature.geometry.coordinates;
      for(const ring of rings) for(const coord of ring) bounds.extend(coord);
    }
    pins.forEach(p=>bounds.extend(p.geometry.coordinates));
    map.fitBounds(bounds,{padding:{top:105,bottom:75,left:52,right:28},pitch:0,bearing:0,duration:550});
  }
  function drawDirectory() {
    document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)));
    $('search').hidden=tab!=='stops';
    const row=(id,picture,title,sub)=>'<button data-id="'+esc(id)+'">'+picture+'<span><strong>'+esc(title)+'</strong><small>'+esc(sub)+'</small></span></button>';
    let items=[];
    if(tab==='outings') items=tour.outings.map(o=>row(o.id,'<img class="thumb" alt="" src="media/'+esc(stopById.get(o.cover).image.file)+'">',o.name,o.area+' · '+miles(route(o.id).properties.meters)));
    if(tab==='stops') {
      const term=$('search').value.trim().toLowerCase();
      items=stops.filter(s=>[s.name,s.theme,s.address,s.heading].join(' ').toLowerCase().includes(term)).map(s=>row(s.id,'<span class="dotnum" style="--accent:'+s.color+'">'+s.number+'</span>',s.name,s.theme+(visited.has(s.id)?' · Visited':'')));
    }
    if(tab==='areas') items=areas.features.map(f=>f.properties).sort((a,b)=>a.title.localeCompare(b.title)).map(a=>row(a.id,'<i class="area-key" style="--accent:'+a.color+'"></i>',a.title,areaKind));
    const guide=tab==='outings'?'<p class="selected-outing">'+esc(outing.summary)+' <a target="_top" href="stop/#'+outing.id+'">Stops in route order →</a></p>':'';
    $('results').innerHTML=guide+items.join('') || '<p class="empty">No stops match your search.</p>';
    $('results').scrollTop=0;
  }
  function directory(which) {
    tab=which;
    drawDirectory();
    if (!$('browse').open) $('browse').showModal();
  }
  $('routes-button').onclick=()=>directory('outings');
  $('chip').onclick=()=>directory('stops');
  $('search').oninput=drawDirectory;
  $('tabs').onclick=e=>{if(e.target.dataset.tab) directory(e.target.dataset.tab);};
  $('results').onclick=e=>{
    const id=e.target.closest('button')?.dataset.id;
    if(!id) return;
    $('browse').close();
    if(tab==='stops') { showStop(stopById.get(id)); return; }
    if(tab==='areas') { const f=areaById.get(id); showArea(f,f.properties.labelAt); return; }
    outing=tour.outings.find(o=>o.id===id);
    syncRoute();
    if(ready) { popup.hide(); fit(route().geometry.coordinates,16); }
    else window.top.location.href=new URL('stop/#'+id,location.href).href;
  };
  $('overview').onclick=()=>{ $('browse').close(); citywide(); };
  $('btn-travel').onclick=()=>{
    mode=mode==='walk'?'bike':'walk'; syncRoute();
    const selected=stopById.get(popup?.stopId);
    if(selected?.bikeNote) showStop(selected,false);
  };
  syncRoute();
  map=new maplibregl.Map({container:'map',style:style(),center,zoom:15,
    maxPitch:70,attributionControl:{compact:true},canvasContextAttributes:{antialias:true}});
  const camera=map.cameraForBounds([[-97.75663,30.251335],[-97.729901,30.283934]],{padding:60,maxZoom:15.4});
  map.jumpTo({zoom:Math.min((camera?.zoom || 13.7)+1,15.4)+1,pitch:57,bearing:-13});
  function setTilt(on) { map.easeTo({pitch:on?57:0,duration:400}); }
  function syncTilt() {
    const tilted=map.getPitch()>1;
    if(ready) map.setLayoutProperty('buildings','visibility',tilted?'visible':'none');
    $('btn-tilt').textContent=tilted?'2D':'3D';
    $('btn-tilt').setAttribute('aria-label',tilted?'Switch to 2D view':'Switch to 3D view');
  }
  $('btn-tilt').onclick=()=>setTilt(map.getPitch()<=1);
  map.on('pitchend',syncTilt);
  popup=createStopPopup($('card'),map);
  map.once('load',()=>{
    layers(map,areas,pins,routes);
    ready=true; syncRoute(); syncTilt();
    window.AustinMapUI.mount(map,{tour:true,extent:citywide,setTilt,beforeLayer:'community-fill'});
    const hitLayers=['stop-names','numbers','pins','group-count','groups','area-names','community-fill'];
    const hitAt=p=>map.queryRenderedFeatures(p,{layers:hitLayers});
    map.on('click',async e=>{
      const hits=hitAt(e.point), stop=hits.find(f=>f.source==='stops');
      if(stop?.properties.cluster) {
        popup.hide();
        const zoom=await map.getSource('stops').getClusterExpansionZoom(stop.properties.cluster_id);
        fly(stop.geometry.coordinates,zoom+.15); return;
      }
      if(stop) { showStop(stopById.get(stop.properties.id),false); return; }
      const area=hits.find(f=>areaById.has(f.properties.id));
      if(area) { showArea(areaById.get(area.properties.id),e.lngLat.toArray(),false); return; }
      popup.hide();
    });
    map.on('mousemove',e=>{map.getCanvas().style.cursor=hitAt(e.point).length?'pointer':'';});
    if(stopById.has(url.get('stop'))) showStop(stopById.get(url.get('stop')));
    else if(areaById.has(url.get(areaParameter))) { const f=areaById.get(url.get(areaParameter)); showArea(f,f.properties.labelAt); }
    else if(url.has('route')) fit(route().geometry.coordinates,16);
  });
  map.on('error',e=>{ if(!ready && !map.getStyle()?.layers?.length) fallback(); });
  let distance=createDistanceSession(), counts={}, userMarker;
  const wake=createWakeLock();
  const track=$('distance');
  function updateTracking() {
    track.setAttribute('aria-pressed',String(watch.running));
    track.querySelector('.pill-hint').textContent=watch.running?'Pause':'Track distance';
    const value=track.querySelector('.pill-value');
    value.hidden=!watch.running && !distance.totalMeters;
    value.textContent=formatMiles(distance.totalMeters);
  }
  function pause() { watch.stop(); wake.release(); counts={}; distance=clearLastReading(distance); updateTracking(); }
  const watch=createWatch({
    onReading(reading) {
      distance=advanceDistance(distance,reading); updateTracking();
      const xy=[reading.longitude,reading.latitude];
      if(!userMarker) {const el=document.createElement('div'); el.className='gps-dot'; userMarker=new maplibregl.Marker({element:el});}
      userMarker.setLngLat(xy).addTo(map);
      if(reading.accuracyM>25) {counts={}; return;}
      const result=evaluatePosition(reading,pins,id=>visited.has(id),counts);
      counts=result.counters;
      if(!result.fired.length) return;
      try { for(const id of JSON.parse(localStorage.getItem(storageKey))||[]) if(stopById.has(id)) visited.add(id); } catch { /* Storage may be disabled. */ }
      result.fired.forEach(id=>visited.add(id));
      try { localStorage.setItem(storageKey,JSON.stringify([...visited])); } catch { /* Keep visits for this session. */ }
      $('chip-count').textContent=visited.size;
      notice('Visited '+result.fired.map(id=>stopById.get(id).name).join(' and '));
    },
    onError(error){
      counts={}; distance=clearLastReading(distance);
      if(error.code===1){pause();notice('Location permission is needed to track your outing.');}
      else notice('Waiting for a GPS fix. Keep the map open or tap Pause.');
    }
  });
  track.onclick=()=>{
    if(watch.running){pause();return;}
    if(!geolocationAvailable()){notice('Location is unavailable in this browser.');return;}
    watch.start();wake.acquire();updateTracking();
  };
  document.addEventListener('visibilitychange',()=>{if(!document.hidden && watch.running)wake.acquire();});
  window.addEventListener('pagehide',pause);
}
export function mapUnavailable(error) { console.error(error); fallback(); }

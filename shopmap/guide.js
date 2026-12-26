import {createStopPopup} from '/webtour/stop-popup.js';
import {guideStyle} from './guide-style.js?v=20261206pro';

const cfg = window.SHOP_CONFIG;
const $ = id => document.getElementById(id);
const sheet = $('compare'), form = $('filters'), card = $('card');
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const fold = value => String(value).normalize('NFKD').replace(/[\u0300-\u036f’']/g,'').toLowerCase();
const values = value => Array.isArray(value) ? value : value == null || value === '' ? [] : [String(value)];
const display = value => values(value).join(' · ');
const safeURL = url => /^https?:\/\//i.test(url || '');
const link = (url,label) => safeURL(url) ? '<a href="'+esc(url)+'" target="_blank" rel="noopener">'+esc(label)+'</a>' : '';
const duration = () => matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 420;
const searchIndex = new Map(), colors = new Map();
let all = [], matches = [], map, popup, overview = false;
let courseOutlines = [];

for (const [key,value] of Object.entries(cfg.palette)) document.documentElement.style.setProperty('--'+key,value);
$('subtitle').textContent = cfg.subtitle;
$('opening').textContent = cfg.opening.description;
$('visitor').textContent = cfg.visitor;
$('coverage').textContent = cfg.coverage;
$('sources').innerHTML = [...cfg.sources,['OpenStreetMap contributors','https://www.openstreetmap.org/copyright']].map(([name,url])=>link(url,name)).join(' · ');

function points() {
  return {type:'FeatureCollection',features:matches.filter(f=>f.geometry).map(f=>({
    type:'Feature',geometry:f.geometry,properties:{id:f.id,name:f.properties.name,color:colors.get(f.properties.kind)}
  }))};
}
function selectField(key,label,options) {
  const wrapper = document.createElement('label'), select = document.createElement('select');
  wrapper.append(label,select);
  select.name = key;
  select.add(new Option(key === cfg.filterGroups?.field ? cfg.filterGroups.allLabel : 'Any',''));
  for (const [value,text] of options) select.add(new Option(text,value));
  form.append(wrapper);
}
function drawTable() {
  $('bar-count').textContent = matches.length;
  $('result-count').textContent = matches.length+' of '+all.length+' '+(cfg.countNoun || 'locations');
  $('empty').hidden = matches.length > 0;
  $('export').disabled = !matches.length;
  $('show-map').disabled = !matches.some(f=>f.geometry);
  $('rows').innerHTML = matches.map(f=>{
    const p = f.properties;
    const miles = f.geometry ? p.miles.toFixed(1) : '—';
    return '<tr><th scope="row"><button type="button" data-id="'+esc(f.id)+'"><i class="swatch" aria-hidden="true" style="background:'+colors.get(p.kind)+'"></i>'+esc(p.name)+'</button><small class="mobile-details">'+esc(p.town+' · '+p.kind)+'</small></th><td>'+esc(p.town)+'</td><td>'+esc(p.kind)+'</td><td>'+esc(display(p[cfg.column[0]]) || '—')+'</td><td>'+miles+'</td></tr>';
  }).join('');
}
function hidePlace() { popup?.hide(); card.hidden = true; }
function drawOutlines() {
  const layer = map?.getSource('guideOutlines');
  if (!layer) return;
  const ids = new Set(matches.map(f=>f.properties.courseId));
  layer.setData({type:'FeatureCollection',features:courseOutlines.filter(f=>ids.has(f.properties.venue))});
}
function fitOptions() {
  const desktop = innerWidth > 800;
  return {padding:{left:desktop ? 276 : 33,right:28,top:desktop ? 50 : Math.min(125,innerHeight*.24),bottom:Math.min(90,innerHeight*.22)},maxZoom:16.4,retainPadding:false};
}
function fit(animate=true) {
  hidePlace();
  const places = matches.filter(f=>f.geometry);
  if (!map || !places.length) return;
  overview = true;
  const bounds = new maplibregl.LngLatBounds();
  for (const f of places) bounds.extend(f.geometry.coordinates);
  map.fitBounds(bounds,{...fitOptions(),duration:animate ? duration() : 0,pitch:0,bearing:0});
}
function updateFilterGroups() {
  const groups = cfg.filterGroups;
  if (!groups) return;
  const selected = form.elements[groups.field].value;
  for (const [choice,keys] of Object.entries(groups.choices)) {
    for (const key of keys) {
      const select = form.elements[key];
      select.disabled = choice !== selected;
      select.parentElement.hidden = select.disabled;
      if (select.disabled) select.value = '';
    }
  }
}
function refresh() {
  updateFilterGroups();
  const data = Object.fromEntries(new FormData(form));
  const words = fold(data.query.trim()).split(/\s+/).filter(Boolean);
  const offerFilters = (cfg.offerFilters || []).filter(key=>data[key]);
  matches = all.filter(f=> (!data.distance || (f.geometry && f.properties.miles <= Number(data.distance))) &&
    cfg.filters.every(([key])=>{
      if (!data[key]) return true;
      const scope = cfg.filterScopes?.[key];
      const field = scope?.fields[data[scope.by]] || key;
      return values(f.properties[field]).includes(data[key]);
    }) &&
    (!offerFilters.length || f.offers?.some(offer=>offerFilters.every(key=>values(offer[key]).includes(data[key])))) &&
    words.every(word=>searchIndex.get(f.id).includes(word)));
  drawTable();
  map?.getSource('placesGuide')?.setData(points());
  drawOutlines();
  hidePlace();
  fit(false);
}
function details(f) {
  const p = f.properties, [lon,lat] = f.geometry?.coordinates || [];
  const facts = [['Location',p.address || p.town],...cfg.details.map(([k,label])=>[label,display(p[k])])];
  if (f.geometry) facts.push(['From downtown',p.miles.toFixed(1)+' mi straight-line']);
  const urls = new Map();
  const add = (u,title) => { if (safeURL(u) && !urls.has(u)) urls.set(u,title); };
  if (f.geometry && !p.bookingArea) {
    const destination = p.roadArrival || lat+','+lon;
    add('https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(destination),p.roadArrival ? 'Directions to park entrance' : 'Directions');
  }
  add(p.website,cfg.websiteLabel || 'Venue information');
  add(p.conditionUrl,'Access and conditions');
  add(p.source,'Listing source');
  add(p.health_url,'Inspection record');
  add(p.feeSource,'Rate source');
  add(p.magazine_url,'Local reporting');
  add(p.reddit_url,'Community discussion');
  if (f.geometry) add('https://www.openstreetmap.org/'+(p.osm || '?mlat='+lat+'&mlon='+lon+'#map=18/'+lat+'/'+lon),'OpenStreetMap');
  const call = cfg.callLinks && /^\d{3}-\d{3}-\d{4}(?: ext\. \d+)?$/.test(p.phone)
    ? '<a href="tel:+1'+p.phone.slice(0,12).replaceAll('-','')+(p.phone.includes(' ext. ')?';ext='+p.phone.split(' ext. ')[1]:'')+'">Call '+esc(p.phone)+'</a>' : '';
  return '<header class="card-head"><div><small>'+esc(p.town+' · '+p.kind)+'</small><h2>'+esc(p.name)+'</h2></div><button type="button" class="card-close" aria-label="Close place details">×</button></header><div class="venue-copy">'+(p.note?'<p>'+esc(p.note)+'</p>':'')+'<dl>'+facts.filter(([,v])=>v).map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl></div><nav class="card-links" aria-label="Contact and sources">'+call+[...urls].map(([u,title])=>link(u,title)).join('')+'</nav>';
}
function openPlace(id,focus=false) {
  const f = matches.find(f=>f.id===id);
  if (!f) return;
  if (sheet.open) sheet.close();
  overview = false;
  card.style.setProperty('--marker',colors.get(f.properties.kind));
  if (popup && f.geometry) {
    map.easeTo({center:f.geometry.coordinates,zoom:Math.max(16.4,map.getZoom()),duration:duration()});
    popup.show(f,details(f));
  } else {
    popup?.hide();
    card.style.left = '0'; card.style.top = '0';
    card.innerHTML = details(f);
    card.hidden = false;
    card.querySelector('.card-close').onclick = hidePlace;
  }
  if (focus) card.querySelector('.card-close').focus({preventScroll:true});
}
function openPin(id) {
  const selected = matches.find(f=>f.id===id);
  if (!selected) return;
  const [lon,lat] = selected.geometry.coordinates;
  const shared = matches.filter(f=>f.geometry && Math.abs(f.geometry.coordinates[0]-lon)<0.000025 && Math.abs(f.geometry.coordinates[1]-lat)<0.000025);
  if (shared.length<2) { openPlace(id); return; }
  const choices = shared.map(f=>'<button type="button" data-shared-place="'+esc(f.id)+'">'+esc(f.properties.name)+'</button>').join('');
  popup.hide();
  popup.show(selected,'<header class="card-head"><h2>At this location</h2><button class="card-close" type="button" aria-label="Close place details">×</button></header><div class="shared-places">'+choices+'</div>');
}
function startMap() {
  const style = guideStyle(cfg.palette,points());
  // Favor the inside of the opening view on small screens. Keep alternate positions for collisions.
  const anchors = cfg.opening.labelAnchors;
  if (anchors) {
    const offsets = {left:[1.25,0],right:[-1.25,0],top:[0,1.3],bottom:[0,-1.3],
      'top-right':[-1,1],'bottom-left':[1,-1]};
    const choices = first => ['literal',[...new Set([first,'left','right','top','bottom'])].flatMap(side=>[side,offsets[side]])];
    const layout = style.layers.find(layer=>layer.id==='venue-names').layout;
    layout['text-variable-anchor-offset'] = ['match',['get','id'],
      ...Object.entries(anchors).flatMap(([id,side])=>[id,choices(side)]),choices('left')];
  }
  map = new maplibregl.Map({container:'map',style,bounds:cfg.opening.bounds,pitch:50,fitBoundsOptions:{...fitOptions(),pitch:50},maxPitch:65,attributionControl:{compact:true}});
  window.shopMap = map;
  popup = createStopPopup(card,map);
  map.on('style.load',()=>{
    map.getSource('placesGuide')?.setData(points());
    if (cfg.outlines) {
      map.addSource('guideOutlines',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
      map.addLayer({id:'guide-course-areas',type:'fill',source:'guideOutlines',paint:{'fill-color':cfg.palette.pine,'fill-opacity':0.22,'fill-outline-color':cfg.palette.raised}},'venue-groups');
      drawOutlines();
    }
    window.AustinMapUI?.mount(map,{tour:true,extent:()=>fit(),setTilt:tilt,beforeLayer:'venue-groups'});
    const requested = new URLSearchParams(location.search).get('place');
    if (requested) openPlace(requested);
  });
  const hit = point => map.getLayer('venue-pins') && map.queryRenderedFeatures(point,{layers:['venue-groups','venue-pins','venue-names']})[0];
  map.on('click',async event=>{
    const f = hit(event.point);
    if (!f) { hidePlace(); return; }
    if (!f.properties.cluster) { openPin(f.properties.id); return; }
    try {
      const zoom = await map.getSource('placesGuide').getClusterExpansionZoom(f.properties.cluster_id);
      hidePlace(); overview=false;map.easeTo({center:f.geometry.coordinates,zoom,duration:duration()});
    } catch { /* Filter changes can replace a cluster during the lookup. */ }
  });
  map.on('mousemove',e=>{map.getCanvas().style.cursor=hit(e.point)?'pointer':'';});
  map.on('dragstart',()=>{overview=false;});
  map.on('zoomstart',e=>{if(e.originalEvent) overview=false;});
  map.on('resize',()=>{if(overview) fit(false);});
  map.on('pitchend',()=>{
    const next = map.getPitch()>1 ? '2D':'3D';
    $('btn-tilt').textContent=next; $('btn-tilt').setAttribute('aria-label','Switch to '+next+' view');
  });
}
function tilt(on) { map?.easeTo({pitch:on?50:0,duration:duration()}); }
function notice(message) { $('notice').textContent=message;$('notice').hidden=false; }
function exportRows() {
  const fields = [...new Set(matches.flatMap(f=>Object.keys(f.properties)))];
  const csv = value => '"'+String(value??'').replace(/^[=+@\t\r-]/,"'$&").replaceAll('"','""')+'"';
  const lines = [fields,...matches.map(f=>fields.map(k=>display(f.properties[k])))];
  const url = URL.createObjectURL(new Blob([lines.map(line=>line.map(csv).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a'); a.href=url; a.download=cfg.slug+'.csv';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
}
$('filter-button').onclick=()=>sheet.showModal();
$('guide-button').onclick=()=>$('guide').showModal();
$('extent').onclick=()=>fit();
$('show-map').onclick=()=>{sheet.close();fit();};
$('btn-tilt').onclick=()=>tilt(map.getPitch()<=1);
$('reset').onclick=()=>{form.reset();refresh();};
$('export').onclick=exportRows;
form.onsubmit=e=>e.preventDefault();
form.addEventListener('change',e=>{if(e.target.tagName==='SELECT') refresh();});
form.elements.query.addEventListener('input',refresh);
$('rows').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(b)openPlace(b.dataset.id,true);});
card.addEventListener('click',e=>{
  const shared=e.target.closest('[data-shared-place]');
  if(shared) { popup.hide(); openPlace(shared.dataset.sharedPlace,true); }
  if(e.target.closest('.card-close')) $('filter-button').focus({preventScroll:true});
});

async function init() {
  try {
    const response=await fetch('./data.geojson?v=20261206pro');
    if(!response.ok) throw Error();
    all=(await response.json()).features.sort((a,b)=>(a.properties.miles ?? Infinity)-(b.properties.miles ?? Infinity) || a.properties.name.localeCompare(b.properties.name));
  } catch {
    $('filter-button').disabled=$('extent').disabled=$('btn-tilt').disabled=true;
    notice('The directory could not load. Reload the guide to try again.');return;
  }
  const kinds=[...new Set(all.map(f=>f.properties.kind))].sort();
  const today = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  for (const {properties:p} of all) {
    if (p.feeThrough && p.feeThrough < today) { p.priceBand='Check with operator'; p.fee='Check current rates'; }
  }
  kinds.forEach((k,i)=>colors.set(k,cfg.markers[i%cfg.markers.length]));
  $('map-key').innerHTML=kinds.map(kind=>'<li><i class="swatch" aria-hidden="true" style="background:'+colors.get(kind)+'"></i>'+esc(kind)+'</li>').join('');
  for(const f of all) searchIndex.set(f.id,fold([f.properties.name,f.properties.address,f.properties.note,...cfg.filters.map(([key])=>display(f.properties[key]))].join(' ')));
  for(const [key,label] of cfg.filters) {
    const choices=[...new Set(all.flatMap(f=>values(f.properties[key])))].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
    selectField(key,label,choices.map(value=>[value,value]));
  }
  selectField('distance','Miles from downtown Austin',(cfg.distanceOptions || [3,5,10,20,35,50]).map(n=>[n,'Within '+n+' miles']));
  updateFilterGroups();
  $('table-head').innerHTML=[cfg.noun,'Town','Type',cfg.column[1],'Miles'].map(t=>'<th scope="col">'+esc(t)+'</th>').join('');
  matches=all; drawTable();
  try {
    startMap();
    if (cfg.outlines) fetch(cfg.outlines).then(r=>r.ok ? r.json() : null).then(data=>{
      courseOutlines=data?.features || []; drawOutlines();
    }).catch(()=>{});
  }
  catch { $('extent').disabled=$('btn-tilt').disabled=true;notice('The map could not open. The filter table has locations, sources and directions.'); }
}
init();

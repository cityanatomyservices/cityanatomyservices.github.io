import {createStopPopup} from '/webtour/stop-popup.js';
import {golfStyle, addGolfLayers} from './style.js?v=20261206a';

const byId = id => document.getElementById(id);
const form = byId('filters');
const compare = byId('compare');
const card = byId('card');
const collection = features => ({type:'FeatureCollection',features});
const publicAccess = venue => ['Public','Municipal'].includes(venue.access);
const category = venue => publicAccess(venue) ? (venue.holes ? 'course' : 'range') : 'restricted';
const duration = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 430;
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const link = (url, label) => '<a target="_blank" rel="noopener" href="'+escape(url)+'">'+escape(label)+'</a>';
const layout = venue => venue.holes ? venue.holes+' holes' : 'Practice only';
const today = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const activeFee = ({fee}) => fee && (!fee.validThrough || fee.validThrough >= today);
const featureNames = {range:'Outdoor driving range', clubs:'Clubs available', short:'Short course', walk:'Walking available', light:'Lighted range'};
let venues = [];
let matches = [];
let outlines = collection([]);
let map;
let popup;
let noticeTimer;
let inOverview = true;

function notice(message, persistent = false) {
  clearTimeout(noticeTimer);
  const el = byId('notice');
  el.textContent = message;
  el.hidden = false;
  if (!persistent) noticeTimer = setTimeout(() => { el.hidden = true; },6000);
}

function point(venue) {
  return {type:'Feature',geometry:{type:'Point',coordinates:venue.coordinates},
    properties:{id:venue.id,name:venue.name,category:category(venue),glyph:venue.holes ? 'C' : 'R'}};
}

function matchesFilters(venue, {access,play,distance,budget,amenity,town}) {
  if (access === 'visitor' ? !publicAccess(venue) : access && venue.access !== access) return false;
  if (town && town !== venue.town || distance && venue.miles > Number(distance)) return false;
  if (budget && (!activeFee(venue) || venue.fee.amount > Number(budget))) return false;
  if (amenity && !venue.features.includes(amenity)) return false;
  switch (play) {
    case 'full': return venue.holes >= 18;
    case 'nine': return venue.holes === 9;
    case 'short': return venue.features.includes('short');
    case 'range': return venue.features.includes('range');
    case 'practice': return venue.holes === 0;
    default: return true;
  }
}

function price(venue) {
  if (activeFee(venue)) return '$'+venue.fee.amount;
  if (venue.access === 'Private') return 'Member / guest';
  if (venue.access === 'Resort guest') return 'Resort rates';
  if (venue.access === 'By appointment') return 'Ask instructor';
  if (venue.holes) return 'Check tee times';
  return venue.practicePrice || 'Range rates';
}

function visibleOutlines() {
  const ids = new Set(matches.map(venue => venue.id));
  return collection(outlines.features.filter(f => ids.has(f.properties.venue)));
}

function refresh() {
  const filters = Object.fromEntries(new FormData(form));
  matches = venues.filter(venue => matchesFilters(venue,filters));
  const count = matches.length;
  byId('bar-count').textContent = count;
  byId('result-count').textContent = count+' of '+venues.length+' places';
  byId('empty').hidden = Boolean(count);
  byId('rows').innerHTML = matches.map(venue => '<tr><th scope="row"><button type="button" data-venue="'+escape(venue.id)
    +'"><i aria-hidden="true" class="swatch '+category(venue)+'"></i>'+escape(venue.name)+'</button><small>'+escape(venue.town)
    +'<span class="mobile-details"> · '+escape(venue.access)+' · '+layout(venue)+'</span></small></th><td>'+escape(venue.access)+'</td><td>'+layout(venue)+'</td><td>'+escape(price(venue))
    +'</td><td>'+venue.miles.toFixed(1)+'</td></tr>').join('');
  map?.getSource('venues')?.setData(collection(matches.map(point)));
  map?.getSource('outlines')?.setData(visibleOutlines());
}

function fitOptions() {
  const w = window.innerWidth, h = window.innerHeight;
  return {padding:{left:w > 800 ? 275 : 47,right:28,top:w > 650 ? 42 : Math.min(110,h*.23),bottom:Math.min(89,h*.23)},
    maxZoom:14,bearing:0,pitch:0,retainPadding:false};
}

function boundsFor(list) {
  const bounds = new maplibregl.LngLatBounds();
  list.forEach(venue => bounds.extend(venue.coordinates));
  return bounds;
}

function closeCard() {
  popup?.hide();
  card.hidden = true;
}

function fitMatches() {
  closeCard();
  inOverview = true;
  if (!map || !matches.length) return;
  map.fitBounds(boundsFor(matches),{...fitOptions(),duration:duration()});
}

function detail(venue) {
  const [lon,lat] = venue.coordinates;
  const osm = 'https://www.openstreetmap.org/'+(venue.osm || '?mlat='+lat+'&mlon='+lon+'#map=17/'+lat+'/'+lon);
  const dest = encodeURIComponent(venue.address+', '+venue.town+', TX');
  const links = [link('https://www.google.com/maps/dir/?api=1&destination='+dest,'Directions'),link(venue.site,'Venue info'),link(osm,'OpenStreetMap')];
  const rate = venue.fee?.source || venue.ratePage;
  if (rate && rate !== venue.site) links.push(link(rate,'Rates'));
  if (venue.reference && ![venue.site,rate].includes(venue.reference)) links.push(link(venue.reference,'Visitor details'));
  if (venue.locationSource) links.push(link(venue.locationSource,'Location source'));
  const amenities = venue.features.map(f => featureNames[f]).filter(Boolean).join(' · ');
  return '<header class="card-head"><div><small>'+escape(venue.access)+' · '+escape(layout(venue))
    +'</small><h2>'+escape(venue.name)+'</h2></div><button type="button" class="card-close" aria-label="Close venue details">×</button></header>'
    +'<div class="venue-copy"><p>'+escape(venue.note)+'</p><dl><dt>Location</dt><dd>'+escape(venue.address+', '+venue.town)
    +'</dd><dt>Downtown</dt><dd>'+venue.miles.toFixed(1)+' mi straight-line</dd><dt>'+(venue.holes ? 'Green fee' : 'Practice fee')+'</dt><dd>'+escape(price(venue))
    +(activeFee(venue) ? ' · '+escape(venue.fee.basis) : '')+'</dd>'+(amenities ? '<dt>Facilities</dt><dd>'+escape(amenities)+'</dd>' : '')+'</dl></div>'
    +'<nav class="card-links" aria-label="Visit and sources">'+links.join('')+'</nav>';
}

function openVenue(id, keyboardFocus = false) {
  const venue = matches.find(entry => entry.id === id);
  if (!venue) return;
  if (compare.open) compare.close();
  inOverview = false;
  const html = detail(venue);
  if (map && popup) {
    map.easeTo({center:venue.coordinates,zoom:Math.max(14,map.getZoom()),duration:duration()});
    popup.show(point(venue),html);
  } else {
    card.innerHTML = html;
    card.hidden = false;
    card.querySelector('.card-close').addEventListener('click',closeCard);
  }
  if (keyboardFocus) card.querySelector('.card-close').focus({preventScroll:true});
}

function setTilt(enabled) {
  map?.easeTo({pitch:enabled ? 52 : 0,duration:duration()});
}

function startMap() {
  if (!window.maplibregl) throw Error('Map unavailable');
  map = new maplibregl.Map({container:'map',style:golfStyle(),bounds:boundsFor(matches),fitBoundsOptions:{...fitOptions(),pitch:52},
    pitch:52,maxPitch:65,attributionControl:{compact:true}});
  popup = createStopPopup(card,map);
  map.on('style.load',() => {
    addGolfLayers(map,collection(matches.map(point)),visibleOutlines());
    window.AustinMapUI?.mount(map,{tour:true,extent:fitMatches,setTilt,beforeLayer:'golf-grounds'});
    const venueId = new URLSearchParams(location.search).get('venue');
    if (venueId) openVenue(venueId);
  });
  map.on('click',async event => {
    if (!map.getLayer('pins')) return;
    const hits = map.queryRenderedFeatures(event.point,{layers:['groups','pins','venue-names']});
    const hit = hits[0];
    if (!hit) { closeCard(); return; }
    if (!hit.properties.cluster) { openVenue(hit.properties.id); return; }
    const source = map.getSource('venues');
    try {
      const zoom = await source.getClusterExpansionZoom(hit.properties.cluster_id);
      inOverview = false;
      closeCard();
      map.easeTo({center:hit.geometry.coordinates,zoom,duration:duration()});
    } catch { /* Filters can retire a cluster while it is expanding. */ }
  });
  map.on('mousemove',event => {
    if (map.getLayer('pins')) map.getCanvas().style.cursor = map.queryRenderedFeatures(event.point,{layers:['groups','pins','venue-names']}).length ? 'pointer' : '';
  });
  map.on('dragstart',() => { inOverview = false; });
  map.on('zoomstart',e => { if (e.originalEvent) inOverview = false; });
  map.on('resize',() => { if (inOverview && matches.length) map.fitBounds(boundsFor(matches),{...fitOptions(),pitch:map.getPitch(),duration:0}); });
  map.on('pitchend',() => {
    const tilted = map.getPitch() > 1;
    byId('btn-tilt').textContent = tilted ? '2D' : '3D';
    byId('btn-tilt').setAttribute('aria-label','Switch to '+(tilted ? '2D' : '3D')+' view');
  });
  byId('btn-tilt').addEventListener('click',() => setTilt(map.getPitch() <= 1));
}

async function getData(file) {
  const response = await fetch(file+'?v=20261208books');
  if (!response.ok) throw Error('Unable to load '+file);
  return response.json();
}

byId('guide-button').onclick = () => byId('guide').showModal();
byId('filter-button').onclick = () => compare.showModal();
byId('extent').onclick = fitMatches;
byId('show-map').onclick = () => { compare.close(); fitMatches(); };
byId('reset').onclick = () => { form.reset(); refresh(); fitMatches(); };
form.addEventListener('change',() => { refresh(); fitMatches(); });
form.addEventListener('submit',event => event.preventDefault());
byId('rows').addEventListener('click',event => {
  const button = event.target.closest('[data-venue]');
  if (button) openVenue(button.dataset.venue,true);
});
card.addEventListener('click',event => {
  if (event.target.closest('.card-close')) byId('filter-button').focus({preventScroll:true});
});

async function init() {
  try {
    venues = await getData('venues.json');
  } catch {
    byId('filter-button').disabled = true;
    notice('The venue list could not load. Reload the guide to try again.',true);
    return;
  }
  const towns = [...new Set(venues.map(venue => venue.town))].sort();
  towns.forEach(town => form.elements.town.add(new Option(town,town)));
  refresh();
  try {
    startMap();
  } catch {
    byId('extent').disabled = byId('btn-tilt').disabled = true;
    notice('The map could not open. Use Filters & table to find places and directions.');
  }
  try {
    outlines = await getData('outlines.geojson');
    map?.getSource('outlines')?.setData(visibleOutlines());
  } catch { /* Venue pins and the comparison table also work without course outlines. */ }
}
init();

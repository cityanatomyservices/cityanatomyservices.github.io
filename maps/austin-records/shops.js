import {createStopPopup} from '/webtour/stop-popup.js';
import {shoppingStyle,colors} from './style.js?v=20261206r';

const $ = id => document.getElementById(id);
const form = $('filters'), sheet = $('compare'), card = $('card');
const formats = {lp:'Vinyl LPs',single:'45s / 7-inch',shellac:'78 rpm',cd:'CDs',tape:'Cassettes'};
const genres = {wide:'Broad selection',texas:'Austin & Texas artists',blues:'Blues',country:'Country & folk',jazz:'Jazz',
  soul:'Soul, funk & R&B',rock:'Rock & indie',punk:'Punk & hardcore',metal:'Metal',hiphop:'Hip-hop',
  electronic:'Electronic & DJ',world:'International & reggae',latin:'Tejano & Latin',pop:'Pop',kpop:'K-pop',scores:'Soundtracks'};
const condition = {new:'New',used:'Used'};
const features = {sell:'Buys collections',gear:'Hi-fi & turntables',rare:'Collectible pressings',events:'In-store events',host:'Inside another venue',appointment:'By appointment'};
const categoryClass = {'Record shop':'record','Music section':'section','Album shop':'album'};
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const textList = (keys,labels) => keys.map(key=>labels[key]).join(' · ');
const link = (url,label) => '<a href="'+escape(url)+'" target="_blank" rel="noopener">'+escape(label)+'</a>';
const fold = value => value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f’']/g,'').replace(/[-‑–]/g,'');
const duration = () => matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 420;
let shops = [], matches = [], map, popup, overview = false;
const searchText = new Map();

function point(shop) {
  return {type:'Feature',geometry:{type:'Point',coordinates:shop.coordinates},
    properties:{id:shop.id,kind:shop.kind,letter:shop.kind[0],name:shop.name}};
}
function pointSet() { return {type:'FeatureCollection',features:matches.map(point)}; }
function hideCard() { popup?.hide(); card.hidden = true; }
function options(select,entries) {
  for (const [value,label] of entries) select.add(new Option(label,value));
}
function refresh() {
  const {kind,area,genre,stock,format,feature,distance,query} = Object.fromEntries(new FormData(form));
  const words = fold(query.trim()).split(/\s+/).filter(Boolean);
  matches = shops.filter(shop =>
    (!kind || kind === shop.kind) && (!area || area === shop.area) && (!genre || shop.genres.includes(genre))
    && (!stock || shop.stock.includes(stock)) && (!format || shop.formats.includes(format))
    && (!feature || shop.features.includes(feature))
    && (!distance || shop.miles <= Number(distance)) && words.every(word=>searchText.get(shop.id).includes(word)));
  $('bar-count').textContent = matches.length;
  $('result-count').textContent = matches.length+' of '+shops.length+' shops';
  $('empty').hidden = matches.length > 0;
  $('rows').innerHTML = matches.map(shop => '<tr><th scope="row"><button type="button" data-shop="'+escape(shop.id)+'"><i aria-hidden="true" class="swatch '+categoryClass[shop.kind]+'"></i>'+escape(shop.name)
    +'</button><small class="mobile-details">'+escape(shop.area+' · '+shop.kind)+'</small></th><td>'+escape(shop.area)+'</td><td>'+escape(shop.kind)
    +'</td><td>'+escape(textList(shop.formats,formats))+'</td><td>'+shop.miles.toFixed(1)+'</td></tr>').join('');
  map?.getSource('shops')?.setData(pointSet());
}
function bounds() {
  const b = new maplibregl.LngLatBounds();
  matches.forEach(shop => b.extend(shop.coordinates));
  return b;
}
function fitOptions() {
  const wide = innerWidth > 800;
  return {padding:{top:wide ? 55 : Math.min(100,innerHeight*.23),left:wide ? 282 : 46,right:26,bottom:Math.min(85,innerHeight*.22)},
    bearing:0,pitch:0,maxZoom:16,retainPadding:false};
}
function fit(animate = true) {
  hideCard();
  overview = true;
  if (map && matches.length) map.fitBounds(bounds(),{...fitOptions(),duration:animate ? duration() : 0});
}
function detail(shop) {
  const row = (name,value) => value ? '<dt>'+name+'</dt><dd>'+escape(value)+'</dd>' : '';
  const [lon,lat] = shop.coordinates;
  const osm = 'https://www.openstreetmap.org/'+(shop.osm || '?mlon='+lon+'&mlat='+lat+'#map=18/'+lat+'/'+lon);
  const address = shop.address+', '+shop.town+', TX';
  const links = [link('https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(address),'Directions'),
    link(shop.site,'Shop information'),link(osm,'OpenStreetMap')];
  if (shop.reference && shop.reference !== shop.site) links.push(link(shop.reference,'Further reading'));
  if (shop.position === 'Census street address') links.push(link('https://geocoding.geo.census.gov/geocoder/','Address source'));
  return '<header class="card-head"><div><small>'+escape(shop.kind+' · '+shop.area)+'</small><h2>'+escape(shop.name)
    +'</h2></div><button type="button" class="card-close" aria-label="Close shop details">×</button></header><div class="venue-copy"><p>'+escape(shop.note)
    +'</p><dl>'+row('Address',address)+row('Formats',textList(shop.formats,formats))+row('Genre focus',textList(shop.genres,genres))
    +row('Condition',textList(shop.stock,condition))+row('Shopping',textList(shop.features,features))
    +row('Downtown',shop.miles.toFixed(1)+' mi straight-line')+row('Map pin',shop.position)+'</dl></div><nav class="card-links" aria-label="Shop directions and sources">'+links.join('')+'</nav>';
}
function openShop(id,focus = false) {
  const shop = matches.find(s => s.id === id);
  if (!shop) return;
  if (sheet.open) sheet.close();
  overview = false;
  card.style.setProperty('--marker',colors[shop.kind]);
  if (map && popup) {
    map.easeTo({center:shop.coordinates,zoom:Math.max(16,map.getZoom()),duration:duration()});
    popup.show(point(shop),detail(shop));
  } else {
    card.innerHTML = detail(shop);
    card.hidden = false;
    card.querySelector('.card-close').onclick = hideCard;
  }
  if (focus) card.querySelector('.card-close').focus({preventScroll:true});
}
function tilt(enabled) { map?.easeTo({pitch:enabled ? 52 : 0,duration:duration()}); }
function startMap(requested) {
  map = new maplibregl.Map({container:'map',style:shoppingStyle(),center:[-97.75135,30.27625],zoom:16.6,pitch:52,maxPitch:65,attributionControl:{compact:true}});
  popup = createStopPopup(card,map);
  map.on('style.load',() => {
    map.getSource('shops').setData(pointSet());
    window.AustinMapUI?.mount(map,{tour:true,extent:()=>fit(),setTilt:tilt,beforeLayer:'shop-groups'});
    if (requested) openShop(requested);
  });
  const layers = ['shop-groups','shop-pins','shop-names'];
  const hits = event => map.getLayer('shop-pins') ? map.queryRenderedFeatures(event.point,{layers}) : [];
  map.on('click',async event => {
    const hit = hits(event)[0];
    if (!hit) { hideCard(); return; }
    if (!hit.properties.cluster) { openShop(hit.properties.id); return; }
    try {
      const zoom = await map.getSource('shops').getClusterExpansionZoom(hit.properties.cluster_id);
      overview = false; hideCard();
      map.easeTo({center:hit.geometry.coordinates,zoom,duration:duration()});
    } catch { /* A filter may replace the cluster during the lookup. */ }
  });
  map.on('mousemove',event=>{ map.getCanvas().style.cursor = hits(event).length ? 'pointer' : ''; });
  map.on('dragstart',()=>{ overview = false; });
  map.on('zoomstart',event=>{ if (event.originalEvent) overview = false; });
  map.on('resize',()=>{ if (overview && matches.length) fit(false); });
  map.on('pitchend',()=>{
    const next = map.getPitch() > 1 ? '2D' : '3D';
    $('btn-tilt').textContent = next; $('btn-tilt').setAttribute('aria-label','Switch to '+next+' view');
  });
}
function notice(message) { $('notice').textContent = message; $('notice').hidden = false; }
function updateFilters() { refresh(); fit(false); }
$('guide-button').onclick = ()=>$('guide').showModal();
$('filter-button').onclick = ()=>sheet.showModal();
$('extent').onclick = ()=>fit();
$('show-map').onclick = ()=>{ sheet.close(); fit(); };
$('btn-tilt').onclick = ()=>tilt(map.getPitch() <= 1);
$('reset').onclick = ()=>{ form.reset(); updateFilters(); };
form.addEventListener('submit',event=>event.preventDefault());
form.addEventListener('change',event=>{ if (event.target.tagName === 'SELECT') updateFilters(); });
form.elements.query.addEventListener('input',updateFilters);
$('rows').addEventListener('click',event=>{
  const button = event.target.closest('[data-shop]');
  if (button) openShop(button.dataset.shop,true);
});
card.addEventListener('click',event=>{ if (event.target.closest('.card-close')) $('filter-button').focus({preventScroll:true}); });

async function init() {
  try {
    const response = await fetch('shops.json?v=20261208books');
    if (!response.ok) throw Error();
    shops = await response.json();
  } catch {
    $('filter-button').disabled = $('extent').disabled = $('btn-tilt').disabled = true;
    notice('The shop list could not load. Reload the guide to try again.'); return;
  }
  for (const shop of shops) searchText.set(shop.id,fold([shop.name,shop.area,shop.town,shop.address,shop.kind,shop.note,textList(shop.genres,genres),textList(shop.stock,condition),textList(shop.features,features),textList(shop.formats,formats)].join(' ')));
  options(form.elements.area,[...new Set(shops.map(s=>s.area))].sort().map(v=>[v,v]));
  options(form.elements.genre,Object.entries(genres));
  options(form.elements.stock,Object.entries(condition));
  options(form.elements.feature,Object.entries(features));
  options(form.elements.format,Object.entries(formats));
  refresh();
  const requested = new URLSearchParams(location.search).get('shop');
  try { startMap(requested); }
  catch {
    $('extent').disabled = $('btn-tilt').disabled = true;
    notice('The map could not open. Use Filters & table for shops and directions.');
    if (requested) openShop(requested);
  }
}
init();

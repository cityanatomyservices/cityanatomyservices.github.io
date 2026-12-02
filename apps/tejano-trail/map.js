import {createStopPopup} from '/webtour/stop-popup.js';
import {createWatch, geolocationAvailable, getFix} from '/webtour/geo.js';
import {evaluatePosition} from '/webtour/engine.js';
import {advanceDistance, clearLastReading, createDistanceSession, formatMiles} from '/webtour/distance.js';

const $ = id => document.getElementById(id);
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const duration = ms => reduced.matches ? 0 : ms;
const storyUrl = id => 'stop/?site=' + encodeURIComponent(id);
let noticeTimer;
function notice(message) {
  $('message').textContent = message;
  $('message').hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { $('message').hidden = true; }, 4500);
}
$('btn-info').onclick = () => $('about').showModal();

async function initialize() {
  const response = await fetch('trail.json');
  if (!response.ok) throw Error('Could not load the trail.');
  const {stops, routes} = await response.json();
  const byId = new Map(stops.map(stop => [stop.id, stop]));
  const storageKey = 'austin-tejano-trails-visits-v1';
  function readVisits() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      return new Set(Array.isArray(saved) ? saved.filter(id => byId.has(id)) : []);
    } catch { return new Set(); }
  }
  let visited = readVisits();
  const points = stops.map(stop => ({
    type: 'Feature', geometry: {type: 'Point', coordinates: stop.coordinates},
    properties: {id: stop.id, number: stop.number, geofence_radius_m: 32}
  }));
  const pointById = new Map(points.map(point => [point.properties.id, point]));
  const collection = {type: 'FeatureCollection', features: points};
  let map, popup;
  let route = 'walk';
  function closePicker(focus = false) {
    $('picker').hidden = true;
    $('chip').setAttribute('aria-expanded', 'false');
    if (focus) $('chip').focus();
  }
  function showStop(id) {
    const stop = byId.get(id);
    if (!stop) return;
    closePicker();
    if (!map || !popup) {
      window.top.location.href = storyUrl(id);
      return;
    }
    const content = '<div class="card-head"><div><div class="meta">Stop ' + stop.number + ' · ' + escape(stop.category) +
      '</div><h2>' + escape(stop.name) + '</h2></div><button class="card-close x" aria-label="Close stop">×</button></div>' +
      '<div class="preview"><img alt="Street map around ' + escape(stop.name) + '" src="media/' + id + '.webp">' +
      '<span class="num pin">' + stop.number + '</span><a class="osm" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>' +
      '<button class="replay" type="button">↻ Replay map</button></div><a class="story-link" target="_top" href="' + storyUrl(id) + '">Read about this stop →</a>';
    const alreadyOpen = popup.stopId === id;
    popup.show(pointById.get(id), content, null);
    if (!alreadyOpen) {
      const img = $('card').querySelector('img');
      const replay = $('card').querySelector('.replay');
      function play() {
        if (reduced.matches) return;
        img.getAnimations().forEach(animation => animation.cancel());
        img.animate([{transform:'scale(1)'}, {transform:'scale(1.48)'}],
          {duration:2400, easing:'ease-in-out', fill:'forwards'});
      }
      replay.hidden = reduced.matches;
      replay.onclick = play;
      if (img.complete) play(); else img.onload = play;
      $('card').querySelector('.card-close').focus({preventScroll:true});
    }
    map.easeTo({center:stop.coordinates, zoom:Math.max(map.getZoom(),16.3), duration:duration(620)});
  }
  function syncVisits() {
    $('chip-count').textContent = visited.size;
    for (const point of points) point.properties.visited = visited.has(point.properties.id);
    map?.getSource('trail-stops')?.setData(collection);
    const fragment = document.createDocumentFragment();
    for (const stop of stops) {
      const button = document.createElement('button');
      const done = visited.has(stop.id);
      button.className = 'picker-row' + (done ? ' is-visited' : '');
      button.innerHTML = '<span class="num">' + stop.number + '</span><span>' + escape(stop.name) +
        '<small>' + (done ? '✓ Visited · ' : '') + escape(stop.address) + '</small></span>';
      button.onclick = () => showStop(stop.id);
      fragment.append(button);
    }
    $('picker').replaceChildren(fragment);
  }
  syncVisits();
  $('chip-total').textContent = stops.length;
  $('chip').onclick = () => {
    if (!$('picker').hidden) return closePicker(true);
    popup?.hide();
    $('picker').hidden = false;
    $('chip').setAttribute('aria-expanded','true');
    $('picker').querySelector('button')?.focus();
  };
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('picker').hidden) closePicker(true);
  });
  document.addEventListener('pointerdown', e => {
    if (!$('picker').hidden && !e.target.closest('#picker,#chip')) closePicker();
  });
  window.addEventListener('storage', e => { if (e.key === storageKey) { visited = readVisits(); syncVisits(); } });

  const bounds = stops.reduce((b, s) => b.extend(s.coordinates), new maplibregl.LngLatBounds());
  for (const feature of routes.features) for (const xy of feature.geometry.coordinates) bounds.extend(xy);
  map = new maplibregl.Map({
    container:'map', style:'https://tiles.openfreemap.org/styles/positron',
    center:[-97.727,30.256], zoom:14, maxPitch:65, attributionControl:{compact:true}
  });
  popup = createStopPopup($('card'), map);
  function extent(ms = 480) {
    const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--site-header-height')) || 48;
    map.fitBounds(bounds, {padding:{top:top + 58,bottom:76,left:50,right:22}, maxZoom:15.8,
      bearing:0,pitch:0,duration:duration(ms),retainPadding:false});
  }
  extent(0);
  const tilt = value => map.easeTo({pitch:value ? 52 : 0,duration:duration(450)});
  function syncTilt() {
    const pitched = map.getPitch() > 1;
    $('btn-tilt').textContent = pitched ? '2D' : '3D';
    $('btn-tilt').setAttribute('aria-label', pitched ? 'Switch to 2D view' : 'Switch to 3D view');
    if (map.getLayer('trail-buildings')) map.setLayoutProperty('trail-buildings','visibility',pitched ? 'visible' : 'none');
  }
  map.on('pitchend',syncTilt);
  $('btn-tilt').onclick = () => tilt(map.getPitch() <= 1);
  function setRoute() {
    const music = route === 'music';
    $('btn-travel').textContent = music ? 'Music' : 'Walk';
    $('btn-travel').setAttribute('aria-label', music ? 'Show walking loops' : 'Show the Music Legends route');
    $('route-name').textContent = music ? 'Music Legends route' : 'Walking loops 1A & 1B';
    $('key').classList.toggle('music',music);
    for (const id of ['trail-casing','trail-line']) {
      if (map.getLayer(id)) map.setFilter(id,['==',['get','mode'],route]);
    }
  }
  $('btn-travel').onclick = () => { route = route === 'walk' ? 'music' : 'walk'; setRoute(); };
  let positionMarker;
  function markLocation(reading) {
    if (!positionMarker) {
      const dot = document.createElement('div');
      dot.className = 'gps-dot';
      dot.setAttribute('aria-label','Your location');
      positionMarker = new maplibregl.Marker({element:dot});
    }
    positionMarker.setLngLat([reading.longitude,reading.latitude]).addTo(map);
  }
  async function locate() {
    try {
      const reading = await getFix();
      markLocation(reading);
      map.easeTo({center:[reading.longitude,reading.latitude],zoom:16,duration:duration(500)});
    } catch { notice('Location is unavailable. Check your browser’s location permission.'); }
  }
  let session = createDistanceSession(), counters = {};
  function renderDistance() {
    const button = $('distance');
    button.classList.toggle('active',watch.running);
    button.setAttribute('aria-pressed',String(watch.running));
    button.querySelector('.pill-value').textContent = formatMiles(session.totalMeters);
    button.querySelector('.pill-value').hidden = !watch.running && !session.totalMeters;
    button.querySelector('.pill-hint').textContent = watch.running ? 'Pause tracking' : 'Track distance';
  }
  function pause() {
    watch.stop();
    session = clearLastReading(session);
    counters = {};
    renderDistance();
  }
  const watch = createWatch({
    onReading(reading) {
      session = advanceDistance(session,reading);
      renderDistance();
      if (reading.accuracyM > 50) { counters = {}; return; }
      markLocation(reading);
      const next = evaluatePosition(reading, points, id => visited.has(id), counters);
      counters = next.counters;
      if (!next.fired.length) return;
      for (const id of [...readVisits(), ...next.fired]) visited.add(id);
      try { localStorage.setItem(storageKey, JSON.stringify([...visited])); } catch { /* session-only visits */ }
      syncVisits();
      notice('Visited ' + next.fired.map(id => byId.get(id).name).join(' and '));
    },
    onError(error) { if (error.code === 1) pause(); notice(error.code === 1 ? 'Allow location in your browser to track this tour.' : 'Waiting for a reliable location.'); }
  });
  $('distance').onclick = () => {
    if (watch.running) return pause();
    if (!geolocationAvailable()) { notice('This browser does not provide location.'); return; }
    watch.start();
    renderDistance();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { session = clearLastReading(session); counters = {}; }
  });
  window.addEventListener('pagehide',pause);

  function addLayers() {
    if (map.getSource('openmaptiles')) {
      map.addLayer({id:'trail-buildings',type:'fill-extrusion',source:'openmaptiles','source-layer':'building',minzoom:14,
        layout:{visibility:'none'},paint:{'fill-extrusion-color':'#c0ad92','fill-extrusion-opacity':0.7,
          'fill-extrusion-height':['coalesce',['get','render_height'],5],'fill-extrusion-base':['coalesce',['get','render_min_height'],0]}});
    }
    map.addSource('trail-routes',{type:'geojson',data:routes});
    for (const [id,width,color] of [['trail-casing',7,'#fff8eb'],['trail-line',3.7,
      ['match',['get','name'],'Walking loop 1A','#9b482d','Walking loop 1B','#c16b35','#21686c']]]) {
      map.addLayer({id,type:'line',source:'trail-routes',layout:{'line-cap':'round','line-join':'round'},
        paint:{'line-color':color,'line-width':width}});
    }
    setRoute();
    map.addSource('trail-stops',{type:'geojson',data:collection,cluster:true,clusterRadius:24,clusterMaxZoom:16});
    const clustered = ['has','point_count'];
    map.addLayer({id:'trail-pins',type:'circle',source:'trail-stops',
      paint:{'circle-radius':['case',clustered,16,12],'circle-color':['case',clustered,'#284f49',['==',['get','visited'],true],'#287867','#82412e'],
        'circle-stroke-color':'#fffaf1','circle-stroke-width':2}});
    map.addLayer({id:'trail-numbers',type:'symbol',source:'trail-stops',
      layout:{'text-field':['case',clustered,['concat',['to-string',['get','point_count']],'+'],['to-string',['get','number']]],
        'text-font':['Noto Sans Bold'],'text-size':12,'text-allow-overlap':true,'text-ignore-placement':true},
      paint:{'text-color':'#fffaf1'}});
    map.on('click','trail-pins',async e => {
      const f = e.features[0];
      if (!f.properties.cluster) return showStop(f.properties.id);
      popup.hide();
      const zoom = await map.getSource('trail-stops').getClusterExpansionZoom(f.properties.cluster_id);
      map.easeTo({center:f.geometry.coordinates,zoom:zoom+0.3,duration:duration(420)});
    });
    map.on('mouseenter','trail-pins',() => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave','trail-pins',() => { map.getCanvas().style.cursor = ''; });
    window.AustinMapUI?.mount(map,{tour:true,locate,extent:() => { popup.hide(); extent(); },setTilt:tilt});
    const id = new URLSearchParams(location.search).get('stop');
    if (byId.has(id)) showStop(id);
  }
  map.on('load',addLayers);
  map.on('error',e => { if (!e.sourceId && !map.getStyle()?.layers) notice('The map could not load. Use the stop list to explore.'); });
}
initialize().catch(() => {
  notice('The map could not load. Open tour information to browse all stop stories.');
});

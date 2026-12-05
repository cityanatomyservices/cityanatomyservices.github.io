import {createStopPopup} from '/webtour/stop-popup.js';
import {createWatch, geolocationAvailable, getFix} from '/webtour/geo.js';
import {evaluatePosition} from '/webtour/engine.js';
import {advanceDistance, clearLastReading, createDistanceSession, formatMiles} from '/webtour/distance.js';
import {heritageStyle, addTourLayers} from '/webtour/heritage-style.js?v=20261205a';

const $ = id => document.getElementById(id);
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const duration = ms => reduced.matches ? 0 : ms;
const storyUrl = id => 'stop/?site=' + encodeURIComponent(id);
const storageKey = 'austin-tejano-trails-visits-v1';
const themeColors = {
  'Music Legends':'#97412c', 'Music':'#97412c', 'Music venue':'#97412c',
  'Public art':'#88571a', 'Culture':'#88571a', 'Church':'#754d74',
  'Park':'#356346', 'Recreation':'#356346', 'Garden':'#356346',
  'Education':'#355a78', 'Library':'#355a78', 'Housing':'#855537',
  'Historic home':'#855537', 'Historic district':'#855537'
};
const stopColor = stop => themeColors[stop.category] || '#176551';
const outings = {
  walk: {name:'Walking loops 1A & 1B', detail:'East Austin · Tejano Healthy Walking Trail',
    description:'Explore the two walking loops from East Second and Comal.', cover:'east-austin-neighborhood-center'},
  music: {name:'Music Legends route', detail:'East Austin · Trail of Tejano Music Legends',
    description:'Follow the City’s outline for the longer music trail.', cover:'johnny-degollado-pavilion'}
};

let noticeTimer;
function notice(message) {
  $('notice').textContent = message;
  $('notice').hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { $('notice').hidden = true; }, 4500);
}
function mapUnavailable() {
  clearTimeout(noticeTimer);
  $('notice').innerHTML = 'Map unavailable. <a href="stop/" target="_top">Browse the stop stories</a>.';
  $('notice').hidden = false;
}
$('btn-info').onclick = () => $('about').showModal();

async function initialize() {
  const response = await fetch('trail.json');
  if (!response.ok) throw Error('Could not load the trail.');
  const {stops, routes} = await response.json();
  const byId = new Map(stops.map(stop => [stop.id, stop]));
  const points = stops.map(stop => ({
    type:'Feature', geometry:{type:'Point', coordinates:stop.coordinates},
    properties:{id:stop.id, number:stop.number, name:stop.name, color:stopColor(stop), geofence_radius_m:32}
  }));
  const pointById = new Map(points.map(point => [point.properties.id, point]));
  const query = new URLSearchParams(location.search);
  let map, popup, ready = false;
  let route = query.get('route') === 'music' ? 'music' : 'walk';
  let tab = 'outings';
  function readVisits() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      return new Set(Array.isArray(saved) ? saved.filter(id => byId.has(id)) : []);
    } catch { return new Set(); }
  }
  let visited = readVisits();
  function syncVisits() {
    $('chip-count').textContent = visited.size;
    if (ready) map.setFilter('outing-pins',['in',['get','id'],['literal',[...visited]]]);
    if ($('browse').open && tab === 'stops') drawDirectory();
  }
  window.addEventListener('storage', e => {
    if (e.key === storageKey || e.key === null) { visited = readVisits(); syncVisits(); }
  });

  function showStop(id) {
    const stop = byId.get(id);
    if (!stop) return;
    if (!ready) {
      window.top.location.href = new URL(storyUrl(id), location.href).href;
      return;
    }
    const title = escape(stop.name);
    const point = pointById.get(id);
    const content = '<div class="card-head" style="--accent:' + stopColor(stop) + '"><div><small>Stop ' + stop.number + ' · ' + escape(stop.category) +
      '</small><h2>' + title + '</h2></div><button class="card-close" aria-label="Close stop">×</button></div>' +
      '<div class="stop-preview"><img class="card-image" alt="Street map around ' + title + '" src="media/' + id + '.webp">' +
      '<span class="dotnum pin" style="--accent:' + stopColor(stop) + '">' + stop.number + '</span>' +
      '<button class="replay" type="button">↻ Replay map</button></div>' +
      '<div class="card-summary"><strong>' + escape(stop.address) + '</strong><p>' + escape(stop.description) + '</p></div>' +
      '<a class="story-link" target="_top" href="' + storyUrl(id) + '">Read the story →</a>' +
      '<a class="pop-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">Street map · © OpenStreetMap contributors</a>';
    if (popup.stopId !== id) {
      popup.show(point, content);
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

  function drawDirectory() {
    document.querySelectorAll('[data-tab]').forEach(button =>
      button.setAttribute('aria-pressed', String(button.dataset.tab === tab)));
    $('search').hidden = tab !== 'stops';
    if (tab === 'outings') {
      $('results').innerHTML = Object.entries(outings).map(([id, outing]) =>
        '<button data-route="' + id + '" aria-current="' + (route === id) + '"><img class="thumb" alt="" src="media/' + outing.cover +
        '.webp"><span><strong>' + escape(outing.name) + '</strong><small>' + escape(outing.description) + '</small></span></button>').join('');
    } else {
      const term = $('search').value.trim().toLocaleLowerCase();
      const matches = stops.filter(stop => [stop.number, stop.name, stop.address, stop.category].join(' ').toLocaleLowerCase().includes(term));
      $('results').innerHTML = matches.map(stop =>
        '<button data-stop="' + stop.id + '"><span class="dotnum" style="--accent:' + stopColor(stop) + '">' + stop.number +
        '</span><span><strong>' + escape(stop.name) + '</strong><small>' + (visited.has(stop.id) ? '✓ Visited · ' : '') +
        escape(stop.address) + ' · ' + escape(stop.category) + '</small></span></button>').join('') || '<p class="empty">No stops match your search.</p>';
    }
    $('results').scrollTop = 0;
  }
  function directory(which) {
    tab = which;
    drawDirectory();
    if (!$('browse').open) $('browse').showModal();
  }
  $('chip-total').textContent = stops.length;
  $('routes-button').onclick = () => directory('outings');
  $('chip').onclick = () => directory('stops');
  $('tabs').onclick = e => { if (e.target.dataset.tab) directory(e.target.dataset.tab); };
  $('search').oninput = drawDirectory;
  $('results').onclick = e => {
    const button = e.target.closest('button');
    if (!button) return;
    $('browse').close();
    if (button.dataset.stop) return showStop(button.dataset.stop);
    route = button.dataset.route;
    syncRoute();
    if (ready) {
      const lines = routes.features.filter(f => f.properties.mode === route);
      fit(lines.flatMap(f => f.geometry.coordinates), map.getPitch());
    }
  };
  function syncRoute() {
    const music = route === 'music';
    $('route-name').textContent = outings[route].name;
    $('route-detail').textContent = outings[route].detail;
    $('mast').style.setProperty('--route-color', music ? '#ab442c' : '#13725e');
    $('line-label').textContent = music ? 'Music route' : 'Loop 1A';
    $('loop-b-key').hidden = music;
    $('btn-travel').textContent = music ? 'Music' : 'Walk';
    $('btn-travel').setAttribute('aria-label', music ? 'Show walking loops' : 'Show the Music Legends route');
    if (ready) {
      for (const id of ['route-edge','route-path']) map.setFilter(id,['==',['get','mode'],route]);
    }
  }
  $('btn-travel').onclick = () => { route = route === 'walk' ? 'music' : 'walk'; syncRoute(); };
  syncRoute();
  syncVisits();

  const wholeTrail = [...stops.map(s => s.coordinates), ...routes.features.flatMap(f => f.geometry.coordinates)];
  function fit(coordinates, pitch = 0) {
    popup.hide();
    const bounds = coordinates.reduce((box, xy) => box.extend(xy), new maplibregl.LngLatBounds());
    const narrow = innerWidth <= 650;
    map.fitBounds(bounds, {padding:{top:narrow ? 116 : 48, bottom:76, left:narrow ? 52 : 312, right:30},
      maxZoom:16, pitch, bearing:0, duration:duration(480), retainPadding:false});
  }
  $('overview').onclick = () => { $('browse').close(); if (ready) fit(wholeTrail); };
  map = new maplibregl.Map({container:'map', style:heritageStyle(), center:stops[0].coordinates,
    zoom:innerWidth <= 650 ? 15 : 15.7, pitch:57, bearing:-13, maxPitch:70, attributionControl:{compact:true},
    canvasContextAttributes:{antialias:true}});
  popup = createStopPopup($('card'),map);
  const tilt = on => map.easeTo({pitch:on ? 57 : 0, duration:duration(450)});
  function syncTilt() {
    const pitched = map.getPitch() > 1;
    $('btn-tilt').textContent = pitched ? '2D' : '3D';
    $('btn-tilt').setAttribute('aria-label', pitched ? 'Switch to 2D view' : 'Switch to 3D view');
    if (ready) map.setLayoutProperty('buildings','visibility',pitched ? 'visible' : 'none');
  }
  map.on('pitchend',syncTilt);
  $('btn-tilt').onclick = () => tilt(map.getPitch() <= 1);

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


  map.once('load', () => {
    addTourLayers(map, null, points, routes, 15);
    map.setPaintProperty('route-path','line-color',['match',['get','name'],'Walking loop 1A','#13725e','#ab442c']);
    ready = true;
    syncRoute(); syncTilt(); syncVisits();
    const hits = position => map.queryRenderedFeatures(position, {layers:['pins','numbers','stop-names','groups','group-count']});
    map.on('click', async e => {
      const feature = hits(e.point)[0];
      if (!feature) return popup.hide();
      if (!feature.properties.cluster) return showStop(feature.properties.id);
      popup.hide();
      const zoom = await map.getSource('stops').getClusterExpansionZoom(feature.properties.cluster_id);
      map.easeTo({center:feature.geometry.coordinates, zoom:zoom + .3, duration:duration(420)});
    });
    map.on('mousemove', e => { map.getCanvas().style.cursor = hits(e.point).length ? 'pointer' : ''; });
    window.AustinMapUI?.mount(map,{tour:true, locate, extent:() => fit(wholeTrail), setTilt:tilt, beforeLayer:'footprints'});
    const id = query.get('stop');
    if (byId.has(id)) showStop(id);
    else if (query.get('route') === 'music') fit(routes.features.find(f => f.properties.mode === 'music').geometry.coordinates, 57);
  });
  map.on('error', e => { if (!ready && !e.sourceId && !map.getStyle()?.layers?.length) mapUnavailable(); });
}
initialize().catch(error => { console.error(error); mapUnavailable(); });

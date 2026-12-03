import {createStopPopup} from '/webtour/stop-popup.js';
import {evaluatePosition, metersToStop} from '/webtour/engine.js';
import {createWatch, getFix, geolocationAvailable} from '/webtour/geo.js';
import {advanceDistance, clearLastReading, createDistanceSession, formatMiles} from '/webtour/distance.js';
import {nightStyle} from './night-style.js';

const $ = id => document.getElementById(id);
const progressKey = document.documentElement.dataset.progressKey || 'austin-' + location.pathname.split('/').filter(Boolean).at(-2) + '-v1';
const distanceKey = progressKey + '-distance';
const trackingKey = progressKey + '-tracking';
const radius = 28;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const duration = ms => motion.matches ? 0 : ms;
const story = id => 'stop/' + encodeURIComponent(id) + '/';
let timer;
function notify(text) {
  $('message').textContent = text;
  $('message').hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => { $('message').hidden = true; }, 4300);
}
function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}
function button(text, action, className) {
  const el = element('button',text,className);
  el.type = 'button';
  el.onclick = action;
  return el;
}
async function data(path) {
  const response = await fetch(path);
  if (!response.ok) throw Error('Tour data could not load');
  return response.json();
}
$('btn-info').onclick = () => $('about').showModal();

async function mount() {
  const [stops,routes] = await Promise.all([data('stops.json'),data('routes.json')]);
  const byId = new Map(stops.map((stop,index) => {
    stop.number = index + 1;
    return [stop.id,stop];
  }));
  // 1 means the sidewalk check-in has fired, 2 means its clue is solved.
  function readProgress() {
    try {
      const raw = JSON.parse(localStorage.getItem(progressKey)) || {};
      return Object.fromEntries(Object.entries(raw).filter(([id,n]) => byId.has(id) && (n === 1 || n === 2)));
    } catch { return {}; }
  }
  let progress = readProgress();
  const points = stops.map(s => ({type:'Feature',geometry:{type:'Point',coordinates:s.coordinates},
    properties:{id:s.id,geofence_radius_m:radius}}));
  let map, popup, userPosition, counters = {}, mode = 'walk';
  let session = createDistanceSession();
  try { session.totalMeters = Math.max(0,Number(sessionStorage.getItem(distanceKey)) || 0); } catch { /* session only */ }
  function saveDistance() {
    try { sessionStorage.setItem(distanceKey,String(session.totalMeters)); } catch { /* session only */ }
  }
  function record(id, state) {
    const saved = readProgress();
    for (const [key,value] of Object.entries(saved)) progress[key] = Math.max(progress[key] || 0,value);
    progress[id] = Math.max(progress[id] || 0,state);
    try { localStorage.setItem(progressKey,JSON.stringify(progress)); } catch { /* session only */ }
  }
  function renderProgress() {
    const visited = Object.keys(progress).length;
    const solved = Object.values(progress).filter(n => n === 2).length;
    $('chip-count').textContent = visited;
    $('progress-summary').textContent = visited + ' of ' + stops.length + ' stops visited · ' + solved + ' of ' + stops.length + ' clues solved on this device.';
    $('reset').hidden = !visited && !session.totalMeters;
    for (const node of document.querySelectorAll('[data-stop]')) {
      const id = node.dataset.stop;
      node.classList.toggle('visited', !!progress[id]);
      node.setAttribute('aria-label', (byId.get(id).puzzleName || byId.get(id).name) + (progress[id] === 2 ? ', clue solved' : progress[id] ? ', visited' : ''));
      const detail = node.querySelector('small');
      if (detail) detail.textContent = byId.get(id).address + (progress[id] === 2 ? ' · Clue solved' : progress[id] ? ' · Visited' : '');
    }
  }
  function closePicker(focus = false) {
    $('picker').hidden = true;
    $('chip').setAttribute('aria-expanded','false');
    if (focus) $('chip').focus();
  }
  function renderClue(stop) {
    const area = $('card').querySelector('.clue');
    if (!area) return;
    area.replaceChildren();
    if (stop.photo) {
      const solved = progress[stop.id] === 2;
      $('card').querySelector('h2').textContent = solved ? stop.name : stop.puzzleName;
      $('card').querySelector('.preview').classList.toggle('full-sign', solved);
    }
    if (!progress[stop.id]) {
      area.append(element('p',watch.running ? 'Reach the sidewalk pin to unlock the clue.' : 'Start tracking and visit the sidewalk pin to unlock the clue.','hint'));
      return;
    }
    if (progress[stop.id] === 2) {
      area.append(element('p','✓ Clue solved','solved'),element('p',stop.reveal));
      return;
    }
    const prompt = element('p',stop.clue);
    const choices = element('div',undefined,'choices');
    const feedback = element('p','','hint');
    feedback.setAttribute('role','status');
    stop.choices.forEach((choice,index) => choices.append(button(choice,event => {
      if (index !== stop.answer) {
        feedback.textContent = 'Try another answer.';
        event.currentTarget.disabled = true;
        return;
      }
      record(stop.id,2);
      renderProgress();
      renderClue(stop);
      if (stops.every(s => progress[s.id] === 2)) notify('All clues solved. Tour complete!');
    })));
    area.append(prompt,choices,feedback);
  }
  function openStop(stop) {
    closePicker();
    if (!popup) {window.top.location.href = new URL(story(stop.id),location.href).href;return;}
    const feature = points[stop.number-1];
    // The shared popup owns positioning, closing and cleanup. Tour-specific content
    // is placed with DOM text nodes so venue names and clues stay plain text.
    popup.show(feature,'<div class="card-head"><div><div class="meta"></div><h2></h2><div class="addr"></div></div><button class="card-close x" aria-label="Close stop">×</button></div><div class="preview"></div><section class="clue" aria-label="Stop clue"></section><a class="story-link" target="_top">Read the stop story</a>',null);
    const card = $('card');
    card.querySelector('.meta').textContent = 'STOP 0' + stop.number + '  /  ' + stop.category;
    card.querySelector('h2').textContent = stop.name;
    card.querySelector('.addr').textContent = stop.address;
    card.querySelector('.story-link').href = story(stop.id);
    const preview = card.querySelector('.preview');
    if (stop.photo) {
      const img = element('img');
      img.src = 'media/' + stop.id + '.jpg';
      img.alt = stop.photo.alt;
      const [left, top, width] = stop.photo.crop;
      // Crop coordinates are fractions of the original photograph's width.
      img.style.setProperty('--crop-width', (100 / width) + '%');
      img.style.setProperty('--crop-left', (-100 * left / width) + '%');
      img.style.setProperty('--crop-top', (-100 * top / width) + 'cqw');
      const credit = element('a', 'Photo · ' + stop.photo.creator, 'photo-credit');
      credit.href = story(stop.id) + '#photo-credit';
      credit.target = '_top';
      preview.replaceChildren(img, credit);
    } else {
      preview.innerHTML = '<img><span class="number"></span><a class="osm" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a><button class="replay">↻ Replay map</button>';
      preview.querySelector('.number').textContent = stop.number;
      const img = preview.querySelector('img');
      img.src = 'media/' + stop.id + '.webp';
      img.alt = 'Night street map at ' + stop.address;
      const play = () => {
        img.getAnimations().forEach(a => a.cancel());
        if (!motion.matches) img.animate([{transform:'scale(1)'},{transform:'scale(1.4)'}],{duration:2400,easing:'ease-in-out',fill:'forwards'});
      };
      const replay = preview.querySelector('.replay');
      replay.hidden = motion.matches;
      replay.onclick = play;
      if (img.complete) play(); else img.onload = play;
    }
    renderClue(stop);
    card.querySelector('.card-close').focus({preventScroll:true});
    map.easeTo({center:stop.coordinates,zoom:Math.max(16.6,map.getZoom()),duration:duration(450)});
  }
  function makeRow(stop) {
    const row = button('',() => openStop(stop),'picker-row');
    row.dataset.stop = stop.id;
    const caption = element('span',stop.puzzleName || stop.name);
    caption.append(element('small',stop.address));
    row.append(element('span',stop.number,'number'),caption);
    return row;
  }
  $('picker').replaceChildren(...stops.map(makeRow));
  $('chip').onclick = () => {
    if (!$('picker').hidden) return closePicker(true);
    popup?.hide();
    $('picker').hidden = false;
    $('chip').setAttribute('aria-expanded','true');
    $('picker').querySelector('button').focus();
  };
  document.addEventListener('keydown',e => {if (e.key === 'Escape' && !$('picker').hidden) closePicker(true);});
  document.addEventListener('pointerdown',e => {if (!e.target.closest('#picker,#chip')) closePicker();});
  $('btn-info').onclick = () => {renderProgress();$('confirm-reset').hidden = true;$('about').showModal();};
  $('reset').onclick = () => {$('confirm-reset').hidden = false;$('cancel-reset').focus();};
  $('cancel-reset').onclick = () => {$('confirm-reset').hidden = true;$('reset').focus();};
  $('clear-progress').onclick = () => {
    pause();
    progress = {};
    try {localStorage.removeItem(progressKey);} catch { /* session only */ }
    session = createDistanceSession();
    saveDistance();
    refresh();
    $('confirm-reset').hidden = true;
    notify('Tour progress cleared.');
  };
  function refresh() {
    renderProgress();
    renderDistance();
    if (popup?.stopId) renderClue(byId.get(popup.stopId));
  }
  window.addEventListener('storage',e => {if (e.key === progressKey || e.key === null) {progress = readProgress();refresh();}});
  function markLocation(reading) {
    if (!map) return;
    userPosition ||= new maplibregl.Marker({element:element('div',undefined,'gps-dot')});
    userPosition.setLngLat([reading.longitude,reading.latitude]).addTo(map);
  }
  async function locate() {
    try {
      const reading = await getFix();
      markLocation(reading);
      map.easeTo({center:[reading.longitude,reading.latitude],zoom:16.6,duration:duration(450)});
    } catch {notify('Location unavailable. Check location permission for Austin.chat.');}
  }
  let accuracyNote = '';
  function renderDistance() {
    $('distance').setAttribute('aria-pressed',String(watch.running));
    $('distance').classList.toggle('active',watch.running);
    const value = $('distance').querySelector('.pill-value');
    value.hidden = !watch.running && !session.totalMeters;
    value.textContent = formatMiles(session.totalMeters);
    $('distance').querySelector('.pill-hint').textContent = watch.running ? 'Pause tracking' : session.totalMeters ? 'Resume tracking' : 'Start tracking';
    $('gps-status').textContent = watch.running ? accuracyNote || 'Waiting for a GPS fix…' : 'Tracking is paused.';
  }
  function suspend() {
    watch.stop();
    session = clearLastReading(session);
    counters = {};
    accuracyNote = '';
    renderDistance();
  }
  function pause() {
    suspend();
    try {sessionStorage.removeItem(trackingKey);} catch { /* session only */ }
    if (popup?.stopId) renderClue(byId.get(popup.stopId));
  }
  const watch = createWatch({onReading(reading) {
    if (document.hidden) return;
    const accuracy = Math.round(reading.accuracyM);
    const reliable = Number.isFinite(accuracy) && accuracy <= radius;
    const nearest = Math.min(...points.map(s => metersToStop(reading,s)));
    accuracyNote = 'GPS ±' + accuracy + ' m · Closest pin ' + Math.round(nearest) + ' m' + (reliable ? '.' : '. Waiting for a more precise fix.');
    session = advanceDistance(session,reading);
    saveDistance();
    renderDistance();
    if (!reliable) {counters = {};return;}
    markLocation(reading);
    const next = evaluatePosition(reading,points,id => !!progress[id],counters);
    counters = next.counters;
    for (const id of next.fired) {
      record(id,1);
      renderProgress();
      openStop(byId.get(id));
      notify('Checked in · ' + (byId.get(id).puzzleName || byId.get(id).name));
    }
  },onError(error) {
    if (error.code === 1) pause();
    notify(error.code === 1 ? 'Allow location for Austin.chat to unlock sidewalk clues.' : 'Waiting for a GPS signal. Keep the map open.');
  }});
  $('distance').onclick = () => {
    if (watch.running) return pause();
    if (!geolocationAvailable()) return notify('Location tracking is unavailable in this browser.');
    try {sessionStorage.setItem(trackingKey,'1');} catch { /* session only */ }
    watch.start();refresh();
  };
  document.addEventListener('visibilitychange',() => {if (document.hidden) {session = clearLastReading(session);counters = {};}});
  // Coming back from a stop story in this tab continues an active walk.
  // Discard the old GPS fix so time away never adds a jump to the distance.
  function restoreTracking() {
    try {
      if (sessionStorage.getItem(trackingKey) === '1' && geolocationAvailable()) watch.start();
    } catch { /* tracking can still be started manually */ }
    refresh();
  }
  window.addEventListener('pagehide',suspend);
  window.addEventListener('pageshow',restoreTracking);
  restoreTracking();

  const bounds = new maplibregl.LngLatBounds();
  for (const path of routes.features) for (const xy of path.geometry.coordinates) bounds.extend(xy);
  const tourPitch = 52;
  map = new maplibregl.Map({container:'map',style:nightStyle(),bounds,pitch:tourPitch,maxPitch:65,attributionControl:{compact:true}});
  popup = createStopPopup($('card'),map);
  function extent(ms = 500, pitch = 0) {
    const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--site-header-height')) || 50;
    map.fitBounds(bounds,{padding:{top:header+113,right:60,bottom:122,left:60},maxZoom:17.45,
      pitch,bearing:0,duration:duration(ms),retainPadding:false});
  }
  extent(0,tourPitch);
  function setMode() {
    const bike = mode === 'bike';
    const meters = routes.features.find(f => f.properties.mode === mode).properties.meters;
    document.body.classList.toggle('bike',bike);
    $('btn-travel').textContent = bike ? 'Bike' : 'Walk';
    $('btn-travel').setAttribute('aria-label',bike ? 'Show walking route' : 'Show bike route');
    $('route-name').textContent = (bike ? 'Bike route' : 'Walking route') + ' · ' + formatMiles(meters);
    for (const id of ['route-halo','route-ink']) if (map.getLayer(id)) map.setFilter(id,['==',['get','mode'],mode]);
  }
  $('btn-travel').onclick = () => {mode = mode === 'walk' ? 'bike' : 'walk';setMode();};
  function tilt(pitched) {map.easeTo({pitch:pitched ? tourPitch : 0,duration:duration(450)});}
  $('btn-tilt').onclick = () => tilt(map.getPitch() <= 1);
  function syncTilt() {
    const pitched = map.getPitch() > 1;
    $('btn-tilt').textContent = pitched ? '2D' : '3D';
    $('btn-tilt').setAttribute('aria-label',pitched ? 'Switch to 2D view' : 'Switch to 3D view');
    if (map.getLayer('night-buildings')) map.setLayoutProperty('night-buildings','visibility',pitched ? 'visible' : 'none');
  }
  map.on('pitchend',syncTilt);
  for (const stop of stops) {
    const node = button('',() => openStop(stop),'map-stop' + ((stop.labelSide ? stop.labelSide === 'left' : stop.number <= 2) ? ' west' : ''));
    node.dataset.stop = stop.id;
    node.append(element('span',stop.number,'number'),element('span',stop.puzzleName || stop.short || stop.name,'label'));
    new maplibregl.Marker({element:node}).setLngLat(stop.coordinates).addTo(map);
  }
  renderProgress();
  const toggleLabels = () => $('map').classList.toggle('zoomed-out',map.getZoom()<14.8);
  map.on('zoomend',toggleLabels);
  toggleLabels();
  map.on('load',() => {
    map.addSource('tour-paths',{type:'geojson',data:routes});
    const palette = getComputedStyle(document.documentElement);
    const color = ['match',['get','mode'],'bike',palette.getPropertyValue('--bike-line').trim() || '#68f4e2',palette.getPropertyValue('--walk-line').trim() || '#ff4fa3'];
    for (const [id,width,opacity] of [['route-halo',10,.25],['route-ink',3.4,1]]) {
      map.addLayer({id,type:'line',source:'tour-paths',layout:{'line-cap':'round','line-join':'round'},
        paint:{'line-color':color,'line-width':width,'line-opacity':opacity}});
    }
    setMode();
    window.AustinMapUI?.mount(map,{tour:true,locate,extent:() => {popup.hide();extent();},setTilt:tilt,beforeLayer:'route-halo'});
    const stop = byId.get(new URLSearchParams(location.search).get('stop'));
    if (stop) openStop(stop);
    else extent(0,map.getPitch());
    syncTilt();
  });
}
mount().catch(() => {notify('The map could not load. Open tour information for the stop stories.');});

// Home, events and the catalog use the same markup for the left-hand controls.
export async function prepare(host) {
  const response = await fetch('/shared/map-utilities.html?v=20261130a');
  if (!response.ok) throw Error('Map controls could not load.');
  const template = document.createElement('template');
  template.innerHTML = await response.text();
  const controls = {};
  for (const button of template.content.querySelectorAll('button[id]')) {
    controls[button.id] = button;
    // Catalog engines still address their original GPS and view buttons by ID.
    if (document.getElementById(button.id)) button.id += '-utility';
  }
  host.append(template.content);
  return controls;
}

function stylesheet(path) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = path;
  document.head.append(link);
}

export async function mountUtilities(map, options = {}) {
  const container = map.getContainer();
  const initialBounds = map.getBounds().toArray();
  const locate = document.getElementById('ctrlLocate');
  const tilt = document.getElementById('ctrlTilt');
  const extent = document.getElementById('ctrlExtent');
  const satellite = document.getElementById('ctrlSatellite');
  const [controls] = await Promise.all([
    prepare(container),
    import('/chat/map-layers.js?v=20261130a'),
    import('/chat/parking.js?v=20261115b'),
    map.getStyle()?.layers || new Promise(resolve => map.once('style.load', resolve))
  ]);
  stylesheet('/chat/map-layers.css?v=20261130a');
  stylesheet('/chat/parking.css?v=20261115b');
  stylesheet('/shared/map-utilities.css?v=20261130a');
  container.classList.add('utility-map');
  const listToggle = container.closest('.shopmap')?.querySelector('#panelToggle');
  if (listToggle) {
    const closeList = () => { if (listToggle.getAttribute('aria-expanded') === 'true') listToggle.click(); };
    controls.ctrlMapLayers.addEventListener('click', closeList);
    controls.ctrlParking.addEventListener('click', closeList);
  }
  const group = container.querySelector('#map-utilities');
  map.addControl(new maplibregl.NavigationControl(), 'top-left');
  map.addControl({
    onAdd() { group.hidden = false; return group; },
    onRemove() { group.remove(); }
  }, 'top-left');

  const status = document.createElement('p');
  status.className = 'utility-location-status';
  status.setAttribute('role', 'status');
  container.append(status);
  let marker;
  controls.ctrlLocate.onclick = options.locate || (() => {
    if (locate) { locate.click(); return; }
    if (!navigator.geolocation) { status.textContent = 'Location is unavailable.'; return; }
    status.textContent = 'Finding your location…';
    navigator.geolocation.getCurrentPosition(position => {
      const at = [position.coords.longitude, position.coords.latitude];
      marker ||= new maplibregl.Marker({color: '#247dbe'});
      marker.setLngLat(at).addTo(map);
      map.easeTo({center: at, zoom: 15, duration: 600});
      status.textContent = '';
    }, () => { status.textContent = 'Location unavailable or permission declined.'; }, {timeout: 12000, maximumAge: 60000});
  });
  const syncPitch = () => controls.ctrlTilt.setAttribute('aria-pressed', String(map.getPitch() > 1));
  syncPitch();
  map.on('pitchend', syncPitch);
  controls.ctrlTilt.onclick = () => {
    if (options.setTilt) options.setTilt(map.getPitch() <= 1);
    else if (tilt) tilt.click();
    else map.easeTo({pitch: map.getPitch() > 1 ? 0 : 55, duration: 500});
  };
  controls.ctrlExtent.onclick = options.extent || (() => {
    if (extent) extent.click();
    else map.fitBounds(initialBounds, {pitch: 0, bearing: 0, duration: 600});
  });
  let imageryOn = false;
  function drawImagery() {
    if (!imageryOn || map.getLayer('austin-satellite')) return;
    const style = map.getStyle();
    const before = options.beforeLayer || style.layers.find(layer =>
      style.sources[layer.source]?.type === 'geojson' || ['symbol', 'circle', 'fill-extrusion', 'custom'].includes(layer.type))?.id;
    map.addSource('austin-satellite', {type:'raster', tiles:['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize:256, attribution:'Tiles &copy; Esri'});
    map.addLayer({id:'austin-satellite', type:'raster', source:'austin-satellite'}, before);
  }
  controls.ctrlSatellite.onclick = () => {
    if (satellite) {
      satellite.click();
      imageryOn = satellite.getAttribute('aria-pressed') === 'true';
    } else {
      imageryOn = !imageryOn;
      drawImagery();
      if (map.getLayer('austin-satellite')) map.setLayoutProperty('austin-satellite','visibility',imageryOn ? 'visible' : 'none');
    }
    controls.ctrlSatellite.setAttribute('aria-pressed', String(imageryOn));
  };
  if (!satellite) map.on('style.load', drawImagery);
  if (options.appearance) {
    const button = options.appearance;
    button.hidden = false;
    const label = document.createElement('label');
    label.className = 'utility-appearance';
    label.append('Map appearance', button);
    controls.ctrlTilt.parentElement.append(label);
  }
  window.AustinMapLayers.init(map);
  window.AustinParking.init(map);
}

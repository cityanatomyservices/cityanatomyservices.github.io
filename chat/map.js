// map.js — the chat map: the neighborhood geofences on a MapLibre map with
// the same controls as the topic maps (Satellite, zoom in, zoom out, fit)
// and a fold card. The chat itself is wired by room.js (shared with the
// apps): your identity (auth.js), the neighborhood your phone is in
// (locate.js), the room's channel (chat.js), the chat window (panel.js);
// this file only draws the room and the people on the map.
//
// The controls are the same markup and stylesheet as /datacenters/; their
// few lines of code are repeated here on purpose, because the topic map
// engine (../topicmap/app.js) is built around dots, categories and a story
// timeline, none of which this map has.
//
// What happens: the map opens on all of Austin, every neighborhood in its
// own colour, and flies in over downtown, tilting up, as it loads (the
// owner's reference view). Tap a neighborhood and its border darkens. Your
// phone's GPS puts you in one geofence: that polygon tints and the map
// eases to it. The rest (the room, the business list, the Visible button,
// the Chat button, the window) is room.js; this file draws the people where
// they are and a pin on the business you picked.
(function () {
  const CFG = window.MAP_CONFIG;
  const COPY = window.MAP_COPY;
  const $ = (id) => document.getElementById(id);
  const roomHooks = {};
  let boundaryRequest, chatReady;

  function loadBoundaries() {
    if (!boundaryRequest) {
      boundaryRequest = window.ChatRoom.load().catch(error => { boundaryRequest = null; throw error; });
    }
    return boundaryRequest;
  }
  function startRoom(geofences, event) {
    return chatReady ??= window.ChatRoom.start(geofences, {event, hooks: roomHooks, directoryOnly: !!$('ctrlAroundMe')});
  }

  document.title = COPY.pageTitle;
  const paidFeatures = $('ctrlPaidFeatures');
  if (paidFeatures) {
    const card = $('paid-features-dialog');
    const membership = window.AustinMembership;
    const showTestingAccess = state => {
      const free = state?.freeTesting === true;
      $('guide-testing-note').hidden = !free;
      document.querySelectorAll('.feature-drawer [data-pro-label]').forEach(label => {
        label.textContent = free ? 'Free during testing' : 'Pro';
      });
    };
    membership?.subscribe(showTestingAccess);
    paidFeatures.addEventListener('click', () => {
      card.showModal();
      showTestingAccess(membership?.state);
      membership?.load().catch(() => {});
    });
    for (const button of card.querySelectorAll('button[aria-haspopup="dialog"]')) {
      const drawer = $(button.getAttribute('aria-controls'));
      button.addEventListener('click', () => drawer.showModal());
    }
    paidFeatures.disabled = false;
  }
  // Chat in the control stack opens the existing neighborhood card.
  // Closing it hides the entire card, leaving the map clear.
  let placePopup = null;        // a picked business's popup (set further down); reopening the card closes it
  const setCard = (open) => {
    if (!$('ctrlChat')) return;
    if (!open && $('legend').contains(document.activeElement)) $('ctrlChat').focus({ preventScroll: true });
    if (open) { window.AustinEvent?.close(); window.AustinExplore.close?.(); window.AustinDayPlan?.close(); window.AustinApps?.close(); window.AustinMedia?.close(); window.AustinCityHall?.close?.(); window.AustinChatMap?.enter(); }
    $('legend').hidden = !open;
    $('ctrlChat').setAttribute('aria-expanded', String(open));
    $('ctrlChat').classList.toggle('is-on', open);
    $('legendTitle').setAttribute('aria-expanded', String(open));
    if ($('legend').contains($('legendBody'))) $('legendBody').hidden = !open;
    $('legend').classList.toggle('is-collapsed', !open);
    if (open && placePopup) { placePopup.remove(); placePopup = null; }
  };
  if ($('ctrlChat')) {
    $('legendTitle').textContent = COPY.legendTitle;
    $('youLabel').textContent = COPY.you;
    $('newName').textContent = COPY.newName;
    $('chatBtn').textContent = COPY.chatButton;
    window.AustinChatCard = { close: () => setCard(false) };
    setCard(false);
    $('ctrlChat').addEventListener('click', () => {
      const open = $('legend').hidden;
      setCard(open);
      if (open) $('legendTitle').focus({ preventScroll: true });
    });
    $('legendTitle').addEventListener('click', () => setCard($('legend').hidden));
    $('legend').addEventListener('keydown', e => { if (e.key === 'Escape') setCard(false); });
  }

  // the bounding box of a polygon, or of every polygon: what the map opens
  // on, refits to, and eases to when you join a room
  function boundsOf(features) {
    const bounds = [[Infinity, Infinity], [-Infinity, -Infinity]];
    function extend(coords) {
      if (typeof coords[0] !== 'number') { coords.forEach(extend); return; }
      for (let axis = 0; axis < 2; axis++) {
        bounds[0][axis] = Math.min(bounds[0][axis], coords[axis]);
        bounds[1][axis] = Math.max(bounds[1][axis], coords[axis]);
      }
    }
    features.forEach(feature => extend(feature.geometry.coordinates));
    return bounds;
  }

  function overlaps(a, b) {
    return a[0][0] <= b[1][0] && b[0][0] <= a[1][0] && a[0][1] <= b[1][1] && b[0][1] <= a[1][1];
  }

  window.AustinMapGeometry = {boundsOf, overlaps};
  const centreOf = (feature) => { const b = boundsOf([feature]); return [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2]; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m);

  // a colour per neighborhood: walk the list and give each the first palette
  // colour none of its neighbours has yet (neighbours = polygons whose boxes
  // overlap, close enough for a map of planning areas)
  function colourise(features) {
    const boxes = features.map((f) => boundsOf([f]));
    features.forEach((f, i) => {
      const taken = new Set(features.filter((g, j) => j < i && overlaps(boxes[i], boxes[j])).map((g) => g.properties.color));
      f.properties.color = CFG.palette.find((c) => !taken.has(c)) || CFG.palette[i % CFG.palette.length];
    });
  }

  // ── start: read the geofences, then build the map fitted to them ─────────
  const utilities = import('/shared/map-utilities.mjs?v=20261130a');
  Promise.all([loadBoundaries(), window.AustinEvent?.ready, utilities.then(ui => ui.prepare(document.querySelector('.page')))]).then(([geofences, event]) => {
    colourise(geofences.features);
    const box = event ? event.bounds : boundsOf(geofences.features);
    const byId = (id) => geofences.features.find((f) => f.properties.id === id) || null;

    const map = new maplibregl.Map({
      container: 'map',
      style: CFG.basemap,
      bounds: box,
      fitBoundsOptions: { padding: event ? 60 : CFG.fitPadding, maxZoom: 17 },
      attributionControl: false
    });

    // The limits keep the chat neighborhoods on screen. Selected Explore
    // layers can also contain nearby cities, so include their actual locations
    // while they are enabled. The extents button still returns to Austin.
    let exploreBox = null, planBox = null, aroundBox = null, planning=!!window.PlanPanel?.active;
    const coverageBox = () => {
      const areas=[box,exploreBox,planBox,aroundBox].filter(Boolean);
      return [[Math.min(...areas.map(b=>b[0][0])),Math.min(...areas.map(b=>b[0][1]))],[Math.max(...areas.map(b=>b[1][0])),Math.max(...areas.map(b=>b[1][1]))]];
    };
    // the limits (owner 2026-10-22): no zooming out past the covered area, and
    // the map can be pushed almost off the screen but never all the way —
    // a tenth of the screen (keepOnScreen) must still show it. The pan
    // limit is the covered area's box widened by what the screen shows at the
    // current zoom, so it is worked out again after every zoom or resize.
    const keepInView = () => {
      if(window.AustinChatMap?.active){map.setMaxBounds(null);return;}
      const b = map.getBounds();
      const area = coverageBox();
      const w = (b.getEast() - b.getWest()) * (1 - CFG.keepOnScreen);
      const h = (b.getNorth() - b.getSouth()) * (1 - CFG.keepOnScreen);
      map.setMaxBounds([[area[0][0] - w, area[0][1] - h], [area[1][0] + w, area[1][1] + h]]);
    };
    const limitZoom = () => {
      if(window.AustinChatMap?.active){map.setMinZoom(0);return;}
      const cam = map.cameraForBounds(coverageBox(), { padding: CFG.fitPadding });
      if (cam) map.setMinZoom(cam.zoom);
    };
    map.on('explorebounds', e => {
      exploreBox = e.bounds;
      limitZoom(); keepInView();
    });
    map.on('plannerbounds', e=>{planBox=e.bounds;limitZoom();keepInView();});
    map.on('aroundbounds', e=>{
      aroundBox=e.bounds;
      if(aroundBox) { map.stop(); setTilt(false); }
      limitZoom();keepInView();
    });
    map.on('zoomend', keepInView);
    map.on('resize', () => { limitZoom(); keepInView(); });
    map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: COPY.attribution }));
    map.addControl(new maplibregl.NavigationControl(), 'top-left');
    map.addControl({
      onAdd() { const controls = $('map-utilities'); controls.hidden = false; return controls; },
      onRemove() { $('map-utilities')?.remove(); }
    }, 'top-left');
    const attribution = map.getContainer().querySelector('.maplibregl-ctrl-attrib');
    if (attribution) {                 // start with only the info button, not the open strip
      attribution.classList.remove('maplibregl-compact-show');
      attribution.removeAttribute('open');
    }

    // GPS and Map use the same small control group as the navigation buttons.
    $('ctrlLocate').title = COPY.ui.locate;
    $('ctrlLocate').setAttribute('aria-label', 'GPS: ' + COPY.ui.locate);
    $('ctrlSatellite').title = COPY.ui.satellite;
    $('ctrlExtent').title = COPY.ui.extents;
    // extents: all of Austin, flat and north-up (the way back after wandering)
    const cityView = () => {
      setTilt(false);
      const cam = map.cameraForBounds(box, { padding: CFG.fitPadding, bearing: 0 });
      if (cam) map.easeTo({ ...cam, pitch: 0, duration: 700 });
    };
    $('ctrlExtent').addEventListener('click',()=>planning?window.PlanMap.fit():cityView());

    // Opening neighborhood view and street zoom used when choosing a place.
    const V = CFG.views;
    const neighborhoodView = (duration) => {
      const target = (window.ChatRoom && window.ChatRoom.room) || byId(CFG.openView.room);
      const openingZoomOffset = event ? 0 : 1;
      setTilt(true);
      if (target) flyTo(boundsOf([target]), 60, V.neighborhood.zoom, duration, openingZoomOffset);
      else map.easeTo({ zoom: V.neighborhood.zoom + openingZoomOffset, pitch: V.neighborhood.pitch, bearing: 0, duration });
    };
    let satelliteOn = false;
    $('ctrlSatellite').addEventListener('click', () => {
      satelliteOn = !satelliteOn;
      map.setLayoutProperty('satellite', 'visibility', satelliteOn ? 'visible' : 'none');
      $('ctrlSatellite').setAttribute('aria-pressed', String(satelliteOn));
      $('ctrlSatellite').classList.toggle('is-on', satelliteOn);
    });
    // 3D: tilt the map and raise the buildings; 2D lays it flat again.
    // The map opens tilted: it rises to the pitch once the style has loaded.
    let tilted = true;
    const showTilt = () => {
      $('ctrlTilt').title = tilted ? COPY.ui.to2d : COPY.ui.to3d;
      $('ctrlTilt').setAttribute('aria-pressed', String(tilted));
      $('ctrlTilt').classList.toggle('is-on', tilted);
    };
    showTilt();
    const setTilt = (on) => {               // the button and the buildings follow the state
      tilted = on;
      showTilt();
      if (map.getLayer('buildings-3d')) map.setLayoutProperty('buildings-3d', 'visibility', tilted ? 'visible' : 'none');
    };
    const applyTilt = (duration) => {
      setTilt(tilted);
      map.easeTo({ pitch: tilted ? CFG.pitch : 0, duration });
    };
    $('ctrlTilt').addEventListener('click', () => { tilted = !tilted; applyTilt(600); });
    // a flight to a box that keeps the current tilt: the box fitted on
    // screen, then `fitCloser` levels nearer (owner 2026-10-23: one level
    // closer than the plain fit), never past `maxZoom`
    const flyTo = (b, padding, maxZoom, duration = 900, zoomOffset = 0) => {
      const cam = map.cameraForBounds(b, { padding, maxZoom, bearing: 0 });
      if (cam) map.easeTo({ ...cam, zoom: Math.min(cam.zoom + CFG.fitCloser, maxZoom) + zoomOffset, pitch: tilted ? CFG.pitch : 0, duration });
    };

    map.on('load', () => {
      limitZoom();
      keepInView();

      // satellite imagery sits above the basemap and below the geofences
      map.addSource('satellite', { type: 'raster', tiles: [CFG.satellite], tileSize: 256, attribution: 'Tiles &copy; Esri' });
      map.addLayer({ id: 'satellite', type: 'raster', source: 'satellite', layout: { visibility: 'none' } });

      // the buildings as blocks, from the basemap's own building tiles
      // (positron carries OpenMapTiles' `building` layer with heights);
      // only shown while the map is tilted
      map.addLayer({ id: 'buildings-3d', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building', minzoom: 13,
        layout: { visibility: 'visible' },
        paint: { 'fill-extrusion-color': CFG.buildingColor, 'fill-extrusion-opacity': 0.8,
                 'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 6],
                 'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0] } });

      // the geofences: each in its own colour (fill stronger under the
      // pointer, strongest for your room); pale borders, a dark border on the
      // one you tapped, the accent border on your room; the name on top.
      // promoteId makes each feature's `id` property its feature id, which
      // is what feature-state needs.
      const state = (key) => ['boolean', ['feature-state', key], false];
      map.addSource('geofences', { type: 'geojson', data: geofences, promoteId: 'id' });
      map.addLayer({ id: 'geofence-fill', type: 'fill', source: 'geofences',
        paint: { 'fill-color': ['get', 'color'],
                 'fill-opacity': ['case', state('room'), CFG.fillRoom, state('hover'), CFG.fillHover, CFG.fill] } });
      map.addLayer({ id: 'geofence-line', type: 'line', source: 'geofences',
        layout: { 'line-join': 'round' },
        paint: { 'line-color': ['case', state('room'), CFG.roomColor, state('selected'), CFG.selectedColor, CFG.lineColor],
                 'line-width': ['case', state('room'), 3, state('selected'), 3, 1.5],
                 'line-opacity': ['case', state('room'), 1, state('selected'), 1, 0.9] } });
      map.addLayer({ id: 'geofence-label', type: 'symbol', source: 'geofences',
        layout: { 'symbol-placement': 'point', 'text-field': ['get', CFG.nameField], 'text-font': ['Noto Sans Bold'], 'text-size': CFG.labelSize },
        paint: { 'text-color': '#333333', 'text-halo-color': '#ffffff', 'text-halo-width': 1.5 } });

      // the opening move: from all of Austin flat, fly in over downtown
      // and tilt up (the owner's reference view); showTilt keeps the button
      // reading 2D while the map is tilted
      if (event) {
        for (const id of ['geofence-fill','geofence-line','geofence-label']) map.setLayoutProperty(id,'visibility','none');
      }
      if(!planning&&!window.AustinChatMap?.active&&!window.AustinAroundMe?.active)neighborhoodView(CFG.openTiltMs);

      // hover: tint the polygon under the pointer
      let hovered = null;
      map.on('mousemove', 'geofence-fill', (e) => {
        if(planning)return;
        const f = e.features && e.features[0];
        if (!f || f.id === hovered) return;
        if (hovered !== null) map.setFeatureState({ source: 'geofences', id: hovered }, { hover: false });
        hovered = f.id;
        map.setFeatureState({ source: 'geofences', id: hovered }, { hover: true });
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'geofence-fill', () => {
        if(planning)return;
        if (hovered !== null) map.setFeatureState({ source: 'geofences', id: hovered }, { hover: false });
        hovered = null;
        map.getCanvas().style.cursor = '';
      });

      // click: the tapped neighborhood's border darkens (one at a time)
      let selected = null;
      map.on('click', 'geofence-fill', (e) => {
        if(planning)return;
        if(window.AustinParking?.hit?.(e.point))return;
        // An Explore pin belongs to its event, not to the polygon underneath it.
        const exploreLayers = (window.EXPLORE_LAYERS || []).flatMap(l => [`explore-${l.id}-points`, `explore-${l.id}-clusters`]).filter(id => map.getLayer(id));
        if (exploreLayers.length && map.queryRenderedFeatures(e.point, { layers: exploreLayers }).length) return;
        const f = e.features && e.features[0];
        if (!f) return;
        if (selected !== null) map.setFeatureState({ source: 'geofences', id: selected }, { selected: false });
        selected = f.id === selected ? null : f.id;
        if (selected !== null) map.setFeatureState({ source: 'geofences', id: selected }, { selected: true });
      });

      // ── the room: room.js does the joining; these hooks draw it ───────────
      // the people: one emoji row per room — on the business they picked, or
      // on the neighborhood for the neighborhood room (owner 2026-10-22: see
      // on the map where everyone visible in your neighborhood is)
      const markers = Object.create(null);             // arbitrary nickname -> Marker
      let placeMarker = null;                          // the business you picked (its popup: placePopup, above)
      Object.assign(roomHooks, {
        // your room: the old one loses its tint, the new one gains it, the map flies there
        onRoom(feature, before) {
          if (event) { map.fire('eventchatroom'); return; }
          if (before) map.setFeatureState({ source: 'geofences', id: before.properties.id }, { room: false });
          if (!feature) return;
          map.setFeatureState({ source: 'geofences', id: feature.properties.id }, { room: true });
          if(!planning&&!window.AustinChatMap?.active&&!window.AustinAroundMe?.active)flyTo(boundsOf([feature]), 60, V.neighborhood.zoom);
        },
        // the business you picked: the map goes there at street level (flat)
        // and a popup names it with Google Maps,
        // Apple Maps and Yelp links (owner 2026-10-22: web addresses only,
        // no API). Picking the neighborhood row again clears it.
        onPlace(place) {
          if (placeMarker) { placeMarker.remove(); placeMarker = null; }
          if (placePopup) { placePopup.remove(); placePopup = null; }
          if (!place || planning || window.AustinChatMap?.active || $('around-dialog')?.open) return;
          setCard(false);                              // the card folds so the map and popup are in view (owner 2026-10-22)
          if ($('neighborhoodBusinesses')) window.AustinExplore.close?.();
          const at = [place.lng, place.lat];
          placeMarker = new maplibregl.Marker({ color: CFG.roomColor }).setLngLat(at).addTo(map);
          setTilt(false);
          map.easeTo({ center: at, zoom: V.street.zoom, pitch: 0, bearing: 0, duration: 900 });
          const vars = { lat: place.lat, lng: place.lng, name: encodeURIComponent(place.name) };
          const link = (key) => `<a href="${esc(fill(CFG.placeLinks[key], vars))}" target="_blank" rel="noopener">${esc(COPY.places[key])}</a>`;
          let website = '';
          try {
            const url = new URL(place.website);
            if (['https:', 'http:'].includes(url.protocol)) website = `<a href="${esc(url.href)}" target="_blank" rel="noopener noreferrer">${esc(COPY.places.website)}</a>`;
          } catch (_) { /* This listing has no usable business website. */ }
          placePopup = new maplibregl.Popup({ offset: 36, maxWidth: '280px', closeOnClick: false })
            .setLngLat(at)
            .setHTML(`<div class="place-popup"><h3>${esc(place.name)}</h3>` +
                     (place.address ? `<p class="addr">${esc(place.address)}</p>` : '') +
                     `<div class="place-links">${website}${link('google')}${link('apple')}${link('yelp')}</div></div>`)
            .addTo(map);
          window.dispatchEvent(new CustomEvent('austin:planner-target', { detail: { container: placePopup.getElement().querySelector('.place-popup'), provider: 'place', data: place } }));
          window.AustinComments.mount(placePopup.getElement().querySelector('.place-popup'),window.PlanSources.place(place));
          window.AustinComments.followPopup(placePopup);
        },
        // everyone visible in the neighborhood, each drawn where they are: at
        // the position they share, else on the neighborhood. Picking a
        // business never moves anyone's marker (owner 2026-10-22); the pick
        // shows in the users list and the "N here" counts instead.
        onPeople(list, feature) {
          const seen = Object.create(null);
          if (feature) list.forEach((p) => {
            const at = p.pos || centreOf(feature);
            if (!markers[p.handle]) {
              const m = new maplibregl.Marker({ element: document.createElement('div'), anchor: 'bottom' });
              m.getElement().className = 'avatars';
              m.getElement().textContent = p.emoji;
              markers[p.handle] = m;
            }
            markers[p.handle].setLngLat(at);
            if(!planning)markers[p.handle].addTo(map);
            seen[p.handle] = true;
          });
          Object.keys(markers).forEach((h) => { if (!seen[h]) { markers[h].remove(); delete markers[h]; } });
        }
      });
      if (chatReady && window.ChatRoom.room) {
        roomHooks.onRoom(window.ChatRoom.room, null);
        roomHooks.onPlace(window.ChatRoom.place);
        if (window.ChatEngine) roomHooks.onPeople(window.ChatEngine.people(), window.ChatRoom.room);
      }
      startRoom(geofences, event);

      map.on('plannermode',event=>{
        if(planning!==event.active)map.stop();planning=event.active;
        window.AustinExplore.setMapMarkers?.(!planning&&!window.AustinChatMap?.active);
        if(planning){placeMarker?.remove();placePopup?.remove();placePopup=null;}
        else if(placeMarker&&!window.AustinChatMap?.active)placeMarker.addTo(map);
        Object.values(markers).forEach(marker=>planning?marker.remove():marker.addTo(map));
        map.getCanvas().style.cursor='';
      });

      const chatView=()=>{
        const chatting=!!window.AustinChatMap?.active;
        map.stop();limitZoom();keepInView();
        window.AustinExplore.setMapMarkers?.(!planning&&!chatting);
        for(const id of ['geofence-fill','geofence-line','geofence-label'])if(map.getLayer(id))map.setLayoutProperty(id,'visibility',chatting||event?'none':'visible');
        if(chatting){placeMarker?.remove();placePopup?.remove();placePopup=null;setTilt(false);}
        else if(!planning)placeMarker?.addTo(map);
        map.getCanvas().style.cursor='';
      };
      window.addEventListener('austin:chat-view',chatView);if(window.AustinChatMap?.active)chatView();

      // find me: back to where YOU are (picking a business never moves you,
      // owner 2026-10-22); without a GPS reading, your neighborhood; without
      // that, ask for the location again
      $('ctrlLocate').addEventListener('click', () => {
        if(window.AustinChatMap?.active){window.AustinChatMap.locate();return;}
        if(planning){
          window.PlanMap.cancelPick();
          const status=$('map-caption');status.hidden=false;status.textContent='Finding your location…';
          if(!navigator.geolocation){status.textContent='Location is unavailable on this device.';return;}
          navigator.geolocation.getCurrentPosition(p=>{if(!planning)return;map.easeTo({center:[p.coords.longitude,p.coords.latitude],zoom:15,duration:600});status.hidden=true;},()=>{if(planning)status.textContent='Location unavailable. You can still browse the map.';},{timeout:12000,maximumAge:60000});
          return;
        }
        const here = window.ChatRoom.position || window.ChatEngine?.position;
        const r = window.ChatRoom.room;
        if (here) map.easeTo({ center: here, zoom: Math.max(map.getZoom(), V.street.zoom - 1), duration: 900 });
        else if (r) flyTo(boundsOf([r]), 60, V.neighborhood.zoom);
        else window.ChatRoom.locate();
      });

      // the map object, so it can be poked at from the browser console
      window.chatMap = map;
      window.AustinAroundMe?.attach(map);
      window.AustinChatMap?.init(map);
      window.AustinMapLayers.init(map);
      window.AustinParking?.init(map);
      window.PlanMap.attach(map);
      if (event) window.AustinEvent.init(map);
      else window.AustinExplore.init(map);
    });
  }).catch(()=>{$('map-error').hidden=false;});
})();

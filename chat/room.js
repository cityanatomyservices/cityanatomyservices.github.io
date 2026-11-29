// room.js — the wiring that makes a page part of the chat, shared by the
// chat map (/chat/) and by every app under /apps/ (owner 2026-10-22: use
// one app, show up in the others). A page loads the chat files, puts the
// chat window markup and a Visible button and a Chat button in its HTML,
// and calls ChatRoom.start. This file then: finds the neighborhood the
// phone is in (locate.js), joins its room (chat.js) under your name
// (auth.js), keeps the buttons and lines up to date, and opens the chat
// window (panel.js) when you press Chat. The page can pass hooks to draw
// the room and the people on its own map; the tour apps pass none.
//
// PLACES (owner 2026-10-22): inside a neighborhood you can narrow the chat
// to one business. The neighborhood's businesses come from
// chat/data/places/<neighborhood id>.json (tools/fetch-places.py, from
// OpenStreetMap) and are listed on the card by group, then category
// (owner 2026-10-22: six groups); tapping one moves
// you to that business's room. Anyone standing in the neighborhood may pick
// any of its businesses. A room is named "<neighborhood>" or
// "<neighborhood>/<place id>"; everyone shares the neighborhood's one
// channel and only sees the lines of their own room. A business room opens
// even when empty, so a line can be left for the next person; the
// neighborhood room still needs someone else to be there.
//
// Elements, by id (any may be missing): visibleBtn, chatBtn, roomLine,
// peopleLine, youHandle, newName, placeList, roomList, directoryStatus.
// roomList separates people/room controls from the directory on the main map;
// pages without it keep their combined list. A button with data-glyph="💬"
// shows that glyph (and a count) instead of the words from copy.js.
(function () {
  const CFG = window.MAP_CONFIG;
  const COPY = window.MAP_COPY;
  const $ = (id) => document.getElementById(id);
  const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m);

  let me = null;                // set by start(), once auth.js has signed you in
  // visibility: off until you turn it on (owner 2026-10-22: GPS for a tour
  // must not make you visible by itself), then remembered during this visit
  let visible = window.AustinVisit.get('chat:visible') === 'on';
  let room = null;              // the neighborhood (geofence feature) you are in
  let place = null;             // the business you picked in it, or null
  let others = [];              // the visible people in YOUR room who are not you
  let geofences = null;
  let placesById = {};          // the neighborhood's businesses, by id (for the users list)
  let hooks = {};
  const el = {};
  const roomLists = () => [el.placeList, el.roomList].filter(Boolean);
  let directoryOnly = false, localPosition = null;
  let testRoom = null;          // ?room=<id> joins a neighborhood without GPS (testing)
  let testPlace = null;         // ?place=<id> then picks that business
  let event = null, directoryRoom = null, directoryData = null, directoryRequest = 0;
  let locationExpires = 0, locationTimer = null;
  const canEventChat = () => !!(room && visible && me && locationExpires > Date.now());

  const neighborhoodName = () => (room ? room.properties[CFG.nameField] : '');
  const roomName = () => (place && !event ? place.name + ' · ' + neighborhoodName() : neighborhoodName());
  // the room string: "<neighborhood>" or "<neighborhood>/<place>"
  const roomId = () => (room ? room.properties.id + (place && !event ? '/' + place.id : '') : null);

  function showMe() {
    if(el.youHandle){if(me)window.AustinMember.paintIdentity(el.youHandle,me);else el.youHandle.textContent='…';}
    if(el.newName)el.newName.textContent=(window.AustinSession.registered||window.AustinSession.testingGuest)?'Edit profile':COPY.newName;
  }

  function showVisible() {
    const b = el.visibleBtn;
    if (!b) return;
    b.setAttribute('aria-pressed', String(visible));
    b.title = COPY.visibleHint;
    if (!b.dataset.glyph) b.textContent = visible ? COPY.visible : COPY.hidden;
  }

  function showPeople() {
    const n = others.length;
    if (el.peopleLine) {
      let line = n === 0 ? '' : n === 1 ? COPY.people.one : fill(COPY.people.many, { n });
      if (room && !visible) line = (line + ' ' + COPY.people.hiddenNote).trim();
      if (place && !event) line = (fill(COPY.people.atPlace, { place: place.name }) + ' ' + line).trim();
      if (event && room && visible && !n) line = 'No other visible visitors at this stop yet.';
      el.peopleLine.textContent = room ? line : '';
    }
    const b = el.chatBtn;
    if (b) {
      // a business room opens even when empty; the neighborhood room needs someone else
      b.disabled = !(room && visible && (n > 0 || (place && !event)));
      const base = b.dataset.glyph || COPY.chatButton;
      b.textContent = n > 0 ? base + ' ' + n : base;
    }
  }

  // "N here" beside the neighborhood row and each business, from the whole
  // channel's presence; only text changes, so open categories stay open
  function showCounts(list) {
    const counts = {};
    list.forEach((p) => { counts[p.room] = (counts[p.room] || 0) + 1; });
    roomLists().forEach(root => root.querySelectorAll('[data-room]:not(.user-row)').forEach((row) => {
      const n = counts[row.dataset.room] || 0;
      row.querySelector('.here').textContent = n ? fill(COPY.places.here, { n }) : '';
    }));
  }

  function onPeople(list) {
    if (event) list = canEventChat() ? list.filter(p => p.room === roomId()) : [];
    const mine = list.filter((p) => p.room === roomId());
    others = mine.filter((p) => !p.self);
    window.ChatPanel.setPeople(mine);
    showPeople();
    showCounts(list);
    showUsers(list);
    if (hooks.onPeople) hooks.onPeople(list, room);      // the map shows everyone in the neighborhood
    if (event && !others.length) window.ChatPanel.close();
    // the window never opens by itself (owner 2026-10-22): the Chat button
    // lights up when someone else is visible, and you open it
  }

  // the business a person is standing at or next to, from the position
  // they share while visible (within NEAR metres), else null
  const NEAR = 80;
  function nearest(pt) {
    let best = null, bestD = NEAR;
    Object.values(placesById).forEach((p) => {
      const d = window.ChatLocate.metres(pt, [p.lng, p.lat]);
      if (d < bestD) { best = p; bestD = d; }
    });
    return best;
  }

  // ── "Users visible": everyone visible in the neighborhood and where they
  // are — the business they picked, else the one they are standing near,
  // else the whole neighborhood. Tapping a person takes you to their room.
  // Rebuilt on every presence change.
  function showUsers(list) {
    const fold = (el.roomList || el.placeList)?.querySelector('.users-fold');
    if (!fold) return;
    fold.querySelector('summary').textContent = COPY.places.usersVisible + ' · ' + list.length;
    fold.querySelectorAll('.user-row').forEach((r) => r.remove());
    list.forEach((person) => {
      const placeId = person.room.split('/')[1];
      const at = placeId ? placesById[placeId] : null;
      const near = !at && person.pos ? nearest(person.pos) : null;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'place-row user-row';
      b.dataset.room = person.room;
      if (at) b.dataset.place = JSON.stringify(at);
      const name = document.createElement('span'); name.className = 'place-name';
      const where = event ? roomName() : at ? at.name : near ? fill(COPY.places.near, { place: near.name }) : COPY.places.neighborhoodRow;
      name.textContent = person.emoji + ' ' + person.handle + (person.self ? ' ' + COPY.places.you : '') + ' · ' + where;
      const here = document.createElement('span'); here.className = 'here';   // keeps the row shape; showCounts leaves it empty
      b.append(name, here);
      fold.appendChild(b);
    });
  }

  // ── the business list on the card: group → category → business ───────────
  const allPlaces = (data) => (data ? data.groups : []).flatMap((g) => g.categories.flatMap((c) => c.places));
  function showPlaces(data) {
    const list = el.placeList;
    list.innerHTML = '';
    const roomList = el.roomList || list;
    if (el.roomList) el.roomList.replaceChildren();
    placesById = {};
    allPlaces(data).forEach((p) => {
      placesById[p.id] = p;
      (p.aliases || []).forEach((id) => { placesById[id] = p; });
    });
    if (!data && !event && !el.roomList) return;
    const row = (text, roomString, cls) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = cls;
      b.dataset.room = roomString;
      const name = document.createElement('span'); name.className = 'place-name'; name.textContent = text;
      const here = document.createElement('span'); here.className = 'here';
      b.append(name, here);
      return b;
    };
    const fold = (title, count, cls) => {
      const d = document.createElement('details');
      d.className = cls;
      const s = document.createElement('summary');
      s.textContent = title + ' · ' + count;
      d.appendChild(s);
      return d;
    };
    if (!directoryOnly) roomList.appendChild(fold(COPY.places.usersVisible, 0, 'place-group users-fold'));
    if (room && !directoryOnly) roomList.appendChild(row(event ? 'Stop chat · ' + roomName() : COPY.places.neighborhoodRow, room.properties.id, 'place-row is-neighborhood is-current'));
    if (event) {
      const heading = document.createElement('p');
      heading.textContent = directoryRoom ? 'Businesses in ' + directoryRoom.properties[CFG.nameField] : 'Allow GPS to show businesses in your neighborhood.';
      list.appendChild(heading);
    }
    if (!data) return;
    data.groups.forEach((g) => {
      const total = g.categories.reduce((n, c) => n + c.places.length, 0);
      const gd = fold(g.name, total, 'place-group');
      g.categories.forEach((cat) => {
        const cd = fold(cat.name, cat.places.length, 'place-category');
        cat.places.forEach((p) => {
          const b = row(p.name, (directoryRoom || room).properties.id + '/' + p.id, 'place-row');
          b.title = p.address || p.name;
          b.dataset.place = JSON.stringify(p);
          const wrapper = document.createElement('div'); wrapper.className = 'plan-place-row';
          wrapper.appendChild(b); cd.appendChild(wrapper);
          window.dispatchEvent(new CustomEvent('austin:planner-target', { detail: { container: wrapper, provider: 'place', data: p } }));
        });
        gd.appendChild(cd);
      });
      list.appendChild(gd);
    });
    const credit = document.createElement('div');
    credit.className = 'place-credit';
    const sources = document.createElement('a');
    sources.href = 'https://github.com/cityanatomyservices/cityanatomyservices.github.io/blob/main/chat/data/README.md#business-directory';
    sources.target = '_blank';
    sources.rel = 'noopener noreferrer';
    sources.textContent = COPY.places.credit;
    credit.appendChild(sources);
    if (data.fetched) credit.appendChild(document.createTextNode(' · ' + fill(COPY.places.updated, { date: data.fetched })));
    list.appendChild(credit);
  }

  // move to a business room (or back to the neighborhood: picked = null)
  async function choose(picked) {
    place = picked;
    // Event businesses remain useful map/planner targets; they never split
    // the event conversation into neighborhood or business rooms.
    if (event || directoryOnly) { hooks.onPlace?.(place); return; }
    window.ChatPanel.close();
    window.ChatPanel.clear();
    roomLists().forEach(root => root.querySelectorAll('[data-room]').forEach((r) => r.classList.toggle('is-current', r.dataset.room === roomId())));
    showPeople();
    if (hooks.onPlace) hooks.onPlace(place);
    await window.ChatEngine.setRoom(roomId());
  }

  // ── the neighborhood ──────────────────────────────────────────────────────
  // join a neighborhood's room (null = you are outside them all)
  async function enter(feature) {
    const before = room;
    room = feature;
    place = null;
    others = [];
    if (directoryOnly) {
      hooks.onRoom?.(feature, before);
      hooks.onPlace?.(null);
      await loadPlaces(feature);
      return;
    }
    window.ChatPanel.close();
    window.ChatPanel.clear();
    if (!event) {
      ++directoryRequest; // Invalidate a directory response from the previous neighborhood.
      directoryRoom = feature; directoryData = null;
      if (el.placeList) showPlaces(null);
      if (el.directoryStatus) el.directoryStatus.textContent = feature ? 'Loading businesses in ' + neighborhoodName() + '…' : COPY.room.outside;
    }
    if (hooks.onRoom) hooks.onRoom(feature, before);
    if (hooks.onPlace) hooks.onPlace(null);
    onPeople([]);
    if (el.roomLine) el.roomLine.textContent = feature ? fill(COPY.room.inside, { name: neighborhoodName() }) : '';
    showPeople();
    if (event) showPlaces(directoryData);
    if (!feature || !me || (event && !canEventChat())) { await window.ChatEngine.leave(); return; }
    await window.ChatEngine.join(feature.properties.id, me, visible, { onPeople, onMessage: (m) => window.ChatPanel.addMessage(m) }, event ? {liveOnly:true,canParticipate:canEventChat,expiresAt:()=>locationExpires} : {});
    if (event || room !== feature) return;
    await loadPlaces(feature);
  }

  async function directory(id) {
    const file = id + '.json';
    const urls = [CFG.places + file];
    if (CFG.placesLive) urls.push(CFG.placesLive + file);
    // Scheduled bot commits do not trigger GitHub Pages. Read the current
    // repository copy as well, keeping Pages as a fallback if it is unavailable.
    const results = await Promise.allSettled(urls.map(async (url) => {
      const response = await fetch(url, { cache: 'no-cache', signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error('Directory unavailable');
      const value = await response.json();
      if (value.id !== id || !Array.isArray(value.groups)) throw new Error('Invalid directory');
      return value;
    }));
    return results.filter((r) => r.status === 'fulfilled').map((r) => r.value)
      .sort((a, b) => String(b.fetched).localeCompare(String(a.fetched)))[0] || null;
  }

  async function loadPlaces(feature) {
    directoryRoom = feature;
    directoryData = null;
    const request = ++directoryRequest;
    if (!el.placeList) return;
    showPlaces(null);
    if (!feature) return;
    const data = await directory(feature.properties.id);
    if (request !== directoryRequest) return;          // you moved on while it loaded
    directoryData = data;
    if (el.directoryStatus) el.directoryStatus.textContent = data
      ? 'Businesses in ' + feature.properties[CFG.nameField] + (allPlaces(data).length ? '.' : ' · No businesses listed yet.')
      : 'Businesses could not load. Use GPS to try again.';
    if (hooks.onPlaces) hooks.onPlaces(data);
    showPlaces(data);
    if (!directoryOnly) {
      const people = window.ChatEngine.people();
      showCounts(people);
      showUsers(people);
    }
    if (testPlace && data && !event) {
      const found = allPlaces(data).find((p) => p.id === testPlace || (p.aliases || []).includes(testPlace));
      if (found) await choose(found);
    }
  }

  const status = (s) => {
    if (event && ['denied','off'].includes(s)) { locationExpires=0; clearTimeout(locationTimer); enter(null); loadPlaces(null); }
    if (s !== 'inside' && el.roomLine) el.roomLine.textContent = event ? ({asking:'Finding your location for event chat…',denied:'Allow location access to join event chat. You can still browse and plan.',off:'Location is unavailable. You can still browse and plan.'}[s] || el.roomLine.textContent) : COPY.room[s];
    if (!event && s !== 'inside' && el.directoryStatus) el.directoryStatus.textContent = COPY.room[s] || '';
  };

  // where you are: the phone's GPS, or ?room=<id> for testing at a desk —
  // the room is then fixed, but your marker still follows the GPS if the
  // browser has one
  const sharePosition = (pt) => {
    if (directoryOnly) localPosition = pt;
    else window.ChatEngine.setPosition(pt);
  };
  function locate() {
    if (event) {
      // Neighborhood businesses and per-stop chat have independent coverage.
      locationExpires=0; clearTimeout(locationTimer); enter(null);
      window.ChatLocate.start(geofences, loadPlaces, status, (pt, fix) => {
        const fresh = Number.isFinite(fix.timestamp) && fix.timestamp <= Date.now()+5000 && Date.now()-fix.timestamp < 60000;
        const precise = Number.isFinite(fix.accuracy) && fix.accuracy >= 0 && fix.accuracy <= 35;
        locationExpires = fresh && precise ? Math.min(fix.timestamp,Date.now())+60000 : 0;
        clearTimeout(locationTimer);
        const inside = locationExpires ? window.ChatLocate.find(event.chatGeofences, pt) : null;
        // Leaving the old room happens synchronously before sharing this fix.
        if (room !== inside) {
          enter(inside);
        }
        if (el.roomLine) el.roomLine.textContent = !fresh || !precise ? 'Waiting for a more accurate GPS fix for stop chat. You can still browse and plan.' : inside ? 'Stop chat · ' + roomName() : 'Outside studio chat zones. Enter a marked zone to chat; browsing and planning stay available.';
        sharePosition(pt);
        if (locationExpires) locationTimer = setTimeout(() => {
          locationExpires=0; enter(null);
          if(el.roomLine)el.roomLine.textContent='Location expired. Use GPS to rejoin stop chat.';
        },Math.max(0,locationExpires-Date.now()));
      }, {precise:true});
      return;
    }
    if (testRoom) {
      enter(geofences.features.find((f) => f.properties.id === testRoom) || null);
      window.ChatLocate.start(geofences, () => {}, () => {}, sharePosition);
    } else window.ChatLocate.start(geofences, enter, status, sharePosition);
  }

  window.ChatRoom = {
    directory,
    // the geofences, for a page that does not load them itself
    async load() {
      if (geofences) return geofences;
      const response = await fetch(CFG.geofences, {signal: AbortSignal.timeout(10000)});
      if (!response.ok) throw Error('Neighborhood boundaries unavailable');
      return response.json();
    },

    // options: { ids: { visibleBtn, chatBtn, ... },
    //            hooks: { onRoom(feature, before), onPeople(list, room), onPlaces(data), onPlace(place) } }
    async start(gj, options) {
      geofences = gj;
      event = options?.event || null;
      hooks = (options && options.hooks) || {};
      const ids = Object.assign({ visibleBtn: 'visibleBtn', chatBtn: 'chatBtn', roomLine: 'roomLine', peopleLine: 'peopleLine', youHandle: 'youHandle', newName: 'newName', placeList: 'placeList', roomList: 'roomList', directoryStatus: 'directoryStatus' }, options && options.ids);
      Object.keys(ids).forEach((k) => { el[k] = $(ids[k]); });
      const params = new URLSearchParams(location.search);
      testRoom = params.get('room');
      testPlace = params.get('place');

      directoryOnly = !!options?.directoryOnly;
      if (directoryOnly) {
        el.placeList.addEventListener('click', e => {
          const row = e.target.closest('[data-place]');
          if (row && room) choose(JSON.parse(row.dataset.place));
        });
        locate();
        return;
      }
      showMe();
      showVisible();
      showPeople();
      window.ChatPanel.init((text) => event && !canEventChat() ? false : window.ChatEngine.send(text));
      me = await window.ChatIdentity.ready();
      if (window.AustinSession.registered) { try { visible = localStorage.getItem('austinchat:visible:' + window.ChatIdentity.userId()) === 'on'; } catch (_) {} }
      showMe(); showVisible(); showPeople();

      window.addEventListener('austin:identity-changing',()=>{
        me=null;visible=false;
        window.AustinVisit.set('chat:visible','off');
        window.ChatEngine.leave();
        window.ChatPanel.close();window.ChatPanel.clear();
        showMe();showVisible();onPeople([]);
      });
      window.addEventListener('austin:identity-changed',async event=>{
        me=event.detail;
        visible=false;
        if(window.AustinSession.registered) {
          try {visible=localStorage.getItem('austinchat:visible:'+window.ChatIdentity.userId())==='on';}catch(_){}
        }
        window.AustinVisit.set('chat:visible',visible?'on':'off');
        window.ChatPanel.close();window.ChatPanel.clear();
        showMe();showVisible();showPeople();
        if(room)await enter(room);
      });
      window.addEventListener('austin:profile-updated',async event=>{
        me=event.detail.identity;showMe();
        if(room&&event.detail.renamed){const previousPlace=place;await enter(room);if(previousPlace)await choose(previousPlace);}
      });

      if (el.chatBtn) el.chatBtn.addEventListener('click', () => {
        if (el.chatBtn.disabled || (event && !canEventChat())) return;
        if (window.ChatPanel.isOpen()) window.ChatPanel.close();
        else window.ChatPanel.open(roomName());
      });
      if (el.visibleBtn) el.visibleBtn.addEventListener('click', async () => {
        visible = !visible;
        window.AustinVisit.set('chat:visible', visible ? 'on' : 'off');
        if (window.AustinSession.registered) { try { localStorage.setItem('austinchat:visible:' + window.ChatIdentity.userId(), visible ? 'on' : 'off'); } catch (_) {} }
        showVisible();
        if (!visible) window.ChatPanel.close();
        if (event) await enter(room);
        else await window.ChatEngine.setVisible(visible);
        showPeople();
      });
      if (el.newName) el.newName.addEventListener('click', async () => {
        if(window.AustinSession.registered||window.AustinSession.testingGuest){const account=window.AustinAccount||window.parent.AustinAccount;await account?.open('profile');return;}
        me = await window.ChatIdentity.regenerate();
        showMe();
        if (room) await enter(room);          // rejoin under the new name
      });
      // one listener for the whole list: a tap on a row picks that room
      roomLists().forEach(root => root.addEventListener('click', (e) => {
        const rowEl = e.target.closest('[data-room]');
        if (!rowEl || (!room && !event)) return;
        choose(rowEl.dataset.place ? JSON.parse(rowEl.dataset.place) : null);
      }));
      locate();
    },

    locate,                                   // find me again (after a refusal)
    get room() { return room; },
    get position() { return localPosition; },
    get neighborhood() { return directoryRoom; },
    get place() { return place; }
  };
})();

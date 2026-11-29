const $ = id => document.getElementById(id);
const buttons = [...document.querySelectorAll('[data-range]')];
const session = window.AustinSession;
const identity = $('nearby-identity'), visibility = $('nearby-visible'), save = $('nearby-save');
const join = $('nearby-join'), box = $('nearby-text'), send = $('nearby-send');
const defaults = () => ({scope: 1, profile: false, visible: true});
let settings = defaults(), visit = crypto.randomUUID(), owner = null, accountRun = 0;
let showing = false, joined = false, loaded = false, saving = false, saved = false;
let renaming = false;
let fix = null, locating = false, locationRun = 0, locationNote = '', lastAttempt = 0;
let boundaries, cityLimits, names = new Map(), snapshot = null, sending = false, sendAttempt;
let inFlight = 0, revision = 0, requests = Promise.resolve(), opening, timer, connected = false;
let previousLines = '', previousPeople = '';
const active = () => !document.hidden && (showing || joined);
const areaName = id => names.get(id) || (id === 'austin' ? 'Austin · neighborhood unavailable' : id || '');
const proper = name => name.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()).replace(/\b(Mlk|Ut|Rmma)\b/g, x => x.toUpperCase());

async function rpc(name, args) {
  const {data, error} = await session.client().rpc(name, args).abortSignal(AbortSignal.timeout(10000));
  if (error) throw Error(error.message || 'Chat is unavailable.');
  return data;
}
function currentFix() { return fix && Date.now() - fix.time < 75000 ? fix : null; }
function status(text) {
  const el = $('around-chat-status');
  if (el.textContent !== text) el.textContent = text;
}
function person(item, message = false) {
  const li = document.createElement('li'), name = document.createElement('strong'), area = document.createElement('small');
  name.textContent = item.name + (item.self ? ' (you)' : '');
  area.textContent = areaName(item.neighborhood);
  li.append(name, area);
  if (message) { const body = document.createElement('span'); body.textContent = item.body; li.append(body); }
  return li;
}
function render() {
  const here = currentFix();
  for (const button of buttons) {
    button.disabled = !loaded;
    const scope = Number(button.dataset.range), count = snapshot?.counts?.[scope];
    button.setAttribute('aria-pressed', String(scope === settings.scope));
    button.querySelector('small').textContent = count ?? '—';
    button.setAttribute('aria-label', (scope ? scope / 4 + (scope === 4 ? ' mile' : ' miles') : 'Austin') +
      (count == null ? ', count unavailable' : ', ' + count + ' available'));
  }
  visibility.disabled = !loaded;
  visibility.checked = settings.visible;
  identity.value = settings.profile ? 'profile' : 'anon';
  identity.options[1].disabled = !session.registered;
  identity.options[1].textContent = session.registered ? 'Profile name' : 'Profile name (sign in)';
  identity.disabled = !loaded || renaming;
  $('nearby-randomize').hidden = settings.profile;
  $('nearby-randomize').disabled = !loaded || renaming;
  $('nearby-account').textContent = session.registered ? 'Edit profile' : 'Sign in';
  $('nearby-account').hidden = !(window.AustinAccount || window.parent.AustinAccount);
  save.disabled = !loaded || !session.registered || saving;
  save.checked = saved;
  $('nearby-save-note').textContent = session.registered ? '' : 'Sign in to save';
  $('nearby-name').textContent = snapshot?.name || (settings.profile ? 'Profile name' : 'Random anonymous name');
  $('nearby-area').textContent = here ? areaName(here.neighborhood) : locationNote;
  $('nearby-locate').hidden = !!here || locating;
  join.textContent = joined ? 'Leave chat' : 'Join chat';
  join.disabled = !joined && (!loaded || !here || !connected);
  const available = snapshot?.counts?.[settings.scope];
  $('nearby-total').textContent = available == null ? '' : '(' + available + ')';
  const people = snapshot?.people || [], lines = snapshot?.messages || [];
  const rosterKey = JSON.stringify(people);
  if (rosterKey !== previousPeople) {
    $('nearby-people').replaceChildren(...people.map(p => person(p))); previousPeople = rosterKey;
  }
  const lineKey = JSON.stringify(lines);
  if (lineKey !== previousLines) {
    const log = $('nearby-lines'), bottom = log.scrollHeight - log.scrollTop - log.clientHeight < 12;
    const ids = new Set(lines.map(m => String(m.id)));
    for (const row of [...log.children]) if (!ids.has(row.dataset.id)) row.remove();
    const displayed = new Set([...log.children].map(row => row.dataset.id));
    for (const message of lines) {
      if (displayed.has(String(message.id))) continue;
      const row = person(message, true);
      row.dataset.id = String(message.id); log.append(row);
    }
    previousLines = lineKey;
    if (bottom) log.scrollTop = log.scrollHeight;
  }
  $('nearby-compose').hidden = !(joined && settings.visible);
  send.disabled = sending || !joined || !connected || !here || !available || !box.value.trim();
}

async function locate(force = false) {
  if (!active() || locating || (!force && Date.now() - lastAttempt < 30000)) return;
  const attempt = ++locationRun;
  locating = true; lastAttempt = Date.now();
  if (!currentFix()) locationNote = 'Finding your neighborhood…';
  render();
  try {
    if (!navigator.geolocation) throw Error('Location is unavailable on this device.');
    const pos = await new Promise((ok, fail) => navigator.geolocation.getCurrentPosition(ok, fail,
      {enableHighAccuracy: true, maximumAge: 15000, timeout: 12000}));
    const {longitude, latitude, accuracy} = pos.coords;
    if (![longitude, latitude, accuracy, pos.timestamp].every(Number.isFinite) || accuracy < 0 ||
      accuracy > 400 || Date.now()-pos.timestamp > 45000 || pos.timestamp > Date.now()+5000)
      throw Error('A more accurate location is needed to join.');
    boundaries ??= window.ChatRoom.load().catch(e => { boundaries = null; throw e; });
    const features = await boundaries;
    names = new Map(features.features.map(f => [f.properties.id, proper(f.properties.name)]));
    const point = [longitude, latitude];
    let neighborhood = window.ChatLocate.find(features, point)?.properties.id;
    if (!neighborhood) {
      cityLimits ??= fetch('/datacenters/data/city_limits.geojson', {signal: AbortSignal.timeout(10000)})
        .then(r => { if (!r.ok) throw Error('Austin boundaries are unavailable.'); return r.json(); })
        .catch(e => { cityLimits = null; throw e; });
      if (!window.ChatLocate.find(await cityLimits, point)) throw Error('Join chat from within Austin.');
      neighborhood = 'austin';
    }
    if (attempt !== locationRun) return;
    // About 125 m per cell near Austin. Raw device coordinates never enter a chat request.
    fix = {x: Math.floor((longitude + 98) * 96170 / 125),
      y: Math.floor((latitude - 30) * 111200 / 125), neighborhood, time: pos.timestamp};
    locationNote = '';
  } catch (e) {
    if (attempt !== locationRun) return;
    fix = null; joined = false;
    locationNote = e.code === 1 ? 'Allow location to see nearby counts and join chat.' :
      e.code ? 'Location unavailable. Retry to join nearby chat.' : e.message;
  } finally {
    if (attempt === locationRun) { locating = false; refresh(); }
  }
}

function refresh(message = null, request = null) {
  const run = ++revision, account = owner;
  render();
  inFlight++;
  requests = requests.catch(() => {}).then(async () => {
    if (account !== owner || !loaded || (run !== revision && !message)) return;
    const here = currentFix(), visible = !!(here && joined && settings.visible && !document.hidden);
    if (message && (!visible || run !== revision)) return false;
    const args = {p_visit: visit, p_scope: settings.scope, p_visible: visible, p_profile: settings.profile,
      p_neighborhood: here?.neighborhood || null, p_x: here?.x ?? null, p_y: here?.y ?? null};
    if (message) Object.assign(args, {p_text: message, p_request: request});
    try {
      const data = await rpc('nearby_chat', args);
      if (account !== owner || run !== revision) return !!message;
      snapshot = data; connected = true;
      const n = data.counts[settings.scope];
      status(joined && !settings.visible ? 'You’re hidden. Turn on visibility to appear and send messages.' :
        n === 0 ? 'No one else is available in this range yet.' :
        visible ? 'You’re available for chat in this range.' : 'Join to take part in this chat.');
      return true;
    } catch (e) {
      if (account === owner && run === revision) {
        snapshot = null; connected = false;
        status(message ? 'Message could not be confirmed. Your draft is here to retry.' :
          'Chat could not refresh. Reconnecting…');
      }
      return false;
    } finally { if (account === owner && run === revision) render(); }
  }).finally(() => { inFlight--; });
  return requests;
}

async function loadAccount() {
  const run = accountRun;
  try {
    const auth = await session.ready();
    if (run !== accountRun || !active()) return;
    owner = auth.user.id;
    if (session.registered) {
      await window.ChatIdentity.ready();
      const stored = await rpc('nearby_chat_settings', {});
      if (run !== accountRun) return;
      saved = !!stored; settings = stored || defaults();
    }
    loaded = true; refresh();
  } catch { if (run === accountRun) status('Chat could not connect. Retrying…'); }
}
function tick() {
  if (!active() || sending) return;
  if (!loaded && !opening) opening = loadAccount().finally(() => { opening = null; });
  else if (loaded && !inFlight) refresh();
  locate();
}
function schedule() {
  clearInterval(timer);
  if (active()) { tick(); timer = setInterval(tick, 6500); }
}
session.subscribe((_event, auth) => {
  if (!owner || owner === auth?.user?.id) return;
  accountRun++; revision++; locationRun++; locating = false; lastAttempt = 0;
  owner = null; loaded = joined = saved = connected = saving = false; fix = snapshot = sendAttempt = null;
  settings = defaults(); visit = crypto.randomUUID(); box.value = ''; $('nearby-save-status').textContent = '';
  status('Connecting to chat…'); render(); queueMicrotask(schedule);
});

let writes = Promise.resolve(), saveRevision = 0;
function persist() {
  const account = owner, value = saved ? {...settings} : null, run = ++saveRevision;
  $('nearby-save-status').textContent = 'Saving…';
  writes = writes.catch(() => {}).then(async () => {
    if (account !== owner || run !== saveRevision) return;
    try {
      await rpc('nearby_chat_settings', {p_write: true, p_value: value});
      if (account === owner && run === saveRevision) $('nearby-save-status').textContent = value ? 'Settings saved.' : 'Saved settings removed.';
    } catch {
      if (account === owner && run === saveRevision) {
        $('nearby-save-status').textContent = 'Could not save this change. Toggle Save settings to retry.';
        if (!value) saved = true; else saved = false;
      }
    } finally { if (account === owner && run === saveRevision) { saving = false; render(); } }
  });
}
function changed() {
  snapshot = null; sendAttempt = null;
  if (saved) persist();
  refresh();
}
buttons.forEach(button => button.addEventListener('click', () => {
  settings.scope = Number(button.dataset.range); changed();
}));
identity.addEventListener('change', () => { settings.profile = identity.value === 'profile'; changed(); });
visibility.addEventListener('change', () => { settings.visible = visibility.checked; changed(); });
save.addEventListener('change', () => { saved = save.checked; saving = true; render(); persist(); });
join.addEventListener('click', () => {
  joined = !joined;
  if (!joined) { box.value = ''; sendAttempt = null; }
  snapshot = null; refresh();
});
$('nearby-locate').addEventListener('click', () => locate(true));
$('nearby-account').addEventListener('click', () => {
  $('around-dialog').close();
  (window.AustinAccount || window.parent.AustinAccount)?.open(session.registered ? 'profile' : undefined);
});
$('nearby-randomize').addEventListener('click', async () => {
  const account = owner, previous = visit;
  renaming = true; revision++; render();
  // Serialize the removal before publishing a new alias, even after a slow heartbeat.
  requests = requests.catch(() => {}).then(async () => {
    if (owner !== account || visit !== previous) return;
    await rpc('nearby_chat', {p_visit: previous});
    if (owner === account && visit === previous) { visit = crypto.randomUUID(); snapshot = sendAttempt = null; }
  });
  try { await requests; } catch { status('Could not change your random name. Please retry.'); return; }
  finally { renaming = false; render(); }
  refresh();
});
box.addEventListener('input', () => { sendAttempt = null; render(); });
$('nearby-compose').addEventListener('submit', async e => {
  e.preventDefault();
  const message = box.value.trim(), account = owner;
  if (!message || send.disabled) return;
  sending = true; sendAttempt ??= crypto.randomUUID(); render();
  const sent = await refresh(message, sendAttempt);
  if (sent && account === owner && box.value.trim() === message) { box.value = ''; sendAttempt = null; }
  sending = false; render();
});

export const nearbyChat = {display(on) {
  if (showing === on) return;
  showing = on;
  if (!on && !joined) { locationRun++; locating = false; if (!currentFix()) lastAttempt = 0; }
  schedule();
}};
function suspend() {
  locationRun++; locating = false; lastAttempt = 0; fix = snapshot = null;
  revision++; clearInterval(timer);
  if (loaded && joined) refresh();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) suspend(); else schedule();
});
window.addEventListener('pagehide', () => { joined = false; suspend(); if (loaded) refresh(); });
window.addEventListener('pageshow', schedule);
render();

const $ = id => document.getElementById(id);
const date = new Intl.DateTimeFormat('en-US', {
  timeZone:'America/Chicago', month:'short', day:'numeric', year:'numeric',
  hour:'numeric', minute:'2-digit', timeZoneName:'short'
});
const notes = new Map();
const tagPattern = /(?<![\p{L}\p{M}\p{N}_#])#[\p{L}\p{N}_][\p{L}\p{M}\p{N}_]*(?:-[\p{L}\p{M}\p{N}_]+)*/gu;
const fold = text => text.normalize('NFC').toLowerCase();
const pageSize = 40;
let cursor = 0, limit = pageSize, loaded = false, syncing, pendingPost;
let expanded = false;
const tags = new Map();
const authorKey = 'austin:notes:name';

function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function remember(row) {
  if (notes.has(row.id)) return;
  const keys = new Set();
  for (const [label] of row.body.matchAll(tagPattern)) {
    const key = fold(label);
    if (keys.has(key)) continue;
    keys.add(key);
    const entry = tags.get(key) || {label, count:0};
    entry.count++;
    tags.set(key, entry);
  }
  notes.set(row.id, {...row, keys, text:fold(row.author + '\n' + row.body)});
}

function terms() {
  return $('search').value.trim().split(/\s+/).filter(Boolean);
}
function toggleTag(label) {
  const words = terms();
  const active = words.some(word => fold(word) === fold(label));
  $('search').value = (active ? words.filter(word => fold(word) !== fold(label)) : [...words, label]).join(' ');
  filter();
  $('search').scrollIntoView({block:'nearest'});
}
function renderTags(active) {
  const sorted = [...tags].sort((a,b) => b[1].count-a[1].count || a[0].localeCompare(b[0]));
  const buttons = [];
  for (const [key, entry] of sorted) {
    if (!expanded && buttons.length >= 6 && !active.includes(key)) continue;
    const button = element('button', entry.label);
    button.setAttribute('aria-pressed', String(active.includes(key)));
    button.title = entry.count + (entry.count === 1 ? ' note' : ' notes');
    button.onclick = () => toggleTag(entry.label);
    buttons.push(button);
  }
  if (sorted.length > 6) {
    const button = element('button', expanded ? 'Fewer tags' : 'All tags ('+sorted.length+')');
    button.setAttribute('aria-expanded',String(expanded));
    button.onclick = () => { expanded = !expanded; renderTags(active); };
    buttons.push(button);
  }
  $('tags').hidden = !buttons.length;
  $('tags').replaceChildren(...buttons);
}

function article(row) {
  const node = element('article');
  const byline = element('div', undefined, 'byline');
  const time = element('time', date.format(new Date(row.posted_at)));
  time.dateTime = row.posted_at;
  byline.append(time);
  if (row.author) byline.append(element('strong',row.author));
  const text = element('p');
  let start = 0;
  for (const match of row.body.matchAll(tagPattern)) {
    const label = match[0];
    const button = element('button',label,'hashtag');
    button.setAttribute('aria-label', 'Filter by ' + label);
    button.onclick = () => toggleTag(label);
    text.append(row.body.slice(start,match.index), button);
    start = match.index + label.length;
  }
  text.append(row.body.slice(start));
  node.append(byline,text);
  return node;
}

function render() {
  const query = terms().map(fold);
  const matches = [...notes.values()].filter(row => query.every(word =>
    word.startsWith('#') && word.length > 1 ? row.keys.has(word) : row.text.includes(word)
  ));
  if ($('order').value === 'new') matches.reverse();
  renderTags(query);
  $('clear').hidden = !query.length;
  const count = matches.length;
  $('summary').textContent = !loaded ? 'Loading notes…' :
    count + (count === 1 ? ' note' : ' notes') + (query.length ? ' found' : '');
  $('more').hidden = count <= limit;
  const entries = matches.slice(0,limit).map(article);
  if (!entries.length && loaded) {
    entries.push(element('p', query.length ? 'No matches. Try another word or hashtag.' :
      'No notes yet. Write the first one above.', 'empty'));
  }
  $('feed').replaceChildren(...entries);
}

function filter() { limit = pageSize; render(); }
$('search').oninput = filter;
$('order').onchange = filter;
$('clear').onclick = () => { $('search').value = ''; filter(); $('search').focus(); };
$('more').onclick = () => { limit += pageSize; render(); };

async function rpc(name, args) {
  // The public RPCs work with just the site's publishable key, without starting a session.
  const {data,error} = await window.AustinSession.client().rpc(name,args);
  if (error) throw error;
  return data;
}

async function readNew() {
  const before = cursor;
  try {
    while (true) {
      const rows = await rpc('notes_feed',{p_after:cursor});
      for (const row of rows) {
        remember(row);
        cursor = row.id;
      }
      if (rows.length < 150) break;
    }
    $('sync').hidden = true;
    if (!loaded || before !== cursor) {
      loaded = true;
      render();
    }
  } catch {
    $('sync').hidden = false;
    if (!loaded) $('summary').textContent = 'Notes unavailable';
    if (cursor !== before) render();
  }
}
function sync() {
  if (!syncing) syncing = readNew().finally(() => { syncing = null; });
  return syncing;
}
$('retry').onclick = sync;
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
setInterval(() => { if (!document.hidden) sync(); }, 15000);

function status(text, error = false) {
  $('status').classList.toggle('error',error);
  $('status').textContent = text;
}
try { $('author').value = localStorage.getItem(authorKey) || ''; } catch {}
$('body').oninput = () => {
  $('post').disabled = !$('body').value.trim();
  status('');
};
$('body').onkeydown = event => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !event.isComposing) {
    event.preventDefault();
    $('composer').requestSubmit();
  }
};
$('composer').onsubmit = async event => {
  event.preventDefault();
  const p_body = $('body').value.trim(), p_author = $('author').value.trim();
  if (!p_body || $('post').disabled) return;
  if (pendingPost?.p_body !== p_body || pendingPost?.p_author !== p_author) {
    pendingPost = {p_request:crypto.randomUUID(),p_author,p_body};
  }
  $('post').disabled = $('body').readOnly = $('author').readOnly = true;
  status('Posting…');
  try {
    await rpc('notes_post',pendingPost);
    pendingPost = null;
    try { localStorage.setItem(authorKey,p_author); } catch {}
    $('body').value = $('search').value = '';
    $('order').value = 'new';
    filter();
    status('Note posted.');
    // A read started before the insert may not include this note.
    if (syncing) await syncing;
    await sync();
  } catch (error) {
    status(error.code === 'PT429' ? 'Too many posts. Try again in a minute.' :
      'Couldn’t confirm the post. Your draft is here. Try again.', true);
  } finally {
    $('body').readOnly = $('author').readOnly = false;
    $('post').disabled = !$('body').value.trim();
  }
};
$('copy').onclick = async () => {
  const link = new URL('/notes',location.origin).href;
  try {
    await navigator.clipboard.writeText(link);
    $('copy').querySelector('span').textContent = 'Copied';
    setTimeout(() => { $('copy').querySelector('span').textContent = 'Copy link'; },1800);
  } catch { window.prompt('Copy the notes link',link); }
};
sync();

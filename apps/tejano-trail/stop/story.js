const $ = id => document.getElementById(id);
const addressOf = id => '?site=' + encodeURIComponent(id);

function element(tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}
function link(text, url) {
  const a = element('a', text);
  a.href = url;
  return a;
}
function preview(stop) {
  const img = element('img');
  img.src = '../media/' + stop.id + '.webp?v=20261206b';
  img.width = 640;
  img.height = 344;
  return img;
}

function renderDirectory(stops, stories, unknown) {
  $('back').href = '../';
  const intro = element('p', unknown ? 'Choose a stop from the trail directory.' :
    'Explore East Austin through the people who built its schools, made its music and organized for a place to call home. The 40 stories follow the numbers on the map.');
  const cover = element('img');
  cover.className = 'cover';
  cover.src = '../media/trail-print.webp?v=20261206b';
  cover.alt = 'A Talavera-style tile illustration of an accordionist and a cyclist beneath a live oak.';
  const credit = element('p', 'Original AI-assisted trail illustration.');
  credit.className = 'fine';
  const list = element('ol');
  list.className = 'stop-grid';
  for (const stop of stops) {
    const story = stories[stop.id];
    const li = element('li');
    const a = link('', addressOf(stop.id));
    const img = preview(stop);
    if (story?.photo) img.src = '../media/' + story.photo.file;
    img.alt = '';
    img.loading = 'lazy';
    const label = element('span', stop.name);
    label.prepend(element('small', 'Stop ' + stop.number + ' · ' + stop.category));
    a.append(img, label);
    li.append(a);
    list.append(li);
  }
  $('details').append(intro, cover, credit, list);
}

function historicalPhoto(photo) {
  const figure = element('figure');
  const img = element('img');
  img.src = '../media/' + photo.file;
  img.alt = photo.caption;
  const caption = element('figcaption');
  caption.append(photo.caption + ' Photograph by ', link(photo.credit, photo.source), ' · ',
    photo.licenseUrl ? link(photo.license, photo.licenseUrl) : photo.license, '. Resized for this guide.');
  figure.append(img, caption);
  return figure;
}

function renderStory(stop, stops, story) {
  document.title = stop.name + ' · Austin Tejano Trails · Austin.Chat';
  $('category').textContent = 'Stop ' + stop.number + ' of ' + stops.length + ' · ' + (story?.period || stop.category);
  $('title').textContent = stop.name;
  $('directory-link').hidden = false;

  const address = element('p', stop.address);
  address.className = 'place-address';
  const figure = element('figure');
  const map = element('div');
  map.className = 'stop-map';
  const img = preview(stop);
  img.alt = 'Street map centered on ' + stop.name;
  const pin = element('span', stop.number);
  pin.className = 'pin';
  map.append(img, pin);
  const caption = element('figcaption');
  caption.append('Street map · ', link('© OpenStreetMap contributors','https://www.openstreetmap.org/copyright'),
    ' via OpenFreeMap and OpenMapTiles.');
  figure.append(map, caption);
  const prose = element('section');
  prose.className = 'prose';
  if (story) {
    prose.append(element('h2', story.heading));
    for (const paragraph of story.paragraphs) prose.append(element('p', paragraph));
    prose.append(element('h2','At the stop'), element('p',story.visit));
  } else {
    prose.append(element('p',stop.description));
  }
  const sources = element('section');
  sources.className = 'sources';
  const links = element('ul');
  const cityMap = 'https://experience.arcgis.com/experience/40ba1597400647f7b16cccc3eb753e94/';
  const references = [...(story?.sources || [])];
  const originalLabel = stop.source.includes('storymaps.arcgis.com') ? 'Oakwood Cemetery Chapel · illustrated Tejano Trails history' :
    stop.source.includes('tejanotrails.com') ? 'Austin Tejano Trails · organizers’ guide to this stop' :
    stop.id === 'east-austin-neighborhood-center' ? 'Original city neighborhood center link (retired)' : 'Historical source · ' + stop.name;
  references.push([originalLabel,stop.source],['City trail map',cityMap]);
  for (const [label,url] of references) {
    const li = element('li');
    li.append(link(label,url));
    links.append(li);
  }
  sources.append(element('h2', 'Sources'), links);
  const pager = element('nav');
  pager.className = 'pager';
  pager.setAttribute('aria-label', 'Other stops');
  const index = stops.indexOf(stop);
  if (index > 0) pager.append(link('← ' + stops[index - 1].name, addressOf(stops[index - 1].id)));
  if (index < stops.length - 1) pager.append(link(stops[index + 1].name + ' →', addressOf(stops[index + 1].id)));
  $('details').append(address);
  if (story?.photo) $('details').append(historicalPhoto(story.photo));
  $('details').append(prose, figure, sources, link('Browse all ' + stops.length + ' stop stories','./'), pager);
}

async function load() {
  async function read(path) {
    const response = await fetch(path);
    if (!response.ok) throw Error('Could not load ' + path);
    return response.json();
  }
  const [{stops},stories] = await Promise.all([read('../trail.json'),read('stories.json?v=20261205a')]);
  const id = new URLSearchParams(location.search).get('site');
  const stop = stops.find(s => s.id === id);
  if (stop) renderStory(stop, stops, stories[stop.id]);
  else renderDirectory(stops, stories, Boolean(id));
}
load().catch(() => { $('details').textContent = 'The stop stories could not load. Reload this page to try again.'; });

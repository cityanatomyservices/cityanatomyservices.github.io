const $ = id => document.getElementById(id);
function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}
function link(text, url) {
  const a = element('a', text);
  a.href = url;
  return a;
}
const addressOf = id => '?site=' + encodeURIComponent(id);
async function load() {
  const response = await fetch('../trail.json');
  if (!response.ok) throw Error();
  const {stops} = await response.json();
  const id = new URLSearchParams(location.search).get('site');
  const stop = stops.find(s => s.id === id);
  if (!stop) {
    if (id) $('details').append(element('p','Choose a stop from the trail directory.'));
    const list = document.createElement('ol');
    for (const s of stops) {
      const li = document.createElement('li');
      li.append(link(s.name, addressOf(s.id)));
      list.append(li);
    }
    $('details').append(list);
    return;
  }
  document.title = stop.name + ' · Austin Tejano Trails · Austin.Chat';
  $('category').textContent = 'Austin Tejano Trails · Stop ' + stop.number + ' · ' + stop.category;
  $('title').textContent = stop.name;
  $('back').href = '../?stop=' + encodeURIComponent(stop.id);
  const address = element('p',stop.address);
  address.className = 'address';
  const figure = document.createElement('figure');
  const img = document.createElement('img');
  img.src = '../media/' + stop.id + '.webp';
  img.alt = 'Street map centered on ' + stop.name;
  img.width = 640;
  img.height = 344;
  const pin = element('span',stop.number);
  pin.className = 'pin';
  const credit = link('© OpenStreetMap contributors','https://www.openstreetmap.org/copyright');
  credit.className = 'credit';
  figure.append(img,pin,credit);
  const links = document.createElement('p');
  const cityMap = 'https://experience.arcgis.com/experience/40ba1597400647f7b16cccc3eb753e94/';
  links.append(link('Historical source',stop.source),' · ',link('City trail map',cityMap));
  $('details').append(address,element('p',stop.description),figure,links,link('Browse all 40 stop stories','./'));
}
load().catch(() => { $('details').textContent = 'The stop stories could not load. Reload this page to try again.'; });

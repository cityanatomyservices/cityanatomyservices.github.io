// make-pages.js — creates (or refreshes) the folder for every framed page.
//
//   node tools/make-pages.js        (from the repo root)
//
// For each app in home.json this writes /<kind>/<slug>/index.html, and for
// each report in apps/reports/reports.json /<reportsKind>/<id>/index.html, each a copy
// of tools/page-template.html. Run it after adding an app or a report, or
// after editing the template, then commit the result. It never deletes:
// remove a folder by hand if something goes away. A folder made by hand
// (say /maps/zoning/ holding zoning.pdf) needs no data entry: this script
// gives it an index.html, and that page shows the PDF it finds (view.js).
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const template = fs.readFileSync(path.join(__dirname, 'page-template.html'), 'utf8');
const home = JSON.parse(fs.readFileSync(path.join(root, 'home.json'), 'utf8'));
const reports = JSON.parse(fs.readFileSync(path.join(root, 'apps', 'reports', 'reports.json'), 'utf8'));

const apps = (home.chips.find((c) => c.label === 'Apps') || { cards: [] }).cards;
const tourChatPages = new Map(apps.filter(a => a.tourChat).map(a => [(a.kind || 'apps') + '/' + a.slug, a.slug]));
// Put map-specific chat inside the map document for framed, standalone and fullscreen visits.
const sessionIncludes = template.match(/^  <script src="(?:https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@[^"]+|\/shared\/(?:visit|session)\.js[^"]*)"><\/script>$/gm);
if (sessionIncludes?.length !== 3) throw new Error('Map chat needs the shared session scripts from the page template.');
const escapeText = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const guideTemplate = fs.readFileSync(path.join(__dirname, 'shop-guide-template.html'), 'utf8');
for (const report of reports.filter(report => report.guideArt)) {
  const chat = report.mapChat ? [
    ...sessionIncludes.map(tag => tag.trim().replace('<script src=', '<script defer src=')),
    '<script defer src="/webtour/map-chat.js?v=20261207care1" data-map-room="' + report.id + '"></script>'
  ].join('\n  ') : '';
  const skin = report.guideSkin ? '\n  <link rel="stylesheet" href="/shopmap/' + report.guideArt + '.css?v=20261206fashion1">' : '';
  const fields = {title: escapeText(report.title), heading: escapeText(report.mapTitle), art: report.guideArt, chat, skin};
  const file = path.join(root, 'apps', report.id, 'map.html');
  const html = guideTemplate.replace(/{{(\w+)}}/g, (_, key) => fields[key]);
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== html) fs.writeFileSync(file, html);
}
for (const app of apps.filter(a => a.mapChat)) {
  const file = path.join(root, app.app);
  const html = fs.readFileSync(file, 'utf8');
  const block = ['<!-- Map chat -->', ...sessionIncludes.map(tag => tag.replace('<script src=', '<script defer src=')),
    `  <script defer src="/webtour/map-chat.js?v=20261206c" data-map-room="${app.slug}"></script>`, '  <!-- End map chat -->'].join('\n');
  const existing = /<!-- Map chat -->[\s\S]*?<!-- End map chat -->/;
  const output = existing.test(html) ? html.replace(existing,block) : html.replace('</head>','  '+block+'\n</head>');
  if (output !== html) fs.writeFileSync(file,output);
}
// Ship Paid Features directories in the home map so they open immediately.
const shoppingCategory = home.reportsCategory || 'Shopping Apps';
const catalog = [
  ...apps.filter(app => app.slug),
  ...reports.map(report => ({
    ...report, kind: home.reportsKind || 'maps', slug: report.id, category: report.menuGroup || shoppingCategory
  }))
];
const mapPage = path.join(root, 'chat', 'index.html');
const mapHtml = fs.readFileSync(mapPage, 'utf8');
function drawerLink(app) {
  const href = '/' + encodeURIComponent(app.kind || 'apps') + '/' + encodeURIComponent(app.slug) + '/';
  const badge = app.requiredPlan === 'pro' ? '<small data-pro-label>Pro</small>' : '<small>Free</small>';
  return `        <li><a href="${href}" target="_top"><span>${escapeText(app.title)}</span>${badge}</a></li>`;
}
let updatedMap = mapHtml;
for (const [id, category] of [
  ['walk-bike-tour-list', 'Walking and Biking Apps'],
  ['shopping-services-list', shoppingCategory],
  ['home-construction-list', 'Home Construction Guide Maps'],
  ['maker-workshops-list', 'Austin Maker & Workshop Guides'],
  ['highland-lakes-list', 'Highland Lakes & River Life Guides'],
  ['party-events-list', 'Parties, Weddings & Event Services Guides'],
  ['life-with-pets-list', 'Life With Pets Guides'],
  ['backyard-barbecue-list', 'Austin Backyard Barbecue Guides'],
  ['move-out-list', 'Austin Move-Out Guides'],
  ['specialty-pantry-list', 'Austin Specialty Pantry Guides'],
  ['kids-for-less-list', 'Growing Up in Austin for Less Guides'],
  ['repair-shops-list', 'Austin Repair Guides'],
  ['play-music-list', 'Play Music in Austin Guides'],
  ['game-tables-list', 'Find a Game Table in Austin Guides'],
  ['game-nights-list', 'Adult Game Night Guides'],
  ['comedy-nights-list', 'Austin Comedy Guides'],
  ['substance-use-care-list', 'Substance Use Treatment Guides']
]) {
  const list = new RegExp('(<ul id="' + id + '">)[\\s\\S]*?(\\r?\\n      </ul>)');
  if (!list.test(updatedMap)) throw new Error('Missing #' + id + ' in chat/index.html');
  const links = catalog.filter(app => app.category === category).map(drawerLink);
  const book = (home.fieldGuides || []).find(guide => guide.menuGroup === category);
  if (book) {
    const href = '/field-guides/' + encodeURIComponent(book.slug) + '/';
    links.unshift(`        <li><a href="${href}" target="_top"><span>${escapeText(book.title)}</span><small>PDF · ${book.pages} pages</small></a></li>`);
  }
  updatedMap = updatedMap.replace(list, (_, start, end) => [start, ...links].join('\n') + end);
}
if (updatedMap !== mapHtml) fs.writeFileSync(mapPage, updatedMap);
const pages = catalog.map(app => (app.kind || 'apps') + '/' + app.slug);

// Folders the owner made by hand (say, one holding a PDF) get the same
// index.html if they have none yet. Folders of code are skipped.
const SKIP = { apps: ['reports', 'shared'], maps: [] };
for (const kind of ['apps', 'maps']) {
  const base = path.join(root, kind);
  if (!fs.existsSync(base)) continue;
  for (const name of fs.readdirSync(base)) {
    const dir = path.join(base, name);
    if (!fs.statSync(dir).isDirectory() || SKIP[kind].includes(name)) continue;
    if (!fs.existsSync(path.join(dir, 'index.html'))) pages.push(kind + '/' + name);
  }
}

// A folder whose index.html is a real page of its own (the shopping apps on
// /shopmap/, say) is left alone: only a framed page (one that loads view.js)
// is refreshed.
const isFramed = (file) => !fs.existsSync(file) || fs.readFileSync(file, 'utf8').includes('view.js');
for (const page of pages) {
  const dir = path.join(root, page);
  const file = path.join(dir, 'index.html');
  if (!isFramed(file)) { console.log(page + '/ (own page, kept)'); continue; }
  fs.mkdirSync(dir, { recursive: true });
  const room = tourChatPages.get(page);
  const entry = apps.find(a => (a.kind || 'apps') + '/' + a.slug === page);
  const layout = entry?.category === 'Walking and Biking Apps' ? template.replace('<body>', '<body data-walk-bike-tour>') : template;
  const html = room ? layout.replace('</body>',
    `  <script src="/webtour/map-chat.js?v=20261206c" data-tour-room="${room}"></script>\n</body>`) : layout;
  const share = entry?.shareImage;
  const attr = value => escapeText(value).replaceAll('"', '&quot;');
  const head = share ? '<title>' + escapeText(entry.title) + ' · Austin.Chat</title>\n  ' + [
    ['og:title', entry.title], ['og:type', 'website'], ['og:description', entry.blurb],
    ['og:image', 'https://austin.chat' + share], ['og:url', 'https://austin.chat/' + page + '/']
  ].map(([property,content]) => '<meta property="' + property + '" content="' + attr(content) + '">').join('\n  ') : '';
  fs.writeFileSync(file, share ? html.replace('<title>Austin.Chat</title>', head) : html);
  console.log(page + '/');
}
console.log(pages.length + ' framed pages');

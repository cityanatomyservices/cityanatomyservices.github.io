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
    '<script defer src="/webtour/map-chat.js?v=20261207show2" data-map-room="' + report.id + '"></script>'
  ].join('\n  ') : '';
  const skin = report.guideSkin ? '\n  <link rel="stylesheet" href="/shopmap/' + report.guideArt + '.css?v=20261206fashion1">' : '';
  // Size columns for whole words before wrapping long filter values.
  const tableStyle = report.keepTableWords ? '\n  <style>#compare :is(th,td) { overflow-wrap:break-word; }</style>' : '';
  const guideVersion = report.insetLabels ? '20261225labels' : '20261207show2';
  const fields = {title: escapeText(report.title), heading: escapeText(report.mapTitle), art: report.guideArt, chat, skin, tableStyle, guideVersion};
  const file = path.join(root, 'apps', report.id, 'map.html');
  const html = guideTemplate.replace(/{{(\w+)}}/g, (_, key) => fields[key]);
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== html) fs.writeFileSync(file, html);
}
for (const app of apps.filter(a => a.mapChat)) {
  const file = path.join(root, app.app);
  const html = fs.readFileSync(file, 'utf8');
  const block = ['<!-- Map chat -->', ...sessionIncludes.map(tag => tag.replace('<script src=', '<script defer src=')),
    `  <script defer src="/webtour/map-chat.js?v=20261207show2" data-map-room="${app.slug}"></script>`, '  <!-- End map chat -->'].join('\n');
  const existing = /<!-- Map chat -->[\s\S]*?<!-- End map chat -->/;
  const output = existing.test(html) ? html.replace(existing,block) : html.replace('</head>','  '+block+'\n</head>');
  if (output !== html) fs.writeFileSync(file,output);
}
// Build public browsing pages from the same catalog as the map frames.
require('./make-catalog.js')({root, home, apps, reports});
const catalog = [...apps.filter(app => app.slug), ...reports.map(report => ({
  kind: home.reportsKind || 'maps', slug: report.id
}))];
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
    `  <script src="/webtour/map-chat.js?v=20261207show2" data-tour-room="${room}"></script>\n</body>`) : layout;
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

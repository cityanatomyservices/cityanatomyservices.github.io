// Public, directly addressable indexes. Each map opens its existing canonical frame.
const fs = require('node:fs');
const path = require('node:path');
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const mapsPath = '/chatmaps/';
const guidesPath = '/shopping-guides/';
const topicPath = guide => guidesPath + guide.slug + '/';
const cover = guide => guidesPath + 'covers/' + guide.slug + '.webp';

function listing({title, description, href, image, action, meta = '', book = false}) {
  return `<li><a class="listing${book ? ' listing-book' : ''}" href="${escape(href)}">
    <span class="listing-art"><img src="${escape(image)}" loading="lazy" decoding="async" alt=""></span>
    <span class="listing-copy">${meta ? '<small>'+escape(meta)+'</small>' : ''}<strong>${escape(title)}</strong><span>${escape(description)}</span></span>
    <span class="listing-action">${action} <span aria-hidden="true">↗</span></span>
  </a></li>`;
}
function section(id, name, entries) {
  return `<section class="catalog-section" id="${id}" aria-labelledby="${id}-title">
    <h2 id="${id}-title">${escape(name)} <small>${entries.length}</small></h2>
    <ul class="listing-list">${entries.map(listing).join('\n')}</ul></section>`;
}
function hero(crumb, title, description, links, artwork, className = '') {
  return `<header class="catalog-hero ${className}"><div class="hero-copy">
    <nav class="crumb" aria-label="Breadcrumb"><a href="/">Austin.Chat</a>${crumb}</nav>
    <h1>${escape(title)}</h1><p>${escape(description)}</p>
    <div class="hero-actions">${links}</div></div>${artwork}</header>`;
}

module.exports = function makeCatalog({root, home, apps, reports}) {
  const template = fs.readFileSync(path.join(__dirname,'catalog-page-template.html'),'utf8');
  const guides = home.fieldGuides;
  const grouped = new Map(guides.map(g => [g.menuGroup, []]));
  const shopping = [];
  const tours = [];
  const mapByPath = new Map();
  function checkImage(image) {
    if (!image || !fs.existsSync(path.join(root,image))) throw Error('Missing catalog image: '+image);
    return image;
  }
  function writePage(href, title, description, body) {
    const fields = {title:escape(title), href:escape(href), description:escape(description), body};
    const html = template.replace(/{{(\w+)}}/g, (_,key) => fields[key]);
    const dir = path.join(root,href);
    fs.mkdirSync(dir,{recursive:true});
    fs.writeFileSync(path.join(dir,'index.html'),html);
  }
  function addMap(entry, group, fallback) {
    const target = group ? grouped.get(group) : fallback;
    if (!target) throw Error('Missing guide for '+group);
    mapByPath.set(entry.href, entry);
    target.push(entry);
  }
  for (const a of apps) {
    const target = a.category === 'Walking and Biking Apps' ? tours : a.category === home.reportsCategory ? shopping : null;
    if (target) addMap({title:a.title, description:a.blurb, image:checkImage(a.catalogImage || a.shareImage),
      href:'/'+(a.kind || 'apps')+'/'+a.slug+'/', action:'Open map'}, a.menuGroup, target);
  }
  for (const r of reports) {
    addMap({title:r.title,description:r.blurb,href:'/'+home.reportsKind+'/'+r.id+'/',
      image:checkImage('/shopmap/art/'+r.guideArt+'.webp'), action:'Open map'}, r.menuGroup, shopping);
  }
  const endNav = (href,text,id) => `<nav class="catalog-end"${id ? ' id="'+escape(id)+'"' : ''}><a href="${escape(href)}">${escape(text)} <span aria-hidden="true">→</span></a></nav>`;
  const mapsIntro = 'Walk a historic route or follow a photo clue. Each map has a chat for people exploring it at the same time.';
  const toursArt = tours.find(t => t.href === '/apps/tejano-trail/');
  writePage(mapsPath,'Free chat maps',mapsIntro,
    hero('','Free chat maps',mapsIntro,
      '<a class="primary-link" href="#tours">Walking &amp; biking ↓</a><a class="text-link" href="'+(shopping.length ? '#shopping' : guidesPath+'#shopping')+'">Shopping &amp; services '+(shopping.length ? '↓' : '↗')+'</a>',
      `<a class="hero-print" href="${toursArt.href}" aria-label="Open Austin Tejano Trails"><img alt="" fetchpriority="high" src="${toursArt.image}"><span>Austin Tejano Trails ↗</span></a>`)+
    section('tours','Walking & biking tours',tours)+(shopping.length ? section('shopping','Shopping & service maps',shopping) : '')+
    endNav(guidesPath+'#shopping','Browse $3 Shopping guides',shopping.length ? undefined : 'shopping'));

  const intro = 'Choose a topic for an illustrated field book and its companion maps. Every guide is free to open during testing.';
  const shelfSlugs = ['austin-maker-workshops','austin-comedy-nights','austin-specialty-pantry'];
  const shelf = shelfSlugs.map(slug=>guides.find(g=>g.slug===slug)).filter(Boolean);
  const books = guides.map(g=>{
    const primary = grouped.get(g.menuGroup);
    if (!primary.length) throw Error('Empty topic: '+g.slug);
    const maps = [...primary];
    for (const href of g.relatedMaps || []) {
      const map = mapByPath.get(href);
      if (!map || maps.includes(map)) throw Error('Unknown or duplicate companion map for '+g.slug+': '+href);
      maps.push(map);
    }
    const art = checkImage(cover(g));
    const pdf = '/field-guides/'+g.slug+'/';
    const detail = hero(` <span aria-hidden="true">/</span> <a href="${guidesPath}">Shopping guides</a>`,
      g.title,g.blurb,`<a class="primary-link" href="${pdf}">Open the PDF <span aria-hidden="true">↗</span></a><span class="pdf-meta">${g.pages} pages · Free during testing</span>`,
      `<a class="book-display" href="${pdf}" aria-label="Read ${escape(g.title)}"><img src="${art}" fetchpriority="high" alt=""></a>`,'topic-hero');
    const planningMap = g.planningMap ? endNav(g.planningMap.href,g.planningMap.title) : '';
    writePage(topicPath(g),g.title,g.blurb,detail+section('maps',maps.length === 1 ? 'Companion map' : 'Companion maps',maps)+planningMap+endNav(guidesPath,'All shopping guides'));
    return {title:g.topic,description:g.blurb,href:topicPath(g),image:art,meta:g.title+' · '+maps.length+(maps.length === 1 ? ' map' : ' maps'),action:'Open guide',book:true,section:g.section};
  });
  writePage(guidesPath,'$3 Shopping guides',intro,
    hero('','$3 Shopping guides',intro,'<a class="primary-link" href="#shopping">Shopping &amp; services ↓</a><a class="text-link" href="#guides">More topics ↓</a>',
      `<div class="book-shelf" aria-hidden="true">${shelf.map(g=>`<img src="${cover(g)}" alt="">`).join('')}</div>`)+
    section('shopping','Shopping & service guides',books.filter(b=>b.section==='shopping'))+
    section('guides','More guides by topic',books.filter(b=>b.section!=='shopping'))+endNav(mapsPath,'Browse free chat maps'));
};

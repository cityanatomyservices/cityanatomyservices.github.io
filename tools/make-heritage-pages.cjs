// Rebuild the static, shareable story pages from the same records used by the map.
const fs = require('node:fs');
const path = require('node:path');
const slug = process.argv[2] || 'austin-black-history';
if (!['austin-black-history','austin-german-history','austin-scottish-history'].includes(slug)) throw Error('Unknown heritage tour');
const base = '/apps/'+slug+'/';
const dir = path.join(__dirname,'..',base.slice(1));
const read = name => JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'));
const {stops,outings,guide,eras,businesses} = read('tour.json');
const title = guide?.title || 'Austin Black History';
const areaPath = guide ? 'areas' : 'communities';
const routes = read('routes.geojson').features.filter(f=>f.properties.mode==='walk');
const areas = read(guide?'areas.geojson':'communities.geojson').features.map(f=>f.properties);
const byId = new Map(stops.map(s=>[s.id,s]));
const esc = s => String(s).replace(/[&<>"']/g, char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const link = (href,text) => '<a href="'+esc(href)+'">'+esc(text)+'</a>';
const story = id => base+'stop/'+id+'/';
const city = 'https://storymaps.arcgis.com/stories/5cd6871ce4d84213b5079623a6c24917';
const template = fs.readFileSync(path.join(__dirname,'page-template.html'),'utf8');
const header = template.slice(0,template.indexOf('</head>'));
const shell = template.match(/<script src="\/shell\.js[^"]*"><\/script>/)[0];
function page(folder,pageTitle,content) {
  const head=header.replace('<title>Austin.Chat</title>','<title>'+esc(pageTitle)+' · '+esc(title)+' · Austin.Chat</title>');
  const output=path.join(dir,folder);
  fs.mkdirSync(output,{recursive:true});
  fs.writeFileSync(path.join(output,'index.html'),head+'  <link rel="stylesheet" href="'+base+'reader.css">\n</head>\n<body><main class="page-main"><article class="atlas-reader">\n'+content+'\n</article></main>\n'+shell+'\n</body></html>\n');
}
function nav(mapLink=base) {
  const extras = guide?.chapters?.map(chapter => link(base+chapter.path+'/',chapter.title))
    || (guide ? [link(base+'immigration/','Immigration timeline'),link(base+'businesses/','Businesses then and now')] : []);
  return '<nav class="reader-nav" aria-label="Tour navigation">'+[link(mapLink,'← Tour map'),link(base+'stop/','Story directory'),link(base+areaPath+'/',guide?'Districts and parks':'Community atlas'),...extras].join(' ')+'</nav>';
}
function ordered(o) {return routes.find(r=>r.properties.route===o.id).properties.stops;}
function list(ids) {
  return '<ul class="stop-grid">'+ids.map(id=>{
    const s=byId.get(id);
    return '<li><a href="'+story(id)+'"><img alt="" loading="lazy" src="'+base+'media/'+esc(s.image.file)+'"><span>'+esc(s.name)+'</span></a></li>';
  }).join('')+'</ul>';
}
for(const s of stops) {
  const o=outings.find(o=>ordered(o).includes(s.id));
  const order=ordered(o), i=order.indexOf(s.id), image=s.image;
  const credit=link(image.source,image.credit);
  const imageTerms=image.source===image.licenseUrl?esc(image.license):link(image.licenseUrl,image.license);
  const next=order[i+1], previous=order[i-1];
  const content=[
    nav(base+'?stop='+s.id),
    '<p class="chapter" style="--accent:'+s.color+'">'+esc(s.theme)+' · '+esc(s.period)+'</p>',
    '<h1>'+esc(s.name)+'</h1><p class="place-address">'+esc(s.address)+'</p>'+(s.status?'<p class="stop-status"><strong>'+esc(s.status)+'</strong></p>':'')+(s.bikeNote?'<p class="fine">'+esc(s.bikeNote)+'</p>':''),
    '<figure><img src="'+base+'media/'+esc(image.file)+'" alt="'+esc(image.caption)+'"><figcaption id="credit">'+esc(image.caption)+' '+esc(image.kind)+' · '+credit+' · '+imageTerms+'.</figcaption></figure>',
    '<div class="prose"><h2>'+esc(s.heading)+'</h2>'+s.paragraphs.map(p=>'<p>'+esc(p)+'</p>').join('')+'</div>',
    (s.related?'<p>'+link(story(s.related),'Related stop · '+byId.get(s.related).name)+'</p>':''),
    '<section class="sources"><h2>Sources</h2><ul>'+s.sources.map(([name,url])=>'<li>'+link(url,name)+'</li>').join('')+'</ul></section>',
    '<p>'+link(base+'?route='+o.id,'Open the '+o.area+' outing on the map')+'</p>',
    '<nav class="pager" aria-label="Other stops on this outing">'+(previous?link(story(previous),'← '+byId.get(previous).name):'')+(next?link(story(next),byId.get(next).name+' →'):link(base+'stop/','Choose another outing →'))+'</nav>'
  ];
  page('stop/'+s.id,s.name,content.join('\n'));
}
const storyDirectory = nav()+'<h1>'+esc(title)+'</h1><p>'+esc(guide?.intro || 'Seven outings trace how Black Austinites built homes, schools, businesses and places to gather. Choose a neighborhood to explore on foot or by bike.')+'</p>'+
  '<img class="cover" src="'+base+'media/'+esc(guide?.cover || 'tour-print.webp')+'" alt="'+esc(guide?.alt || 'Illustration of friends walking and cycling beneath an Austin oak')+'"><p class="fine">Original AI-assisted tour illustration.</p>'+
  outings.map(o=>'<section class="outing" id="'+o.id+'"><p class="fine">'+esc(o.area)+'</p><h2>'+esc(o.name)+'</h2><p>'+esc(o.summary)+'</p>'+list(ordered(o))+link(base+'?route='+o.id,'Open this outing on the map →')+'</section>').join('');
page('stop','Story directory',storyDirectory);
if (!guide) {
  page('communities','Community atlas',nav()+'<h1>Freedom communities</h1><p>After emancipation, Black families bought land, built homes and established schools, churches and businesses across Austin. Explore the community areas recorded by the City of Austin’s Oakwood Cemetery Chapel. These outlines approximate historic settlement areas. The City maps eastern and western Clarksville separately.</p><p>'+link(city,'Explore the City’s Freedom Communities in Austin atlas')+'</p>'+
  areas.sort((a,b)=>a.title.localeCompare(b.title)).map(a=>'<section class="community" id="'+a.id+'" style="--accent:'+a.color+'"><h2>'+esc(a.title)+'</h2><p>'+esc(a.description)+'</p><p>'+link(base+'?community='+a.id,'See the community outline on the map')+(byId.has(a.related)?' · '+link(story(a.related),'Read a related story about '+byId.get(a.related).name):'')+'</p></section>').join(''));
} else {
  areaGuide();
  if (guide.chapters) {
    for (const chapter of guide.chapters) {
      page(chapter.path,chapter.title,nav()+'<h1>'+esc(chapter.title)+'</h1><p>'+esc(chapter.intro)+'</p>'+
        chapter.sections.map(section=>'<section class="culture"><h2>'+esc(section.title)+'</h2><p>'+esc(section.text)+'</p>'+list(section.stops)+sources(section.sources)+'</section>').join(''));
    }
  } else {
    germanGuides();
  }
}

function sources(refs) {
  return '<ul>'+refs.map(([label,url])=>'<li>'+link(url,label)+'</li>').join('')+'</ul>';
}
function areaGuide() {
  page('areas',guide.areasTitle,nav()+'<h1>'+esc(guide.areasTitle)+'</h1><p>'+esc(guide.areasIntro)+'</p>'+
    areas.sort((a,b)=>a.title.localeCompare(b.title)).map(a=>'<section class="community" id="'+a.id+'" style="--accent:'+a.color+'"><h2>'+esc(a.title)+'</h2><p>'+esc(a.description)+'</p><p>'+link(base+'?area='+a.id,'Show the outline on the map')+' · '+link(story(a.related),byId.get(a.related).name)+'</p>'+sources(a.sources)+'</section>').join(''));
}
function germanGuides() {
  page('immigration','Immigration timeline',nav()+'<h1>How German-speaking families came to Austin</h1><p>A letter sent home, an organized crossing and a flight from political repression brought people to Texas under different circumstances. These six chapters connect that regional history with places you can visit in Austin.</p>'+
    eras.map(e=>'<section class="era"><p class="period">'+esc(e.period)+'</p><h2>'+esc(e.name)+'</h2><p>'+esc(e.paragraph)+'</p>'+list(e.stops)+sources(e.sources)+'</section>').join('')+
    '<section id="calendar"><h2>Hear the traditions in Austin</h2><p>For a visit that includes a concert, seasonal festival or performance, check the organizers’ current programs.</p>'+sources(guide.calendars)+'</section>');
  page('businesses','Businesses then and now',nav()+'<h1>Businesses then and now</h1><p>A name can survive a move, and a building can survive a business. Follow each story to its address, its sources, and the people who made a living there.</p>'+
    businesses.map(g=>'<section class="outing"><h2>'+esc(g.name)+'</h2><p>'+esc(g.description)+'</p>'+g.ids.map(id=>{const s=byId.get(id);return '<div class="business"><h3>'+link(story(id),s.name)+'</h3><p>'+esc(s.status)+' · '+esc(s.address)+'</p></div>';}).join('')+'</section>').join(''));
}

// Rebuild the static, shareable story pages from the same records used by the map.
const fs = require('node:fs');
const path = require('node:path');
const base = '/apps/austin-black-history/';
const dir = path.join(__dirname,'..',base.slice(1));
const read = name => JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'));
const {stops,outings} = read('tour.json');
const routes = read('routes.geojson').features.filter(f=>f.properties.mode==='walk');
const areas = read('communities.geojson').features.map(f=>f.properties);
const byId = new Map(stops.map(s=>[s.id,s]));
const esc = s => String(s).replace(/[&<>"']/g, char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const link = (href,text) => '<a href="'+esc(href)+'">'+esc(text)+'</a>';
const story = id => base+'stop/'+id+'/';
const city = 'https://storymaps.arcgis.com/stories/5cd6871ce4d84213b5079623a6c24917';
const template = fs.readFileSync(path.join(__dirname,'page-template.html'),'utf8');
const header = template.slice(0,template.indexOf('</head>'));
const shell = template.match(/<script src="\/shell\.js[^"]*"><\/script>/)[0];
function page(folder,title,content) {
  const head=header.replace('<title>Austin.Chat</title>','<title>'+esc(title)+' · Austin Black History · Austin.Chat</title>');
  const output=path.join(dir,folder);
  fs.mkdirSync(output,{recursive:true});
  fs.writeFileSync(path.join(output,'index.html'),head+'  <link rel="stylesheet" href="'+base+'reader.css">\n</head>\n<body><main class="page-main"><article class="atlas-reader">\n'+content+'\n</article></main>\n'+shell+'\n</body></html>\n');
}
function nav(mapLink=base) {
  return '<nav class="reader-nav" aria-label="Tour navigation">'+[link(mapLink,'← Tour map'),link(base+'stop/','Story directory'),link(base+'communities/','Community atlas')].join(' ')+'</nav>';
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
    '<h1>'+esc(s.name)+'</h1><p class="place-address">'+esc(s.address)+'</p>',
    '<figure><img src="'+base+'media/'+esc(image.file)+'" alt="'+esc(image.caption)+'"><figcaption id="credit">'+esc(image.caption)+' '+esc(image.kind)+' · '+credit+' · '+imageTerms+'.</figcaption></figure>',
    '<div class="prose"><h2>'+esc(s.heading)+'</h2>'+s.paragraphs.map(p=>'<p>'+esc(p)+'</p>').join('')+'</div>',
    (s.related?'<p>'+link(story(s.related),'Related stop · '+byId.get(s.related).name)+'</p>':''),
    '<section class="sources"><h2>Sources</h2><ul>'+s.sources.map(([name,url])=>'<li>'+link(url,name)+'</li>').join('')+'</ul></section>',
    '<p>'+link(base+'?route='+o.id,'Open the '+o.area+' outing on the map')+'</p>',
    '<nav class="pager" aria-label="Other stops on this outing">'+(previous?link(story(previous),'← '+byId.get(previous).name):'')+(next?link(story(next),byId.get(next).name+' →'):link(base+'stop/','Choose another outing →'))+'</nav>'
  ];
  page('stop/'+s.id,s.name,content.join('\n'));
}
const guide = nav()+'<h1>Austin Black History</h1><p>Seven outings trace how Black Austinites built homes, schools, businesses and places to gather. Choose a neighborhood to explore on foot or by bike.</p>'+
  '<img class="cover" src="'+base+'media/tour-print.webp" alt="Illustration of friends walking and cycling beneath an Austin oak"><p class="fine">Original AI-assisted tour illustration.</p>'+
  outings.map(o=>'<section class="outing" id="'+o.id+'"><p class="fine">'+esc(o.area)+'</p><h2>'+esc(o.name)+'</h2><p>'+esc(o.summary)+'</p>'+list(ordered(o))+link(base+'?route='+o.id,'Open this outing on the map →')+'</section>').join('');
page('stop','Story directory',guide);
page('communities','Community atlas',nav()+'<h1>Freedom communities</h1><p>After emancipation, Black families bought land, built homes and established schools, churches and businesses across Austin. Explore the community areas recorded by the City of Austin’s Oakwood Cemetery Chapel. These outlines approximate historic settlement areas. The City maps eastern and western Clarksville separately.</p><p>'+link(city,'Explore the City’s Freedom Communities in Austin atlas')+'</p>'+
  areas.sort((a,b)=>a.title.localeCompare(b.title)).map(a=>'<section class="community" id="'+a.id+'" style="--accent:'+a.color+'"><h2>'+esc(a.title)+'</h2><p>'+esc(a.description)+'</p><p>'+link(base+'?community='+a.id,'See the community outline on the map')+(byId.has(a.related)?' · '+link(story(a.related),'Read a related story about '+byId.get(a.related).name):'')+'</p></section>').join(''));

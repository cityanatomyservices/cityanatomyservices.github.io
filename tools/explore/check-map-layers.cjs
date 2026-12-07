/* Main-map controls and real boundary rendering. Auth is simulated; no real
   accounts are created and no Supabase writes leave this browser context. */
const {chromium}=require('../video/node_modules/playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),os=require('node:os'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..');let browser,server;
async function serve(){
 const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.geojson':'application/json','.svg':'image/svg+xml'};
 server=http.createServer((req,res)=>{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403).end();return;}if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');fs.readFile(file,(err,data)=>{if(err){res.writeHead(404).end();return;}res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(data);});});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));return `http://127.0.0.1:${server.address().port}`;
}
async function ready(page){const f=await(await page.locator('#app-window').elementHandle()).contentFrame();await f.waitForFunction(()=>window.chatMap&&window.austinExplore&&window.AustinMapLayers?.close,{},{timeout:45000});await f.waitForFunction(()=>!chatMap.isMoving());return f;}
async function layersOpen(f){if(await f.locator('#plan-panel').isVisible())await f.locator('#plan-panel-close').click();if(await f.locator('#map-layers-panel').isHidden())await f.locator('#ctrlMapLayers').click();}
(async()=>{try{
 const base=process.argv[2]||await serve();
 browser=await chromium.launch({executablePath:require('../browser.cjs').executablePath(),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const width of [1280,390]){
  const context=await browser.newContext({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500});
  await context.route('https://*.supabase.co/**',route=>{
   if(new URL(route.request().url()).pathname!=='/auth/v1/signup')return route.fulfill({status:400,json:{message:'No live account requests in this check'}});
   const id=crypto.randomUUID(),exp=Math.floor(Date.now()/1000)+3600,encode=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
   return route.fulfill({json:{access_token:encode({alg:'HS256',typ:'JWT'})+'.'+encode({sub:id,exp,role:'authenticated',is_anonymous:true})+'.fixture',refresh_token:crypto.randomUUID(),expires_in:3600,expires_at:exp,token_type:'bearer',user:{id,is_anonymous:true,app_metadata:{},user_metadata:{},aud:'authenticated'}}});
  });
  const page=await context.newPage(),errors=[],boundaryRequests=[];page.setDefaultTimeout(45000);page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/\/(zipcodes|council_districts)\.geojson/.test(r.url()))boundaryRequests.push(r.url());});
  await page.goto(base);let f=await ready(page);
  assert.deepEqual(await f.locator('#stack > .round').evaluateAll(buttons=>buttons.map(b=>b.id)), [
    'ctrlAroundMe', 'ctrlDayPlan', 'ctrlFreeChatMaps', 'ctrlShoppingGuides', 'ctrlGeofences', 'ctrlGeofenceGames', 'ctrlBuildHere'
  ]);
  assert.deepEqual(await f.locator('#stack a').evaluateAll(links=>links.map(a=>[a.getAttribute('aria-label'),a.pathname,a.target])), [
    ['Free chat maps','/chatmaps/','_top'],
    ['$3 Shopping guides','/shopping-guides/','_top'],
    ['$10 Geofences','/geofences/manage/','_top'],
    ['Geofence Games','/geofencegames/','_top'],
    ['What can I build here?','/what-can-i-build-here/','_top']
  ]);
  assert.equal(await f.locator('.maplibregl-ctrl-top-left #ctrlLocate').count(),1);
  assert.equal(await f.locator('.maplibregl-ctrl-top-left #ctrlMapLayers').count(),1);
  assert.equal(await f.locator('#explore-panel #ctrlClassifieds').count(),1);
  assert.equal(await f.locator('#ctrlMedia,#media-panel').count(),0);assert.equal(await f.locator('#map-layers-panel').isHidden(),true);
  assert.equal(boundaryRequests.length,0,'boundaries are not downloaded by default');
  assert.equal(await f.locator('#ctrlTilt').getAttribute('aria-pressed'),'true');assert.equal(await f.evaluate(()=>chatMap.getLayoutProperty('satellite','visibility')),'none');
  assert.ok(await f.evaluate(()=>chatMap.getPitch()>50));
  await f.evaluate(()=>{window.boundaryErrors=[];chatMap.on('error',e=>{if(/boundary-|zipcodes|council_districts/.test(e.error?.message||''))boundaryErrors.push(e.error.message);});});
  await f.evaluate(()=>PlanPanel.browse());
  await f.locator('#plan-panel #ctrlClassifieds').waitFor();
  assert.equal(await f.locator('#plan-panel #ctrlProApps').count(),0);
  assert.ok(await f.locator('#plan-panel #ctrlSpecialEvents').isVisible());
  await f.locator('#plan-panel-close').click();
  for(const [control,panel] of [['ctrlDayPlan','plan-panel'],['ctrlAroundMe','around-dialog']]){
   await layersOpen(f);await f.locator('#'+control).click();assert.equal(await f.locator('#map-layers-panel').isHidden(),true);assert.equal(await f.locator('#'+panel).isVisible(),true);
   // Existing phone Explore/Day Plan panels span the map and cover lower
   // controls; use their normal close buttons before switching on a phone.
   if(width<500&&control==='ctrlDayPlan')await f.getByRole('button',{name:'Hide planner',exact:true}).click();
   if(control==='ctrlAroundMe')await f.locator('#around-close').click();
   await f.locator('#ctrlMapLayers').click();assert.equal(await f.locator('#'+panel).isHidden(),true);assert.equal(await f.locator('#map-layers-panel').isVisible(),true);
  }
  await f.locator('#map-layers-close').press('Escape');assert.equal(await f.locator('#map-layers-panel').isHidden(),true);assert.equal(await f.locator('#ctrlMapLayers').evaluate(el=>el===document.activeElement),true);
  await f.evaluate(()=>PlanPanel.browse());await f.locator('#plan-panel-close').click();await layersOpen(f);if(await f.locator('#ctrlTilt').getAttribute('aria-pressed')==='false'){await f.locator('#ctrlTilt').click();await f.waitForFunction(()=>chatMap.getPitch()>50);}
  await f.locator('#ctrlTilt').click();await f.waitForFunction(()=>chatMap.getPitch()===0);
  await f.locator('#ctrlTilt').click();await f.waitForFunction(()=>chatMap.getPitch()>50);
  await f.locator('#ctrlSatellite').click();assert.equal(await f.evaluate(()=>chatMap.getLayoutProperty('satellite','visibility')),'visible');
  await f.locator('#ctrlSatellite').click();assert.equal(await f.evaluate(()=>chatMap.getLayoutProperty('satellite','visibility')),'none');
  await f.locator('#ctrlExtent').click();await f.waitForFunction(()=>!chatMap.isMoving()&&chatMap.getPitch()===0);assert.equal(await f.locator('#ctrlTilt').getAttribute('aria-pressed'),'false');
  const camera=await f.evaluate(()=>({center:chatMap.getCenter().toArray(),zoom:chatMap.getZoom()}));
  for(const [input,id,count] of [['layerZipCodes','zip',44],['layerCouncilDistricts','council',10]]){
   await f.locator('#'+input).check();await f.waitForFunction(id=>chatMap.getLayer('boundary-'+id+'-line')&&chatMap.getLayoutProperty('boundary-'+id+'-line','visibility')==='visible',id);
   assert.equal(await f.evaluate(async id=>(await chatMap.getSource('boundary-'+id).getData()).features.length,id),count);
   if(id==='zip')assert.deepEqual(await f.evaluate(async()=>[...new Set((await chatMap.getSource('boundary-zip').getData()).features.map(f=>f.properties.city))]),['Austin']);
   await f.waitForFunction(id=>chatMap.queryRenderedFeatures({layers:['boundary-'+id+'-line']}).length>0,id);
  }
  assert.deepEqual(await f.evaluate(()=>({center:chatMap.getCenter().toArray(),zoom:chatMap.getZoom()})),camera,'boundary toggles do not move the map');
  assert.deepEqual(await f.evaluate(()=>boundaryErrors),[]);
  const bounds=await f.locator('#map-layers-panel').boundingBox();assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width&&bounds.height<900,'panel fits the viewport');
  await page.screenshot({path:`/tmp/austin-map-layers-${width}.png`});
  await page.evaluate(()=>{localStorage.setItem('theme','dark');document.documentElement.dataset.theme='dark';});await f.evaluate(()=>{document.documentElement.dataset.theme='dark';});
  await page.screenshot({path:`/tmp/austin-map-layers-${width}-dark.png`});
  for(const [input,id] of [['layerZipCodes','zip'],['layerCouncilDistricts','council']]){await f.locator('#'+input).uncheck();assert.equal(await f.evaluate(id=>chatMap.getLayoutProperty('boundary-'+id+'-line','visibility'),id),'none');}
  await page.reload();f=await ready(page);assert.equal(await f.locator('[data-boundary]:checked').count(),0);assert.equal(await f.evaluate(()=>!!chatMap.getSource('boundary-zip')||!!chatMap.getSource('boundary-council')),false);
  assert.equal(await f.locator('#ctrlTilt').getAttribute('aria-pressed'),'true');assert.equal(await f.evaluate(()=>chatMap.getLayoutProperty('satellite','visibility')),'none');
  // A failed load is actionable and retrying the toggle succeeds.
  await context.route('**/chat/data/zipcodes.geojson?*',route=>route.fulfill({status:503,body:'Unavailable'}),{times:1});
  await layersOpen(f);await f.locator('#layerZipCodes').click();await f.locator('[data-boundary-status=zip]').filter({hasText:'Could not load'}).waitFor();assert.equal(await f.locator('#layerZipCodes').isChecked(),false);
  let release;const gate=new Promise(resolve=>{release=resolve;});
  await context.route('**/chat/data/zipcodes.geojson?*',async route=>{await gate;await route.continue();},{times:1});
  await f.locator('#layerZipCodes').check();await f.locator('[data-boundary-status=zip]').filter({hasText:'Loading'}).waitFor();await f.locator('#layerZipCodes').uncheck();release();
  await f.waitForFunction(()=>!document.querySelector('[data-boundary-status=zip]').textContent);
  await f.locator('#layerZipCodes').check();await f.waitForFunction(()=>chatMap.getLayer('boundary-zip-line')&&chatMap.getLayoutProperty('boundary-zip-line','visibility')==='visible');
  assert.deepEqual(errors,[]);
  console.log(`${width}px: order, exclusive panels, view controls, both real boundary layers, stable camera, light/dark layout, refresh, failed-load retry and pending-load toggles passed.`);
  // The fixture rejects membership lookups. Check its gate, then the map itself.
  await page.goto(base+'/apps/austin-pizza/');await page.locator('.pro-app-gate p').filter({hasText:'Sign in'}).waitFor();
  assert.equal(await page.locator('#app-window').isHidden(),true);
  await page.goto(base+'/apps/austin-pizza/map.html');const catalog=page;await catalog.locator('[data-map-ui-ready=true]').waitFor();
  assert.deepEqual(await catalog.locator('#tour-bar > button').evaluateAll(buttons=>buttons.map(b=>b.id)),['filter-button','extent','btn-tilt','guide-button']);
  assert.equal(await catalog.locator('.maplibregl-ctrl-top-left #map-utilities button').count(),3);
  await catalog.locator('#guide-button').click();assert.equal(await catalog.locator('#guide').isVisible(),true);
  console.log(`${width}px: catalog map has the shared left controls and opens its guide info.`);
  for (const tour of ['1885murdertour', 'moontowertour']) {
    await page.goto(base + '/' + tour + '/app.html?standalone');
    await page.locator('[data-map-ui-ready=true]').waitFor();
    const left = page.locator('.maplibregl-ctrl-top-left');
    assert.equal(await left.getByRole('button').count(), 6);
    const bar = page.getByRole('group', {name: 'Tour controls'});
    const barBox = await bar.boundingBox();
    assert.ok(Math.abs(barBox.y + barBox.height - page.viewportSize().height) < 2);
    const buttons = bar.locator(':scope > button');
    assert.deepEqual(await buttons.evaluateAll(items => items.map(item => item.id)),
      ['chip', 'distance', 'btn-travel', 'btn-tilt', 'btn-info']);
    let previousRight = 0;
    for (const button of await buttons.all()) {
      const box = await button.boundingBox();
      assert.ok(box.width >= 44 && box.height >= 44);
      assert.ok(box.y >= barBox.y && box.y + box.height <= barBox.y + barBox.height);
      assert.ok(box.x >= previousRight && box.x + box.width <= page.viewportSize().width);
      previousRight = box.x + box.width;
    }
    const stops = bar.locator('#chip');
    await stops.click();
    assert.equal(await bar.locator('.picker-row').count(), tour === '1885murdertour' ? 8 : 17);
    const pickerBox = await bar.locator('#picker').boundingBox();
    assert.ok(pickerBox.y + pickerBox.height <= barBox.y);
    await stops.press('Escape');
    assert.equal(await stops.getAttribute('aria-expanded'), 'false');
    assert.ok(await page.evaluate(() => austinMap.getPitch() > 50 && austinMap.getZoom() >= 16));
    await page.waitForFunction(() => austinMap.queryRenderedFeatures({layers:['tour-buildings-3d']}).length > 0);
    await bar.getByRole('button', {name:/Switch to flat 2D view/}).click();
    await page.waitForFunction(() => !austinMap.isMoving() && austinMap.getPitch() === 0 && austinMap.getLayoutProperty('tour-buildings-3d','visibility') === 'none');
    await bar.getByRole('button', {name:/Switch to tilted 3D view/}).click();
    await page.waitForFunction(() => !austinMap.isMoving() && austinMap.getPitch() > 50 && austinMap.getLayoutProperty('tour-buildings-3d','visibility') === 'visible');
    await left.getByRole('button', {name:'Map layers'}).click();
    await page.locator('#layerZipCodes').check();
    await page.waitForFunction(() => !!austinMap.getLayer('boundary-zip-line'));
    await page.getByRole('button', {name:'Close Map layers'}).click();
    for (const mode of ['bike', 'foot']) {
      await page.getByRole('button', {name:mode === 'bike' ? /Switch to biking paths/i : /Switch to walking paths/i}).click();
      assert.equal(await bar.locator('#btn-travel').textContent(), mode === 'bike' ? 'Bike' : 'Walk');
      await page.waitForFunction(async expected => {
        const data = await austinMap.getSource('routes')?.getData();
        return data?.features.length && data.features.every(feature => feature.properties.mode === expected);
      }, mode);
    }
    console.log(`${width}px: ${tour} displayed walking and biking routes with the shared left controls.`);
  }
  await page.goto(base + '/merch/');
  await page.getByRole('heading', {name:'Merch', exact:true}).waitFor();
  assert.ok(await page.locator('main p').textContent());
  await context.close();
 }
}finally{if(browser)await browser.close();if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}}})().catch(e=>{console.error(e.stack);process.exitCode=1;});

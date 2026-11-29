/* Real main-map UI with fixture identity/presence. No production account,
   conversation or planner writes. Pass the deployed origin for a live check. */
const {chromium}=require('../video/node_modules/playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..'),output=path.resolve(root,'..','.tmp','austin-neighborhood-businesses');
let browser,server;
async function serve(){
 const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.geojson':'application/json','.svg':'image/svg+xml'};
 server=http.createServer((req,res)=>{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403).end();return;}if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');fs.readFile(file,(err,data)=>{if(err){res.writeHead(404).end();return;}res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(data);});});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));return `http://127.0.0.1:${server.address().port}`;
}
async function check(base,width,member) {
  const context = await browser.newContext({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500,permissions:['geolocation'],geolocation:{longitude:-97.7431,latitude:30.2672,accuracy:5}});
  const id=crypto.randomUUID(), exp=Math.floor(Date.now()/1000)+3600, enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
  const session={access_token:enc({alg:'HS256',typ:'JWT'})+'.'+enc({sub:id,exp,role:'authenticated',is_anonymous:!member})+'.fixture',refresh_token:crypto.randomUUID(),expires_in:3600,expires_at:exp,token_type:'bearer',user:{id,is_anonymous:!member,aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}}};
  if(member) await context.addInitScript(s=>localStorage.setItem('sb-aqbyxpiwugcvoephsvpm-auth-token', JSON.stringify(s)),session);
  let settings=null, lines=[], peers=0; const calls=[];
  await context.route('https://*.supabase.co/**', async route=>{
    const p=new URL(route.request().url()).pathname;
    const reply=json=>route.fulfill({json});
    if (p==='/auth/v1/user') return reply(session.user);
    if (/^\/auth\/v1\/(token|signup)$/.test(p)) return reply(session);
    if (p.endsWith('/member_load')) return reply({profile:{handle:'River Profile',emoji:'R'},favorites:[],preferences:{},progress:[]});
    if (p.endsWith('/geofence_map')) return reply({circles:[]});
    if (p.endsWith('/nearby_chat_settings')) { const b=route.request().postDataJSON();if(b.p_write)settings=b.p_value;return reply(settings); }
    if (p.endsWith('/nearby_chat')) {
      const b=route.request().postDataJSON(); calls.push(b);
      assert.ok(Object.keys(b).every(k=>['p_visit','p_scope','p_visible','p_profile','p_neighborhood','p_x','p_y','p_text','p_request'].includes(k)));
      if (b.p_x!=null) {assert.equal(b.p_x,197);assert.equal(b.p_y,237);assert.equal(b.p_neighborhood,'downtown');}
      if(!b.p_visible)lines=[];
      if(b.p_text){assert.equal(b.p_visible,true);lines.push({id:1,name:'River',neighborhood:'holly',body:b.p_text,self:false});}
      const counts={0:peers,1:b.p_x==null?null:peers,2:b.p_x==null?null:peers,4:b.p_x==null?null:peers};
      return reply({counts,name:b.p_profile?'River Profile':'SunnyFox-'+b.p_visit.slice(-4),people:peers?[{name:'River',neighborhood:'holly'}]:[],messages:lines});
    }
    return route.fulfill({status:400,json:{message:'Fixture-only check'}});
  });
  const page=await context.newPage(), errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(25000);
  if(width===390) await page.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:get.call(this,type,...args);};});
  await page.goto(base);const f=page.frameLocator('#app-window'), card=f.locator('#around-dialog');
  assert.equal(await f.locator('#ctrlChat').count(),0);
  assert.equal(await f.locator('script[src*="/chat.js?"]').count(),0,'The home map does not load legacy coordinate-sharing chat');
  const open=()=>f.getByRole('button',{name:'Around me now',exact:true}).click();
  await open();await card.locator('#nearby-area').filter({hasText:'Downtown'}).waitFor();
  await card.locator('[data-range="1"][aria-label$="0 available"]').waitFor();
  assert.equal(await card.getByRole('tab',{name:'Chat',exact:true}).getAttribute('aria-selected'),'true');
  assert.equal(await card.locator('#nearby-save').isEnabled(),member);assert.ok(calls.every(b=>!b.p_visible));
  await card.getByRole('button',{name:'Join chat',exact:true}).click();await card.locator('#nearby-compose').waitFor();
  await card.locator('#around-chat-status').filter({hasText:'No one else'}).waitFor();
  assert.equal(await card.locator('#nearby-send').isDisabled(),true);
  peers=1;await card.locator('[data-range="0"]').click();await card.locator('[data-range="0"][aria-label="Austin, 1 available"]').waitFor();
  await card.locator('#nearby-roster summary').click();assert.equal(await card.locator('#nearby-people small').innerText(),'Holly');
  if(member){await card.locator('#nearby-identity').selectOption('profile');await card.locator('#nearby-name').filter({hasText:'River Profile'}).waitFor();await card.locator('#nearby-save').check();await card.locator('#nearby-save-status').filter({hasText:'Settings saved.'}).waitFor();assert.deepEqual(settings,{scope:0,profile:true,visible:true});}
  await card.locator('#nearby-text').fill('Fixture draft');await card.getByRole('tab',{name:'Businesses'}).click();
  await card.locator('[data-miles="0.25"]').click();await card.locator('#around-status').filter({hasText:'mapped businesses within'}).waitFor();
  await card.getByRole('tab',{name:'Chat',exact:true}).click();assert.equal(await card.locator('#nearby-text').inputValue(),'Fixture draft');
  await card.locator('#nearby-send').click();await card.locator('#nearby-lines li').filter({hasText:'Fixture draft'}).waitFor();
  assert.equal(await card.locator('#nearby-lines li small').innerText(),'Holly');
  await card.locator('#nearby-visible').uncheck();await card.locator('#around-chat-status').filter({hasText:'hidden'}).waitFor();
  assert.equal(calls.at(-1).p_visible,false);assert.equal(await card.locator('#nearby-compose').isHidden(),true);
  await card.getByRole('button',{name:'Leave chat',exact:true}).click();
  await page.screenshot({path:path.join(output,'nearby-chat-'+width+'.png')});
  assert.equal(await card.evaluate(el=>el.scrollWidth>el.clientWidth),false);
  await page.reload();await open();await card.locator('#nearby-name').filter({hasText:member?'River Profile':'SunnyFox-'}).waitFor();
  assert.equal(await card.locator('#nearby-save').isChecked(),member);assert.equal(await card.locator('[aria-pressed="true"][data-range]').getAttribute('data-range'),member?'0':'1');
  assert.equal(await card.locator('#nearby-visible').isChecked(),!member);assert.equal(await card.locator('#nearby-join').innerText(),'Join chat');
  if(member){await card.locator('#nearby-save').uncheck();await card.locator('#nearby-save-status').filter({hasText:'removed'}).waitFor();assert.equal(settings,null);}
  const oldVisit=calls.at(-1).p_visit;
  await card.locator('#nearby-identity').selectOption('anon');await card.locator('#nearby-randomize').click();
  await card.locator('#nearby-name').filter({hasText:'SunnyFox-'}).waitFor();
  assert.ok(calls.some(b=>b.p_visit===oldVisit && !Object.hasOwn(b,'p_scope')));
  await context.addInitScript(()=>Object.defineProperty(navigator,'geolocation',{value:{watchPosition:()=>1,clearWatch(){},getCurrentPosition(ok,fail){fail({code:1});}}}));
  await page.reload();await open();await card.locator('#nearby-area').filter({hasText:'Allow location'}).waitFor();
  await card.locator('[data-range="0"]').click();await card.locator('[aria-label="Austin, 1 available"]').waitFor();
  assert.equal(await card.locator('#nearby-join').isDisabled(),true);assert.equal(await card.locator('[data-range="1"] small').innerText(),'—');
  assert.deepEqual(errors,[]);await context.close();console.log(width+'px passed default chat, distance counts, alias, visibility, delivery, neighborhoods, business search and saved settings.');
}
(async()=>{try{
  const base=process.argv[2]||await serve();fs.mkdirSync(output,{recursive:true});
  browser=await chromium.launch({executablePath:require('../browser.cjs').executablePath(),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  await check(base,1280,true);await check(base,390,false);
}finally{await browser?.close();if(server){server.closeAllConnections();server.close();}}})().catch(e=>{console.error(e);process.exitCode=1;});

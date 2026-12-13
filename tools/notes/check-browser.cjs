// Serve the real page with a shared in-memory feed. The optional live check never posts.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {chromium} = require('../video/node_modules/playwright-core');
const {executablePath} = require('../browser.cjs');
const root = path.resolve(__dirname,'../..');
const live = process.argv.includes('--live');
const origin = live ? 'https://austin.chat' : 'http://localhost';
const errors = [], rows = [], keys = new Map();
let dropReply = false;
async function open(browser,width) {
  const page = await browser.newPage({viewport:{width,height:850},timezoneId:'Asia/Tokyo'});
  page.on('pageerror',e => errors.push(e.message));
  page.on('request',r => {
    if (r.url().includes('/auth/v1/signup')) errors.push('Unexpected guest sign-in');
  });
  if (!live) await page.route('**/*', async route => {
    const req = route.request(), url = new URL(req.url());
    if (url.hostname === 'cdn.jsdelivr.net') return route.fulfill({contentType:'text/javascript',body:`window.supabase={createClient:base=>({auth:{onAuthStateChange(){}},rpc:async(name,args)=>({data:await (await fetch(base+'/rest/v1/rpc/'+name,{method:'POST',body:JSON.stringify(args)})).json()})})}`});
    if (url.pathname.includes('/rest/v1/rpc/')) {
      const method = url.pathname.split('/').pop(), args = req.postDataJSON();
      if (method === 'visitor_testing_enabled') return route.fulfill({json:true});
      if (method === 'notes_feed') return route.fulfill({json:rows.filter(row => row.id>args.p_after).slice(0,150)});
      if (method === 'notes_post') {
        if (!keys.has(args.p_request)) {
          rows.push({id:rows.length+1,posted_at:'2026-12-13T22:23:42.000Z',body:args.p_body,author:args.p_author});
          keys.set(args.p_request,rows.length);
        }
        if (dropReply) { dropReply=false; return route.abort(); }
        return route.fulfill({json:keys.get(args.p_request)});
      }
    }
    if (url.origin !== origin) return route.abort();
    const name = path.resolve(root,'.'+(url.pathname==='/notes' ? '/notes/index.html' : url.pathname));
    if (!name.startsWith(root + path.sep) || !fs.existsSync(name)) return route.fulfill({status:404});
    return route.fulfill({path:name,contentType:path.extname(name)==='.mjs'?'text/javascript':undefined});
  });
  const feed = page.waitForResponse(r=>r.url().includes('/rpc/notes_feed') && r.request().method()==='POST');
  await page.goto(origin+'/notes');
  assert.equal((await feed).status(),200);
  await page.waitForFunction(()=>/^\d+ note/.test(document.querySelector('#summary')?.textContent));
  assert.equal(await page.locator('.sign-in-button').count(),0);
  assert.match(await page.locator('meta[name=robots]').getAttribute('content'),/noindex/);
  assert.equal(await page.locator('#body').isEditable(),true);
  assert.equal(await page.locator('#post').isDisabled(),true);
  return page;
}
async function fits(page) {
  assert(await page.evaluate(()=>['html','.page-main','.notebook'].every(s=>{
    const e=document.querySelector(s);return e.scrollWidth<=e.clientWidth+1;
  })));
}
(async()=>{
  const browser=await chromium.launch({executablePath:executablePath(),headless:true});
  try {
    const a=await open(browser,1280), b=await open(browser,390);
    await fits(a);await fits(b);
    if (live) {
      await b.fill('#body','Unsent layout check');
      assert(await b.isEnabled('#post'));
      assert.deepEqual(errors,[]);
      console.log('Live URL, public feed, no login, posting controls and layout passed on phone and desktop.');
      return;
    }
    await a.fill('#body','  \n ');
    assert(await a.isDisabled('#post'));
    await a.fill('#author','Sam');
    await a.fill('#body','Check the new route on South Congress.\n#Austin #Follow-up');
    await a.click('#post');
    await a.waitForSelector('article');
    assert.equal(await a.isVisible('#more'),false);
    assert.equal(await a.isVisible('#clear'),false);
    assert((await a.locator('#feed').boundingBox()).width > 650);
    assert.match(await a.innerText('time'),/Dec 13, 2026.*4:23 PM CST/);
    await b.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    await b.waitForSelector('article');
    assert.equal(await b.innerText('article strong'),'Sam');
    assert.equal(await b.inputValue('#author'),'');
    await b.fill('#body','Book a table for Friday. #planning #austinfood');
    dropReply=true;
    await b.click('#post');
    await b.waitForSelector('#status.error');
    assert.match(await b.inputValue('#body'),/Friday/);
    await b.click('#post');
    await b.waitForFunction(()=>document.querySelectorAll('article').length===2);
    assert.equal(rows.length,2);
    await a.reload();
    await a.waitForSelector('article');
    assert.equal(await a.inputValue('#author'),'Sam');
    if(process.env.NOTES_PROOF) {
      await a.screenshot({path:process.env.NOTES_PROOF+'-wide.png'});
      await b.screenshot({path:process.env.NOTES_PROOF+'-phone.png'});
    }
    await a.fill('#search','#AUSTIN Sam');
    assert.equal(await a.locator('article').count(),1);
    await a.click('#clear');
    await a.getByRole('button',{name:'Filter by #Austin',exact:true}).click();
    assert.equal(await a.locator('article').count(),1);
    await a.getByRole('button',{name:'#Follow-up',exact:true}).click();
    assert.equal(await a.locator('article').count(),1);
    await a.fill('#search','not-found');
    assert.match(await a.innerText('#feed'),/No matches/);
    await a.click('#clear');
    await a.selectOption('#order','old');
    assert.match(await a.locator('article').first().innerText(),/Congress/);
    await b.fill('#body','<svg onload="alert(1)"> #café #'+'a'.repeat(150));
    await b.press('#body','Control+Enter');
    await b.waitForSelector('article:nth-child(3)');
    assert.equal(await b.locator('article svg').count(),0);
    await b.click('.theme-toggle');
    for(const width of [320,375,390,768]) {
      await b.setViewportSize({width,height:820});
      await fits(b);
    }
    for(let i=0;i<165;i++) rows.push({id:rows.length+1,posted_at:'2026-08-18T18:55:00Z',body:'Note '+i,author:''});
    await a.reload();
    await a.waitForFunction(()=>document.querySelector('#summary').textContent==='168 notes');
    await a.click('#more');
    assert.equal(await a.locator('article').count(),80);
    await a.fill('#search','Note 164');
    assert.match(await a.innerText('time'),/1:55 PM CDT/);
    assert.deepEqual(errors,[]);
    console.log('Shared feed, retry, timestamps, names, filtering, sort, literal text, phone layout and pagination passed.');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

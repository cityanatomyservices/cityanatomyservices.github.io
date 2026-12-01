// Exercise the published frame without contacting social profiles or creating accounts.
const assert = require('node:assert/strict');
const {chromium} = require('./video/node_modules/playwright-core');
const {executablePath} = require('./browser.cjs');

const origin = new URL(process.argv[2] || 'http://127.0.0.1:18977').origin;
const names = ['YouTube', 'TikTok', 'X', 'Substack', 'Patreon'];
const tiktokProfile = 'https://www.tiktok.com/@austin.chat';
const frameScripts = new Set(['/shell.js', '/ticker/ticker.js', '/ticker/model.js',
  '/chat/explore/config.js', '/chat/explore/model.js']);
async function frameOnly(route) {
  const request = route.request(), url = new URL(request.url());
  if (url.href === tiktokProfile && request.isNavigationRequest()) {
    return route.fulfill({contentType: 'text/html', body: 'Social link test destination'});
  }
  if (url.origin !== origin) return route.abort();
  if (request.resourceType() === 'document' && request.frame().parentFrame()) {
    return route.fulfill({contentType: 'text/html', body: `<!doctype html>
      <link rel="stylesheet" href="/topicmap/style.css">
      <div class="page"><div id="map"></div>
      <button style="position:absolute;top:12px;right:12px">Map tool</button>
      <button style="position:absolute;top:55%;left:40%">Map surface</button></div>`});
  }
  if (request.resourceType() === 'script' && !frameScripts.has(url.pathname)) return route.abort();
  return route.continue();
}

async function check(browser, width, touch) {
  const context = await browser.newContext({viewport: {width, height: 844}, hasTouch: touch, isMobile: touch});
  try {
    await context.route('**/*', frameOnly);
    const page = await context.newPage();
    await page.goto(origin);
    const button = page.getByRole('button', {name: 'Social links', exact: true});
    const menu = page.locator('#social-links'), links = menu.getByRole('link');
    // The account label changes after sign-in. Both versions must fit.
    await page.locator('.sign-in-button').evaluate(el => { el.textContent = 'Account'; el.disabled = false; });
    await page.locator('.ticker-bar').waitFor();
    for (const selector of ['.social-toggle', '.sign-in-button', '.brand-center', '.theme-toggle']) {
      const box = await page.locator(selector).boundingBox();
      assert.ok(box && box.x >= 0 && box.x + box.width <= width, selector + ' fits');
    }
    const [social, account, brand] = await Promise.all(
      ['.social-toggle', '.sign-in-button', '.brand-center'].map(sel => page.locator(sel).boundingBox()));
    assert.ok(social.x + social.width <= account.x && account.x + account.width <= brand.x);
    const map = page.locator('#app-window');
    await page.locator('#app-window.map-under-header').waitFor();
    const before = await map.boundingBox();
    assert.equal(before.y, 0, 'map iframe starts behind the header');
    const header = page.locator('.topbar');
    assert.equal(await header.evaluate(el => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)');
    const gap = {x: Math.floor(width * .68), y: 2};
    assert.ok(await page.evaluate(p => document.elementFromPoint(p.x, p.y).id === 'app-window', gap), 'header gaps pass input to the map');
    const inner = page.frameLocator('#app-window');
    assert.ok(await inner.locator('#map').evaluate((map, p) => document.elementFromPoint(p.x, p.y) === map, gap), 'map surface fills the gap');
    const tool = await inner.getByText('Map tool').boundingBox();
    assert.ok(tool.y >= (await header.boundingBox()).height, 'map controls clear the header');
    if (touch) await button.tap(); else await button.hover();
    await menu.waitFor();
    assert.equal(await button.getAttribute('aria-expanded'), 'true');
    assert.deepEqual(await links.allTextContents().then(values => values.map(v => v.trim())), names);
    const destinations = await links.evaluateAll(rows => rows.map(a => a.href));
    const tiktok = menu.getByRole('link', {name: 'TikTok', exact: true});
    assert.equal(await tiktok.getAttribute('href'), tiktokProfile);
    assert.ok(await links.evaluateAll(rows => rows.every(a => a.protocol === 'https:' && a.target === '_blank' && a.relList.contains('noopener'))));
    assert.deepEqual(await map.boundingBox(), before, 'opening the dropdown must not resize the map');
    if (touch) {
      await button.tap(); await menu.waitFor({state:'hidden'});
      await button.tap();
      await page.frameLocator('#app-window').getByText('Map surface').tap();
    } else {
      await links.first().hover();
      await page.waitForTimeout(240);
      assert.ok(await menu.isVisible(), 'the mouse can travel to a link');
      await page.locator('.brand-center').hover(); await menu.waitFor({state:'hidden'});
      await button.hover();
      const opened = page.waitForEvent('popup');
      await tiktok.click();
      const popup = await opened; await popup.waitForURL(tiktokProfile);
      await popup.close(); await menu.waitFor({state: 'hidden'});
      await button.focus(); await page.keyboard.press('Enter'); await page.keyboard.press('Tab');
      assert.ok(await links.first().evaluate(a => a === document.activeElement));
      await page.keyboard.press('Escape'); await menu.waitFor({state:'hidden'});
      assert.ok(await button.evaluate(el => el === document.activeElement));
      await page.keyboard.press('ArrowDown'); await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab'); await links.last().focus(); await page.keyboard.press('Tab');
    }
    await menu.waitFor({state:'hidden'});
    assert.equal(await button.getAttribute('aria-expanded'), 'false');
    await page.locator('.theme-toggle').click();
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
    await page.getByRole('button', {name: 'Austin now', exact: true}).click();
    await page.locator('.ticker-panel:visible').first().waitFor();

    for (const path of ['/', '/maps/datacenters/', '/apps/austin-pizza/', '/what-can-i-build-here/',
      '/geofences/', '/geofences/manage/', '/maps/austin-studio-tour/stops/1/']) {
      const response = await page.goto(origin + path);
      // Expired studio stops are deliberately excluded from the published artifact.
      if (path.includes('/stops/') && response.status() === 404) continue;
      assert.equal(response.status(), 200, path);
      await page.locator('.ticker-bar').waitFor();
      assert.equal(await page.locator('.home-footer').count(), 0, path);
      const ticker = await page.locator('#austin-ticker').boundingBox();
      assert.ok(Math.abs(ticker.y + ticker.height - 844) <= 1, path + ' ticker reaches bottom');
      if (await map.count()) {
        const box = await map.boundingBox();
        assert.ok(Math.abs(box.y + box.height - ticker.y) <= 1, path + ' map reaches ticker');
      }
    }
    for (const tour of ['1885', 'moontower']) {
      await page.goto(origin + '/apps/' + tour + '/');
      assert.equal(await page.locator('#austin-ticker,script[src^="/ticker/"]').count(), 0);
      const tourMap = await page.locator('.map-hero').boundingBox();
      assert.ok(Math.abs(tourMap.y + tourMap.height - 844) <= 1, tour + ' map reaches bottom');
    }
    await page.goto(origin + '/apps/1885/1molliesmith/');
    await page.locator('.ticker-bar').waitFor();
    await page.goto(origin + '/contact/');
    assert.deepEqual(await page.locator('.home-footer a').evaluateAll(rows => rows.map(a=>a.href)), destinations);
    assert.equal((await page.locator('.page-main').boundingBox()).y, 0);
    assert.ok((await page.locator('h1').boundingBox()).y >= (await header.boundingBox()).height);
    console.log(width + 'px passed social menu, map space, ticker and reading-page checks.');
  } finally { await context.close(); }
}

(async () => {
  const browser = await chromium.launch({executablePath: executablePath()});
  try {
    await check(browser, 1280, false);
    await check(browser, 390, true);
    await check(browser, 320, true);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });

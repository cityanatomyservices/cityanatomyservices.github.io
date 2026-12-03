// shell.js — THE FRAME AROUND EVERY PAGE (owner, 2026-10-22: "keep it looking
// exactly the same as the homepage except what is in the center").
//
// The shared header holds account, social links and theme controls. The ticker
// follows the main content. Reading pages also retain their social footer.
(function () {
  // ── day / night, before anything paints ──────────────────────────────────
  // Day is the default (owner, 2026-09-10); night is remembered once chosen.
  const stored = localStorage.getItem('theme');
  document.documentElement.dataset.theme = stored === 'dark' ? 'dark' : 'light';

  const profiles = [
    { name: "YouTube", href: "https://www.youtube.com/channel/UC2ITzNUJIanC_vzmHZdZs9Q", icon: "M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.5 31.5 0 0 0 0 12a31.5 31.5 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.5 31.5 0 0 0 24 12a31.5 31.5 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" },
    { name: "TikTok", href: "https://www.tiktok.com/@austin.chat", icon: "M12.5 2h3.1c.2 1.9 1.4 3.5 3.1 4.2.7.3 1.5.5 2.3.5v3.1c-1.9 0-3.7-.6-5.2-1.6v7.3c0 3.6-2.9 6.5-6.5 6.5S2.8 19.1 2.8 15.5 5.7 9 9.3 9c.4 0 .7 0 1.1.1v3.3c-.3-.1-.7-.2-1.1-.2-1.8 0-3.3 1.5-3.3 3.3s1.5 3.3 3.3 3.3 3.3-1.5 3.3-3.3L12.5 2z" },
    { name: "X", href: "https://x.com/anatomycity", icon: "M18.2 2.25h3.5l-7.7 8.8L23 21.75h-7.1l-5.5-7.2-6.3 7.2H.6l8.2-9.4L.4 2.25H7.7l5 6.6 5.5-6.6zm-1.2 17.5h2L7.1 4.3H5L17 19.75z" },
    { name: "Substack", href: "https://austindotchat.substack.com/", icon: "M22 3H2v2.4h20V3zm0 4.6H2V10h20V7.6zM2 12.2V21l10-5.6L22 21v-8.8H2z" },
    { name: "Patreon", href: "https://www.patreon.com/cityanatomy", icon: "M15.4.5a8.1 8.1 0 1 0 0 16.2 8.1 8.1 0 0 0 0-16.2zM.5.5h3.8v23H.5z" }
  ];
  function socialLinks(showNames) {
    return profiles.map(({ name, href, icon }) => `
      <a href="${href}" aria-label="${name}" rel="me noopener" target="_blank">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="${icon}"/></svg>${showNames ? `<span>${name}</span>` : ''}
      </a>`).join('');
  }

  // ── the header ───────────────────────────────────────────────────────────
  document.body.insertAdjacentHTML('afterbegin', `
  <header id="top" class="topbar topbar-home">
    <div class="topbar-left">
      <div class="social-disclosure">
        <button class="social-toggle" type="button" aria-label="Social links" aria-expanded="false" aria-controls="social-links">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7 .1l3-3a5 5 0 0 0-7-7l-1.8 1.8M14 11a5 5 0 0 0-7-.1l-3 3a5 5 0 0 0 7 7l1.8-1.8"/></svg>
        </button>
        <nav class="social-panel" id="social-links" aria-label="Austin.Chat social media" hidden>${socialLinks(true)}</nav>
      </div>
      <button class="sign-in-button" type="button" aria-haspopup="dialog" aria-controls="account-dialog" aria-expanded="false" disabled>Sign In</button>
    </div>
    <a class="brand brand-center" href="/">Austin.Chat</a>
    <div class="topbar-right">
      <button class="theme-toggle" type="button" aria-label="Toggle color scheme">
        <span class="toggle-icon">☀️</span>
        <span class="toggle-label">Light</span>
      </button>
    </div>
  </header>`);

  const header = document.getElementById('top');
  const frame = document.getElementById('app-window');
  let mapDocument;
  function measureHeader() {
    const height = header.getBoundingClientRect().height + 'px';
    document.documentElement.style.setProperty('--site-header-height', height);
    mapDocument?.documentElement.style.setProperty('--site-header-height', document.fullscreenElement === frame ? '0px' : height);
  }
  measureHeader();
  new ResizeObserver(measureHeader).observe(header);

  // Coordinate the two viewports only for site maps. Other embeds keep their
  // full usable area below the navigation (including PDF viewer toolbars).
  if (frame) {
    function fitMapFrame() {
      const doc = frame.contentDocument;
      if (doc && doc === mapDocument) return;
      mapDocument = null;
      frame.classList.remove('map-under-header');
      if (!doc?.querySelector('body > :is(.page, .shopmap, #wrap, #parcel-workspace) > #map, body > #map')) return;
      // The recording layouts supply their own zoom and viewport dimensions.
      if (doc.defaultView.PHONE_SCALE && doc.defaultView.PHONE_SCALE !== 1) return;
      mapDocument = doc;
      measureHeader();
      const style = doc.createElement('link');
      style.rel = 'stylesheet';
      style.href = '/shared/framed-map.css?v=20261129g';
      style.onload = () => {
        if (frame.contentDocument === doc) frame.classList.add('map-under-header');
      };
      doc.head.append(style);
    }
    frame.addEventListener('load', fitMapFrame);
    document.addEventListener('fullscreenchange', measureHeader);
    fitMapFrame();
  }

  const disclosure = document.querySelector('.social-disclosure');
  const socialButton = disclosure.querySelector('button');
  const panel = document.getElementById('social-links');
  let pinned = false;
  let closeTimer;
  function openLinks() {
    clearTimeout(closeTimer);
    panel.hidden = false;
    socialButton.setAttribute('aria-expanded', 'true');
  }
  function closeLinks() {
    clearTimeout(closeTimer);
    panel.hidden = true;
    pinned = false;
    socialButton.setAttribute('aria-expanded', 'false');
  }
  disclosure.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') openLinks();
  });
  disclosure.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse' && !pinned && !panel.contains(document.activeElement)) {
      // Allow diagonal travel from the narrow button into the wider list.
      closeTimer = setTimeout(() => {
        if (!pinned && !panel.contains(document.activeElement)) closeLinks();
      }, 180);
    }
  });
  socialButton.addEventListener('click', () => {
    if (pinned) closeLinks();
    else { pinned = true; openLinks(); }
  });
  socialButton.addEventListener('keydown', event => {
    if (event.key !== 'ArrowDown') return;
    event.preventDefault(); openLinks(); panel.querySelector('a').focus();
  });
  disclosure.addEventListener('focusout', event => {
    if (!disclosure.contains(event.relatedTarget)) closeLinks();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || panel.hidden) return;
    if (disclosure.contains(document.activeElement)) socialButton.focus();
    closeLinks();
  });
  document.addEventListener('pointerdown', event => {
    if (!panel.hidden && !disclosure.contains(event.target)) closeLinks();
  }, true);
  window.addEventListener('blur', closeLinks); // Includes a click inside the map iframe.
  panel.addEventListener('click', event => {
    if (event.target.closest('a')) { socialButton.focus(); closeLinks(); }
  });

  // Full-screen tours use their bottom edge for the tour controls.
  const pagePath = location.pathname.replace(/\/(?:index\.html)?$/, '');
  if (!document.body.hasAttribute('data-walk-bike-tour') && !['/apps/1885', '/apps/moontower', '/apps/tejano-trail', '/apps/red-river-after-dark'].includes(pagePath)) {
    const tickerStyle = document.createElement('link');
    tickerStyle.rel = 'stylesheet';
    tickerStyle.href = '/ticker/ticker.css?v=20261028f';
    document.head.append(tickerStyle);
    const ticker = document.createElement('aside');
    ticker.id = 'austin-ticker';
    ticker.className = 'austin-ticker';
    ticker.setAttribute('aria-label', 'Austin news, weather and events');
    document.body.append(ticker);
    const tickerScript = document.createElement('script');
    tickerScript.src = '/ticker/ticker.js?v=20261129c';
    document.body.append(tickerScript);
  }
  if (!document.querySelector('.map-hero, #stop-map, #geofence-map')) {
    document.body.insertAdjacentHTML('beforeend', `<footer class="page-footer home-footer"><div class="social-icons">${socialLinks(false)}</div></footer>`);
  }

  // ── the day / night button ───────────────────────────────────────────────
  // It says WHERE A CLICK TAKES YOU, not where you are (owner, 2026-09-10).
  const themeToggle = document.querySelector('.theme-toggle');
  const toggleIcon = themeToggle.querySelector('.toggle-icon');
  const toggleLabel = themeToggle.querySelector('.toggle-label');
  function showOffer(theme) {
    const offering = theme === 'dark' ? 'light' : 'dark';
    toggleIcon.textContent = offering === 'dark' ? '🌙' : '☀️';
    toggleLabel.textContent = offering === 'dark' ? 'Dark' : 'Light';
  }
  showOffer(document.documentElement.dataset.theme);
  themeToggle.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('theme', next);
    window.AustinPreferences?.set('theme',next);
    showOffer(next);
  });
  window.addEventListener('storage',event=>{if(event.key==='theme'){const theme=event.newValue==='dark'?'dark':'light';document.documentElement.dataset.theme=theme;showOffer(theme);}});

  const accountStyle=document.createElement('link');accountStyle.rel='stylesheet';accountStyle.href='/shared/account.css?v=20261109h';document.head.append(accountStyle);
  const memberScript=document.createElement('script');memberScript.src='/shared/member-ui.js?v=20261122v';
  memberScript.onload=()=>{const accountScript=document.createElement('script');accountScript.src='/shared/account.js?v=20261122v';document.body.append(accountScript);};
  const reminderScript=document.createElement('script');reminderScript.src='/shared/reminders.js?v=20261122v';
  reminderScript.onload=()=>{
    const style=document.createElement('link');style.rel='stylesheet';style.href='/shared/membership.css?v=20261104d';document.head.append(style);
    const model=document.createElement('script');model.src='/shared/membership.js?v=20261122v';
    model.onload=()=>{const ui=document.createElement('script');ui.src='/shared/membership-ui.js?v=20261113a';
      const appStyle=document.createElement('link');appStyle.rel='stylesheet';appStyle.href='/shared/pro-apps.css?v=20261104e';document.head.append(appStyle);
      const apps=document.createElement('script');apps.src='/shared/pro-apps.js?v=20261122v';document.body.append(apps);
      ui.onload=()=>document.body.append(memberScript);ui.onerror=()=>document.body.append(memberScript);document.body.append(ui);};
    model.onerror=()=>document.body.append(memberScript);document.body.append(model);
  };document.body.append(reminderScript);

}());

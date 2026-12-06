/* The common map chrome for catalog apps. Existing map engines keep their
   own data, popups and special controls. Shared menus own account/planner UI. */
(() => {
  const tasks=new Map();
  function script(src,available){
    if(available?.())return Promise.resolve();
    if(!tasks.has(src))tasks.set(src,new Promise((resolve,reject)=>{const el=document.createElement('script');el.src=src;el.onload=resolve;el.onerror=()=>reject(new Error('Could not load map menus.'));document.head.append(el);}));
    return tasks.get(src);
  }
  function css(href){const el=document.createElement('link');el.rel='stylesheet';el.href=href;document.head.append(el);}
  // Standalone engine URLs use the same public frame as catalog links.
  const canonical={ '/datacenters/':'/maps/datacenters/','/AISD/':'/maps/aisd/','/budget/':'/maps/budget/','/models/':'/maps/models/','/parcels/':'/apps/parcels/','/parcels/embed.html':'/apps/parcels/','/news/':'/maps/news/','/moontower/':'/maps/moontower-demo/','/1885murdertour/app.html':'/apps/1885/','/moontowertour/app.html':'/apps/moontower/','/planner/app.html':'/?planner=1','/chat/':'/' };
  const pathname=location.pathname.replace(/index\.html$/,'');
  if(window===window.top&&canonical[pathname]&&!new URLSearchParams(location.search).has('standalone')){const url=new URL(canonical[pathname],location.origin);new URLSearchParams(location.search).forEach((value,key)=>url.searchParams.set(key,value));url.hash=location.hash;location.replace(url.href);return;}
  async function mount(map, options){
    if(map.__austinUI)return;map.__austinUI=true;window.austinMap=map;
    const $=id=>document.getElementById(id),root=map.getContainer().closest('.page,.shopmap')||map.getContainer().parentElement;
    root.classList.add('page','austin-map-surface');document.documentElement.setAttribute('data-austin-map','');
    const oldStack=$('stack')||root.querySelector('.stack'),legacy=[...root.querySelectorAll('.map-controls,.views')];
    const loading=document.createElement('p');loading.className='map-ui-status';loading.setAttribute('role','status');root.append(loading);
    try{
      const { mountUtilities } = await import('/shared/map-utilities.mjs?v=20261130a');
      if (options.tour) {
        await mountUtilities(map, options);
        root.dataset.mapUiReady = 'true';
        return;
      }
      for(const href of ['/chat/style.css?v=20261109g','/chat/explore/explore.css?v=20261104a','/planner/select.css?v=20261029v','/chat/panel.css?v=20261023e','/shared/comments.css?v=20261030e','/shared/map-ui.css?v=20261030f','/appearance.css?v=20261028h'])css(href);
      await script('/chat/theme.js?v=20261028g');
      await script('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.118.0/dist/umd/supabase.min.js',()=>window.supabase);
      for(const [file,version,global] of [['visit','20261109g','AustinVisit'],['session','20261031a','AustinSession'],['membership','20261113a','AustinMembership'],['member','20261030c','AustinMember'],['preferences','20261104a','AustinPreferences'],['favorite-button','20261030c','AustinFavorites'],['reminders','20261102f','AustinReminders'],['comments','20261030e','AustinComments']])await script(`/shared/${file}.js?v=${version}`,()=>window[global]);
      for(const [file,version,global] of [['context','20261109d','PlanContext'],['model','20261109c','PlanModel'],['sources','20261102b','PlanSources'],['repository','20261109d','PlanRepository'],['store','20261109d','PlanStore']])await script(`/planner/${file}.js?v=${version}`,()=>window[global]);
      const response=await fetch('/shared/map-controls.html?v=20261130a');if(!response.ok)throw new Error('Map controls could not load.');
      const template=document.createElement('template');template.innerHTML=await response.text();const stack=template.content.firstElementChild;stack.classList.add('austin-map-ui');
      if (oldStack) {
        // Map engines still use their original buttons for GPS and camera actions.
        oldStack.removeAttribute('id');
        oldStack.hidden = true;
      }
      root.append(stack);
      legacy.forEach(el => el.hidden = true);
      root.querySelectorAll('a.home,.map-brand').forEach(el => el.hidden = true);
      await mountUtilities(map);
      await script('/planner/select.js?v=20261102g');
      await script('/chat/catalog-menu.js?v=20261206fashion1');
      await script('/chat/explore/config.js?v=20261028e');await script('/chat/explore/model.js?v=20261104a');await script('/chat/explore/explore.js?v=20261109g');
      await window.AustinExplore.init(map);
      const host=document.createElement('div');host.id='planner-chat-host';host.hidden=true;root.append(host);await script('/chat/widget.js?v=20261109a');
      loading.textContent='';root.dataset.mapUiReady='true';
    }catch(error){loading.textContent=error.message+' Reload to retry.';console.error(error);}
  }
  window.AustinMapUI={mount:(map, options = {})=>{if(map.getStyle())mount(map, options);else map.once('load',()=>mount(map, options));}};
})();

// Loaded by a tour's public frame. The room is fixed by the catalog at build
// time. The control lives inside the map so it also works in fullscreen.
(() => {
  const room = document.currentScript.dataset.tourRoom;
  const frame = document.getElementById('app-window');
  const session = window.AustinSession;
  let mounted;

  function attach() {
    const doc = frame.contentDocument;
    if (mounted && mounted.doc === doc) return;
    mounted?.dispose();
    mounted = null;
    if (!doc?.getElementById('tour-bar') || !doc.getElementById('map')) return;
    mounted = mount(doc);
  }

  function mount(doc) {
    const win = doc.defaultView;
    const title = frame.title + ' chat';
    const css = doc.createElement('link');
    css.rel = 'stylesheet';
    css.href = '/webtour/map-chat.css?v=20261202d';
    doc.head.append(css);
    const button = doc.createElement('button');
    button.className = 'tour-chat-button';
    button.type = 'button';
    button.setAttribute('aria-label',title);
    button.setAttribute('aria-haspopup','dialog');
    button.setAttribute('aria-controls','tour-chat-window');
    button.setAttribute('aria-expanded','false');
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 15a3 3 0 0 1-3 3H9l-5 3V6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3ZM8 8h8m-8 4h5"/></svg><span>Chat</span>';
    const dialog = doc.createElement('dialog');
    dialog.id = 'tour-chat-window';
    dialog.setAttribute('aria-labelledby','tour-chat-title');
    dialog.innerHTML = '<header><h2 id="tour-chat-title"></h2><button type="button" class="tour-chat-close" aria-label="Close chat">×</button></header>' +
      '<p class="tour-chat-who" role="status"></p><ol role="log" aria-label="Messages" aria-live="polite" aria-relevant="additions"></ol>' +
      '<p class="tour-chat-empty">No messages yet.</p><form><input aria-label="Message" autocomplete="off" enterkeyhint="send" maxlength="240" placeholder="Message this tour"><button type="submit">Send</button></form>' +
      '<p class="tour-chat-error" role="status"></p>';
    const find = selector => dialog.querySelector(selector);
    find('h2').textContent = title;
    const close = find('.tour-chat-close'), status = find('.tour-chat-who'), log = find('ol');
    const empty = find('.tour-chat-empty'), form = find('form'), input = find('input');
    const send = find('button[type=submit]'), errorNote = find('.tour-chat-error');
    doc.body.append(button,dialog);

    const badge = doc.querySelector('.marquee,#key');
    function position() {
      const top = badge ? badge.getBoundingClientRect().bottom - doc.body.getBoundingClientRect().top + 8 : 12;
      button.style.top = Math.max(8,top) + 'px';
    }
    const observer = new win.ResizeObserver(position);
    if (badge) observer.observe(badge);
    observer.observe(doc.body);
    position();

    let visit = null;
    function controls() {
      input.disabled = !visit?.ticket;
      send.disabled = !visit?.ticket || !!visit.pending || !input.value.trim();
    }
    function draw(snapshot) {
      const who = snapshot.name + ' · ' + snapshot.people + (snapshot.people === 1 ? ' person' : ' people') + ' in chat';
      if (status.textContent !== who) status.textContent = who;
      const nearBottom = log.scrollHeight-log.scrollTop-log.clientHeight < 20;
      const ids = new Set(snapshot.messages.map(m => String(m.id)));
      for (const line of [...log.children]) if (!ids.has(line.dataset.id)) line.remove();
      const seen = new Set([...log.children].map(line => line.dataset.id));
      for (const message of snapshot.messages) {
        if (seen.has(String(message.id))) continue;
        const entry = doc.createElement('li'), who = doc.createElement('strong'), when = doc.createElement('time'), body = doc.createElement('p');
        entry.dataset.id = message.id;
        who.textContent = message.name + (message.self ? ' (you)' : '');
        when.dateTime = message.created_at;
        when.textContent = new Date(message.created_at).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
        body.textContent = message.body;
        entry.append(who,when,body);
        log.append(entry);
      }
      empty.hidden = log.childElementCount > 0;
      if (nearBottom) log.scrollTop = log.scrollHeight;
    }
    function leave(current) {
      if (current.ticket && current.owner === session.user?.id) {
        session.client().rpc('tour_chat',{p_room:room,p_visit:current.id,p_ticket:current.ticket,p_leave:true})
          .then(() => {},() => {}); // Abruptly closed pages expire server-side.
      }
    }
    function end() {
      const previous = visit;
      visit = null;
      if (previous) {clearTimeout(previous.timer);leave(previous);}
      log.replaceChildren();
      empty.hidden = true;
      input.value = '';
      errorNote.textContent = '';
      controls();
    }
    async function update(current) {
      if (current !== visit || current.busy) return;
      clearTimeout(current.timer);
      current.busy = true;
      const pending = current.pending;
      try {
        const auth = await session.ready();
        if (visit !== current) return;
        if (current.owner && current.owner !== auth.user.id) {dialog.close();return;}
        current.owner = auth.user.id;
        const args = {p_room:room,p_visit:current.id,p_ticket:current.ticket};
        if (pending) Object.assign(args,{p_text:pending.text,p_request:pending.id});
        const {data,error} = await session.client().rpc('tour_chat',args);
        if (visit !== current) {
          if (!error && !current.ticket) {current.ticket = data.ticket;leave(current);}
          return;
        }
        if (current.owner !== session.user?.id) {dialog.close();return;}
        if (error) {
          if (error.code === 'PT409') {current.ticket = null;log.replaceChildren();empty.hidden = true;}
          if (error.code === '42501') {current.ticket = null;log.replaceChildren();empty.hidden = true;}
          throw Error(error.message || 'Chat could not connect.');
        }
        current.ticket = data.ticket;
        draw(data);
        if (pending) {
          if (input.value.trim() === pending.text) input.value = '';
          current.retry = null;
          errorNote.textContent = '';
        }
      } catch (error) {
        if (visit !== current) return;
        status.textContent = 'Reconnecting to tour chat…';
        if (pending) errorNote.textContent = 'Message not confirmed. ' + error.message + ' Tap Send to retry.';
        else status.textContent = error.message || 'Chat could not connect. Retrying…';
      } finally {
        current.busy = false;
        if (visit === current) {
          if (pending) current.pending = null;
          controls();
          current.timer = setTimeout(() => update(current),current.pending ? 0 : 3500);
        }
      }
    }
    function begin() {
      if (visit || !dialog.open || document.hidden) return;
      visit = {id:crypto.randomUUID(),ticket:null,owner:null,busy:false,pending:null,retry:null};
      status.textContent = 'Connecting…';
      empty.hidden = true;
      controls();
      update(visit);
    }
    form.onsubmit = event => {
      event.preventDefault();
      const text = input.value.trim();
      if (!text || !visit?.ticket || visit.pending) return;
      if (visit.retry?.text !== text) visit.retry = {id:crypto.randomUUID(),text};
      visit.pending = visit.retry;
      controls();
      update(visit);
    };
    input.oninput = controls;
    button.onclick = () => {
      dialog.showModal();
      button.setAttribute('aria-expanded','true');
      close.focus({preventScroll:true});
      begin();
    };
    close.onclick = () => dialog.close();
    dialog.onclose = () => {
      end();
      button.setAttribute('aria-expanded','false');
      button.focus({preventScroll:true});
    };
    function visibility() {
      if (document.hidden) end(); else begin();
    }
    const unsubscribe = session.subscribe((_event,auth) => {
      if (visit?.owner && visit.owner !== auth?.user?.id) {end();dialog.close();}
    });
    document.addEventListener('visibilitychange',visibility);
    win.addEventListener('pagehide',end);
    return {doc,dispose() {
      end();
      unsubscribe();
      observer.disconnect();
      document.removeEventListener('visibilitychange',visibility);
      win.removeEventListener('pagehide',end);
      button.remove();dialog.remove();css.remove();
    }};
  }
  frame.addEventListener('load',attach);
  attach();
})();

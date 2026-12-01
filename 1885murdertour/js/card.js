// Map stop cards use the original tour animations. A fresh object URL
// restarts an animation from frame one without downloading it again.
import { COPY } from './copy.js';
import { esc, formatDate } from '../../webtour/text.js';

export function createCard(el, map) {
  const clips = new Map();
  let current = null;
  let imageUrl = null;

  async function loadClip(order) {
    if (!clips.has(order)) {
      await window.AustinSession.ready();
      const path = `1885/map-clips/v8/stop-${String(order).padStart(2, '0')}.webp`;
      const { data, error } = await window.AustinSession.client().storage.from('tour-videos').download(path);
      if (error) throw error;
      clips.set(order, data);
    }
    return clips.get(order);
  }

  function releaseImage() {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    imageUrl = null;
  }

  function place() {
    if (!current) return;
    const bounds = el.parentElement.getBoundingClientRect();
    const point = map.project(current.geometry.coordinates);
    const x = Math.min(Math.max(0, point.x + 24 - bounds.left), bounds.width - el.offsetWidth);
    const y = Math.min(Math.max(0, point.y - el.offsetHeight / 2 - bounds.top), bounds.height - el.offsetHeight);
    el.style.left = Math.round(x) + 'px';
    el.style.top = Math.round(y) + 'px';
  }

  function hide() {
    current = null;
    el.hidden = true;
    el.replaceChildren();
    releaseImage();
  }

  function show(stop) {
    if (current === stop) return;
    hide();
    current = stop;
    const p = stop.properties;
    const name = p.victim || p.title;
    const blurb = (p.site_today || '').split(/(?<=\.)\s/)[0];
    const hasClip = p.order >= 1 && p.order <= 7;
    el.innerHTML = `
      <button class="card-close" type="button" aria-label="${esc(COPY.closeCard)}">✕</button>
      ${hasClip ? `<img class="clip" alt="Historic map transforming into the site of the ${esc(name)} stop">
        <div class="clip-row"><button class="replay" type="button" disabled>↻ Replay</button>
        <span class="clip-caption">the map becomes the city</span></div>` : ''}
      <h2><span class="stop-number">${esc(p.order)} ·</span> ${esc(name)}</h2>
      ${p.date ? `<p class="card-date">${esc(formatDate(p.date))} · ${esc(p.title)}</p>` : ''}
      <p class="card-address">${esc(p.period_address || p.historic_address)}</p>
      <p class="card-blurb">${esc(blurb)}</p>
      <a class="card-story" href="${esc(p.page_url)}" target="_top">Read the full story</a>`;
    el.querySelector('.card-close').addEventListener('click', hide);
    el.hidden = false;
    el.scrollTop = 0;
    place();
    if (!hasClip) return;

    const image = el.querySelector('.clip');
    const replay = el.querySelector('.replay');
    const caption = el.querySelector('.clip-caption');
    function showError() {
      replay.disabled = false;
      replay.textContent = 'Retry';
      caption.textContent = 'The clip could not load.';
      clips.delete(p.order);
    }
    async function play() {
      replay.disabled = true;
      try {
        const blob = await loadClip(p.order);
        if (!el.contains(image)) return;
        releaseImage();
        imageUrl = URL.createObjectURL(blob);
        image.src = imageUrl;
      } catch {
        if (el.contains(image)) showError();
      }
    }
    image.onload = () => {
      replay.disabled = false;
      replay.textContent = '↻ Replay';
      caption.textContent = 'the map becomes the city';
    };
    image.onerror = showError;
    replay.addEventListener('click', play);
    play();
  }

  map.on('move', place);
  const resize = new ResizeObserver(place);
  resize.observe(el);
  resize.observe(el.parentElement);
  window.addEventListener('keydown', event => { if (event.key === 'Escape') hide(); });
  return { show, hide };
}

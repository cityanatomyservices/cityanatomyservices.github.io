// Map stop cards use the original tour animations. A fresh object URL
// restarts an animation from frame one without downloading it again.
import { COPY } from './copy.js';
import { esc, formatDate } from '../../webtour/text.js';

import { createStopPopup } from '../../webtour/stop-popup.js?v=20261201f';

export function createCard(el, map) {
  const popup = createStopPopup(el, map);
  function show(stop) {
    const p = stop.properties;
    const name = p.victim || p.title;
    const blurb = (p.site_today || '').split(/(?<=\.)\s/)[0];
    const hasClip = p.order >= 1 && p.order <= 7;
    const html = `
      <button class="card-close" type="button" aria-label="${esc(COPY.closeCard)}">✕</button>
      ${hasClip ? `<img class="clip" alt="Historic map transforming into the site of the ${esc(name)} stop">
        <div class="clip-row"><button class="replay" type="button" disabled>↻ Replay</button>
        <span class="clip-caption">the map becomes the city</span></div>` : ''}
      <h2><span class="stop-number">${esc(p.order)} ·</span> ${esc(name)}</h2>
      ${p.date ? `<p class="card-date">${esc(formatDate(p.date))} · ${esc(p.title)}</p>` : ''}
      <p class="card-address">${esc(p.period_address || p.historic_address)}</p>
      <p class="card-blurb">${esc(blurb)}</p>
      <a class="card-story" href="${esc(p.page_url)}" target="_top">Read the full story</a>`;
    const clipPath = hasClip ? `1885/map-clips/v8/stop-${String(p.order).padStart(2, '0')}.webp` : null;
    popup.show(stop, html, clipPath);
  }
  return { show, hide: popup.hide };
}

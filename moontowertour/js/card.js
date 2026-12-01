import { COPY } from './copy.js?v=20261201f';
import { esc } from '../../webtour/text.js';
import { createStopPopup } from '../../webtour/stop-popup.js?v=20261201f';
import { isStanding } from './status.js';

export function createCard(el, map, lightTower) {
  const popup = createStopPopup(el, map);

  function show(tower, { lit, striking }) {
    const p = tower.properties;
    if (popup.stopId !== p.id) {
      const html = `
        <button class="card-close" type="button" aria-label="${esc(COPY.closeCard)}">✕</button>
        <img class="clip" alt="Animated tour map of ${esc(p.corner)}">
        <div class="clip-row"><button class="replay" type="button" disabled>↻ Replay</button>
          <span class="clip-caption">Tower map animation</span></div>
        <h2>${esc(p.tower_name)}</h2>
        <p>${esc(COPY.stopKicker(p.order, p.leg))} · ${esc(p.corner)}</p>
        ${isStanding(p.status) ? '' : `<p class="honest">${esc(COPY.notStandingCard)}</p>`}
        <a class="card-story" href="/apps/moontower/${encodeURIComponent(p.id)}/" target="_top">Read the full story</a>
        <button class="light" type="button"></button>`;
      popup.show(tower, html, 'moontower/map-clips/v1/' + p.id + '.webp');
      el.querySelector('.light').addEventListener('click', () => lightTower(p.id));
    }
    // Updating lighting or syncing account progress must not restart the clip.
    const light = el.querySelector('.light');
    light.disabled = lit || striking;
    light.classList.toggle('striking', striking);
    light.textContent = lit ? COPY.lit : striking ? COPY.striking : COPY.light;
  }

  return { get stopId() { return popup.stopId; }, show, hide: popup.hide };
}

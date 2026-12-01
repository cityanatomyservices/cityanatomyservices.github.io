// The stop card at the bottom of the map: the same card the app shows when
// a stop is tapped or its geofence fires. Plain DOM, no framework.
//
// Stops with a hosted film open an inline player and their description link.

import { COPY } from './copy.js';
import { esc, formatDate } from '../../webtour/text.js';
import { stopDisplayName } from './names.js';

// el: the #card element.
// handlers: { onClose(), onReadStory(stop), onImHere(stop) }
export function createCard(el, handlers) {
  let current = null; // the stop shown, or null

  function renderVideo(p) {
    el.innerHTML = `
      <div class="video-card">
        <video controls playsinline preload="metadata" poster="${esc(p.video_poster)}" aria-label="${esc(p.victim)} stop video"></video>
        <button class="close video-close" type="button" aria-label="${esc(COPY.closeCard)}">✕</button>
        <button class="video-retry" type="button" hidden>Video unavailable. Retry playback</button>
        <a class="video-description" href="${esc(p.page_url)}" target="_top">Read about ${esc(p.victim)}</a>
      </div>`;
    const video = el.querySelector('video');
    const retry = el.querySelector('.video-retry');
    el.querySelector('.close').addEventListener('click', handlers.onClose);
    video.addEventListener('error', () => { retry.hidden = false; });
    async function loadVideo() {
      retry.hidden = true;
      try {
        await window.AustinSession.ready();
        const { data, error } = await window.AustinSession.client().storage
          .from('tour-videos').createSignedUrl(p.video_path, 15 * 60);
        if (error || !data?.signedUrl) throw new Error('Video unavailable');
        if (el.contains(video)) video.src = data.signedUrl;
      } catch {
        retry.hidden = false;
      }
    }
    retry.addEventListener('click', loadVideo);
    loadVideo();
  }

  function render(stop, { visited, checkingIn }) {
    const p = stop.properties;
    const pageLabel = p.page_url ? p.page_url.replace(/^https?:\/\//, '').replace(/\/$/, '') : '';
    el.innerHTML = `
      <div class="card-head">
        <div class="kicker">${esc(COPY.stopKicker(p.order, p.title))}</div>
        <button class="close" type="button" aria-label="${esc(COPY.closeCard)}">✕</button>
      </div>
      <div class="card-body">
        <div class="name">${esc(stopDisplayName(p, COPY.memorialName))}${p.date ? `<span class="date"> · ${esc(formatDate(p.date))}</span>` : ''}</div>
        <div class="address">${esc(p.modern_address)}</div>
        ${p.page_url ? `<a class="page-pill" href="${esc(p.page_url)}" target="_blank" rel="noopener"><span>⌂</span><span class="page-label">${esc(pageLabel)}</span><span>→</span></a>` : ''}
        <button class="read-story" type="button">${esc(COPY.readStory)}</button>
        ${visited
          ? `<div class="visited-tag">${esc(COPY.visited)}</div>`
          : `<button class="im-here" type="button" ${checkingIn ? 'disabled' : ''} aria-label="${esc(COPY.imHere)}" title="${esc(COPY.imHereHint)}">${esc(checkingIn ? COPY.checkingIn : COPY.imHere)}</button>`}
      </div>
    `;
    el.querySelector('.close').addEventListener('click', handlers.onClose);
    el.querySelector('.read-story').addEventListener('click', () => handlers.onReadStory(stop));
    const imHere = el.querySelector('.im-here');
    if (imHere) imHere.addEventListener('click', () => handlers.onImHere(stop));
  }

  return {
    get stopId() { return current ? current.properties.id : null; },
    // Show a stop (or re-draw the one already open with fresh state).
    show(stop, state) {
      // Progress updates for an open stop must not interrupt its film.
      if (stop.properties.video_path && current?.properties.id === stop.properties.id) return;
      el.querySelector('video')?.pause();
      current = stop;
      if (stop.properties.video_path) renderVideo(stop.properties);
      else render(stop, state);
      el.hidden = false;
    },
    hide() {
      el.querySelector('video')?.pause();
      current = null;
      el.hidden = true;
      el.innerHTML = '';
    },
  };
}

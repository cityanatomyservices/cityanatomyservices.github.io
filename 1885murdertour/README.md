# 1885murdertour/ — The 1885 Murder Tour as a web app

https://austin.chat/apps/1885/ shows it inside the site frame (the tour itself is app.html here; this folder's index.html only redirects there, 2026-10-22) — the browser version of the
`servantgirlmurdertour` module of the CityAnatomy - Austin phone app. Full
screen, no site header or footer, no login: only the map and the app's own
controls, so it can be used on a phone in the street exactly like the app.
Built 2026-09-10. Shared engine: `../webtour/` (read its README first).

Not a showcase: the animated lantern map stays at
https://austin1885.city/annihilatortour/ and is what the home page previews.

## What it replicates

- The midnight-1885 map (night, with the day toggle), the walking / biking
  routes, the eight stops with the owner's case numbers as labels.
- Standing inside a stop's geofence for three readings opens its card and
  records the visit. Stops also open from the map and the stop picker.
- The first seven cards play the reference tour’s animated WebPs, in tour
  order, from `tour-videos/1885/map-clips/v8/` in Supabase Storage. Replay
  restarts a downloaded clip. Oakwood Cemetery has its own memorial card.
- Each card links to its description at `/apps/1885/<stop-slug>/`. The pages
  share `apps/1885/stop-story.css`.
- Progress survives reloads (localStorage key
  `cityanatomy:1885murdertour:tour-v1`).

## Files

- `index.html` — markup and all styling; palette = the app's `palette.ts`.
- `js/main.js` — wiring: map, GPS, engine, chrome.
- `js/card.js`, `js/story.js` — the card and the full-story page.
- `js/names.js` — "3. Irene Cross" (case number + name), as in the app.
- `js/copy.js` — every label the page shows, lifted from the app. Owner edits here.
- `vendor/` — **generated**, never hand-edit: `node tools/sync-webapps.js`
  copies the app's `src/modules/servantgirlmurdertour/data/*` here.

## Deliberate differences from the phone app

- The story page is a URL hash (`#stop-03-mary-ramey`), so a story can be
  linked to and the browser's back button closes it.
- Full-story links in map cards open the Austin.chat description in the current tab.

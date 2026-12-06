# /chat/ — the austin.chat neighborhood chat

The home page's centre, and the engine every app under `/apps/` uses to be
part of the same chat. One small file per job; nothing is abstract.

| file | job |
| --- | --- |
| `index.html` | the chat map page: the map, the card, the control stack, the chat window markup |
| `config.js` | where the data is and how it draws |
| `copy.js` | every word on screen (owner writes copy; current strings are drafts) |
| `auth.js` | guest nickname in visit memory; registered accounts use their saved profile; shared authentication comes from shared/session.js |
| `locate.js` | GPS → neighborhood using point-in-polygon on the device. The home map uses this locally; legacy chat on other maps has separate presence behavior |
| `nearby-chat.mjs` | the home-map Chat tab, range counts, display choices, membership and private delivery through migration 0028 |
| `chat.js` | on other maps, the Supabase Realtime channel per neighborhood: Presence = who is visible, Broadcast = live messages; registered messages also go into the `messages` table (30 days) and a room's saved lines are read back on joining |
| `panel.js` + `panel.css` | the chat window (colours from six `--chat-*` variables each page sets) |
| `room.js` | the wiring: joins your neighborhood, lists its businesses by category in Explore, moves you to a business room when you tap one, keeps the Visible / Chat buttons and lines up to date; shared with the apps |
| `neighborhood.css` | main-map layout for the business dropdown in Explore and the conversation inside the Chat card |
| `map.js` | the chat map itself: layers, controls, 3D, and the hooks that draw your room, the people (an emoji row on the business they picked, or on the neighborhood) and a pin on the business you picked |
| `catalog-menu.js` | the Pro Tier Apps card inside Explore and legacy Apps/Media menus, loaded from `home.json` and `apps/reports/reports.json`; links open the existing framed pages |
| `data/` | the geofences, `categories.json` (which business types to list) and `places/` (one file per neighborhood, from OpenStreetMap by `tools/fetch-places.py`; see `data/README.md`) |

The main map's left-hand **P** button independently toggles City street parking
and zones plus OpenStreetMap lots/garages. Parking starts off and has no Day
Planner selections or edits. See [parking sources and refresh](../tools/parking/README.md).

The main map’s right column has **Around me now**, **Day Plan** and **Paid Features**. Paid Features links to **Geofences**, **What Can I Build Here?** and **Merch**. **Walk/Bike Tours** and **Shopping & Services** each open a drawer with Free or Pro labels. Running `node tools/make-pages.js` builds the tour drawer from the Walking and Biking Apps category in `home.json`. The shopping drawer includes the Shopping Apps category and all entries in `apps/reports/reports.json`, including golf and other local services.

GPS, Map layers and Parking are small square MapLibre controls under the zoom/compass on
the left. Day Plan → Create New Day → Places contains the former Explore
categories, filters and listings, including Free classifieds and Special Events.
The parcel link in Paid Features opens the parcel map and
[City Hall](city-hall/README.md). The Pro Tier Apps catalog retains its categories and favorites.
Classifieds retains the sign-in requirement, ad editing and category
page links. Other map layouts retain their existing control columns.
The **Businesses** tab in **Around me now** uses a one-time location fix to
search 0.25, 0.5 or 1 mile. It draws a temporary circle and lists OSM-backed
businesses from all overlapping neighborhood directories, grouped by category
and ordered by distance within each category. Closing the dialog keeps the
circle on the map. **Chat** opens first. Its .25-, .5-, 1-mile and Austin buttons show available people within both participants’ ranges, excluding yourself. Closing the card keeps a joined chat available while the page is active. Business search and chat retain independent selections.

The Places step also has a **Neighborhood Businesses** dropdown below the cards.
It starts closed, as do its business groups and categories. Its businesses
follow the visitor's GPS neighborhood and retain Favorites,
Day Planner checkboxes and business selection. The date filters apply
to Explore listings, not the business directory.

The home Chat tab offers a visit-only random name or a signed-in profile nickname, visibility and explicit join/leave. **Save settings** stores only the range, name mode and visibility preference privately on a registered account. Migration 0028 matches 125 m cells on the server, and sends messages only to people in range when sent. A fresh location in Austin is required to join. Presence expires after 40 seconds without a heartbeat. Messages are available for ten minutes. The roster and each message show the sender’s neighborhood. The home page uses the legacy room module only for its local business directory. Other maps keep their existing rooms.

Opening the Chat tab enters its own map view: discovery pins, selected
business popups, planner routes, neighborhood shading and optional boundaries
are hidden. Choices remain saved for returning to Places. `chat-map.js` requests
one fresh device location and centers at zoom 16 when allowed; failure leaves
the active circles browsable. Its location dot stays in the browser. The public
`geofence_map` RPC receives no device coordinates and returns only circles with
current entitlement and an open schedule. It polls every 15 seconds while the
page is visible, removes circles at their server-time expiry, and discards late
GPS/feed callbacks after switching modes. Tapping a circle opens its permanent
page; browsing never joins a custom chat. Closing the Chat card leaves this map
view active. Day Planner restores discovery or the selected day's route.
`node tools/explore/check-chat-map.cjs [https://austin.chat]` exercises these
transitions, expiry, GPS denial and the embedded categories on desktop/phone.

`node tools/explore/check-neighborhood-businesses.cjs` checks the actual main
map at desktop and phone sizes with fixture identity/presence. Pass a deployed
origin to check publication. No production conversations or accounts are changed.

Its official city sources refresh every three hours through GitHub Actions.
Map opens the Map layers panel, which groups the 3D-view and satellite toggles, Show map
extent, and optional ZIP code/city council district boundaries. Its panel is
implemented in `map-layers.js` and `map-layers.css`, loaded only by this page.
Both boundaries start off and load only when selected; refresh and sign-out
clear them. Enabling a boundary leaves the map camera in place. The original
opening camera, 3D tilt, basemap and neighborhood behavior are unchanged.

ZIP codes use `/chat/data/zipcodes.geojson`: the owner's selected Austin-only
dataset `49ja-3mqz`, downloaded on 2026-10-31 (44 ZIP areas, all Austin). The
complete source geometry and properties are retained; see `data/README.md`.
Council districts reuse `/budget/data/council_districts.geojson` (10 districts).
ZIP codes have dashed purple outlines; districts have solid
orange outlines; both have labels and white halos for legibility on imagery.
The panel links to their Austin Open Data sources. These are geographic
reference layers and do not affect chat rooms, GPS or plan selection.

Other maps retain Apps, Media, Day Plan, Chat, Explore, GPS, 2D/3D, satellite
and extents until the owner asks to extend the main-map changes. The catalog
module skips a menu when its button is absent, so the main map creates no
Media panel. Other maps still create their existing Media menu.

Zoom and compass use the same MapLibre control as the planner, positioned
top left. Day Plan expands the full [planner editor](../planner/README.md) on
this same map, including dated days, scheduling, routing and exports;
Collapsing the editor keeps
its current map view; Places and Add stops restore discovery. `/dayplan/` redirects
to the main map with `?planner=1`, preserving existing bookmarks.
The shared header opens the Google/email-code account dialog; the hamburger is removed. Opening one map panel closes the others.

`node tools/explore/check-map-layers.cjs` checks the main-map controls, real
boundary rendering, phone/desktop layouts, refresh, failed-load retries and
catalog isolation. Pass the site URL to check a finished deployment. Account
requests use fixtures and never create or change production accounts.

Registered users can edit their nickname, emoji and optional chat picture in
Account → Profile & privacy. The shared member module
returns only the public display fields; the profile email remains private.
Pictures require explicit display consent. Guests keep visit-only nicknames.
Favorite actions beside businesses and Explore listings save privately through
the account module and never enter a chat room or change map visibility.

## Tour-specific chat

The seven Pro Shopping & Services guides also mount chat in their bottom bar. Migration `0036_pro_shopping_map_chat.sql` registers a separate Pro room for each catalog ID, including the case-sensitive `PoolOpenings`. The Pro Golf in the Austin Region map and the free Austin Golf Guide have separate rooms.

Shopping and topic maps use `mapChat: true` on their catalog entry. The page generator installs the shared session and chat scripts in the map document so the same room works on direct links, framed pages and in fullscreen. A control bar with `data-map-chat-bar` gets the Chat button. Other maps use a floating button. A visible map joins only its own catalog room, shows an unread indicator for incoming messages and leaves when the page is hidden. On these maps, closing the panel keeps the visit active. Migration `0035_shopping_map_chat.sql` registers the golf, vintage and record guides. Tejano Trails uses its existing room.

The 1885, Moontower, Red River After Dark, South Congress Neon, Austin Black History, Austin German History and Scottish Austin catalog pages have a right-side Chat button. Their public frames load `webtour/map-chat.js` when `tourChat` is enabled in `home.json`. The button mounts inside the active tour map and uses the parent frame's Austin.chat session. These rooms use a catalog slug and do not request location. The 1885 and Moontower endpoints also enforce their tour membership on the server.

Migration `0030_tour_chat.sql` defines short-lived chat visits and message delivery. Migration `0031_tour_chat_catalog.sql` stores each room's catalog slug and Pro access flag in `tour_chat_private.rooms`. Register new tour rooms there when enabling their Chat buttons. Registered messages remain in their own room for up to 30 days. Guest messages are visible to visits that were open when they were sent, for up to 10 minutes. The panel leaves on close or when the page is hidden. Abandoned visits expire after 45 seconds. The room tests in `tests/tour-chat/rooms.sql` run in a rolled-back transaction.

## How an app joins neighborhood chat

1. In the app's HTML: the `--chat-*` colour variables in `:root` (from the
   app's own palette), `/chat/panel.css`, a Visible button and a Chat button
   (`data-glyph="👁"` / `data-glyph="💬"` lets them show a glyph instead of
   words), and the chat window markup (copy it from `index.html`).
2. The script tags, in this order: supabase-js, `/chat/copy.js`, `config.js`,
   `/shared/visit.js`, `/shared/session.js`, `auth.js`, `locate.js`, `chat.js`, `panel.js`, `room.js`.
3. One line of its own: `ChatRoom.load().then((g) => ChatRoom.start(g, { ids: { visibleBtn: '…', chatBtn: '…' } }))`.

Guest nicknames, credentials and visibility are temporary. The home map and
planner share them while switching within the same page visit; refresh/reopen
starts fresh. Visibility starts OFF. Registered accounts can retain their
profile and visibility preference. Guest Explore layers and filters last only
for the visit and reset to a blank map on refresh or sign-out. Other display
preferences stay in browser storage.
Guest messages are broadcast live but not written to saved history; registered
messages keep the existing 30-day history behavior. Migration `0007` enforces
this distinction and clears the prior anonymous saved application data.

## Shared neighborhood chat on other maps

- Chat is only ever the neighborhood you are physically in; `?room=<id>` is
  the one exception, for testing at a desk (two tabs, two names).
- The chat window never opens by itself.
- The tables (`profiles` columns, `messages`, `tour_progress`) are in
  `supabase/migrations/0001_chat.sql`; until it has been run, the pages work
  live-only with browser-side names.
- Rooms are strings: `<neighborhood>` or `<neighborhood>/<place id>`.
  Everyone in a neighborhood shares its one Realtime channel; presence and
  every message carry the room, and a page shows only its own room's lines.
  `messages.room` in Supabase holds either form (no schema change).
- Businesses (owner 2026-10-22): anyone standing in the neighborhood may pick
  any of its businesses; a business room opens even when nobody else is
  there (a line stays 30 days); the neighborhood room still needs someone
  else. Explore goes Neighborhood Businesses → group → category → business, with
  "N here" counts, and the map shows each visible person on the business
  they picked. `?room=<id>&place=<place id>` picks one for testing.
## Special Events (2026-11-08)

Explore includes a Special Events category linking to the Austin Studio Tour.
Event maps reuse this engine with their own extent, numbered stops and full
planner/export controls. Their chat uses a distinct geofence and live-only
room per event stop, independent of the GPS neighborhood business directory.
Only fresh GPS fixes inside a stop and Visible participants can join; chatting
requires another visible visitor at the same stop. Business selections stay
in that stop's conversation. Event rooms never read or write saved history.
The neighborhood-only rule above continues to apply to ordinary maps.
See [Special Events](../special-events/README.md) for data and coverage details.

# Planner integration (2026-10-29)

`/shared/visit.js` owns ephemeral page memory; `/shared/session.js` owns the
shared Supabase client and anonymous/registered session. Chat's
`auth.js` only adds its profile/name logic. The home map, both tour apps, and
My Plan Map use this shared session without sharing their application state.
Load shared/visit.js, then shared/session.js before auth.js. `widget.js` is an optional lazy-loaded
chat UI for other applications, currently used by My Plan Map. Planner tables,
scheduling and selection controls live separately; see [planner/README.md](../planner/README.md).

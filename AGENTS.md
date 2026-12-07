# Resuming work on Austin.chat

Read the newest checkpoint at the top of [docs/STATUS.md](docs/STATUS.md)
before making changes. It records deployed work, validation, owner preferences,
and the next unfinished checks; older entries are historical.

Follow the repository workflow and asset-versioning guidance in
[CLAUDE.md](CLAUDE.md). Use the relevant module documentation:
[authentication](auth/README.md), [planner](planner/README.md),
[chat](chat/README.md), and [routing](tools/routing/README.md).

Update the current checkpoint when handing work back for a later session.
For each new map, research the places in depth, cross-check locations and
coverage against OpenStreetMap, and cite operator or public-agency sources
for visitor details, access and current operating status.
For new business maps, open at street level in a representative shopping
district with multiple mapped businesses. Load the entire directory on entry
and keep the full region reachable through Fit map and the filter table.
Use the `Shopping Apps` catalog category for standalone shopping, golf and local
service maps in /chatmaps/. Set a companion map’s `menuGroup` to the matching
book in home.json so it appears on its /shopping-guides/ topic page.
Give each shopping or topic map a unique room and a floating Chat button.
Set `mapChat: true` on the entry, register its slug and access level in
`tour_chat_private.rooms`, and run `node tools/make-pages.js`.
Keep credentials, sign-in codes, private account details, and raw database
exports out of this public repository.

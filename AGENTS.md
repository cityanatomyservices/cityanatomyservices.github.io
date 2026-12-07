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
Use the `Shopping Apps` catalog category for shopping, golf and other local
service guides so they appear in Paid Features → Shopping & Services.
For home construction supplier guides, set the report’s `menuGroup` to
`Home Construction Guide Maps` to use the dedicated Paid Features directory.
Give every new shopping or topic map its own chat room. Set `mapChat: true` on
its catalog entry, register its unique slug and access level in
`tour_chat_private.rooms` with a migration, and run `node tools/make-pages.js`.
On maps with a bottom control bar, add `data-map-chat-bar` to the bar.
Keep credentials, sign-in codes, private account details, and raw database
exports out of this public repository.

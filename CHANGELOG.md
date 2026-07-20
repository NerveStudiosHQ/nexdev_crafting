# Changelog

All notable changes to **nexdev_crafting**. The latest entry here is what gets
published to the release post, so keep the top section curated.

## v1.1.0 — 2026-07-12

### Added
- **`.webp` item image support.** New `settings.oxInventory.imageExtension` option in `settings/general.lua` — set it to `'webp'` (default `'png'`) and every item image URL the resource builds (bench recipes, materials, blueprint items, and the creator's item browser) uses that extension.

### Fixed
- **Bench props sometimes spawned slowly or not at all.** Model and crafting-animation loading used a hand-rolled `HasModelLoaded` poll that waited in 50ms ticks and silently gave up after 2.5 seconds. Everything now loads through ox_lib (`lib.requestModel` / `lib.requestAnimDict`), which returns the moment the asset is streamed in and allows a proper 10-second window. An invalid prop model still degrades gracefully — the bench spawns as a zone-only bench instead of erroring.

### Changed Files
`fxmanifest.lua`, `settings/general.lua`, `integrations/client.lua`, `integrations/inventory.lua`, `source/client/main.lua`, `source/client/benches.lua`, `source/client/placer.lua`, `source/server/main.lua`, `web/build/` — the settings/integrations files are escrow-ignored, so re-apply any custom edits you've made to them before dropping them in.

## v1.0.9 — 2026-07-06

### Added
- **Custom inventory support.** The new `integrations/custom_inventory.lua` adapter lets nexdev_crafting run on any inventory resource: set `settings.inventory.mode = 'custom'` in `settings/general.lua`, point the adapter at your inventory's exports, and every item operation routes through it. The default mode `'auto'` keeps using ox_inventory when it's running, so existing installs are unaffected.

### Changed
- **Discord bot token moved to a convar.** Set `setr nexdev_crafting_bot_token "YOUR_BOT_TOKEN_HERE"` in your `server.cfg` — `settings/discord.lua` now reads it via `GetConvar`, so the token no longer lives in the resource files.

### Changed Files
`fxmanifest.lua`, `integrations/custom_inventory.lua`, `integrations/inventory.lua`, `settings/discord.lua`, `settings/general.lua` — the integrations/settings files are escrow-ignored, so re-apply any custom edits you've made to them before dropping them in.

## v1.0.8 — 2026-07-02

### Fixed
- **Crafted items now stack in ox_inventory.** Every craft used to stamp the result with `craftedBy`/`craftedAt` metadata, and since ox_inventory only stacks items whose metadata matches exactly (the timestamp differs between crafts), crafting the same item twice produced two un-stackable copies — while batch crafts stacked because the whole batch shares one metadata table. Crafted items now carry no metadata by default (items with durability still get `durability = 100`), so they stack with each other and with items obtained anywhere else.

### Added
- **`settings.crafting.craftedItemMetadata` option.** Set it to `true` in `settings/general.lua` to restore the old behaviour and keep tagging crafted items with `craftedBy`/`craftedAt`/`recipe` metadata — for servers that want provenance on crafted items more than stacking. Default `false`.

### Notes
- Items crafted **before** this update keep their old metadata, so they won't merge with freshly crafted ones — only new crafts stack with new crafts.

### Changed Files
`fxmanifest.lua`, `integrations/inventory.lua`, `settings/general.lua` — the two script files are escrow-ignored, so re-apply any custom edits you've made to them before dropping them in.

## v1.0.7 — 2026-06-29

### Changed
- **Locale files are now JSON.** The eight shipped translations moved from Lua tables (`locales/<code>.lua`) to plain JSON (`locales/<code>.json`). They're loaded at resource start and behave exactly as before — same keys, same `%s`/`%d` placeholders, same English fallback — so nothing changes in-game.

### Added
- **`settings.locale` option.** Choose the active language from `settings/general.lua` (`locale = 'en'`) instead of a separate file. Shipped locales: `en, de, fr, es, it, nl, pl, pt`; drop in a new `locales/<code>.json` to add your own.

### Notes
- Locale JSON ships as plain, editable files (FiveM escrow only encrypts Lua), so your translations are never locked. If you maintain **customized locale files**, recreate them as `locales/<code>.json` — the old `locales/<code>.lua` files are no longer loaded. The active language is now set via `settings.locale`, not `nexCrafting.Language`.

### Changed Files
All files — full reinstall recommended.

## v1.0.6 — 2026-06-26

### Added
- **Blueprint system.** Any recipe can now be locked behind a learnable blueprint. In the creator's recipe editor, tick **Require Blueprint**, pick the blueprint item, and choose whether it's consumed on learn. At the bench, a gated recipe shows a "Blueprint required" lock — the player learns it by holding the blueprint item and pressing **Learn**, which permanently unlocks the recipe for that character. Unlocks are saved per-character (keyed by the recipe's item name, so they survive relogs *and* recipe edits), and crafting is enforced server-side so a tampered UI can't bypass the lock. An optional `nexdev_crafting.UseBlueprintItem` export lets you turn a blueprint into a usable ox_inventory item that unlocks from anywhere.

### Changed
- **Recipe item names now show ox_inventory labels.** Ingredient and result names in the bench UI display each item's configured inventory label (e.g. *Lockpick* instead of `lockpick`), falling back to the raw item name only when an item isn't registered.
- **The bench interaction prompt is now localizable.** The "Use [bench]" target / TextUI label reads from the locale files (new `useBench` key, translated across all 8 shipped languages) instead of being hard-coded English.

### Notes
- The database **self-installs and self-heals** on resource start — the new blueprint columns and the `nexdev_crafting_player_blueprints` table are added automatically. **No manual SQL needed**; just restart the resource.
- `settings/`, `integrations/` and `locales/` are escrow-ignored, so your config is preserved. If you maintain customized locale files, add the new `useBench` key (or recopy `locales/`) to localize the interaction prompt.
- Re-import `sql/dummy_data.sql` if you'd like the new demo blueprint recipe on the Demo Workbench.

### Changed Files
All files — full reinstall recommended.

## v1.0.5 — 2026-06-19

### Fixed
- Editing a bench's location visually now hides the already-placed prop while you reposition it (no more duplicate prop or raycast snapping onto it), and the ghost follows your aim immediately instead of starting frozen at the old spot.

## v1.0.4

### Changed
- Dropped the aurora backdrop and accent glow blobs for a cleaner, flatter panel.

## v1.0.3

### Added
- Demo recipe groups and a demo bench shipped as importable SQL (`sql/dummy_data.sql`).

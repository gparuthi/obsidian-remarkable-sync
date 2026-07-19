# Business Rules

This document defines the core business rules. These rules MUST be respected in all implementations unless explicitly approved otherwise.

---

## Documentation Guidelines

When a new business rule is mentioned:

1. Add it to this document immediately
2. Use a concise format (single line or brief paragraph)
3. Maintain precision - do not lose important details for brevity
4. Include rationale where it adds clarity

---

## Authentication

- Tokens are stored outside the vault at `~/.remarkable-sync/token.json` for security
- Device tokens are long-lived; user tokens expire after 24h and auto-refresh using the device token
- All HTTP requests use Obsidian's `requestUrl` for plugin compliance and CORS handling
- Users authenticate via a one-time code from `my.remarkable.com/device/desktop/connect` (official) or the rmfakecloud web interface

## Document Processing

- Blank pages (no strokes, or only eraser strokes) are skipped entirely — no image generated
- The plugin supports .rm v6 binary format for stroke data
- CRDT text data in .rm files is not processed in v0.1.0

## Sync

- Sync state persists across sessions (stored in plugin data alongside settings)
- Auto-sync scope is controlled by `autoSyncMode`: `'newest'` (default; single most-recently-modified notebook in `sourceFolder`) or `'favorites'` (every notebook starred/pinned on the device, in any folder — `sourceFolder` is ignored)
- Un-starring a notebook only stops future favorites syncs; files already in the vault are never deleted by any sync mode
- Legacy `autoSyncNewestOnly` (pre-`autoSyncMode` releases) migrates to `'newest'` on load; a persisted `autoSyncMode` always wins over the legacy field
- A notebook is "synced" when its local `lastSyncedAt` >= cloud `lastModifiedCloud`
- "Sync all" only processes notebooks with `needs-sync` or `never-synced` status
- Sync state is cleared when user disconnects from reMarkable cloud
- Users can sync individual notebooks, multiple selected notebooks, or all notebooks at once

## Local Import

- .rmdoc files can be imported without a cloud connection
- Imported files are processed through the same parse → render → save pipeline as cloud-synced notebooks
- Imported notebooks use the metadata `visibleName` if available, otherwise the file name (minus `.rmdoc` extension)
- Imported files are saved under the configured target folder with no subfolder hierarchy (empty folder path)
- Imported files are not tracked in sync state (they are one-shot imports)

## Output

- reMarkable folder hierarchy is preserved under the target folder
- Images are saved when `saveImages` is enabled
- Per-page incremental sync: an unchanged page's image file is never rewritten (its file mtime must not move). Change signal = rendered-image hash (the cloud has no per-page mtime). Skip requires: file exists, `imgHash` matches the current render, and `pageIndex` matches (device page insert/delete/reorder shifts indexes and forces a rewrite)
- Per-page state (`pages` map) is persisted by both OCR and non-OCR syncs; a non-OCR sync must never clobber OCR progress. `ocrHash` `''` = not yet OCR'd (re-OCR when enabled); `imgHash` only advances on a real vault write, so a "save images" off sync can't mark a stale file current

## Handoff (GP-125)

- A page hands off once it has been OCR'd AND its notebook's cloud-stamped `lastModifiedCloud` is at least the idle threshold (setting `triageIdleMinutes`, default 60) old — idle time is measured from the cloud edit time, not from when the plugin first observed it, so a backlog notebook OCR'd for the first time long after its last edit hands off immediately
- Dedup key is (notebook id, page id, content hash) — persisted on the page's sync-store entry (`routedSrcHash`), so it survives restarts; a page is never exported twice for the same content, and a later edit makes it eligible again
- The handoff pass runs after every sync-all pass, regardless of whether any notebook needed syncing — an idle-but-not-yet-handed-off page has a stable cloud mtime and would never re-enter the per-notebook sync pipeline otherwise
- Handoff exports one JSON file per page (`{chat_id, text, source, note_id}` — field names/default folder shaped for the author's own local pipeline, but consumable by anything watching the handoff folder) to the configured handoff folder (setting `triageQueueDir`, default `~/Vaults/personal/triage-queue`)
- Fail-soft: a page is only marked handed off after its export write succeeds; a read/write failure leaves it un-handed-off for retry on the next sync-all pass, and never throws into the sync loop
- User-facing naming is "Handoff" (settings section, toggle, folder/threshold labels); internal code/file names (`triage-*.ts`, `TriageQueuePayload`, etc.) and the exported JSON's own field names intentionally keep the author's "triage" vocabulary — this is a UI-surface distinction only, not a behavior change

## rmfakecloud

- When rmfakecloud is enabled, both auth and sync endpoints use the same user-provided base URL
- Tokens from the official cloud are not valid on rmfakecloud (and vice versa); users must disconnect and reconnect when switching
- The rmfakecloud URL must be a valid HTTP or HTTPS URL
- When rmfakecloud is enabled but no URL is configured, the plugin falls back to the official cloud
- When rmfakecloud is enabled, network requests go to the user's self-hosted server instead of reMarkable cloud

## Privacy & Security

- No telemetry or analytics
- No data sent to third-party services other than reMarkable cloud (or rmfakecloud when enabled)
- Token storage is outside the vault to prevent accidental sync/sharing
- Plugin is desktop-only due to OffscreenCanvas and filesystem token storage

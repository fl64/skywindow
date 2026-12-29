## Context

The viewer reads bundled star files and an independently refreshed orbit snapshot. A shared writable data directory could mask newer release assets. Catalog updates must not block first paint on remote requests.

## Decisions

- Use a separate persistent volume. On service start and daily thereafter, request catalog sources with HTTP validators where available. Compare content digests and validate complete records, identifiers and positions before atomic replacement. Keep the two stellar sources together. Failure of one catalog must not stop other updates.
- Read local files on page load. Use bundled data when a runtime file is absent. Check again in an open viewer without changing settings. Keep the previous sky on a failed refresh. Never send the observer location to catalog providers.
- Convert catalog coordinates to the same equatorial vectors as stars. Apply horizon, building and layer checks to search and drawing. Limit wide-field clutter by apparent galaxy brightness and black hole classification. Do not equate marker size with physical size or apparent stellar brightness. Keep detailed coordinates searchable even when a marker needs more zoom.
- Reuse the same switches in both menus. Preserve preferences in Ambient but suppress technical markers. Avoid processing disabled layers in the drawing loop.

## Risks

Aliases and host galaxies can share a direction. Search must preserve distinct entries. Missing measurements are unknown, not zero. Source coverage, candidates, dates and licensing must be explicit. A rejected upstream format change leaves the last validated snapshot in use.

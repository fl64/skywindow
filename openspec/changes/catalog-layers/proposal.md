## Why

Observers need catalog coverage, not a few manually placed objects. They should be able to locate galaxies and black hole systems without losing the familiar star field or waiting for external services.

## What Changes

Add optional galaxy and black hole layers, search and inspection. Refresh complete supported source sets in the background. Use local snapshots for startup and expose their dates and counts.

## Capabilities

### Modified Capabilities
- `settings`: Independent saved layer switches and catalog status.
- `sky`: Project and inspect catalog markers. Refresh verified snapshots locally.
- `satellites`: Isolate the existing orbit cache from the new catalog cache.

## Impact

The static viewer, bundled data, local updater, Compose and web server configuration change. No account, external observer queries or new orbit model are required. The selected catalogs do not represent every object in the universe.

## Why

Observation actions compete with fine adjustments. Starting a release currently requires several manual Docker commands and a volume can mask new static files.

## What Changes

Group secondary controls and run the orbit updater alongside the local viewer.

## Capabilities

### Modified Capabilities

- `settings`: Keep fine adjustments accessible without showing every switch.
- `satellites`: Start the updater with the web service and isolate its cache.

- `city`: Load enabled map layers on demand and project street geometry directly.

## Impact

Keep preferences and existing local data. Do not fetch a new star catalog or planetary model at runtime.

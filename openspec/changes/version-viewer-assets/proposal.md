## Why

After a deployment a browser can combine the new settings panel with cached scripts and styles. The menu then loses its switches and displays oversized icons.

## What Changes

Give all viewer assets one content-based release path in the Docker image. Prevent reuse of stale HTML on normal navigation. Keep local catalogs, observer preferences and the static source tree unchanged.

## Capabilities

### Modified Capabilities
- `rendering`: Load a consistent viewer when the browser has cached an earlier release.

## Impact

Only the image build and HTTP delivery change. Open tabs are not forcibly reloaded.

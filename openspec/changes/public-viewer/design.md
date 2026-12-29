## Context

The public site runs under a repository path. Publish only reviewed files from a new root commit.

## Decisions

Use relative URLs and local catalog snapshots. Hide unavailable controls. Preserve the local observer model, map tile attribution and explicit city data requests. No new rendering pass or storage migration is needed.

## Risks

Check startup with unavailable tiles. Confirm that no unavailable catalog is requested. Keep credits accessible from the viewer.

## Place search

Load a population-ordered GeoNames subset on demand. Compare folded Latin and Cyrillic names without spaces or hyphens. Process numeric input locally. On submit, send unresolved place text to Photon without saved observer data. Cache successful lookups for the page lifetime. Cancel superseded work and guard against late results. Selecting a result moves the map without saving an observer.

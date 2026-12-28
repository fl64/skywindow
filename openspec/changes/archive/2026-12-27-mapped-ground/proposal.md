## Why

The ground looks like a second sky. Two camera limits compete and a slider can have no visible effect.

## What Changes

Add optional local map layers and decorative street lighting. Replace both camera limits with one zoom control. Do not invent missing outlines or simulate traffic.

## Capabilities

### Modified Capabilities

- `city`: Load and cache ground features separately from buildings.
- `rendering`: Project local land cover, street edges and light onto the ground plane.
- `observer`: Use one zoom control on the map and in the viewer.

- `satellites`: Expand the catalog to active satellites and find a pass without sending the site to a server.

## Impact

The change affects the City panel, camera controls, Overpass requests, browser storage and ground rendering.

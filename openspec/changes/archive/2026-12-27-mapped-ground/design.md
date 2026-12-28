## Context

The camera intersects a flat plane. Only buildings have map coordinates. The current view uses the narrower of two limits.

## Goals / Non-Goals

Anchor streets to buildings. Do not model multi-level transport or terrain elevation.

## Decisions

Use explicit requests with rounded coordinates and a separate cache key. Keep old building entries intact. Rasterize local ways in metres once per layer selection rather than requesting map tiles or drawing all paths per frame. Use width estimates only when needed. Store control choices separately from loaded geometry. Derive zoom from the visible angle, not a stored limit. Preserve saved Home frames.

## Risks / Trade-offs

Cancel stale location requests, reject incomplete replies and keep saved data on failure. Limit texture memory and compare frame intervals. Keep the unmarked ground for missing data.

Use a local worker with one calculation in flight. Discard outdated results after a site change or clock jump. Keep the orbital file on an incomplete update. Exclude stale records at simulation time rather than rejecting a catalog for one old orbit.

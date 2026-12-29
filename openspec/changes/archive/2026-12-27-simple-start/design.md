## Context

The existing updater checks remote digests and replaces orbit files atomically. The viewer already computes planet positions locally.

## Goals / Non-Goals

Keep every control and the current astronomy model. Avoid any new requests with observer coordinates.

## Decisions

Use native disclosure controls. Serve only the satellite file from the runtime cache. Start the updater independently so a slow network cannot delay the viewer.

## Risks / Trade-offs

Check empty and populated caches, settings on narrow screens, keyboard operation and retained fields. Expired records still fail the age cutoff.

Use the same controls for quick settings and the full panel. Treat an explicit layer switch as the map request. Use cached rows before network access. Do not fetch on startup or camera movement. Late results must not enable a disabled layer. Project pavement polygons in camera space before drawing walls. Keep land cover and optional light texture separate.

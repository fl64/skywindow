## Context

The browser already computes horizontal coordinates for the selected time. The artist controls tone, not object position.

## Goals / Non-Goals

Match the direction and time of the scene. Do not predict local visibility or measure atmospheric conditions.

## Decisions

- Interpolate palettes with solar altitude. Sample directions across the viewport for twilight and the opposite horizon. Do not anchor the glow to the screen.
- Use the illuminated lunar fraction and elevation. Keep star attenuation separate from catalog selection.
- Reuse city geometry and change its lighting separately. Avoid network calls and new dependencies.
- Apply Ambient as a display override. Preserve preferences and the clock. Interpolate effective camera angles, not the saved home record.

## Risks / Trade-offs

The scattering model is illustrative. Test daylight and darkness, angle wrap, interrupted motion and frame times. Preserve stored locations and height corrections.

Use stable object identifiers for tracking. Keep search local. Open external images only on request, with sky coordinates and no observer location. Hide unavailable data instead of estimating object properties. Stop tracking on manual input. Treat missing polar events and expired orbits as normal outcomes. Sample diffuse light at low resolution and measure frame intervals.

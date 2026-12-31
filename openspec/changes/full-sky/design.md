## Decisions

Keep Full sky separate from saved map layers. Apply it to display visibility and camera limits only. Leave altitude signs and the two physical horizons in Shared Sky intact. Keep the existing Home code format. The plan uses horizontal field widths and north-up bearings.

Reject off-screen faint stars before computing angles. Skip the skyline in Full sky. Separate worker frames by mode so late replies cannot restore the wrong hemisphere. Compare identical camera sweeps before and after the change.

## Dock visibility

Use a small transparent canvas in the footer. Share the dock visibility rules so the plan fades even on pause. Use the cached containing footprint independently of the projected walls. Do not fetch a map or add a preference. Repaint only when angles or the footprint change. Place the plan above stacked controls on narrow screens.

## Measurement

Use a separate switch above the Discover filters. Retain the last endpoint as the start of the next pair. Ignore repeated picks of that endpoint. Discard old forecasts and reject stale orbit replies. Escape closes one layer at a time, starting with the open panel, then the ruler, then the tour. Keep the tool local to the session.

## Boundaries

Check overlap at north, both poles, switching during tracking, reload with unavailable maps, and measurements across zero altitude. Physical pass and flare predictions still require a local line of sight.

## Decisions

Use the existing sky key handler and frame loop. Read elapsed time from the monotonic browser clock, not the simulation. Redraw during fades and once at expiry, even on pause. Do not schedule a second loop or redraw a paused scene during the steady interval.

Use the same projected positions as the satellite dots after occlusion and overlap checks. Stroke one path for all rings. Keep the tracking outline larger. Do not recompute or request orbits for the cue. No new data leaves the browser or enters storage.

## Boundaries

- Support a fresh key press during either fade. Resume from the current opacity.
- Preserve typing, key combinations, dialogs and setup. Ignore automatic key repeats.
- Preserve hidden layers, missing data and filtered markers. Do not create placeholder positions.
- Preserve selection, paths and the separate flare presentation.
- Leave touch controls outside this change.

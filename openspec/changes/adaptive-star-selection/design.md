## Context

Science previously used a 16 CSS pixel target for every object. Filtering only Explore left Science observers with hints even between stars. Most named bright stars already pass the widest cutoff, so filtering only their labels would not reveal more names on zoom.

## Decisions

Use the displayed horizontal field of view, including window framing. Interpolate the magnitude limit between 90°, 60°, 30°, 15° and 5°. At 5° or closer, remove the selection limit. For mouse selection only, add two magnitudes to the label limit. Within two CSS pixels, accept any visible star. Use six CSS pixels as the outer mouse radius even with filtering off. Compare eligible targets by distance. Prefer the brighter star at equal distance. Keep precise mouse targeting when the brightness limit is off. Leave touch and other target types unchanged.

Keep the original zoom curve for Science labels independently of the mouse switch. Prefer bright stars, avoid collisions and limit the number of labels by viewport area. Keep label visibility controls and include available catalog and spectral details in Science hints.

Rank designations ahead of HIP numbers. Use a second, coarser spacing grid for HIP labels. Vary size and opacity by designation and apparent brightness, not distance. Use a full contrast hover title without rebuilding the background.

Save one local boolean, enabled for existing profiles unless explicitly disabled. No network requests or observer data are needed. Check rendering cost with the same camera movement and resolution before and after the change.

## Risks

Zooming out can invalidate a stationary hint. Test both modes, disabled selection filtering, equal-distance targets, missing measurements and a full catalog. Check the selection preference after reload.

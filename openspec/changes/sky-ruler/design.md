## Design

Use one selection for Discover and Shift-click. Allow cancellation before the first pick. Use local directions at simulation time and one-second orbit samples with observer ranges for hidden endpoints. Only match visible markers for drawing. The camera projects a great circle to a straight line. Draw before the city. Use fixed-length direction arrows, not two extra time scales. Use observer ranges for distance. Do not mix geocentric and observer ranges.

Reuse local trajectory requests for satellites. Isolate their keys from hover and discard late replies. Cache the forecast by simulation time and site. No measurements leave the browser or enter saved settings.

## Edge cases

Support cancellation after one pick, repeated picks, pause, clock jumps and hidden markers. Keep dialog and panel Escape priority. Preserve Discover, ordinary cards and dragging. Exclude predictions of visibility, physical encounters and events beyond the sampled interval.

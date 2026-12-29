## Decisions

Use the off-specular angle from https://arxiv.org/pdf/2405.13091 with a nadir-facing Starlink chassis. Use SGP4 positions, a topocentric observer and an equatorial Sun of date. The 3 degree search window and 2 degree peak cutoff are visualization choices. They are not verified brightness or timing limits. Current Iridium NEXT spacecraft do not have the original mirror geometry.

Search up to 24 hours from the displayed instant in a disposable worker. Screen coarse samples and refine near alignments. Return complete intervals only. Reject shadow, expired elements, the horizon and known obstructions. Limit the result list. Do not block the normal orbit worker.

Preview the peak on pause. Replay the interval in simulation time. Restore the camera and prior clock on exit. Discard canceled or stale work. Use native radio controls in the observation panel. Selection edits a draft until applied.

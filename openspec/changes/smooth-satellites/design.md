## Context
The viewer already redraws between orbit samples.

## Goals / Non-Goals
Keep normal motion continuous without more orbit requests or a second animation loop.

## Decisions
Estimate local Cartesian velocity from two positions and their ranges. Advance from the newest sample for up to 750 ms. Reuse output arrays. Use the same coordinates for drawing and picking. Keep the latest calculated shadow and trail data. No extra storage or network access is required.

## Risks / Trade-offs
This short visual estimate can differ from propagation. Use measured positions for new targets and after time or observer changes. Freeze estimates during long worker delays.

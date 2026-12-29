## Context

A flight can finish instantly or be interrupted. Simulation time can stop.

## Decisions

Carry the selected object separately from tracking. Project it during existing paints for four seconds. Use a wall clock timeout and cancel it on replacement. Keep the overlay transparent to input. No new requests or persisted state are needed.

## Risks

A moving or hidden object can leave a stale mark. Check visibility and projection during the hint. Cancel on manual movement.

Use the projected position for a building and the same azimuth at zero elevation for the horizon. Sample the next clear direction or geometric rise once per hint. Distinguish the two estimates. Keep tracking disabled and preserve the separate time jump.

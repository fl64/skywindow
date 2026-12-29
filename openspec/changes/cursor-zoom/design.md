## Decisions and boundaries

Use the displayed frame after interrupting motion. Invert the perspective ray at the wheel coordinates. Solve for the new tilt from its vertical component and compensate the change in horizontal bearing. Keep the same side of the pole to avoid a flip. Bound tilt and handle unreachable elevations near the poles. Linear pixel offsets fail for off-axis rays.

Use manual tilt after zoom. Save the resulting pose, not the pointer. Leave Home and time intact. Compute one ray per wheel event, not per star or frame. Use existing local data only.

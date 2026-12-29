## ADDED Requirements

### Requirement: Stable hover

Hover-only constellation lines SHALL remain visible during short gaps between stars of one figure. The viewer SHALL blend successive figures and delay star hints without delaying clicks. Reduced motion SHALL bypass animation and delay.

#### Scenario: Cross a gap

- **WHEN** the pointer leaves a star for empty sky and reaches another star of the same figure within 180 ms
- **THEN** the lines do not disappear between the stars

#### Scenario: Pause the clock

- **WHEN** the pointer stays on empty sky with time paused
- **THEN** the previous figure fades away after the grace period

#### Scenario: Reduced motion

- **WHEN** reduced motion is enabled and the pointer leaves a star
- **THEN** the viewer removes the highlight without a transition

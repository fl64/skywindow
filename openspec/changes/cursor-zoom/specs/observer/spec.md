## ADDED Requirements

### Requirement: Pointer anchored wheel zoom

Vertical wheel zoom over the viewer SHALL keep the direction under the pointer at the same pixel when possible without camera roll or exceeding tilt limits. It SHALL use the displayed field of view and preserve Home.

#### Scenario: Inspect a star

- **WHEN** the observer zooms in and out over an off-center star with time paused and no tilt constraint
- **THEN** the star remains under the pointer and the hint stays available without pointer movement

#### Scenario: Empty sky across north

- **WHEN** the observer zooms into empty sky across north
- **THEN** the bearing wraps and the selected direction stays at the same pixel

#### Scenario: Tilt limit

- **WHEN** keeping the direction fixed would require tilt beyond the supported range
- **THEN** zoom continues with bounded tilt and no camera flip

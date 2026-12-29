## ADDED Requirements

### Requirement: Arrival hint

The viewer SHALL mark a selected celestial target with its name and a ring for four seconds after a successful flight. The hint SHALL accept no pointer events and SHALL NOT start tracking.

#### Scenario: Center or track

- **WHEN** a flight to a visible object finishes
- **THEN** the hint follows its projected position and expires even with the simulation paused

#### Scenario: Interrupt or replace a flight

- **WHEN** the observer moves the camera or starts another flight
- **THEN** no hint from the previous flight remains or appears later

#### Scenario: Reduced motion

- **WHEN** the observer centers an object with reduced motion enabled
- **THEN** the hint appears immediately without animation

### Requirement: Obstructed directions

The viewer SHALL let the observer preview an obstructed direction without tracking, changing the time or making the object selectable. The temporary hint SHALL distinguish obstruction from visibility.

#### Scenario: Behind a building

- **WHEN** the observer requests the direction of a target behind a loaded building
- **THEN** a dashed ring marks its projected position on the opaque surface and identifies the obstruction and approximate next clear time when available

#### Scenario: Below the horizon

- **WHEN** the observer requests the direction of a target below the horizon
- **THEN** a downward arrow marks its current bearing at the horizon, with an approximate geometric rise if known

#### Scenario: Clear direction

- **WHEN** the observer uses the separate time jump and the target is unobstructed
- **THEN** the viewer displays the normal arrival ring without the previous obstruction text

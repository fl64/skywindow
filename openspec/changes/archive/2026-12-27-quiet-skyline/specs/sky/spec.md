## ADDED Requirements

### Requirement: Tracking feedback

The viewer SHALL keep the target name and stop action visible during tracking. Visible building labels SHALL retain priority during small camera movements.

#### Scenario: Idle tracking

- **WHEN** the controls fade while the observer tracks a satellite
- **THEN** the tracking indicator and stop action remain available

#### Scenario: Building visibility

- **WHEN** two competing buildings exchange rank by a few visible pixels
- **THEN** the existing label keeps its place unless the building disappears or space runs out

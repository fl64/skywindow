## ADDED Requirements

### Requirement: Find a street

The viewer SHALL offer an explicit road action that uses saved data when available, respects visible walls and height corrections, and preserves Home.

#### Scenario: Open road

- **WHEN** the observer requests a road and a clear sample exists
- **THEN** the viewer enables roads and points the camera at the sample

#### Scenario: No clear road

- **WHEN** all sampled roads are blocked
- **THEN** the viewer reports the obstruction without hiding the buildings

### Requirement: Ground lighting

Ground surfaces SHALL share the sky light and distance haze of the skyline. Roads SHALL remain distinct without bright outlines.

#### Scenario: Light changes

- **WHEN** the same street passes from night through dawn to daylight
- **THEN** pavement and nearby land change tone together and buildings still cover the road

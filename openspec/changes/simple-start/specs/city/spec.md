## ADDED Requirements

### Requirement: Map switches

Enabling Buildings or Roads SHALL load the corresponding data when it is absent. Reopening the app or moving the camera SHALL NOT send a map request.

#### Scenario: Missing streets

- **WHEN** an observer enables Roads without a saved ground map
- **THEN** the app requests rounded local ground data and shows the roads without a second command

#### Scenario: Late response

- **WHEN** a layer is disabled before its request completes
- **THEN** the layer stays off

### Requirement: Vector pavement

The viewer SHALL project road surfaces and walkways as polygons before drawing walls.

#### Scenario: Close diagonal road

- **WHEN** a nearby road crosses the camera plane
- **THEN** its visible edges follow the projected road width without the texture grid or a line across an intersection

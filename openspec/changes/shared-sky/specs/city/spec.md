## ADDED Requirements

### Requirement: First view with surroundings

The viewer SHALL preselect buildings and roads for new profiles. It SHALL explain the rounded map request before confirmation.

#### Scenario: Confirm location

- **WHEN** an observer presses View sky
- **THEN** only enabled missing layers are requested and the sky opens even if a request fails

#### Scenario: Return to the viewer

- **WHEN** a saved observer reloads or rotates the camera
- **THEN** saved choices and cached data are reused without new surroundings requests

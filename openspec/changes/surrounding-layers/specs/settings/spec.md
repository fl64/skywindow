## ADDED Requirements

### Requirement: Surroundings in Layers

Layers SHALL expose Buildings and Streets and land cover and share effective visibility with Settings.

#### Scenario: Explicit request

- **WHEN** the observer enables a layer without a cached map
- **THEN** its request starts and the layer shows progress or an error

#### Scenario: Cached layer

- **WHEN** the observer hides and shows a loaded layer
- **THEN** the saved features return without a new request or camera movement

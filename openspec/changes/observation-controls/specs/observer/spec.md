## ADDED Requirements

### Requirement: Live camera adjustment

The location panel SHALL provide a draggable bearing sector with keyboard controls, tilt and zoom. Each adjustment SHALL update the visible sky without closing the panel or making map requests. Manual motion SHALL stop tracking without changing Home.

#### Scenario: Cross north

- **WHEN** an observer moves the compass one degree clockwise from 359 degrees
- **THEN** the camera faces north and the panel stays open

#### Scenario: Adjust tilt

- **WHEN** the observer changes tilt and zoom in the panel
- **THEN** the updated sky stays visible and Home retains its previous value until explicitly saved

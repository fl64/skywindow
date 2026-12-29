## ADDED Requirements

### Requirement: Optional orbit access

Pages SHALL request external orbital elements only after the satellite layer is enabled, with no observer coordinates.

#### Scenario: Enable

- **WHEN** an observer enables Satellites and valid elements are available
- **THEN** the browser makes them searchable and shows predictions without storing elements in the repository

#### Scenario: Reload

- **WHEN** an observer reloads with a fresh cached catalog
- **THEN** the browser reuses the checked catalog for six hours from download

#### Scenario: Failure

- **WHEN** a request fails or integrity checks fail
- **THEN** the viewer reports the failure and keeps the remaining sky usable

## ADDED Requirements

### Requirement: Published black hole masses

The viewer SHALL merge a local supplement with the current catalog without duplicating existing nuclei. It SHALL distinguish host centers from direct positions and unknown masses from zero. Cards SHALL show available mass, uncertainty, method, distance and source.

#### Scenario: Catalog refresh

- **WHEN** a new base snapshot arrives with the same two nuclei
- **THEN** each nucleus retains one entry with its measurement and each of the 65 additional systems appears once

#### Scenario: Missing supplement

- **WHEN** the mass file is incomplete or unavailable at startup
- **THEN** the base catalog remains usable without invented masses

#### Scenario: Shared position

- **WHEN** a galaxy and its nucleus have the same coordinates
- **THEN** search offers separate cards even when one layer is hidden

### Requirement: Subdued black hole markers

The viewer SHALL use thin copper rings with translucent centers and dashed candidate outlines. Scaled diameters SHALL stay between 4 and 13 CSS pixels and SHALL NOT represent angular size. Science MAY add mass captions. Explore SHALL leave permanent captions off.

#### Scenario: Wide view

- **WHEN** the observer zooms out with adaptive visibility enabled
- **THEN** massive systems remain visible longer than smaller or unmeasured systems without changing star brightness

#### Scenario: Hover

- **WHEN** a visible black hole is under the pointer with information enabled
- **THEN** its highlight gains contrast and its hint reports a known mass or explicitly says it is unavailable

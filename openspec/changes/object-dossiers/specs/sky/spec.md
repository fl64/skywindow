## ADDED Requirements

### Requirement: Visual object context

Hover SHALL provide a short visual comparison outside Clean sky when hints are enabled. Selecting an object SHALL open its dossier without starting a flight. No remote image SHALL load automatically.

#### Scenario: Light journey

- **WHEN** a star has a known distance
- **THEN** its dossier relates emission to the simulation date and compares one-way light time, immediate radio return time and travel at the stated speed

#### Scenario: Other objects

- **WHEN** a planet, satellite, galaxy, black hole, constellation or building is inspected
- **THEN** the dossier uses available physical or geometric data and preserves existing actions

#### Scenario: Incomplete catalog

- **WHEN** distance or mass is unavailable
- **THEN** no invented value or travel time is shown

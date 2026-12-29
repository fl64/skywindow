## ADDED Requirements

### Requirement: Satellite dossier

The viewer SHALL distinguish altitude from observer range and show known mission information instead of interstellar travel times.

#### Scenario: Catalog match

- **WHEN** the observer opens a matching satellite
- **THEN** the dossier explains its known purpose, shows launch information if available, and distinguishes orbital speed from the duration of a revolution

#### Scenario: Missing or ambiguous data

- **WHEN** an identifier differs or the supplement fails
- **THEN** the observer still sees the orbital estimates without an inferred mission

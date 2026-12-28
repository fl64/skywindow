## ADDED Requirements

### Requirement: Mapped surfaces

The renderer SHALL project roads, paths, parking, yards, green areas and water below buildings. Each layer SHALL have a switch. Decorative street lights SHALL be off by default and fade by day.

#### Scenario: Hide ground details

- **WHEN** the observer turns the ground group off and on
- **THEN** the selected layers return without moving the buildings or fetching data

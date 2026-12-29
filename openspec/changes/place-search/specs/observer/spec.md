## ADDED Requirements

### Requirement: Find a place during setup

Observer setup SHALL let users navigate to a result before choosing their point and direction. It SHALL NOT send keystrokes or stored observer coordinates to a search service.

#### Scenario: Text search

- **WHEN** the observer submits a place name and selects one of several results
- **THEN** the map zooms to that result and the next click selects the observer point

#### Scenario: Coordinates

- **WHEN** the observer submits decimal latitude and longitude
- **THEN** the viewer offers a valid point or reports a range error without a geocoding request

#### Scenario: Cancel a move

- **WHEN** an observer selects a result and chooses Back
- **THEN** the previous saved observer and direction remain unchanged

#### Scenario: No usable answer

- **WHEN** a search fails or returns no matches
- **THEN** the viewer explains the outcome and manual selection remains available

#### Scenario: Stale answer

- **WHEN** the query changes before a response arrives
- **THEN** the old response cannot populate the results or move the map

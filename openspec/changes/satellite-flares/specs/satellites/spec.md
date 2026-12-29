## ADDED Requirements

### Requirement: Possible Starlink flares

The viewer SHALL label geometric candidates as estimates and use valid local orbits only.

#### Scenario: Event preview

- **WHEN** a clear alignment is found
- **THEN** the viewer frames a path with distinct timed start, peak and end markers and highlights the peak
- **AND** the observer can replay the interval and exit to the original clock and camera

#### Scenario: Failure or cancellation

- **WHEN** the panel closes, orbits are missing or expired, or there is no clear interval
- **THEN** the viewer keeps the previous sky and ignores late replies

### Requirement: Discover panel

The viewer SHALL use a single radio group in the observation panel for Off, three star tours and Satellite Flares.

#### Scenario: Edit a filter

- **WHEN** the observer changes the draft and closes the panel without applying
- **THEN** the previous mode remains active

#### Scenario: Apply a filter

- **WHEN** the observer applies a valid selection
- **THEN** only the selected mode is active, or Off restores the previous view

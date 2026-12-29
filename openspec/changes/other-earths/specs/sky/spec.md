## ADDED Requirements

### Requirement: Other Earths

Discover SHALL display all available HWC host directions together with no automatic camera movement or next action.

#### Scenario: Isolate systems

- **WHEN** an observer applies Other Earths
- **THEN** only catalog host markers and their labels appear on the sky, subject to the geometric horizon and local roofs
- **AND** the viewer reports an empty field without steering the camera

#### Scenario: Inspect a host

- **WHEN** the observer selects a system
- **THEN** its card lists every selected planet, its sample, distance, radius and period with source and uncertainty context

#### Scenario: Return

- **WHEN** the observer leaves the filter
- **THEN** the previous sky layers return without overwriting settings

#### Scenario: Unavailable snapshot

- **WHEN** loading fails or the observer cancels the request
- **THEN** no new filter activates

### Requirement: Tour progress

The viewer SHALL report distinct visited targets and the current total for sequential star and flare tours.

#### Scenario: Wraparound

- **WHEN** Next returns to an already visited target
- **THEN** the count does not increase and starting a new selection resets progress

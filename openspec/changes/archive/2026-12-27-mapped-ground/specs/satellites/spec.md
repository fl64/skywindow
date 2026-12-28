## ADDED Requirements

### Requirement: Active catalog

The updater SHALL request all active satellites, not just space stations. The app SHALL calculate positions locally off the main thread and report the number of markers in the frame. It SHALL retain the 72-hour validity limit.

#### Scenario: Failed refresh

- **WHEN** a refresh fails or returns a truncated response
- **THEN** the updater preserves the previous file

#### Scenario: Find a pass

- **WHEN** an observer selects Show next pass
- **THEN** the app finds an unobstructed predicted sample in the next twelve hours and follows it, or reports no match without changing time

#### Scenario: Recognize the target

- **WHEN** an observer follows a satellite with information enabled in Explore
- **THEN** the app marks the target at the current simulation time and distinguishes it from stars

#### Scenario: Scheduled updates

- **WHEN** the local six-hour updater finds a new Orbit Data snapshot
- **THEN** it checks its digest, count and orbital fields before replacing the runtime file outside the repository

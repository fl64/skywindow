## ADDED Requirements

### Requirement: Catalog markers

The viewer SHALL use published positions for galaxies and black hole systems. It SHALL distinguish candidates from confirmed objects and render symbols rather than simulated observations. It SHALL support inspection, local search, centering and tracking independently of the star layer.

#### Scenario: Detailed field

- **WHEN** an observer zooms from a wide view to 5°
- **THEN** the brightness and classification filters admit all enabled markers in the unobstructed field

#### Scenario: Obstructed object

- **WHEN** an enabled galaxy lies behind a building or below the horizon
- **THEN** the marker is not selectable on the sky and search explains the obstruction

#### Scenario: Hidden marker

- **WHEN** the observer searches for a black hole with its layer disabled
- **THEN** the result reports the hidden layer without enabling it

### Requirement: Local catalog updates

The viewer SHALL load local catalog snapshots at startup and check for replacements during use. The updater SHALL check stellar, galaxy and black hole sources on service start and daily without sending observer data. It SHALL verify source completeness and coordinate ranges before publishing each changed catalog atomically.

#### Scenario: Offline startup

- **WHEN** remote providers cannot be reached
- **THEN** cached snapshots or bundled data remain available without waiting for a remote response

#### Scenario: Incomplete change

- **WHEN** an upstream response is truncated or contains invalid coordinates
- **THEN** the previous snapshot stays intact and independent updates can proceed

#### Scenario: Unchanged source

- **WHEN** the provider returns HTTP 304 or the content matches the saved digest
- **THEN** no new snapshot replaces the existing catalog

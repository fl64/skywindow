# Satellites Specification

## Purpose

Show predictions from orbital elements, not live telemetry.

## Requirements

### Requirement: Orbit validity

The app SHALL exclude records whose epoch differs from the selected time by 72 hours or more.

#### Scenario: Missing data

- **WHEN** the orbit file is unavailable on first use
- **THEN** the star map still works and the orbit panel reports the problem

### Requirement: Local passes

The app SHALL show only objects above the horizon and offer an Earth shadow filter and a two-minute path.

#### Scenario: Shadow filter

- **WHEN** the user enables the illuminated-only option
- **THEN** objects in the modelled shadow disappear without a claim of naked-eye visibility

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

### Requirement: Quiet satellite details

The viewer SHALL keep satellite markers selectable and hide persistent labels and paths by default unless the observer focuses a satellite. The observer SHALL be able to restore all enabled details.

#### Scenario: Focus in Science

- **WHEN** a user with paths enabled points to a satellite in a crowded Science view
- **THEN** only that path appears and other markers remain visible

#### Scenario: Restore details

- **WHEN** the observer switches back to all details
- **THEN** the selected label fields and path preference still apply

### Requirement: Motion tails

An optional short tail SHALL fade toward the previous predicted position. It SHALL not depend on the pan direction.

#### Scenario: Stationary object

- **WHEN** the previous position projects within one pixel of the current marker
- **THEN** the viewer draws no tail

### Requirement: Local startup

The Compose deployment SHALL start the web server and orbit updater independently. Only the satellite file SHALL use the persistent cache.

#### Scenario: Empty cache

- **WHEN** no runtime orbit file exists
- **THEN** the web server serves the bundled orbit file without waiting for the network

#### Scenario: Existing cache

- **WHEN** a previous satellite file exists
- **THEN** the viewer can read it while other catalogs come from the release image

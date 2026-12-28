# Settings Specification

## Purpose

Keep controls accessible without covering the sky during observation.

## Requirements

### Requirement: Grouped controls

The app SHALL group settings by observer, field of view, sky, satellites, city, time and visual effects.

#### Scenario: Dependent options

- **WHEN** the user disables satellites
- **THEN** the controls for satellite paths and the shadow filter disappear

### Requirement: Local preferences

The app SHALL store preferences locally and remain usable if storage is unavailable.

#### Scenario: Reload

- **WHEN** the user changes the grid and reloads with storage available
- **THEN** the grid preference persists without a user account

### Requirement: Information controls

The app SHALL let observers hide information globally or separately for buildings, celestial objects and satellites. Changes to group visibility SHALL preserve individual fields and object visibility.

#### Scenario: Restore building labels

- **WHEN** an observer selects addresses and distances, hides building information and restores it
- **THEN** the app shows the previously selected fields without enabling floor counts or disabling the buildings

#### Scenario: Global override

- **WHEN** the observer disables all information
- **THEN** the scene retains objects but hides labels and hover cards without clearing group preferences

### Requirement: Inline settings

Settings SHALL keep all seven headings in one scrollable panel and expand at most one section at a time.

#### Scenario: Switch sections

- **WHEN** an observer opens Sky while City is open
- **THEN** City collapses and Sky expands under its own heading without a page change

#### Scenario: Collapse the current section

- **WHEN** the observer activates the expanded heading again
- **THEN** all sections collapse and the panel stays open

#### Scenario: Hide the star layer

- **WHEN** an observer hides catalog stars
- **THEN** the magnitude filter disappears without changing the saved cutoff or the planet layer

### Requirement: Observation dock

The viewer SHALL group Home, search, time, observation mode, information, settings and supported full-screen controls in a single bottom dock.

#### Scenario: Narrow screen

- **WHEN** the viewer opens at 320 CSS pixels wide
- **THEN** the dock fits without horizontal scrolling and the stop action sits above it during tracking

### Requirement: Aligned controls

The dock and settings SHALL use consistent control heights and corner radii for buttons and selectors. Related time actions SHALL share a grid.

#### Scenario: Compact view

- **WHEN** the viewer is 320 CSS pixels wide
- **THEN** the calendar, event buttons and playback controls fit without horizontal scrolling

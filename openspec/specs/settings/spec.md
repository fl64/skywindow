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

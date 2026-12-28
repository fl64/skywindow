# atmosphere Specification

## Purpose

Connect sky and city lighting to the simulation clock without changing object positions.

## Requirements

### Requirement: Sky modes

The app SHALL offer Natural, Celestial and Deep Night. Celestial SHALL be the default for new observers and for legacy Natural preferences. Explicit mode selections after migration SHALL persist. Dynamic lighting can be disabled.

#### Scenario: Daylight comparison

- **WHEN** the observer switches from Natural to Celestial in daylight
- **THEN** catalog stars become visible against the daylight sky without changing their positions

### Requirement: Directional light

The app SHALL interpolate colours with solar elevation and direction, including the opposite twilight band. Lighting SHALL follow the simulation clock.

#### Scenario: Rotate at sunset

- **WHEN** the observer turns away from the setting Sun
- **THEN** the warmest region remains in the direction of the Sun

### Requirement: Visual effects

The app SHALL provide controls for glow, moonlight, extinction and haze. The model SHALL account for elevation and lunar phase without changing geometry.

#### Scenario: Deep night

- **WHEN** the observer chooses Deep Night at noon
- **THEN** the scene has no daylight glow or daylight suppression of catalog stars

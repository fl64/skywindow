# City Specification

## Purpose

Relate the sky to the local skyline without a custom backend.

## Requirements

### Requirement: Explicit requests

The browser SHALL request building outlines only on command using coordinates rounded to three decimal places.

#### Scenario: Cached area

- **WHEN** the user returns to a location with cached data
- **THEN** the app can show the buildings without another Overpass request

### Requirement: Height and depth

The renderer SHALL use local height overrides before map heights, floor estimates and the 6 m fallback. It SHALL project roofs and walls at their relative depth.

#### Scenario: Fifth floor

- **WHEN** eye height is 13.5 m and a 12 m roof lies in the lower field of view
- **THEN** the roof appears below the horizon and nearer walls obscure more distant objects

### Requirement: Observer building

The containing building SHALL never block the sky.

#### Scenario: Outline enabled

- **WHEN** the observer enables their own outline
- **THEN** the renderer shows translucent edges without a solid wall

### Requirement: Building inspection

The app SHALL distinguish measured and estimated heights, preserve corrections locally and avoid invented addresses.

#### Scenario: Unknown address

- **WHEN** an outline has neither a name nor an address
- **THEN** the card indicates missing data and provides a map action

### Requirement: Local ground data

The app SHALL load ground ways only on explicit request with rounded coordinates. It SHALL preserve saved buildings and height corrections.

#### Scenario: Offline reuse

- **WHEN** the observer reloads with saved streets and no network
- **THEN** the map layers remain available without a new request

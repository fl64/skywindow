# Sky Specification

## Purpose

Project catalog objects and solar system bodies into the local sky.

## Requirements

### Requirement: Local coordinates

The app SHALL compute positions from the observation point and simulation time in the browser.

#### Scenario: Rotation

- **WHEN** the user changes azimuth at a fixed time
- **THEN** objects move across the viewport but keep their local azimuth and elevation

### Requirement: Catalog selection

The full catalog option SHALL bypass the magnitude cutoff without adding synthetic stars.

#### Scenario: Remove the filter

- **WHEN** the observer enables the full catalog
- **THEN** the magnitude control disappears and catalog stars remain subject to the horizon and visual model

### Requirement: Independent overlays

The app SHALL allow independent control of constellation lines, the coordinate grid and solar system objects.

#### Scenario: Inspection without grid

- **WHEN** the user disables the grid in scientific mode
- **THEN** object labels remain available

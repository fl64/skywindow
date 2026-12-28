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

### Requirement: Explore the sky

Explore SHALL support hover, touch cards, local search, centering and tracking. Science SHALL support labels. The app SHALL distinguish survey fields from object photos and use real data for the optional Milky Way.

#### Scenario: Selection

- **WHEN** the observer picks a visible star
- **THEN** the card identifies the star and provides a sky survey action

#### Scenario: Hidden object

- **WHEN** the selected object is below the horizon or behind a building
- **THEN** the app reports the obstruction

#### Scenario: Follow

- **WHEN** the observer drags while tracking
- **THEN** tracking stops without a jump

#### Scenario: Figures

- **WHEN** the observer selects hover-only lines
- **THEN** only the focused constellation appears

#### Scenario: Next clear line of sight

- **WHEN** a star or planet lies below the horizon or behind a loaded building
- **THEN** the card reports the first clear sample within 24 hours if there is one, without a claim of naked-eye visibility

### Requirement: Tracking feedback

The viewer SHALL keep the target name and stop action visible during tracking. Visible building labels SHALL retain priority during small camera movements.

#### Scenario: Idle tracking

- **WHEN** the controls fade while the observer tracks a satellite
- **THEN** the tracking indicator and stop action remain available

#### Scenario: Building visibility

- **WHEN** two competing buildings exchange rank by a few visible pixels
- **THEN** the existing label keeps its place unless the building disappears or space runs out

### Requirement: Search visibility

Search SHALL distinguish objects in the frame, objects outside the frame, obstructions and hidden layers at the indicated simulation time. It SHALL keep exact matches even below the horizon.

#### Scenario: Suggestions

- **WHEN** the observer opens search without a query
- **THEN** available suggestions precede hidden suggestions

#### Scenario: Hidden target

- **WHEN** a star or solar system body has a clear sample in the next 24 hours
- **THEN** the observer can pause the clock at that sample without overriding layer settings or drawing through the ground

### Requirement: Extended stars

The viewer SHALL include additional HYG stars with unique HIP identifiers and preserve all original records. An unavailable supplement SHALL leave the original sky usable.

#### Scenario: Magnitude selection

- **WHEN** an observer limits the catalog to magnitude 6
- **THEN** the additional fainter stars do not appear in the sky

### Requirement: Catalog colors

Star colors SHALL follow a continuous approximation based on B−V. The star card SHALL distinguish a missing index from zero.

#### Scenario: Unknown color

- **WHEN** a star has no color index
- **THEN** the viewer uses a neutral color and reports no index
